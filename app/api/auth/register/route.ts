import { registerAccount } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "La solicitud no es válida." }, { status: 400 });
  }

  if (!body || typeof body !== "object") return Response.json({ error: "Completa todos los campos." }, { status: 400 });
  const { name, email, password } = body as Record<string, unknown>;
  if (typeof name !== "string" || name.trim().length < 1 || name.trim().length > 120 ||
      typeof email !== "string" || email.trim().length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" || password.length < 10 || password.length > 128) {
    return Response.json({ error: "Revisa los datos. La contraseña debe tener entre 10 y 128 caracteres." }, { status: 400 });
  }

  try {
    const account = await registerAccount(name, email, password);
    return Response.json({ account }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.message === "ACCOUNT_EXISTS") {
      return Response.json({ error: "Ya existe una cuenta con ese correo." }, { status: 409 });
    }
    return Response.json({ error: "No se pudo crear la cuenta. Inténtalo más tarde." }, { status: 503 });
  }
}