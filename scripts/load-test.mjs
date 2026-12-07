import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";

const base = process.env.LOAD_URL ?? "http://127.0.0.1:5173";
const count = Number(process.env.LOAD_REQUESTS ?? 500);
const concurrency = Number(process.env.LOAD_CONCURRENCY ?? 20);
assert(Number.isInteger(count) && count > 0 && count <= 10000);
assert(Number.isInteger(concurrency) && concurrency > 0 && concurrency <= 200);
const catalog = "/api/v1/stations";
const init = await fetch(new URL(catalog, base), { signal: AbortSignal.timeout(10000) });
assert.equal(init.status, 200);
const stations = await init.json();
assert(stations.length);
const paths = [catalog, catalog, catalog, catalog, catalog, catalog, catalog, "/ready"];
let next = 0;
let failed = 0;
const times = [];
const start = performance.now();

async function worker() {
  while (next < count) {
    const index = next++;
    const path = paths[index % 10] ?? `${catalog}/${stations[index % stations.length].id}`;
    const started = performance.now();
    try {
      const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(5000) });
      await response.arrayBuffer();
      if (!response.ok) failed++;
    } catch {
      failed++;
    } finally {
      times.push(performance.now() - started);
    }
  }
}

await Promise.all(Array.from({ length: concurrency }, worker));
times.sort((a, b) => a - b);
const percentile = (fraction) => Math.round(times[Math.ceil(times.length * fraction) - 1]);
console.log(JSON.stringify({ requests: count, concurrency, failed, rps: Math.round(count * 1000 / (performance.now() - start)),
  p50ms: percentile(0.5), p95ms: percentile(0.95), p99ms: percentile(0.99) }, null, 2));
process.exitCode = Number(failed > 0 || percentile(0.95) > 500);
