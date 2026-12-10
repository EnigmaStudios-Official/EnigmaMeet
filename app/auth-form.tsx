"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function AuthForm() {
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      const response = await fetch(`/api/auth/${registering ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? "No se pudo completar la solicitud.");
        return;
      }
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servicio. Inténtalo más tarde.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-shell">
    <section className="auth-card" aria-labelledby="auth-title">
      <a className="brand auth-brand" href="/" aria-label="EnigmaMeet">
        <span className="brand-mark">E</span><span className="brand-name"><strong>ENIGMA</strong><small>MEET</small></span>
      </a>
      <p className="eyebrow">TU ESPACIO DE TRABAJO</p>
      <h1 id="auth-title">{registering ? "Crea tu cuenta" : "Inicia sesión"}</h1>
      <p className="auth-description">{registering ? "Regístrate para acceder a EnigmaMeet." : "Accede a tu cuenta de EnigmaMeet."}</p>
      <form className="auth-form" onSubmit={submit}>
        {registering && <label>Nombre<input name="name" type="text" autoComplete="name" maxLength={120} required /></label>}
        <label>Correo electrónico<input name="email" type="email" autoComplete="email" maxLength={255} required /></label>
        <label>Contraseña<input name="password" type="password" autoComplete={registering ? "new-password" : "current-password"} minLength={registering ? 10 : undefined} maxLength={128} required /></label>
        {registering && <small className="password-hint">Usa entre 10 y 128 caracteres.</small>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Procesando…" : registering ? "Crear cuenta" : "Iniciar sesión"}</button>
      </form>
      <p className="auth-switch">{registering ? "¿Ya tienes una cuenta?" : "¿Aún no tienes una cuenta?"}{" "}
        <button type="button" onClick={() => { setError(""); setRegistering(!registering); }}>{registering ? "Inicia sesión" : "Crear cuenta"}</button>
      </p>
    </section>
  </main>;
}