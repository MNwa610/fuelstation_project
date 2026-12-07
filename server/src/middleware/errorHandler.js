import { log } from "../lib/observability.js";

export function errorHandler(err, req, res, _next) {
  const status = err.status || 500;
  if (status >= 500) {
    log("error", "request_error", { requestId: req.requestId, status, errorType: err.name });
  }
  res.status(status).json({
    error: status === 500 ? "Внутренняя ошибка сервера" : err.message,
  });
}
