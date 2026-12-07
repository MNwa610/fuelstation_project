import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { authMiddleware } from "../middleware/auth.js";
import { requireRole } from "../middleware/requireRole.js";
import * as insights from "../services/insights.service.js";

const router = Router();
const activity = z.object({
  session: z.string().uuid(),
  event: z.enum(["view", "active_time", "route_ready", "route_failed"]),
  page: z.enum(["catalog", "station", "feedback"]),
  device: z.enum(["mobile", "desktop"]),
  seconds: z.number().int().min(0).max(1800).default(0),
}).strict().refine(({ event, seconds }) => event === "active_time" ? seconds > 0 : seconds === 0);
const feedback = z.object({
  category: z.enum(["catalog", "routing", "other"]),
  rating: z.number().int().min(1).max(5),
  message: z.string().trim().min(5).max(1000),
}).strict();

function submit(save) {
  return async (req, res, next) => {
    try {
      await save(req.body);
      res.set("Cache-Control", "no-store").status(201).json({ accepted: true });
    } catch (error) {
      next(error);
    }
  };
}

router.post("/activity", rateLimit(120), validate(activity), submit(insights.addActivity));
router.post("/feedback", rateLimit(5), validate(feedback), submit(insights.addFeedback));
router.get("/insights", authMiddleware, requireRole("ADMIN"), async (_req, res, next) => {
  try {
    res.set("Cache-Control", "no-store").json(await insights.getInsights());
  } catch (error) {
    next(error);
  }
});

export default router;
