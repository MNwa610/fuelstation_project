import { HttpError } from "../lib/httpError.js";

const providers = {
  geocode: ["https://geocode-maps.yandex.ru/1.x/", "YANDEX_GEOCODER_KEY"],
  suggest: ["https://suggest-maps.yandex.ru/v1/suggest", "YANDEX_SUGGEST_KEY"],
};

async function query(provider, params) {
  const [endpoint, keyName] = providers[provider];
  const apikey = process.env[keyName];
  if (!apikey) throw new HttpError(503, "Сервис карт не настроен");
  const url = new URL(endpoint);
  url.search = new URLSearchParams({ ...params, apikey });
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (response.ok) return await response.json();
  } catch {
    // Не передаём клиенту URL запроса и ключ провайдера.
  }
  throw new HttpError(502, "Сервис карт временно недоступен");
}

export async function geocode(value, reverse) {
  const data = await query("geocode", {
    geocode: value, format: "json", results: "1", lang: "ru_RU",
    ...(reverse ? { kind: "house" } : {}),
  });
  const item = data.response?.GeoObjectCollection?.featureMember?.[0]?.GeoObject;
  if (!item) throw new HttpError(404, "Адрес не найден");
  const [lng, lat] = item.Point.pos.split(" ").map(Number);
  return { coords: [lat, lng], address: item.metaDataProperty.GeocoderMetaData.text };
}

export async function suggest(text) {
  const data = await query("suggest", { text, lang: "ru_RU", results: "5", types: "geo", print_address: "1" });
  return (data.results ?? []).map(({ title, subtitle, address }) =>
    address?.formatted_address ?? [subtitle?.text, title?.text].filter(Boolean).join(", ")
  );
}
