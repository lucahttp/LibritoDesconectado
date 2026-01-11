const CACHE_NAME = 'voxlibris-v2';
const CORE_ASSETS = [
    '/index.html',
    '/manifest.json'
];

// Install - cache only local assets
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('Caching local assets');
            return cache.addAll(CORE_ASSETS);
        }).catch(err => {
            console.warn('Cache addAll failed:', err);
        })
    );
    self.skipWaiting();
});

// Activate - clean old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            );
        })
    );
    self.clients.claim();
});

// Fetch - stale-while-revalidate for local, network-first for external
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Only handle http and https protocols (prevents chrome-extension errors)
    if (!url.protocol.startsWith('http')) return;

    // Skip caching for AI models and Hugging Face
    if (url.hostname.includes('huggingface') ||
        url.hostname.includes('onnx') ||
        url.pathname.includes('blob')) {
        return;
    }

    // For local assets, use cache-first
    if (url.origin === location.origin) {
        event.respondWith(
            caches.match(event.request).then((cached) => {
                const fetchPromise = fetch(event.request).then((response) => {
                    if (response.ok) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
                    }
                    return response;
                }).catch(() => cached);
                return cached || fetchPromise;
            })
        );
    } else {
        // For CDN assets, network-first with cache fallback
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    if (response.ok) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
                    }
                    return response;
                })
                .catch(() => caches.match(event.request))
        );
    }
});
