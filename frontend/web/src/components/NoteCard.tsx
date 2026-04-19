import { type LocalNote } from "../lib/db";
import { useNotesStore } from "../store/notes";
import MarkdownPreview from "./MarkdownPreview";

interface NoteCardProps {
  note: LocalNote;
  onOpen: (note: LocalNote) => void;
  onTogglePin: (id: number) => void;
  onArchive: (id: number) => void;
  onDelete: (id: number) => void;
  onToggleCheck: (id: number, lineIdx: number) => void;
}

export default function NoteCard({ note, onOpen, onTogglePin, onArchive, onDelete, onToggleCheck }: NoteCardProps) {
  const pendingNoteIds = useNotesStore((s) => s.pendingNoteIds);
  const tags = note.tags ?? [];

  const updated = new Date(note.updated_at).toLocaleDateString("en-US", {
    month: "short", day: "numeric",
  });

  return (
    <article className="card" onClick={() => onOpen(note)}>
      <div className="card-meta-top">
        {note.pinned && <span className="card-pin">★ Pinned</span>}
        {tags.map((tag) => (
          <span key={tag.id} className="card-tag-inline">
            <span className="nav-dot" style={{ background: tag.color, width: 6, height: 6, borderRadius: "50%", flexShrink: 0, display: "inline-block" }} />
            {tag.label}
          </span>
        ))}
        <span style={{ flex: 1 }} />
        <span>{updated}</span>
      </div>

      <h3 className="card-title">{note.title}</h3>

      {note.content.trim() && (
        <div className="card-body">
          <MarkdownPreview
            text={note.content}
            onToggleCheck={(lineIdx) => onToggleCheck(note.id, lineIdx)}
          />
        </div>
      )}

      <div className="card-foot">
        <span>{pendingNoteIds.has(note.id) ? <span style={{ color: "var(--tag-clay)" }}>● unsaved</span> : updated.toUpperCase()}</span>
        <div className="card-foot-actions" onClick={(e) => e.stopPropagation()}>
          <button className="card-action" onClick={() => onTogglePin(note.id)} title={note.pinned ? "Unpin" : "Pin"}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 2 L8 8 M5.5 2.5 h5 v4 l1.5 2 h-8 l1.5 -2 z M8 10 v4"/>
            </svg>
          </button>
          <button className="card-action" onClick={() => onArchive(note.id)} title={note.status === "active" ? "Archive" : "Unarchive"}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="12" height="3"/><path d="M3 6 v8 h10 v-8"/><line x1="6.5" y1="9" x2="9.5" y2="9"/>
            </svg>
          </button>
          <button className="card-action" onClick={() => onDelete(note.id)} title="Delete">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 4 h10 M5.5 4 V2.5 h5 V4 M4 4 l0.7 9.5 h6.6 L12 4"/>
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
}
