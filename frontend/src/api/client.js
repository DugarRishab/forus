// API client for making HTTP requests

const BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

class ApiClient {
  constructor(baseURL) {
    this.baseURL = baseURL;
  }

  async request(method, endpoint, data = null, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    const config = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      credentials: 'include', // Include cookies
      ...options
    };

    if (data && method !== 'GET') {
      config.body = JSON.stringify(data);
    }

    const response = await fetch(url, config);
    
    // Parse response
    let responseData;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      responseData = await response.json();
    } else {
      responseData = await response.text();
    }

    // Handle errors
    if (!response.ok) {
      const error = new Error(responseData?.error || 'Request failed');
      error.response = { status: response.status, data: responseData };
      throw error;
    }

    return { data: responseData, status: response.status };
  }

  get(endpoint, options) {
    return this.request('GET', endpoint, null, options);
  }

  post(endpoint, data, options) {
    return this.request('POST', endpoint, data, options);
  }

  put(endpoint, data, options) {
    return this.request('PUT', endpoint, data, options);
  }

  patch(endpoint, data, options) {
    return this.request('PATCH', endpoint, data, options);
  }

  delete(endpoint, options) {
    return this.request('DELETE', endpoint, null, options);
  }

  // File upload with FormData
  async upload(endpoint, formData, onProgress) {
    const url = `${this.baseURL}${endpoint}`;
    
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          const percent = Math.round((event.loaded / event.total) * 100);
          onProgress(percent);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve({ data: JSON.parse(xhr.responseText) });
          } catch {
            resolve({ data: xhr.responseText });
          }
        } else {
          reject(new Error(xhr.statusText));
        }
      };

      xhr.onerror = () => reject(new Error('Upload failed'));

      xhr.open('POST', url);
      xhr.withCredentials = true;
      xhr.send(formData);
    });
  }
}

export const api = new ApiClient(BASE_URL);

// Convenience exports for specific endpoints
export const authApi = {
  requestMagicLink: (email) => api.post('/auth/request-magic-link', { email }),
  verify: (token) => api.get(`/auth/verify?token=${token}`),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.patch('/auth/me', data)
};

export const chatApi = {
  getConversations: () => api.get('/conversations'),
  getOrCreateConvo: () => api.post('/conversations'),
  getMessages: (convoId, params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/conversations/${convoId}/messages?${query}`);
  },
  sendMessage: (convoId, data) => api.post(`/conversations/${convoId}/messages`, data),
  viewMessage: (messageId) => api.post(`/messages/${messageId}/view`),
  reactToMessage: (messageId, emoji) => api.post(`/messages/${messageId}/react`, { emoji })
};

export const lettersApi = {
  getAll: () => api.get('/letters'),
  getOne: (id) => api.get(`/letters/${id}`),
  create: (data) => api.post('/letters', data),
  delete: (id) => api.delete(`/letters/${id}`)
};

export const eventsApi = {
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/events?${query}`);
  },
  getOne: (id) => api.get(`/events/${id}`),
  create: (data) => api.post('/events', data),
  update: (id, data) => api.put(`/events/${id}`, data),
  delete: (id) => api.delete(`/events/${id}`)
};

export const todosApi = {
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/todos?${query}`);
  },
  create: (data) => api.post('/todos', data),
  update: (id, data) => api.put(`/todos/${id}`, data),
  complete: (id) => api.post(`/todos/${id}/complete`),
  delete: (id) => api.delete(`/todos/${id}`)
};

export const storiesApi = {
  getAll: () => api.get('/stories'),
  create: (data) => api.post('/stories', data),
  view: (id) => api.post(`/stories/${id}/view`),
  react: (id, emoji) => api.post(`/stories/${id}/react`, { emoji }),
  delete: (id) => api.delete(`/stories/${id}`)
};

export const statsApi = {
  get: () => api.get('/stats'),
  checkin: () => api.post('/stats/checkin')
};

export const pushApi = {
  getVapidKey: () => api.get('/push/vapid-key'),
  subscribe: (subscription) => api.post('/push/subscribe', { subscription }),
  unsubscribe: (endpoint) => api.post('/push/unsubscribe', { endpoint })
};

export const uploadsApi = {
  upload: (formData) => api.upload('/uploads', formData),
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/uploads?${query}`);
  }
};
