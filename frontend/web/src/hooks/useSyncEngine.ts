import { useEffect, useCallback, useRef } from "react";
import { runSync } from "../lib/syncEngine";
import { useNotesStore } from "../store/notes";
import { useTagsStore } from "../store/tags";
import { isAuthenticated, redirectToLogin, refreshAccessToken } from "../lib/auth";

export function useSyncEngine(): void {
  const { loadNotes, setOnline, setSyncing } = useNotesStore();
  const { loadTagsFromCache } = useTagsStore();

  const onComplete = useCallback(() => {
    loadNotes();
    loadTagsFromCache();
  }, [loadNotes, loadTagsFromCache]);

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sync = useCallback(async () => {
    setSyncing(true);
    await runSync(onComplete);
    setSyncing(false);
  }, [onComplete, setSyncing]);

  useEffect(() => {
    sync();

    const interval = setInterval(sync, 60_000);

    async function handleOnline() {
      setOnline(true);
      if (!isAuthenticated()) {
        const ok = await refreshAccessToken();
        if (!ok) { redirectToLogin(); return; }
      }
      sync();
    }
    function handleOffline() {
      setOnline(false);
    }
    function handleNotesChanged() {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      debounceTimer.current = setTimeout(sync, 1000);
    }
    function handleSyncRequest() {
      sync();
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("notes:changed", handleNotesChanged);
    window.addEventListener("sync:request", handleSyncRequest);

    return () => {
      clearInterval(interval);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("notes:changed", handleNotesChanged);
      window.removeEventListener("sync:request", handleSyncRequest);
    };
  }, [sync, onComplete, setOnline]);
}
