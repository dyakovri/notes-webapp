import { db, type LocalNote, type LocalTag } from "./db";
import { apiClient } from "../api/client";

async function processQueue(): Promise<void> {
  const entries = await db.syncQueue.toArray();
  if (entries.length === 0) return;

  await Promise.allSettled(
    entries.map(async (entry) => {
      try {
        if (entry.op === "create") {
          const { data } = await apiClient.POST("/api/v1/notes", {
            body: {
              title: entry.payload.title ?? "",
              content: entry.payload.content ?? "",
              tag_ids: (entry.payload.tags ?? []).map((t) => t.id),
            },
          });
          if (data) {
            const serverTags: LocalTag[] = (data.tags ?? []).map((t) => ({
              id: t.id,
              label: t.label,
              color: t.color,
            }));
            const existing = await db.notes.get(entry.noteId);
            await db.notes.delete(entry.noteId);
            await db.notes.put({
              ...(data as LocalNote),
              pinned: existing?.pinned ?? false,
              tags: serverTags,
            });
            await db.syncQueue.delete(entry.noteId);
          }
          // If data is null: network/server error, leave in queue
        } else if (entry.op === "update") {
          const { data: serverNote, response } = await apiClient.GET(
            "/api/v1/notes/{note_id}",
            { params: { path: { note_id: entry.noteId } } }
          );
          if (response.status === 404) {
            await db.notes.delete(entry.noteId);
            await db.syncQueue.delete(entry.noteId);
            return;
          }
          if (!serverNote) return; // other error, leave in queue

          if (serverNote.updated_at > entry.localUpdatedAt) {
            // Server wins: update local with server data
            const serverTags: LocalTag[] = (serverNote.tags ?? []).map((t) => ({
              id: t.id,
              label: t.label,
              color: t.color,
            }));
            const local = await db.notes.get(entry.noteId);
            await db.notes.put({
              ...(serverNote as LocalNote),
              pinned: local?.pinned ?? false,
              tags: serverTags,
            });
            await db.syncQueue.delete(entry.noteId);
          } else {
            // Local wins: push to server
            const body: {
              title?: string;
              content?: string;
              status?: string;
              tag_ids?: number[];
            } = {};
            if (entry.payload.title !== undefined) body.title = entry.payload.title;
            if (entry.payload.content !== undefined) body.content = entry.payload.content;
            if (entry.payload.status !== undefined) body.status = entry.payload.status;
            if (entry.payload.tags !== undefined)
              body.tag_ids = entry.payload.tags.map((t) => t.id);

            const { data } = await apiClient.PATCH("/api/v1/notes/{note_id}", {
              params: { path: { note_id: entry.noteId } },
              body: body as Parameters<typeof apiClient.PATCH>[1]["body"],
            });
            if (data) await db.syncQueue.delete(entry.noteId);
            // If data is null: error, leave in queue
          }
        } else if (entry.op === "delete") {
          if (entry.noteId < 0) {
            // Never reached server, just clean up
            await db.notes.delete(entry.noteId);
            await db.syncQueue.delete(entry.noteId);
            return;
          }
          const { response } = await apiClient.DELETE("/api/v1/notes/{note_id}", {
            params: { path: { note_id: entry.noteId } },
          });
          if (response.ok || response.status === 404) {
            await db.notes.delete(entry.noteId);
            await db.syncQueue.delete(entry.noteId);
          }
          // Other errors: leave in queue
        }
      } catch {
        // Network error: leave in queue
      }
    })
  );
}

async function reconcile(): Promise<void> {
  // Collect IDs currently being processed so we skip them during reconciliation
  const queuedIds = new Set((await db.syncQueue.toArray()).map((e) => e.noteId));

  // Tags first (wrapped so a failure here doesn't abort note reconciliation)
  try {
    const { data: serverTags } = await apiClient.GET("/api/v1/tags");
    if (serverTags) {
      const localTags: LocalTag[] = serverTags.map((t) => ({
        id: t.id,
        label: t.label,
        color: t.color,
      }));
      await db.tags.clear();
      await db.tags.bulkPut(localTags);
    }
  } catch {
    // tag fetch failed, skip tag sync this cycle
  }

  // Notes
  const [activeRes, archivedRes] = await Promise.all([
    apiClient.GET("/api/v1/notes", { params: { query: { status: "active" } } }),
    apiClient.GET("/api/v1/notes", { params: { query: { status: "archived" } } }),
  ]);
  // Abort if either fetch failed — reconciling against a partial set would delete
  // all local notes of the missing status class.
  if (!activeRes.data || !archivedRes.data) return;
  const serverNotes = [...activeRes.data, ...archivedRes.data];
  const serverIds = new Set(serverNotes.map((n) => n.id));

  for (const serverNote of serverNotes) {
    if (queuedIds.has(serverNote.id)) continue; // pending update/delete: skip
    const local = await db.notes.get(serverNote.id);
    const tags: LocalTag[] = (serverNote.tags ?? []).map((t) => ({
      id: t.id,
      label: t.label,
      color: t.color,
    }));
    await db.notes.put({
      ...(serverNote as LocalNote),
      pinned: local?.pinned ?? false,
      tags,
    });
  }

  // Delete local notes absent from server (keep negative-ID offline-created notes)
  const localNotes = await db.notes.toArray();
  for (const local of localNotes) {
    if (local.id < 0) continue;
    if (!serverIds.has(local.id) && !queuedIds.has(local.id)) {
      await db.notes.delete(local.id);
    }
  }
}

let syncTimer: ReturnType<typeof setTimeout> | null = null;
let syncRunning = false;

// Debounced 1s — only the onComplete from the LAST call within the window fires.
// This is intentional: all callers in this app pass the same onComplete function.
export function triggerSync(onComplete: () => void): void {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    syncTimer = null;
    await runSync(onComplete);
  }, 1000);
}

export async function runSync(onComplete: () => void): Promise<void> {
  if (syncRunning) return;
  syncRunning = true;
  try {
    await processQueue();
    await reconcile();
  } catch {
    // reconcile failed (network), will retry next cycle
  } finally {
    syncRunning = false;
    onComplete();
  }
}
