import { useState, useEffect, useCallback, useRef, createContext, useContext, useReducer } from "react";

const FONTS = `@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');`;

// ─── MOCK USERS ───────────────────────────────────────────────────────────────
const MOCK_USERS = [
  { id: "u1", name: "You", color: "#7C3AED", initials: "YO", isYou: true },
  { id: "u2", name: "Priya Sharma", color: "#0D9488", initials: "PS" },
  { id: "u3", name: "Alex Chen",   color: "#D97706", initials: "AC" },
  { id: "u4", name: "Mia Torres",  color: "#DB2777", initials: "MT" },
];

const MOCK_NOTES = [
  { id: "n1", title: "Project Kickoff", content: "Discuss timeline, assign roles, set milestones for Q2 launch. Everyone to share updates by EOD Friday.", color: "#7C3AED", createdBy: "u2", updatedAt: Date.now() - 120000, activeUsers: ["u1","u2"] },
  { id: "n2", title: "API Design Notes", content: "RESTful endpoints. Auth via JWT. Rate limit: 100 req/min per user. Need to finalize pagination strategy.", color: "#0D9488", createdBy: "u3", updatedAt: Date.now() - 300000, activeUsers: ["u3"] },
  { id: "n3", title: "Design System", content: "Tokens: colors, spacing, radius. Component library in Figma. Handoff to dev by next week. Dark mode required.", color: "#D97706", createdBy: "u1", updatedAt: Date.now() - 600000, activeUsers: ["u1","u4"] },
  { id: "n4", title: "Meeting Recap", content: "Decided to move sprint planning to Tuesdays. Retro stays Friday. Mia to own the new onboarding flow.", color: "#DB2777", createdBy: "u4", updatedAt: Date.now() - 3600000, activeUsers: [] },
];

// ─── CONTEXT ──────────────────────────────────────────────────────────────────
const AppContext = createContext();

function reducer(state, action) {
  switch (action.type) {
    case "SET_THEME": return { ...state, theme: action.payload };
    case "SET_NOTES": return { ...state, notes: action.payload };
    case "ADD_NOTE": return { ...state, notes: [action.payload, ...state.notes] };
    case "UPDATE_NOTE": return { ...state, notes: state.notes.map(n => n.id === action.payload.id ? { ...n, ...action.payload } : n) };
    case "DELETE_NOTE": return { ...state, notes: state.notes.filter(n => n.id !== action.payload) };
    case "SET_ACTIVE_NOTE": return { ...state, activeNoteId: action.payload };
    case "SET_ONLINE_USERS": return { ...state, onlineUsers: action.payload };
    case "SET_TYPING": return { ...state, typingUsers: action.payload };
    case "SET_SEARCH": return { ...state, search: action.payload };
    default: return state;
  }
}

const initialState = {
  theme: "dark",
  notes: MOCK_NOTES,
  activeNoteId: null,
  onlineUsers: ["u1", "u2"],
  typingUsers: {},
  search: "",
};

function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function timeAgo(ts) {
  const d = Math.floor((Date.now() - ts) / 1000);
  if (d < 60) return "just now";
  if (d < 3600) return `${Math.floor(d/60)}m ago`;
  if (d < 86400) return `${Math.floor(d/3600)}h ago`;
  return `${Math.floor(d/86400)}d ago`;
}

function uid() { return "n" + Math.random().toString(36).slice(2, 9); }

const NOTE_COLORS = ["#7C3AED","#0D9488","#D97706","#DB2777","#2563EB","#059669","#DC2626","#9333EA"];

// ─── STYLES ───────────────────────────────────────────────────────────────────
const getStyles = (theme) => {
  const dark = theme === "dark";
  return {
    bg: dark ? "#0E0E11" : "#F7F6F2",
    surface: dark ? "#18181C" : "#FFFFFF",
    surface2: dark ? "#1F1F25" : "#F0EEE9",
    border: dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)",
    border2: dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.14)",
    text: dark ? "#F0EFF8" : "#12111A",
    text2: dark ? "#8884A0" : "#6B6880",
    text3: dark ? "#504C65" : "#A8A4B8",
    accent: "#7C3AED",
    accentLight: dark ? "rgba(124,58,237,0.18)" : "rgba(124,58,237,0.1)",
    success: "#0D9488",
    danger: "#DC2626",
    online: "#22C55E",
    offline: dark ? "#383645" : "#D0CDD8",
    noteHover: dark ? "#1F1E28" : "#EDEAF5",
    editorBg: dark ? "#13121A" : "#FAFAFA",
  };
};

