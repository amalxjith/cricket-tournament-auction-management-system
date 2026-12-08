import axios from 'axios';
import type { ApiResponse } from '@/types';

const api = axios.create({
  baseURL: '/api',
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the admin auth token when available (verified by the backend on privileged routes)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** GET an endpoint and unwrap the standard `{ success, data }` envelope. */
export async function fetchData<T>(url: string): Promise<T> {
  const response = await api.get<ApiResponse<T>>(url);
  return response.data.data;
}

/** Converts any thrown value into a human-readable message. */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const serverMessage = (error.response?.data as { error?: string } | undefined)?.error;
    if (serverMessage) return serverMessage;
    if (!error.response) return 'Unable to reach the server. Check your network connection.';
    if (error.response.status >= 500) {
      return `Server error (${error.response.status}). Make sure the API server is running on port 5000.`;
    }
    return `Request failed with status ${error.response.status}.`;
  }
  if (error instanceof Error) return error.message;
  return 'An unexpected error occurred.';
}

/** True when the server rejected the request because the admin session is missing/expired. */
export function isUnauthorizedError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export default api;
