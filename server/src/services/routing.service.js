import { HttpError } from "../lib/httpError.js";

export async function route(from, to) {
  const base = process.env.OSRM_URL || "http://127.0.0.1:5000";
  const locations = [from, to].map(([lat, lng]) => `${lng},${lat}`).join(";");
  const url = new URL(`/route/v1/driving/${locations}`, base);
  url.search = new URLSearchParams({
    overview: "full", geometries: "geojson", steps: "false", radiuses: "1500;1500",
  });

  let data;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    data = await response.json();
  } catch {
    throw new HttpError(502, "Сервис маршрутов временно недоступен.");
  }

  if (data.code === "NoSegment") {
    throw new HttpError(422, "Один из адресов вне зоны маршрутизации. Укажите адрес в Москве или ближайшем Подмосковье.");
  }
  if (data.code === "NoRoute") {
    throw new HttpError(422, "Между этими адресами нет автомобильного маршрута.");
  }

  const result = data.routes?.[0];
  if (data.code !== "Ok" || !result?.geometry?.coordinates?.length) {
    throw new HttpError(502, "Сервис маршрутов временно недоступен.");
  }

  return {
    points: result.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
    meters: result.distance,
    seconds: result.duration,
  };
}
