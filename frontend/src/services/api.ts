const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api/v1";

export function getAccessToken(): string | null {
  return localStorage.getItem("civiceye_access_token");
}

export function setAuthTokens(access: string, refresh: string): void {
  localStorage.setItem("civiceye_access_token", access);
  localStorage.setItem("civiceye_refresh_token", refresh);
}

export function clearAuthTokens(): void {
  localStorage.removeItem("civiceye_access_token");
  localStorage.removeItem("civiceye_refresh_token");
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      message = err.detail || err.message || message;
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return res.json() as Promise<T>;
  }
  return res.text() as unknown as T;
}
