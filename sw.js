/* Service worker d'Ardoise : l'application fonctionne hors ligne une fois chargée. */
const VERSION = "1796755804468";
const FILES = ["./","manifest.webmanifest","assets/index-E1A5moru.js","assets/compute-engine-CXUdF9Cn.js","assets/html2canvas-C-4sI-JP.js","assets/index.es-DWwVaxjH.js","assets/pdf-B6WRkujM.js","assets/pdf.worker.min-BPK52Uye.js","assets/purify.es-B_dfWLHp.js","assets/atkinson-hyperlegible-next-latin-400-italic-C-uEjDrs.woff","assets/atkinson-hyperlegible-next-latin-400-italic-DZBmTazM.woff2","assets/atkinson-hyperlegible-next-latin-400-normal-DPp7N0cD.woff","assets/atkinson-hyperlegible-next-latin-400-normal-FfmJh7DR.woff2","assets/atkinson-hyperlegible-next-latin-700-italic-ByvmSGPy.woff2","assets/atkinson-hyperlegible-next-latin-700-italic-DbbrSpud.woff","assets/atkinson-hyperlegible-next-latin-700-normal-C2qZD_Q9.woff","assets/atkinson-hyperlegible-next-latin-700-normal-Dpiyiu63.woff2","assets/index-AXzRfaiO.css","assets/pdf.worker.min-CIqJB0yW.mjs","mathlive-fonts/KaTeX_AMS-Regular.woff2","mathlive-fonts/KaTeX_Caligraphic-Bold.woff2","mathlive-fonts/KaTeX_Caligraphic-Regular.woff2","mathlive-fonts/KaTeX_Fraktur-Bold.woff2","mathlive-fonts/KaTeX_Fraktur-Regular.woff2","mathlive-fonts/KaTeX_Main-Bold.woff2","mathlive-fonts/KaTeX_Main-BoldItalic.woff2","mathlive-fonts/KaTeX_Main-Italic.woff2","mathlive-fonts/KaTeX_Main-Regular.woff2","mathlive-fonts/KaTeX_Math-BoldItalic.woff2","mathlive-fonts/KaTeX_Math-Italic.woff2","mathlive-fonts/KaTeX_SansSerif-Bold.woff2","mathlive-fonts/KaTeX_SansSerif-Italic.woff2","mathlive-fonts/KaTeX_SansSerif-Regular.woff2","mathlive-fonts/KaTeX_Script-Regular.woff2","mathlive-fonts/KaTeX_Size1-Regular.woff2","mathlive-fonts/KaTeX_Size2-Regular.woff2","mathlive-fonts/KaTeX_Size3-Regular.woff2","mathlive-fonts/KaTeX_Size4-Regular.woff2","mathlive-fonts/KaTeX_Typewriter-Regular.woff2","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/icon-maskable.svg","icons/icon.svg"];
const CACHE = `ardoise-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // fichier par fichier : un échec isolé ne bloque pas l'installation
      await Promise.all(FILES.map((f) => cache.add(new Request(f, { cache: 'reload' })).catch(() => undefined)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('ardoise-') && k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Pages : le réseau d'abord (mises à jour), le cache sinon.
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          const cache = await caches.open(CACHE);
          cache.put('./', res.clone()).catch(() => undefined);
          return res;
        } catch {
          return (await caches.match('./')) || (await caches.match(req)) || Response.error();
        }
      })(),
    );
    return;
  }

  // Fichiers de l'application : le cache d'abord, puis le réseau (et on garde une copie).
  event.respondWith(
    (async () => {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') {
        const cache = await caches.open(CACHE);
        cache.put(req, res.clone()).catch(() => undefined);
      }
      return res;
    })(),
  );
});
