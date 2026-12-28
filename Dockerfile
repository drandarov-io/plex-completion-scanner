# Build browser assets natively even when targeting an emulated architecture.
# The production dependencies are plain JavaScript, and the app reads Plex over HTTP without SQLite.
FROM --platform=$BUILDPLATFORM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY vite.config.mjs ./
COPY docs/ docs/
COPY web/ web/
RUN npm run build && npm prune --omit=dev --omit=optional

# One image serves Docker, TrueNAS and Home Assistant, which reads the io.hass labels.
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33
ARG BUILD_ARCH BUILD_VERSION
WORKDIR /app
COPY --from=build /app/node_modules node_modules/
COPY --from=build /app/dist dist/
COPY package.json server.js ./
COPY src/ src/
ENV NODE_ENV=production SCANNER_CONTAINER=true APP_DATA_DIR=/data PORT=3000
LABEL io.hass.type="app" io.hass.arch="${BUILD_ARCH}" io.hass.version="${BUILD_VERSION}"
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s \
    CMD wget -q --spider "http://127.0.0.1:${PORT}/api/health" || exit 1
CMD ["node", "server.js"]
