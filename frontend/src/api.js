import axios from 'axios';
import { retryRequest } from './utils/errorHandler';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api'
});

// Attach token to all requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Retry failed requests with exponential backoff (only for 5xx errors and network issues)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    // Only retry on server errors (5xx) or network errors (no response)
    const shouldRetry = !status || status >= 500;
    
    if (shouldRetry && error.config && !error.config.__isRetry) {
      return retryRequest(() => api.request(error.config));
    }
    return Promise.reject(error);
  }
);

// Auth
export async function register(email, password, name, organization, team) {
  const res = await api.post('/auth/register', { 
    email, 
    password, 
    name,
    org: organization,
    team
  });
  return res.data;
}

export async function login(email, password) {
  const res = await api.post('/auth/login', { email, password });
  return res.data;
}

export async function getMe() {
  const res = await api.get('/auth/me');
  return res.data;
}

export async function updateProfile(updates) {
  const res = await api.patch('/auth/profile', updates);
  return res.data;
}

export async function changePassword(currentPassword, newPassword) {
  const res = await api.post('/auth/change-password', { currentPassword, newPassword });
  return res.data;
}

// Scenarios
export async function fetchScenarios() {
  const res = await api.get('/scenarios');
  return res.data;
}

export async function getNextScenario() {
  const res = await api.get('/scenarios/random/next');
  return res.data;
}

export async function getScenario(id) {
  const res = await api.get(`/scenarios/${id}`);
  return res.data;
}

// Attempts
export async function submitAttempt(scenarioId, action, responseTime) {
  const res = await api.post('/attempts', { scenarioId, action, responseTime });
  return res.data;
}

export async function fetchAttempts() {
  const res = await api.get('/attempts');
  return res.data;
}

export async function fetchStats() {
  const res = await api.get('/stats');
  return res.data;
}

// ML
export async function scoreEmail(text) {
  const res = await api.post('/ml/score', { text });
  return res.data;
}

export async function reportPhish(text, channel = 'email') {
  const res = await api.post('/ingest/report', { text, channel });
  return res.data;
}

// Assistant
export async function assistChat(text, channel = 'email') {
  const res = await api.post('/assist/chat', { text, channel });
  return res.data;
}

export async function assistAnalyze(text, channel = 'email', action = 'summary') {
  const res = await api.post('/assist/analyze', { text, channel, action });
  return res.data;
}

export async function assistWebhook(payload, provider = 'slack') {
  const res = await api.post('/assist/webhook', { payload, provider });
  return res.data;
}

// Admin
export async function fetchAllScenarios() {
  const res = await api.get('/admin/scenarios');
  return res.data;
}

export async function updateScenario(id, updates) {
  const res = await api.patch(`/admin/scenarios/${id}`, updates);
  return res.data;
}

export async function createScenario(payload) {
  const res = await api.post('/admin/scenarios', payload);
  return res.data;
}

export async function approveScenario(id) {
  const res = await api.post(`/admin/scenarios/${id}/approve`);
  return res.data;
}

export async function fetchAuditLogs() {
  const res = await api.get('/admin/audit');
  return res.data;
}

export async function fetchAdminStats() {
  const res = await api.get('/admin/stats');
  return res.data;
}

export async function health() {
  const res = await api.get('/health');
  return res.data;
}
