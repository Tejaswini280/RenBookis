import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import { compression } from 'vite-plugin-compression2';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Bundle analyzer for production builds
    process.env.ANALYZE && visualizer({
      filename: 'dist/bundle-analysis.html',
      open: true,
      gzipSize: true,
      brotliSize: true,
    }),
    // Compression for production builds
    compression({
      algorithm: 'gzip',
      exclude: [/\.(br)$/, /\.(gz)$/],
    }),
    compression({
      algorithm: 'brotliCompress',
      exclude: [/\.(gz)$/, /\.(br)$/],
    }),
  ].filter(Boolean),
  optimizeDeps: {
    exclude: ['lucide-react'],
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      '@tanstack/react-query',
      'zod',
      'react-hook-form',
      '@hookform/resolvers',
      'date-fns',
      'clsx',
      'tailwind-merge',
    ],
  },
  build: {
    target: 'esnext',
    minify: 'terser',
    cssMinify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Vendor chunks - optimized for caching
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router-dom')) {
              return 'vendor-react-core';
            }
            if (id.includes('@tanstack/react-query')) {
              return 'vendor-react-query';
            }
            if (id.includes('chart.js') || id.includes('react-chartjs-2')) {
              return 'vendor-charts';
            }
            if (id.includes('react-hook-form') || id.includes('@hookform') || id.includes('zod')) {
              return 'vendor-forms';
            }
            if (id.includes('date-fns') || id.includes('clsx') || id.includes('tailwind-merge')) {
              return 'vendor-utils';
            }
            if (id.includes('lucide-react') || id.includes('@heroicons')) {
              return 'vendor-icons';
            }
            if (id.includes('socket.io-client')) {
              return 'vendor-realtime';
            }
            if (id.includes('axios') || id.includes('swr')) {
              return 'vendor-http';
            }
            // Group smaller libraries together
            return 'vendor-misc';
          }

          // Application chunks - Route-based splitting for better caching
          if (id.includes('/src/pages/')) {
            // Core pages loaded immediately
            if (id.includes('/pages/Dashboard') || id.includes('/pages/Login') || id.includes('/pages/Register')) {
              return 'pages-core';
            }
            // Finance hub
            if (id.includes('/pages/Expenses') || id.includes('/pages/Billing') || id.includes('/pages/Reports') || id.includes('/pages/Vendors')) {
              return 'pages-finance';
            }
            // People hub
            if (id.includes('/pages/Employees') || id.includes('/pages/TimeTracking') || id.includes('/pages/Leave')) {
              return 'pages-people';
            }
            // Admin hub
            if (id.includes('/pages/Settings') || id.includes('/pages/RBAC') || id.includes('/pages/SuperAdmin')) {
              return 'pages-admin';
            }
            // Analytics and reports
            if (id.includes('/pages/Analytics') || id.includes('/pages/AdvancedAnalytics')) {
              return 'pages-analytics';
            }
            // Other pages
            return 'pages-other';
          }

          // Component chunks - Feature-based splitting
          if (id.includes('/src/components/')) {
            if (id.includes('/components/ui/') || id.includes('/components/layout/')) {
              return 'components-core';
            }
            if (id.includes('/components/dashboard/')) {
              return 'components-dashboard';
            }
            if (id.includes('/components/expenses/') || id.includes('/components/billing/')) {
              return 'components-finance';
            }
            if (id.includes('/components/employees/') || id.includes('/components/time/')) {
              return 'components-people';
            }
            return 'components-other';
          }

          // Shared utilities
          if (id.includes('/src/hooks/')) {
            return 'hooks';
          }
          if (id.includes('/src/utils/') || id.includes('/src/lib/')) {
            return 'utils';
          }
        },
        // Optimize chunk naming for better caching
        chunkFileNames: (chunkInfo) => {
          const facadeModuleId = chunkInfo.facadeModuleId
            ? chunkInfo.facadeModuleId.split('/').pop()?.replace('.tsx', '').replace('.ts', '')
            : 'chunk';
          return `js/[name]-[hash].js`;
        },
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name?.split('.');
          const extType = info?.[info.length - 1];
          if (/png|jpe?g|gif|tiff|bmp|ico/i.test(extType || '')) {
            return `images/[name]-[hash][extname]`;
          }
          if (/woff2?|eot|ttf|otf/i.test(extType || '')) {
            return `fonts/[name]-[hash][extname]`;
          }
          return `assets/[name]-[hash][extname]`;
        },
      },
    },
    chunkSizeWarningLimit: 600, // Reduced for better performance
    terserOptions: {
      compress: {
        drop_console: process.env.NODE_ENV === 'production',
        drop_debugger: process.env.NODE_ENV === 'production',
        pure_funcs: ['console.log', 'console.info', 'console.debug'],
        passes: 2, // Multiple passes for better compression
      },
      mangle: {
        safari10: true, // Fix Safari 10/11 bugs
      },
      format: {
        comments: false, // Remove comments
      },
    },
    sourcemap: process.env.NODE_ENV === 'development',
    reportCompressedSize: true,
    // Preload critical chunks
    cssCodeSplit: true,
    // Enable source maps for production debugging (optional)
    sourcemapExcludeSources: true,
  },
  server: {
    port: 5173,
    hmr: {
      overlay: false,
    },
  },
  preview: {
    port: 5173,
  },
});
