import axios from 'axios';

const PROD_API = ['https://', 'portfolioapi-z9oj', '.onrender.com'].join('');
const baseURL = import.meta.env.VITE_API_URL || PROD_API;

export const api = axios.create({
  baseURL,
  withCredentials: true, // Envía y recibe cookies HttpOnly entre Vercel y Render
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para extraer los mensajes de validación de .NET 8
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data;
    const validationDetails = data?.errors
      ? Object.values(data.errors).flat().join(' | ')
      : null;

    const message =
      validationDetails ||
      data?.message ||
      error.message ||
      'Error de conexión con el servidor';

    return Promise.reject(new Error(message));
  }
);

// Helper tipado compatible con el resto de tus páginas
export async function apiFetch<T>(endpoint: string, options?: { method?: string; body?: string }): Promise<T> {
  const response = await api.request<T>({
    url: endpoint,
    method: (options?.method as any) || 'GET',
    data: options?.body ? JSON.parse(options.body) : undefined,
  });
  return response.data;
}