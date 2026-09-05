#!/usr/bin/env bash
# render-build.sh — Render build hook
# Runs after pip install to apply any DB migrations
set -e

echo "Running Alembic migrations..."
# Only run if DATABASE_URL is set (Render production)
if [ -n "$DATABASE_URL" ]; then
  alembic upgrade head
  echo "Migrations complete."
else
  echo "No DATABASE_URL set, skipping migrations."
fi
