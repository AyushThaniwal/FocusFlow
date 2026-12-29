import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
});

let onUnauthorized = () => {};

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

api.interceptors.request.use((config) => {
  const tzOffset = -new Date().getTimezoneOffset();
  config.params = { tzOffset, ...(config.params || {}) };
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const authBoot = url.includes('/auth/me') || url.includes('/auth/login') || url.includes('/auth/register');
    if (error.response?.status === 401 && !authBoot) onUnauthorized();
    return Promise.reject(error);
  }
);

export const authApi = {
  me: () => api.get('/auth/me'),
  login: (body) => api.post('/auth/login', body),
  register: (body) => api.post('/auth/register', body),
  logout: () => api.post('/auth/logout'),
};

export const taskApi = {
  list: (params) => api.get('/tasks', { params }),
  create: (body) => api.post('/tasks', body),
  update: (id, body) => api.put(`/tasks/${id}`, body),
  remove: (id) => api.delete(`/tasks/${id}`),
};

export const sessionApi = {
  list: (params) => api.get('/sessions', { params }),
  create: (body) => api.post('/sessions', body),
  analytics: () => api.get('/sessions/analytics'),
};

export const distractionApi = {
  list: (params) => api.get('/distractions', { params }),
  create: (body) => api.post('/distractions', body),
  remove: (id) => api.delete(`/distractions/${id}`),
};

export const dashboardApi = {
  summary: () => api.get('/dashboard/summary'),
  insights: () => api.get('/dashboard/insights'),
};

export const userApi = {
  update: (body) => api.put('/users/profile', body),
  changePassword: (body) => api.put('/users/change-password', body),
};
