import { useNotesStore } from "../store/notes";

type Props = {
  onOpenMenu?: () => void;
};

function SyncButton() {
  const { isSyncing, isOnline, pendingNoteIds } = useNotesStore();

  const hasUnsynced = pendingNoteIds.size > 0;
  const status = isSyncing ? "syncing" : hasUnsynced ? "unsynced" : "synced";

  function handleClick() {
    if (isSyncing) return;
    window.dispatchEvent(new CustomEvent("sync:request"));
  }

  const label =
    status === "syncing" ? "Syncing…"
    : status === "unsynced" ? `${pendingNoteIds.size} unsynced change${pendingNoteIds.size > 1 ? "s" : ""} — click to sync`
    : isOnline ? "Up to date" : "Offline";

  return (
    <button
      className={`toolbar-sync toolbar-sync--${status}`}
      onClick={handleClick}
      title={label}
      aria-label={label}
      disabled={isSyncing}
    >
      {status === "syncing" ? (
        // Spinning circular arrows
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="sync-spin">
          <path d="M13.5 8a5.5 5.5 0 1 1-1.1-3.3" />
          <polyline points="13.5 2 13.5 5 10.5 5" />
        </svg>
      ) : status === "unsynced" ? (
        // Cloud with X
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11.5 13H4a3 3 0 0 1-.5-5.95A4 4 0 0 1 11.9 8.5a2.5 2.5 0 0 1-.4 4.5Z" />
          <line x1="6.5" y1="10" x2="9.5" y2="13" />
          <line x1="9.5" y1="10" x2="6.5" y2="13" />
        </svg>
      ) : (
        // Cloud with check
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11.5 13H4a3 3 0 0 1-.5-5.95A4 4 0 0 1 11.9 8.5a2.5 2.5 0 0 1-.4 4.5Z" />
          <polyline points="6.5 11.5 7.8 12.8 10 10.5" />
        </svg>
      )}
    </button>
  );
}

export default function AppToolbar({ onOpenMenu }: Props) {
  const { search, setSearch } = useNotesStore();

  return (
    <header className="toolbar">
      <button className="toolbar-hamburger" onClick={onOpenMenu} title="Menu" aria-label="Open menu">
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          <line x1="2" y1="4" x2="14" y2="4" />
          <line x1="2" y1="8" x2="14" y2="8" />
          <line x1="2" y1="12" x2="14" y2="12" />
        </svg>
      </button>

      <div className="search">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--ink-3)", flexShrink: 0 }}>
          <circle cx="7" cy="7" r="4.5" /><line x1="10.5" y1="10.5" x2="13.5" y2="13.5" />
        </svg>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search notes, tags, contents…"
        />
      </div>

      <div className="toolbar-spacer" />

      <SyncButton />

      <button className="toolbar-avatar" title="Account" aria-label="Account">A</button>
    </header>
  );
}
