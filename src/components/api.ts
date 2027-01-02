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

function requestPlatform(): string {
  if (typeof window === "undefined") return "web";
  const cap = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } }).Capacitor;
  if (cap?.isNativePlatform?.()) {
    const platform = cap.getPlatform?.();
    if (platform === "ios" || platform === "android") return platform;
  }
  return "web";
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      "X-Bookdrift-Platform": requestPlatform(),
      ...(init?.headers ?? {}),
    },
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string; code?: string; limit?: number };
  if (!response.ok) throw new ApiError(data.error || "Request failed", response.status, data.code, data.limit);
  const method = (init?.method || "GET").toUpperCase();
  if (method !== "GET" && /^\/api\/(placements|rooms|library|onboarding)(\/|$)/.test(url)) {
    const { invalidateShelfDataCache } = await import("./shelf-cache");
    await invalidateShelfDataCache();
  }
  return data;
}
