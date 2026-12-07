import { prisma } from "./lib/prisma.js";
import { dbCheck, observeRequest, registry } from "./lib/observability.js";
import express from "express";
import cors from "cors";
import apiRoutes from "./routes/index.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.disable("x-powered-by");
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
const allowedOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:5173,http://127.0.0.1:5173")
  .split(",").map((origin) => origin.trim()).filter(Boolean);
app.use(observeRequest);
app.use(cors({ origin: allowedOrigins }));
app.use((_req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
app.use(express.json({ limit: "16kb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/ready", async (_req, res) => {
  const stop = dbCheck.startTimer();
  try {
    await prisma.$queryRaw`SELECT 1`;
    stop({ result: "ok" });
    res.json({ status: "ready" });
  } catch {
    stop({ result: "error" });
    res.status(503).json({ status: "unavailable" });
  }
});
app.get("/metrics", async (_req, res, next) => {
  try {
    res.type(registry.contentType).send(await registry.metrics());
  } catch (error) {
    next(error);
  }
});

app.use("/api/v1", apiRoutes);
app.use((_req, res) => res.status(404).json({ error: "Ресурс не найден" }));
app.use(errorHandler);

export default app;
