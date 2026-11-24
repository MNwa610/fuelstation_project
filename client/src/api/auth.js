import { authHeaders } from "./config.js";
import { jsonBody, request } from "./request.js";

export function register(payload) {
  return request("/auth/register", { method: "POST", ...jsonBody(payload) });
}

export function login(payload) {
  return request("/auth/login", { method: "POST", ...jsonBody(payload) });
}

export function fetchMe(signal) {
  return request("/auth/me", { headers: authHeaders(), signal });
}
