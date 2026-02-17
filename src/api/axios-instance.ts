import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { v4 as uuidv4 } from "uuid";
import Cookies from "js-cookie";

// ─── Constants ────────────────────────────────────────────────────────
const AUTH_ENDPOINTS = ["/api/auth/login", "/api/auth/refresh"];
const TOKEN_COOKIE_OPTIONS = {
  expires: 7,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
};

// ─── Header Injection Interceptor ─────────────────────────────────────
// Inject x-company-id from cookie if present
axios.interceptors.request.use((config) => {
  const companyId = Cookies.get("companyId");
  if (companyId) {
    config.headers.set("x-company-id", companyId);
  }
  return config;
});

// ─── Axios Instance ───────────────────────────────────────────────────
export const AXIOS_INSTANCE = axios.create({
  baseURL: "http://localhost:3000",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// ─── Refresh Token Queue (Concurrent 401 Protection) ─────────────────
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (token) {
      resolve(token);
    } else {
      reject(error);
    }
  });
  failedQueue = [];
};

// ─── Helper: Clear auth cookies & redirect to login ──────────────────
const forceLogout = () => {
  Cookies.remove("accessToken");
  Cookies.remove("refreshToken");
  if (typeof window !== "undefined") {
    window.location.href = "/login";
  }
};

// ─── Request Interceptor ─────────────────────────────────────────────
AXIOS_INSTANCE.interceptors.request.use((config) => {
  if (config.headers) {
    // Correlation ID for backend log tracing
    config.headers["x-correlation-id"] = uuidv4();

    // Inject JWT from cookie
    if (typeof window !== "undefined") {
      const token = Cookies.get("accessToken");
      if (token) {
        config.headers["Authorization"] = `Bearer ${token}`;
      }
    }
  }
  return config;
});

// ─── Response Interceptor (Refresh Token Retry) ──────────────────────
AXIOS_INSTANCE.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // Skip refresh logic for auth endpoints (prevent infinite loop)
    const isAuthEndpoint = AUTH_ENDPOINTS.some((ep) =>
      originalRequest?.url?.includes(ep),
    );

    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      isAuthEndpoint
    ) {
      return Promise.reject(error);
    }

    // ── Attempt token refresh ────────────────────────────────────────
    const refreshToken = Cookies.get("refreshToken");

    // No refresh token available → force logout
    if (!refreshToken) {
      forceLogout();
      return Promise.reject(error);
    }

    // If another refresh is already in progress, queue this request
    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((newToken) => {
          originalRequest.headers["Authorization"] = `Bearer ${newToken}`;
          originalRequest._retry = true;
          return AXIOS_INSTANCE(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    // ── Start refresh process ────────────────────────────────────────
    isRefreshing = true;
    originalRequest._retry = true;

    try {
      const { data: responseBody } = await axios.post(
        "http://localhost:3000/api/auth/refresh",
        { refreshToken },
        {
          headers: {
            "Content-Type": "application/json",
            "x-correlation-id": uuidv4(),
          },
        },
      );

      // Backend wraps response in { success, data: { accessToken, refreshToken }, timestamp }
      const tokenData = responseBody.data ?? responseBody;
      const newAccessToken: string = tokenData.accessToken;
      const newRefreshToken: string = tokenData.refreshToken;

      // Save new tokens
      Cookies.set("accessToken", newAccessToken, TOKEN_COOKIE_OPTIONS);
      Cookies.set("refreshToken", newRefreshToken, TOKEN_COOKIE_OPTIONS);

      // Retry all queued requests with new token
      processQueue(null, newAccessToken);

      // Retry the original request
      originalRequest.headers["Authorization"] = `Bearer ${newAccessToken}`;
      return AXIOS_INSTANCE(originalRequest);
    } catch (refreshError) {
      // Refresh failed → reject all queued requests & force logout
      processQueue(refreshError, null);
      forceLogout();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

// ─── Custom Mutator Function for Orval ──────────────────────────────
export const customInstance = <T>(
  url: string,
  options?: RequestInit,
): Promise<T> => {
  const { body, headers, method, signal, ...rest } = options || {};

  const promise = AXIOS_INSTANCE({
    url,
    method: method as
      | "get"
      | "GET"
      | "delete"
      | "DELETE"
      | "head"
      | "HEAD"
      | "options"
      | "OPTIONS"
      | "post"
      | "POST"
      | "put"
      | "PUT"
      | "patch"
      | "PATCH"
      | "purge"
      | "PURGE"
      | "link"
      | "LINK"
      | "unlink"
      | "UNLINK",
    data: body,
    headers: headers as Record<string, string>,
    signal: signal ? (signal as AbortSignal) : undefined,
    ...rest,
  }).then(({ data }) => data);

  return promise;
};
