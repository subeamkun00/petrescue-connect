import axios from "axios";
import { useAuth } from "../store/auth";

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

api.interceptors.request.use((cfg) => {
  const token = useAuth.getState().token;
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// token หมดอายุ: ล้าง state แล้วไปหน้า login
api.interceptors.response.use(
  (r) => r,
  (err: unknown) => {
    if (axios.isAxiosError(err) && err.response?.status === 401 && useAuth.getState().token) {
      useAuth.getState().logout();
      window.location.replace("/login");
    }
    return Promise.reject(err);
  }
);