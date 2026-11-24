-- Correct legacy overfills before enforcing the capacity limit.
UPDATE "StationFuel"
SET "currentLiters" = "capacityLiters", "status" = 'AVAILABLE'
WHERE "currentLiters" > "capacityLiters" AND "capacityLiters" > 0;

ALTER TABLE "StationFuel"
  ADD CONSTRAINT "StationFuel_valid_amounts"
  CHECK ("capacityLiters" > 0 AND "currentLiters" >= 0
    AND "currentLiters" <= "capacityLiters" AND "price" > 0
    AND "capacityLiters" < 'Infinity'::float8 AND "price" < 'Infinity'::float8);

CREATE INDEX "Station_isActive_name_idx" ON "Station"("isActive", "name");
CREATE INDEX "FuelEvent_stationFuelId_createdAt_id_idx"
  ON "FuelEvent"("stationFuelId", "createdAt" DESC, "id" DESC);
