#!/bin/bash

# Script to temporarily disable rate limiting for development
echo "Temporarily disabling rate limiting for development..."

# Export environment variable to disable rate limiting
export ENABLE_RATE_LIMIT=false
export RATE_LIMIT_AUTH_MAX=1000

# Run the server with rate limiting disabled
cd "$(dirname "$0")/.." || exit
NODE_ENV=development node server/dist/index.js

# Note: This script assumes you've already built the server with npm run build or similar
