#!/bin/sh
set -eu
set +x
: "${DOCKERHUB_IMAGE:?Falta el repositorio de Docker Hub}"
: "${IMAGE_TAG:?Falta el commit}"
: "${DOCKERHUB_USER:?Falta el usuario}"
: "${DOCKERHUB_TOKEN:?Falta el token}"
export DOCKER_CONFIG
DOCKER_CONFIG=$(mktemp -d)
trap 'rm -rf "$DOCKER_CONFIG"' EXIT
printf '%s' "$DOCKERHUB_TOKEN" | docker login --username "$DOCKERHUB_USER" --password-stdin
docker tag "api-notas:$IMAGE_TAG" "$DOCKERHUB_IMAGE:$IMAGE_TAG"
docker push "$DOCKERHUB_IMAGE:$IMAGE_TAG"
mkdir -p reports
printf '%s\n' "https://hub.docker.com/r/$DOCKERHUB_IMAGE/tags?name=$IMAGE_TAG" > reports/dockerhub-enlace.txt
docker image inspect --format='{{json .RepoDigests}}' "$DOCKERHUB_IMAGE:$IMAGE_TAG" > reports/dockerhub-digest.json
