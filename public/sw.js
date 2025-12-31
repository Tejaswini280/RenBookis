// Service Worker for RenBooks - Offline Capability
const CACHE_NAME = 'renbooks-v1';
const STATIC_CACHE = 'renbooks-static-v1';
const API_CACHE = 'renbooks-api-v1';

// Assets to cache immediately
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/robots.txt'
];

// API endpoints to cache for offline use
const API_ENDPOINTS = [
  '/api/user/profile',
  '/api/companies/current',
  '/api/settings/user'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('Service Worker: Installing');

  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      try {
        await cache.addAll(STATIC_ASSETS);
        console.log('Service Worker: Static assets cached');
      } catch (error) {
        console.warn('Service Worker: Failed to cache some static assets:', error);
        // Cache assets individually if bulk caching fails
        for (const asset of STATIC_ASSETS) {
          try {
            await cache.add(asset);
          } catch (e) {
            console.warn(`Failed to cache ${asset}:`, e);
          }
        }
      }

      // Skip waiting to activate immediately
      self.skipWaiting();
    })()
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('Service Worker: Activating');

  event.waitUntil(
    (async () => {
      // Clean up old caches
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter(name => name !== STATIC_CACHE && name !== API_CACHE && name !== CACHE_NAME)
          .map(name => caches.delete(name))
      );

      // Take control of all clients
      await self.clients.claim();
      console.log('Service Worker: Activated and controlling clients');
    })()
  );
});

// Fetch event - handle requests
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Handle API requests
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleApiRequest(request));
    return;
  }

  // Handle static assets
  if (request.destination === 'document' ||
      request.destination === 'script' ||
      request.destination === 'style' ||
      request.destination === 'image' ||
      request.destination === 'font') {
    event.respondWith(handleStaticRequest(request));
    return;
  }

  // Default fetch for other requests
  event.respondWith(fetch(request));
});

// Handle API requests with offline support
async function handleApiRequest(request) {
  const url = new URL(request.url);

  // Skip caching chrome-extension requests (not supported by Cache API)
  if (url.protocol === 'chrome-extension:') {
    return fetch(request);
  }

  // Try network first for critical data
  if (API_ENDPOINTS.some(endpoint => url.pathname.startsWith(endpoint))) {
    try {
      const networkResponse = await fetch(request.clone());
      if (networkResponse.ok) {
        // Cache successful responses (only for http/https URLs)
        if (url.protocol === 'http:' || url.protocol === 'https:') {
          const cache = await caches.open(API_CACHE);
          cache.put(request, networkResponse.clone());
        }
        return networkResponse;
      }
    } catch (error) {
      console.log('Network failed for API request:', url.pathname);
    }

    // Fallback to cache
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
  }

  // For non-critical API requests, try cache first
  const cachedResponse = await caches.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }

  // Try network
  try {
    return await fetch(request);
  } catch (error) {
    // Return offline response for API requests
    return new Response(
      JSON.stringify({
        error: 'offline',
        message: 'You are currently offline. This data may be outdated.',
        offline: true
      }),
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

// Handle static asset requests
async function handleStaticRequest(request) {
  const url = new URL(request.url);

  // Skip caching chrome-extension requests (not supported by Cache API)
  if (url.protocol === 'chrome-extension:') {
    return fetch(request);
  }

  // Try cache first for static assets
  const cachedResponse = await caches.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }

  // Try network
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      // Cache successful responses (only for http/https URLs)
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        const cache = await caches.open(STATIC_CACHE);
        cache.put(request, networkResponse.clone());
      }
    }
    return networkResponse;
  } catch (error) {
    // Return offline fallback for HTML pages
    if (request.destination === 'document') {
      const cache = await caches.open(STATIC_CACHE);
      const fallbackResponse = await cache.match('/');
      if (fallbackResponse) {
        return fallbackResponse;
      }
    }

    // Return offline response
    return new Response(
      'You are currently offline. Please check your internet connection.',
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: { 'Content-Type': 'text/plain' }
      }
    );
  }
}

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('Service Worker: Background sync triggered');

  if (event.tag === 'background-sync') {
    event.waitUntil(doBackgroundSync());
  }
});

// Perform background sync
async function doBackgroundSync() {
  try {
    // Check if we're back online
    const response = await fetch('/api/health', { method: 'HEAD' });
    if (response.ok) {
      // Notify clients that we're back online
      const clients = await self.clients.matchAll();
      clients.forEach(client => {
        client.postMessage({
          type: 'ONLINE_STATUS',
          online: true
        });
      });

      console.log('Service Worker: Back online, sync completed');
    }
  } catch (error) {
    console.log('Service Worker: Still offline, will retry');
  }
}

// Handle messages from clients
self.addEventListener('message', (event) => {
  const { type, data } = event.data;

  switch (type) {
    case 'SKIP_WAITING':
      self.skipWaiting();
      break;

    case 'GET_CACHE_INFO':
      getCacheInfo().then(info => {
        event.ports[0].postMessage({ type: 'CACHE_INFO', data: info });
      });
      break;

    case 'CLEAR_CACHE':
      clearCache().then(() => {
        event.ports[0].postMessage({ type: 'CACHE_CLEARED' });
      });
      break;

    default:
      console.log('Service Worker: Unknown message type:', type);
  }
});

// Get cache information
async function getCacheInfo() {
  const cacheNames = await caches.keys();
  const cacheInfo = {};

  for (const name of cacheNames) {
    const cache = await caches.open(name);
    const keys = await cache.keys();
    cacheInfo[name] = {
      name,
      count: keys.length,
      size: 'Unknown' // Estimating size is complex
    };
  }

  return cacheInfo;
}

// Clear all caches
async function clearCache() {
  const cacheNames = await caches.keys();
  await Promise.all(
    cacheNames.map(name => caches.delete(name))
  );
  console.log('Service Worker: All caches cleared');
}