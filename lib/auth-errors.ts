export function getDatabaseErrorCode(error: unknown): string | undefined {
  const pending: unknown[] = [error];
  const visited = new Set<object>();

  while (pending.length > 0) {
    const current = pending.pop();
    if (!current || typeof current !== "object" || visited.has(current)) continue;
    visited.add(current);

    const candidate = current as { code?: unknown; cause?: unknown };
    if (typeof candidate.code === "string") return candidate.code;
    if (candidate.cause) pending.push(candidate.cause);
  }

  return undefined;
}

export function getErrorName(error: unknown): string {
  if (error instanceof Error) return error.name;
  if (error && typeof error === "object" && "name" in error && typeof error.name === "string") {
    return error.name;
  }
  return "UnknownError";
}

export function getRegistrationFailure(error: unknown) {
  const code = getDatabaseErrorCode(error);

  if (code === "23505") {
    return { status: 409, error: "Ya existe una cuenta con ese correo." };
  }

  if (code === "42P01" || code === "42703") {
    return {
      status: 503,
      error: "La base de datos no tiene el esquema de cuentas actualizado. Aplica las migraciones de Drizzle y vuelve a intentarlo.",
    };
  }

  return { status: 503, error: "No se pudo crear la cuenta. Inténtalo más tarde." };
}