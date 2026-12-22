#!/bin/sh
set -e

if [ "$TERMINUM_DEPLOYMENT" = "true" ]; then
  : "${DATABASE_URL:?Terminum must attach PostgreSQL}"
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

if [ "$MAINTENANCE_MODE" = "true" ]; then
  # The database may be unreachable during maintenance
  echo "MAINTENANCE_MODE is enabled - skipping database migration"
else
  ./node_modules/.bin/prisma migrate deploy --config=./prisma.config.ts
fi
exec node start-server.cjs
