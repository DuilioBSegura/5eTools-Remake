#!/usr/bin/env bash
set -euo pipefail

echo "[backend] Verificando migrações Alembic..."
alembic upgrade head

echo "[backend] Iniciando Uvicorn..."
exec uvicorn app.main:app \
  --host 0.0.0.0 \
  --port 8000 \
  --proxy-headers \
  --forwarded-allow-ips="*" \
  --limit-concurrency 200
