const CACHE_NAME = "inclusion-sketch-v2";
const LOCALES = ["fr", "mg", "en"];
const LOGOS = [
  "/logos/red-shalk.svg",
  "/logos/in-charge-madagascar.svg",
  "/logos/jci-antananarivo.svg",
];
const HERO_ASSETS = ["/images/inclusion-footer.webp"];
const AUDIO = [];

async function cachePage(cache, path) {
  const response = await fetch(path, { cache: "reload" });
  if (!response.ok) throw new Error(`Could not precache ${path}: ${response.status}`);
  await cache.put(path, response.clone());

  const html = await response.text();
  const staticPaths = new Set(
    Array.from(html.matchAll(/(?:src|href)=["']([^"']*\/_next\/static\/[^"']+)["']/g), (match) => match[1]),
  );
  const stylesheets = Array.from(staticPaths).filter((assetPath) => assetPath.endsWith(".css"));

  for (const assetPath of staticPaths) {
    const asset = await fetch(assetPath, { cache: "reload" });
    if (!asset.ok) throw new Error(`Could not precache ${assetPath}: ${asset.status}`);
    await cache.put(assetPath, asset.clone());

    if (stylesheets.includes(assetPath)) {
      const css = await asset.text();
      const fonts = Array.from(css.matchAll(/url\(["']?(\/_next\/static\/media\/[^)"']+)/g), (match) => match[1]);
      for (const fontPath of fonts) {
        const font = await fetch(fontPath, { cache: "reload" });
        if (!font.ok) throw new Error(`Could not precache ${fontPath}: ${font.status}`);
        await cache.put(fontPath, font);
      }
    }
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll([...LOGOS, ...HERO_ASSETS, ...AUDIO]);
      await cachePage(cache, "/");
      for (const locale of LOCALES) await cachePage(cache, `/${locale}/sketch`);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.filter((name) => name.startsWith("inclusion-sketch-") && name !== CACHE_NAME).map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  const route = url.pathname === "/" || /^\/(fr|mg|en)\/sketch\/?$/.test(url.pathname);
  const asset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/logos/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname.startsWith("/audio/inclusion-hero/");
  if (!route && !asset) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreSearch: route });
      if (cached) return cached;

      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })(),
  );
});
