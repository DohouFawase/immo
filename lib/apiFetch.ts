import { ensureCsrfCookie } from "@/lib/axios";

export function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  const method = (init.method || "GET").toUpperCase();
  const sendRequest = () => fetch(input, { ...init, headers, credentials: "include" });

  if (["GET", "HEAD", "OPTIONS"].includes(method)) return sendRequest();

  return ensureCsrfCookie().then(() => {
    if (typeof document !== "undefined") {
      const token = document.cookie.split("; ").find((cookie) => cookie.startsWith("XSRF-TOKEN="))?.slice("XSRF-TOKEN=".length);
      if (token) headers.set("X-XSRF-TOKEN", decodeURIComponent(token));
    }

    return sendRequest();
  });
}
