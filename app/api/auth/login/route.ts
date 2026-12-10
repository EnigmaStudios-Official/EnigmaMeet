import { loginAccount } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "La solicitud no es válida." }, { status: 400 });
  }

  if (!body || typeof body !== "object") return Response.json({ error: "Introduce tu correo y contraseña." }, { status: 400 });
  const { email, password } = body as Record<string, unknown>;
  if (typeof email !== "string" || email.trim().length > 255 || typeof password !== "string" || password.length > 128) {
    return Response.json({ error: "Introduce un correo y contraseña válidos." }, { status: 400 });
  }

  try {
    const account = await loginAccount(email, password);
    if (!account) return Response.json({ error: "El correo o la contraseña no son correctos." }, { status: 401 });
    return Response.json({ account }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "No se pudo iniciar sesión. Inténtalo más tarde." }, { status: 503 });
  }
}