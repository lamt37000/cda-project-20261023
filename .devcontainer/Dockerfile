FROM node:22-bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        git \
        openssh-client \
        ca-certificates \
        curl \
        && rm -rf /var/lib/apt/lists/*

RUN mkdir -p /workspace/frontend/node_modules \
    /home/node/.claude \
    /home/node/.copilot \
    && chown -R node:node /workspace /home/node/.claude /home/node/.copilot

USER node
