#!/bin/sh
set -eu
umask 077
backup_dir=${BACKUP_DIR:-./backups}
mkdir -p "$backup_dir"
file="$backup_dir/fuelstation-$(date -u +%Y%m%dT%H%M%SZ).dump"
if docker compose -p "${COMPOSE_PROJECT_NAME:-fuelstation}" exec -T db pg_dump -U postgres -Fc fuelstation > "$file.partial"; then
  mv "$file.partial" "$file"
  printf '%s\n' "$file"
else
  rm -f "$file.partial"
  exit 1
fi
