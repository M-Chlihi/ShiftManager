#!/usr/bin/env bash
# Usage: smoke-backend.sh <image-reference>
# Starts the backend image next to MongoDB and Redis on a private Docker network
# and waits for GET /health. JWT_SECRET must be set in the environment: it is
# forwarded to the container by name, so the value never appears on a command line.
set -euo pipefail

IMAGE="${1:?usage: smoke-backend.sh <image-reference>}"

docker network create ci-net >/dev/null
docker run -d --name db --network ci-net mongo:7.0 >/dev/null
docker run -d --name redis --network ci-net redis:7 >/dev/null

echo "Waiting for MongoDB..."
for _ in $(seq 1 30); do
  if docker exec db mongosh --quiet --eval 'db.adminCommand({ping:1}).ok' >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

docker run -d --name api --network ci-net -p 5000:5000 \
  -e PORT=5000 \
  -e MONGO_URI=mongodb://db:27017/smoke \
  -e CLIENT_URL=http://localhost \
  -e JWT_SECRET \
  "$IMAGE" >/dev/null

for _ in $(seq 1 30); do
    if curl -fsS "http://${SMOKE_HOST:-localhost}:5000/health"; then
    echo
    echo "Smoke test passed"
    exit 0
  fi
  sleep 2
done

echo "Smoke test failed. Container logs:"
docker logs api
exit 1