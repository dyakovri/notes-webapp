import "fake-indexeddb/auto"; // Must be first — patches globalThis.indexedDB before Dexie loads
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db, type LocalNote } from "../db";
import { runSync } from "../syncEngine";
import { apiClient } from "../../api/client";

vi.mock("../../api/client", () => ({
  apiClient: {
    POST: vi.fn(),
    GET: vi.fn(),
    PATCH: vi.fn(),
    DELETE: vi.fn(),
  },
}));

const mockPost = vi.mocked(apiClient.POST);
const mockGet = vi.mocked(apiClient.GET);
const mockPatch = vi.mocked(apiClient.PATCH);
const mockDelete = vi.mocked(apiClient.DELETE);

// ── Helpers ──────────────────────────────────────────────────────────────────

function note(overrides: Partial<LocalNote> & { id: number }): LocalNote {
  return {
    title: "test",
    content: "",
    status: "active",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
    pinned: false,
    tags: [],
    ...overrides,
  };
}

function ok(status = 200): Response {
  return { ok: status >= 200 && status < 300, status } as unknown as Response;
}

// Sets up GET mock to route all URL patterns for one runSync call.
// The wildcard branch (GET /api/v1/notes/{note_id}) is used by processQueue update op.
function setupGetMock({
  tagData = [] as unknown[],
  activeNotes = [] as unknown[],
  archivedNotes = [] as unknown[],
  specificNote = null as unknown,
  specificStatus = 200,
} = {}) {
  mockGet.mockImplementation(async (url: string, opts?: unknown) => {
    const params = (opts as { params?: { query?: { status?: string } } } | undefined)?.params;
    if (url === "/api/v1/tags") return { data: tagData, response: ok() };
    if (url === "/api/v1/notes" && params?.query?.status === "active") return { data: activeNotes, response: ok() };
    if (url === "/api/v1/notes" && params?.query?.status === "archived") return { data: archivedNotes, response: ok() };
    // GET /api/v1/notes/{note_id} — used by processQueue update op
    return { data: specificNote, response: ok(specificStatus) };
  });
}

// ── Test isolation ────────────────────────────────────────────────────────────

beforeEach(async () => {
  await db.notes.clear();
  await db.syncQueue.clear();
  await db.tags.clear();
  vi.resetAllMocks(); // clears both call history and mock implementations
});

// ── processQueue — create ─────────────────────────────────────────────────────

