# Build stage
FROM node:20-alpine AS build
WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001

# Configure npm and yarn for better reliability
RUN npm config set registry https://registry.npmjs.org/ && \
    npm config set fetch-retries 5 && \
    npm config set fetch-retry-mintimeout 20000 && \
    npm config set fetch-retry-maxtimeout 120000 && \
    npm cache clean --force && \
    yarn config set registry https://registry.npmjs.org/

COPY package.json package-lock.json ./

# Try yarn first, fallback to npm with retry logic
RUN yarn install --frozen-lockfile --network-timeout 300000 || \
    npm ci --no-audit --no-fund --prefer-offline || \
    (npm config set registry https://registry.npmjs.org/ && npm ci --no-audit --no-fund) || \
    (sleep 30 && npm ci --no-audit --no-fund) || \
    (sleep 60 && npm ci --no-audit --no-fund)

# Copy source files (excluding .env and other sensitive files)
COPY package.json package-lock.json ./
COPY src ./src
COPY index.html ./
COPY vite.config.ts ./
COPY tsconfig*.json ./
COPY tailwind.config.js ./
COPY postcss.config.js ./
COPY .prettierrc ./
COPY eslint.config.js ./
COPY vitest.config.ts ./

# Copy public directory if it exists, otherwise create it
COPY public ./public

# Create empty .env if it doesn't exist (for build process)
RUN touch .env

# Build with environment variables
ARG VITE_API_BASE_URL=http://localhost:4000/api
ARG VITE_APP_ENV=development
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_APP_ENV=$VITE_APP_ENV

RUN npm run build

# Runtime stage
FROM nginx:1.27-alpine AS runtime

# Use existing nginx user (already exists in nginx image)

# Copy built assets
COPY --from=build /app/dist /usr/share/nginx/html

# Copy custom nginx config
COPY nginx.conf /etc/nginx/nginx.conf

# Set proper permissions
RUN chown -R nginx:nginx /usr/share/nginx/html && \
    chmod -R 755 /usr/share/nginx/html && \
    chown -R nginx:nginx /var/cache/nginx && \
    chown -R nginx:nginx /var/log/nginx && \
    chown -R nginx:nginx /etc/nginx/conf.d && \
    touch /var/run/nginx.pid && \
    chown -R nginx:nginx /var/run/nginx.pid

# Switch to non-root user
USER nginx

EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
