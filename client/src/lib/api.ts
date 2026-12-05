import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

type RetryableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api/v1",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

const AUTH_PATHS = [
  "/user/login",
  "/user/register",
  "/user/verify-email",
  "/user/resend-code",
  "/user/forgot-password",
  "/user/reset-password",
  "/user/refresh",
];

const isAuthPath = (url = "") => AUTH_PATHS.some(path => url.includes(path));

let refreshPromise: Promise<void> | null = null;

const refreshSession = (): Promise<void> => {
  refreshPromise ??= api
    .post("/user/refresh")
    .then(() => undefined)
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
};

api.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    const original = error.config as RetryableConfig | undefined;
    const status = error.response?.status;

    if (
      status === 401
      && original
      && !original._retry
      && !isAuthPath(original.url)
    ) {
      original._retry = true;

      try {
        await refreshSession();
        return api(original);
      } catch {
        // Refresh failed: fall through to the normal error below.
      }
    }

    const message
      = (error.response?.data as { message?: string } | undefined)?.message
        ?? "Something went wrong";
    return Promise.reject(new Error(message));
  },
);
