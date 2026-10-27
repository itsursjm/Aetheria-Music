# ========================================================
# Aetheria Cloud Music & 24/7 Presence Suite
# Production Multi-Stage Dockerfile for Google Cloud Run
# ========================================================

# Stage 1: Build Frontend Assets
FROM node:20-slim AS builder

WORKDIR /app

# Install dependencies needed for node-gyp if required
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Stage 2: Minimal Production Runtime
FROM node:20-slim AS runner

WORKDIR /app

# Install ffmpeg for high-fidelity audio stream handling
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV PORT=8080
ENV HOST=0.0.0.0

COPY package*.json ./
# Install production runtime dependencies
RUN npm install --omit=dev --ignore-scripts

# Copy compiled static Web Player and cloud server modules
COPY --from=builder /app/dist ./dist
COPY cloud ./cloud

# Initialize data directory for persistence
RUN mkdir -p /app/data

EXPOSE 8080

# Healthcheck for container managers
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:8080/health || exit 1

# Start 24/7 Cloud Music Server and Discord Gateway
CMD ["node", "cloud/server.js"]
