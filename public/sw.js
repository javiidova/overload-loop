/*
 * Service Worker de Overload: que la app ABRA aunque no haya señal.
 *
 * Estrategias:
 *  - Archivos de la app (/_next/static, /icons): "cache first". Tienen hash en
 *    el nombre, así que nunca cambian: si ya están guardados, se usan.
 *  - Páginas (navegación): "network first". Con red, siempre la versión nueva
 *    (y se guarda una copia). Sin red, la última copia de esa página; si no hay,
 *    la última de Rutina; si tampoco, un aviso simple.
 *  - Todo lo demás (Supabase, Server Actions = POST) pasa directo. El guardado
 *    sin señal de las series lo maneja la app con su cola (useSetSync).
 *  - Al ir a /login (cerrar sesión) se borran las páginas guardadas.
 */
const VERSION = "v1";
const STATIC = `overload-static-${VERSION}`;
const PAGES = `overload-pages-${VERSION}`;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([STATIC, PAGES]);
      for (const name of await caches.keys()) if (!keep.has(name)) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(req));
    return;
  }
  if (req.mode === "navigate") {
    event.respondWith(networkFirstPage(req, url));
  }
});

async function cacheFirst(req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

async function networkFirstPage(req, url) {
  const cache = await caches.open(PAGES);
  if (url.pathname.startsWith("/login")) {
    for (const key of await cache.keys()) await cache.delete(key);
  }
  try {
    const res = await fetch(req);
    // Solo guardamos páginas de la app que cargaron bien (no redirecciones al login).
    if (res.ok && !res.redirected && !url.pathname.startsWith("/login") && !url.pathname.startsWith("/auth")) {
      cache.put(url.pathname + url.search, res.clone());
      cache.put(url.pathname, res.clone());
    }
    return res;
  } catch {
    return (
      (await cache.match(url.pathname + url.search)) ||
      (await cache.match(url.pathname)) ||
      (await cache.match("/workout")) ||
      new Response(
        '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#020617;color:#e2e8f0;font-family:system-ui;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px"><div><h1 style="font-size:18px">Sin conexión</h1><p style="color:#94a3b8;font-size:14px">Abre Overload una vez con internet y después funcionará sin señal.</p></div>',
        { headers: { "Content-Type": "text/html; charset=utf-8" } },
      )
    );
  }
}
