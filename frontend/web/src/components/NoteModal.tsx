import { useEffect, useState, useCallback, useRef } from "react";
import { type LocalNote, type LocalTag } from "../lib/db";
import { useNotesStore } from "../store/notes";
import { useTagsStore } from "../store/tags";
import NoteEditor from "./NoteEditor";

interface NoteModalProps {
  note: LocalNote;
  onClose: () => void;
}

export default function NoteModal({ note, onClose }: NoteModalProps) {
  const { togglePin, updateNote, deleteNote } = useNotesStore();
  const { tags } = useTagsStore();
  const [editTitle, setEditTitle] = useState(note.title);
  const [editBody, setEditBody] = useState(note.content);
  const [noteTags, setNoteTags] = useState<LocalTag[]>(note.tags ?? []);
  const [saving, setSaving] = useState(false);
  const dirtyRef = useRef(false);
  const tagsChangedRef = useRef(false);

  const updated = new Date(note.updated_at).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric",
  });

  useEffect(() => {
    setEditTitle(note.title);
    setEditBody(note.content);
    setNoteTags(note.tags ?? []);
    dirtyRef.current = false;
    tagsChangedRef.current = false;
  }, [note.id]);

  const handleTitleChange = (v: string) => { setEditTitle(v); dirtyRef.current = true; };
  const handleBodyChange = (v: string) => { setEditBody(v); dirtyRef.current = true; };

  const toggleTag = (tag: LocalTag) => {
    setNoteTags((prev) => {
      const has = prev.some((t) => t.id === tag.id);
      return has ? prev.filter((t) => t.id !== tag.id) : [...prev, tag];
    });
    tagsChangedRef.current = true;
  };

  const handleClose = useCallback(async () => {
    if (dirtyRef.current || tagsChangedRef.current) {
      setSaving(true);
      const changes: Parameters<typeof updateNote>[1] = {};
      if (dirtyRef.current) { changes.title = editTitle; changes.content = editBody; }
      if (tagsChangedRef.current) { changes.tags = noteTags; }
      await updateNote(note.id, changes);
      setSaving(false);
    }
    onClose();
  }, [editTitle, editBody, noteTags, note.id, updateNote, onClose]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") handleClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleClose]);

  const handleDelete = () => { deleteNote(note.id); onClose(); };
  const handleArchive = () => {
    updateNote(note.id, { status: note.status === "active" ? "archived" : "active" });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={handleClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, fontFamily: "var(--font-mono)", fontSize: 10.5, color: "var(--ink-3)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
          {note.pinned && <span>★ Pinned</span>}
          {noteTags.map((tag) => (
            <span key={tag.id} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span style={{ background: tag.color, width: 6, height: 6, borderRadius: "50%", display: "inline-block" }} />
              {tag.label}
            </span>
          ))}
          <span style={{ flex: 1 }} />
          <span>{updated}</span>
          <button className="card-action" onClick={() => togglePin(note.id)} title="Pin">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 2 L8 8 M5.5 2.5 h5 v4 l1.5 2 h-8 l1.5 -2 z M8 10 v4"/>
            </svg>
          </button>
          <button className="card-action" onClick={handleArchive} title="Archive">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="12" height="3"/><path d="M3 6 v8 h10 v-8"/><line x1="6.5" y1="9" x2="9.5" y2="9"/>
            </svg>
          </button>
          <button className="card-action" onClick={handleDelete} title="Delete">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 4 h10 M5.5 4 V2.5 h5 V4 M4 4 l0.7 9.5 h6.6 L12 4"/>
            </svg>
          </button>
          <button className="card-action" onClick={handleClose} title="Close">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
              <line x1="4" y1="4" x2="12" y2="12"/><line x1="12" y1="4" x2="4" y2="12"/>
            </svg>
          </button>
        </div>

        <input
          className="composer-title"
          value={editTitle}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Untitled"
          style={{ width: "100%", fontSize: 28, marginBottom: 8, display: "block" }}
        />

        <NoteEditor
          key={note.id}
          content={editBody}
          onChange={handleBodyChange}
          autoFocus
          minHeight={200}
        />

        {tags.length > 0 && (
          <div className="composer-tags-inline">
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, color: "var(--ink-3)", letterSpacing: "0.08em", textTransform: "uppercase", alignSelf: "center", marginRight: 4 }}>Tags</span>
            {tags.map((t) => {
              const selected = noteTags.some((nt) => nt.id === t.id);
              return (
                <button
                  key={t.id}
                  className={"composer-tag-chip" + (selected ? " selected" : "")}
                  onClick={() => toggleTag(t)}
                >
                  <span style={{ background: selected ? "currentColor" : t.color, width: 6, height: 6, borderRadius: "50%", display: "inline-block" }} />
                  {t.label}
                </button>
              );
            })}
          </div>
        )}

        <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px solid var(--line)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span className="composer-hint">Edited {updated.toLowerCase()}</span>
          <button className="btn btn-primary" onClick={handleClose} disabled={saving}>
            {saving ? "Saving…" : "Done"}
          </button>
        </div>
      </div>
    </div>
  );
}
