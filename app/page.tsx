"use client";

import {
  ArrowDownLeft, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown, ChevronLeft,
  ChevronRight, CircleHelp, Clock3, LayoutDashboard, MessageCircle, Mic, MoreHorizontal,
  Paperclip, Phone, Plus, Search, Send, Settings2, Sparkles, Users, Video, X,
  type LucideIcon,
} from "lucide-react";
import { FormEvent, useMemo, useState } from "react";

type Section = "Inicio" | "Mensajes" | "Calendario" | "Llamadas" | "Contactos";
type CalendarEvent = { id: number; title: string; time: string; tag: string; day: string };
type ChatMessage = { text: string; time: string; mine: boolean };

const navigation: { name: Section; icon: LucideIcon; badge?: string }[] = [
  { name: "Inicio", icon: LayoutDashboard },
  { name: "Mensajes", icon: MessageCircle, badge: "3" },
  { name: "Calendario", icon: CalendarDays },
  { name: "Llamadas", icon: Video },
  { name: "Contactos", icon: Users },
];

const people = [
  { name: "Sofía Ramírez", role: "Diseñadora de producto", initials: "SR", color: "coral", online: true },
  { name: "Mateo Torres", role: "Desarrollador", initials: "MT", color: "sand", online: true },
  { name: "Valentina Cruz", role: "Marketing", initials: "VC", color: "plum", online: false },
  { name: "Diego Herrera", role: "Líder de proyecto", initials: "DH", color: "sage", online: true },
];

const starterChats = [
  { name: "Sofía Ramírez", initials: "SR", color: "coral", text: "¡Perfecto! Nos vemos en la reunión ✨", time: "10:42", unread: 2, group: false },
  { name: "Equipo de producto", initials: "EP", color: "dark", text: "Mateo: Ya subí los cambios", time: "09:58", unread: 1, group: true },
  { name: "Mateo Torres", initials: "MT", color: "sand", text: "¿Puedes revisar el prototipo?", time: "Ayer", unread: 0, group: false },
  { name: "Valentina Cruz", initials: "VC", color: "plum", text: "Gracias por compartirlo", time: "Ayer", unread: 0, group: false },
];

const initialMessages: Record<string, ChatMessage[]> = {
  "Sofía Ramírez": [
    { text: "¡Hola! ¿Pudiste ver las nuevas pantallas?", time: "10:35", mine: false },
    { text: "Sí, quedaron increíbles. Me encanta el nuevo flujo 🙌", time: "10:38", mine: true },
    { text: "¡Perfecto! Nos vemos en la reunión ✨", time: "10:42", mine: false },
  ],
  "Equipo de producto": [
    { text: "Buenos días equipo, dejo por aquí el resumen de ayer.", time: "09:31", mine: false },
    { text: "Mateo: Ya subí los cambios", time: "09:58", mine: false },
  ],
  "Mateo Torres": [{ text: "¿Puedes revisar el prototipo?", time: "Ayer", mine: false }],
  "Valentina Cruz": [{ text: "Gracias por compartirlo", time: "Ayer", mine: false }],
};

const localDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

function Avatar({ initials, color = "coral", online = false, small = false }: { initials: string; color?: string; online?: boolean; small?: boolean }) {
  return <span className={`avatar avatar-${color}${small ? " avatar-small" : ""}`}>{initials}{online && <i className="online-dot" />}</span>;
}

function Header({ section, onCreate }: { section: Section; onCreate: () => void }) {
  return (
    <header className="topbar">
      <div className="breadcrumb"><span>Espacio de trabajo</span><ChevronRight size={14} /><strong>{section}</strong></div>
      <div className="topbar-actions">
        <label className="search-box"><Search size={16} /><input placeholder="Buscar en EnigmaMeet" aria-label="Buscar" /><kbd>⌘ K</kbd></label>
        <button className="icon-button notification-button" aria-label="Notificaciones"><Bell size={18} /><i /></button>
        <button className="avatar-button" aria-label="Perfil"><Avatar initials="AM" color="dark" small /><span>Alex Morgan</span><ChevronDown size={14} /></button>
        <button className="mobile-create" onClick={onCreate} aria-label="Crear evento"><Plus size={19} /></button>
      </div>
    </header>
  );
}

