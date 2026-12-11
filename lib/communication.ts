const fallbackIceServers = [{ urls: "stun:stun.l.google.com:19302" }];

export type CallSignalType = "offer" | "answer" | "candidate";
export type IceServerConfig = { urls: string | string[]; username?: string; credential?: string };

export function normalizeContactEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length > 255 || !/^[^\s@]{1,64}@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)) return null;
  return email;
}

export function normalizeCallMessage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const body = value.trim();
  return body.length > 0 && body.length <= 2000 ? body : null;
}

export function validateCallSignal(type: unknown, payload: unknown): payload is Record<string, unknown> {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  const signal = payload as Record<string, unknown>;
  if (type === "offer" || type === "answer") {
    return signal.type === type && typeof signal.sdp === "string" && signal.sdp.length > 0 && signal.sdp.length <= 16000;
  }
  if (type === "candidate") {
    return typeof signal.candidate === "string" && signal.candidate.length > 0 && signal.candidate.length <= 5000 &&
      (signal.sdpMid === null || typeof signal.sdpMid === "string" && signal.sdpMid.length <= 256) &&
      (signal.sdpMLineIndex === null || Number.isInteger(signal.sdpMLineIndex) && (signal.sdpMLineIndex as number) >= 0) &&
      (signal.usernameFragment === undefined || signal.usernameFragment === null ||
        typeof signal.usernameFragment === "string" && signal.usernameFragment.length <= 256);
  }
  return false;
}

export function parseIceServers(value: string | undefined): IceServerConfig[] {
  if (!value) return fallbackIceServers;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > 8) return fallbackIceServers;
    const servers: IceServerConfig[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return fallbackIceServers;
      const { urls, username, credential } = entry as Record<string, unknown>;
      const urlList = typeof urls === "string" ? [urls] : urls;
      if (!Array.isArray(urlList) || urlList.length === 0 || urlList.length > 4 ||
          !urlList.every((url) => typeof url === "string" && /^(stun|stuns|turn|turns):[^\s]+$/i.test(url))) return fallbackIceServers;
      const hasTurn = urlList.some((url) => /^(turn|turns):/i.test(url));
      if ((username !== undefined && typeof username !== "string") || (credential !== undefined && typeof credential !== "string") ||
          (hasTurn && (typeof username !== "string" || !username || typeof credential !== "string" || !credential)) ||
          (typeof username === "string" && username.length > 512) || (typeof credential === "string" && credential.length > 1024)) {
        return fallbackIceServers;
      }
      servers.push({ urls, ...(username ? { username } : {}), ...(credential ? { credential } : {}) } as IceServerConfig);
    }
    return servers;
  } catch {
    return fallbackIceServers;
  }
}