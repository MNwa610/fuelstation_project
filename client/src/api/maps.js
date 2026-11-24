import { jsonBody, request } from "./request.js";

export function suggestAddresses(text, signal) {
  return request(`/maps/suggest?${new URLSearchParams({ text })}`, { signal });
}

export async function geocode(text, signal) {
  const result = await request(`/maps/geocode?${new URLSearchParams({ text })}`, { signal });
  return result.coords;
}

export function reverseGeocode(coords, signal) {
  return request("/maps/reverse", { method: "POST", ...jsonBody({ coords }), signal });
}

export function fetchRoute(from, to, signal) {
  return request("/maps/route", { method: "POST", ...jsonBody({ from, to }), signal });
}
