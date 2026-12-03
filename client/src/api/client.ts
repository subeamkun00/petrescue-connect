import axios from "axios";

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });
api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// token หมดอายุ: เคลียร์แล้วเด้งไปหน้า login (ไม่ทำเมื่อ login ผิดเพราะยังไม่มี token)
api.interceptors.response.use((r) => r, (err) => {
  if (err.response?.status === 401 && localStorage.getItem("token")) {
    localStorage.clear();
    window.location.href = "/login";
  }
  return Promise.reject(err);
});