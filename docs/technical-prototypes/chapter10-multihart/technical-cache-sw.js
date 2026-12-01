// Test-only offline cache; never registered by the published course.
const cacheName = "chapter-x-prototype-evidence-v1";
const files = [
  "/shell.html", "/manifest.json", "/technical-worker.mjs",
  "/riscv_emu_rust_wasm.js", "/riscv_emu_rust_wasm_bg.wasm",
  "/normal.json", "/missing-release.json",
];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(cacheName).then(cache => cache.match(event.request))
    .then(response => response || new Response("Not cached by the isolated prototype", { status: 404 })));
});
