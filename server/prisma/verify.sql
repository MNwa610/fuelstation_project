\set ON_ERROR_STOP on

-- Run against a migrated local development database.
-- All sample data is rolled back.
BEGIN;
INSERT INTO "Network" (id, name) VALUES ('pr17-net', 'Учебная сеть');
INSERT INTO "Station" (id, "networkId", name, address, lat, lng)
VALUES ('pr17-station', 'pr17-net', 'Проверочная АЗС', 'Тверская 1', 55.75, 37.62);
INSERT INTO "FuelType" (id, code, name) VALUES ('pr17-type', 'PR17', 'Учебное топливо');
INSERT INTO "StationFuel" (id, "stationId", "fuelTypeId", price, "capacityLiters", "currentLiters")
VALUES ('pr17-fuel', 'pr17-station', 'pr17-type', 55, 1000, 800);

UPDATE "StationFuel" SET "currentLiters" = 100, status = 'LOW' WHERE id = 'pr17-fuel';
INSERT INTO "FuelEvent" (id, "stationFuelId", "eventType", "oldLiters", "newLiters")
VALUES ('pr17-event', 'pr17-fuel', 'MANUAL', 800, 100);

DO $$
BEGIN
  BEGIN
    UPDATE "StationFuel" SET "currentLiters" = 1001 WHERE id = 'pr17-fuel';
    RAISE EXCEPTION 'Expected capacity CHECK';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE "StationFuel" SET "stationId" = 'pr17-missing' WHERE id = 'pr17-fuel';
    RAISE EXCEPTION 'Expected foreign key violation';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO "StationFuel" (id, "stationId", "fuelTypeId", price, "capacityLiters", "currentLiters")
    VALUES ('pr17-duplicate', 'pr17-station', 'pr17-type', 55, 1000, 800);
    RAISE EXCEPTION 'Expected compound uniqueness violation';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
END $$;

SELECT s.name, f.status, f."currentLiters"
FROM "Station" s JOIN "StationFuel" f ON f."stationId" = s.id WHERE s.id = 'pr17-station';

EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM "FuelEvent" WHERE "stationFuelId" = 'pr17-fuel'
ORDER BY "createdAt" DESC, id DESC;

DELETE FROM "FuelEvent" WHERE id = 'pr17-event';
DELETE FROM "StationFuel" WHERE id = 'pr17-fuel';
ROLLBACK;
