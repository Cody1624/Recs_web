# Build stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_GOOGLE_MAPS_EMBED_KEY
ARG VITE_GOOGLE_MAPS_JS_KEY
ARG VITE_GOOGLE_MAPS_MAP_ID
RUN npm run build

# Production stage
FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public
COPY server.mjs seo.mjs ./
COPY src/mobile/search.mjs src/mobile/ranking.js ./src/mobile/
COPY package.json ./
EXPOSE 3000
CMD ["node", "server.mjs"]
