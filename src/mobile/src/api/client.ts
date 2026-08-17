import Constants from "expo-constants";

const BACKEND_PORT = 8000;

/**
 * Resolves the FastAPI base URL the same way the web client would (same-origin
 * dev server pattern), adapted for Expo: honor an explicit override, else
 * derive the LAN host Metro is running on (so physical devices/emulators can
 * reach a backend running on the dev machine), else fall back to localhost.
 */
function getApiBaseUrl(): string {
  const override = process.env.EXPO_PUBLIC_API_URL;
  if (override) return override;

  const debuggerHost = Constants.expoConfig?.hostUri ?? Constants.expoGoConfig?.debuggerHost;
  const host = debuggerHost?.split(":")[0];

  if (host) {
    return `http://${host}:${BACKEND_PORT}/api/v1`;
  }

  return `http://localhost:${BACKEND_PORT}/api/v1`;
}

export const API_BASE_URL = getApiBaseUrl();

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? "GET",
    headers: {
      // Omit Content-Type for FormData so fetch sets the multipart boundary itself.
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: isFormData ? (options.body as FormData) : options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const detail = await response
      .json()
      .then((data) => data.detail)
      .catch(() => undefined);
    throw new ApiError(response.status, detail ?? `Request failed (${response.status})`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
