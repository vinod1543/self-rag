import { getToken } from "@/lib/auth/token";

export type ApiClientOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

export type StreamPostOptions = {
  signal?: AbortSignal;
  headers?: Record<string, string>;
};

export type ApiUploadOptions = {
  signal?: AbortSignal;
  headers?: Record<string, string>;
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

type ApiErrorBody = {
  error?: string | { code?: string; message?: string; details?: Record<string, unknown> };
  detail?: string;
  field?: string;
};

export class ApiError extends Error {
  status: number;
  code: string | null;
  field: string | null;

  constructor(
    message: string,
    options: {
      status: number;
      code?: string | null;
      field?: string | null;
    },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options.status;
    this.code = options.code ?? null;
    this.field = options.field ?? null;
  }
}

async function parseError(response: Response, fallback: string): Promise<ApiError> {
  const rawText = await response.text();
  if (!rawText) {
    return new ApiError(`${fallback}: ${response.status} ${response.statusText}`, {
      status: response.status,
    });
  }

  try {
    const body = JSON.parse(rawText) as ApiErrorBody;
    if (typeof body.error === "string") {
      return new ApiError(body.detail || body.error, {
        status: response.status,
        code: body.error,
        field: body.field ?? null,
      });
    }
    if (body.error && typeof body.error === "object") {
      return new ApiError(body.error.message || body.error.code || fallback, {
        status: response.status,
        code: body.error.code ?? null,
      });
    }
  } catch {
    return new ApiError(`${fallback}: ${response.status} ${rawText}`, {
      status: response.status,
    });
  }

  return new ApiError(`${fallback}: ${response.status} ${rawText}`, {
    status: response.status,
  });
}

export async function apiFetch<T>(path: string, options: ApiClientOptions = {}): Promise<T> {
  const { method = "GET", body, headers = {}, signal } = options;
  const token = await getToken();

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });

  if (!response.ok) {
    throw await parseError(response, "Request failed");
  }

  if (response.status === 204) {
    return undefined as T;
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function streamPost(
  path: string,
  payload: unknown,
  options: StreamPostOptions = {},
): Promise<ReadableStream<Uint8Array> | null> {
  const { signal, headers = {} } = options;
  const token = await getToken();

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    throw await parseError(response, "Stream request failed");
  }

  return response.body;
}

export async function apiUpload<T>(
  path: string,
  body: FormData,
  options: ApiUploadOptions = {},
): Promise<T> {
  const { signal, headers = {} } = options;
  const token = await getToken();

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body,
    signal,
  });

  if (!response.ok) {
    throw await parseError(response, "Upload failed");
  }

  if (response.status === 204) {
    return undefined as T;
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
