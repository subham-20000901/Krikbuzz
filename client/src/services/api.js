import axios from 'axios';
import { API_BASE_URL, TOKEN_KEY } from '../utils/format';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the persisted JWT on every request; authSlice keeps localStorage in sync.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  signup: (payload) => api.post('/api/auth/signup', payload).then((r) => r.data),
  login: (payload) => api.post('/api/auth/login', payload).then((r) => r.data),
  me: () => api.get('/api/auth/me').then((r) => r.data),
};

export const matchesApi = {
  list: () => api.get('/api/matches').then((r) => r.data),
  get: (id) => api.get(`/api/matches/${id}`).then((r) => r.data),
  ballsSince: (id, since = 0) =>
    api.get(`/api/matches/${id}/balls`, { params: { since } }).then((r) => r.data),
};

export const predictionsApi = {
  mine: (id) => api.get(`/api/matches/${id}/predictions`).then((r) => r.data),
  submit: (id, payload) =>
    api.post(`/api/matches/${id}/predictions`, payload).then((r) => r.data),
  leaderboard: (id) => api.get(`/api/matches/${id}/leaderboard`).then((r) => r.data),
};

export const chatApi = {
  recent: (id) => api.get(`/api/matches/${id}/chat`).then((r) => r.data),
  send: (id, text) => api.post(`/api/matches/${id}/chat`, { text }).then((r) => r.data),
};

export const aiApi = {
  ask: (id, question) => api.post(`/api/matches/${id}/ask`, { question }).then((r) => r.data),
};

export const adminApi = {
  simulate: (id, payload) =>
    api.post(`/api/matches/${id}/simulate`, payload).then((r) => r.data),
  simulatorStatus: (id) =>
    api.get(`/api/matches/${id}/simulator-status`).then((r) => r.data),
};
