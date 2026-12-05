#!/usr/bin/env bash
# Runs the end-to-end tests in WebKit (the "iphone" and "safari" projects) inside Playwright's own
# Docker image, against the app served from this machine. For Macs where Playwright's WebKit won't
# launch (it crashes on macOS 14.2). Needs Docker (or OrbStack) and is free. Extra arguments go to
# Playwright, for example: npm run test:e2e:webkit -- tests/e2e/backup.spec.ts
set -euo pipefail
cd "$(dirname "$0")/.."

version=$(node -p "require('@playwright/test/package.json').version")
image="mcr.microsoft.com/playwright:v${version}-noble"

npm run build >/dev/null
npx vite preview --port 4173 --strictPort >/dev/null 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for _ in $(seq 1 60); do
  curl -sf http://localhost:4173/ >/dev/null && break
  sleep 0.5
done

# Host networking lets the container reach the preview server as localhost (Vite's host check
# rejects other names).
docker run --rm --ipc=host --network host -v "$PWD":/work -w /work \
  -e PW_BASE_URL=http://localhost:4173 "$image" \
  npx playwright test --project=iphone --project=safari "$@"
