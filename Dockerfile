# Build the Node application and its production dependencies for Debian Bookworm.
FROM node:22-bookworm-slim AS node-builder
WORKDIR /app
ENV PUPPETEER_SKIP_DOWNLOAD=true
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
COPY package*.json .npmrc ./
RUN npm ci
COPY . .
RUN npm run build

FROM node-builder AS node-production-deps
RUN npm prune --omit=dev

# The inference runtime matches the version in the packaged model manifest.
FROM python:3.12.15-slim-bookworm AS python-base
FROM python-base AS python-builder
WORKDIR /app
RUN python -m venv /app/.venv
COPY requirements.txt ./
RUN /app/.venv/bin/pip install --no-cache-dir -r requirements.txt

FROM python-base AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=5000 \
    PATH="/app/.venv/bin:$PATH" \
    EXPECTED_MODEL_SHA256=146f09587948dbc570800bb242baf4b7dd6a9a5e509c6d7bc84828ea12bc1264

RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 1000 node \
    && useradd --uid 1000 --gid node --create-home node \
    && chown node:node /app

COPY --from=node-builder /usr/local/bin/node /usr/local/bin/node
COPY --from=python-builder /app/.venv /app/.venv
COPY --chown=node:node --from=node-production-deps /app/node_modules /app/node_modules
COPY --chown=node:node --from=node-builder /app/dist /app/dist
COPY --chown=node:node package.json analyze.py diabetes_dataset.csv ./
COPY --chown=node:node diabetes_model.pkl diabetes_model.pkl.sig diabetes_model.pkl.manifest.json ./
COPY --chown=node:node attached_assets ./attached_assets
COPY --chown=node:node app ./app
COPY --chown=node:node services ./services
COPY --chown=node:node validation ./validation

USER node
EXPOSE 5000
CMD ["node", "dist/index.cjs"]

FROM runner AS development
USER root
COPY --from=node-builder /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/npm
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm
COPY --chown=node:node --from=node-builder /app/node_modules /app/node_modules
USER node

FROM runner AS production
