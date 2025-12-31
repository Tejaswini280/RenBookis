# Build stage
FROM node:20-bookworm-slim AS build
WORKDIR /app

# Create non-root user
RUN groupadd -r appuser && useradd -r -g appuser appuser

# Configure npm and yarn for better reliability
RUN npm config set registry https://registry.npmjs.org/ && \
    npm config set fetch-retries 5 && \
    npm config set fetch-retry-mintimeout 20000 && \
    npm config set fetch-retry-maxtimeout 120000 && \
    npm cache clean --force && \
    yarn config set registry https://registry.npmjs.org/

# Install openssl for prisma binary detection
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./

# Try yarn first, fallback to npm with retry logic
RUN yarn install --frozen-lockfile --network-timeout 300000 || \
    npm ci --no-audit --no-fund --prefer-offline || \
    (npm config set registry https://registry.npmjs.org/ && npm ci --no-audit --no-fund) || \
    (sleep 30 && npm ci --no-audit --no-fund) || \
    (sleep 60 && npm ci --no-audit --no-fund)

COPY tsconfig.json ./
COPY prisma ./prisma
COPY src ./src
COPY seed-local.js ./

# Generate Prisma client with dummy URL for build, will be regenerated at runtime
RUN DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" npx prisma generate && npm run build

# Runtime stage
FROM node:20-bookworm-slim AS runtime
WORKDIR /app

# Create non-root user
RUN groupadd -r appuser && useradd -r -g appuser appuser

ENV NODE_ENV=development

# Ensure OpenSSL and CA certs are available for Prisma
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    openssl \
    curl \
    bash \
    && rm -rf /var/lib/apt/lists/* \
    && apt-get clean

# Copy application files
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY package.json ./
COPY entrypoint.sh ./

# Set proper permissions
RUN chown -R appuser:appuser /app && \
    chmod +x entrypoint.sh

# Switch to non-root user
USER appuser

EXPOSE 4000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:4000/api/health || exit 1

# Use entrypoint for production, direct start for testing
CMD ["./entrypoint.sh"]
