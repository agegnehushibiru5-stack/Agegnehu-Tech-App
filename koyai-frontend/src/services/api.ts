import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register') {
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data: { username: string; email: string; password: string; display_name: string }) =>
    api.post('/api/auth/register', data),
  login: (data: { username: string; password: string }) =>
    api.post('/api/auth/login', data),
};

export const videoAPI = {
  getFeed: (page: number = 1, limit: number = 10) =>
    api.get(`/api/videos/feed?page=${page}&limit=${limit}`),
  upload: (file: File, caption: string) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('caption', caption);
    return api.post('/api/videos/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getVideo: (id: number) => api.get(`/api/videos/${id}`),
  deleteVideo: (id: number) => api.delete(`/api/videos/${id}`),
  toggleLike: (id: number) => api.post(`/api/videos/${id}/like`),
  getComments: (videoId: number, page: number = 1) =>
    api.get(`/api/videos/${videoId}/comments?page=${page}`),
  addComment: (videoId: number, text: string) => {
    const formData = new FormData();
    formData.append('text', text);
    return api.post(`/api/videos/${videoId}/comments`, formData);
  },
  streamUrl: (filename: string) => `${API_URL}/api/videos/stream/${filename}`,
};

export const userAPI = {
  getMe: () => api.get('/api/users/me'),
  updateProfile: (data: { display_name?: string; bio?: string }) =>
    api.put('/api/users/me', data),
  getUser: (id: number) => api.get(`/api/users/${id}`),
  getUserVideos: (id: number, page: number = 1) =>
    api.get(`/api/users/${id}/videos?page=${page}`),
  toggleFollow: (id: number) => api.post(`/api/users/${id}/follow`),
};

export default api;
