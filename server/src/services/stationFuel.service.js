import { prisma } from "../lib/prisma.js";
import { HttpError } from "../lib/httpError.js";
import { calcFuelStatus } from "../lib/fuelStatus.js";
import { changeFuel } from "../lib/fuelTransaction.js";
import { invalidateStations } from "./station.service.js";

export async function updateStationFuel(id, data, userId) {
  const updated = await changeFuel(async (tx) => {
    const current = await tx.stationFuel.findUnique({ where: { id } });
    if (!current) throw new HttpError(404, "Запись топлива не найдена");

    const currentLiters = data.currentLiters ?? current.currentLiters;
    if (currentLiters > current.capacityLiters) {
      throw new HttpError(400, "Остаток топлива превышает ёмкость");
    }
    const status = data.currentLiters === undefined
      ? data.status ?? current.status
      : calcFuelStatus(currentLiters, current.capacityLiters);

    return tx.stationFuel.update({
      where: { id },
      data: {
        status,
        currentLiters,
        price: data.price ?? current.price,
        events: {
          create: { eventType: "MANUAL", oldLiters: current.currentLiters, newLiters: currentLiters, comment: userId },
        },
      },
      include: { fuelType: true, station: true },
    });
  });
  invalidateStations();
  return updated;
}

export async function getEvents(stationFuelId) {
  const exists = await prisma.stationFuel.findUnique({
    where: { id: stationFuelId }, select: { id: true },
  });
  if (!exists) throw new HttpError(404, "Запись топлива не найдена");
  return prisma.fuelEvent.findMany({
    where: { stationFuelId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
}
