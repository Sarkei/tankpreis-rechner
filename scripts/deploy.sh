#!/usr/bin/env bash
#
# Deploy MitFahr.io: Image aus dem Repo bauen, Compose in der Produktion neu starten, prüfen.
#
# Auf dem NAS ausführen. Das Compose-Verzeichnis mit der echten .env liegt getrennt vom
# Git-Checkout — deshalb zwei Pfade, beide überschreibbar:
#
#   COMPOSE_DIR=/volume1/docker/compose_files/tankpreis_rechner \
#   SOURCE_DIR="/volume1/…/projekte/tankpreis_rechner" ./scripts/deploy.sh
#
# Rollback: das Skript taggt den vorherigen Stand als `rollback-<datum>-<sha>`.
#   docker image tag tankpreis_rechner-mitfahr-io:rollback-… tankpreis_rechner-mitfahr-io:latest
#   docker compose up -d --no-build mitfahr-io
#
# Wichtig: gebaut wird aus SOURCE_DIR, gestartet wird in COMPOSE_DIR. Wer im Compose-Ordner
# baut, baut den alten Code — dort liegt eine eigene Kopie von vor Wochen.

set -euo pipefail

COMPOSE_DIR="${COMPOSE_DIR:-/volume1/docker/compose_files/tankpreis_rechner}"
SOURCE_DIR="${SOURCE_DIR:-/volume1/docker/compose_files/tankpreis_rechner}"

# Im Agent-Container ist /volume1 nicht sichtbar, dort liegt es unter /host.
[ -d "$COMPOSE_DIR" ] || COMPOSE_DIR="/host/compose_files/tankpreis_rechner"
[ -d "$SOURCE_DIR" ] || SOURCE_DIR="$(cd "$(dirname "$0")/.." && pwd)"
IMAGE="${IMAGE:-tankpreis_rechner-mitfahr-io:latest}"
HEALTH_URL="${HEALTH_URL:-https://mitfahr.nas-timgreen.com/api/version}"

cd "$SOURCE_DIR"
SHA="$(git rev-parse --short HEAD 2>/dev/null || echo nogit)"
VERSION="$(python3 -c 'import json;print(json.load(open("package.json"))["version"])' 2>/dev/null || echo 0.0.0)"
TAG="$(date +%Y%m%d)-$SHA"

if docker image inspect "$IMAGE" >/dev/null 2>&1; then
  docker image tag "$IMAGE" "tankpreis_rechner-mitfahr-io:rollback-$TAG"
  echo "[deploy] vorheriger Stand gesichert als rollback-$TAG"
fi

docker build \
  --build-arg "GIT_SHA=$SHA" \
  --build-arg "APP_VERSION=$VERSION" \
  -t "$IMAGE" \
  -t "tankpreis_rechner-mitfahr-io:$TAG" \
  .

# Compose liest die .env aus COMPOSE_DIR — dort liegen die Pflicht-Secrets.
cd "$COMPOSE_DIR"
docker compose up -d --no-build --no-deps mitfahr-io

for i in $(seq 1 60); do
  if curl -fsS "$HEALTH_URL" >/dev/null 2>&1; then
    echo "[deploy] live nach $((i * 2))s — $VERSION ($SHA)"
    curl -fsS "$HEALTH_URL"
    echo
    exit 0
  fi
  sleep 2
done

echo "[deploy] FEHLGESCHLAGEN: $HEALTH_URL antwortet nicht" >&2
docker inspect -f '{{.State.Status}} {{.State.Health.Status}}' mitfahr-io >&2 || true
exit 1
