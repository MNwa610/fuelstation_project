import { HttpError } from "../lib/httpError.js";

export function rateLimit(max, windowMs = 60_000) {
  const clients = new Map();
  let resetAt = 0;
  return (req, res, next) => {
    const now = Date.now();
    if (now >= resetAt) {
      clients.clear();
      resetAt = now + windowMs;
    }
    const count = (clients.get(req.ip) ?? 0) + 1;
    if (count > max) {
      res.set("Retry-After", String(Math.ceil((resetAt - now) / 1000)));
      return next(new HttpError(429, "Слишком много запросов. Повторите позже."));
    }
    clients.set(req.ip, count);
    next();
  };
}
