"use client";

import {
  ArrowUpRight, Bell, CalendarDays, Camera, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, LayoutDashboard, LogOut, MessageCircle, MoreHorizontal, Plus, Search, Settings2,
  Users, Video, X,
  type LucideIcon,
} from "lucide-react";
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CallRoom, IncomingCallDialog, type ActiveCall, type IncomingCall } from "@/app/call-room";
import { CallsPage, ContactsPage, type CallKind, type SavedContact } from "@/app/communication-client";

type Section = "Inicio" | "Mensajes" | "Calendario" | "Llamadas" | "Contactos";
type CalendarEvent = { id: string; title: string; time: string; tag: string; day: string };
type CalendarEventDraft = { title: string; tag: string; startsAt: string };
type Account = { id: string; name: string; email: string; avatarUrl: string | null };

const navigation: { name: Section; icon: LucideIcon }[] = [
  { name: "Inicio", icon: LayoutDashboard },
  { name: "Mensajes", icon: MessageCircle },
  { name: "Calendario", icon: CalendarDays },
  { name: "Llamadas", icon: Video },
  { name: "Contactos", icon: Users },
];

const localDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const initialsFor = (name: string) => name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");

function Avatar({ initials, color = "coral", online = false, small = false, avatarUrl }: { initials: string; color?: string; online?: boolean; small?: boolean; avatarUrl?: string | null }) {
  return <span className={`avatar avatar-${color}${small ? " avatar-small" : ""}`}>{avatarUrl ? <img src={avatarUrl} alt="" /> : initials}{online && <i className="online-dot" />}</span>;
}

