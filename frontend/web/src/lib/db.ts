import Dexie, { type EntityTable } from "dexie";

export type NoteStatus = "active" | "archived";

export interface LocalTag {
  id: number;
  label: string;
  color: string;
}

export interface LocalNote {
  id: number;
  title: string;
  content: string;
  status: NoteStatus;
  created_at: string;
  updated_at: string;
  pinned?: boolean;
  tags?: LocalTag[];
}

export interface SyncQueueEntry {
  noteId: number;
  op: "create" | "update" | "delete";
  payload: Partial<LocalNote>;
  localUpdatedAt: string;
}

class NotesDB extends Dexie {
  notes!: EntityTable<LocalNote, "id">;
  syncQueue!: EntityTable<SyncQueueEntry, "noteId">;
  tags!: EntityTable<LocalTag, "id">;

  constructor() {
    super("NotesDB");
    this.version(1).stores({
      notes: "id, status, updated_at",
      pendingOps: "++id, noteId, op, timestamp",
    });
    this.version(2).stores({
      notes: "id, status, updated_at, pinned, tag",
      pendingOps: "++id, noteId, op, timestamp",
    }).upgrade((tx) => {
      return tx.table("notes").toCollection().modify((note: LocalNote) => {
        if (note.pinned === undefined) note.pinned = false;
      });
    });
    this.version(3).stores({
      notes: "id, status, updated_at, pinned",
      pendingOps: "++id, noteId, op, timestamp",
      tags: "id",
    }).upgrade((tx) => {
      return tx.table("notes").toCollection().modify((note: LocalNote & { tag?: unknown }) => {
        delete note.tag;
        if (note.tags === undefined) note.tags = [];
      });
    });
    this.version(4).stores({
      notes: "id, status, updated_at, pinned",
      pendingOps: null, // dropped; existing rows are intentionally discarded (sync engine reconciles from server)
      syncQueue: "noteId", // one entry per note — latest state always overwrites previous
      tags: "id",
    }).upgrade((tx) => {
      // pendingOps rows are discarded intentionally: the sync engine will reconcile
      // the full note list from the server on the next run, recovering any lost state.
      return tx.table("notes").toCollection().modify((note: LocalNote & { _dirty?: boolean; _deleted?: boolean }) => {
        delete note._dirty;
        delete note._deleted;
      });
    });
  }
}

export const db = new NotesDB();
