"use strict";

const prefix = "bonjour-de-reims-notebook-";
const version = prefix + "v1";
const home = self.registration.scope;
const assets = ["manifest.webmanifest", "icon-192.png", "icon-512.png"].map(path => new URL(path, home).href);
const pages = [home, new URL("index.html", home).href];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll([home, ...assets].map(url => new Request(url, {cache:"reload"})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

// The notebook embeds the entire deck and audio. Never cache unrelated GitHub Pages paths.
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  url.hash = "";
  const page = event.request.mode === "navigate" && pages.includes(url.href);
  if (!page && !assets.includes(url.href)) return;
  const key = page ? home : url.href;
  event.respondWith((async () => {
    try {
      const response = await fetch(event.request, {cache:"no-cache"});
      if (!response.ok || response.redirected) throw new Error("Offline");
      try {
        const cache = await caches.open(version);
        await cache.put(key, response.clone());
      } catch { /* A full cache must not prevent online navigation. */ }
      return response;
    } catch {
      return (await caches.match(key, {cacheName:version})) || Response.error();
    }
  })());
});
