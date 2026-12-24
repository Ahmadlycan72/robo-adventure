/* ============================================================
   ماجراجویی‌های روبو — نسخهٔ آزمایشی دو فصل — Service Worker
   پوستهٔ سبک برنامه و فصل اول در کش پوسته؛ عکس‌های هر مأموریت فصل دوم
   فقط هنگام نیاز و به‌صورت کنترل‌شده در کش رسانه بارگذاری می‌شوند.
   ============================================================ */

const SHELL_CACHE = "robo-trial-shell-v13";
const CONTENT_CACHE = "robo-trial-content-v13";
const MEDIA_CACHE = "robo-trial-media-v13";

const SHELL = [
  "./",
  "./index.html",
  "./mission1.html",
  "./assets/styles.css?v=27",
  "./assets/theme-cinematic.css?v=3",
  "./assets/season2.css?v=3",
  "./assets/s2/home.css?v=3",
  "./assets/s2/engine.css?v=1",
  "./assets/s2/engine.js?v=9",
  "./assets/s2/access.js?v=2",
  "./assets/s2/m1-audio.js?v=1",
  "./assets/app.js?v=68",
  "./assets/media.css?v=1",
  "./assets/media.js?v=1",
  "./assets/mission1.css?v=12",
  "./assets/mission1-data.js?v=9",
  "./assets/mission1.js?v=12",
  "./assets/access.js?v=6",
  "./assets/auth.js?v=5",
  "./assets/fonts/Vazirmatn.woff2",
  "./assets/robo-main-banner.webp?v=3",
  "./assets/robo-mark.webp",
  "./assets/robo-mascot.webp",
  "./assets/robo-world.webp",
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
  /* پایهٔ ثابت فصل دوم؛ عکس‌های پیامد/موفقیت/رویدادها در کش رسانه و هنگام نیاز بارگذاری می‌شوند. */
  "./assets/s2/season2-banner.webp",
  "./assets/s2/season2-home-city-map.webp",
  "./assets/s2/scene-rain-alert.webp",
  "./assets/s2/mission1-step4-prototype.webp",
  "./assets/s2/mission1-step5-safety-privacy.webp",
  "./assets/s2/mission1-step6-testing-fixing.webp",
  "./assets/s2/mission1-step7-presentation-maintenance.webp",
  "./assets/s2/robo-trained.webp",
  "./assets/s2/mash-robot.webp",
  "./assets/s2/scene-entry.webp",
  /* همهٔ تصاویر مأموریت ۱ از اولین نصب در پوسته پیش‌کش می‌شوند تا آفلاین کامل کار کند. */
  "./assets/s2/mission1-step1-problem-user.webp",
  "./assets/s2/mission1-step2-data-sensors.webp",
  "./assets/s2/mission1-step3-logic-model.webp",
  "./assets/s2/scene-awake.webp",
  "./assets/s2/event-bird.webp",
  "./assets/s2/event-child-ball.webp",
  "./assets/s2/event-cloud-shadow.webp",
  "./assets/s2/event-fog-crowd.webp",
  "./assets/s2/event-heavy-rain.webp",
  "./assets/s2/event-leaves.webp",
  "./assets/s2/event-rain-fog-crowd.webp",
  "./assets/s2/event-rain-leaves.webp",
  "./assets/s2/event-wheelchair.webp",
  "./assets/s2/consequences/consequence-01.webp",
  "./assets/s2/consequences/consequence-02.webp",
  "./assets/s2/consequences/consequence-03.webp",
  "./assets/s2/consequences/consequence-04.webp",
  "./assets/s2/consequences/consequence-05.webp",
  "./assets/s2/consequences/consequence-06.webp",
  "./assets/s2/consequences/consequence-07.webp",
  "./assets/s2/consequences/consequence-08.webp",
  "./assets/s2/consequences/consequence-09.webp",
  "./assets/s2/consequences/consequence-10.webp",
  "./assets/s2/consequences/consequence-11.webp",
  "./assets/s2/consequences/consequence-12.webp",
  "./assets/s2/success/success-01.webp",
  "./assets/s2/success/success-02.webp",
  "./assets/s2/success/success-03.webp",
  "./assets/s2/success/success-04.webp",
  "./assets/s2/success/success-05.webp",
  "./assets/s2/success/success-06.webp",
  "./assets/s2/success/success-07.webp",
  "./assets/icons/icon-maskable-512.png",
  "./manifest.webmanifest",
  "./data/episode-01.json",
  "./data/episode-02.json",
  "./data/episode-03.json",
  "./data/episode-04.json",
  "./data/episode-05.json",
  "./data/episode-06.json",
  "./data/episode-07.json",
  "./data/episode-08.json",
  "./data/episode-09.json",
  "./data/episode-10.json",
  "./data/episode-11.json",
  "./data/episode-12.json",
  "./data/episode-13.json",
  "./data/episode-14.json",
  "./data/episode-15.json",
  "./data/episode-16.json",
  "./data/episode-17.json",
  "./data/episode-18.json",
  "./data/episode-19.json",
  "./data/episode-20.json",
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
  const keep = [SHELL_CACHE, CONTENT_CACHE, MEDIA_CACHE];
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => keep.indexOf(key) === -1)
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

  /* فایل نسخه همیشه تازه از شبکه خوانده می‌شود و هرگز از کش پاسخ داده نمی‌شود. */
  if (url.pathname === "/version.json" || url.pathname.endsWith("/version.json")) {
    event.respondWith(
      fetch(new Request(request.url, { cache: "no-store" })).catch(function () {
        return new Response(JSON.stringify({ version: "0.3.5", buildId: "20261224-06", build: "2026-12-24", commit: "0000000", app: "robo-adventure" }), {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        });
      })
    );
    return;
  }

  /* صفحه‌ها: اول شبکه بدون کش HTTP، بعد کش همان صفحه */
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(SHELL_CACHE);
        try {
          const response = await fetch(new Request(request.url, { cache: "no-store" }));
          if (response && response.ok) {
            const copy = response.clone();
            cache.put(request, copy).catch(() => {});
            return response;
          }
        } catch (error) {
          /* آفلاین یا خطای شبکه */
        }
        const cached =
          (await cache.match(request, { ignoreSearch: true })) ||
          (await cache.match(url.origin + url.pathname, { ignoreSearch: true })) ||
          (await cache.match("./index.html")) ||
          (await cache.match("./"));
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

  /* عکس‌های فصل دوم: پوستهٔ ثابت از کش پوسته؛ بقیه فقط هنگام نیاز در کش رسانهٔ کنترل‌شده */
  if (/^\/assets\/s2\/.+\.(webp|png|jpe?g)$/i.test(url.pathname)) {
    event.respondWith(
      (async () => {
        const shell = await caches.open(SHELL_CACHE);
        const shellHit = await shell.match(request, { ignoreSearch: true });
        if (shellHit) return shellHit;
        const media = await caches.open(MEDIA_CACHE);
        const mediaHit = await media.match(request, { ignoreSearch: true });
        if (mediaHit) return mediaHit;
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            media.put(request, response.clone()).catch(() => {});
          }
          return response;
        } catch (error) {
          return shellHit || mediaHit || Response.error();
        }
      })()
    );
    return;
  }

  /* بقیهٔ فایل‌های پوسته: اول کش با آدرس دقیق (شامل ?v=...)، بعد شبکه و ذخیره.
     تطبیق بدون نادیده‌گرفتن query باعث می‌شود نسخهٔ تازهٔ اسکریپت‌ها هرگز با فایل قدیمی هم‌نام عوض نشود. */
  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const cached = await cache.match(request);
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
