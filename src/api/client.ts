const API_BASE_URL = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? ""
).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown) {
    super(getSafeErrorMessage(status));
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  token?: string | null;
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function getSafeErrorMessage(status: number): string {
  if (status === 0) return "Unable to connect. Please check your connection and try again.";
  if (status === 400 || status === 422) {
    return "Please check the information you entered and try again.";
  }

  switch (status) {
    case 401:
      return "Your sign-in details are invalid or your session has expired. Please try again.";
    case 403:
      return "You don't have permission to do that.";
    case 404:
      return "The requested information could not be found.";
    case 409:
      return "This action conflicts with existing information. Please review and try again.";
    case 429:
      return "Too many requests. Please wait a moment and try again.";
    default:
      if (status >= 500) return "The service is temporarily unavailable. Please try again later.";
      return "Something went wrong. Please try again.";
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, token } = options;

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, null);
  }

  const text = await res.text();
  const data = text ? safeJsonParse(text) : null;

  if (!res.ok) {
    throw new ApiError(res.status, data);
  }

  return data as T;
}

/** Many list endpoints on this backend 404 (with a message) instead of returning `[]` when empty. */
export async function fetchListOrEmpty<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T[]> {
  try {
    const result = await apiFetch<{ data: T[] } | T[]>(path, options);
    const data = Array.isArray(result) ? result : result.data;
    return Array.isArray(data) ? data : [];
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return [];
    throw error;
  }
}

/** For single-record lookups that also 404 with a message when missing. */
export async function fetchOneOrNull<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T | null> {
  try {
    const result = await apiFetch<{ data: T }>(path, options);
    return result.data ?? null;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
