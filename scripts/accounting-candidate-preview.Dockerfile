# Serve-only Ubuntu runtime; no project dependency install or test.
FROM node:24.23.0-bookworm-slim AS node-runtime
FROM ubuntu:24.04
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 libatomic1 && rm -rf /var/lib/apt/lists/*
COPY --from=node-runtime /usr/local/bin/node /usr/local/bin/node
RUN test "$(node --version)" = v24.23.0
ENV ACCOUNTING_DOCKER_PREVIEW=1
USER 65534:65534
EXPOSE 4173
