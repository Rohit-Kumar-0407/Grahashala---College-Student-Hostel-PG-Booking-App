const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');

let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'x-grahashala-client': 'web' },
      });
      if (!res.ok) {
        accessToken = null;
        return null;
      }
      const body = (await res.json()) as { data?: { accessToken?: string } };
      const token = body.data?.accessToken ?? null;
      accessToken = token;
      return token;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export interface ApiRequestOptions extends RequestInit {
  auth?: boolean;
  retry?: boolean;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { auth = false, retry = true, headers, ...init } = options;
  const url = path.startsWith('http') ? path : `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;

  const reqHeaders = new Headers(headers);
  if (!reqHeaders.has('Content-Type') && init.body) reqHeaders.set('Content-Type', 'application/json');
  if (auth && accessToken) reqHeaders.set('Authorization', `Bearer ${accessToken}`);

  const res = await fetch(url, {
    ...init,
    headers: reqHeaders,
    credentials: 'include',
  });

  if (res.status === 401 && auth && retry) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return apiRequest<T>(path, { ...options, retry: false });
    }
  }

  const text = await res.text();
  const data = text ? (JSON.parse(text) as unknown) : null;

  if (!res.ok) {
    const err = data as { error?: { code?: string; message?: string; details?: unknown } } | null;
    const error = new Error(err?.error?.message || `Request failed (${res.status})`) as Error & {
      status?: number;
      code?: string;
      details?: unknown;
    };
    error.status = res.status;
    if (err?.error?.code) error.code = err.error.code;
    if (err?.error?.details !== undefined) error.details = err.error.details;
    throw error;
  }

  return data as T;
}

export const api = {
  get: <T>(path: string, options?: ApiRequestOptions) => apiRequest<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'POST', body: body === undefined ? null : JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'PATCH', body: body === undefined ? null : JSON.stringify(body) }),
};
