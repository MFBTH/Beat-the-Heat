// Beat the Heat - PWA Service Worker
// Version 2: Faster startup and offline caching

const CACHE_NAME = "beat-the-heat-v2";

const APP_FILES = [
    "./",
    "./index.html",
    "./manifest.webmanifest",
    "./icons/icon-192.png",
    "./icons/icon-512.png"
];

// Install and cache application files
self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(APP_FILES))
            .then(() => self.skipWaiting())
    );
});

// Remove outdated caches
self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(names => {
            return Promise.all(
                names
                    .filter(name =>
                        name.startsWith("beat-the-heat-") &&
                        name !== CACHE_NAME
                    )
                    .map(name => caches.delete(name))
            );
        }).then(() => self.clients.claim())
    );
});

// Load application from cache first
self.addEventListener("fetch", event => {

    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    // Only handle files from this website
    if (url.origin !== self.location.origin) return;

    if (request.mode === "navigate") {

        event.respondWith(
            caches.open(CACHE_NAME).then(async cache => {

                const cached = await cache.match("./index.html");

                // Update cache in background
                const update = fetch(request)
                    .then(response => {
                        if (response.ok) {
                            event.waitUntil(
                                cache.put(
                                    "./index.html",
                                    response.clone()
                                )
                            );
                        }

                        return response;
                    });

                // Start immediately from cache
                if (cached) {
                    event.waitUntil(update.catch(() => {}));
                    return cached;
                }

                // First launch without cache
                try {
                    return await update;
                } catch {
                    return Response.error();
                }

            })
        );

        return;
    }

    // Cache-first for other local files
    event.respondWith(
        caches.match(request).then(cached => {

            if (cached) return cached;

            return fetch(request);
        })
    );

});
