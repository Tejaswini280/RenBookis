#!/bin/bash

# RenBooks Local Database Setup Script
# This script sets up the local PostgreSQL database using Docker

set -e

echo "🗄️  RenBooks Local Database Setup"
echo "=================================="

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Check if the database container is already running
if docker ps --format "table {{.Names}}" | grep -q "renbooks_db"; then
    echo "⚠️  Database container is already running."
    echo "   Stopping and recreating..."
    docker-compose down db
fi

# Check if the database container exists but is stopped
if docker ps -a --format "table {{.Names}}" | grep -q "renbooks_db"; then
    echo "🗑️  Removing existing database container..."
    docker-compose down db
    docker volume rm renbooks_pgdata 2>/dev/null || true
fi

echo "🚀 Starting PostgreSQL database..."
docker-compose up -d db

# Wait for database to be ready
echo "⏳ Waiting for database to be ready..."
for i in {1..30}; do
    if docker-compose exec -T db pg_isready -U renbooks_dev_user -d renbooks_dev_db > /dev/null 2>&1; then
        echo "✅ Database is ready!"
        break
    fi
    if [ $i -eq 30 ]; then
        echo "❌ Database failed to start within 30 seconds"
        exit 1
    fi
    sleep 1
done

# Test database connection
echo "🔍 Testing database connection..."
if docker-compose exec -T db psql -U renbooks_dev_user -d renbooks_dev_db -c "SELECT version();" > /dev/null 2>&1; then
    echo "✅ Database connection successful!"
else
    echo "❌ Database connection failed"
    exit 1
fi

echo ""
echo "🎉 Local database setup complete!"
echo ""
echo "Database Details:"
echo "  Host: localhost"
echo "  Port: 5432"
echo "  Database: renbooks_dev_db"
echo "  Username: renbooks_dev_user"
echo "  Password: renbooks@@54321"
echo ""
echo "Connection URL:"
echo "  postgresql://renbooks_dev_user:renbooks@@54321@localhost:5432/renbooks_dev_db?schema=public"
echo ""
echo "Next steps:"
echo "1. Run database migrations: cd server && npx prisma migrate dev"
echo "2. Seed the database: npx tsx prisma/seed.ts"
echo "3. Start the backend: npm run dev"
echo "4. Start the frontend: cd .. && npm run dev"
echo ""
echo "To stop the database: docker-compose down db"
echo "To view database logs: docker-compose logs db"
