// frontend/web/src/pages/NotesPage.tsx
import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, useLocation, Navigate } from "react-router-dom";
import { useNotesStore } from "../store/notes";
import { useTagsStore } from "../store/tags";
import { type LocalNote } from "../lib/db";
import AppToolbar from "../components/AppToolbar";
import AppSidebar from "../components/AppSidebar";
import NoteCard from "../components/NoteCard";
import NoteComposer from "../components/NoteComposer";
import NoteModal from "../components/NoteModal";

type NotesPageProps = {
  view?: "all" | "pinned" | "archived";
  filterByTag?: boolean;
  openModal?: boolean;
};

export default function NotesPage({ view = "all", filterByTag = false, openModal = false }: NotesPageProps) {
  const { tagId, noteId } = useParams<{ tagId?: string; noteId?: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const {
    notes,
    search,
    sidebarCollapsed,
    loadNotes,
    togglePin,
    updateNote,
    deleteNote,
  } = useNotesStore();

  const { tags, loadTagsFromCache } = useTagsStore();

  useEffect(() => {
    loadNotes();
    loadTagsFromCache();
  }, [loadNotes, loadTagsFromCache]);

  // Compute tag validation (not a hook, safe to compute early)
  const parsedTagId = filterByTag && tagId ? parseInt(tagId, 10) : null;
  const tagExists = parsedTagId === null || tags.find((t) => t.id === parsedTagId);

  // Compute note for modal (not a hook, safe to compute early)
  const noteIdNum = openModal && noteId ? parseInt(noteId, 10) : null;
  const modalNote: LocalNote | null = noteIdNum !== null
    ? (notes.find((n) => n.id === noteIdNum) ?? null)
    : null;

  // useMemo must be called before conditional returns
  const filtered = useMemo(() => {
    let list = notes;

    if (view === "all" && parsedTagId === null) {
      list = list.filter((n) => n.status === "active");
    }

    if (view === "pinned") {
      list = list.filter((n) => n.pinned && n.status === "active");
    }
    if (view === "archived") {
      list = list.filter((n) => n.status === "archived");
    }

    if (parsedTagId !== null) {
      list = list.filter((n) =>
        (n.tags ?? []).some((t) => t.id === parsedTagId)
      );
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
      );
    }

    return list;
  }, [notes, view, parsedTagId, search]);

  const pinnedList = filtered.filter((n) => n.pinned);
  const othersList = filtered.filter((n) => !n.pinned);
  const showPinnedSection = view === "all" && !search && parsedTagId === null && pinnedList.length > 0;

  const sectionTitle = (() => {
    if (parsedTagId !== null) return tags.find((t) => t.id === parsedTagId)?.label ?? "Tag";
    if (view === "pinned") return "Pinned";
    if (view === "archived") return "Archived";
    if (search) return `Search — "${search}"`;
    return "All notes";
  })();

  const handleToggleCheck = (id: number, lineIdx: number) => {
    const note = notes.find((n) => n.id === id);
    if (!note) return;
    const lines = note.content.split("\n");
    const line = lines[lineIdx];
    if (!line) return;
    const m = line.match(/^(\s*[-*]\s+)\[( |x|X)\](\s+.*)$/);
    if (!m) return;
    const checked = m[2].toLowerCase() === "x";
    lines[lineIdx] = `${m[1]}[${checked ? " " : "x"}]${m[3]}`;
    updateNote(id, { content: lines.join("\n") });
  };

  const handleArchive = (id: number) => {
    const note = notes.find((n) => n.id === id);
    if (!note) return;
    updateNote(id, { status: note.status === "active" ? "archived" : "active" });
  };

  const handleOpenNote = (note: LocalNote) => {
    navigate(`/notes/${note.id}`, { state: { from: location.pathname } });
  };

  const handleModalClose = () => {
    const from = (location.state as { from?: string } | null)?.from;
    navigate(from ?? "/");
  };

  // Early returns — placed after all hooks and computations
  if (filterByTag && tags.length > 0 && !tagExists) {
    return <Navigate to="/" replace />;
  }

  if (openModal && noteIdNum !== null && notes.length > 0 && !modalNote) {
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <div className={"app" + (sidebarCollapsed ? " sidebar-collapsed" : "")}>
        <div className="logo-slot">
          <div className="logo">
            <span className="logo-mark">Notes<span style={{ color: "var(--ink-3)" }}>.</span></span>
            {!sidebarCollapsed && <span className="logo-subscript">v.1</span>}
          </div>
        </div>

        <AppToolbar onOpenMenu={() => setMobileMenuOpen(true)} />
        <AppSidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
        {mobileMenuOpen && (
          <div className="sidebar-overlay" onClick={() => setMobileMenuOpen(false)} />
        )}

        <main className="main">
          <div className="main-inner">
            <NoteComposer />

            {showPinnedSection && (
              <>
                <div className="section-head">
                  <span className="section-title">Pinned</span>
                  <span className="section-meta">{pinnedList.length} · starred</span>
                </div>
                <div className="masonry">
                  {pinnedList.map((n) => (
                    <NoteCard
                      key={n.id}
                      note={n}
                      onOpen={handleOpenNote}
                      onTogglePin={togglePin}
                      onArchive={handleArchive}
                      onDelete={deleteNote}
                      onToggleCheck={handleToggleCheck}
                    />
                  ))}
                </div>
                <div className="section-spacer" />
              </>
            )}

            <div className="section-head">
              <span className="section-title">{showPinnedSection ? "Everything else" : sectionTitle}</span>
              <span className="section-meta">
                {showPinnedSection ? othersList.length : filtered.length} · {view === "archived" ? "archived" : "notes"}
              </span>
            </div>

            {filtered.length === 0 ? (
              <div className="empty">
                <div className="empty-title">Nothing here yet.</div>
                <div className="empty-sub">{search ? "Try a different search" : "Your thoughts will live here"}</div>
              </div>
            ) : (
              <div className="masonry">
                {(showPinnedSection ? othersList : filtered).map((n) => (
                  <NoteCard
                    key={n.id}
                    note={n}
                    onOpen={handleOpenNote}
                    onTogglePin={togglePin}
                    onArchive={handleArchive}
                    onDelete={deleteNote}
                    onToggleCheck={handleToggleCheck}
                  />
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {openModal && modalNote && (
        <NoteModal note={modalNote} onClose={handleModalClose} />
      )}
    </>
  );
}
