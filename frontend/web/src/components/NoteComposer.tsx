import { useState } from "react";
import { useNotesStore } from "../store/notes";
import { useTagsStore } from "../store/tags";
import { type LocalTag } from "../lib/db";
import NoteEditor from "./NoteEditor";

export default function NoteComposer() {
  const { createNote } = useNotesStore();
  const { tags } = useTagsStore();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [selectedTags, setSelectedTags] = useState<LocalTag[]>([]);
  const [editorKey, setEditorKey] = useState(0);

  const reset = () => {
    setOpen(false);
    setTitle("");
    setBody("");
    setSelectedTags([]);
    setEditorKey((k) => k + 1);
  };

  const commit = async () => {
    if (!title.trim() && !body.trim()) { reset(); return; }
    await createNote({
      title: title.trim() || "Untitled",
      content: body.trim(),
      tags: selectedTags,
    });
    reset();
  };

  const toggleTag = (tag: LocalTag) => {
    setSelectedTags((prev) => {
      const has = prev.some((t) => t.id === tag.id);
      return has ? prev.filter((t) => t.id !== tag.id) : [...prev, tag];
    });
  };

  if (!open) {
    return (
      <div className="composer-wrap">
        <div className="composer-collapsed" onClick={() => setOpen(true)}>
          <span className="composer-collapsed-text">Take a note…</span>
          <div className="composer-collapsed-actions">
            <button
              className="composer-action"
              title="Checklist"
              onClick={(e) => { e.stopPropagation(); setOpen(true); setBody("- [ ] "); }}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1.5" y="2.5" width="3" height="3"/><line x1="6" y1="4" x2="14" y2="4"/>
                <rect x="1.5" y="6.5" width="3" height="3"/><polyline points="2,8 3,8.8 4,7.2"/><line x1="6" y1="8" x2="14" y2="8"/>
                <rect x="1.5" y="10.5" width="3" height="3"/><line x1="6" y1="12" x2="14" y2="12"/>
              </svg>
            </button>
            <button
              className="composer-action"
              title="New note"
              onClick={(e) => { e.stopPropagation(); setOpen(true); }}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 11 L11.5 2.5 L13.5 4.5 L5 13 L2.5 13.5 Z"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="composer-wrap">
      <div className="composer-expanded">
        <input
          className="composer-title"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
          onKeyDown={(e) => { if (e.key === "Escape") reset(); }}
        />

        <NoteEditor
          key={editorKey}
          content={body}
          onChange={setBody}
          minHeight={120}
        />

        {tags.length > 0 && (
          <div className="composer-tags-inline">
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, color: "var(--ink-3)", letterSpacing: "0.08em", textTransform: "uppercase", alignSelf: "center", marginRight: 4 }}>Tags</span>
            {tags.map((t) => {
              const selected = selectedTags.some((st) => st.id === t.id);
              return (
                <button
                  key={t.id}
                  className={"composer-tag-chip" + (selected ? " selected" : "")}
                  onClick={() => toggleTag(t)}
                >
                  <span className="nav-dot" style={{ background: selected ? "currentColor" : t.color, width: 6, height: 6, borderRadius: "50%", flexShrink: 0, display: "inline-block" }} />
                  {t.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="composer-submit-row">
          <span className="composer-hint">ESC to cancel</span>
          <div style={{ display: "flex", gap: 4 }}>
            <button className="btn btn-ghost" onClick={reset}>Cancel</button>
            <button className="btn btn-primary" onClick={commit}>Add note</button>
          </div>
        </div>
      </div>
    </div>
  );
}