describe("processQueue — create op", () => {
  it("POST succeeds: negative-ID note deleted, server note added, queue entry removed", async () => {
    const negNote = note({ id: -1 });
    await db.notes.put(negNote);
    await db.syncQueue.put({ noteId: -1, op: "create", payload: negNote, localUpdatedAt: negNote.updated_at });

    const serverNote = { id: 42, title: "test", content: "", status: "active", created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z", tags: [] };
    mockPost.mockResolvedValueOnce({ data: serverNote, response: ok(201) });
    setupGetMock({ activeNotes: [serverNote] });

    await runSync(vi.fn());

    expect(await db.notes.get(-1)).toBeUndefined();
    expect(await db.notes.get(42)).toMatchObject({ id: 42, title: "test" });
    expect(await db.syncQueue.get(-1)).toBeUndefined();
  });

  it("POST throws (network): queue entry remains, no DB change", async () => {
    const negNote = note({ id: -1 });
    await db.notes.put(negNote);
    await db.syncQueue.put({ noteId: -1, op: "create", payload: negNote, localUpdatedAt: negNote.updated_at });

    mockPost.mockRejectedValueOnce(new Error("network"));
    // id < 0 is preserved by reconcile even with empty server lists
    setupGetMock();

    await runSync(vi.fn());

    expect(await db.notes.get(-1)).toBeDefined();
    expect(await db.syncQueue.get(-1)).toBeDefined();
  });
});

describe("processQueue — update op", () => {
  it("server updated_at newer: local note updated from server, queue entry removed", async () => {
    const localNote = note({ id: 10, updated_at: "2024-01-01T00:00:00Z" });
    await db.notes.put(localNote);
    await db.syncQueue.put({
      noteId: 10,
      op: "update",
      payload: { title: "local title" },
      localUpdatedAt: "2024-01-01T00:00:00Z",
    });

    const serverNote = { id: 10, title: "server title", content: "", status: "active" as const, created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-02T00:00:00Z", tags: [] };
    setupGetMock({ specificNote: serverNote, activeNotes: [serverNote] });
    mockPatch.mockResolvedValue({ data: serverNote as any, response: ok() }); // should not be called

    await runSync(vi.fn());

    expect((await db.notes.get(10))?.title).toBe("server title");
    expect(await db.syncQueue.get(10)).toBeUndefined();
    expect(mockPatch).not.toHaveBeenCalled();
  });

  it("local updated_at newer: PATCH called, queue entry removed", async () => {
    const localNote = note({ id: 10, title: "local title", updated_at: "2024-01-02T00:00:00Z" });
    await db.notes.put(localNote);
    await db.syncQueue.put({
      noteId: 10,
      op: "update",
      payload: { title: "local title" },
      localUpdatedAt: "2024-01-02T00:00:00Z",
    });

    const serverNote = { id: 10, title: "old server title", content: "", status: "active" as const, created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z", tags: [] };
    setupGetMock({ specificNote: serverNote, activeNotes: [localNote] });
    mockPatch.mockResolvedValueOnce({ data: localNote as any, response: ok() });

    await runSync(vi.fn());

    expect(mockPatch).toHaveBeenCalledOnce();
    expect(await db.syncQueue.get(10)).toBeUndefined();
  });

  it("server returns 404: local note deleted, queue entry removed", async () => {
    const localNote = note({ id: 10 });
    await db.notes.put(localNote);
    await db.syncQueue.put({
      noteId: 10,
      op: "update",
      payload: { title: "local title" },
      localUpdatedAt: "2024-01-01T00:00:00Z",
    });

    setupGetMock({ specificNote: null, specificStatus: 404 });

    await runSync(vi.fn());

    expect(await db.notes.get(10)).toBeUndefined();
    expect(await db.syncQueue.get(10)).toBeUndefined();
  });
});

describe("processQueue — delete op", () => {
  it("noteId < 0: DELETE never called, note and queue entry removed", async () => {
    const negNote = note({ id: -5 });
    await db.notes.put(negNote);
    await db.syncQueue.put({ noteId: -5, op: "delete", payload: {}, localUpdatedAt: "2024-01-01T00:00:00Z" });

    setupGetMock();

    await runSync(vi.fn());

    expect(mockDelete).not.toHaveBeenCalled();
    expect(await db.notes.get(-5)).toBeUndefined();
    expect(await db.syncQueue.get(-5)).toBeUndefined();
  });

  it("DELETE 200: note and queue entry removed", async () => {
    const n = note({ id: 20 });
    await db.notes.put(n);
    await db.syncQueue.put({ noteId: 20, op: "delete", payload: {}, localUpdatedAt: "2024-01-01T00:00:00Z" });

    setupGetMock();
    mockDelete.mockResolvedValueOnce({ data: undefined, response: ok(200) });

    await runSync(vi.fn());

    expect(await db.notes.get(20)).toBeUndefined();
    expect(await db.syncQueue.get(20)).toBeUndefined();
  });

  it("DELETE 404: note and queue entry removed", async () => {
    const n = note({ id: 21 });
    await db.notes.put(n);
    await db.syncQueue.put({ noteId: 21, op: "delete", payload: {}, localUpdatedAt: "2024-01-01T00:00:00Z" });

    setupGetMock();
    mockDelete.mockResolvedValueOnce({ data: undefined, response: ok(404) });

    await runSync(vi.fn());

    expect(await db.notes.get(21)).toBeUndefined();
    expect(await db.syncQueue.get(21)).toBeUndefined();
  });

  it("DELETE 500: note and queue entry remain in queue", async () => {
    const n = note({ id: 22 });
    await db.notes.put(n);
    await db.syncQueue.put({ noteId: 22, op: "delete", payload: {}, localUpdatedAt: "2024-01-01T00:00:00Z" });

    setupGetMock();
    mockDelete.mockResolvedValueOnce({ data: undefined, response: ok(500) });

    await runSync(vi.fn());

    expect(await db.notes.get(22)).toBeDefined();
    expect(await db.syncQueue.get(22)).toBeDefined();
  });
});

describe("reconcile", () => {
  it("tags from server: local tags table fully replaced (including zero-note tags)", async () => {
    await db.tags.bulkPut([{ id: 1, label: "old", color: "#000" }]);
    const serverTags = [
      { id: 2, label: "new", color: "#fff" },
      { id: 3, label: "zero-note-tag", color: "#aaa" },
    ];

    setupGetMock({ tagData: serverTags });

    await runSync(vi.fn());

    const localTags = await db.tags.toArray();
    expect(localTags).toHaveLength(2);
    expect(localTags.map((t) => t.id)).toEqual(expect.arrayContaining([2, 3]));
    expect(localTags.find((t) => t.id === 1)).toBeUndefined();
  });

  it("new note from server not in local DB: note added locally", async () => {
    const serverNote = { id: 50, title: "from server", content: "", status: "active", created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z", tags: [] };

    setupGetMock({ activeNotes: [serverNote] });

    await runSync(vi.fn());

    expect(await db.notes.get(50)).toMatchObject({ id: 50, title: "from server" });
  });

  it("note in syncQueue with pending update: skipped during reconcile, local version preserved", async () => {
    const localNote = note({ id: 30, title: "local version" });
    await db.notes.put(localNote);
    // Queue entry keeps the note "in-flight" — reconcile must not overwrite it
    await db.syncQueue.put({ noteId: 30, op: "update", payload: { title: "local version" }, localUpdatedAt: "2024-01-01T00:00:00Z" });

    const serverNote = { id: 30, title: "server version", content: "", status: "active", created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z", tags: [] };
    // processQueue: GET /api/v1/notes/{note_id} returns 500 → queue entry stays
    // reconcile: server returns serverNote but note is in queuedIds → skipped
    mockGet.mockImplementation(async (url: string, opts?: unknown) => {
      const params = (opts as { params?: { query?: { status?: string } } } | undefined)?.params;
      if (url === "/api/v1/tags") return { data: [], response: ok() };
      if (url === "/api/v1/notes" && params?.query?.status === "active") return { data: [serverNote], response: ok() };
      if (url === "/api/v1/notes" && params?.query?.status === "archived") return { data: [], response: ok() };
      // GET /api/v1/notes/{note_id}: 500 → processQueue leaves queue entry, so reconcile will see queuedIds.has(30)
      return { data: undefined, response: ok(500) };
    });

    await runSync(vi.fn());

    expect((await db.notes.get(30))?.title).toBe("local version");
  });

  it("local note absent from server: deleted from local DB", async () => {
    await db.notes.put(note({ id: 40 }));
    // Not in syncQueue — so not protected by queuedIds

    setupGetMock(); // server returns [] for active + archived

    await runSync(vi.fn());

    expect(await db.notes.get(40)).toBeUndefined();
  });

  it("local note with negative ID absent from server: preserved (not deleted)", async () => {
    await db.notes.put(note({ id: -99 }));
    await db.syncQueue.put({ noteId: -99, op: "create", payload: note({ id: -99 }), localUpdatedAt: "2024-01-01T00:00:00Z" });

    // processQueue: POST fails → queue entry stays → reconcile queuedIds has -99
    mockPost.mockRejectedValueOnce(new Error("network"));
    setupGetMock(); // server has no notes

    await runSync(vi.fn());

    expect(await db.notes.get(-99)).toBeDefined();
  });
});
