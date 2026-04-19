import { create } from "zustand";
import { db, type LocalNote, type LocalTag } from "../lib/db";

interface NotesState {
  notes: LocalNote[];
  pendingNoteIds: Set<number>;
  search: string;
  sidebarCollapsed: boolean;
  isOnline: boolean;
  isSyncing: boolean;

  setSearch: (q: string) => void;
  toggleSidebar: () => void;
  setOnline: (online: boolean) => void;
  setSyncing: (syncing: boolean) => void;
  loadNotes: () => Promise<void>;
  createNote: (data?: { title?: string; content?: string; tags?: LocalTag[] }) => Promise<void>;
  updateNote: (
    id: number,
    changes: Partial<Pick<LocalNote, "title" | "content" | "status" | "pinned" | "tags">>
  ) => Promise<void>;
  deleteNote: (id: number) => Promise<void>;
  togglePin: (id: number) => Promise<void>;
}

function dispatchChanged(): void {
  window.dispatchEvent(new CustomEvent("notes:changed"));
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  pendingNoteIds: new Set(),
  search: "",
  sidebarCollapsed: false,
  isOnline: navigator.onLine,
  isSyncing: false,

  setSearch: (q) => set({ search: q }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setOnline: (online) => set({ isOnline: online }),
  setSyncing: (syncing) => set({ isSyncing: syncing }),

  loadNotes: async () => {
    const [notes, queueEntries] = await Promise.all([
      db.notes.orderBy("updated_at").reverse().toArray(),
      db.syncQueue.toArray(),
    ]);
    set({ notes, pendingNoteIds: new Set(queueEntries.map((e) => e.noteId)) });
  },

  createNote: async (data = {}) => {
    const now = new Date().toISOString();
    const id = -Date.now();
    const tags: LocalTag[] = data.tags ?? [];

    const note: LocalNote = {
      id,
      title: data.title ?? "",
      content: data.content ?? "",
      status: "active",
      created_at: now,
      updated_at: now,
      pinned: false,
      tags,
    };

    await db.notes.put(note);
    await db.syncQueue.put({ noteId: id, op: "create", payload: note, localUpdatedAt: now });
    await get().loadNotes();
    dispatchChanged();
  },

  updateNote: async (id, changes) => {
    const now = new Date().toISOString();
    const existing = await db.notes.get(id);
    if (!existing) return;

    const updated: LocalNote = { ...existing, ...changes, updated_at: now };
    await db.notes.put(updated);

    const existingEntry = await db.syncQueue.get(id);
    // Preserve 'create' op if note hasn't been synced yet
    const op = existingEntry?.op === "create" ? "create" : "update";
    await db.syncQueue.put({ noteId: id, op, payload: updated, localUpdatedAt: now });

    await get().loadNotes();
    dispatchChanged();
  },

  deleteNote: async (id) => {
    const existingEntry = await db.syncQueue.get(id);

    if (existingEntry?.op === "create") {
      // Never reached server: clean up entirely, no server call needed
      await db.notes.delete(id);
      await db.syncQueue.delete(id);
    } else {
      // Was (or will be) on server: remove locally, queue the delete
      await db.notes.delete(id);
      await db.syncQueue.put({
        noteId: id,
        op: "delete",
        payload: {},
        localUpdatedAt: new Date().toISOString(),
      });
    }
    dispatchChanged();

    await get().loadNotes();
  },

  togglePin: async (id) => {
    const existing = await db.notes.get(id);
    if (!existing) return;
    await db.notes.update(id, { pinned: !existing.pinned });
    await get().loadNotes();
  },
}));
