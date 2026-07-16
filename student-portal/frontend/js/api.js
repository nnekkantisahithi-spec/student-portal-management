const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('sp_token');
}

function getUser() {
  const raw = localStorage.getItem('sp_user');
  return raw ? JSON.parse(raw) : null;
}

function saveSession(token, user) {
  localStorage.setItem('sp_token', token);
  localStorage.setItem('sp_user', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('sp_token');
  localStorage.removeItem('sp_user');
}

async function apiRequest(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    /* no body */
  }

  if (!res.ok) {
    throw new Error((data && data.error) || 'Request failed');
  }
  return data;
}

function requireRole(role) {
  const user = getUser();
  if (!user || !getToken()) {
    window.location.href = 'index.html';
    return null;
  }
  if (user.role !== role) {
    window.location.href = 'index.html';
    return null;
  }
  return user;
}

function logout() {
  clearSession();
  window.location.href = 'index.html';
}
