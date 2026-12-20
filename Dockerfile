# The API, for Railway (docs/deploy-cloudflare-railway.md). Built from the project folder,
# because the API shares its rules with the website (shared/).
# Keep the version the same as .node-version.
FROM node:24.24.0-slim AS build
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY shared /app/shared
COPY backend ./
RUN npm run build

FROM node:24.24.0-slim
ENV NODE_ENV=production HOST=0.0.0.0
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev
COPY backend/drizzle ./drizzle
COPY --from=build /app/backend/dist ./dist
USER node
# Node itself, not npm, so it hears the host's signal to stop and finishes what it is doing.
CMD ["node", "dist/server.js"]
