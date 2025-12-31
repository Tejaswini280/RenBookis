#!/bin/bash

# RenBooks Marketing Site Build Script
# This script builds the marketing site and integrates it with the main application

set -e

echo "🚀 Building RenBooks Marketing Site..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if we're in the right directory
if [ ! -d "marketing" ]; then
    print_error "Marketing directory not found. Please run this script from the project root."
    exit 1
fi

# Navigate to marketing directory
cd marketing

print_status "Installing dependencies..."
npm install

print_status "Building marketing site..."
npm run build

print_status "Checking build output..."
if [ ! -d "out" ]; then
    print_error "Build failed - output directory not found"
    exit 1
fi

print_success "Marketing site built successfully!"

# Return to project root
cd ..

print_status "Integrating marketing site with main application..."

# Create public directory if it doesn't exist
if [ ! -d "public" ]; then
    mkdir -p public
    print_status "Created public directory"
fi

# Copy marketing site files to public directory
print_status "Copying marketing site files..."
cp -r marketing/out/* public/

# Handle root index.html conflict
if [ -f "index.html" ]; then
    print_warning "Root index.html exists, backing up..."
    mv index.html index.html.backup
fi

# Copy marketing index.html to root if needed
if [ -f "marketing/out/index.html" ]; then
    cp marketing/out/index.html index.html
    print_status "Updated root index.html"
fi

print_success "Marketing site integration complete!"

# Print deployment instructions
echo ""
echo "🎉 Marketing site is ready!"
echo ""
echo "Next steps:"
echo "1. Test the marketing site locally:"
echo "   cd marketing && npm run dev"
echo ""
echo "2. For production deployment:"
echo "   - The marketing site files are now in the 'public' directory"
echo "   - Deploy the entire application as usual"
echo "   - The marketing site will be available at the root URL"
echo ""
echo "3. To update the marketing site:"
echo "   ./scripts/build-marketing.sh"
echo ""

print_success "Build completed successfully!"