// ─── COMPONENTS ───────────────────────────────────────────────────────────────

function Avatar({ user, size = 28, showRing = false, online = false }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: user.color,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.34, fontWeight: 600, color: "#fff",
      fontFamily: "'Syne', sans-serif",
      flexShrink: 0,
      boxSizing: "border-box",
      border: showRing ? `2px solid ${user.color}` : "none",
      position: "relative",
    }}>
      {user.initials}
      {online !== null && (
        <span style={{
          position: "absolute", bottom: -1, right: -1,
          width: size * 0.28, height: size * 0.28,
          borderRadius: "50%",
          background: online ? "#22C55E" : "transparent",
          border: online ? "none" : "none",
        }} />
      )}
    </div>
  );
}

function TypingIndicator({ users }) {
  const names = users.map(u => u.name.split(" ")[0]);
  if (!names.length) return null;
  return (
    <span style={{ fontSize: 12, color: "#8884A0", display: "flex", alignItems: "center", gap: 6 }}>
      <span style={{ display: "flex", gap: 2 }}>
        {[0,1,2].map(i => <span key={i} style={{
          width: 5, height: 5, borderRadius: "50%", background: "#7C3AED",
          animation: `bounce 1.2s ${i*0.2}s infinite`,
          display: "inline-block",
        }} />)}
      </span>
      {names.join(", ")} {names.length > 1 ? "are" : "is"} typing…
    </span>
  );
}

