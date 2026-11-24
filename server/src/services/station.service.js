import { prisma } from "../lib/prisma.js";
import { HttpError } from "../lib/httpError.js";
import { createTtlCache } from "../lib/ttlCache.js";

const stationInclude = {
  network: true,
  fuels: {
    include: {
      fuelType: true,
    },
  },
};

const stationList = createTtlCache(15_000, () => prisma.station.findMany({
  where: { isActive: true },
  include: stationInclude,
  orderBy: { name: "asc" },
}));

export const invalidateStations = stationList.clear;
export const getAllStations = stationList.get;

export async function getStationById(id) {
  const station = await prisma.station.findUnique({
    where: { id, isActive: true },
    include: stationInclude,
  });
  if (!station) {
    throw new HttpError(404, "Заправка не найдена");
  }
  return station;
}
