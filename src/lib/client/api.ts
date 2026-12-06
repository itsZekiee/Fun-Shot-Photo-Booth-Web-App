'use client';

export class ApiClientError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

export async function api<T = any>(path: string, init: RequestInit & { token?: string; json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.token) headers.set('x-p1-token', init.token);
  let body = init.body;
  if (init.json !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(init.json);
  }
  const res = await fetch(path, { ...init, headers, body, cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiClientError(res.status, data?.error ?? `Request failed (${res.status})`, data?.code);
  return data as T;
}

export interface Presigned {
  key: string;
  uploadUrl: string;
  method: 'PUT';
  headers: Record<string, string>;
}

/** Direct-to-storage upload using a pre-signed URL. */
export async function putToStorage(p: Presigned, blob: Blob) {
  const res = await fetch(p.uploadUrl, { method: p.method, headers: p.headers, body: blob });
  if (!res.ok) throw new Error(`Upload failed (${res.status})`);
}

/* ---- host token persistence (never sent anywhere except our own API) ---- */
export interface HostRecord {
  id: string;
  token: string;
}
const HOST_KEY = (id: string) => `funshot:host:${id}`;
export const saveHost = (r: HostRecord) => {
  localStorage.setItem(HOST_KEY(r.id), JSON.stringify(r));
  localStorage.setItem('funshot:lastHost', r.id);
};
export const loadHost = (id: string): HostRecord | null => {
  try {
    return JSON.parse(localStorage.getItem(HOST_KEY(id)) ?? 'null');
  } catch {
    return null;
  }
};
export const lastHostId = () => localStorage.getItem('funshot:lastHost');
export const forgetHost = (id: string) => {
  localStorage.removeItem(HOST_KEY(id));
  if (localStorage.getItem('funshot:lastHost') === id) localStorage.removeItem('funshot:lastHost');
};
