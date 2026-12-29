import axios from "axios";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8080").replace(/\/+$/g, "");
const API_REQUEST_BASE_URL = API_BASE_URL;

// Everything between the site and the backend goes through "<base>/<prefix>/<resource>".
// Production reaches the backend through a proxy that adds one extra "/api" segment (…/api/api/students).
// Set VITE_API_PREFIX="" to call the controllers directly (…/api/students), e.g. against http://localhost:8080.
const API_PREFIX = (import.meta.env.VITE_API_PREFIX ?? "/api").replace(/\/+$/g, "");

function normalizeToken(rawToken) {
  if (!rawToken) return "";
  const token = String(rawToken).trim();
  return token.replace(/^Bearer\s+/i, "").trim();
}

function getTokenExpiration(token) {
  try {
    const value = normalizeToken(token);
    if (!value) return Number.MAX_SAFE_INTEGER;

    const parts = value.split(".");
    if (parts.length !== 3) return Number.MAX_SAFE_INTEGER;

    const payload = JSON.parse(atob(parts[1]));
    return payload.exp ? payload.exp * 1000 : Number.MAX_SAFE_INTEGER;
  } catch (error) {
    return Number.MAX_SAFE_INTEGER;
  }
}

function isTokenValid(token, expiresAt) {
  return !!token && Date.now() < (expiresAt - 60000);
}

const api = axios.create({
  baseURL: API_REQUEST_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

function getAuthToken() {
  // The student token lives in sessionStorage only. Drop any copy an older version left in localStorage.
  try { localStorage.removeItem("ssp_token"); } catch { /* storage unavailable */ }
  return normalizeToken(sessionStorage.getItem("ssp_token") || "");
}

function isPublicRequest(config) {
  const method = (config.method || "get").toLowerCase();
  const url = config.url || "";

  if (method === "post" && url.includes("/auth/") && url.includes("/login")) {
    return true;
  }

  return false;
}

api.interceptors.request.use((config) => {
  if (typeof config.url === "string") {
    const api2Path = config.url.match(/^\/(?:api\/)*api2(?=\/|$)/i);
    const apiPath = config.url.match(/^\/(?:api\/)+(?<resource>.+)$/i);

    if (api2Path) {
      const resource = config.url.slice(api2Path[0].length).replace(/^\/+/, "");
      config.url = `${API_PREFIX}/api2${resource ? `/${resource}` : ""}`;
    } else if (apiPath?.groups?.resource) {
      config.url = `${API_PREFIX}/api/${apiPath.groups.resource}`;
    }
  }

  const token = getAuthToken();

  try {
    if (isPublicRequest(config)) {
      delete config.headers?.Authorization;
    } else if (token && isTokenValid(token, getTokenExpiration(token))) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (error) {
    console.error("Failed to attach auth header");
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API error", error?.response?.status, error?.config?.method, error?.config?.url);
    return Promise.reject(error);
  }
);

export function setAuthToken(token) {
  const normalized = normalizeToken(token);

  if (normalized) {
    sessionStorage.setItem("ssp_token", normalized);
    localStorage.removeItem("ssp_token");
    return;
  }

  sessionStorage.removeItem("ssp_token");
  localStorage.removeItem("ssp_token");
}

export function hasActiveSession() {
  const token = getAuthToken();
  return isTokenValid(token, getTokenExpiration(token));
}

export { API_BASE_URL };
export default api;
