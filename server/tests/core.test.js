import { afterEach, expect, it, jest } from "@jest/globals";
import { calcFuelStatus } from "../src/lib/fuelStatus.js";
import { createTtlCache } from "../src/lib/ttlCache.js";

afterEach(() => jest.useRealTimers());

it.each([[0, "OUT"], [149, "LOW"], [150, "AVAILABLE"], [1000, "AVAILABLE"]])
  ("классифицирует остаток %s л при ёмкости 1000 л", (liters, status) => {
    expect(calcFuelStatus(liters, 1000)).toBe(status);
  });

it("объединяет параллельные загрузки и перечитывает данные по TTL", async () => {
  jest.useFakeTimers();
  const load = jest.fn().mockResolvedValueOnce(["first"]).mockResolvedValueOnce(["fresh"]);
  const cache = createTtlCache(100, load);
  const first = cache.get();
  expect(cache.get()).toBe(first);
  await expect(first).resolves.toEqual(["first"]);
  jest.advanceTimersByTime(100);
  await expect(cache.get()).resolves.toEqual(["fresh"]);
  expect(load).toHaveBeenCalledTimes(2);
});

it("не кэширует сбой и не восстанавливает уже сброшенное значение", async () => {
  const load = jest.fn().mockRejectedValueOnce(new Error("db"))
    .mockResolvedValueOnce("old").mockResolvedValueOnce("fresh");
  const cache = createTtlCache(500, load);
  await expect(cache.get()).rejects.toThrow("db");
  const old = cache.get();
  cache.clear();
  await expect(cache.get()).resolves.toBe("fresh");
  await expect(old).resolves.toBe("old");
  await expect(cache.get()).resolves.toBe("fresh");
});
