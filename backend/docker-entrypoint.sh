#!/bin/sh
set -eu

echo "[BloodLink Backend] Waiting for SQL Server and syncing Prisma schema..."
MAX_RETRIES=15
RETRY_COUNT=0

until npx prisma db push --skip-generate; do
  RETRY_COUNT=$((RETRY_COUNT + 1))
  if [ "$RETRY_COUNT" -ge "$MAX_RETRIES" ]; then
    echo "[BloodLink Backend] Failed to push Prisma schema after $MAX_RETRIES attempts."
    exit 1
  fi
  echo "[BloodLink Backend] Database not ready yet ($RETRY_COUNT/$MAX_RETRIES). Retrying in 3s..."
  sleep 3
done

if [ "${AUTO_SEED:-true}" = "true" ]; then
  USER_COUNT=$(node -e "
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    prisma.users.count()
      .then((count) => { console.log(count); return prisma.\$disconnect(); })
      .catch((err) => { console.error(err); process.exit(1); });
  ")

  if [ "$USER_COUNT" = "0" ]; then
    echo "[BloodLink Backend] Empty database detected -> running initial seed (dist/prisma/seed.js)..."
    node dist/prisma/seed.js
  else
    echo "[BloodLink Backend] Database already has $USER_COUNT users -> skipping auto-seed."
  fi
fi

echo "[BloodLink Backend] Starting NestJS API server on port ${PORT:-3000}..."
exec node dist/main
