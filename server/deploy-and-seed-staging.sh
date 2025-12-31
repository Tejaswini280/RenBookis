#!/bin/bash

# Deploy and Seed Staging Environment
# This script should be run in the staging environment

set -e

echo "🚀 Starting staging deployment and seeding..."

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found. Please run this script from the server directory."
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npx prisma generate

# Run database migrations
echo "🔄 Running database migrations..."
npx prisma migrate deploy

# Check current data status
echo "🔍 Checking current database status..."
node check-staging-data.js

# Run comprehensive seeding
echo "🌱 Running comprehensive database seeding..."
node seed-staging-comprehensive.js

# Verify seeding was successful
echo "✅ Verifying seeding results..."
node check-staging-data.js

echo "🎉 Staging deployment and seeding completed successfully!"
echo "🌐 Frontend should now be available at: https://d3f1negykc0y7p.cloudfront.net/dashboard"
