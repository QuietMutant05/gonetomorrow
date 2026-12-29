const TOKEN_KEY = 'gonetomorrow-token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// What every failed request throws, so pages can show the message and mark the wrong fields.
export class ApiError extends Error {
  constructor(message, status, fieldErrors = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`/api${path}`, { method, headers, body: JSON.stringify(body) });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }

  // A successful delete answers 204 with no body.
  if (response.status === 204) return null;

  // If the API is down, the dev server can answer with something that isn't JSON.
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    // An expired log-in on any page: tell AuthContext, which sends the user to the log-in page.
    if (response.status === 401 && token) window.dispatchEvent(new Event('session-expired'));
    throw new ApiError(
      data.message || 'The server is not answering. Try again in a moment.',
      response.status,
      data.fieldErrors,
    );
  }
  return data;
}

export const api = {
  register: (details) => request('/auth/register', { method: 'POST', body: details }),
  login: (details) => request('/auth/login', { method: 'POST', body: details }),
  getCurrentUser: () => request('/auth/me'),

  getTeam: () => request('/team'),
  loadSampleTeam: () => request('/team/sample', { method: 'POST' }),
  // `days` is left out when they leave for good.
  getImpact: (awayIds, days) =>
    request(`/impact?away=${awayIds.join(',')}${days ? `&days=${days}` : ''}`),

  getPlan: (protect) => request(`/plan?protect=${protect}`),

  lookUpRepo: (link) => request(`/github?${new URLSearchParams({ link })}`),
  importFolders: (services) => request('/github/import', { method: 'POST', body: { services } }),

  createPerson: (values) => request('/people', { method: 'POST', body: values }),
  updatePerson: (id, values) => request(`/people/${id}`, { method: 'PUT', body: values }),
  deletePerson: (id) => request(`/people/${id}`, { method: 'DELETE' }),

  createService: (values) => request('/services', { method: 'POST', body: values }),
  updateService: (id, values) => request(`/services/${id}`, { method: 'PUT', body: values }),
  deleteService: (id) => request(`/services/${id}`, { method: 'DELETE' }),

  createAccess: (values) => request('/access', { method: 'POST', body: values }),
  removeAccess: (id) => request(`/access/${id}`, { method: 'DELETE' }),

  startHandover: (values) => request('/handovers', { method: 'POST', body: values }),
  finishNextStep: (id) => request(`/handovers/${id}/steps`, { method: 'PATCH' }),
  cancelHandover: (id) => request(`/handovers/${id}`, { method: 'DELETE' }),
  // `kind` is left out to get every kind.
  getHistory: (kind) => request(`/history${kind ? `?kind=${kind}` : ''}`),
};
