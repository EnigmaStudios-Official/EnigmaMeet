"use client";

import { Mic, MicOff, MessageCircle, Phone, PhoneOff, Send, Video, VideoOff, X } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";

export type CallPeer = { id: string; name: string; avatarUrl: string | null };
export type IncomingCall = { id: string; kind: "audio" | "video"; peer: CallPeer };
export type ActiveCall = IncomingCall & { isCaller: boolean };
type ChatMessage = {
  id: string;
  body: string;
  createdAt: string;
  senderId: string;
  senderName: string;
  sender: { id: string; name: string; avatarUrl: string | null };
};

function ContactAvatar({ peer, large = false }: { peer: CallPeer; large?: boolean }) {
  const initials = peer.name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
  return <span className={`call-peer-avatar${large ? " call-peer-avatar-large" : ""}`}>
    {peer.avatarUrl ? <img src={peer.avatarUrl} alt="" /> : initials}
  </span>;
}

export function IncomingCallDialog({ call, busy, onAccept, onDecline }: {
  call: IncomingCall;
  busy: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  return <div className="dialog-backdrop incoming-call-backdrop">
    <section className="incoming-call-dialog" role="dialog" aria-modal="true" aria-labelledby="incoming-call-title">
      <ContactAvatar peer={call.peer} large />
      <p className="eyebrow">LLAMADA ENTRANTE</p>
      <h2 id="incoming-call-title">{call.peer.name}</h2>
      <p>{call.kind === "video" ? "Videollamada" : "Llamada de audio"}</p>
      <div className="incoming-call-actions">
        <button className="call-control call-decline" onClick={onDecline} disabled={busy} aria-label="Rechazar llamada"><PhoneOff size={19} /></button>
        <button className="call-control call-accept" onClick={onAccept} disabled={busy} aria-label="Contestar llamada">{call.kind === "video" ? <Video size={19} /> : <Phone size={19} />}</button>
      </div>
      {busy && <small>Conectando…</small>}
    </section>
  </div>;
}

export function CallRoom({ call, currentUserId, onClose }: {
  call: ActiveCall;
  currentUserId: string;
  onClose: () => void;
}) {
  const [callStatus, setCallStatus] = useState(call.isCaller ? "ringing" : "active");
  const [phase, setPhase] = useState(call.isCaller ? "Llamando…" : "Conectando…");
  const [error, setError] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(call.kind !== "video");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageText, setMessageText] = useState("");
  const [sending, setSending] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteVideo = useRef<HTMLVideoElement>(null);
  const remoteAudio = useRef<HTMLAudioElement>(null);
  const peerConnection = useRef<RTCPeerConnection | null>(null);
  const localStream = useRef<MediaStream | null>(null);
  const offerSent = useRef(false);
  const answerSent = useRef(false);
  const signalCursor = useRef(0);
  const pendingCandidates = useRef<RTCIceCandidateInit[]>([]);
  const remoteDescriptionSet = useRef(false);
  const connectedAt = useRef<number | null>(null);
  const endedRef = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    let stopped = false;
    let pollTimer: ReturnType<typeof setTimeout>;
    let polling = false;
    const ringStartedAt = Date.now();
    offerSent.current = false;
    answerSent.current = false;
    signalCursor.current = 0;
    pendingCandidates.current = [];
    endedRef.current = false;

    async function sendSignal(kind: "offer" | "answer" | "candidate", payload: Record<string, unknown>) {
      const response = await fetch(`/api/calls/${encodeURIComponent(call.id)}/signals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, payload }),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error ?? "No se pudo establecer la llamada.");
      }
    }

    async function addCandidate(candidate: RTCIceCandidateInit) {
      const connection = peerConnection.current;
      if (!connection) return;
      if (!remoteDescriptionSet.current) {
        pendingCandidates.current.push(candidate);
        return;
      }
      await connection.addIceCandidate(candidate);
    }

    async function acceptRemoteDescription(description: RTCSessionDescriptionInit) {
      const connection = peerConnection.current;
      if (!connection) return;
      await connection.setRemoteDescription(description);
      remoteDescriptionSet.current = true;
      const queued = pendingCandidates.current.splice(0);
      for (const candidate of queued) await connection.addIceCandidate(candidate);
    }

    async function pollCall() {
      if (stopped || polling || endedRef.current) return;
      polling = true;
      try {
        const response = await fetch(`/api/calls/${encodeURIComponent(call.id)}?after=${signalCursor.current}`, { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "No se pudo consultar la llamada.");
        const connection = peerConnection.current;
        if (!connection) return;
        if (result.call.status === "declined" || result.call.status === "ended") {
          endedRef.current = true;
          setCallStatus(result.call.status);
          setPhase(result.call.status === "declined" ? "Llamada rechazada" : "Llamada finalizada");
          localStream.current?.getTracks().forEach((track) => track.stop());
          connection.close();
          return;
        }
        if (call.isCaller && result.call.status === "ringing" && Date.now() - ringStartedAt > 60_000) {
          await fetch(`/api/calls/${encodeURIComponent(call.id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "end" }),
          });
          endedRef.current = true;
          setCallStatus("ended");
          setPhase("No hubo respuesta");
          localStream.current?.getTracks().forEach((track) => track.stop());
          connection.close();
          return;
        }
        setCallStatus(result.call.status);
        if (result.call.status === "active" && call.isCaller && !offerSent.current) {
          if (connection.localDescription?.type !== "offer") {
            const offer = await connection.createOffer();
            await connection.setLocalDescription(offer);
          }
          const offer = connection.localDescription;
          if (!offer?.sdp) throw new Error("No se pudo preparar la oferta de llamada.");
          await sendSignal("offer", { type: offer.type, sdp: offer.sdp });
          offerSent.current = true;
          setPhase("Conectando…");
        }
        for (const signal of result.signals as Array<{ id: number; kind: string; payload: RTCSessionDescriptionInit | RTCIceCandidateInit }>) {
          if (signal.kind === "offer" && !call.isCaller) {
            if (!connection.remoteDescription) await acceptRemoteDescription(signal.payload as RTCSessionDescriptionInit);
            if (!answerSent.current) {
              if (connection.localDescription?.type !== "answer") {
                const answer = await connection.createAnswer();
                await connection.setLocalDescription(answer);
              }
              const answer = connection.localDescription;
              if (!answer?.sdp) throw new Error("No se pudo preparar la respuesta de llamada.");
              await sendSignal("answer", { type: answer.type, sdp: answer.sdp });
              answerSent.current = true;
              setPhase("Conectando…");
            }
          } else if (signal.kind === "answer" && call.isCaller && !connection.remoteDescription && offerSent.current) {
            await acceptRemoteDescription(signal.payload as RTCSessionDescriptionInit);
          } else if (signal.kind === "candidate") {
            await addCandidate(signal.payload as RTCIceCandidateInit);
          }
          signalCursor.current = Math.max(signalCursor.current, signal.id);
        }
        if (connection.connectionState === "connected") {
          setPhase("Conectada");
          connectedAt.current ??= Date.now();
        }
        if (connection.connectionState === "failed") {
          setError("No se pudo establecer la conexión. Comprueba la red o la configuración TURN.");
        }
      } catch (reason) {
        if (!stopped) setError(reason instanceof Error ? reason.message : "Se perdió la conexión con la llamada.");
      } finally {
        polling = false;
        if (!stopped && !endedRef.current) pollTimer = setTimeout(pollCall, 1200);
      }
    }

    async function initialize() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Este navegador no permite acceder al micrófono o la cámara.");
        const infoResponse = await fetch(`/api/calls/${encodeURIComponent(call.id)}`, { cache: "no-store" });
        const info = await infoResponse.json();
        if (!infoResponse.ok) throw new Error(info.error ?? "No se pudo abrir la llamada.");
        const connection = new RTCPeerConnection({ iceServers: info.iceServers });
        peerConnection.current = connection;
        connection.ontrack = (event) => {
          const stream = event.streams[0] ?? new MediaStream([event.track]);
          if (remoteVideo.current) {
            remoteVideo.current.srcObject = stream;
            void remoteVideo.current.play().catch(() => undefined);
          }
          if (remoteAudio.current) {
            remoteAudio.current.srcObject = stream;
            void remoteAudio.current.play().catch(() => undefined);
          }
        };
        connection.onicecandidate = (event) => {
          if (!event.candidate || stopped) return;
          void sendSignal("candidate", event.candidate.toJSON() as unknown as Record<string, unknown>)
            .catch((reason) => { if (!stopped) setError(reason instanceof Error ? reason.message : "No se pudo enviar la señal de red."); });
        };
        connection.onconnectionstatechange = () => {
          if (connection.connectionState === "connected") {
            setPhase("Conectada");
            setError("");
            connectedAt.current ??= Date.now();
          }
          if (connection.connectionState === "failed") setError("La conexión falló. Comprueba la configuración TURN y vuelve a intentarlo.");
        };
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: call.kind === "video" });
        if (stopped) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        localStream.current = stream;
        stream.getTracks().forEach((track) => connection.addTrack(track, stream));
        if (localVideo.current) {
          localVideo.current.srcObject = stream;
          void localVideo.current.play().catch(() => undefined);
        }
        void pollCall();
      } catch (reason) {
        if (!stopped) {
          setError(reason instanceof Error ? reason.message : "No se pudo acceder al micrófono o la cámara.");
          setPhase("No se pudo conectar");
          endedRef.current = true;
          void fetch(`/api/calls/${encodeURIComponent(call.id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "end" }),
          });
        }
      }
    }

    void initialize();
    return () => {
      stopped = true;
      clearTimeout(pollTimer);
      peerConnection.current?.close();
      peerConnection.current = null;
      localStream.current?.getTracks().forEach((track) => track.stop());
      localStream.current = null;
    };
  }, [call.id, call.kind, call.isCaller]);

  useEffect(() => {
    if (callStatus !== "active") return;
    const timer = window.setInterval(() => {
      if (connectedAt.current) setElapsedSeconds(Math.floor((Date.now() - connectedAt.current) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [callStatus]);

  useEffect(() => {
    if (callStatus !== "active") return;
    let stopped = false;
    async function loadMessages() {
      try {
        const response = await fetch(`/api/calls/${encodeURIComponent(call.id)}/messages`, { cache: "no-store" });
        const result = await response.json();
        if (response.ok && !stopped) setMessages(result.messages);
      } catch {
        if (!stopped) setError("El chat de la llamada no está disponible temporalmente.");
      }
    }
    void loadMessages();
    const timer = window.setInterval(loadMessages, 1800);
    return () => { stopped = true; window.clearInterval(timer); };
  }, [call.id, callStatus]);

  async function toggleMicrophone() {
    const track = localStream.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMuted(!track.enabled);
  }

  async function toggleCamera() {
    const track = localStream.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCameraOff(!track.enabled);
  }

  async function endCall() {
    if (callStatus !== "declined" && callStatus !== "ended") {
      try {
        await fetch(`/api/calls/${encodeURIComponent(call.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "end" }),
        });
      } catch { /* The local media still needs to stop if the network is unavailable. */ }
    }
    onCloseRef.current();
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = messageText.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const response = await fetch(`/api/calls/${encodeURIComponent(call.id)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo enviar el mensaje.");
      setMessageText("");
      setMessages((previous) => [...previous, result.message]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo enviar el mensaje.");
    } finally {
      setSending(false);
    }
  }

  const duration = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, "0")}:${String(elapsedSeconds % 60).padStart(2, "0")}`;
  const ended = callStatus === "ended" || callStatus === "declined";

  return <div className="dialog-backdrop call-room-backdrop">
    <section className={`call-room${chatOpen ? " call-room-chat-open" : ""}`} role="dialog" aria-modal="true" aria-labelledby="call-room-title">
      <div className="call-room-main">
        <header className="call-room-header">
          <div className="call-room-person"><ContactAvatar peer={call.peer} /><span><strong id="call-room-title">{call.peer.name}</strong><small>{ended ? phase : callStatus === "active" ? `${phase} · ${duration}` : phase}</small></span></div>
          <button className="icon-button" onClick={endCall} aria-label="Cerrar llamada"><X size={18} /></button>
        </header>
        <div className={`call-video-stage${call.kind === "audio" ? " call-audio-stage" : ""}`}>
          <div className="call-remote-tile">
            <video ref={remoteVideo} autoPlay playsInline className={call.kind === "video" ? "call-video" : "call-video call-video-hidden"} />
            {call.kind === "audio" && <ContactAvatar peer={call.peer} large />}
            <span className="call-remote-name">{call.peer.name}</span>
            {call.kind === "video" && <video ref={localVideo} muted autoPlay playsInline className="call-local-video" />}
          </div>
          {call.kind === "audio" && <audio ref={remoteAudio} autoPlay />}
          {error && <p className="call-error" role="alert">{error}</p>}
          {callStatus === "ringing" && <p className="call-waiting">Esperando respuesta…</p>}
        </div>
        <footer className="call-controls">
          <button className={`call-control${muted ? " call-control-active" : ""}`} onClick={toggleMicrophone} aria-label={muted ? "Activar micrófono" : "Silenciar micrófono"}><span>{muted ? <MicOff size={18} /> : <Mic size={18} />}</span><small>{muted ? "Activar" : "Silenciar"}</small></button>
          {call.kind === "video" && <button className={`call-control${cameraOff ? " call-control-active" : ""}`} onClick={toggleCamera} aria-label={cameraOff ? "Activar cámara" : "Apagar cámara"}><span>{cameraOff ? <VideoOff size={18} /> : <Video size={18} />}</span><small>{cameraOff ? "Activar vídeo" : "Apagar vídeo"}</small></button>}
          <button className={`call-control${chatOpen ? " call-control-active" : ""}`} onClick={() => setChatOpen((open) => !open)} aria-label={chatOpen ? "Cerrar chat" : "Abrir chat de llamada"}><span><MessageCircle size={18} /></span><small>Chat</small></button>
          <button className="call-control call-hangup" onClick={endCall} aria-label="Finalizar llamada"><span><PhoneOff size={18} /></span><small>Finalizar</small></button>
        </footer>
      </div>
      {chatOpen && <aside className="call-chat-panel">
        <header><span><strong>Chat de la llamada</strong><small>Mensajes visibles solo para los participantes</small></span><button className="icon-button" onClick={() => setChatOpen(false)} aria-label="Cerrar chat"><X size={16} /></button></header>
        <div className="call-chat-messages" aria-live="polite">{messages.length ? messages.map((message) => <article className={`call-chat-message${message.senderId === currentUserId ? " call-chat-message-mine" : ""}`} key={message.id}>
          {message.senderId !== currentUserId && <small>{message.senderName}</small>}<p>{message.body}</p><time>{new Intl.DateTimeFormat("es", { hour: "2-digit", minute: "2-digit" }).format(new Date(message.createdAt))}</time>
        </article>) : <div className="call-chat-empty"><MessageCircle size={21} /><span>Los mensajes enviados aquí se guardan en esta llamada.</span></div>}</div>
        <form className="call-chat-composer" onSubmit={sendMessage}><input value={messageText} maxLength={2000} onChange={(event) => setMessageText(event.target.value)} placeholder="Escribe un mensaje…" aria-label="Mensaje de llamada" disabled={callStatus !== "active"} /><button className="send-button" disabled={sending || !messageText.trim()} aria-label="Enviar mensaje"><Send size={15} /></button></form>
      </aside>}
    </section>
  </div>;
}