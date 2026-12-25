#!/usr/bin/env bash
set -euo pipefail
umask 077

directory=${MCU_BACKUP_DIR:-"$HOME/mcu-backups"}
mkdir -p -- "$directory"
tmp=$(mktemp "$directory/mcu-$(date -u +%Y%m%dT%H%M%SZ)-XXXXXXXX")
trap 'rm -f -- "$tmp"' EXIT

# Use the running Compose database. Never create a replacement volume here.
docker compose exec -T postgres sh -ec '
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --lock-wait-timeout=10s
' > "$tmp"
# Read the complete archive, including table data, without applying it.
docker compose exec -T postgres pg_restore --file=/dev/null < "$tmp"
mv -- "$tmp" "$tmp.dump"
printf 'Backup siap: %s.dump\n' "$tmp"
