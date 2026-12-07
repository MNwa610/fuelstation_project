import { describe, it, expect, beforeAll, afterAll } from "@jest/globals";
import request from "supertest";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma.js";
import app from "../src/app.js";

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = "test-secret-for-jest";
}

afterAll(() => prisma.$disconnect());

async function ensureFixture() {
  const database = new URL(process.env.DATABASE_URL);
  if (!database.pathname.endsWith("_test")) {
    throw new Error("Интеграционные тесты требуют отдельную БД с именем *_test");
  }
  const passwordHash = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { email: "admin@gazprom.ru" },
    update: { passwordHash, role: "ADMIN" },
    create: {
      email: "admin@gazprom.ru",
      passwordHash,
      fullName: "Администратор",
      role: "ADMIN",
    },
  });

  let fuel = await prisma.stationFuel.findFirst();
  if (fuel) {
    return fuel;
  }

  const network = await prisma.network.create({
    data: { name: "Тест сеть" },
  });
  const fuelType = await prisma.fuelType.create({
    data: { code: "TEST92", name: "Тест АИ-92" },
  });
  const station = await prisma.station.create({
    data: {
      networkId: network.id,
      name: "Тестовая АЗС",
      address: "Тестовая улица, 1",
      lat: 55.75,
      lng: 37.62,
    },
  });
  fuel = await prisma.stationFuel.create({
    data: {
      stationId: station.id,
      fuelTypeId: fuelType.id,
      status: "AVAILABLE",
      price: 55,
      capacityLiters: 10000,
      currentLiters: 8000,
    },
  });
  return fuel;
}

