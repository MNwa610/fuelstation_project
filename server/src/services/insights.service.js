import { prisma } from "../lib/prisma.js";

export function addActivity(data) {
  return prisma.activityEvent.create({ data });
}

export function addFeedback(data) {
  return prisma.feedback.create({ data });
}

export async function getInsights() {
  const since = new Date(Date.now() - 7 * 86400_000);
  const where = { createdAt: { gte: since } };
  const [activity, sessions, categories, ratings, feedback] = await Promise.all([
    prisma.activityEvent.groupBy({
      by: ["event", "page", "device"], where, _count: { _all: true }, _sum: { seconds: true },
    }),
    prisma.$queryRaw`SELECT COUNT(DISTINCT "session")::integer AS count FROM "ActivityEvent"
      WHERE "createdAt" >= ${since}`,
    prisma.feedback.groupBy({ by: ["category"], where, _count: { _all: true } }),
    prisma.feedback.aggregate({ where, _avg: { rating: true } }),
    prisma.feedback.findMany({ where, orderBy: { createdAt: "desc" }, take: 30 }),
  ]);
  return { since, activity, sessions: sessions[0].count, categories, averageRating: ratings._avg.rating, feedback };
}

export async function pruneInsights() {
  const date = (days) => new Date(Date.now() - days * 86400_000);
  await prisma.$transaction([
    prisma.activityEvent.deleteMany({ where: { createdAt: { lt: date(30) } } }),
    prisma.feedback.deleteMany({ where: { createdAt: { lt: date(90) } } }),
  ]);
}
