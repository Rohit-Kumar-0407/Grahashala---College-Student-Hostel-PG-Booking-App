const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');
let accessToken = null;
let refreshPromise = null;

export function setAccessToken(token) { accessToken = token; }
export function getAccessToken() { return accessToken; }

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const res = await fetch(`${API_BASE}/auth/refresh`, { method: 'POST', credentials: 'include', headers: { 'x-grahashala-client': 'web' } });
      if (!res.ok) { accessToken = null; return null; }
      const body = await res.json();
      accessToken = body?.data?.accessToken ?? null;
      return accessToken;
    })().finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}

async function apiRequest(path, options = {}) {
  const { auth = false, retry = true, headers, ...init } = options;
  const url = path.startsWith('http') ? path : `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
  const reqHeaders = new Headers(headers);
  if (!reqHeaders.has('Content-Type') && init.body) reqHeaders.set('Content-Type', 'application/json');
  if (auth && accessToken) reqHeaders.set('Authorization', `Bearer ${accessToken}`);
  const res = await fetch(url, { ...init, headers: reqHeaders, credentials: 'include' });
  if (res.status === 401 && auth && retry) {
    const refreshed = await refreshAccessToken();
    if (refreshed) return apiRequest(path, { ...options, retry: false });
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const err = new Error(data?.error?.message || `Request failed (${res.status})`);
    err.status = res.status; err.code = data?.error?.code; err.details = data?.error?.details;
    throw err;
  }
  return data;
}

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: (path, body, options) => apiRequest(path, { ...options, method: 'PATCH', body: body === undefined ? undefined : JSON.stringify(body) }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
};

