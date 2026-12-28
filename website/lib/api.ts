/**
 * lib/api.ts
 *
 * Shared HTTP client for the IKI-CMS frontend.
 *
 * Exports:
 *   - apiFetch<T>(url, options)  fetch wrapper with auth + error handling
 *   - mediaUrl(path)             resolves relative media paths to full URLs
 *   - getToken / setToken / clearToken
 *
 * Base URL resolution (in priority order):
 *   1. NEXT_PUBLIC_API_URL env var, if set
 *   2. GitHub Codespaces: <name>-<any-port>.app.github.dev → <name>-8000.app.github.dev
 *   3. localhost:3000 → localhost:8000
 *   4. Same-origin (relative URLs) — for production behind a reverse proxy
 */

// ============================================================
// Token storage
// ============================================================

/**
 * localStorage keys we look for. The first hit wins. The auth module
 * (`@/lib/auth`) writes to one of these on login — if it uses a
 * different key, add it here.
 */
const TOKEN_KEYS = [
  "iki_token",
  "token",
  "auth_token",
  "authToken",
  "access_token",
] as const;

const PRIMARY_TOKEN_KEY = TOKEN_KEYS[0];

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  for (const key of TOKEN_KEYS) {
    try {
      const value = window.localStorage.getItem(key);
      if (value) return value;
    } catch {
      /* localStorage may be blocked (private mode, iframe) */
    }
  }
  return null;
}

export function setToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PRIMARY_TOKEN_KEY, token);
  } catch {
    /* ignore */
  }
}

export function clearToken(): void {
  if (typeof window === "undefined") return;
  try {
    for (const key of TOKEN_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    /* ignore */
  }
}

// ============================================================
// Base URL
// ============================================================

function getBaseUrl(): string {
  // 1. Explicit env var — always wins when set
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  if (envUrl) return envUrl.replace(/\/$/, "");

  // 2. Client-side: derive from current location
  if (typeof window !== "undefined") {
    const { protocol, hostname, port } = window.location;

    // GitHub Codespaces:
    //   <name>-3000.app.github.dev → <name>-8000.app.github.dev
    //   <name>-3001.app.github.dev → <name>-8000.app.github.dev
    //   <name>-8080.app.github.dev → <name>-8000.app.github.dev
    // The regex matches any port after the last dash and replaces it
    // with 8000, so port drift (3000 → 3001 when 3000 is busy) doesn't
    // break API calls.
    if (hostname.includes(".app.github.dev")) {
      const backendHost = hostname.replace(/-\d+(\.)/, "-8000$1");
      return `${protocol}//${backendHost}`;
    }

    // Local dev: frontend :3000 → backend :8000, same host
    if (port === "3000" || port === "3001") {
      return `${protocol}//${hostname}:8000`;
    }

    // Same-origin — production behind nginx / reverse proxy
    return "";
  }

  // 3. Server-side fallback
  return "http://localhost:8000";
}

// ============================================================
// mediaUrl
// ============================================================

/**
 * Resolve a media path (e.g. "/media/foo.jpg" or
 * "/api/publications/1/download/") to a full URL on the backend host.
 *
 * Returns `null` for null/undefined/empty input so callers can safely do:
 *     {mediaUrl(x) ? <img src={mediaUrl(x)!} /> : null}
 *
 * Absolute URLs (http://…, https://…) pass through untouched.
 */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = getBaseUrl();
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

// ============================================================
// apiFetch
// ============================================================

export type ApiFetchOptions = Omit<RequestInit, "body"> & {
  body?: BodyInit | FormData | Record<string, unknown> | null;
};

export async function apiFetch<T = unknown>(
  url: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const base = getBaseUrl();
  const fullUrl =
    url.startsWith("http://") || url.startsWith("https://")
      ? url
      : `${base}${url.startsWith("/") ? url : `/${url}`}`;

  const headers = new Headers(options.headers || {});

  // Attach the DRF auth token
  const token = getToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Token ${token}`);
  }

  // Body handling
  let body: BodyInit | null | undefined;
  const rawBody = options.body;

  if (rawBody === null) {
    body = null;
  } else if (rawBody === undefined) {
    body = undefined;
  } else if (rawBody instanceof FormData) {
    // Browser sets Content-Type with the multipart boundary — don't touch it
    body = rawBody;
  } else if (typeof rawBody === "string") {
    // Caller already serialized (e.g. JSON.stringify)
    body = rawBody;
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
  } else if (rawBody instanceof URLSearchParams) {
    body = rawBody;
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/x-www-form-urlencoded");
    }
  } else if (rawBody instanceof Blob) {
    body = rawBody;
  } else if (rawBody instanceof ArrayBuffer) {
    body = rawBody;
  } else if (typeof rawBody === "object") {
    // Plain object — auto-stringify
    body = JSON.stringify(rawBody);
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
  }

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  const res = await fetch(fullUrl, {
    ...options,
    headers,
    body,
  });

  // 204 No Content — nothing to parse
  if (res.status === 204) {
    return null as T;
  }

  // 401 — clear the token so the auth hook redirects on next mount
  if (res.status === 401) {
    clearToken();
    throw new Error("Session expired. Please sign in again.");
  }

  // Read the body once
  const text = await res.text();
  let data: unknown = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      // Non-JSON — HTML error page, plain text, etc.
      data = text;
    }
  }

  if (!res.ok) {
    throw new Error(extractErrorMessage(data, res));
  }

  return data as T;
}

// ============================================================
// Error message extraction
// ============================================================

/**
 * Produce a readable message from a DRF error response.
 *
 * Handles:
 *   {"detail": "…"}
 *   {"message": "…"}
 *   {"title": ["This field is required."]}
 *   {"non_field_errors": ["…"]}
 *   Plain-text responses
 *   HTML error pages (falls back to a status message)
 */
function extractErrorMessage(data: unknown, res: Response): string {
  const fallback = `Request failed (${res.status}${
    res.statusText ? ` ${res.statusText}` : ""
  })`;

  if (!data) return fallback;

  if (typeof data === "string") {
    const trimmed = data.trim();
    // Only use plain text if it's short and doesn't look like HTML
    if (
      trimmed.length > 0 &&
      trimmed.length < 200 &&
      !trimmed.startsWith("<")
    ) {
      return trimmed;
    }
    return fallback;
  }

  if (typeof data === "object") {
    const d = data as Record<string, unknown>;

    // Common DRF keys first
    for (const key of [
      "detail",
      "message",
      "error",
      "non_field_errors",
    ] as const) {
      const v = d[key];
      if (typeof v === "string" && v.trim()) return v.trim();
      if (Array.isArray(v) && v.length > 0 && typeof v[0] === "string") {
        return v[0];
      }
    }

    // Field-level errors: { title: ["This field is required."] }
    for (const [key, value] of Object.entries(d)) {
      if (typeof value === "string" && value.trim()) {
        return `${key}: ${value}`;
      }
      if (
        Array.isArray(value) &&
        value.length > 0 &&
        typeof value[0] === "string"
      ) {
        return `${key}: ${value[0]}`;
      }
    }
  }

  return fallback;
}