function NoteCard({ note, isActive, onSelect, onDelete, s }) {
  const { state } = useContext(AppContext);
  const activeUsers = MOCK_USERS.filter(u => note.activeUsers.includes(u.id));
  const typingInNote = Object.entries(state.typingUsers)
    .filter(([, nid]) => nid === note.id)
    .map(([uid]) => MOCK_USERS.find(u => u.id === uid))
    .filter(Boolean);

  return (
    <div
      onClick={onSelect}
      style={{
        padding: "14px 16px",
        borderRadius: 12,
        cursor: "pointer",
        background: isActive ? s.accentLight : "transparent",
        border: `1px solid ${isActive ? "rgba(124,58,237,0.35)" : "transparent"}`,
        transition: "all 0.15s",
        position: "relative",
        userSelect: "none",
      }}
      onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = s.noteHover; }}
      onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = "transparent"; }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: note.color, flexShrink: 0, marginTop: 3 }} />
          <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 600, fontSize: 14, color: s.text, truncate: true, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {note.title || "Untitled"}
          </span>
        </div>
        <button
          onClick={e => { e.stopPropagation(); onDelete(note.id); }}
          style={{ background: "none", border: "none", cursor: "pointer", color: s.text3, padding: "2px 4px", borderRadius: 6, fontSize: 16, lineHeight: 1, flexShrink: 0, opacity: 0.6 }}
          onMouseEnter={e => { e.currentTarget.style.color = s.danger; e.currentTarget.style.opacity = 1; }}
          onMouseLeave={e => { e.currentTarget.style.color = s.text3; e.currentTarget.style.opacity = 0.6; }}
        >×</button>
      </div>

      <p style={{ margin: "6px 0 8px 16px", fontSize: 12, color: s.text2, lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
        {note.content || <em style={{ color: s.text3 }}>Empty note…</em>}
      </p>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginLeft: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {activeUsers.slice(0, 3).map((u, i) => (
            <div key={u.id} style={{ marginLeft: i > 0 ? -6 : 0 }}>
              <Avatar user={u} size={20} online={state.onlineUsers.includes(u.id)} />
            </div>
          ))}
          {activeUsers.length > 3 && <span style={{ fontSize: 11, color: s.text3, marginLeft: 2 }}>+{activeUsers.length - 3}</span>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {typingInNote.length > 0 && <TypingIndicator users={typingInNote} />}
          <span style={{ fontSize: 11, color: s.text3 }}>{timeAgo(note.updatedAt)}</span>
        </div>
      </div>
    </div>
  );
}

function Sidebar({ s }) {
  const { state, dispatch } = useContext(AppContext);
  const [search, setSearch] = useState("");
  const onlineCount = state.onlineUsers.length;

  const filtered = state.notes.filter(n =>
    n.title.toLowerCase().includes(search.toLowerCase()) ||
    n.content.toLowerCase().includes(search.toLowerCase())
  );

  function addNote() {
    const note = {
      id: uid(), title: "", content: "",
      color: NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)],
      createdBy: "u1", updatedAt: Date.now(), activeUsers: ["u1"],
    };
    dispatch({ type: "ADD_NOTE", payload: note });
    dispatch({ type: "SET_ACTIVE_NOTE", payload: note.id });
  }

  return (
    <div style={{ width: 280, flexShrink: 0, background: s.surface, borderRight: `1px solid ${s.border}`, display: "flex", flexDirection: "column", height: "100%", overflowY: "auto" }}>
      {/* Header */}
      <div style={{ padding: "16px 16px 12px", borderBottom: `1px solid ${s.border}` }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: 8, background: "#7C3AED", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <rect x="2" y="2" width="12" height="2" rx="1" fill="white"/>
                <rect x="2" y="6" width="8" height="2" rx="1" fill="white" opacity=".7"/>
                <rect x="2" y="10" width="10" height="2" rx="1" fill="white" opacity=".5"/>
              </svg>
            </div>
            <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 15, color: s.text }}>Collab Notes</span>
          </div>
          <button
            onClick={() => dispatch({ type: "SET_THEME", payload: state.theme === "dark" ? "light" : "dark" })}
            style={{ background: s.surface2, border: `1px solid ${s.border}`, borderRadius: 8, cursor: "pointer", padding: "5px 8px", fontSize: 14, color: s.text2 }}
            title="Toggle theme"
          >
            {state.theme === "dark" ? "☀️" : "🌙"}
          </button>
        </div>

        {/* Online users */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: -4 }}>
            {MOCK_USERS.map((u, i) => (
              <div key={u.id} style={{ marginLeft: i > 0 ? -8 : 0 }}>
                <Avatar user={u} size={24} showRing online={state.onlineUsers.includes(u.id)} />
              </div>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: s.online }} />
            <span style={{ fontSize: 12, color: s.text2 }}>{onlineCount} online</span>
          </div>
        </div>

        {/* Search */}
        <div style={{ position: "relative" }}>
          <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontSize: 13, color: s.text3 }}>⌕</span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search notes…"
            style={{
              width: "100%", boxSizing: "border-box",
              background: s.surface2, border: `1px solid ${s.border}`,
              borderRadius: 8, padding: "7px 10px 7px 28px",
              fontSize: 13, color: s.text, outline: "none",
              fontFamily: "inherit",
            }}
          />
        </div>
      </div>

      {/* Notes list */}
      <div style={{ flex: 1, overflowY: "auto", padding: "8px 8px" }}>
        {filtered.length === 0
          ? <div style={{ textAlign: "center", color: s.text3, fontSize: 13, padding: "32px 0" }}>No notes found</div>
          : filtered.map(note => (
            <NoteCard
              key={note.id} note={note} s={s}
              isActive={state.activeNoteId === note.id}
              onSelect={() => dispatch({ type: "SET_ACTIVE_NOTE", payload: note.id })}
              onDelete={id => {
                dispatch({ type: "DELETE_NOTE", payload: id });
                if (state.activeNoteId === id) dispatch({ type: "SET_ACTIVE_NOTE", payload: null });
              }}
            />
          ))
        }
      </div>

      {/* New note button */}
      <div style={{ padding: "12px 12px", borderTop: `1px solid ${s.border}` }}>
        <button
          onClick={addNote}
          style={{
            width: "100%", background: "#7C3AED", color: "#fff",
            border: "none", borderRadius: 10, padding: "10px",
            fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 13,
            cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            transition: "opacity 0.15s",
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = 0.85}
          onMouseLeave={e => e.currentTarget.style.opacity = 1}
        >
          <span style={{ fontSize: 16 }}>+</span> New Note
        </button>
      </div>
    </div>
  );
}

