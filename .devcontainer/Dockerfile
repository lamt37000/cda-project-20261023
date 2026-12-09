FROM node:22-bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        git \
        openssh-client \
        ca-certificates \
        curl \
        procps \
        && rm -rf /var/lib/apt/lists/*

RUN mkdir -p /workspace/frontend/node_modules \
    /home/node/.claude \
    /home/node/.copilot \
    && chown -R node:node /workspace /home/node/.claude /home/node/.copilot

RUN npm install -g @angular/cli

USER node

# Install uv (for claude MCP server)
RUN curl -LsSf https://astral.sh/uv/install.sh | sh

# Make uv / uv tools available to every process (not only login shells)
ENV PATH="/home/node/.local/bin:${PATH}"

# Pre-install Serena MCP server so it is not fetched/built on every startup
ARG SERENA_VERSION=v2.1.0
RUN uv tool install "git+https://github.com/oraios/serena@${SERENA_VERSION}"
