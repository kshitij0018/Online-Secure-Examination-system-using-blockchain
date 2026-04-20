const DEFAULT_API_BASE_URL = 'http://localhost:5000';

const cleanBaseUrl = (value) => String(value || '').trim().replace(/\/+$/, '');

export const API_BASE_URL = cleanBaseUrl(import.meta.env.VITE_API_BASE_URL) || DEFAULT_API_BASE_URL;
export const SOCKET_BASE_URL = API_BASE_URL;
