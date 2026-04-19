import { useEffect, useState } from "react";
import { apiClient } from "../api/client";

interface ApiToken {
  id: number;
  name: string;
  created_at: string;
  last_used_at: string | null;
  expires_at: string | null;
}

export default function TokenManager() {
  const [tokens, setTokens] = useState<ApiToken[]>([]);
  const [newTokenName, setNewTokenName] = useState("");
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadTokens() {
    const { data } = await apiClient.GET("/api/v1/tokens");
    if (data) setTokens(data as ApiToken[]);
  }

  useEffect(() => {
    loadTokens();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newTokenName.trim()) return;
    setLoading(true);
    const { data } = await apiClient.POST("/api/v1/tokens", {
      body: { name: newTokenName.trim() },
    });
    if (data && "token" in data) {
      setCreatedToken((data as any).token);
      setNewTokenName("");
      await loadTokens();
    }
    setLoading(false);
  }

  async function handleRevoke(id: number) {
    await apiClient.DELETE("/api/v1/tokens/{token_id}", {
      params: { path: { token_id: id } },
    });
    setTokens((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <div className="max-w-lg mx-auto p-4">
      <h2 className="text-lg font-semibold mb-4">API Tokens</h2>

      {createdToken && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded">
          <p className="text-sm font-medium text-green-800 mb-1">
            Token created — copy it now, it won't be shown again:
          </p>
          <code className="text-xs break-all bg-white px-2 py-1 rounded border block">
            {createdToken}
          </code>
          <button
            onClick={() => setCreatedToken(null)}
            className="mt-2 text-xs text-green-700 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <form onSubmit={handleCreate} className="flex gap-2 mb-4">
        <input
          value={newTokenName}
          onChange={(e) => setNewTokenName(e.target.value)}
          placeholder="Token name (e.g. CLI)"
          className="flex-1 text-sm border rounded px-3 py-1.5 outline-none focus:ring-1 focus:ring-blue-400"
        />
        <button
          type="submit"
          disabled={loading || !newTokenName.trim()}
          className="text-sm px-3 py-1.5 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
        >
          Create
        </button>
      </form>

      <ul className="space-y-2">
        {tokens.map((token) => (
          <li key={token.id} className="flex items-center justify-between p-2 border rounded text-sm">
            <div>
              <span className="font-medium">{token.name}</span>
              <span className="text-xs text-gray-400 ml-2">
                Created {new Date(token.created_at).toLocaleDateString()}
              </span>
              {token.last_used_at && (
                <span className="text-xs text-gray-400 ml-2">
                  · Used {new Date(token.last_used_at).toLocaleDateString()}
                </span>
              )}
            </div>
            <button
              onClick={() => handleRevoke(token.id)}
              className="text-xs text-red-500 hover:text-red-700"
            >
              Revoke
            </button>
          </li>
        ))}
        {tokens.length === 0 && (
          <li className="text-sm text-gray-400 text-center py-4">No tokens yet</li>
        )}
      </ul>
    </div>
  );
}
