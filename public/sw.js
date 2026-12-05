// Loot Table's service worker. It's what lets Chrome install the site as a real app (no browser bar).
// It caches nothing: every page and file still comes fresh from the server, so updates show straight away
// and a Cloudflare sign-in redirect works as normal. It only steps in when the phone is offline.
const OFFLINE = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#121317">
<title>Offline · Loot Table</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#121317;color:#e8e6e3;
font:16px/1.5 Inter,system-ui,sans-serif;text-align:center}main{width:min(320px,88vw)}h1{font-size:1.3rem;margin:0 0 .4rem}
p{color:#8d8a85;margin:0 0 1.2rem}button{padding:.7rem 1.4rem;border:1px solid #d9a441;border-radius:10px;
background:transparent;color:#d9a441;font:inherit;font-weight:600;cursor:pointer}</style></head>
<body><main><h1>You're offline</h1><p>Loot Table needs a connection to load your list.</p>
<button onclick="location.reload()">Try again</button></main></body></html>`;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return; // everything but page loads: the browser handles it
  event.respondWith(
    fetch(event.request).catch(
      () => new Response(OFFLINE, { status: 503, headers: { "content-type": "text/html; charset=utf-8" } }),
    ),
  );
});
