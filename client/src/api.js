// One place for all API calls. The token is sent on every request; the server checks role and ownership.
const TOKEN_KEY = 'ra_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export class ApiError extends Error {
  constructor(status, body) {
    super((body && body.error) || 'Request failed');
    this.status = status;
    this.field = body && body.field;
    this.errors = (body && body.errors) || (body && body.field ? { [body.field]: body.error } : {});
  }
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`/api${path}`, { method, headers, body: form || (body !== undefined ? JSON.stringify(body) : undefined) });
  const data = res.headers.get('content-type')?.includes('application/json') ? await res.json() : null;
  if (res.status === 401 && token) {
    setToken(null);
    window.location.assign('/login');
  }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

// Open an uploaded document in a new tab (needs the token, so it is fetched first).
export async function openDocument(appId, docId) {
  const res = await fetch(`/api/applications/${appId}/documents/${docId}/file`, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!res.ok) throw new ApiError(res.status, { error: 'Could not open the document' });
  window.open(URL.createObjectURL(await res.blob()), '_blank');
}
