#!/bin/bash

# RenBooks Environment Setup Script
# This script helps you set up environment files for different environments

set -e

echo "🔧 RenBooks Environment Setup"
echo "=============================="

# Function to create environment file
create_env_file() {
    local env_name=$1
    local source_file=$2
    local target_file=$3
    
    if [ -f "$target_file" ]; then
        echo "⚠️  $target_file already exists. Skipping..."
        return
    fi
    
    echo "📝 Creating $target_file from $source_file..."
    cp "$source_file" "$target_file"
    echo "✅ Created $target_file"
    echo "   Please edit this file with your actual values for $env_name environment"
    echo ""
}

# Create frontend environment files
echo "Frontend Environment Files:"
echo "---------------------------"

# Development environment
if [ -f "docs/env.development.example" ]; then
    create_env_file "development" "docs/env.development.example" ".env.development"
else
    echo "⚠️  docs/env.development.example not found"
fi

# Production environment
if [ -f "docs/env.production.example" ]; then
    create_env_file "production" "docs/env.production.example" ".env.production"
else
    echo "⚠️  docs/env.production.example not found"
fi

# General environment
if [ -f "docs/env.example" ]; then
    create_env_file "general" "docs/env.example" ".env"
else
    echo "⚠️  docs/env.example not found"
fi

# Create backend environment files
echo "Backend Environment Files:"
echo "-------------------------"

# Server environment
if [ -f "server/docs/env.example" ]; then
    create_env_file "server" "server/docs/env.example" "server/.env"
else
    echo "⚠️  server/docs/env.example not found, creating basic server .env..."
    cat > server/.env << EOF
# Server Environment Configuration
NODE_ENV=development
PORT=4000

# Database
DATABASE_URL=postgresql://renbooks_dev_user:renbooks@@54321@localhost:5432/renbooks_dev_db?schema=public

# JWT Authentication
JWT_SECRET=dev-secret-key-change-in-production

# AWS S3 Configuration (optional for local development)
S3_REGION=ap-south-1
S3_BUCKET=renbooks-staging-uploads
S3_ACCESS_KEY_ID=your-access-key-id
S3_SECRET_ACCESS_KEY=your-secret-access-key
S3_FORCE_PATH_STYLE=false

# Google Cloud Vision (for OCR)
GOOGLE_CLOUD_VISION_API_KEY=your-google-cloud-vision-api-key

# Development
SEED_DEMO=false
LOG_LEVEL=debug
EOF
    echo "✅ Created server/.env"
fi

echo ""
echo "🎉 Environment setup complete!"
echo ""
echo "Next steps:"
echo "1. Edit the created .env files with your actual values"
echo "2. For local development, make sure your database is running"
echo "3. Start the backend: cd server && npm run dev"
echo "4. Start the frontend: npm run dev"
echo ""
echo "Environment-specific URLs:"
echo "- Development: Frontend http://localhost:5173, Backend http://localhost:4000"
echo "- Production: Frontend https://d15mp76iic94uk.cloudfront.net, Backend https://d15mp76iic94uk.cloudfront.net/api"
echo ""
echo "For more information, see the README.md file."
