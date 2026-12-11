export type ProfileUpdate = {
  name: string;
  email: string;
  currentPassword?: string;
  newPassword?: string;
};

export function validateProfileUpdate(input: unknown): { ok: true; value: ProfileUpdate } | { ok: false; error: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "Completa los datos de tu perfil." };
  }

  const body = input as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!name || name.length > 120 || email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Escribe un nombre y un correo válidos." };
  }

  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  if ((body.currentPassword !== undefined && typeof body.currentPassword !== "string") ||
      (body.newPassword !== undefined && typeof body.newPassword !== "string")) {
    return { ok: false, error: "Revisa los campos de contraseña." };
  }
  if (currentPassword || newPassword) {
    if (!currentPassword || !newPassword || currentPassword.length > 128 || newPassword.length < 10 || newPassword.length > 128) {
      return { ok: false, error: "Para cambiar la contraseña, introduce la actual y una nueva de entre 10 y 128 caracteres." };
    }
    return { ok: true, value: { name, email, currentPassword, newPassword } };
  }

  return { ok: true, value: { name, email } };
}