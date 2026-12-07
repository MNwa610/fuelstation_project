import cron from "node-cron";
import app from "./app.js";
import { runSimulation } from "./services/simulation.service.js";

import { pruneInsights } from "./services/insights.service.js";
import { log } from "./lib/observability.js";

const PORT = process.env.PORT || 3000;

cron.schedule("0 0 * * *", () => {
  runSimulation().catch((err) => {
    log("error", "simulation_failed", { errorType: err.name });
  });
});

cron.schedule("15 2 * * *", () => {
  pruneInsights().catch((err) => log("error", "retention_failed", { errorType: err.name }));
});

app.listen(PORT, () => {
  log("info", "server_started", { port: Number(PORT) });
});
