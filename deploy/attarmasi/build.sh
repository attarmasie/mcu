#!/usr/bin/env bash
set -euo pipefail
out=$(mktemp -d)
(
  cd backend
  export CGO_ENABLED=0 GOOS=linux GOARCH=amd64
  go build -trimpath -ldflags="-s -w" -o "$out/api" ./cmd
  go build -trimpath -ldflags="-s -w" -o "$out/seed" ./cmd/tools/seed
)
(
  cd frontend
  VITE_BASE_URL=/api VITE_ENVIRONMENT=production VITE_OTEL_ENABLED=false npm run build
  cp -r dist "$out/web"
)
tar -C "$out" -czf "${1:-/tmp/mcu-linux-amd64.tar.gz}" api seed web
