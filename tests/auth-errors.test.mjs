import assert from "node:assert/strict";
import test from "node:test";
import { getDatabaseErrorCode, getErrorName, getRegistrationFailure } from "../lib/auth-errors.ts";

test("registration maps duplicate account conflicts to a useful response", () => {
  assert.deepEqual(getRegistrationFailure({ code: "23505" }), {
    status: 409,
    error: "Ya existe una cuenta con ese correo.",
  });
});

test("registration identifies missing account schema", () => {
  for (const code of ["42P01", "42703"]) {
    const failure = getRegistrationFailure({ cause: { code } });
    assert.equal(failure.status, 503);
    assert.match(failure.error, /migraciones de Drizzle/);
  }
});

test("database diagnostics read nested codes without exposing error messages", () => {
  const error = Object.assign(new Error("contains private request data"), {
    cause: Object.assign(new Error("nested database error"), { code: "08006" }),
  });

  assert.equal(getDatabaseErrorCode(error), "08006");
  assert.equal(getErrorName(error), "Error");
  assert.equal(getRegistrationFailure(error).error, "No se pudo crear la cuenta. Inténtalo más tarde.");
});