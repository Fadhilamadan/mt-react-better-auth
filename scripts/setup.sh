#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

if ! command -v pnpm >/dev/null 2>&1; then
  echo "pnpm is required. Install it first: corepack enable"
  exit 1
fi

echo "==> Installing API and web dependencies"
pnpm install

if [ ! -f .env ]; then
  secret="$(node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))")"
  awk -v secret="$secret" \
    '{ sub(/^BETTER_AUTH_SECRET=.*/, "BETTER_AUTH_SECRET=" secret) }1' \
    .env.example > .env
  echo "==> Created .env with a random BETTER_AUTH_SECRET"
  echo "    Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET before signing in."
else
  echo "==> .env already exists; leaving it untouched"
fi

echo "==> Applying the Better Auth database schema"
pnpm db:migrate

echo
echo "Ready. Start both apps with: pnpm dev"
echo "Open http://localhost:5173"
