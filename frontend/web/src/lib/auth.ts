import { apiClient, setAuthToken } from "../api/client";

interface AuthState {
  accessToken: string | null;
  expiresAt: number | null;
}

let state: AuthState = { accessToken: null, expiresAt: null };
let refreshTimer: ReturnType<typeof setTimeout> | null = null;

export function getAccessToken(): string | null {
  return state.accessToken;
}

export function isAuthenticated(): boolean {
  return !!state.accessToken && Date.now() < (state.expiresAt ?? 0);
}

export function setTokens(accessToken: string, expiresIn: number) {
  state = {
    accessToken,
    expiresAt: Date.now() + expiresIn * 1000,
  };
  setAuthToken(accessToken);
  scheduleRefresh(expiresIn);
}

function scheduleRefresh(expiresIn: number) {
  if (refreshTimer) clearTimeout(refreshTimer);
  const delay = Math.max((expiresIn - 30) * 1000, 0);
  refreshTimer = setTimeout(refreshAccessToken, delay);
}

export async function refreshAccessToken(): Promise<boolean> {
  try {
    const { data, error } = await apiClient.POST("/api/v1/auth/refresh");
    if (error || !data) return false;
    setTokens((data as any).access_token, (data as any).expires_in);
    return true;
  } catch {
    return false;
  }
}

export async function logout() {
  await apiClient.POST("/api/v1/auth/logout");
  state = { accessToken: null, expiresAt: null };
  setAuthToken(null);
  if (refreshTimer) clearTimeout(refreshTimer);
}

export function parseTokenFromFragment(): boolean {
  const hash = window.location.hash.slice(1);
  const params = new URLSearchParams(hash);
  const accessToken = params.get("access_token");
  const expiresIn = parseInt(params.get("expires_in") ?? "0", 10);
  if (accessToken && expiresIn) {
    setTokens(accessToken, expiresIn);
    window.history.replaceState(null, "", window.location.pathname);
    return true;
  }
  return false;
}

export function redirectToLogin() {
  window.location.href = "/api/v1/auth/login";
}
