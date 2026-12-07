#!/bin/sh
set -eu

release=$(CDPATH='' cd "$(dirname "$0")/.." && pwd)
config_dir=${FUELSTATION_CONFIG_DIR:-$release}
cd "$release"
compose() {
  docker compose -p "${COMPOSE_PROJECT_NAME:-fuelstation}" --env-file "$config_dir/.env" \
    -f docker-compose.yml -f compose.prod.yml -f compose.ops.yml "$@"
}

if [ "$config_dir" != "$release" ]; then
  mkdir -p "$config_dir/.routing-data"
  if [ ! -e .routing-data ]; then ln -s "$config_dir/.routing-data" .routing-data; fi
fi
sh scripts/prepare-routing.sh
compose config --quiet
compose run --rm --no-deps --entrypoint promtool prometheus check config /etc/prometheus/prometheus.yml
compose up -d --build --wait --wait-timeout 180
SMOKE_URL=${SMOKE_URL:-http://127.0.0.1:5173} SMOKE_ROUTING=1 node scripts/smoke.mjs
node scripts/check-monitoring.mjs
docker compose -p "${COMPOSE_PROJECT_NAME:-fuelstation}" ps
