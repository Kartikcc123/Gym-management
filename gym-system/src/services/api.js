import axios from "axios";

const rawApiUrl = (
  import.meta.env.VITE_API_URL ||
  "https://gym-management-1-vidi.onrender.com/api/v1"
).replace(/\/+$/, "");

const baseURL = rawApiUrl.endsWith("/api/v1")
  ? rawApiUrl
  : `${rawApiUrl}/api/v1`;

const api = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach Token
api.interceptors.request.use(
  (config) => {
    let token = localStorage.getItem("gym_token");
    if (!token) {
      try {
        const storedUser = JSON.parse(localStorage.getItem("user") || "null");
        token = storedUser?.token || null;
      } catch {
        token = null;
      }
    }
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";
    const isLoginRequest = requestUrl.includes("/auth/login");

    if (status === 401 && !isLoginRequest) {
      localStorage.removeItem("gym_token");
      localStorage.removeItem("gym_user");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }

    return Promise.reject(error);
  }
);

export default api;