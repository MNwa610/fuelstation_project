const base = process.env.PROMETHEUS_URL ?? "http://127.0.0.1:9090";
const url = new URL("/api/v1/query", base);
url.searchParams.set("query", 'up{job="fuelstation"}');

async function canScrape() {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
    if (!response.ok) return false;
    const { data } = await response.json();
    return data?.result?.some((target) => target.value[1] === "1");
  } catch {
    return false;
  }
}

for (let attempt = 0; attempt < 20; attempt++) {
  if (await canScrape()) {
    console.log("Monitoring OK. Prometheus receives API metrics.");
    process.exit(0);
  }
  await new Promise((resolve) => setTimeout(resolve, 2000));
}
console.error("Prometheus did not receive API metrics after deploy.");
process.exitCode = 1;
