#!/bin/sh
set -eu
: "${IMAGE_TAG:?Falta IMAGE_TAG}"
TRIVY='aquasec/trivy:0.76.0@sha256:2416d1f74045b57274df1a340eee6b510cacd73c66a6ccb8da092b117eb7d222'
mkdir -p reports
docker image inspect --format='{{.Id}}' "api-notas:$IMAGE_TAG" > reports/image-id.txt
docker run --rm "$TRIVY" --version > reports/trivy-version.txt
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock -v cesa7000-trivy-cache:/root/.cache/ \
  "$TRIVY" image --image-src docker --scanners vuln --format json \
  "api-notas:$IMAGE_TAG" > reports/trivy.json
docker run --rm -i "$TRIVY" convert --scanners vuln --format table /dev/stdin < reports/trivy.json > reports/trivy.txt
cat reports/trivy.txt
docker run --rm -i "$TRIVY" convert --scanners vuln --format table --severity HIGH,CRITICAL --exit-code 1 \
  /dev/stdin < reports/trivy.json
