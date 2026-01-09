import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || "http://192.168.1.150:8080";

const TOKEN_KEY = 'auth.token';

async function request(path: string, options: RequestInit = {}) {
  const url = `${API_BASE_URL}${path}`;
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  const headers = new Headers(options.headers as HeadersInit | undefined);

  // Không gửi token cho các endpoint public (login/register) để tránh lỗi ExpiredJwtException từ backend filter
  const isPublicEndpoint = path.includes('/login') || path.includes('/register');

  if (token && !isPublicEndpoint) {
    console.log('[API] Using token:', token.substring(0, 10) + '...');
    headers.set('Authorization', `Bearer ${token}`);
  } else {
    if (isPublicEndpoint) {
      console.log('[API] Skipping token for public endpoint:', path);
    } else {
      console.warn('[API] No token found in AsyncStorage');
    }
  }

  // Debug headers before removing Content-Type
  console.log('[API] Request initial headers:', JSON.stringify(Object.fromEntries(headers.entries())));

  let body = options.body;
  // Detect FormData robustly in a single place
  const isFormData = body && (
    (typeof FormData !== 'undefined' && body instanceof FormData) ||
    (typeof body === 'object' && body !== null && '_parts' in body)
  );

  // Normalize body: stringify objects that are NOT FormData/Blobs
  if (body && !isFormData && typeof body !== 'string' && !(body instanceof Blob) && !(body instanceof ArrayBuffer)) {
    try {
      body = JSON.stringify(body);
    } catch (e) {
      console.error('[API] Failed to stringify body:', e);
    }
  }

  // Set default Content-Type for JSON
  if (!isFormData && body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // IMPORTANT: For FormData, MUST NOT set Content-Type to allow fetch to set boundary
  if (isFormData) {
    headers.delete('Content-Type');
  }

  // Debug request
  console.log(`[API] ${options.method || 'GET'} ${url}`);
  if (isFormData) {
    console.log('[API] Sending FormData body...');
  }

  let response: Response;
  try {
    response = await fetch(url, { ...options, body, headers });
  } catch (err: any) {
    const networkError: any = new Error(
      `Không thể kết nối tới server: ${url}. Kiểm tra mạng/Base URL (EXPO_PUBLIC_API_BASE_URL).`
    );
    networkError.cause = err;
    networkError.code = 'NETWORK_ERROR';
    throw networkError;
  }

  let json: any = null;
  const text = await response.text();
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      // Non-JSON response
      json = text;
    }
  }

  if (!response.ok) {
    const message = (json && json.message) ? json.message : `HTTP ${response.status}`;
    const error: any = new Error(message);
    error.status = response.status;
    error.data = json;
    error.url = url;

    // Tự động xóa token nếu gặp lỗi 401/403 (Token hết hạn hoặc không hợp lệ)
    if (response.status === 401 || response.status === 403) {
      console.warn('[API] Token expired or invalid, clearing storage...');
      AsyncStorage.removeItem(TOKEN_KEY).catch(err => console.error('Failed to clear token:', err));
    }

    throw error;
  }

  return json;
}

export const api = {
  get: (path: string) => request(path, { method: 'GET' }),
  post: (path: string, body?: any) => request(path, { method: 'POST', body }),
  put: (path: string, body?: any) => request(path, { method: 'PUT', body }),
  delete: (path: string) => request(path, { method: 'DELETE' }),
};

export type ApiResponse<T> = {
  message: string;
  data: T;
  success: boolean;
  statusCode: number;
};


