# syntax=docker/dockerfile:1

# --- Stage 1: Build SvelteKit with Node Adapter ---
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

ARG ORIGIN=http://localhost:3000
ENV ORIGIN=${ORIGIN}
ENV BUILD_TARGET=node
ENV NODE_OPTIONS="--max-old-space-size=2048"
RUN npm run build

# --- Stage 2: Production Runner ---
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force

COPY --from=builder /app/build ./build
COPY --from=builder /app/static ./static

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/ >/dev/null 2>&1 || exit 1

CMD ["node", "build/index.js"]
