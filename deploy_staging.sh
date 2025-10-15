#!/usr/bin/env bash
set -euo pipefail
ENV_FILE="${ENV_FILE:-.env.staging}"
COMPOSE_FILE="docker/docker-compose.staging.yml"
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" up -d --build
sleep 2
curl -fsS http://localhost/api/healthz || true