function Header({ section, account, onCreate, onOpenProfile, onSignOut }: { section: Section; account: Account; onCreate: () => void; onOpenProfile: () => void; onSignOut: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function dismiss(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="topbar">
      <div className="breadcrumb"><span>Espacio de trabajo</span><ChevronRight size={14} /><strong>{section}</strong></div>
      <div className="topbar-actions">
        <label className="search-box"><Search size={16} /><input placeholder="Buscar en EnigmaMeet" aria-label="Buscar" /><kbd>⌘ K</kbd></label>
        <button className="icon-button notification-button" aria-label="Notificaciones"><Bell size={18} /><i /></button>
        <div className="account-menu" ref={menuRef}>
          <button className="avatar-button" onClick={() => setMenuOpen((open) => !open)} aria-label="Abrir menú de cuenta" aria-haspopup="menu" aria-expanded={menuOpen} aria-controls="account-menu-options">
            <Avatar initials={initialsFor(account.name)} color="dark" small avatarUrl={account.avatarUrl} /><span>{account.name}</span><ChevronDown size={14} />
          </button>
          {menuOpen && <div className="account-menu-popover" id="account-menu-options" role="menu" aria-label="Opciones de cuenta">
            <div className="account-menu-heading"><Avatar initials={initialsFor(account.name)} color="dark" small avatarUrl={account.avatarUrl} /><span><strong>{account.name}</strong><small>{account.email}</small></span></div>
            <button role="menuitem" onClick={() => { setMenuOpen(false); onOpenProfile(); }}><Camera size={15} /><span>Mi Perfil</span><ChevronRight size={14} /></button>
            <div className="account-menu-separator" />
            <button role="menuitem" className="account-signout" onClick={onSignOut}><LogOut size={15} /><span>Cerrar sesión</span></button>
          </div>}
        </div>
        <button className="mobile-create" onClick={onCreate} aria-label="Crear evento"><Plus size={19} /></button>
      </div>
    </header>
  );
}

function Overview({ goTo, events, name, onCreate }: { goTo: (section: Section) => void; events: CalendarEvent[]; name: string; onCreate: () => void }) {
  const todayEvents = events.filter((event) => event.day === localDay(new Date()));
  return (
    <div className="page-content">
      <div className="welcome-row">
        <div><p className="eyebrow">{new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long" }).format(new Date()).toUpperCase()}</p><h1>Hola, {name}<span>.</span></h1><p className="muted-copy">Tu espacio de trabajo está listo.</p></div>
        <button className="button button-primary" onClick={onCreate}><Plus size={17} /> Crear evento</button>
      </div>
      <section className="hero-card">
        <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
        <div className="hero-copy"><span className="live-label"><i /> ENIGMAMEET</span><h2>Conecta con tu equipo</h2><p>Organiza tus conversaciones y actividades desde aquí.</p><button className="button button-light" onClick={onCreate}><Plus size={16} /> Crear evento</button></div>
        <div className="hero-watermark">E</div>
      </section>
      <section className="stats-grid">
        <article className="stat-card"><span className="stat-icon icon-red"><MessageCircle size={17} /></span><span className="stat-label">Conversaciones</span><strong>0</strong><button className="inline-link" onClick={() => goTo("Mensajes")}>Ver mensajes <ArrowUpRight size={13} /></button></article>
        <article className="stat-card"><span className="stat-icon icon-neutral"><CalendarDays size={17} /></span><span className="stat-label">Eventos hoy</span><strong>{todayEvents.length}</strong><button className="inline-link" onClick={() => goTo("Calendario")}>Ver calendario <ArrowUpRight size={13} /></button></article>
        <article className="stat-card"><span className="stat-icon icon-neutral"><Users size={17} /></span><span className="stat-label">Contactos</span><strong>0</strong><button className="inline-link" onClick={() => goTo("Contactos")}>Ver contactos <ArrowUpRight size={13} /></button></article>
      </section>
      <div className="dashboard-grid">
        <section className="panel events-panel"><div className="panel-heading"><div><p className="eyebrow">AGENDA</p><h2>Lo que viene</h2></div><button className="text-button" onClick={() => goTo("Calendario")}>Ver calendario <ArrowUpRight size={14} /></button></div>
          {todayEvents.length ? todayEvents.map((event) => <div className="event-row" key={event.id}><div className="event-time"><strong>{event.time}</strong></div><div className="event-line"><i /></div><div className="event-info"><strong>{event.title}</strong><span>{event.tag}</span></div></div>) : <p className="empty-copy">No tienes eventos para hoy.</p>}
          <button className="add-event-row" onClick={onCreate}><Plus size={15} /> Añadir evento</button>
        </section>
        <section className="panel conversations-panel"><div className="panel-heading"><div><p className="eyebrow">AL DÍA</p><h2>Conversaciones</h2></div><button className="text-button" onClick={() => goTo("Mensajes")}>Ver todas <ArrowUpRight size={14} /></button></div>
          <p className="empty-copy">Todavía no tienes conversaciones.</p>
        </section>
      </div>
      <div className="ecosystem-note"><span className="ecosystem-mark">E</span><span><strong>Parte de EnigmaEcosystem</strong><small>Tu equipo, conectado y sincronizado.</small></span><span className="ecosystem-status"><i /> Sistema operativo</span></div>
    </div>
  );
}

function Messages() {
  return <div className="page-content subpage"><div className="page-title-row"><div><p className="eyebrow">TU ESPACIO</p><h1>Mensajes</h1><p className="muted-copy">Tus conversaciones aparecerán aquí.</p></div></div>
    <section className="panel empty-panel"><MessageCircle size={24} /><strong>No tienes conversaciones</strong><span>Cuando inicies una conversación, la encontrarás aquí.</span></section>
  </div>;
}

function Calendar({ events, onCreate }: { events: CalendarEvent[]; onCreate: () => void }) {
  const [month, setMonth] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => localDay(new Date()));
  const days = useMemo(() => {
    const start = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (start.getDay() + 6) % 7;
    return Array.from({ length: 42 }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index - offset + 1));
  }, [month]);
  const displayMonth = new Intl.DateTimeFormat("es", { month: "long", year: "numeric" }).format(month);
  const selectedEvents = events.filter((event) => event.day === selectedDay);
  return <div className="page-content subpage"><div className="page-title-row"><div><p className="eyebrow">PLANIFICA EN EQUIPO</p><h1>Calendario</h1><p className="muted-copy">Ideas y encuentros, a tiempo.</p></div><button className="button button-primary" onClick={onCreate}><Plus size={16} /> Crear evento</button></div>
    <div className="calendar-layout"><section className="panel month-panel"><div className="month-header"><div><h2>{displayMonth}</h2><span>Tu agenda compartida</span></div><div className="month-actions"><button className="today-button" onClick={() => { setMonth(new Date()); setSelectedDay(localDay(new Date())); }}>Hoy</button><button className="small-icon" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Mes anterior"><ChevronLeft size={17} /></button><button className="small-icon" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Mes siguiente"><ChevronRight size={17} /></button></div></div>
      <div className="calendar-grid weekday-grid">{["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => <span key={day}>{day}</span>)}</div><div className="calendar-grid day-grid">{days.map((day) => { const key = localDay(day); const inMonth = day.getMonth() === month.getMonth(); const hasEvent = events.some((event) => event.day === key); return <button key={key} className={`day-cell${inMonth ? "" : " day-muted"}${selectedDay === key ? " day-selected" : ""}${key === localDay(new Date()) ? " day-today" : ""}`} onClick={() => setSelectedDay(key)}><span>{day.getDate()}</span>{hasEvent && <i />}</button>; })}</div>
    </section><aside className="panel day-events"><div className="day-events-head"><div><p className="eyebrow">AGENDA DEL DÍA</p><h2>{new Intl.DateTimeFormat("es", { day: "numeric", month: "long" }).format(new Date(`${selectedDay}T12:00:00`))}</h2></div><button className="small-icon" onClick={onCreate} aria-label="Añadir evento"><Plus size={17} /></button></div>{selectedEvents.length ? selectedEvents.map((event) => <article className="day-event-card" key={event.id}><span className="event-color" /><div><strong>{event.title}</strong><small>{event.time} · {event.tag}</small></div><MoreHorizontal size={16} /></article>) : <div className="empty-calendar"><CalendarDays size={24} /><strong>Un día despejado</strong><span>No hay eventos para esta fecha.</span></div>}<button className="add-event-row" onClick={onCreate}><Plus size={15} /> Crear un evento</button></aside></div>
    <section className="panel upcoming-panel"><div className="panel-heading"><div><p className="eyebrow">AGENDA</p><h2>Eventos</h2></div></div>{events.length ? events.map((event) => <div className="upcoming-row" key={event.id}><span className="upcoming-date"><strong>{Number(event.day.slice(-2))}</strong><small>{new Intl.DateTimeFormat("es", { month: "short" }).format(new Date(`${event.day}T12:00:00`))}</small></span><div><strong>{event.title}</strong><span>{event.tag} · {event.time}</span></div></div>) : <p className="empty-copy">Todavía no hay eventos.</p>}</section>
  </div>;
}

function calendarEventFromApi(event: { id: string; title: string; tag: string; startsAt: string }): CalendarEvent {
  const startsAt = new Date(event.startsAt);
  return {
    id: event.id,
    title: event.title,
    tag: event.tag,
    day: localDay(startsAt),
    time: startsAt.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
  };
}

function EventDialog({ onClose, onSave }: { onClose: () => void; onSave: (event: CalendarEventDraft) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const day = String(form.get("day") || localDay(new Date()));
    const time = String(form.get("time"));
    const startsAt = new Date(`${day}T${time}`);
    const localTime = `${String(startsAt.getHours()).padStart(2, "0")}:${String(startsAt.getMinutes()).padStart(2, "0")}`;
    if (Number.isNaN(startsAt.getTime()) || localDay(startsAt) !== day || localTime !== time) {
      setError("La fecha o la hora del evento no son válidas.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSave({ title: String(form.get("title")), tag: String(form.get("tag")), startsAt: startsAt.toISOString() });
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo guardar el evento.");
    } finally {
      setBusy(false);
    }
  }
  return <div className="dialog-backdrop" onClick={onClose}><section className="event-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" onClick={(event) => event.stopPropagation()}><div className="dialog-heading"><div><p className="eyebrow">AGENDA</p><h2 id="dialog-title">Crear evento</h2></div><button className="icon-button" onClick={onClose} aria-label="Cerrar"><X size={19} /></button></div><form onSubmit={submit}><label>Nombre del evento<input name="title" maxLength={180} required autoFocus /></label><div className="dialog-fields"><label>Fecha<input name="day" type="date" defaultValue={localDay(new Date())} required /></label><label>Hora<input name="time" type="time" required /></label></div><label>Tipo de evento<select name="tag"><option>Reunión de equipo</option><option>Trabajo concentrado</option><option>Presentación</option><option>Personal</option></select></label>{error && <p className="auth-error" role="alert">{error}</p>}<div className="dialog-actions"><button type="button" className="button button-secondary" onClick={onClose} disabled={busy}>Cancelar</button><button type="submit" className="button button-primary" disabled={busy}><CalendarDays size={16} />{busy ? "Guardando…" : "Guardar evento"}</button></div></form></section></div>;
}

function ProfileDialog({ account, onClose, onAccountChange }: { account: Account; onClose: () => void; onAccountChange: (account: Account) => void }) {
  const [name, setName] = useState(account.name);
  const [email, setEmail] = useState(account.email);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState(account.avatarUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview(account.avatarUrl);
      return;
    }
    const previewUrl = URL.createObjectURL(avatarFile);
    setAvatarPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [avatarFile, account.avatarUrl]);

  function chooseAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;
    event.currentTarget.value = "";
    setError("");
    setNotice("");
    if (file && file.size > 1_000_000) {
      setAvatarFile(null);
      setError("La imagen no puede superar 1 MB.");
      return;
    }
    setAvatarFile(file);
  }

  async function saveAvatar() {
    if (!avatarFile) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const form = new FormData();
      form.set("image", avatarFile);
      const response = await fetch("/api/account/avatar", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar la foto.");
      onAccountChange({ ...account, avatarUrl: result.avatarUrl });
      setAvatarFile(null);
      setNotice("Foto actualizada y disponible públicamente.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo guardar la foto.");
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (newPassword && newPassword !== confirmPassword) {
      setError("Las contraseñas nuevas no coinciden.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, currentPassword, newPassword }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo actualizar el perfil.");
      onAccountChange(result.account);
      setName(result.account.name);
      setEmail(result.account.email);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setNotice("Tu perfil se ha actualizado.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo actualizar el perfil.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="dialog-backdrop profile-backdrop" onClick={onClose}>
    <section className="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title" onClick={(event) => event.stopPropagation()}>
      <div className="dialog-heading"><div><p className="eyebrow">TU CUENTA</p><h2 id="profile-title">Mi Perfil</h2><p className="profile-intro">Mantén tu información al día.</p></div><button className="icon-button" onClick={onClose} aria-label="Cerrar"><X size={19} /></button></div>
      <div className="profile-photo-row">
        <div className="profile-avatar"><Avatar initials={initialsFor(name || account.name)} color="dark" avatarUrl={avatarPreview} /></div>
        <div className="profile-photo-copy"><strong>Foto de perfil</strong><span>PNG, JPEG o WebP · máximo 1 MB</span><label className="profile-file-button"><Camera size={14} /> Elegir imagen<input type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseAvatar} /></label></div>
        {avatarFile && <button className="button button-secondary profile-photo-save" onClick={saveAvatar} disabled={busy}><Check size={14} /> Guardar foto</button>}
      </div>
      <form className="profile-form" onSubmit={saveProfile}>
        <div className="profile-section-title"><span>Información personal</span><i /></div>
        <label>Nombre<input name="name" autoComplete="name" maxLength={120} required value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>Correo electrónico<input name="email" type="email" autoComplete="email" maxLength={255} required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <div className="profile-section-title password-section-title"><span>Seguridad</span><i /></div>
        <p className="profile-password-hint">Deja estos campos vacíos si no quieres cambiar tu contraseña.</p>
        <label>Contraseña actual<input name="currentPassword" type="password" autoComplete="current-password" maxLength={128} value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></label>
        <div className="dialog-fields"><label>Nueva contraseña<input name="newPassword" type="password" autoComplete="new-password" minLength={10} maxLength={128} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></label><label>Confirmar contraseña<input name="confirmPassword" type="password" autoComplete="new-password" minLength={10} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label></div>
        <p className="profile-feedback" aria-live="polite">{error ? <span className="auth-error">{error}</span> : notice ? <span className="profile-success"><Check size={14} />{notice}</span> : null}</p>
        <div className="dialog-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancelar</button><button type="submit" className="button button-primary" disabled={busy}>{busy ? "Guardando…" : "Guardar cambios"}</button></div>
      </form>
    </section>
  </div>;
}

export default function Dashboard({ account }: { account: Account }) {
  const router = useRouter();
  const [currentAccount, setCurrentAccount] = useState(account);
  const [section, setSection] = useState<Section>("Inicio");
  const [createOpen, setCreateOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);
  const [incomingBusy, setIncomingBusy] = useState(false);
  const [callError, setCallError] = useState("");
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [eventError, setEventError] = useState("");
  useEffect(() => setCurrentAccount(account), [account]);

  useEffect(() => {
    let stopped = false;
    async function loadEvents() {
      try {
        const response = await fetch("/api/events", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "No se pudieron cargar los eventos.");
        if (!stopped) setEvents(result.events.map(calendarEventFromApi));
      } catch (reason) {
        if (!stopped) setEventError(reason instanceof Error ? reason.message : "No se pudieron cargar los eventos.");
      }
    }
    void loadEvents();
    return () => { stopped = true; };
  }, []);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function checkIncomingCalls() {
      if (activeCall || incomingCall) return;
      try {
        const response = await fetch("/api/calls", { cache: "no-store" });
        const result = await response.json();
        if (response.ok && !stopped && result.incomingCalls?.length) setIncomingCall(result.incomingCalls[0]);
      } catch {
        // Keep polling; a transient database failure should not hide later invitations.
      } finally {
        if (!stopped && !activeCall && !incomingCall) timer = setTimeout(checkIncomingCalls, 3000);
      }
    }
    void checkIncomingCalls();
    return () => { stopped = true; clearTimeout(timer); };
  }, [activeCall, incomingCall]);

  async function startCall(contact: SavedContact, kind: CallKind) {
    if (activeCall || incomingCall) return;
    setCallError("");
    try {
      const response = await fetch("/api/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contactId: contact.id, kind }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo iniciar la llamada.");
      setActiveCall({ id: result.callId, kind, isCaller: true, peer: contact });
    } catch (reason) {
      setCallError(reason instanceof Error ? reason.message : "No se pudo iniciar la llamada.");
    }
  }

  async function acceptIncomingCall() {
    if (!incomingCall) return;
    setIncomingBusy(true);
    setCallError("");
    try {
      const response = await fetch(`/api/calls/${encodeURIComponent(incomingCall.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "La llamada ya no está disponible.");
      setActiveCall({ ...incomingCall, isCaller: false });
      setIncomingCall(null);
    } catch (reason) {
      setCallError(reason instanceof Error ? reason.message : "No se pudo contestar la llamada.");
      setIncomingCall(null);
    } finally {
      setIncomingBusy(false);
    }
  }

  async function declineIncomingCall() {
    if (!incomingCall) return;
    setIncomingBusy(true);
    try {
      await fetch(`/api/calls/${encodeURIComponent(incomingCall.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "decline" }),
      });
    } finally {
      setIncomingCall(null);
      setIncomingBusy(false);
    }
  }
  async function signOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.refresh();
    }
  }
  async function saveEvent(event: CalendarEventDraft) {
    const response = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: event.title, tag: event.tag, startsAt: event.startsAt }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "No se pudo guardar el evento.");
    setEvents((current) => [...current, calendarEventFromApi(result.event)]);
    setEventError("");
  }
  const sectionContent = () => {
    if (section === "Mensajes") return <Messages />;
    if (section === "Calendario") return <Calendar events={events} onCreate={() => setCreateOpen(true)} />;
    if (section === "Llamadas") return <CallsPage onStartCall={startCall} />;
    if (section === "Contactos") return <ContactsPage onStartCall={startCall} />;
    return <Overview goTo={setSection} events={events} name={currentAccount.name} onCreate={() => setCreateOpen(true)} />;
  };
  return <main className="app-shell"><aside className="sidebar"><a className="brand" href="#inicio" onClick={(event) => { event.preventDefault(); setSection("Inicio"); }}><span className="brand-mark">E</span><span className="brand-name"><strong>ENIGMA</strong><small>MEET</small></span></a><div className="workspace-switch"><span className="workspace-avatar">{currentAccount.avatarUrl ? <img src={currentAccount.avatarUrl} alt="" /> : initialsFor(currentAccount.name)}</span><span><strong>{currentAccount.name}</strong><small>Cuenta personal</small></span></div><div className="nav-caption">MENÚ PRINCIPAL</div><nav className="main-nav">{navigation.map(({ name, icon: Icon }) => <button className={`nav-item${section === name ? " nav-active" : ""}`} onClick={() => setSection(name)} key={name}><Icon size={18} strokeWidth={1.8} /><span>{name}</span></button>)}</nav><div className="sidebar-bottom"><button className="nav-item"><Settings2 size={18} strokeWidth={1.8} /><span>Configuración</span></button><button className="nav-item"><CircleHelp size={18} strokeWidth={1.8} /><span>Ayuda</span></button><div className="sidebar-profile"><Avatar initials={initialsFor(currentAccount.name)} color="dark" small avatarUrl={currentAccount.avatarUrl} /><span><strong>{currentAccount.name}</strong><small>{currentAccount.email}</small></span><MoreHorizontal size={18} /></div></div></aside>
    <div className="main-area"><Header section={section} account={currentAccount} onCreate={() => setCreateOpen(true)} onOpenProfile={() => setProfileOpen(true)} onSignOut={signOut} />{sectionContent()}<footer className="app-footer"><span>ENIGMA MEET <i>·</i> ENIGMA STUDIOS</span><a href="https://enigma-ecosystem.vercel.app" target="_blank" rel="noreferrer"><span className="ecosystem-footer-dot" /> EnigmaEcosystem <ArrowUpRight size={12} /></a></footer></div>
    {createOpen && <EventDialog onClose={() => setCreateOpen(false)} onSave={saveEvent} />}
    {callError && <div className="call-toast" role="alert"><span>{callError}</span><button onClick={() => setCallError("")} aria-label="Cerrar mensaje"><X size={15} /></button></div>}
    {eventError && <div className="call-toast" role="alert"><span>{eventError}</span><button onClick={() => setEventError("")} aria-label="Cerrar mensaje"><X size={15} /></button></div>}
    {incomingCall && !activeCall && <IncomingCallDialog call={incomingCall} busy={incomingBusy} onAccept={acceptIncomingCall} onDecline={declineIncomingCall} />}
    {activeCall && <CallRoom call={activeCall} currentUserId={currentAccount.id} onClose={() => setActiveCall(null)} />}
    {profileOpen && <ProfileDialog account={currentAccount} onClose={() => setProfileOpen(false)} onAccountChange={(updated) => { setCurrentAccount(updated); router.refresh(); }} />}
  </main>;
}