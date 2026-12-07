import assert from "node:assert/strict";

const base = process.env.SMOKE_URL ?? "http://127.0.0.1:5173";
async function get(path) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(10000) });
  assert.equal(response.status, 200, path);
  return response;
}
assert.equal((await (await get("/ready")).json()).status, "ready");
const stations = await (await get("/api/v1/stations")).json();
assert(stations.length, "Каталог пуст");
assert.equal((await (await get(`/api/v1/stations/${stations[0].id}`)).json()).id, stations[0].id);
assert.match(await (await get("/feedback")).text(), /id="root"/);
if (process.env.SMOKE_ROUTING === "1") {
  const response = await fetch(new URL("/api/v1/maps/route", base), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ from: [55.7563, 37.6147], to: [55.761, 37.624] }),
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(response.status, 200);
  assert((await response.json()).points.length > 2);
}
console.log("Smoke OK. Readiness, каталог, карточка, SPA", process.env.SMOKE_ROUTING === "1" ? "и OSRM" : "");
