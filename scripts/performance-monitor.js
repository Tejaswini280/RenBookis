#!/usr/bin/env node

/**
 * Performance Monitoring Script
 * Analyzes bundle size, performance metrics, and provides optimization recommendations
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BUILD_DIR = path.join(__dirname, '..', 'dist');
const REPORT_FILE = path.join(__dirname, '..', 'performance-report.json');

class PerformanceMonitor {
  constructor() {
    this.metrics = {};
    this.thresholds = {
      bundleSize: {
        total: 2 * 1024 * 1024, // 2MB
        js: 800 * 1024, // 800KB
        css: 200 * 1024, // 200KB
      },
      performance: {
        lcp: 2500, // 2.5s
        fid: 100, // 100ms
        cls: 0.1, // 0.1
      }
    };
  }

  async analyze() {
    console.log('🚀 Starting Performance Analysis...\n');

    try {
      await this.analyzeBundleSize();
      await this.analyzeChunks();
      await this.checkCompression();
      await this.generateReport();
      await this.provideRecommendations();

      console.log('\n✅ Performance analysis complete!');
      console.log(`📊 Report saved to: ${REPORT_FILE}`);

    } catch (error) {
      console.error('❌ Performance analysis failed:', error.message);
      process.exit(1);
    }
  }

  async analyzeBundleSize() {
    console.log('📦 Analyzing bundle sizes...');

    if (!fs.existsSync(BUILD_DIR)) {
      throw new Error('Build directory not found. Run `npm run build` first.');
    }

    const files = fs.readdirSync(BUILD_DIR, { recursive: true })
      .filter(file => file.endsWith('.js') || file.endsWith('.css'))
      .map(file => path.join(BUILD_DIR, file))
      .filter(filePath => fs.existsSync(filePath));

    let totalSize = 0;
    let jsSize = 0;
    let cssSize = 0;
    const fileSizes = {};

    files.forEach(filePath => {
      const stats = fs.statSync(filePath);
      const size = stats.size;
      totalSize += size;

      if (filePath.endsWith('.js')) {
        jsSize += size;
      } else if (filePath.endsWith('.css')) {
        cssSize += size;
      }

      fileSizes[path.relative(BUILD_DIR, filePath)] = size;
    });

    this.metrics.bundleSize = {
      total: totalSize,
      js: jsSize,
      css: cssSize,
      files: fileSizes
    };

    console.log(`  Total: ${(totalSize / 1024 / 1024).toFixed(2)}MB`);
    console.log(`  JS: ${(jsSize / 1024 / 1024).toFixed(2)}MB`);
    console.log(`  CSS: ${(cssSize / 1024 / 1024).toFixed(2)}MB`);
  }

  async analyzeChunks() {
    console.log('🔍 Analyzing code chunks...');

    const assetsDir = path.join(BUILD_DIR, 'assets');
    if (!fs.existsSync(assetsDir)) {
      console.warn('⚠️ Assets directory not found');
      return;
    }

    const jsFiles = fs.readdirSync(assetsDir)
      .filter(file => file.endsWith('.js'))
      .map(file => path.join(assetsDir, file));

    const chunks = {};

    jsFiles.forEach(filePath => {
      const fileName = path.basename(filePath);
      const stats = fs.statSync(filePath);

      // Categorize chunks
      let category = 'other';
      if (fileName.includes('vendor-react-core')) category = 'react-core';
      else if (fileName.includes('vendor-react-query')) category = 'react-query';
      else if (fileName.includes('vendor-charts')) category = 'charts';
      else if (fileName.includes('vendor-forms')) category = 'forms';
      else if (fileName.includes('vendor-icons')) category = 'icons';
      else if (fileName.includes('pages-core')) category = 'pages-core';
      else if (fileName.includes('pages-finance')) category = 'pages-finance';
      else if (fileName.includes('pages-people')) category = 'pages-people';
      else if (fileName.includes('components-core')) category = 'components-core';

      if (!chunks[category]) {
        chunks[category] = { files: [], totalSize: 0 };
      }

      chunks[category].files.push(fileName);
      chunks[category].totalSize += stats.size;
    });

    this.metrics.chunks = chunks;

    console.log('  Chunk breakdown:');
    Object.entries(chunks).forEach(([category, data]) => {
      console.log(`    ${category}: ${(data.totalSize / 1024).toFixed(1)}KB (${data.files.length} files)`);
    });
  }

  async checkCompression() {
    console.log('🗜️ Checking compression...');

    const assetsDir = path.join(BUILD_DIR, 'assets');
    if (!fs.existsSync(assetsDir)) return;

    const compressedFiles = fs.readdirSync(assetsDir)
      .filter(file => file.endsWith('.gz') || file.endsWith('.br'));

    this.metrics.compression = {
      gzipFiles: compressedFiles.filter(f => f.endsWith('.gz')).length,
      brotliFiles: compressedFiles.filter(f => f.endsWith('.br')).length,
      totalCompressed: compressedFiles.length
    };

    console.log(`  Gzip files: ${this.metrics.compression.gzipFiles}`);
    console.log(`  Brotli files: ${this.metrics.compression.brotliFiles}`);
  }

  async generateReport() {
    console.log('📝 Generating performance report...');

    const report = {
      timestamp: new Date().toISOString(),
      buildInfo: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch
      },
      metrics: this.metrics,
      thresholds: this.thresholds,
      analysis: this.analyzeMetrics()
    };

    fs.writeFileSync(REPORT_FILE, JSON.stringify(report, null, 2));
  }

  analyzeMetrics() {
    const analysis = {
      issues: [],
      warnings: [],
      recommendations: []
    };

    const { bundleSize, chunks, compression } = this.metrics;

    // Bundle size analysis
    if (bundleSize.total > this.thresholds.bundleSize.total) {
      analysis.issues.push(`Total bundle size (${(bundleSize.total / 1024 / 1024).toFixed(2)}MB) exceeds threshold (${this.thresholds.bundleSize.total / 1024 / 1024}MB)`);
    }

    if (bundleSize.js > this.thresholds.bundleSize.js) {
      analysis.warnings.push(`JS bundle size (${(bundleSize.js / 1024).toFixed(1)}KB) exceeds threshold (${this.thresholds.bundleSize.js / 1024}KB)`);
    }

    if (bundleSize.css > this.thresholds.bundleSize.css) {
      analysis.warnings.push(`CSS bundle size (${(bundleSize.css / 1024).toFixed(1)}KB) exceeds threshold (${this.thresholds.bundleSize.css / 1024}KB)`);
    }

    // Chunk analysis
    if (chunks) {
      const largeChunks = Object.entries(chunks)
        .filter(([_, data]) => data.totalSize > 500 * 1024) // > 500KB
        .map(([category, data]) => `${category}: ${(data.totalSize / 1024).toFixed(1)}KB`);

      if (largeChunks.length > 0) {
        analysis.warnings.push(`Large chunks detected: ${largeChunks.join(', ')}`);
        analysis.recommendations.push('Consider code splitting or lazy loading for large chunks');
      }
    }

    // Compression analysis
    if (!compression || compression.totalCompressed === 0) {
      analysis.issues.push('No compressed assets found - enable gzip/brotli compression');
    }

    // Provide general recommendations
    if (analysis.issues.length === 0 && analysis.warnings.length === 0) {
      analysis.recommendations.push('Bundle sizes are within acceptable limits');
      analysis.recommendations.push('Consider implementing dynamic imports for further optimization');
    }

    return analysis;
  }

  async provideRecommendations() {
    console.log('\n💡 Performance Recommendations:');

    const { analysis } = JSON.parse(fs.readFileSync(REPORT_FILE, 'utf8'));

    if (analysis.issues.length > 0) {
      console.log('\n🚨 Critical Issues:');
      analysis.issues.forEach(issue => console.log(`  • ${issue}`));
    }

    if (analysis.warnings.length > 0) {
      console.log('\n⚠️ Warnings:');
      analysis.warnings.forEach(warning => console.log(`  • ${warning}`));
    }

    if (analysis.recommendations.length > 0) {
      console.log('\n✅ Recommendations:');
      analysis.recommendations.forEach(rec => console.log(`  • ${rec}`));
    }

    // General recommendations
    console.log('\n📋 General Performance Tips:');
    console.log('  • Use React.memo for components that re-render frequently');
    console.log('  • Implement virtual scrolling for large lists');
    console.log('  • Optimize images and use modern formats (WebP)');
    console.log('  • Enable HTTP/2 for better resource loading');
    console.log('  • Consider implementing service worker for caching');
    console.log('  • Monitor Core Web Vitals regularly');
  }
}

// Run analysis if called directly
if (require.main === module) {
  const monitor = new PerformanceMonitor();
  monitor.analyze().catch(console.error);
}

module.exports = PerformanceMonitor;