function Overview({ goTo, events, startCall, onCreate }: { goTo: (section: Section) => void; events: CalendarEvent[]; startCall: () => void; onCreate: () => void }) {
  const todayEvents = events.filter((event) => event.day === localDay(new Date()));
  return (
    <div className="page-content">
      <div className="welcome-row">
        <div><p className="eyebrow">{new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long" }).format(new Date()).toUpperCase()}</p><h1>Tu día, en conexión<span>.</span></h1><p className="muted-copy">Todo lo importante de tu equipo, en un solo lugar.</p></div>
        <button className="button button-primary" onClick={onCreate}><Plus size={17} /> Crear evento</button>
      </div>
      <section className="hero-card">
        <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
        <div className="hero-copy"><span className="live-label"><i /> PRÓXIMA REUNIÓN</span><h2>Sync de producto</h2><p>Con Sofía, Mateo y 2 más</p><div className="hero-meta"><span><Clock3 size={15} /> 11:00 — 11:45</span><span className="meta-divider" /><span>En 18 minutos</span></div><button className="button button-light" onClick={startCall}><Video size={16} /> Abrir sala</button></div>
        <div className="hero-avatars"><Avatar initials="SR" color="coral" /><Avatar initials="MT" color="sand" /><Avatar initials="VC" color="plum" /><span className="more-people">+2</span></div>
        <div className="hero-watermark">E</div>
      </section>
      <section className="stats-grid">
        <article className="stat-card"><span className="stat-icon icon-red"><MessageCircle size={17} /></span><span className="stat-label">Mensajes sin leer</span><strong>3</strong><button className="inline-link" onClick={() => goTo("Mensajes")}>Ver mensajes <ArrowUpRight size={13} /></button></article>
        <article className="stat-card"><span className="stat-icon icon-neutral"><CalendarDays size={17} /></span><span className="stat-label">Eventos hoy</span><strong>{todayEvents.length}</strong><button className="inline-link" onClick={() => goTo("Calendario")}>Ver calendario <ArrowUpRight size={13} /></button></article>
        <article className="stat-card"><span className="stat-icon icon-neutral"><Users size={17} /></span><span className="stat-label">Personas activas</span><strong>8<span className="stat-suffix"> / 12</span></strong><div className="online-caption"><i /> 3 personas conectadas</div></article>
      </section>
      <div className="dashboard-grid">
        <section className="panel events-panel"><div className="panel-heading"><div><p className="eyebrow">AGENDA</p><h2>Lo que viene</h2></div><button className="text-button" onClick={() => goTo("Calendario")}>Ver calendario <ArrowUpRight size={14} /></button></div>
          {todayEvents.map((event) => <div className="event-row" key={event.id}><div className="event-time"><strong>{event.time}</strong><span>AM</span></div><div className="event-line"><i /></div><div className="event-info"><strong>{event.title}</strong><span>{event.tag}</span></div><button className="small-icon" aria-label={`Más opciones para ${event.title}`}><MoreHorizontal size={17} /></button></div>)}
          <button className="add-event-row" onClick={onCreate}><Plus size={15} /> Añadir evento</button>
        </section>
        <section className="panel conversations-panel"><div className="panel-heading"><div><p className="eyebrow">AL DÍA</p><h2>Conversaciones</h2></div><button className="text-button" onClick={() => goTo("Mensajes")}>Ver todas <ArrowUpRight size={14} /></button></div>
          {starterChats.slice(0, 3).map((chat) => <button className="conversation-row" key={chat.name} onClick={() => goTo("Mensajes")}><Avatar initials={chat.initials} color={chat.color} online={chat.name === "Sofía Ramírez"} small /><span className="conversation-details"><strong>{chat.name}</strong><small>{chat.text}</small></span><time>{chat.time}</time>{chat.unread > 0 && <i className="unread-dot" />}</button>)}
        </section>
      </div>
      <div className="ecosystem-note"><span className="ecosystem-mark">E</span><span><strong>Parte de EnigmaEcosystem</strong><small>Tu equipo, conectado y sincronizado.</small></span><span className="ecosystem-status"><i /> Sistema operativo</span></div>
    </div>
  );
}

function Messages({ messages, setMessages }: { messages: Record<string, ChatMessage[]>; setMessages: (messages: Record<string, ChatMessage[]>) => void }) {
  const [selected, setSelected] = useState("Sofía Ramírez");
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const chatList = starterChats.filter((chat) => chat.name.toLowerCase().includes(search.toLowerCase()));
  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages({ ...messages, [selected]: [...(messages[selected] ?? []), { text, time: new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" }), mine: true }] });
    setDraft("");
  }
  return <div className="page-content subpage"><div className="page-title-row"><div><p className="eyebrow">TU EQUIPO</p><h1>Mensajes</h1><p className="muted-copy">Conversaciones que acercan ideas.</p></div><button className="button button-primary"><Plus size={16} /> Nuevo chat</button></div>
    <div className="chat-window"><aside className="chat-list"><div className="chat-list-top"><strong>Mensajes <span>4</span></strong><button className="small-icon" aria-label="Nuevo mensaje"><Plus size={17} /></button></div><label className="chat-search"><Search size={14} /><input placeholder="Buscar conversación" value={search} onChange={(e) => setSearch(e.target.value)} /></label><div className="chat-filters"><button className="filter-active">Todos</button><button>Sin leer</button><button>Grupos</button></div>
      {chatList.map((chat) => <button key={chat.name} className={`chat-list-item${selected === chat.name ? " selected" : ""}`} onClick={() => setSelected(chat.name)}><Avatar initials={chat.initials} color={chat.color} online={chat.name === "Sofía Ramírez"} small /><span className="conversation-details"><strong>{chat.name}</strong><small>{chat.text}</small></span><span className="chat-item-meta"><time>{chat.time}</time>{chat.unread > 0 && <i className="unread-pill">{chat.unread}</i>}</span></button>)}
    </aside><section className="chat-main"><header className="chat-header"><Avatar initials={selected === "Sofía Ramírez" ? "SR" : selected === "Equipo de producto" ? "EP" : selected === "Mateo Torres" ? "MT" : "VC"} color={selected === "Sofía Ramírez" ? "coral" : selected === "Equipo de producto" ? "dark" : selected === "Mateo Torres" ? "sand" : "plum"} online={selected === "Sofía Ramírez"} small /><span><strong>{selected}</strong><small><i className="online-dot-inline" /> {selected === "Sofía Ramírez" ? "En línea" : "Última vez hace un rato"}</small></span><div className="chat-header-actions"><button className="icon-button" aria-label="Llamada de voz"><Phone size={17} /></button><button className="icon-button" aria-label="Videollamada"><Video size={18} /></button><button className="icon-button" aria-label="Más opciones"><MoreHorizontal size={18} /></button></div></header>
      <div className="chat-date"><span>HOY</span></div><div className="message-list">{(messages[selected] ?? []).map((message, index) => <div className={`message-line${message.mine ? " message-mine" : ""}`} key={`${message.time}-${index}`}><div className="message-bubble">{message.text}<small>{message.time}{message.mine && <Check size={12} />}</small></div></div>)}</div>
      <form className="message-composer" onSubmit={sendMessage}><button type="button" className="icon-button" aria-label="Adjuntar archivo"><Paperclip size={18} /></button><input placeholder="Escribe un mensaje…" value={draft} onChange={(e) => setDraft(e.target.value)} /><button type="button" className="icon-button" aria-label="Añadir reacción"><Sparkles size={17} /></button><button type="submit" className="send-button" aria-label="Enviar mensaje"><Send size={17} /></button></form></section></div>
  </div>;
}

function Calendar({ events, setEvents, onCreate }: { events: CalendarEvent[]; setEvents: (events: CalendarEvent[]) => void; onCreate: () => void }) {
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
    <section className="panel upcoming-panel"><div className="panel-heading"><div><p className="eyebrow">PRÓXIMAMENTE</p><h2>Eventos de tu equipo</h2></div><button className="text-button" onClick={() => setEvents([...events])}>Ver agenda <ArrowUpRight size={14} /></button></div>{events.map((event) => <div className="upcoming-row" key={event.id}><span className="upcoming-date"><strong>{Number(event.day.slice(-2))}</strong><small>{new Intl.DateTimeFormat("es", { month: "short" }).format(new Date(`${event.day}T12:00:00`))}</small></span><div><strong>{event.title}</strong><span>{event.tag} · {event.time}</span></div><span className="upcoming-chip">En equipo</span></div>)}</section>
  </div>;
}

function Calls({ startCall }: { startCall: () => void }) {
  return <div className="page-content subpage"><div className="page-title-row"><div><p className="eyebrow">HABLA, COMPARTE, CONECTA</p><h1>Llamadas</h1><p className="muted-copy">Tus reuniones y conversaciones de voz.</p></div><button className="button button-primary" onClick={startCall}><Video size={16} /> Iniciar llamada</button></div>
    <section className="call-feature"><div className="call-feature-copy"><span className="live-label"><i /> SALA DE REUNIÓN</span><h2>Una buena idea<br />empieza hablando.</h2><p>Reúne a tu equipo para conversar y compartir ideas.</p><button className="button button-light" onClick={startCall}><Video size={16} /> Probar sala de llamada</button></div><div className="call-feature-art"><div className="call-orb"><Video size={35} /></div><span className="call-art-dot dot-a" /><span className="call-art-dot dot-b" /><span className="call-art-dot dot-c" /></div></section>
    <section className="panel recent-calls"><div className="panel-heading"><div><p className="eyebrow">ACTIVIDAD</p><h2>Llamadas recientes</h2></div><button className="text-button">Ver historial <ArrowUpRight size={14} /></button></div>{[{ name: "Sofía Ramírez", initials: "SR", kind: "Videollamada", time: "Hoy, 09:30", incoming: true }, { name: "Equipo de producto", initials: "EP", kind: "Llamada de voz · 4 personas", time: "Ayer, 16:15", incoming: false }, { name: "Mateo Torres", initials: "MT", kind: "Videollamada", time: "Ayer, 11:04", incoming: true }].map((call) => <div className="call-history-row" key={call.name}><Avatar initials={call.initials} color={call.initials === "SR" ? "coral" : call.initials === "MT" ? "sand" : "dark"} small /><span><strong>{call.name}</strong><small>{call.kind}</small></span><time>{call.incoming ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}{call.time}</time><button className="small-icon" aria-label={`Volver a llamar a ${call.name}`} onClick={startCall}><Phone size={16} /></button></div>)}</section>
    <p className="demo-notice"><Sparkles size={15} /> La sala es una vista previa; conecta un proveedor de llamadas para habilitar audio y vídeo en vivo.</p>
  </div>;
}

function Contacts({ startCall }: { startCall: () => void }) {
  return <div className="page-content subpage"><div className="page-title-row"><div><p className="eyebrow">PERSONAS</p><h1>Contactos</h1><p className="muted-copy">Tu equipo, a solo un mensaje.</p></div><button className="button button-primary"><Plus size={16} /> Invitar personas</button></div><div className="contact-grid">{people.map((person) => <article className="contact-card" key={person.name}><Avatar initials={person.initials} color={person.color} online={person.online} /><div className="contact-person"><strong>{person.name}</strong><span>{person.role}</span></div><div className="contact-actions"><button className="icon-button" aria-label={`Mensaje a ${person.name}`}><MessageCircle size={17} /></button><button className="icon-button" aria-label={`Llamar a ${person.name}`} onClick={startCall}><Phone size={16} /></button></div></article>)}</div><div className="invite-card"><div className="invite-icon"><Users size={20} /></div><div><strong>¿Falta alguien en tu equipo?</strong><span>Invita a más personas para colaborar en EnigmaMeet.</span></div><button className="button button-secondary">Invitar equipo <ArrowUpRight size={14} /></button></div></div>;
}

function EventDialog({ onClose, onSave }: { onClose: () => void; onSave: (event: CalendarEvent) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const day = String(form.get("day") || localDay(new Date()));
    onSave({ id: Date.now(), title: String(form.get("title")), time: String(form.get("time")), tag: String(form.get("tag")), day });
    onClose();
  }
  return <div className="dialog-backdrop" onClick={onClose}><section className="event-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" onClick={(event) => event.stopPropagation()}><div className="dialog-heading"><div><p className="eyebrow">AGENDA DE EQUIPO</p><h2 id="dialog-title">Crear evento</h2></div><button className="icon-button" onClick={onClose} aria-label="Cerrar"><X size={19} /></button></div><form onSubmit={submit}><label>Nombre del evento<input name="title" placeholder="Ej. Revisión de diseño" required autoFocus /></label><div className="dialog-fields"><label>Fecha<input name="day" type="date" defaultValue={localDay(new Date())} required /></label><label>Hora<input name="time" type="time" defaultValue="11:00" required /></label></div><label>Tipo de evento<select name="tag"><option>Reunión de equipo</option><option>Trabajo concentrado</option><option>Presentación</option><option>Personal</option></select></label><div className="dialog-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancelar</button><button type="submit" className="button button-primary"><CalendarDays size={16} /> Guardar evento</button></div></form></section></div>;
}

function CallDialog({ onClose }: { onClose: () => void }) {
  return <div className="dialog-backdrop" onClick={onClose}><section className="call-dialog" role="dialog" aria-modal="true" aria-labelledby="call-title" onClick={(event) => event.stopPropagation()}><button className="icon-button call-close" onClick={onClose} aria-label="Cerrar"><X size={19} /></button><div className="call-preview"><div className="call-preview-avatar"><span>AM</span><i /></div><span className="demo-pill">VISTA PREVIA</span></div><h2 id="call-title">Sala de llamada</h2><p>La interfaz está lista. Para conectar audio y vídeo en vivo, falta configurar un proveedor de llamadas.</p><div className="call-controls"><button className="call-control" aria-label="Micrófono"><Mic size={18} /></button><button className="call-control" aria-label="Vídeo"><Video size={18} /></button><button className="call-control call-end" onClick={onClose} aria-label="Finalizar llamada"><Phone size={18} /></button></div><small>La vista previa no transmite audio ni vídeo.</small></section></div>;
}

export default function Home() {
  const [section, setSection] = useState<Section>("Inicio");
  const [createOpen, setCreateOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const [messages, setMessages] = useState(initialMessages);
  const [events, setEvents] = useState<CalendarEvent[]>([
    { id: 1, title: "Sync de producto", time: "11:00", tag: "Equipo de producto", day: localDay(new Date()) },
    { id: 2, title: "Revisión de diseño", time: "13:30", tag: "Con Sofía Ramírez", day: localDay(new Date()) },
    { id: 3, title: "Planificación semanal", time: "15:00", tag: "Equipo de producto", day: localDay(new Date()) },
    { id: 4, title: "Demo de sprint", time: "10:30", tag: "Todo el equipo", day: localDay(new Date(Date.now() + 86400000)) },
  ]);
  const sectionContent = () => {
    if (section === "Mensajes") return <Messages messages={messages} setMessages={setMessages} />;
    if (section === "Calendario") return <Calendar events={events} setEvents={setEvents} onCreate={() => setCreateOpen(true)} />;
    if (section === "Llamadas") return <Calls startCall={() => setCallOpen(true)} />;
    if (section === "Contactos") return <Contacts startCall={() => setCallOpen(true)} />;
    return <Overview goTo={setSection} events={events} startCall={() => setCallOpen(true)} onCreate={() => setCreateOpen(true)} />;
  };
  return <main className="app-shell"><aside className="sidebar"><a className="brand" href="#inicio" onClick={(event) => { event.preventDefault(); setSection("Inicio"); }}><span className="brand-mark">E</span><span className="brand-name"><strong>ENIGMA</strong><small>MEET</small></span></a><button className="workspace-switch"><span className="workspace-avatar">A</span><span><strong>Acme Studio</strong><small>Espacio de trabajo</small></span><ChevronDown size={14} /></button><div className="nav-caption">MENÚ PRINCIPAL</div><nav className="main-nav">{navigation.map(({ name, icon: Icon, badge }) => <button className={`nav-item${section === name ? " nav-active" : ""}`} onClick={() => setSection(name)} key={name}><Icon size={18} strokeWidth={1.8} /><span>{name}</span>{badge && <small>{badge}</small>}</button>)}</nav><div className="sidebar-bottom"><button className="nav-item"><Settings2 size={18} strokeWidth={1.8} /><span>Configuración</span></button><button className="nav-item"><CircleHelp size={18} strokeWidth={1.8} /><span>Ayuda</span></button><div className="sidebar-profile"><Avatar initials="AM" color="dark" small /><span><strong>Alex Morgan</strong><small>Plan gratuito</small></span><MoreHorizontal size={18} /></div></div></aside>
    <div className="main-area"><Header section={section} onCreate={() => setCreateOpen(true)} />{sectionContent()}<footer className="app-footer"><span>ENIGMA MEET <i>·</i> ENIGMA STUDIOS</span><a href="https://enigma-ecosystem.vercel.app" target="_blank" rel="noreferrer"><span className="ecosystem-footer-dot" /> EnigmaEcosystem <ArrowUpRight size={12} /></a></footer></div>
    {createOpen && <EventDialog onClose={() => setCreateOpen(false)} onSave={(event) => setEvents([...events, event])} />}{callOpen && <CallDialog onClose={() => setCallOpen(false)} />}
  </main>;
}