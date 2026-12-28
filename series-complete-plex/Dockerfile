ARG BUILD_FROM=ghcr.io/home-assistant/amd64-base:3.21

# Build browser assets natively even when targeting an emulated architecture.
FROM --platform=$BUILDPLATFORM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY vite.config.mjs tailwind.config.js ./
COPY web/ web/
RUN npm run build

# The add-on reads Plex over HTTP and needs no native SQLite binary.
FROM --platform=$BUILDPLATFORM node:22-alpine AS production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --omit=optional --ignore-scripts

FROM ${BUILD_FROM}
RUN apk add --no-cache nodejs curl
WORKDIR /app
COPY --from=production /app/node_modules node_modules/
COPY --from=build /app/dist dist/
COPY package.json config.default.json server.js rate-limiter.js tv-api-service.js ./
COPY middleware/ middleware/
COPY services/ services/
COPY src/ src/
COPY --chmod=755 series-complete-plex/run.sh /run.sh
ENV NODE_ENV=production SCANNER_CONTAINER=true APP_DATA_DIR=/data PORT=3000
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s \
    CMD curl -fsS -o /dev/null http://127.0.0.1:3000/api/health || exit 1
CMD ["/run.sh"]
