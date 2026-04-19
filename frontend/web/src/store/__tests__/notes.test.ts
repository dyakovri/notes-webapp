import "fake-indexeddb/auto"; // Must be first
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../../lib/db";
import { useNotesStore } from "../notes";

beforeEach(async () => {
  await db.notes.clear();
  await db.syncQueue.clear();
  await db.tags.clear();
  useNotesStore.setState({
    notes: [],
    pendingNoteIds: new Set(),
    search: "",
    sidebarCollapsed: false,
    isOnline: true,
  });
});

describe("coalescing", () => {
  it("createNote: note in DB with id < 0, syncQueue entry op='create'", async () => {
    await useNotesStore.getState().createNote({ title: "hello" });

    const notes = await db.notes.toArray();
    expect(notes).toHaveLength(1);
    expect(notes[0].id).toBeLessThan(0);
    expect(notes[0].title).toBe("hello");

    const queue = await db.syncQueue.toArray();
    expect(queue).toHaveLength(1);
    expect(queue[0].op).toBe("create");
    expect(queue[0].noteId).toBe(notes[0].id);
  });

  it("updateNote on create-queued note: syncQueue op stays 'create', payload updated", async () => {
    await useNotesStore.getState().createNote({ title: "original" });
    const [created] = await db.notes.toArray();

    await useNotesStore.getState().updateNote(created.id, { title: "updated" });

    const entry = await db.syncQueue.get(created.id);
    expect(entry?.op).toBe("create");
    expect(entry?.payload.title).toBe("updated");
  });

  it("updateNote on synced note (no queue entry): syncQueue entry op='update'", async () => {
    await db.notes.put({
      id: 100,
      title: "synced",
      content: "",
      status: "active",
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
      pinned: false,
      tags: [],
    });
    // No syncQueue entry — simulates a note that has been synced to the server

    await useNotesStore.getState().updateNote(100, { title: "changed" });

    const entry = await db.syncQueue.get(100);
    expect(entry?.op).toBe("update");
    expect(entry?.payload.title).toBe("changed");
  });

  it("deleteNote on create-queued note: note removed from DB, no queue entry", async () => {
    await useNotesStore.getState().createNote({ title: "ephemeral" });
    const [created] = await db.notes.toArray();

    await useNotesStore.getState().deleteNote(created.id);

    expect(await db.notes.get(created.id)).toBeUndefined();
    expect(await db.syncQueue.get(created.id)).toBeUndefined();
  });

  it("deleteNote on synced note: note removed from DB, queue entry op='delete'", async () => {
    await db.notes.put({
      id: 200,
      title: "synced",
      content: "",
      status: "active",
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
      pinned: false,
      tags: [],
    });

    await useNotesStore.getState().deleteNote(200);

    expect(await db.notes.get(200)).toBeUndefined();
    const entry = await db.syncQueue.get(200);
    expect(entry?.op).toBe("delete");
  });

  it("togglePin: no syncQueue entry created", async () => {
    await db.notes.put({
      id: 300,
      title: "pinnable",
      content: "",
      status: "active",
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
      pinned: false,
      tags: [],
    });

    await useNotesStore.getState().togglePin(300);

    expect((await db.notes.get(300))?.pinned).toBe(true);
    expect(await db.syncQueue.get(300)).toBeUndefined();
  });
});
