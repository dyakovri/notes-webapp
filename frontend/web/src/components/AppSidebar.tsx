import { useMemo, useState } from "react";
import { useNavigate, useMatch } from "react-router-dom";
import { useNotesStore } from "../store/notes";
import { useTagsStore } from "../store/tags";
import TagManagerModal from "./TagManagerModal";

type Props = {
  mobileOpen?: boolean;
  onClose?: () => void;
};

export default function AppSidebar({ mobileOpen = false, onClose }: Props) {
  const { notes, sidebarCollapsed } = useNotesStore();
  const { tags } = useTagsStore();
  const navigate = useNavigate();
  const [showTagManager, setShowTagManager] = useState(false);

  const matchAll = useMatch("/");
  const matchPinned = useMatch("/pinned");
  const matchArchived = useMatch("/archived");
  const matchTag = useMatch("/tags/:tagId");

  const counts = useMemo(() => ({
    all: notes.filter((n) => n.status === "active").length,
    pinned: notes.filter((n) => n.pinned && n.status === "active").length,
    archived: notes.filter((n) => n.status === "archived").length,
  }), [notes]);

  const tagCounts = useMemo(() => {
    const c: Record<number, number> = {};
    notes.forEach((n) => {
      // if (n.status === "active")
        (n.tags ?? []).forEach((t) => { c[t.id] = (c[t.id] || 0) + 1; });
    });
    return c;
  }, [notes]);

  const views = [
    { id: "all" as const, path: "/", label: "All notes", count: counts.all, active: !!matchAll, icon: (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 2.5 h9 v11 h-9 z"/><line x1="5.5" y1="5.5" x2="10.5" y2="5.5"/><line x1="5.5" y1="8" x2="10.5" y2="8"/><line x1="5.5" y1="10.5" x2="8.5" y2="10.5"/>
      </svg>
    )},
    { id: "pinned" as const, path: "/pinned", label: "Pinned", count: counts.pinned, active: !!matchPinned, icon: (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 2 L8 8 M5.5 2.5 h5 v4 l1.5 2 h-8 l1.5 -2 z M8 10 v4"/>
      </svg>
    )},
    { id: "archived" as const, path: "/archived", label: "Archived", count: counts.archived, active: !!matchArchived, icon: (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="12" height="3"/><path d="M3 6 v8 h10 v-8"/><line x1="6.5" y1="9" x2="9.5" y2="9"/>
      </svg>
    )},
  ];

  const activeTagId = matchTag ? parseInt(matchTag.params.tagId!, 10) : null;

  const cls = [
    "sidebar",
    sidebarCollapsed ? "sidebar-collapsed" : "",
    mobileOpen ? "sidebar-mobile-open" : "",
  ].filter(Boolean).join(" ");

  return (
    <aside className={cls} onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="nav-section">
        <div className="nav-heading"><span>Library</span></div>
        {views.map((v) => (
          <button
            key={v.id}
            className={"nav-item" + (v.active ? " active" : "")}
            onClick={() => navigate(v.path)}
          >
            <span className="nav-icon">{v.icon}</span>
            <span className="nav-label">{v.label}</span>
            <span className="nav-count">{v.count}</span>
          </button>
        ))}
      </div>

      <div className="nav-section">
        <div className="nav-heading" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span>Tags</span>
          <button
            onClick={() => setShowTagManager(true)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink-3)", padding: "0 2px", lineHeight: 1 }}
            title="Manage tags"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <line x1="8" y1="2" x2="8" y2="14"/><line x1="2" y1="8" x2="14" y2="8"/>
            </svg>
          </button>
        </div>
        {tags.length === 0 && (
          <span style={{ fontSize: 12, color: "var(--ink-4)", padding: "4px 12px", display: "block" }}>No tags yet</span>
        )}
        {tags.map((t) => {
          const active = activeTagId === t.id;
          return (
            <button
              key={t.id}
              className={"nav-item" + (active ? " active" : "")}
              onClick={() => navigate(active ? "/" : `/tags/${t.id}`)}
            >
              <span className="nav-dot" style={{ background: active ? "currentColor" : t.color, width: 8, height: 8, borderRadius: "50%", flexShrink: 0 }} />
              <span className="nav-label">{t.label}</span>
              <span className="nav-count">{tagCounts[t.id] || 0}</span>
            </button>
          );
        })}
      </div>

      {showTagManager && <TagManagerModal onClose={() => setShowTagManager(false)} />}
    </aside>
  );
}
