// Thin wrapper around fetch for talking to the backend.
// In development, Vite proxies /api to the backend (see vite.config.js).
// `||` (not `??`) so an empty VITE_API_URL= line in .env.local still falls back.
const BASE_URL = import.meta.env.VITE_API_URL || '/api'

export async function request(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })

  if (!response.ok) {
    // Prefer the backend's { error: '...' } message when there is one.
    const body = await response.json().catch(() => null)
    throw new Error(body?.error ?? `Request failed: ${response.status} ${response.statusText}`)
  }

  return response.json()
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
  put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (path) => request(path, { method: 'DELETE' }),
}
