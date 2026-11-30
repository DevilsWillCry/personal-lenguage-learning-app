import { useQuery } from "@tanstack/react-query";
import type { AiCapabilities } from "@lla/shared";
import { reportNetworkFailure, reportNetworkSuccess } from "./connectivity";

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// Auth probes handle their own 401 (login form error / RequireAuth redirect).
const AUTH_PREFIX = "/api/auth/";

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  let res: Response;
  try {
    res = await fetch(path, { credentials: "same-origin", ...init, headers });
  } catch (err) {
    // fetch rejects with TypeError only on network failure (not on HTTP errors).
    if (err instanceof TypeError) reportNetworkFailure();
    throw err;
  }
  reportNetworkSuccess();
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith(AUTH_PREFIX) && window.location.pathname !== "/login") {
      window.location.assign("/login");
    }
    let message = res.statusText;
    try {
      const body = (await res.json()) as { error?: string; message?: string };
      message = body.error ?? body.message ?? message;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export function useAiCapabilities() {
  return useQuery({
    queryKey: ["ai", "capabilities"],
    queryFn: () => api<AiCapabilities>("/api/ai/capabilities"),
    staleTime: 5 * 60_000,
  });
}
