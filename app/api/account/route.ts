import { getDatabaseErrorCode } from "@/lib/auth-errors";
import { getCurrentAccount, updateAccount } from "@/lib/auth";
import { validateProfileUpdate } from "@/lib/profile-validation";

export const runtime = "nodejs";

export async function PATCH(request: Request) {
  const account = await getCurrentAccount();
  if (!account) return Response.json({ error: "Inicia sesión para editar tu perfil." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "La solicitud no es válida." }, { status: 400 });
  }

  const validation = validateProfileUpdate(body);
  if (!validation.ok) return Response.json({ error: validation.error }, { status: 400 });

  try {
    const updatedAccount = await updateAccount(account.id, validation.value);
    return Response.json({ account: updatedAccount }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.message === "CURRENT_PASSWORD_INVALID") {
      return Response.json({ error: "La contraseña actual no es correcta." }, { status: 403 });
    }
    if (getDatabaseErrorCode(error) === "23505") {
      return Response.json({ error: "Ya existe una cuenta con ese correo." }, { status: 409 });
    }
    return Response.json({ error: "No se pudo actualizar el perfil. Inténtalo más tarde." }, { status: 503 });
  }
}