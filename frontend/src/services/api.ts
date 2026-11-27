import type {
  ApiError,
  Certification,
  ContactMessage,
  Education,
  Experience,
  PortfolioContent,
  PortfolioSettings,
  Project,
  Skill,
} from '../types';

const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
let csrfToken = '';

export function getAssetUrl(path: string | null): string {
  if (!path) return '';
  return path.startsWith('/uploads/') && API_URL ? `${API_URL}${path}` : path;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (csrfToken && init.method && !['GET', 'HEAD', 'OPTIONS'].includes(init.method)) {
    headers.set('X-CSRF-Token', csrfToken);
  }

  const response = await fetch(`${API_URL}/api${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });
  const payload = (await response.json().catch(() => null)) as
    | { data?: T; error?: { message?: string } }
    | null;
  if (!response.ok) {
    const error = new Error(payload?.error?.message ?? 'The request could not be completed.') as ApiError;
    error.status = response.status;
    throw error;
  }
  return payload?.data as T;
}

export async function initializeCsrf(): Promise<void> {
  const result = await request<{ token: string }>('/auth/csrf');
  csrfToken = result.token;
}

export const portfolioApi = {
  get: () => request<PortfolioContent>('/portfolio'),
  sendMessage: (data: { name: string; email: string; subject: string; message: string }) =>
    request<{ id: string }>('/contact', { method: 'POST', body: JSON.stringify(data) }),
};

export const adminApi = {
  login: (email: string, password: string) =>
    request<{ email: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<{ email: string }>('/auth/me'),
  logout: () => request<null>('/auth/logout', { method: 'POST' }),
  messages: () => request<ContactMessage[]>('/admin/messages'),
  deleteMessage: (id: string) =>
    request<null>(`/admin/messages/${id}`, { method: 'DELETE' }),
  save: (kind: 'projects' | 'skills' | 'education' | 'experience' | 'certifications', id: string | null, data: unknown) =>
    request<Project | Skill | Education | Experience | Certification>(
      `/admin/${kind}${id ? `/${id}` : ''}`,
      { method: id ? 'PUT' : 'POST', body: JSON.stringify(data) },
    ),
  remove: (kind: 'projects' | 'skills' | 'education' | 'experience' | 'certifications', id: string) =>
    request<null>(`/admin/${kind}/${id}`, { method: 'DELETE' }),
  updateSettings: (data: Partial<PortfolioSettings>) =>
    request<PortfolioSettings>('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  upload: async (file: File, kind: 'resume' | 'project-image') => {
    const body = new FormData();
    body.append('file', file);
    body.append('kind', kind);
    return request<{ path: string }>('/admin/uploads', { method: 'POST', body });
  },
};
