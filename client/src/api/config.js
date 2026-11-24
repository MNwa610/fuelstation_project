export const API_URL = import.meta.env.VITE_API_URL ?? "";

export function authHeaders() {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}
