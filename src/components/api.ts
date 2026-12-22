export class ApiError extends Error {
  status: number;
  code?: string;
  limit?: number;
  constructor(message: string, status: number, code?: string, limit?: number) {
    super(message);
    this.status = status;
    this.code = code;
    this.limit = limit;
  }
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(init?.headers ?? {}),
    },
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string; code?: string; limit?: number };
  if (!response.ok) throw new ApiError(data.error || "Request failed", response.status, data.code, data.limit);
  return data;
}
