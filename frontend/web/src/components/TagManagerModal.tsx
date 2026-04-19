import { useState } from "react";
import { useTagsStore } from "../store/tags";
import { TAG_COLORS } from "../lib/tagColors";

interface TagManagerModalProps {
  onClose: () => void;
}

export default function TagManagerModal({ onClose }: TagManagerModalProps) {
  const { tags, createTag, updateTag, deleteTag } = useTagsStore();
  const [newLabel, setNewLabel] = useState("");
  const [newColor, setNewColor] = useState(TAG_COLORS[0]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editColor, setEditColor] = useState("");
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    if (!newLabel.trim()) return;
    setSaving(true);
    await createTag(newLabel.trim(), newColor);
    setNewLabel("");
    setNewColor(TAG_COLORS[0]);
    setSaving(false);
  };

  const startEdit = (id: number, label: string, color: string) => {
    setEditingId(id);
    setEditLabel(label);
    setEditColor(color);
  };

  const handleUpdate = async (id: number) => {
    if (!editLabel.trim()) return;
    setSaving(true);
    await updateTag(id, editLabel.trim(), editColor);
    setEditingId(null);
    setSaving(false);
  };

  const handleDelete = async (id: number) => {
    await deleteTag(id);
    if (editingId === id) setEditingId(null);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-3)" }}>Manage Tags</span>
          <button className="card-action" onClick={onClose}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
              <line x1="4" y1="4" x2="12" y2="12"/><line x1="12" y1="4" x2="4" y2="12"/>
            </svg>
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 20, maxHeight: 300, overflowY: "auto" }}>
          {tags.length === 0 && (
            <span style={{ fontSize: 13, color: "var(--ink-4)" }}>No tags yet.</span>
          )}
          {tags.map((tag) => (
            <div key={tag.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {editingId === tag.id ? (
                <>
                  <ColorPicker value={editColor} onChange={setEditColor} />
                  <input
                    style={{ flex: 1, fontSize: 13, padding: "3px 6px", border: "1px solid var(--line)", borderRadius: 4, background: "var(--paper)", color: "var(--ink-1)" }}
                    value={editLabel}
                    onChange={(e) => setEditLabel(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") handleUpdate(tag.id); if (e.key === "Escape") setEditingId(null); }}
                    autoFocus
                  />
                  <button className="btn btn-primary" style={{ padding: "3px 10px", fontSize: 12 }} onClick={() => handleUpdate(tag.id)} disabled={saving}>Save</button>
                  <button className="btn btn-ghost" style={{ padding: "3px 8px", fontSize: 12 }} onClick={() => setEditingId(null)}>Cancel</button>
                </>
              ) : (
                <>
                  <span style={{ width: 10, height: 10, borderRadius: "50%", background: tag.color, flexShrink: 0 }} />
                  <span style={{ flex: 1, fontSize: 13 }}>{tag.label}</span>
                  <button className="card-action" onClick={() => startEdit(tag.id, tag.label, tag.color)} title="Edit">
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 11 L11.5 2.5 L13.5 4.5 L5 13 L2.5 13.5 Z"/>
                    </svg>
                  </button>
                  <button className="card-action" onClick={() => handleDelete(tag.id)} title="Delete">
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 4 h10 M5.5 4 V2.5 h5 V4 M4 4 l0.7 9.5 h6.6 L12 4"/>
                    </svg>
                  </button>
                </>
              )}
            </div>
          ))}
        </div>

        <div style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-3)", marginBottom: 8 }}>New Tag</div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <ColorPicker value={newColor} onChange={setNewColor} />
            <input
              style={{ flex: 1, fontSize: 13, padding: "4px 8px", border: "1px solid var(--line)", borderRadius: 4, background: "var(--paper)", color: "var(--ink-1)" }}
              placeholder="Tag name"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); }}
            />
            <button className="btn btn-primary" style={{ whiteSpace: "nowrap" }} onClick={handleCreate} disabled={saving || !newLabel.trim()}>
              Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div style={{ position: "relative", flexShrink: 0 }}>
      <div style={{ width: 20, height: 20, borderRadius: "50%", background: value, cursor: "pointer", border: "2px solid var(--line)" }} />
      <select
        style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", width: "100%", height: "100%" }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {TAG_COLORS.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
    </div>
  );
}
