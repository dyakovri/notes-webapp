import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import "./index.css";
import { parseTokenFromFragment, redirectToLogin, refreshAccessToken } from "./lib/auth";
import { db } from "./lib/db";
import { useSyncEngine } from "./hooks/useSyncEngine";

export default function App() {
  const [authed, setAuthed] = useState(false);
  const [loading, setLoading] = useState(true);

  useSyncEngine();

  useEffect(() => {
    async function init() {
      if (parseTokenFromFragment()) {
        setAuthed(true);
        setLoading(false);
        return;
      }

      // If there's cached data, show UI immediately and auth in background
      const cachedCount = await db.notes.count();
      if (cachedCount > 0) {
        setAuthed(true);
        setLoading(false);
        if (navigator.onLine) refreshAccessToken();
        return;
      }

      const ok = await refreshAccessToken();
      if (ok) {
        setAuthed(true);
      } else if (!navigator.onLine) {
        setAuthed(true); // offline, empty cache — show empty state
      } else {
        redirectToLogin();
      }
      setLoading(false);
    }
    init();
  }, []);

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", color: "var(--ink-3)", fontFamily: "var(--font-mono)", fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase" }}>
        Loading…
      </div>
    );
  }

  if (!authed) return null;

  return <Outlet />;
}
