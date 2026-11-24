import { calcFuelStatus } from "../lib/fuelStatus.js";
import { changeFuel } from "../lib/fuelTransaction.js";
import { invalidateStations } from "./station.service.js";

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export async function runSimulation() {
  const result = await changeFuel(async (tx) => {
    const fuels = await tx.stationFuel.findMany({
      select: { id: true, currentLiters: true, capacityLiters: true },
      orderBy: { id: "asc" },
    });
    for (const fuel of fuels) {
      const cars = randomInt(0, 30);
      const litersPerCar = cars === 0 ? 0 : randomInt(5, 40);
      const newLiters = Math.max(0, fuel.currentLiters - cars * litersPerCar);
      await tx.stationFuel.update({
        where: { id: fuel.id },
        data: {
          currentLiters: newLiters,
          status: calcFuelStatus(newLiters, fuel.capacityLiters),
          events: {
            create: {
              eventType: "SIMULATION", oldLiters: fuel.currentLiters, newLiters,
              comment: `машин: ${cars}, литров на машину: ${litersPerCar}`,
            },
          },
        },
      });
    }
    return { updated: fuels.length };
  });
  invalidateStations();
  return result;
}
