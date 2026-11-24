import { authHeaders } from "./config.js";
import { jsonBody, request } from "./request.js";

export function updateStationFuel(id, payload) {
  const body = jsonBody(payload);
  return request(`/station-fuels/${encodeURIComponent(id)}`, {
    ...body, method: "PATCH", headers: { ...body.headers, ...authHeaders() },
  });
}

export function fetchFuelEvents(id) {
  return request(`/station-fuels/${encodeURIComponent(id)}/events`);
}
