#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$(readlink -f "$0")")"

IMAGE=ksprwhite/gta-awards-bingo
TAG="${SSH_ORIGINAL_COMMAND:-${1:-latest}}"

if [[ ! "$TAG" =~ ^([a-f0-9]{7,40}|latest)$ ]]; then
  echo "Tag inválido: $TAG" >&2
  exit 1
fi

echo "IMAGE_TAG=$TAG" > .env

docker compose pull
docker compose up -d --remove-orphans

for _ in $(seq 1 30); do
  status=$(docker inspect -f '{{.State.Health.Status}}' gta-awards-bingo 2>/dev/null || echo unknown)
  if [ "$status" = "healthy" ]; then
    echo "Deploy OK: $IMAGE:$TAG"
    docker images "$IMAGE" --format '{{.Tag}}' | grep -vxE "$TAG|latest" | xargs -r -I{} docker rmi "$IMAGE:{}" >/dev/null 2>&1 || true
    exit 0
  fi
  sleep 2
done

echo "El contenedor no quedó healthy (estado: $status)" >&2
docker logs --tail 50 gta-awards-bingo >&2 || true
exit 1
