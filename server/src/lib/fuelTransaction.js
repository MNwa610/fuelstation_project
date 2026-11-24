import { prisma } from "./prisma.js";
import { HttpError } from "./httpError.js";

export async function changeFuel(change) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await prisma.$transaction(change, { isolationLevel: "Serializable" });
    } catch (error) {
      if (error.code !== "P2034") throw error;
      if (attempt === 3) throw new HttpError(409, "Остаток изменился. Повторите операцию.");
    }
  }
}
