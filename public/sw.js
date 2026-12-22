// Keeps the maker's pages on the phone, so they open in a village with no signal.
// Data is never cached here: passports wait in IndexedDB (components/outbox.ts).
const CACHE = "hunar-1";
const SHELL = ["/", "/new", "/mine", "/find"];
// Served from the phone first: change CACHE when any of these change.
const EXTRA = ["/manifest.webmanifest", "/icon.svg", "/icon-192.png", "/icon-512.png", "/maskable.png"];
const KEEP = /^\/(?:new|mine|find|p\/[A-Z0-9-]+)?$/; // pages worth keeping a copy of
const ASSET = /(?:\/_next\/)?static\/(?:chunks|css|media)\/[\w\-.~%/]+?\.(?:js|css|woff2?|png|svg)/g;
const WAIT = 4000; // on a crawling network, show the kept copy instead of a blank screen

const assetsIn = (text) => [...new Set([...text.matchAll(ASSET)].map(([m]) => "/_next/" + m.replace(/^\/?(?:_next\/)?/, "")))];

async function store(cache, url) {
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) throw new Error(url);
  await cache.put(url, res.clone());
  return res;
}

async function fill() {
  const cache = await caches.open(CACHE);
  const pages = await Promise.allSettled(SHELL.map((p) => store(cache, p).then((r) => r.text())));
  const files = assetsIn(pages.map((p) => (p.status === "fulfilled" ? p.value : "")).join("\n"));
  // Fonts are named inside the stylesheets, relative to them ("../media/…").
  const sheets = await Promise.allSettled(files.filter((f) => f.endsWith(".css")).map((f) => store(cache, f).then((r) => r.text()).then((css) =>
    [...css.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map(([, u]) => new URL(u, location.origin + f)).filter((u) => u.origin === location.origin).map((u) => u.pathname))));
  const fonts = sheets.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
  await Promise.allSettled([...files, ...fonts, ...EXTRA].map((f) => caches.match(f).then((hit) => hit || store(cache, f))));
}

self.addEventListener("install", (e) => {
  e.waitUntil(fill());
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const OFFLINE = `<!doctype html><html lang="hi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>नेटवर्क नहीं है</title><body style="font:18px/1.5 system-ui,sans-serif;background:#f1f4ef;color:#10231d;padding:2rem;max-width:32rem;margin:auto">
<h1 style="color:#0d3a2f">नेटवर्क नहीं है</h1><p>यह पेज नेटवर्क आने पर खुलेगा। बिना नेटवर्क के आप नया पासपोर्ट बना सकते हैं।</p>
<p lang="en">No connection. This page will open when you are back online. You can still make a new passport.</p>
<p><a href="/new" style="color:#0d3a2f;font-weight:700">नया पासपोर्ट / New passport</a> · <a href="/mine" style="color:#0d3a2f;font-weight:700">मेरा सामान / My work</a></p></body></html>`;

async function page(request, path) {
  const cache = await caches.open(CACHE);
  const live = fetch(request).then((res) => {
    if (res.ok && KEEP.test(path)) void cache.put(path, res.clone());
    return res;
  });
  const kept = await cache.match(path);
  if (!kept) {
    return live.catch(() => new Response(OFFLINE, { headers: { "content-type": "text/html; charset=utf-8" } }));
  }
  const slow = new Promise((done) => setTimeout(() => done(kept), WAIT));
  return Promise.race([live.catch(() => kept), slow]);
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  if (request.mode === "navigate") {
    e.respondWith(page(request, url.pathname));
    return;
  }
  // Built files never change under the same name.
  if (url.pathname.startsWith("/_next/static/") || EXTRA.includes(url.pathname)) {
    e.respondWith(caches.match(request).then((hit) => hit || caches.open(CACHE).then((c) => store(c, request.url))));
  }
});
