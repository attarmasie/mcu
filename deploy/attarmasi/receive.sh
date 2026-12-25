#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$HOME/mcu"
[[ ${SSH_ORIGINAL_COMMAND:-} =~ ^deploy\ ([a-f0-9]{40})\ ([a-f0-9]{64})$ ]] || exit 64
commit=${BASH_REMATCH[1]}
digest=${BASH_REMATCH[2]}
exec 9>deploy.lock
flock -n 9 || exit 75
mkdir -p releases
release="$commit-${digest:0:12}"
export RELEASE="$release"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
head -c 67108865 > "$tmp/archive"
test "$(stat -c %s "$tmp/archive")" -le 67108864
echo "$digest  $tmp/archive" | sha256sum --check -
if [[ ! -d releases/$release ]]; then
  python3 - "$tmp" <<'PY'
import sys, tarfile, pathlib, shutil
base = pathlib.Path(sys.argv[1])
out = base / 'dist'
total = 0
with tarfile.open(base / 'archive', 'r:gz') as archive:
    for entry in archive:
        name = pathlib.PurePosixPath(entry.name)
        if not name.parts or name.is_absolute() or '..' in name.parts or name.parts[0] not in ('api','seed','web'):
            raise ValueError('invalid path')
        if entry.isdir():
            continue
        total += entry.size
        if not entry.isfile() or total > 256 * 1024**2:
            raise ValueError('invalid archive')
        dest = out / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        with archive.extractfile(entry) as src, dest.open('xb') as dst:
            shutil.copyfileobj(src, dst)
for required in ['api','seed','web/index.html']:
    assert (out / required).is_file()
PY
  chmod -R u=rwX,go=rX "$tmp/dist"
  chmod 755 "$tmp/dist/api" "$tmp/dist/seed"
  mv "$tmp/dist" "releases/$release"
fi
previous=$(cat current 2>/dev/null || true)
if [[ -n "$previous" ]]; then
  bash backup-db.sh
else
  docker compose up -d --wait postgres
  bash backup-db.sh
fi
activate() {
  docker compose up -d --no-deps --force-recreate backend frontend || return 1
  for i in {1..30}; do
    if curl --max-time 3 -fs http://127.0.0.1:3080/health | grep -q '"status":"ok"' &&
       curl --max-time 3 -fs http://127.0.0.1:3080/ >/dev/null &&
       [[ $(curl -s --max-time 3 -o /dev/null -w '%{http_code}' http://127.0.0.1:3080/api/v1/patients) == 401 ]]; then
      return 0
    fi
    sleep 2
  done
  return 1
}
if ! activate; then
  echo 'Deployment health check failed' >&2
  if [[ -n "$previous" ]]; then
    export RELEASE="$previous"
    activate || echo 'Previous version also unhealthy' >&2
  fi
  exit 1
fi
if [[ -f bootstrap-password ]]; then
  export MCU_ADMIN_PASSWORD=$(cat bootstrap-password)
  docker compose run --rm -T --no-deps -e MCU_ADMIN_PASSWORD backend /app/seed >/dev/null
  unset MCU_ADMIN_PASSWORD
  mv bootstrap-password admin-password
fi
printf '%s\n' "$release" > "$tmp/current"
mv "$tmp/current" current
echo "MCU ready $commit"
