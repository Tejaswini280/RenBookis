#!/usr/bin/env bash
set -e

# Regenerate Prisma client with correct environment variables
echo "Regenerating Prisma client..."
npx prisma generate

# Run database migrations only if DATABASE_URL is set and DB is reachable in VPC
if [[ -n "$DATABASE_URL" && "$DATABASE_URL" != "postgresql://dummy:dummy@localhost:5432/dummy" ]]; then
    echo "Running database migrations..."
    npx prisma migrate deploy || echo "Warning: Database migrations failed, continuing anyway..."
    npx prisma generate || true
else
    echo "No valid DATABASE_URL provided, skipping database migrations..."
fi

# Start the application
echo "Starting application..."
exec node dist/index.js
