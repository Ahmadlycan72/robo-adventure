/* ============================================================
   ماجراجویی‌های روبو — Service Worker
   پوستهٔ برنامه و محتوای خوانده‌شده را برای مطالعهٔ آفلاین نگه می‌دارد.
   ============================================================ */

const SHELL_CACHE = "robo-shell-v58";
const CONTENT_CACHE = "robo-content-v45";

const SHELL = [
  "./",
  "./index.html",
  "./assets/styles.css?v=26",
  "./assets/theme-cinematic.css?v=2",
  "./assets/app.js?v=57",
   "./assets/access.js?v=5",
   "./assets/auth.js?v=5",
  "./assets/fonts/Vazirmatn.woff2",
  "./assets/robo-main-banner.webp?v=3",
  "./assets/badges/badge-conqueror.webp",
  "./assets/badges/badge-map-reader.webp",
  "./assets/badges/badge-traveler.webp",
  "./assets/badges/badge-newcomer.webp",
  "./assets/badges/path-01.webp",
  "./assets/badges/path-02.webp",
  "./assets/badges/path-03.webp",
  "./assets/badges/path-04.webp",
  "./assets/badges/path-05.webp",
  "./assets/badges/path-06.webp",
  "./assets/badges/path-07.webp",
  "./assets/badges/path-08.webp",
  "./assets/badges/path-09.webp",
  "./assets/badges/path-10.webp",
  "./assets/badges/path-11.webp",
  "./assets/badges/path-12.webp",
  "./assets/robo-mark.webp",
  "./assets/robo-mascot.webp",
  "./assets/robo-world.webp",
  "./assets/sections/section-daily.webp",
  "./assets/sections/section-labs.webp",
  "./assets/sections/section-workshop.webp",
  "./assets/sections/section-badges.webp",
  "./assets/sections/section-progress.webp",
  "./assets/sections/section-about.webp",
  "./assets/sections/section-parents.webp",
  "./assets/labs/nature1.webp",
  "./assets/labs/nature2.webp",
  "./assets/labs/nature3.webp",
  "./assets/labs/nature4.webp",
  "./assets/labs/tech1.webp",
  "./assets/labs/tech2.webp",
  "./assets/labs/tech3.webp",
  "./assets/labs/tech4.webp",
  "./assets/labs/poster.webp",
  "./assets/labs/news.webp",
  "./assets/labs/privacy.webp",
  "./assets/labs/agent.webp",
  "./assets/labs/test.webp",
  "./assets/workshop/ws-nature1.webp",
  "./assets/workshop/ws-nature2.webp",
  "./assets/workshop/ws-nature3.webp",
  "./assets/workshop/ws-nature4.webp",
  "./assets/workshop/ws-tech1.webp",
  "./assets/workshop/ws-tech2.webp",
  "./assets/workshop/ws-tech3.webp",
  "./assets/workshop/ws-tech4.webp",
  "./assets/workshop/ws-test1.webp",
  "./assets/workshop/ws-test2.webp",
  "./assets/workshop/ws-test3.webp",
  "./assets/workshop/ws-test4.webp",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./manifest.webmanifest",
  "./data/episode-01.json",
   "./data/episode-02.json",
   "./data/episode-03.json",
   "./data/episode-04.json",
   "./data/episode-05.json",
   "./data/episode-06.json", "./data/episode-07.json", "./data/episode-08.json", "./data/episode-09.json", "./data/episode-10.json", "./data/episode-11.json", "./data/episode-12.json", "./data/episode-13.json", "./data/episode-14.json", "./data/episode-15.json", "./data/episode-16.json", "./data/episode-17.json", "./data/episode-18.json", "./data/episode-19.json", "./data/episode-20.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== CONTENT_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  /* صفحه‌ها: اول شبکه، بعد کش */
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put("./index.html", copy)).catch(() => {});
            return response;
          }
        } catch (error) {
          /* آفلاین یا خطای شبکه */
        }
        const cache = await caches.open(SHELL_CACHE);
        const cached = (await cache.match("./index.html")) || (await cache.match("./"));
        return cached || Response.error();
      })()
    );
    return;
  }

  /* فایل‌های داده: اول شبکه (تازه)، بعد کش */
  if (/\/data\/episode-\d+\.json$/.test(url.pathname)) {
    const fileName = url.pathname.split("/").pop();
    const cacheKey = "./data/" + fileName;
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(new Request(request.url, { cache: "no-store" }));
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(cacheKey, copy)).catch(() => {});
            return response;
          }
        } catch (error) {
          /* آفلاین یا خطای شبکه */
        }
        const cache = await caches.open(SHELL_CACHE);
        const cached =
          (await cache.match(request, { ignoreSearch: true })) ||
          (await cache.match(cacheKey));
        return cached || Response.error();
      })()
    );
    return;
  }

  /* تصویر قسمت‌ها: اول کش محتوا، بعد شبکه و ذخیره در کش محتوا */
  if (url.pathname.indexOf("/assets/episodes/") !== -1) {
    event.respondWith(
      caches.open(CONTENT_CACHE).then(async (cache) => {
        const cached = await cache.match(request, { ignoreSearch: true });
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            cache.put(request, response.clone()).catch(() => {});
          }
          return response;
        } catch (error) {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  /* بقیهٔ فایل‌های پوسته: اول کش، بعد شبکه */
  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch (error) {
        return Response.error();
      }
    })
  );
});
