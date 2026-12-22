#!/bin/sh
set -e

if [ "$TERMINUM_DEPLOYMENT" = "true" ]; then
  : "${DATABASE_URL:?Terminum must attach PostgreSQL}"
  : "${NEXT_PUBLIC_BASE_URL:?Terminum must supply the public origin}"
  : "${SECRET_PASSWORD:?Terminum must supply a durable session secret}"
  : "${TERMINUM_OWNER_PASSWORD:?Terminum must supply a generated owner password}"
  DATABASE_URL="$(node -e '
    const raw = process.env.DATABASE_URL;
    const url = /^(postgres(?:ql)?:\/\/[^/]+@)(\/.*)$/.exec(raw);
    process.stdout.write(url ? url[1] + "localhost" + url[2] : raw);
  ')"
  export DATABASE_URL
  export SUPPORT_EMAIL="${SUPPORT_EMAIL:-owner@example.invalid}"
  export REGISTRATION_ENABLED=false
  unset API_BASE_URL
fi

# Needed by next-auth to verify the origin of the request
export AUTH_URL=$NEXT_PUBLIC_BASE_URL

if [ "$MAINTENANCE_MODE" = "true" ]; then
  # The database may be unreachable during maintenance
  echo "MAINTENANCE_MODE is enabled - skipping database migration"
else
  ./node_modules/.bin/prisma migrate deploy --config=./prisma.config.ts
fi
node apps/web/server.js