function Editor({ s }) {
  const { state, dispatch } = useContext(AppContext);
  const note = state.notes.find(n => n.id === state.activeNoteId);
  const textareaRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const [localContent, setLocalContent] = useState("");
  const [localTitle, setLocalTitle] = useState("");
  const [showColorPicker, setShowColorPicker] = useState(false);

  useEffect(() => {
    if (note) {
      setLocalTitle(note.title);
      setLocalContent(note.content);
    }
  }, [note?.id]);

  const simulateOtherTyping = useCallback((noteId) => {
    const others = MOCK_USERS.filter(u => !u.isYou);
    const randomUser = others[Math.floor(Math.random() * others.length)];
    dispatch({ type: "SET_TYPING", payload: { ...state.typingUsers, [randomUser.id]: noteId } });
    setTimeout(() => {
      dispatch({ type: "SET_TYPING", payload: {} });
    }, 2000 + Math.random() * 1500);
  }, [state.typingUsers, dispatch]);

  function handleContentChange(val) {
    setLocalContent(val);
    dispatch({ type: "UPDATE_NOTE", payload: { id: note.id, content: val, updatedAt: Date.now() } });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (Math.random() < 0.25) simulateOtherTyping(note.id);
    typingTimeoutRef.current = setTimeout(() => {}, 1500);
  }

  function handleTitleChange(val) {
    setLocalTitle(val);
    dispatch({ type: "UPDATE_NOTE", payload: { id: note.id, title: val, updatedAt: Date.now() } });
  }

  if (!note) return (
    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: s.editorBg }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 12, opacity: 0.3 }}>📝</div>
        <p style={{ color: s.text3, fontFamily: "'Syne', sans-serif", fontSize: 15 }}>Select a note or create a new one</p>
      </div>
    </div>
  );

  const activeUsersInNote = MOCK_USERS.filter(u => note.activeUsers.includes(u.id));
  const typingInNote = Object.entries(state.typingUsers)
    .filter(([, nid]) => nid === note.id)
    .map(([uid]) => MOCK_USERS.find(u => u.id === uid))
    .filter(Boolean);

  const wordCount = localContent.trim() ? localContent.trim().split(/\s+/).length : 0;
  const charCount = localContent.length;

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", background: s.editorBg, overflow: "hidden" }}>
      {/* Toolbar */}
      <div style={{ padding: "12px 24px", borderBottom: `1px solid ${s.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: s.surface }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {/* Color dot */}
          <div style={{ position: "relative" }}>
            <button
              onClick={() => setShowColorPicker(!showColorPicker)}
              style={{ width: 22, height: 22, borderRadius: "50%", background: note.color, border: "3px solid rgba(255,255,255,0.3)", cursor: "pointer", boxSizing: "border-box" }}
              title="Change note color"
            />
            {showColorPicker && (
              <div style={{ position: "absolute", top: 30, left: 0, background: s.surface, border: `1px solid ${s.border}`, borderRadius: 12, padding: 10, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, zIndex: 100, boxShadow: "0 8px 24px rgba(0,0,0,0.2)" }}>
                {NOTE_COLORS.map(c => (
                  <button key={c} onClick={() => { dispatch({ type: "UPDATE_NOTE", payload: { id: note.id, color: c } }); setShowColorPicker(false); }}
                    style={{ width: 22, height: 22, borderRadius: "50%", background: c, border: c === note.color ? "3px solid white" : "none", cursor: "pointer" }}
                  />
                ))}
              </div>
            )}
          </div>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: s.text3 }}>
            {wordCount} words · {charCount} chars
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {typingInNote.length > 0 && <TypingIndicator users={typingInNote} />}
          <div style={{ width: 1, height: 16, background: s.border }} />
          <div style={{ display: "flex", alignItems: "center", gap: -4 }}>
            {activeUsersInNote.map((u, i) => (
              <div key={u.id} style={{ marginLeft: i > 0 ? -6 : 0 }} title={u.name}>
                <Avatar user={u} size={26} showRing online={state.onlineUsers.includes(u.id)} />
              </div>
            ))}
          </div>
          <span style={{ fontSize: 11, color: s.text3 }}>editing</span>
        </div>
      </div>

      {/* Editor content */}
      <div style={{ flex: 1, overflow: "auto", padding: "32px 40px" }}>
        {/* Title */}
        <div style={{ borderLeft: `3px solid ${note.color}`, paddingLeft: 16, marginBottom: 24 }}>
          <input
            value={localTitle}
            onChange={e => handleTitleChange(e.target.value)}
            placeholder="Untitled note…"
            style={{
              background: "none", border: "none", outline: "none",
              fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 28,
              color: s.text, width: "100%",
              letterSpacing: "-0.5px",
            }}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
            <Avatar user={MOCK_USERS.find(u => u.id === note.createdBy) || MOCK_USERS[0]} size={18} online />
            <span style={{ fontSize: 12, color: s.text3, fontFamily: "'JetBrains Mono', monospace" }}>
              {MOCK_USERS.find(u => u.id === note.createdBy)?.name} · {timeAgo(note.updatedAt)}
            </span>
          </div>
        </div>

        {/* Simulated cursor tracks */}
        {typingInNote.length > 0 && (
          <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
            {typingInNote.map(u => (
              <span key={u.id} style={{
                fontSize: 11, padding: "3px 10px", borderRadius: 20,
                background: u.color + "22", color: u.color,
                fontFamily: "'JetBrains Mono', monospace",
                border: `1px solid ${u.color}44`,
              }}>
                {u.name} is editing…
              </span>
            ))}
          </div>
        )}

        {/* Content */}
        <textarea
          ref={textareaRef}
          value={localContent}
          onChange={e => handleContentChange(e.target.value)}
          placeholder="Start writing…"
          style={{
            background: "none", border: "none", outline: "none",
            fontFamily: "'JetBrains Mono', monospace", fontSize: 15,
            color: s.text2, lineHeight: 1.8,
            width: "100%", resize: "none",
            minHeight: 400,
            letterSpacing: "0.01em",
          }}
        />
      </div>
    </div>
  );
}

function OnlinePanel({ s }) {
  const { state, dispatch } = useContext(AppContext);

  function toggleOnline(uid) {
    const current = state.onlineUsers;
    if (uid === "u1") return; // Can't go offline yourself
    if (current.includes(uid)) {
      dispatch({ type: "SET_ONLINE_USERS", payload: current.filter(id => id !== uid) });
    } else {
      dispatch({ type: "SET_ONLINE_USERS", payload: [...current, uid] });
    }
  }

  return (
    <div style={{ width: 220, flexShrink: 0, background: s.surface, borderLeft: `1px solid ${s.border}`, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ padding: "16px 16px 12px", borderBottom: `1px solid ${s.border}` }}>
        <p style={{ margin: 0, fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 12, color: s.text3, textTransform: "uppercase", letterSpacing: "0.08em" }}>Team</p>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "8px" }}>
        {MOCK_USERS.map(user => {
          const isOnline = state.onlineUsers.includes(user.id);
          const activeNote = state.notes.find(n => n.activeUsers.includes(user.id));
          const isTyping = Object.entries(state.typingUsers).some(([uid]) => uid === user.id);
          return (
            <div
              key={user.id}
              onClick={() => toggleOnline(user.id)}
              style={{
                display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 10px",
                borderRadius: 10, cursor: user.isYou ? "default" : "pointer",
                transition: "background 0.15s",
              }}
              onMouseEnter={e => { if (!user.isYou) e.currentTarget.style.background = s.noteHover; }}
              onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
            >
              <div style={{ position: "relative" }}>
                <Avatar user={user} size={34} />
                <span style={{
                  position: "absolute", bottom: 0, right: 0,
                  width: 10, height: 10, borderRadius: "50%",
                  background: isOnline ? s.online : s.offline,
                  border: `2px solid ${s.surface}`,
                }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 600, fontSize: 13, color: s.text }}>
                    {user.name}{user.isYou ? " (you)" : ""}
                  </span>
                </div>
                {isOnline ? (
                  <span style={{ fontSize: 11, color: isTyping ? user.color : s.text3 }}>
                    {isTyping ? "typing…" : activeNote ? `in "${activeNote.title.slice(0,14)}…"` : "browsing"}
                  </span>
                ) : (
                  <span style={{ fontSize: 11, color: s.text3 }}>offline</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live activity feed */}
      <div style={{ borderTop: `1px solid ${s.border}`, padding: "12px 12px" }}>
        <p style={{ margin: "0 0 8px", fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 11, color: s.text3, textTransform: "uppercase", letterSpacing: "0.08em" }}>Live Activity</p>
        <ActivityFeed s={s} />
      </div>
    </div>
  );
}

const ACTIVITIES = [
  { user: "u2", action: "edited", note: "API Design Notes", ts: Date.now() - 20000 },
  { user: "u3", action: "created", note: "Performance Notes", ts: Date.now() - 65000 },
  { user: "u4", action: "deleted", note: "Old draft", ts: Date.now() - 130000 },
  { user: "u1", action: "joined", note: "Design System", ts: Date.now() - 200000 },
];

function ActivityFeed({ s }) {
  const [activities, setActivities] = useState(ACTIVITIES);

  useEffect(() => {
    const interval = setInterval(() => {
      const randomUser = MOCK_USERS[Math.floor(Math.random() * MOCK_USERS.length)];
      const actions = ["edited", "viewed", "commented on"];
      const notes = ["Project Kickoff", "API Design", "Design System"];
      const newActivity = {
        user: randomUser.id,
        action: actions[Math.floor(Math.random() * actions.length)],
        note: notes[Math.floor(Math.random() * notes.length)],
        ts: Date.now(),
      };
      setActivities(prev => [newActivity, ...prev.slice(0, 5)]);
    }, 4000 + Math.random() * 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {activities.slice(0, 4).map((a, i) => {
        const user = MOCK_USERS.find(u => u.id === a.user);
        if (!user) return null;
        return (
          <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 6, opacity: 1 - i * 0.2, transition: "opacity 0.5s" }}>
            <Avatar user={user} size={16} online={null} />
            <span style={{ fontSize: 11, color: s.text3, lineHeight: 1.4 }}>
              <span style={{ color: user.color, fontWeight: 500 }}>{user.name.split(" ")[0]}</span>
              {" "}{a.action}{" "}
              <span style={{ color: s.text2 }}>"{a.note.slice(0,12)}"</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── SIMULATE REAL-TIME ────────────────────────────────────────────────────────
function RealtimeSimulator() {
  const { state, dispatch } = useContext(AppContext);
  useEffect(() => {
    // Simulate random users coming online/offline
    const interval = setInterval(() => {
      const nonYou = MOCK_USERS.filter(u => !u.isYou);
      const u = nonYou[Math.floor(Math.random() * nonYou.length)];
      const isOnline = state.onlineUsers.includes(u.id);
      if (Math.random() < 0.3) {
        if (isOnline && Math.random() < 0.2) {
          dispatch({ type: "SET_ONLINE_USERS", payload: state.onlineUsers.filter(id => id !== u.id) });
        } else if (!isOnline) {
          dispatch({ type: "SET_ONLINE_USERS", payload: [...state.onlineUsers, u.id] });
        }
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [state.onlineUsers, dispatch]);
  return null;
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
function App() {
  const { state } = useContext(AppContext);
  const s = getStyles(state.theme);
  return (
    <div style={{ display: "flex", height: "100vh", background: s.bg, fontFamily: "'Syne', sans-serif", overflow: "hidden" }}>
      <RealtimeSimulator />
      <Sidebar s={s} />
      <Editor s={s} />
      <OnlinePanel s={s} />
    </div>
  );
}

export default function CollabNotes() {
  return (
    <AppProvider>
      <style>{`
        ${FONTS}
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(124,58,237,0.3); border-radius: 4px; }
        textarea, input { caret-color: #7C3AED; }
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-4px); }
        }
      `}</style>
      <App />
    </AppProvider>
  );
}
