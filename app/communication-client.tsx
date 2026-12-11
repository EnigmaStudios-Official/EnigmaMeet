"use client";

import { Phone, Search, Trash2, UserPlus, Video } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";

export type SavedContact = { id: string; name: string; email: string; avatarUrl: string | null };
export type CallKind = "audio" | "video";

function ContactAvatar({ contact }: { contact: SavedContact }) {
  const initials = contact.name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
  return <span className="contact-avatar">{contact.avatarUrl ? <img src={contact.avatarUrl} alt="" /> : initials}</span>;
}

function ContactActions({ contact, onStartCall, onRemove }: {
  contact: SavedContact;
  onStartCall: (contact: SavedContact, kind: CallKind) => void;
  onRemove?: (contact: SavedContact) => void;
}) {
  return <div className="contact-actions">
    <button className="contact-action" onClick={() => onStartCall(contact, "audio")} aria-label={`Llamar a ${contact.name} por audio`}><Phone size={15} /></button>
    <button className="contact-action" onClick={() => onStartCall(contact, "video")} aria-label={`Videollamar a ${contact.name}`}><Video size={15} /></button>
    {onRemove && <button className="contact-action contact-remove" onClick={() => onRemove(contact)} aria-label={`Eliminar a ${contact.name} de contactos`}><Trash2 size={15} /></button>}
  </div>;
}

function ContactList({ contacts, onStartCall, onRemove }: {
  contacts: SavedContact[];
  onStartCall: (contact: SavedContact, kind: CallKind) => void;
  onRemove?: (contact: SavedContact) => void;
}) {
  if (!contacts.length) return <section className="panel empty-panel communication-empty"><UserPlus size={24} /><strong>Aún no hay contactos guardados</strong><span>Guarda una cuenta para iniciar una llamada.</span></section>;
  return <section className="panel contact-list">{contacts.map((contact) => <article className="contact-card" key={contact.id}>
    <ContactAvatar contact={contact} />
    <span className="contact-details"><strong>{contact.name}</strong><small>{contact.email}</small></span>
    <ContactActions contact={contact} onStartCall={onStartCall} onRemove={onRemove} />
  </article>)}</section>;
}

function useSavedContacts() {
  const [contacts, setContacts] = useState<SavedContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function reload() {
    setError("");
    try {
      const response = await fetch("/api/contacts", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudieron cargar los contactos.");
      setContacts(result.contacts);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudieron cargar los contactos.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void reload(); }, []);
  return { contacts, setContacts, loading, error, setError, reload };
}

export function ContactsPage({ onStartCall }: { onStartCall: (contact: SavedContact, kind: CallKind) => void }) {
  const { contacts, setContacts, loading, error, setError, reload } = useSavedContacts();
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState("");
  const [notice, setNotice] = useState("");

  async function addContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar el contacto.");
      setEmail("");
      setNotice("Contacto guardado.");
      await reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo guardar el contacto.");
    } finally {
      setSaving(false);
    }
  }

  async function removeContact(contact: SavedContact) {
    setRemovingId(contact.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/contacts/${encodeURIComponent(contact.id)}`, { method: "DELETE" });
      const result = response.status === 204 ? null : await response.json();
      if (!response.ok) throw new Error(result?.error ?? "No se pudo eliminar el contacto.");
      setContacts((previous) => previous.filter((item) => item.id !== contact.id));
      setNotice("Contacto eliminado.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo eliminar el contacto.");
    } finally {
      setRemovingId("");
    }
  }

  return <div className="page-content subpage">
    <div className="page-title-row"><div><p className="eyebrow">PERSONAS</p><h1>Contactos</h1><p className="muted-copy">Guarda cuentas para contactarles por llamada.</p></div></div>
    <section className="panel add-contact-panel">
      <div><p className="eyebrow">AÑADIR PERSONA</p><strong>Guarda un contacto</strong><span>Introduce el correo de una cuenta existente.</span></div>
      <form className="add-contact-form" onSubmit={addContact}>
        <label className="contact-email-field"><Search size={16} /><input type="email" autoComplete="email" maxLength={255} required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Correo electrónico" aria-label="Correo electrónico de contacto" /></label>
        <button className="button button-primary" disabled={saving}><UserPlus size={15} />{saving ? "Guardando…" : "Guardar contacto"}</button>
      </form>
      <p className="contact-feedback" aria-live="polite">{error ? <span className="auth-error">{error}</span> : notice}</p>
    </section>
    <div className="contact-list-heading"><div><h2>Mis contactos</h2><span>{contacts.length} guardados</span></div></div>
    {loading ? <section className="panel communication-loading">Cargando contactos…</section> : <ContactList
      contacts={contacts}
      onStartCall={onStartCall}
      onRemove={(contact) => { if (!removingId) void removeContact(contact); }}
    />}
  </div>;
}

export function CallsPage({ onStartCall }: { onStartCall: (contact: SavedContact, kind: CallKind) => void }) {
  const { contacts, loading, error, setError } = useSavedContacts();
  return <div className="page-content subpage">
    <div className="page-title-row"><div><p className="eyebrow">COMUNICACIÓN</p><h1>Llamadas</h1><p className="muted-copy">Llamadas privadas de audio o vídeo con tus contactos.</p></div></div>
    {error && <p className="auth-error communication-error">{error}<button onClick={() => setError("")}>Cerrar</button></p>}
    {loading ? <section className="panel communication-loading">Cargando contactos…</section> : <>
      <div className="contact-list-heading"><div><h2>Iniciar una llamada</h2><span>Elige una persona y el tipo de llamada.</span></div></div>
      <ContactList contacts={contacts} onStartCall={onStartCall} />
    </>}
  </div>;
}