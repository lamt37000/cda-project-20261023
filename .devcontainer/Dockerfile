FROM node:22-bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        git \
        openssh-client \
        ca-certificates \
        curl \
        && rm -rf /var/lib/apt/lists/*

RUN mkdir -p /workspace/frontend/node_modules \
    && chown -R node:node /workspace

USER node
