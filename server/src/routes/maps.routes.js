import { Router } from "express";
import { z } from "zod";
import { HttpError } from "../lib/httpError.js";
import { rateLimit } from "../middleware/rateLimit.js";
import * as maps from "../services/maps.service.js";
import { route } from "../services/routing.service.js";

const router = Router();
const address = z.string().trim().min(3).max(250);
const coords = z.tuple([z.number().min(-90).max(90), z.number().min(-180).max(180)]);

function endpoint(schema, handler, read = (req) => req.query) {
  return async (req, res, next) => {
    try {
      const input = schema.safeParse(read(req));
      if (!input.success) throw new HttpError(400, "Некорректные параметры карты");
      res.set("Cache-Control", "no-store").json(await handler(input.data));
    } catch (error) {
      next(error);
    }
  };
}

router.use(rateLimit(120));
router.get("/suggest", endpoint(z.object({ text: address }), ({ text }) => maps.suggest(text)));
router.get("/geocode", endpoint(z.object({ text: address }), ({ text }) => maps.geocode(text)));
router.post("/reverse", endpoint(z.object({ coords }), ({ coords: [lat, lng] }) =>
  maps.geocode(`${lng},${lat}`, true), (req) => req.body));
router.post("/route", endpoint(z.object({ from: coords, to: coords }), ({ from, to }) =>
  route(from, to), (req) => req.body));

export default router;
