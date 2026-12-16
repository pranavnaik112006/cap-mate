const API_BASE = '/api';

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(message: string, status: number, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('cap_token');
  const headers = new Headers(options.headers || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    // If not on login page, clear token and notify
    if (!window.location.pathname.includes('/login')) {
      localStorage.removeItem('cap_token');
      localStorage.removeItem('cap_user');
      window.dispatchEvent(new Event('cap_auth_expired'));
    }
  }

  if (!response.ok) {
    let errorDetail = `HTTP error ${response.status}`;
    let data = null;
    try {
      data = await response.json();
      errorDetail = data.detail || errorDetail;
    } catch {
      // not JSON
    }
    throw new ApiError(errorDetail, response.status, data);
  }

  // Handle empty responses
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return response.json();
  }
  return response.text() as unknown as T;
}

export const api = {
  get: <T>(url: string, options?: RequestInit) => request<T>(url, { method: 'GET', ...options }),
  post: <T>(url: string, body?: any, options?: RequestInit) =>
    request<T>(url, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
      ...options,
    }),
  put: <T>(url: string, body?: any, options?: RequestInit) =>
    request<T>(url, {
      method: 'PUT',
      body: body instanceof FormData ? body : JSON.stringify(body),
      ...options,
    }),
  delete: <T>(url: string, options?: RequestInit) => request<T>(url, { method: 'DELETE', ...options }),

  // File Download Helper
  downloadFile: async (endpoint: string, fallbackFilename: string) => {
    const token = localStorage.getItem('cap_token');
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        Authorization: token ? `Bearer ${token}` : '',
      },
    });

    if (!response.ok) {
      throw new Error(`Download failed with status ${response.status}`);
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    
    // Extract filename from header if available
    const disposition = response.headers.get('content-disposition');
    let filename = fallbackFilename;
    if (disposition && disposition.indexOf('filename=') !== -1) {
      const match = disposition.match(/filename=(.+)/);
      if (match && match[1]) {
        filename = match[1].replace(/["']/g, '');
      }
    }
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};
