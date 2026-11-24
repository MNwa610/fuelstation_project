import { request } from "./request.js";

export function fetchStations(signal) {
  return request("/stations", { signal, cache: "no-cache" });
}

export function fetchStation(id, signal) {
  return request(`/stations/${encodeURIComponent(id)}`, { signal });
}
