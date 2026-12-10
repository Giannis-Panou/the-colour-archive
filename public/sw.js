// The Colour Archive service worker: lets the installed app open without a connection.
//
// - Pages: network first, so a new release shows up straight away; offline, the last copy opens.
// - Built files (/assets/…): their names change with every release, so a cached copy is always right.
// - Other files on this site and Google Fonts: served from the cache, then refreshed in the background.
// - Supabase (accounts, synced data, photos) is never cached: it always goes to the network.
//
// Signed out, the archive lives in this browser, so the whole app works offline. Signed in, it
// opens offline but needs a connection to load your account.

// Change the number to make every device drop its stored copies and start again.
const CACHE = "colour-archive-v1";
// The least the app needs to open offline, stored as soon as it's installed.
const SHELL = ["/", "/manifest.webmanifest", "/favicon.svg", "/theme.js", "/icons/icon-192.png"];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

// Runs once per new version. skipWaiting: take over now, not after every tab is closed.
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

// Clears out copies left by older versions.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// The newest page if there's a connection, otherwise the stored one.
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    // Every page is the same app, so one copy of it serves all of them offline.
    if (response.ok) await cache.put("/", response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match("/");
    if (cached) return cached;
    throw error;
  }
}

// The stored copy if there is one; otherwise fetch it and store it.
async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

// The stored copy at once, for speed, while a fresh one is fetched for next time.
async function staleWhileRevalidate(request, event) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const refresh = fetch(request).then(async (response) => {
    // Responses from Google Fonts can be "opaque": usable, but their status is hidden from us.
    if (response.ok || response.type === "opaque") await cache.put(request, response.clone());
    return response;
  });
  if (cached) {
    event.waitUntil(refresh.catch(() => undefined));
    return cached;
  }
  return refresh;
}

// Every request the page makes passes through here. Only GETs: anything that saves data is left alone.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (request.mode === "navigate") event.respondWith(networkFirst(request));
    else if (url.pathname.startsWith("/assets/")) event.respondWith(cacheFirst(request));
    else event.respondWith(staleWhileRevalidate(request, event));
    return;
  }
  if (FONT_HOSTS.includes(url.hostname)) event.respondWith(staleWhileRevalidate(request, event));
  // Anything else (Supabase) is left to the browser.
});
