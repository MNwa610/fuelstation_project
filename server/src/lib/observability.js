import { randomUUID } from "node:crypto";
import { collectDefaultMetrics, Histogram, Registry } from "prom-client";

export const registry = new Registry();
collectDefaultMetrics({ register: registry });
export const dbCheck = new Histogram({
  name: "fuelstation_database_probe_seconds",
  help: "Duration of the database readiness query",
  labelNames: ["result"],
  registers: [registry],
});
const latency = new Histogram({
  name: "fuelstation_http_seconds",
  help: "Duration of completed API HTTP requests",
  labelNames: ["method", "endpoint", "status"],
  buckets: [0.005, 0.015, 0.05, 0.15, 0.5, 1, 3, 10],
  registers: [registry],
});
const endpoints = /^\/api\/v1\/(stations|station-fuels|auth|simulation|maps|feedback|activity|insights)(?:\/|$)/;
const methods = ["GET", "POST", "PATCH", "OPTIONS"];

export function log(level, event, details = {}) {
  const write = level === "error" ? console.error : console.log;
  write(JSON.stringify({ app: "fuelstation", time: new Date().toISOString(), level, event, ...details }));
}

export function observeRequest(req, res, next) {
  const endpoint = endpoints.exec(req.path)?.[1] ?? "other";
  const method = methods.includes(req.method) ? req.method : "other";
  const tracked = req.path.startsWith("/api/");
  const start = tracked && latency.startTimer();
  req.requestId = randomUUID();
  res.set("X-Request-Id", req.requestId);
  if (tracked) res.once("finish", () => {
    const status = res.statusCode;
    const seconds = start({ method, endpoint, status: String(status) });
    log(status >= 500 ? "error" : "info", "http_request",
      { requestId: req.requestId, method, endpoint, status, durationMs: Math.round(seconds * 1000) });
  });
  next();
}
