import { API_URL } from "./config.js";

export async function request(path, options = {}) {
  const response = await fetch(`${API_URL}/api/v1${path}`, options);
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const error = new Error(data?.error || `Ошибка запроса (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

export function jsonBody(data) {
  return { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) };
}
