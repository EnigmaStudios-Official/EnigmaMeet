"use client";

import {
  ArrowUpRight, Bell, CalendarDays, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, LayoutDashboard, MessageCircle, MoreHorizontal, Plus, Search, Settings2,
  Users, Video, X,
  type LucideIcon,
} from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Section = "Inicio" | "Mensajes" | "Calendario" | "Llamadas" | "Contactos";
type CalendarEvent = { id: number; title: string; time: string; tag: string; day: string };
type Account = { id: string; name: string; email: string };

const navigation: { name: Section; icon: LucideIcon }[] = [
  { name: "Inicio", icon: LayoutDashboard },
  { name: "Mensajes", icon: MessageCircle },
  { name: "Calendario", icon: CalendarDays },
  { name: "Llamadas", icon: Video },
  { name: "Contactos", icon: Users },
];

const localDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const initialsFor = (name: string) => name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");

function Avatar({ initials, color = "coral", online = false, small = false }: { initials: string; color?: string; online?: boolean; small?: boolean }) {
  return <span className={`avatar avatar-${color}${small ? " avatar-small" : ""}`}>{initials}{online && <i className="online-dot" />}</span>;
}

function Header({ section, account, onCreate, onSignOut }: { section: Section; account: Account; onCreate: () => void; onSignOut: () => void }) {
  return (
    <header className="topbar">
      <div className="breadcrumb"><span>Espacio de trabajo</span><ChevronRight size={14} /><strong>{section}</strong></div>
      <div className="topbar-actions">
        <label className="search-box"><Search size={16} /><input placeholder="Buscar en EnigmaMeet" aria-label="Buscar" /><kbd>⌘ K</kbd></label>
        <button className="icon-button notification-button" aria-label="Notificaciones"><Bell size={18} /><i /></button>
        <button className="avatar-button" onClick={onSignOut} aria-label="Cerrar sesión"><Avatar initials={initialsFor(account.name)} color="dark" small /><span>Cerrar sesión</span><ChevronDown size={14} /></button>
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

function Calls({ startCall }: { startCall: () => void }) {
  return <div className="page-content subpage"><div className="page-title-row"><div><p className="eyebrow">COMUNICACIÓN</p><h1>Llamadas</h1><p className="muted-copy">Inicia una llamada con tu equipo.</p></div><button className="button button-primary" onClick={startCall}><Video size={16} /> Iniciar llamada</button></div>
    <section className="panel empty-panel"><Video size={24} /><strong>No hay llamadas recientes</strong><span>El historial de llamadas aparecerá aquí.</span></section>
  </div>;
}

function Contacts() {
  return <div className="page-content subpage"><div className="page-title-row"><div><p className="eyebrow">PERSONAS</p><h1>Contactos</h1><p className="muted-copy">Tus contactos aparecerán aquí.</p></div></div>
    <section className="panel empty-panel"><Users size={24} /><strong>No tienes contactos</strong><span>Cuando añadas contactos, los encontrarás aquí.</span></section>
  </div>;
}

function EventDialog({ onClose, onSave }: { onClose: () => void; onSave: (event: CalendarEvent) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const day = String(form.get("day") || localDay(new Date()));
    onSave({ id: Date.now(), title: String(form.get("title")), time: String(form.get("time")), tag: String(form.get("tag")), day });
    onClose();
  }
  return <div className="dialog-backdrop" onClick={onClose}><section className="event-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" onClick={(event) => event.stopPropagation()}><div className="dialog-heading"><div><p className="eyebrow">AGENDA</p><h2 id="dialog-title">Crear evento</h2></div><button className="icon-button" onClick={onClose} aria-label="Cerrar"><X size={19} /></button></div><form onSubmit={submit}><label>Nombre del evento<input name="title" required autoFocus /></label><div className="dialog-fields"><label>Fecha<input name="day" type="date" defaultValue={localDay(new Date())} required /></label><label>Hora<input name="time" type="time" required /></label></div><label>Tipo de evento<select name="tag"><option>Reunión de equipo</option><option>Trabajo concentrado</option><option>Presentación</option><option>Personal</option></select></label><div className="dialog-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancelar</button><button type="submit" className="button button-primary"><CalendarDays size={16} /> Guardar evento</button></div></form></section></div>;
}

function CallDialog({ onClose }: { onClose: () => void }) {
  return <div className="dialog-backdrop" onClick={onClose}><section className="call-dialog" role="dialog" aria-modal="true" aria-labelledby="call-title" onClick={(event) => event.stopPropagation()}><button className="icon-button call-close" onClick={onClose} aria-label="Cerrar"><X size={19} /></button><span className="call-unavailable-icon"><Video size={28} /></span><h2 id="call-title">Llamadas no disponibles</h2><p>El servicio de audio y vídeo todavía no está configurado.</p><button className="button button-secondary" onClick={onClose}>Cerrar</button></section></div>;
}

export default function Dashboard({ account }: { account: Account }) {
  const router = useRouter();
  const [section, setSection] = useState<Section>("Inicio");
  const [createOpen, setCreateOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  async function signOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.refresh();
    }
  }
  const sectionContent = () => {
    if (section === "Mensajes") return <Messages />;
    if (section === "Calendario") return <Calendar events={events} onCreate={() => setCreateOpen(true)} />;
    if (section === "Llamadas") return <Calls startCall={() => setCallOpen(true)} />;
    if (section === "Contactos") return <Contacts />;
    return <Overview goTo={setSection} events={events} name={account.name} onCreate={() => setCreateOpen(true)} />;
  };
  return <main className="app-shell"><aside className="sidebar"><a className="brand" href="#inicio" onClick={(event) => { event.preventDefault(); setSection("Inicio"); }}><span className="brand-mark">E</span><span className="brand-name"><strong>ENIGMA</strong><small>MEET</small></span></a><div className="workspace-switch"><span className="workspace-avatar">{initialsFor(account.name)}</span><span><strong>{account.name}</strong><small>Cuenta personal</small></span></div><div className="nav-caption">MENÚ PRINCIPAL</div><nav className="main-nav">{navigation.map(({ name, icon: Icon }) => <button className={`nav-item${section === name ? " nav-active" : ""}`} onClick={() => setSection(name)} key={name}><Icon size={18} strokeWidth={1.8} /><span>{name}</span></button>)}</nav><div className="sidebar-bottom"><button className="nav-item"><Settings2 size={18} strokeWidth={1.8} /><span>Configuración</span></button><button className="nav-item"><CircleHelp size={18} strokeWidth={1.8} /><span>Ayuda</span></button><div className="sidebar-profile"><Avatar initials={initialsFor(account.name)} color="dark" small /><span><strong>{account.name}</strong><small>{account.email}</small></span><MoreHorizontal size={18} /></div></div></aside>
    <div className="main-area"><Header section={section} account={account} onCreate={() => setCreateOpen(true)} onSignOut={signOut} />{sectionContent()}<footer className="app-footer"><span>ENIGMA MEET <i>·</i> ENIGMA STUDIOS</span><a href="https://enigma-ecosystem.vercel.app" target="_blank" rel="noreferrer"><span className="ecosystem-footer-dot" /> EnigmaEcosystem <ArrowUpRight size={12} /></a></footer></div>
    {createOpen && <EventDialog onClose={() => setCreateOpen(false)} onSave={(event) => setEvents([...events, event])} />}{callOpen && <CallDialog onClose={() => setCallOpen(false)} />}
  </main>;
}