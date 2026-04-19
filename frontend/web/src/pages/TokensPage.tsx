import { useNavigate } from "react-router-dom";
import { logout, redirectToLogin } from "../lib/auth";
import TokenManager from "../components/TokenManager";

export default function TokensPage() {
  const navigate = useNavigate();

  return (
    <div className="app" style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "12px 24px", borderBottom: "1px solid var(--line)", display: "flex", gap: 12, alignItems: "center", background: "var(--bg)" }}>
        <span className="logo-mark" style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 20 }}>
          Notes<span style={{ color: "var(--ink-3)" }}>.</span>
        </span>
        <button onClick={() => navigate("/")} className="btn btn-ghost" style={{ fontSize: 12 }}>
          ← Back to notes
        </button>
        <span style={{ flex: 1 }} />
        <button
          onClick={async () => { await logout(); redirectToLogin(); }}
          className="btn btn-ghost"
          style={{ fontSize: 12 }}
        >
          Log out
        </button>
      </div>
      <TokenManager />
    </div>
  );
}