describe("auth and station fuel", () => {
  let fuelId;

  beforeAll(async () => {
    const fuel = await ensureFixture();
    fuelId = fuel.id;
  });

  it("регистрирует нового пользователя", async () => {
    const email = `user${Date.now()}@test.ru`;
    const res = await request(app).post("/api/v1/auth/register").send({
      email,
      password: "123456",
      fullName: "Тест",
    });

    expect(res.status).toBe(201);
    expect(res.body.email).toBe(email);
    expect(res.body.role).toBe("USER");
    expect(res.body.passwordHash).toBeUndefined();
  });

  it("логинит администратора и выдаёт JWT", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({
      email: "admin@gazprom.ru",
      password: "admin123",
    });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe("string");
    expect(res.body.token.split(".").length).toBe(3);
    expect(res.body.user.role).toBe("ADMIN");
  });

  it("PATCH без токена возвращает 401", async () => {
    const res = await request(app)
      .patch(`/api/v1/station-fuels/${fuelId}`)
      .send({ currentLiters: 1000 });

    expect(res.status).toBe(401);
  });

  it("PATCH с токеном USER возвращает 403", async () => {
    const email = `plain${Date.now()}@test.ru`;
    await request(app).post("/api/v1/auth/register").send({
      email,
      password: "123456",
      fullName: "Пользователь",
    });
    const login = await request(app).post("/api/v1/auth/login").send({
      email,
      password: "123456",
    });

    const res = await request(app)
      .patch(`/api/v1/station-fuels/${fuelId}`)
      .set("Authorization", `Bearer ${login.body.token}`)
      .send({ currentLiters: 1000 });

    expect(res.status).toBe(403);
  });

  it("PATCH с токеном ADMIN возвращает 200 и создаёт FuelEvent", async () => {
    const login = await request(app).post("/api/v1/auth/login").send({
      email: "admin@gazprom.ru",
      password: "admin123",
    });

    const res = await request(app)
      .patch(`/api/v1/station-fuels/${fuelId}`)
      .set("Authorization", `Bearer ${login.body.token}`)
      .send({ currentLiters: 500 });

    expect(res.status).toBe(200);
    expect(res.body.currentLiters).toBe(500);
    expect(res.body.status).toBe("LOW");

    const events = await prisma.fuelEvent.findMany({
      where: { stationFuelId: fuelId, eventType: "MANUAL" },
      orderBy: { createdAt: "desc" },
    });
    expect(events.length).toBeGreaterThan(0);
    expect(events[0].newLiters).toBe(500);
  });
  it("отклоняет переполнение и не записывает событие", async () => {
    const login = await request(app).post("/api/v1/auth/login").send({
      email: "ADMIN@GAZPROM.RU", password: "admin123",
    });
    const before = await prisma.fuelEvent.count({ where: { stationFuelId: fuelId } });
    const fuel = await prisma.stationFuel.findUnique({ where: { id: fuelId } });
    const res = await request(app).patch(`/api/v1/station-fuels/${fuelId}`)
      .set("Authorization", `Bearer ${login.body.token}`)
      .send({ currentLiters: fuel.capacityLiters + 1 });
    expect(res.status).toBe(400);
    expect(await prisma.fuelEvent.count({ where: { stationFuelId: fuelId } })).toBe(before);
  });

  it("инвалидирует список после обновления и скрывает служебный комментарий", async () => {
    const login = await request(app).post("/api/v1/auth/login").send({
      email: "admin@gazprom.ru", password: "admin123",
    });
    const list = await request(app).get("/api/v1/stations");
    expect(list.headers.etag).toBeDefined();
    const cached = await request(app).get("/api/v1/stations").set("If-None-Match", list.headers.etag);
    expect(cached.status).toBe(304);
    const updated = await request(app).patch(`/api/v1/station-fuels/${fuelId}`)
      .set("Authorization", `Bearer ${login.body.token}`).send({ currentLiters: 234 });
    expect(updated.status).toBe(200);
    const fresh = await request(app).get("/api/v1/stations").set("If-None-Match", list.headers.etag);
    expect(fresh.status).toBe(200);
    expect(fresh.body.flatMap((station) => station.fuels).find((fuel) => fuel.id === fuelId).currentLiters).toBe(234);
    const events = await request(app).get(`/api/v1/station-fuels/${fuelId}/events`);
    expect(events.body[0].comment).toBeUndefined();
  });

  it("отклоняет недопустимые координаты до обращения к OSRM", async () => {
    const res = await request(app).post("/api/v1/maps/route").send({ from: [91, 37], to: [55, 37] });
    expect(res.status).toBe(400);
  });

  it("принимает отзыв и показывает его только администратору", async () => {
    const message = `Проверка формы ${randomUUID()}`;
    const created = await request(app).post("/api/v1/feedback")
      .send({ category: "routing", rating: 4, message });
    expect(created.status).toBe(201);
    expect((await request(app).get("/api/v1/insights")).status).toBe(401);

    const email = `reader${randomUUID()}@test.ru`;
    await request(app).post("/api/v1/auth/register")
      .send({ email, password: "123456", fullName: "Пользователь" });
    const reader = await request(app).post("/api/v1/auth/login").send({ email, password: "123456" });
    expect((await request(app).get("/api/v1/insights")
      .set("Authorization", `Bearer ${reader.body.token}`)).status).toBe(403);

    const login = await request(app).post("/api/v1/auth/login")
      .send({ email: "admin@gazprom.ru", password: "admin123" });
    const summary = await request(app).get("/api/v1/insights")
      .set("Authorization", `Bearer ${login.body.token}`);
    expect(summary.status).toBe(200);
    expect(summary.body.feedback.some((item) => item.message === message)).toBe(true);
  });

  it("отклоняет IP, адрес и лишние поля аналитики", async () => {
    const payload = { session: randomUUID(), event: "view", page: "catalog", device: "desktop" };
    expect((await request(app).post("/api/v1/activity").send({ ...payload, address: "Тест" })).status).toBe(400);
    expect((await request(app).post("/api/v1/activity").send(payload)).status).toBe(201);
  });

  it("проверяет доступ к БД и публикует метрики", async () => {
    expect((await request(app).get("/ready")).status).toBe(200);
    const metrics = await request(app).get("/metrics");
    expect(metrics.text).toContain('fuelstation_database_probe_seconds_count{result="ok"}');
  });

});
