#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
data_dir="$PWD/.routing-data"
image=ghcr.io/project-osrm/osrm-backend:v6.0.0
mkdir -p "$data_dir"

if [ -f "$data_dir/.ready" ]; then
  echo "Дорожный граф Москвы уже подготовлен."
  exit 0
fi

if [ ! -s "$data_dir/moscow.osm.pbf" ]; then
  curl --fail --location --retry 2 \
    https://download.bbbike.org/osm/bbbike/Moscow/Moscow.osm.pbf \
    -o "$data_dir/moscow.osm.pbf.part"
  mv "$data_dir/moscow.osm.pbf.part" "$data_dir/moscow.osm.pbf"
fi

osrm() {
  docker run --rm -v "$data_dir:/data" "$image" "$@"
}

osrm osrm-extract -t 3 -p /opt/car.lua /data/moscow.osm.pbf
osrm osrm-partition -t 3 /data/moscow.osrm
osrm osrm-customize -t 3 /data/moscow.osrm
touch "$data_dir/.ready"
