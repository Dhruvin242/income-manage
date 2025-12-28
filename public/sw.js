// Service Worker for offline support and caching
const CACHE_NAME = 'expense-tracker-v1'
const STATIC_CACHE_NAME = 'expense-tracker-static-v1'
const API_CACHE_NAME = 'expense-tracker-api-v1'

// Assets to cache on install
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/icon-light-32x32.png',
  '/icon-dark-32x32.png',
  '/icon.svg',
  '/apple-icon.png',
]

// Install event - cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS)
    })
  )
  self.skipWaiting()
})

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => {
            return (
              name !== STATIC_CACHE_NAME &&
              name !== API_CACHE_NAME &&
              name !== CACHE_NAME
            )
          })
          .map((name) => caches.delete(name))
      )
    })
  )
  return self.clients.claim()
})

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return
  }

  // Skip external requests
  if (url.origin !== location.origin) {
    return
  }

  // Handle API requests
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse
        }

        return fetch(request)
          .then((response) => {
            // Clone the response
            const responseToCache = response.clone()

            // Cache successful GET responses
            if (response.status === 200) {
              caches.open(API_CACHE_NAME).then((cache) => {
                cache.put(request, responseToCache)
              })
            }

            return response
          })
          .catch(() => {
            // Return cached response if network fails
            return caches.match(request)
          })
      })
    )
    return
  }

  // Handle static assets
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse
      }

      return fetch(request).then((response) => {
        // Don't cache if not a valid response
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response
        }

        // Clone the response
        const responseToCache = response.clone()

        caches.open(STATIC_CACHE_NAME).then((cache) => {
          cache.put(request, responseToCache)
        })

        return response
      })
    })
  )
})

// Background sync for offline transactions
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-transactions') {
    event.waitUntil(
      fetch('/api/transactions')
        .then((response) => response.json())
        .then(() => {
          console.log('Background sync completed')
        })
        .catch((error) => {
          console.error('Background sync failed:', error)
        })
    )
  }
})

// Push notification support (for future use)
self.addEventListener('push', (event) => {
  const data = event.data?.json() || {}
  const title = data.title || 'Expense Tracker'
  const options = {
    body: data.body || 'You have a new notification',
    icon: '/icon-light-32x32.png',
    badge: '/icon-light-32x32.png',
  }

  event.waitUntil(self.registration.showNotification(title, options))
})

