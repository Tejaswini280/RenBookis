#!/usr/bin/env node

/**
 * Color Lint Script for RedAIssa Theme
 * 
 * This script enforces the 3-color rule for the RedAIssa theme:
 * - Only White (#FFFFFF), Black (#000000), and Red (#E50914) are allowed
 * - Variations with opacity/alpha are allowed
 * - Charts are exempt from this rule
 * 
 * Usage:
 * node scripts/color-lint.js
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Allowed colors for RedAIssa theme (exact hex values)
const ALLOWED_COLORS = [
  '#FFFFFF', '#ffffff', // White
  '#000000', '#000', // Black
  '#E50914', '#e50914', // Red
];

// Regex patterns to detect colors
const COLOR_PATTERNS = [
  // Hex colors: #RGB, #RGBA, #RRGGBB, #RRGGBBAA
  /#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g,
  
  // RGB/RGBA colors: rgb(0, 0, 0), rgba(0, 0, 0, 0.5)
  /rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/g,
  /rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([0-9\.]+)\s*\)/g,
  
  // HSL/HSLA colors: hsl(0, 0%, 0%), hsla(0, 0%, 0%, 0.5)
  /hsl\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*\)/g,
  /hsla\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*,\s*([0-9\.]+)\s*\)/g,
];

// Directories to exclude
const EXCLUDED_DIRS = [
  'node_modules',
  'dist',
  'build',
  '.git',
  'charts',
];

// Files to exclude
const EXCLUDED_FILES = [
  'color-lint.js',
  'tokens.css', // The tokens file defines the colors, so it's exempt
];

// File extensions to check
const INCLUDED_EXTENSIONS = [
  '.css',
  '.scss',
  '.less',
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
];

// Check if a color is allowed
function isColorAllowed(color) {
  // Allow any of the exact allowed colors
  if (ALLOWED_COLORS.includes(color)) {
    return true;
  }
  
  // Allow rgba/hsla variations of allowed colors
  if (color.includes('rgba') || color.includes('hsla')) {
    // Extract the base color without alpha
    const baseColor = color.replace(/rgba?\(([^,]+,[^,]+,[^,]+),[^)]+\)/, 'rgb($1)');
    return ALLOWED_COLORS.some(allowed => {
      // Convert allowed hex to rgb for comparison
      if (allowed.startsWith('#')) {
        const r = parseInt(allowed.substring(1, 3), 16);
        const g = parseInt(allowed.substring(3, 5), 16);
        const b = parseInt(allowed.substring(5, 7), 16);
        const rgbColor = `rgb(${r}, ${g}, ${b})`;
        return baseColor === rgbColor;
      }
      return false;
    });
  }
  
  // Allow Tailwind's opacity modifiers like text-red-500/50
  if (color.includes('/')) {
    const baseColor = color.split('/')[0];
    return isColorAllowed(baseColor);
  }
  
  return false;
}

// Check if a file should be excluded
function shouldExcludeFile(filePath) {
  const basename = path.basename(filePath);
  if (EXCLUDED_FILES.includes(basename)) {
    return true;
  }
  
  const ext = path.extname(filePath);
  if (!INCLUDED_EXTENSIONS.includes(ext)) {
    return true;
  }
  
  for (const dir of EXCLUDED_DIRS) {
    if (filePath.includes(`/${dir}/`)) {
      return true;
    }
  }
  
  // Exclude chart-related files
  if (filePath.includes('/charts/') || filePath.includes('chart') || filePath.includes('Chart')) {
    return true;
  }
  
  return false;
}

// Find all CSS files in the project
function findFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory() && !EXCLUDED_DIRS.includes(file)) {
      findFiles(filePath, fileList);
    } else if (stat.isFile() && !shouldExcludeFile(filePath)) {
      fileList.push(filePath);
    }
  });
  
  return fileList;
}

// Find CSS color declarations that violate the 3-color rule
function findViolations(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const violations = [];
  
  // Check for color patterns
  COLOR_PATTERNS.forEach(pattern => {
    let match;
    while ((match = pattern.exec(content)) !== null) {
      const color = match[0];
      if (!isColorAllowed(color)) {
        const line = content.substring(0, match.index).split('\n').length;
        violations.push({
          color,
          line,
        });
      }
    }
  });
  
  // Check for Tailwind color classes
  const tailwindColorPattern = /(?:text|bg|border|ring|fill|stroke|outline|decoration|shadow|accent|caret|divide|placeholder|from|via|to)-([a-z]+)-([0-9]+)/g;
  let tailwindMatch;
  while ((tailwindMatch = tailwindColorPattern.exec(content)) !== null) {
    const colorName = tailwindMatch[1];
    // Allow only red, black, white for RedAIssa theme
    if (!['red', 'black', 'white', 'transparent', 'current', 'inherit'].includes(colorName)) {
      const line = content.substring(0, tailwindMatch.index).split('\n').length;
      violations.push({
        color: tailwindMatch[0],
        line,
      });
    }
  }
  
  return violations;
}

// Main function
function main() {
  console.log('🎨 Running Color Lint for RedAIssa Theme');
  console.log('Enforcing 3-color rule: White, Black, Red only');
  console.log('----------------------------------------');
  
  // Only check files in the src directory
  const srcDir = path.join(process.cwd(), 'src');
  const files = findFiles(srcDir);
  
  let totalViolations = 0;
  let filesWithViolations = 0;
  
  files.forEach(file => {
    const violations = findViolations(file);
    
    if (violations.length > 0) {
      console.log(`\n❌ ${file.replace(process.cwd(), '')}`);
      filesWithViolations++;
      
      violations.forEach(v => {
        console.log(`  Line ${v.line}: ${v.color}`);
        totalViolations++;
      });
    }
  });
  
  console.log('\n----------------------------------------');
  if (totalViolations === 0) {
    console.log('✅ No color violations found! RedAIssa theme is compliant.');
    process.exit(0);
  } else {
    console.log(`❌ Found ${totalViolations} color violations in ${filesWithViolations} files.`);
    console.log('The RedAIssa theme must only use White, Black, and Red colors.');
    process.exit(1);
  }
}

// Run the script
main();
