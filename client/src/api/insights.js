import { authHeaders } from "./config.js";
import { jsonBody, request } from "./request.js";

export function sendFeedback(data) {
  return request("/feedback", { method: "POST", ...jsonBody(data) });
}

export function fetchInsights(signal) {
  return request("/insights", { headers: authHeaders(), signal });
}

export function track(event, page, seconds = 0) {
  try {
    if (localStorage.getItem("fuelstation-analytics") !== "yes") return;
    let session = sessionStorage.getItem("fuelstation-session");
    if (!session) {
      session = crypto.randomUUID();
      sessionStorage.setItem("fuelstation-session", session);
    }
    const device = window.matchMedia("(max-width: 700px)").matches ? "mobile" : "desktop";
    request("/activity", {
      method: "POST", keepalive: true, ...jsonBody({ session, event, page, device, seconds }),
    }).catch(() => {});
  } catch {
    // Аналитика необязательна, в том числе при недоступном хранилище браузера.
  }
}
