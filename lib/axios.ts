import axios from "axios";

const apiBaseUrl = (process.env.NEXT_PUBLIC_LAND_API_URL || "http://localhost:8000/api").replace(/\/$/, "");
const apiOrigin = apiBaseUrl.replace(/\/api$/, "");
let csrfCookieRequest: Promise<void> | null = null;

export function ensureCsrfCookie(): Promise<void> {
  csrfCookieRequest ??= axios.get(`${apiOrigin}/sanctum/csrf-cookie`, { withCredentials: true })
    .then(() => undefined)
    .catch((error: unknown) => {
      csrfCookieRequest = null;
      throw error;
    });

  return csrfCookieRequest;
}

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const method = config.method?.toLowerCase();
  if (method && !["get", "head", "options"].includes(method) && !config.url?.includes("/sanctum/csrf-cookie")) {
    return ensureCsrfCookie().then(() => config);
  }

  return config;
});

export default apiClient;
