import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token from sessionStorage/localStorage
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('repoproof_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const api = {
  // Auth
  auth: {
    login: (credentials: { email: string; password: string }) =>
      apiClient.post('/auth/login', credentials),
    register: (payload: { email: string; password: string; name: string }) =>
      apiClient.post('/auth/register', payload),
    getMe: () => apiClient.get('/auth/me'),
    getGitHubAuthUrl: () => apiClient.get('/auth/github/url'),
  },

  // Repositories
  repos: {
    list: (params?: { type?: 'all' | 'live' | 'demo' }) =>
      apiClient.get('/repositories', { params }),
    import: (repoUrlOrName: string) =>
      apiClient.post('/repositories/import', { repoUrlOrName }),
    getById: (id: string) => apiClient.get(`/repositories/${id}`),
    getFiles: (id: string) => apiClient.get(`/repositories/${id}/files`),
    analyze: (id: string, branch?: string) =>
      apiClient.post(`/repositories/${id}/analyze`, { branch }),
    triggerAI: (id: string, branch?: string) =>
      apiClient.post(`/repositories/${id}/ai-analysis`, { branch }),
    getAI: (id: string) => apiClient.get(`/repositories/${id}/ai-analysis`),
    getWeaknesses: (id: string) => apiClient.get(`/repositories/${id}/weaknesses`),
    getEvidence: (id: string) => apiClient.get(`/repositories/${id}/evidence`),
    lookupPublic: (url: string) =>
      apiClient.get('/repositories/lookup-public', { params: { url } }),
    delete: (id: string) => apiClient.delete(`/repositories/${id}`),
  },

  // Analysis
  analyses: {
    trigger: (repositoryId: string, branch?: string) =>
      apiClient.post('/analyses/trigger', { repositoryId, branch }),
    triggerAI: (repositoryId: string, branch?: string) =>
      apiClient.post(`/repositories/${repositoryId}/ai-analysis`, { branch }),
    getById: (id: string) => apiClient.get(`/analyses/${id}`),
    getByRepo: (repoId: string) =>
      apiClient.get(`/analyses/repository/${repoId}`),
    getFileTree: (repoId: string) =>
      apiClient.get(`/analyses/${repoId}/tree`),
  },

  // Skills
  skills: {
    list: () => apiClient.get('/skills'),
    getStats: () => apiClient.get('/skills/stats'),
    getByRepo: (repoId: string) =>
      apiClient.get(`/skills/repository/${repoId}`),
    getEvidence: (id: string) => apiClient.get(`/skills/${id}/evidence`),
  },

  // Interviews
  interviews: {
    generate: (repositoryId: string, analysisId?: string) =>
      apiClient.post('/interviews/generate', { repositoryId, analysisId }),
    generateSession: (repositoryId: string, options?: { difficulty?: string; category?: string; analysisId?: string }) =>
      apiClient.post('/interviews/generate', { repositoryId, ...options }),
    getSession: (id: string) => apiClient.get(`/interviews/${id}`),
    submitAnswer: (sessionId: string, questionId: string, answer: string) =>
      apiClient.post(`/interviews/${sessionId}/answer`, { questionId, answer }),
    getResults: (sessionId: string) => apiClient.get(`/interviews/${sessionId}/results`),
    getByRepo: (repoId: string) =>
      apiClient.get(`/interviews/repository/${repoId}`),
    getAnswer: (id: string) => apiClient.get(`/interviews/${id}/answer`),
  },

  // Reports
  reports: {
    list: (params?: { repositoryId?: string }) => apiClient.get('/reports', { params }),
    generate: (payload: { repositoryId?: string; analysisId?: string } | string) => {
      if (typeof payload === 'string') {
        return apiClient.post(`/reports/generate/${payload}`);
      }
      return apiClient.post('/reports/generate', payload);
    },
    getById: (id: string) => apiClient.get(`/reports/${id}`),
    getBySlug: (slug: string) => apiClient.get(`/reports/${slug}`),
    downloadPdf: (id: string) =>
      apiClient.get(`/reports/${id}/pdf`, { responseType: 'blob' }),
    enableShare: (id: string) => apiClient.post(`/reports/${id}/share`),
    disableShare: (id: string) => apiClient.delete(`/reports/${id}/share`),
    getPublic: (token: string) => apiClient.get(`/public/reports/${token}`),
    downloadPublicPdf: (token: string) =>
      apiClient.get(`/public/reports/${token}/pdf`, { responseType: 'blob' }),
    toggleVisibility: (id: string, isPublic: boolean) =>
      isPublic
        ? apiClient.post(`/reports/${id}/share`)
        : apiClient.delete(`/reports/${id}/share`),
  },

  // Users
  users: {
    getProfile: () => apiClient.get('/users/profile'),
    updateProfile: (data: any) => apiClient.put('/users/profile', data),
    getSettings: () => apiClient.get('/users/settings'),
    updateSettings: (data: any) => apiClient.put('/users/settings', data),
  },

  // Health
  health: () => apiClient.get('/health'),
};
