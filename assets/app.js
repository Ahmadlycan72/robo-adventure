/* ============================================================
   ماجراجویی‌های روبو — منطق برنامه
   بدون تبلیغ، بدون چت و کامنت، بدون لینک بیرونی
   ============================================================ */

(function () {
  "use strict";

  const APP_VERSION = "0.3.4";
  const APP_BUILD = "2026-12-24";
  const APP_BUILD_ID = "20261224-05";
  const APP_COMMIT = "c9c2720";
  window.ROBO_APP_VERSION = APP_VERSION;
  window.ROBO_APP_BUILD_ID = APP_BUILD_ID;
  window.ROBO_APP_COMMIT = APP_COMMIT;
  let networkVersion = null;
  function appVersionText(v) {
    const info = v || networkVersion || {};
    const version = String(info.version || APP_VERSION);
    const build = String(info.build || APP_BUILD);
    const buildId = String(info.buildId || APP_BUILD_ID);
    const commit = String(info.commit || APP_COMMIT).slice(0, 12);
    return `نسخهٔ ${toFa(version)} · ساخت ${toFa(build)} · شناسهٔ ساخت ${toFa(buildId)} · کامیت ${commit}`;
  }
  function updateVersionDisplays() {
    document.querySelectorAll("[data-app-version]").forEach((el) => {
      el.textContent = appVersionText();
    });
  }
  function syncVersionFromNetwork() {
    if (typeof fetch !== "function") return;
    try {
      fetch("version.json?ts=" + Date.now(), { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((v) => {
          if (v && v.version) {
            networkVersion = v;
            updateVersionDisplays();
          }
        })
        .catch(() => {});
    } catch (error) {
      /* بی‌صدا: نمایش ثابت نسخه کافی است */
    }
  }
  const BOOK_URLS = ["data/episode-01.json", "data/episode-02.json","data/episode-03.json", "data/episode-04.json","data/episode-05.json","data/episode-06.json", "data/episode-07.json", "data/episode-08.json", "data/episode-09.json", "data/episode-10.json", "data/episode-11.json", "data/episode-12.json", "data/episode-13.json", "data/episode-14.json", "data/episode-15.json", "data/episode-16.json", "data/episode-17.json", "data/episode-18.json", "data/episode-19.json", "data/episode-20.json"];
  const CONTENT_CACHE = "robo-content-v45";
  const KEYS = {
    read: "robo:read",
    level: "robo:level",
    offline: "robo:offline",
    data: "robo:data-cache",
    bookCache: "robo:book-cache:",
    legacyBook: "robo:book-cache",
    bookProgress: "robo:book-progress",
    completed: "robo:reached-last-page:v1",
    review: "robo:review-mode:v2",
    parent: "robo:parent-unlocked",
    examAttempt: "robo:season1-exam-attempt:v1",
    examBadge: "robo:season1-exam-badge:v1",
    dailyGoal: "robo:daily-goal:v1",
    labDone: "robo:lab-cat-dog-done:v1",
    labsDone: "robo:labs-done:v1",
    plan: "robo:plan20:v1",
    builder: "robo:builder:v1",
    dailyTimer: "robo:daily-timer:v1",
    pathBadges: "robo:path-badges:v1",
    s2Mission: "robo:s2:m1:tower:v2",
    s2Products: "robo:s2:products:v1",
  };

  const view = document.getElementById("view");
  const toastEl = document.getElementById("toast");
  const modalEl = document.getElementById("modal");
  const modalTitle = document.getElementById("modal-title");
  const modalText = document.getElementById("modal-text");
  const modalConfirm = document.getElementById("modal-confirm");
  const offlinePill = document.getElementById("offline-pill");
  const offlineBanner = document.getElementById("offline-banner");

  const ICONS = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l1.9 5.3 5.3 1.9-5.3 1.9L12 17l-1.9-5.4L4.8 9.7l5.3-1.9z"/><path d="M18.5 15l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z" opacity=".8"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5a5.5 5.5 0 0 1 3.2 10c-.5.4-.7.9-.7 1.5H9.5c0-.6-.2-1.1-.7-1.5A5.5 5.5 0 0 1 12 3.5z"/><path d="M9.8 18h4.4M10.6 20.5h2.8"/></svg>',
    challenge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.2 1 5.9L12 17l-5.2 2.8 1-5.9-4.3-4.2 5.9-.9z"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v10.5"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19.5h14"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 5 7.5 4.6 4.5 5.2v13c3-.6 5.5-.2 7.5 1.3 2-1.5 4.5-1.9 7.5-1.3v-13c-3-.6-5.5-.2-7.5 1.3z"/><path d="M12 6.5v13"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 2.8v5.5c0 4.2-2.8 7.5-7 9.7-4.2-2.2-7-5.5-7-9.7V5.8z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.5" r="1.3" fill="currentColor" stroke="none"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 19.5h15"/><path d="M7 16v-4M12 16V7M17 16v-6.5"/></svg>',
    exit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4.5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h4"/><path d="M14.5 8l4 4-4 4M18.5 12H9.5"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 11.2 12 4l8.5 7.2"/><path d="M5.8 9.8V20h12.4V9.8"/></svg>',
  };

  const state = {
    data: null,
    series: {},
    episodes: [],
    read: new Set(safeArray(readJSON(KEYS.read, []))),
    completed: new Set(safeArray(readJSON(KEYS.completed, []))),
    reviewMode: detectReviewMode(),
    offline: new Set(safeArray(readJSON(KEYS.offline, []))),
    level: readJSON(KEYS.level, "1") === "2" ? "2" : "1",
    filter: "all",
    parentUnlocked: sessionGet(KEYS.parent) === "1",
    gate: { a: 0, b: 0, answer: 0 },
    modalConfirm: null,
    toastTimer: null,
    loading: true,
    error: null,
    book: null,
    exam: null,
    examOwner: null,
  };

  /* ---------- ابزارها ---------- */

  function safeArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      /* حافظه در دسترس نیست */
    }
  }

  function sessionGet(key) {
    try {
      return sessionStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function sessionSet(key, value) {
    try {
      sessionStorage.setItem(key, value);
    } catch (error) {
      /* نادیده بگیر */
    }
  }

  function sessionRemove(key) {
    try {
      sessionStorage.removeItem(key);
    } catch (error) {
      /* نادیده بگیر */
    }
  }

  const esc = (value = "") =>
    String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[char]));

  function toFa(value = "") {
    return String(value).replace(/[0-9]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
  }

  function mediaLoaderHTML() {
    return `<span class="media-loader" aria-hidden="true"><span class="media-spinner"></span><span class="media-loader__text">در حال بارگذاری تصویر…</span></span>`;
  }

  function mediaErrorHTML() {
    return `<span class="media-error" role="status"><span>تصویر بارگذاری نشد. اتصال اینترنت را بررسی کن.</span><span class="media-retry" role="button" tabindex="0" data-media-retry hidden>تلاش دوباره</span></span>`;
  }

  function mediaPreload(urls, options) {
    const media = window.RoboMedia;
    if (!media || typeof media.preloadWhenIdle !== "function") return;
    try { media.preloadWhenIdle(urls, options || { delay: 120 }); } catch (error) { /* پیش‌بارگذاری اختیاری است */ }
  }

  function parseNumber(value) {
    const latin = String(value || "")
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
    const digits = latin.replace(/[^0-9]/g, "");
    return digits ? parseInt(digits, 10) : NaN;
  }

  function normalizeEpisodeId(value) {
    let raw = String(value || "").trim();
    try {
      raw = decodeURIComponent(raw);
    } catch (error) {
      /* نادیده بگیر */
    }
    raw = raw.replace(/^#\/?/, "").replace(/^episode\//i, "").replace(/^episode[-_]/i, "").replace(/^ep[-_]?/i, "");
    raw = raw.replace(/\.json$/i, "");
    const digits = raw.replace(/[^0-9]/g, "");
    if (!digits) return "";
    const number = parseInt(digits, 10);
    if (!Number.isFinite(number) || number < 1) return "";
    return "ep" + String(number).padStart(2, "0");
  }

  function getEpisode(id) {
    const canonical = normalizeEpisodeId(id) || String(id || "");
    return state.episodes.find((episode) => episode.id === canonical) || null;
  }

  function getPrevEpisode(episode) {
    const index = state.episodes.findIndex((item) => item.id === episode.id);
    return index > 0 ? state.episodes[index - 1] : null;
  }

  function getNextEpisode(episode) {
    const index = state.episodes.findIndex((item) => item.id === episode.id);
    return index >= 0 && index < state.episodes.length - 1 ? state.episodes[index + 1] : null;
  }

  function getPlannedTotal() {
    const planned = Number(state.series && state.series.totalEpisodes);
    return planned > 0 ? planned : state.episodes.length || 20;
  }

  function episodeImages(episode) {
    if (Array.isArray(episode.images) && episode.images.length) return episode.images.filter(Boolean);
    return episode.image ? [episode.image] : [];
  }

  function getBookProgressMap() {
    const map = readJSON(KEYS.bookProgress, {});
    return map && typeof map === "object" && !Array.isArray(map) ? map : {};
  }

  function getSavedBookPage(episode) {
    const pages = Array.isArray(episode.pages) ? episode.pages : [];
    const map = getBookProgressMap();
    const saved = Number(map[episode.id]);
    if (!Number.isFinite(saved)) return 1;
    return Math.min(Math.max(1, Math.floor(saved)), pages.length || 1);
  }

  function saveBookPage(episode, page) {
    const map = getBookProgressMap();
    map[episode.id] = page;
    writeJSON(KEYS.bookProgress, map);
  }

  /* ---------- قانون پله‌پله: قسمت بعدی فقط با رسیدن به صفحهٔ آخر قسمت قبلی باز می‌شود ---------- */

  /* حالت بررسی احمد (قدم اول امنیت، ۲۰۲۶-۱۲-۱۹): ?review=1 دیگر هیچ اثری ندارد.
     ورود فقط با کد مخصوص احمد در پارامتر ?review=<code> ممکن است؛ خود کد در
     فایل‌ها نیست و فقط هش SHA-256 آن اینجا ذخیره شده است. کد درست فقط در
     sessionStorage همان نشست مرورگر می‌ماند و در هر بارگذاری دوباره با هش
     سنجیده می‌شود؛ ?review=0 حالت بررسی را می‌بندد. پارامتر review بعد از
     خواندن از نشانی پاک می‌شود تا کد در آدرس نماند. */
  const REVIEW_CODE_HASH = "8832d32c9d772c7749e540871abd89df60acad315ffbc71b1a1b474545d3bcc9";

  function sha256Hex(input) {
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    const bytes = new TextEncoder().encode(String(input));
    const bitLength = bytes.length * 8;
    const paddedLength = (((bytes.length + 9 + 63) >> 6) << 6);
    const padded = new Uint8Array(paddedLength);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(paddedLength - 4, bitLength >>> 0);
    view.setUint32(paddedLength - 8, Math.floor(bitLength / 4294967296));
    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);
    const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;
    for (let chunk = 0; chunk < paddedLength; chunk += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(chunk + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
        const s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const s1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        const ch = ((e & f) ^ (~e & g)) >>> 0;
        const temp1 = (h + s1 + ch + K[i] + w[i]) >>> 0;
        const s0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        const temp2 = (s0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7]
      .map((value) => value.toString(16).padStart(8, "0"))
      .join("");
  }

  function isValidReviewCode(code) {
    return typeof code === "string" && code.length > 0 && sha256Hex(code) === REVIEW_CODE_HASH;
  }

  function cleanReviewParam() {
    try {
      const url = new URL(window.location.href);
      let changed = false;
      if (url.searchParams.has("review")) {
        url.searchParams.delete("review");
        changed = true;
      }
      if (/[?&]review=/.test(url.hash)) {
        url.hash = url.hash.replace(/([?&])review=[^&#]*&?/g, "$1").replace(/[?&]$/, "");
        changed = true;
      }
      if (changed) window.history.replaceState(null, "", url.toString());
    } catch (error) {
      /* نادیده بگیر */
    }
  }

  function detectReviewMode() {
    try {
      const sources = [window.location.search || "", window.location.hash || ""];
      for (const source of sources) {
        const match = source.match(/[?&]review=([^&#]*)/);
        if (match) {
          let value = match[1];
          try { value = decodeURIComponent(value); } catch (error) { /* همان مقدار خام */ }
          cleanReviewParam();
          if (value === "0") {
            sessionRemove(KEYS.review);
            return false;
          }
          if (isValidReviewCode(value)) {
            sessionSet(KEYS.review, value);
            return true;
          }
          /* کد غلط (از جمله ?review=1) حالت بررسی را باز نمی‌کند و نشست قبلی را هم می‌بندد. */
          sessionRemove(KEYS.review);
          return false;
        }
      }
    } catch (error) {
      /* نادیده بگیر */
    }
    const saved = sessionGet(KEYS.review);
    if (isValidReviewCode(saved)) return true;
    if (saved !== null) sessionRemove(KEYS.review);
    return false;
  }

  function episodeNumber(episode) {
    const number = Number(episode && episode.number);
    if (Number.isFinite(number) && number >= 1) return Math.floor(number);
    const digits = String((episode && episode.id) || "").replace(/[^0-9]/g, "");
    return digits ? parseInt(digits, 10) : 0;
  }

  /* رسیدن به صفحهٔ آخر در کلید جدا و ماندگار ثبت می‌شود؛ چون «خوانده‌شده» فقط
     بعد از دکمهٔ پایان ثبت می‌شد و bookProgress با برگشت/شروع دوباره کم می‌شود.
     برای کاربرهای قبلی، خوانده‌شدن یا ماندن روی صفحهٔ آخر هم رسیدن حساب می‌شود. */
  function hasReachedLastPage(episode) {
    if (!episode) return false;
    if (state.completed.has(episode.id) || state.read.has(episode.id)) return true;
    const total = Array.isArray(episode.pages) && episode.pages.length ? episode.pages.length : 10;
    const saved = Number(getBookProgressMap()[episode.id]);
    return Number.isFinite(saved) && saved >= total;
  }

  function markReachedLastPage(episode, options = {}) {
    if (!episode) return false;
    const already = state.completed.has(episode.id) || state.read.has(episode.id);
    if (!state.completed.has(episode.id)) {
      state.completed.add(episode.id);
      writeJSON(KEYS.completed, [...state.completed]);
    }
    if (!already) {
      if (!state.reviewMode) recordPlanEpisode(episode);
      const next = getNextEpisode(episode);
      const timerStarted = startDailyTimer(episode, next);
      if (options.notify) {
        if (next && episodeLockReason(next) === "purchase") {
          showToast("آفرین! قسمت‌های رایگان را تمام کردی؛ ادامه با خرید فصل باز می‌شود 🔒");
        } else if (next && timerStarted) {
          showToast(`آفرین! قسمت امروز تمام شد؛ قسمت ${toFa(next.number)} بعد از ۲۴ ساعت باز می‌شود ⏳`);
        } else if (next && episodeLockReason(next) === "timer") {
          showToast(`آفرین! قسمت امروز تمام شد؛ قسمت ${toFa(next.number)} بعد از پایان تایمر روزانه باز می‌شود ⏳`);
        } else if (next) {
          showToast(`آفرین! قسمت ${toFa(next.number)} باز شد 🔓`);
        }
      }
    }
    return !already;
  }

  /* سه لایهٔ جدا از هم‌اند:
     ۱) قفل خرید (access.js): قسمت ۳ به بعد برای کاربری که فصل را نخریده؛
        قسمت‌های ۱ و ۲ رایگان‌اند. فعلاً FREE_EPISODE_MAX=999 و غیرفعال است.
     ۲) قانون پله‌پله: برای خریدار فصل (و در قسمت‌های رایگان برای همه)؛
        رسیدن به صفحهٔ آخر قسمت N قسمت N+1 را از نظر ترتیب باز می‌کند.
     ۳) تایمر روزانه (احمد، ۲۰۲۶-۱۲-۲۰): روزی فقط یک قسمت تازه؛ با تمام‌کردن
        قسمت، تایمر ۲۴ ساعته شروع می‌شود و قسمت بعدی فقط بعد از پایان آن باز
        می‌شود. بازخوانی قسمت‌های خوانده‌شده همیشه آزاد است و تایمر شامل آن
        نمی‌شود. اولویت نمایش: خرید، بعد پله‌پله، بعد تایمر. حالت بررسی احمد
        با کد مخصوص هر سه را باز می‌کند و تایمر هم در آن شروع نمی‌شود. */
  const DAILY_TIMER_MS = 24 * 60 * 60 * 1000;

  function readDailyTimer() {
    const saved = readJSON(KEYS.dailyTimer, null);
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return null;
    const unlockAt = Number(saved.unlockAt);
    const startedAt = Number(saved.startedAt);
    if (!saved.nextEpisodeId || !Number.isFinite(unlockAt) || !Number.isFinite(startedAt)) return null;
    return { episodeId: saved.episodeId || "", nextEpisodeId: String(saved.nextEpisodeId), startedAt, unlockAt };
  }

  function clearDailyTimer() {
    try { localStorage.removeItem(KEYS.dailyTimer); } catch (error) { /* نادیده بگیر */ }
  }

  /* تایمر فعال فقط وقتی است که قسمت هدف هنوز خوانده نشده و زمانش نرسیده باشد؛
     رکورد کهنه (قسمت هدف خوانده‌شده یا زمان گذشته) پاک می‌شود. */
  function activeDailyTimer() {
    const timer = readDailyTimer();
    if (!timer) return null;
    const target = getEpisode(timer.nextEpisodeId);
    if (target && (state.completed.has(target.id) || state.read.has(target.id))) {
      clearDailyTimer();
      return null;
    }
    if (Date.now() >= timer.unlockAt) {
      clearDailyTimer();
      return null;
    }
    return timer;
  }

  function startDailyTimer(episode, next) {
    if (!episode || !next || state.reviewMode) return false;
    if (isPurchaseLocked(next)) return false;
    if (state.completed.has(next.id) || state.read.has(next.id)) return false;
    const existing = activeDailyTimer();
    if (existing && existing.nextEpisodeId === next.id) return false;
    const now = Date.now();
    writeJSON(KEYS.dailyTimer, {
      episodeId: episode.id,
      nextEpisodeId: next.id,
      startedAt: now,
      unlockAt: now + DAILY_TIMER_MS,
    });
    return true;
  }

  function isTimerLocked(episode) {
    if (!episode) return false;
    if (state.completed.has(episode.id) || state.read.has(episode.id)) return false;
    const timer = activeDailyTimer();
    return !!timer && timer.nextEpisodeId === episode.id;
  }

  function formatCountdown(ms) {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = (value) => String(value).padStart(2, "0");
    return toFa(pad(hours) + ":" + pad(minutes) + ":" + pad(seconds));
  }

  function dailyTimerHTML() {
    if (state.reviewMode) return "";
    const timer = activeDailyTimer();
    if (!timer) return "";
    const next = getEpisode(timer.nextEpisodeId);
    if (!next || isPurchaseLocked(next) || !isSequentiallyUnlocked(next)) return "";
    const remaining = Math.max(0, timer.unlockAt - Date.now());
    const elapsedPercent = Math.min(100, Math.max(0, Math.round(((DAILY_TIMER_MS - remaining) / DAILY_TIMER_MS) * 100)));
    return `
        <section class="robo-card daily-timer" aria-label="تایمر روزانه روبو">
          <h2 class="robo-card__title">⏳ قسمت بعدی در راه است</h2>
          <p class="robo-card__muted">قسمت امروز را تمام کردی؛ آفرین! قسمت ${toFa(next.number)} «${esc(next.title)}» بعد از پایان تایمر روزانه باز می‌شود. تا آن وقت می‌توانی قسمت‌های خوانده‌شده را دوباره بخوانی و چالش و آزمایشگاه امروز را انجام بدهی.</p>
          <div class="daily-timer__clock" data-daily-countdown role="timer" aria-label="زمان باقی‌مانده تا باز شدن قسمت بعدی">${formatCountdown(remaining)}</div>
          <div class="progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${elapsedPercent}" aria-label="پیشرفت تایمر روزانه"><i data-daily-progress style="width:${elapsedPercent}%"></i></div>
          <p class="robo-card__muted">روزی یک قسمت تازه؛ برای فکر کردن و تمرین کردن وقت داری. ⭐</p>
        </section>`;
  }

  let dailyTimerInterval = null;
  function ensureDailyTimerTicker() {
    if (dailyTimerInterval) return;
    dailyTimerInterval = setInterval(() => {
      const clocks = document.querySelectorAll("[data-daily-countdown]");
      const s2Clocks = document.querySelectorAll("[data-s2-countdown]");
      if (!clocks.length && !s2Clocks.length) return;
      if (clocks.length) {
        const timer = readDailyTimer();
        if (timer) {
          const remaining = timer.unlockAt - Date.now();
          if (remaining <= 0) {
            const next = getEpisode(timer.nextEpisodeId);
            clearDailyTimer();
            renderRoute({ preserve: true });
            if (next) showToast(`قسمت ${toFa(next.number)} باز شد 🔓`);
          } else {
            const label = formatCountdown(remaining);
            clocks.forEach((el) => { el.textContent = label; });
            const elapsedPercent = Math.min(100, Math.max(0, Math.round(((DAILY_TIMER_MS - remaining) / DAILY_TIMER_MS) * 100)));
            document.querySelectorAll("[data-daily-progress]").forEach((el) => { el.style.width = elapsedPercent + "%"; });
          }
        }
      }
      /* تایمر روزانهٔ فصل دوم کاملاً جدا از تایمر فصل اول است. */
      if (s2Clocks.length) {
        const s2Access = window.RoboSeason2Access;
        if (s2Access && typeof s2Access.activeDailyTimer === "function") {
          const active = s2Access.activeDailyTimer();
          const label = active ? s2Access.formatCountdown(s2Access.timerRemaining()) : "—";
          s2Clocks.forEach((el) => { el.textContent = label; });
        }
      }
    }, 1000);
  }
  function isPurchaseLocked(episode) {
    const number = episodeNumber(episode);
    const access = window.RoboAccess;
    if (access && typeof access.isPurchaseLocked === "function") return access.isPurchaseLocked(number);
    return false; // access.js هنوز لود نشده؛ رفتار فعلی منتشرشده (قفل خرید غیرفعال) حفظ می‌شود
  }

  /* مرز پیشرفت پله‌پله: قسمت‌های ۱ و ۲ رایگان‌اند؛ با تمام‌شدن قسمت ۲ مسیر
     قسمت‌های ۳ به بعد به‌ترتیب باز می‌شود. پیشرفت قدیمی مرورگر که با پرش
     قسمت‌ها ذخیره شده، مسیر را جلو نمی‌برد؛ آن قسمت‌ها فقط با برچسب «مرور»
     باز می‌مانند تا کاربر بداند چرا باز هستند. */
  function sequentialFrontier() {
    const byNumber = {};
    state.episodes.forEach((episode) => { byNumber[episodeNumber(episode)] = episode; });
    const second = byNumber[2];
    if (!second || !hasReachedLastPage(second)) return 0;
    let frontier = 2;
    const total = getPlannedTotal();
    for (let number = 3; number <= total; number += 1) {
      const episode = byNumber[number];
      if (episode && hasReachedLastPage(episode)) frontier = number;
      else break;
    }
    return frontier;
  }

  function isSequentiallyUnlocked(episode) {
    const number = episodeNumber(episode);
    if (number <= 2) return true;
    const frontier = sequentialFrontier();
    return number <= frontier + 1;
  }

  function episodeAccess(episode) {
    if (!episode) return { locked: true, reason: "sequential", savedProgress: false };
    const number = episodeNumber(episode);
    if (state.reviewMode) return { locked: false, reason: "review-mode", savedProgress: false };
    if (isPurchaseLocked(episode)) return { locked: true, reason: "purchase", savedProgress: false };
    const done = hasReachedLastPage(episode);
    if (done) {
      const inPath = isSequentiallyUnlocked(episode);
      return { locked: false, reason: inPath ? "done" : "saved-progress", savedProgress: !inPath };
    }
    if (!isSequentiallyUnlocked(episode)) return { locked: true, reason: "sequential", savedProgress: false };
    if (isTimerLocked(episode)) return { locked: true, reason: "timer", savedProgress: false };
    return { locked: false, reason: number <= 2 ? "free" : "next", savedProgress: false };
  }

  function episodeLockReason(episode) {
    const access = episodeAccess(episode);
    return access.locked ? access.reason : null;
  }

  function isEpisodeUnlocked(episode) {
    return !episodeAccess(episode).locked;
  }

  function firstEpisodeWithNumber(number) {
    return state.episodes.find((episode) => episodeNumber(episode) === number) || null;
  }

  function progressNoticeHTML() {
    const frontier = sequentialFrontier();
    const sample = state.episodes.find((episode) => {
      const number = episodeNumber(episode);
      return number > 2 && !isPurchaseLocked(episode) && hasReachedLastPage(episode) && !isSequentiallyUnlocked(episode);
    });
    if (!sample) return "";
    const first = firstEpisodeWithNumber(1);
    let nextNumber;
    if (frontier >= 2) nextNumber = frontier + 1;
    else if (first && hasReachedLastPage(first)) nextNumber = 2;
    else nextNumber = 1;
    return `
        <section class="progress-notice" role="note" aria-label="توضیح وضعیت قسمت‌های باز">
          <strong>قسمتی از پیشرفت قبلی این مرورگر ذخیره مانده است.</strong>
          <span>قسمت‌هایی که قبلاً خوانده‌ای با برچسب «مرور» باز می‌مانند تا بتوانی دوباره بخوانی. برای ادامهٔ مسیر، از قسمت ${toFa(nextNumber)} به‌ترتیب جلو برو؛ قسمت‌های تازه یکی‌یکی باز می‌شوند.</span>
        </section>`;
  }

  function lockedEpisodeMessage(episode) {
    const number = episodeNumber(episode);
    const access = episodeAccess(episode);
    if (access.reason === "purchase") {
      return `قسمت‌های ۱ و ۲ رایگان‌اند؛ قسمت ${toFa(number)} با خرید فصل باز می‌شود 🔒`;
    }
    if (access.reason === "timer") {
      const timer = activeDailyTimer();
      const remaining = timer ? formatCountdown(timer.unlockAt - Date.now()) : "";
      return `قسمت امروز را تمام کردی؛ قسمت ${toFa(number)} بعد از پایان تایمر روزانه باز می‌شود ⏳${remaining ? " (" + remaining + ")" : ""}`;
    }
    const frontier = sequentialFrontier();
    if (frontier < 2) {
      const first = firstEpisodeWithNumber(1);
      if (first && hasReachedLastPage(first)) {
        return `اول قسمت ۲ را تا صفحهٔ آخر بخوان تا قسمت ${toFa(number)} باز شود 🔒`;
      }
      return `اول قسمت‌های ۱ و ۲ را به‌ترتیب تا صفحهٔ آخر بخوان تا قسمت ${toFa(number)} باز شود 🔒`;
    }
    if (number > frontier + 2) {
      return `برای باز شدن قسمت ${toFa(number)}، اول قسمت‌های ${toFa(frontier + 1)} تا ${toFa(number - 1)} را به‌ترتیب تمام کن 🔒`;
    }
    return `اول قسمت ${toFa(Math.max(1, number - 1))} را تا صفحهٔ آخر بخوان تا قسمت ${toFa(number)} باز شود 🔒`;
  }

  function lockedEpisodeLabel(episode) {
    const access = episodeAccess(episode);
    if (access.reason === "purchase") return { summary: "با خرید فصل باز می‌شود", pill: "قفل خرید", modifier: " ep-card--purchase-locked" };
    if (access.reason === "timer") return { summary: "بعد از پایان تایمر روزانه باز می‌شود", pill: "تایمر روزانه", modifier: " ep-card--timer-locked" };
    const number = episodeNumber(episode);
    const frontier = sequentialFrontier();
    if (frontier >= 2 && number > frontier + 2) {
      return { summary: `اول قسمت‌های ${toFa(frontier + 1)} تا ${toFa(number - 1)} را به‌ترتیب تمام کن`, pill: "قفل مسیر", modifier: "" };
    }
    if (frontier < 2) {
      const first = firstEpisodeWithNumber(1);
      const summary = first && hasReachedLastPage(first) ? "اول قسمت ۲ را تمام کن" : "اول قسمت‌های ۱ و ۲ را تمام کن";
      return { summary, pill: "قفل مسیر", modifier: "" };
    }
    return { summary: `اول قسمت ${toFa(number - 1)} را تمام کن`, pill: "قفل مسیر", modifier: "" };
  }

  /* ---------- آزمون پایانی فصل اول و نشان جزیره‌ای ---------- */
  const DEFAULT_BADGES = [
    { id: "conqueror", minScore: 9, maxScore: 9, emoji: "🏝️", image: "assets/badges/badge-conqueror.webp", percentLabel: "۱۰۰٪", name: "فاتح جزیره‌های شناور", description: "همهٔ ایستگاه‌های فصل اول را با موفقیت گذراندی و برای شهر سازنده‌ها آماده‌ای." },
    { id: "map-reader", minScore: 7, maxScore: 8, emoji: "🗺️", image: "assets/badges/badge-map-reader.webp", percentLabel: "۷۸ تا ۸۹٪", name: "نقشه‌خوان جزیره‌ها", description: "راه جزیره‌ها را خوب می‌شناسی؛ نکته‌های مرور را ببین تا نشان بعدی را بگیری." },
    { id: "traveler", minScore: 5, maxScore: 6, emoji: "🧭", image: "assets/badges/badge-traveler.webp", percentLabel: "۵۶ تا ۶۷٪", name: "مسافر جزیره‌ها", description: "سفرت در فصل اول خوب پیش رفته است؛ چند ایستگاه را مرور کن و دوباره تلاش کن." },
    { id: "newcomer", minScore: 0, maxScore: 4, emoji: "🌱", image: "assets/badges/badge-newcomer.webp", percentLabel: "۰ تا ۴۴٪", name: "تازه‌وارد جزیره‌ها", description: "سفر تازه شروع شده است؛ قسمت‌های پیشنهاد‌شده را مرور کن و هر وقت آماده بودی دوباره آزمون بده." },
  ];

  function examQuestions(episode) {
    return (episode.pages || []).filter((page) => page.exam && Array.isArray(page.exam.options));
  }
  function isExamEpisode(episode) {
    return examQuestions(episode).length > 0;
  }
  function currentUsername() {
    try {
      if (window.RoboAuth && window.RoboAuth.username) return String(window.RoboAuth.username);
    } catch (error) { /* نادیده بگیر */ }
    const session = readJSON("robo-auth-session-v1", null);
    return session && session.username ? String(session.username) : "";
  }
  function examOwner() {
    return currentUsername() || "guest";
  }
  function blankAttempt(total) {
    return { answers: Array(total).fill(null), locked: Array(total).fill(false), completedAt: null, score: null };
  }
  function loadExamAttempt(episode) {
    const total = examQuestions(episode).length;
    const owner = examOwner();
    const map = readJSON(KEYS.examAttempt, {});
    const saved = map && typeof map === "object" ? map[owner] : null;
    const attempt = blankAttempt(total);
    if (saved && Array.isArray(saved.answers)) {
      attempt.answers = attempt.answers.map((_, i) => {
        const v = saved.answers[i];
        return Number.isInteger(v) && v >= 0 && v <= 3 ? v : null;
      });
      attempt.locked = attempt.locked.map((_, i) => !!(saved.locked && saved.locked[i]) && attempt.answers[i] !== null);
      attempt.completedAt = saved.completedAt || null;
      attempt.score = Number.isInteger(saved.score) ? saved.score : null;
      if (attempt.completedAt && !attempt.answers.every((answer, i) => answer !== null && attempt.locked[i])) {
        attempt.completedAt = null;
        attempt.score = null;
      }
    }
    state.exam = attempt;
    state.examOwner = owner;
    return attempt;
  }
  function saveExamAttempt() {
    if (!state.exam) return;
    const map = readJSON(KEYS.examAttempt, {});
    const next = map && typeof map === "object" && !Array.isArray(map) ? map : {};
    next[state.examOwner || examOwner()] = state.exam;
    writeJSON(KEYS.examAttempt, next);
  }
  function ensureExam(episode) {
    if (!isExamEpisode(episode)) { state.exam = null; state.examOwner = null; return null; }
    if (!state.exam || state.examOwner !== examOwner() || state.exam.answers.length !== examQuestions(episode).length) {
      loadExamAttempt(episode);
    }
    return state.exam;
  }
  function examScore(episode) {
    const attempt = ensureExam(episode);
    if (!attempt) return 0;
    return examQuestions(episode).reduce((sum, page, i) => sum + (attempt.answers[i] === page.exam.correctIndex ? 1 : 0), 0);
  }
  function examComplete(episode) {
    const attempt = ensureExam(episode);
    return !!attempt && attempt.answers.every((answer) => answer !== null);
  }
  /* نشان فقط وقتی ثبت می‌شود که هر ۹ پاسخ با رفتن به صفحهٔ بعد قفل شده باشد؛
     انتخابِ صفحهٔ ۹ بدون رفتن به صفحهٔ ۱۰ هنوز کامل نشده است. */
  function examFinalized(episode) {
    const attempt = ensureExam(episode);
    return !!attempt && attempt.answers.every((answer, i) => answer !== null && attempt.locked[i]);
  }
  function firstUnansweredPage(episode) {
    const attempt = ensureExam(episode);
    const index = attempt ? attempt.answers.findIndex((answer, i) => answer === null || !attempt.locked[i]) : -1;
    return index >= 0 ? examQuestions(episode)[index].page : (episode.pages || []).length;
  }
  function badgeForScore(episode, score) {
    const source = episode && Array.isArray(episode.badges) && episode.badges.length ? episode.badges : DEFAULT_BADGES;
    const badges = source.map((badge) => ({ ...(badgeById(badge.id) || {}), ...badge, image: badge.image || (badgeById(badge.id) || {}).image, percentLabel: badge.percentLabel || (badgeById(badge.id) || {}).percentLabel }));
    return badges.find((badge) => score >= badge.minScore && score <= badge.maxScore) || badges[badges.length - 1];
  }
  function badgePercent(score, total) {
    return total ? Math.round((score / total) * 100) : 0;
  }
  function badgeById(id) {
    return DEFAULT_BADGES.find((badge) => badge.id === id) || null;
  }
  function transferGuestBadge(owner) {
    if (!owner || owner === "guest") return;
    const map = readJSON(KEYS.examBadge, {});
    if (!map || typeof map !== "object" || Array.isArray(map)) return;
    const guest = map.guest;
    if (!guest || !Number.isInteger(guest.bestScore)) return;
    /* نشان مهمان فقط یک بار و به نخستین حسابی که پس از گرفتنش وارد می‌شود منتقل می‌شود؛
       نسخهٔ مهمان روی دستگاه می‌ماند تا پس از خروج، بلیط مهمان خالی نشود. */
    if (guest.transferredTo && guest.transferredTo !== owner) return;
    const current = map[owner];
    let changed = false;
    if (!current || guest.bestScore > current.bestScore) {
      map[owner] = { bestScore: guest.bestScore, badgeId: guest.badgeId, emoji: guest.emoji, name: guest.name, earnedAt: guest.earnedAt };
      changed = true;
    }
    if (guest.transferredTo !== owner) {
      map.guest = { ...guest, transferredTo: owner };
      changed = true;
    }
    if (changed) {
      writeJSON(KEYS.examBadge, map);
      const best = map[owner];
      const badge = badgeById(best.badgeId) || badgeForScore(null, best.bestScore);
      try {
        if (window.RoboAuth && typeof window.RoboAuth.recordSeasonBadge === "function") {
          window.RoboAuth.recordSeasonBadge({ bestScore: best.bestScore, badgeId: badge.id, emoji: badge.emoji, name: badge.name, earnedAt: best.earnedAt }).catch(() => {});
        }
      } catch (error) { /* نشان روی همین دستگاه منتقل شده است */ }
    }
  }
  function loadBestBadge() {
    const owner = examOwner();
    transferGuestBadge(owner);
    const map = readJSON(KEYS.examBadge, {});
    let best = map && typeof map === "object" ? map[owner] : null;
    try {
      const remote = window.RoboAuth && window.RoboAuth.badge;
      if (remote && Number.isInteger(remote.bestScore) && (!best || remote.bestScore > best.bestScore)) {
        best = remote;
        const next = map && typeof map === "object" && !Array.isArray(map) ? map : {};
        next[owner] = best;
        writeJSON(KEYS.examBadge, next);
      }
    } catch (error) { /* نشان محلی کافی است */ }
    if (!best || !Number.isInteger(best.bestScore)) return null;
    const badge = badgeById(best.badgeId) || badgeForScore(null, best.bestScore);
    return { ...best, badge };
  }
  function recordBestBadge(episode, score) {
    const owner = examOwner();
    const map = readJSON(KEYS.examBadge, {});
    const next = map && typeof map === "object" && !Array.isArray(map) ? map : {};
    const previous = next[owner];
    const badge = badgeForScore(episode, score);
    if (!previous || score > previous.bestScore) {
      next[owner] = { bestScore: score, badgeId: badge.id, emoji: badge.emoji, name: badge.name, earnedAt: new Date().toISOString() };
      writeJSON(KEYS.examBadge, next);
    }
    const best = loadBestBadge();
    try {
      if (window.RoboAuth && typeof window.RoboAuth.recordSeasonBadge === "function" && best) {
        window.RoboAuth.recordSeasonBadge({ bestScore: best.bestScore, badgeId: best.badge.id, emoji: best.badge.emoji, name: best.badge.name, earnedAt: best.earnedAt }).catch(() => {});
      }
    } catch (error) { /* نشان روی همین دستگاه ثبت شده است */ }
    return best;
  }
  function formatBadgeDate(value) {
    if (!value) return "";
    try {
      return new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long", day: "numeric" }).format(new Date(value));
    } catch (error) { return ""; }
  }
  function profileBadgeHTML() {
    const best = loadBestBadge();
    if (!best) {
      return `<div class="badge-ticket badge-ticket--empty"><div class="badge-ticket__medallion badge-ticket__medallion--empty" aria-hidden="true">⭐</div><div class="badge-ticket__main"><p class="badge-ticket__label">نشان افتخار فصل اول</p><strong>هنوز نشان نگرفته‌ای</strong><span>در قسمت ۲۰ آزمون بده تا گردن‌آویز افتخارت روی این بلیط بنشیند.</span><a class="btn btn--gold btn--sm" href="#/episode/ep20">آزمون قسمت ۲۰</a></div><div class="badge-ticket__stub"><span>درصد پاسخ</span><strong>؟٪</strong><span>۹ سؤال</span></div></div>`;
    }
    const date = formatBadgeDate(best.earnedAt);
    const percent = badgePercent(best.bestScore, 9);
    return `<div class="badge-ticket"><img class="badge-ticket__medallion" src="${esc(best.badge.image)}" alt="گردن‌آویز نشان ${esc(best.badge.name)}" loading="lazy" /><div class="badge-ticket__main"><p class="badge-ticket__label">نشان افتخار فصل اول</p><strong>${esc(best.badge.name)}</strong><span>${esc(best.badge.description)}</span><a class="btn btn--gold btn--sm" href="#/episode/ep20">آزمون دوباره</a></div><div class="badge-ticket__stub"><span>درصد پاسخ</span><strong>${toFa(percent)}٪</strong><span>${toFa(best.bestScore)} از ${toFa(9)}</span>${date ? `<span>${esc(date)}</span>` : ""}</div></div>`;
  }
  function examQuestionHTML(episode, page) {
    const attempt = ensureExam(episode);
    const questions = examQuestions(episode);
    const index = questions.findIndex((item) => item.page === page.page);
    const selected = attempt ? attempt.answers[index] : null;
    const locked = !!(attempt && attempt.locked[index]);
    const letters = ["الف", "ب", "ج", "د"];
    return `<section class="exam-box" aria-label="آزمون ${toFa(index + 1)} از ${toFa(questions.length)}">
      <p class="exam-box__kicker">🧭 آزمون ${toFa(index + 1)} از ${toFa(questions.length)} ـ ${esc(page.exam.sourceLabel || "")}</p>
      <h3 class="exam-box__question">${esc(page.exam.question)}</h3>
      <div class="exam-options" role="radiogroup" aria-label="گزینه‌های پاسخ">
        ${page.exam.options.map((option, optionIndex) => `<button class="exam-option ${selected === optionIndex ? "is-selected" : ""}" type="button" role="radio" aria-checked="${selected === optionIndex}" data-exam-option="${optionIndex}" data-exam-page="${page.page}" ${locked ? "disabled" : ""}><span class="exam-option__letter">${letters[optionIndex]}</span><span>${esc(option)}</span></button>`).join("")}
      </div>
      <p class="exam-box__hint">${locked ? "پاسخ این ایستگاه ثبت شده است." : selected === null ? "یک گزینه را انتخاب کن؛ تا پیش از رفتن به صفحهٔ بعد می‌توانی انتخابت را عوض کنی." : "انتخابت ثبت موقت شد؛ تا پیش از رفتن به صفحهٔ بعد می‌توانی عوضش کنی."}</p>
    </section>`;
  }
  function examResultHTML(episode, page) {
    const attempt = ensureExam(episode);
    const questions = examQuestions(episode);
    if (!attempt || !examFinalized(episode)) {
      const needsLock = examComplete(episode);
      return `<section class="exam-box exam-result"><h3>آزمون هنوز کامل نشده است</h3><p>${needsLock ? "هر ۹ گزینه را انتخاب کرده‌ای، اما پاسخ صفحهٔ ۹ هنوز ثبت نهایی نشده است. به صفحهٔ ۹ برگرد و با دکمهٔ «دیدن نتیجه و نشان» آن را ثبت کن؛ نشان فقط بعد از ثبت نهایی اعلام می‌شود." : `برای دیدن نتیجه و نشان، هر ${toFa(questions.length)} سؤال را پاسخ بده و پاسخ هر صفحه را با رفتن به صفحهٔ بعد ثبت کن.`}</p><button class="btn btn--primary" type="button" data-exam-goto="${firstUnansweredPage(episode)}">${needsLock ? "رفتن به صفحهٔ ۹ برای ثبت نهایی" : "رفتن به سؤال بی‌پاسخ"}</button></section>`;
    }
    const score = examScore(episode);
    const badge = badgeForScore(episode, score);
    const best = loadBestBadge();
    const letters = ["الف", "ب", "ج", "د"];
    const allCorrect = questions.every((item, i) => attempt.answers[i] === item.exam.correctIndex);
    const reviewHTML = `<div class="exam-review"><h4>پاسخ‌نامه و بازخورد آزمون</h4>${allCorrect ? `<p class="exam-result__perfect">🎉 همهٔ ایستگاه‌ها را درست گذراندی!</p>` : ""}${questions.map((item, i) => {
      const yours = attempt.answers[i];
      const correct = item.exam.correctIndex;
      const isCorrect = yours === correct;
      return `<div class="exam-review__item"><strong>ایستگاه ${toFa(i + 1)} ـ ${esc(item.title)} ${isCorrect ? "✅" : "🔁"}</strong><p>${esc(item.exam.question)}</p><p>پاسخ تو: ${letters[yours]} ـ ${esc(item.exam.options[yours])}</p><p>پاسخ درست: ${letters[correct]} ـ ${esc(item.exam.options[correct])}</p><p>${esc(item.exam.explanation)}</p><p class="exam-review__note">${esc(item.exam.stationNote)}</p><span>مرور: ${esc(item.exam.review)}</span></div>`;
    }).join("")}</div>`;
    return `<section class="exam-box exam-result" aria-label="نتیجهٔ آزمون فصل اول">
      <p class="exam-result__score">نتیجهٔ تو: <strong>${toFa(score)} از ${toFa(questions.length)}</strong></p>
      <div class="exam-badge"><img class="exam-badge__medallion" src="${esc(badge.image)}" alt="گردن‌آویز نشان ${esc(badge.name)}" /><div><p class="exam-badge__label">نشان افتخار تو • ${toFa(badgePercent(score, questions.length))}٪ پاسخ درست</p><h3>${esc(badge.name)}</h3><p>${esc(badge.description)}</p></div></div>
      ${best && best.bestScore > score ? `<p class="exam-result__best">بهترین نشان پروفایلت همچنان ${esc(best.badge.emoji)} ${esc(best.badge.name)} با ${toFa(best.bestScore)} از ${toFa(questions.length)} است.</p>` : `<p class="exam-result__best">این نشان در پروفایلت در اپ روبو نمایش داده می‌شود.</p>`}
      ${reviewHTML}
      <button class="btn btn--soft" type="button" data-exam-retake>آزمون دوباره</button>
    </section>
    ${page.afterResult ? `<div class="book-copy exam-after"><p class="book-text">${esc(page.afterResult)}</p></div>` : ""}`;
  }

  function bookToEpisode(book) {
    const pages = (book.pages || []).slice().sort((a, b) => Number(a.page) - Number(b.page));
    const images = pages.map((page) => page.image).filter(Boolean);
    const textLength = pages.reduce((sum, page) => sum + String(page.text || "").length, 0);
    const number = Number(book.episode) || 1;
    return {
      id: "ep" + String(number).padStart(2, "0"),
      number,
      title: book.title || "قسمت " + number,
      summary: book.subtitle || "",
      minutes: Number(book.readingMinutes) > 0 ? Math.round(Number(book.readingMinutes)) : Math.max(3, Math.round(textLength / 450) + 1),
      image: images[0] || "",
      images,
      imageAlt: book.title || "",
      book: true,
      pages,
      challenge: book.challenge || null,
      safety: book.safety || "",
      closingQuestion: book.closingQuestion || "",       learningGoal: book.learningGoal || "",       comprehensionCheck: book.comprehensionCheck || null,       successCriteria: book.successCriteria || "",       deeperLook: book.deeperLook || "", recap: book.recap || "", readingMinutes: book.readingMinutes || null, readingTimeLabel: book.readingTimeLabel || (book.readingMinutesLabel ? `خواندن: ${book.readingMinutesLabel}` : ""), challengeMinutes: book.challengeMinutes || null, parentNote: book.parentNote || "", examRule: book.examRule || "", badges: Array.isArray(book.badges) ? book.badges : [],
      ageRange: book.ageRange || "",
      source: "episode-01.json",
    };
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-show");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => toastEl.classList.remove("is-show"), 2700);
  }

  let modalReturnFocus = null;

  function openConfirm({ title, text, confirmText = "تأیید", onConfirm }) {
    modalReturnFocus = document.activeElement;
    modalTitle.textContent = title;
    modalText.textContent = text;
    modalConfirm.textContent = confirmText;
    state.modalConfirm = onConfirm;
    modalEl.hidden = false;
    window.setTimeout(() => modalConfirm.focus(), 30);
  }

  function closeModal() {
    const target = modalReturnFocus && document.contains(modalReturnFocus) ? modalReturnFocus : null;
    modalEl.hidden = true;
    state.modalConfirm = null;
    modalReturnFocus = null;
    if (target) focusQuietly(target);
  }

  /* ---------- آفلاین و ذخیره‌سازی ---------- */

  function updateOfflineUI() {
    const offline = typeof navigator.onLine === "boolean" && !navigator.onLine;
    if (offlinePill) offlinePill.hidden = !offline;
    if (offlineBanner) offlineBanner.hidden = !offline;
  }

  async function cacheEpisode(episode) {
    if (!episode) return;
    if (!state.offline.has(episode.id)) {
      state.offline.add(episode.id);
      writeJSON(KEYS.offline, [...state.offline]);
    }
    const images = episodeImages(episode);
    try {
      if ("caches" in window) {
        const cache = await caches.open(CONTENT_CACHE);
        for (const image of images) {
          const imageUrl = new URL(image, location.href).href;
          const cached = await cache.match(imageUrl);
          if (!cached) {
            await cache.add(imageUrl);
          }
        }
      }
    } catch (error) {
      /* اگر مرورگر Cache API نداشت، متن همچنان در حافظهٔ محلی ذخیره است */
    }
    const badge = document.querySelector("[data-offline-badge]");
    if (badge) badge.hidden = false;
  }

  /* ---------- بارگذاری داده‌ها ---------- */

  async function fetchJsonWithCache(url, key, validator) {
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const json = await response.json();
      if (!validator(json)) throw new Error("دادهٔ نامعتبر");
      writeJSON(key, json);
      return json;
    } catch (error) {
      const cached = readJSON(key, null);
      if (cached && validator(cached)) return cached;
      throw error;
    }
  }

  async function loadData() {
    const bookRequest = BOOK_URLS.map((url) =>
      fetchJsonWithCache(url, KEYS.bookCache + url, (json) => json && Array.isArray(json.pages) && json.pages.length > 0)
    );
    const bookResults = await Promise.allSettled(bookRequest);
    const books = bookResults
      .filter((result) => result.status === "fulfilled" && result.value)
      .map((result) => result.value);
    const firstError =
      bookResults.find((result) => result.status === "rejected")?.reason || null;
    if (!books.length) {
      throw firstError || new Error("داده در دسترس نیست");
    }

    const merged = [];
    for (const book of books) {
      const episode = bookToEpisode(book);
      if (!merged.some((item) => item.id === episode.id)) merged.push(episode);
    }

    const defaultSeries = {
      appName: "ماجراجویی‌های روبو",
      title: "ماجراجویی‌های روبو؛ آموزش هوش مصنوعی",
      tagline: "با روبو یاد بگیر چطور با هوش مصنوعی داستان بسازی، نقاشی کنی، معما طراحی کنی و جواب‌های ساختگی را تشخیص بدهی!",
      totalEpisodes: 20,
      ageRange: "۱۰ تا ۱۵ سال",
    };
    state.data = { series: defaultSeries, episodes: [] };
    state.series = defaultSeries;
    state.episodes = merged.sort((a, b) => Number(a.number) - Number(b.number));
    state.loading = false;
    state.error = null;
  }

  /* ---------- ناوبری ---------- */

  function updateNav(active) {
    document.querySelectorAll(".dock__item").forEach((item) => {
      item.classList.toggle("is-active", item.dataset.nav === active);
    });
  }

  function renderLoadingState() {
    view.innerHTML = `<div class="loading-screen"><img src="assets/robo-mark.webp" alt="" width="120" height="120" /><p>در حال آماده‌سازی ماجراجویی…</p></div>`;
    updateNav("");
  }

  function escapeSelectorAttr(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  }

  function captureFocusSelector(element) {
    const el = element;
    if (!el || el === document.body || el === document.documentElement) return "";
    const tag = el.tagName ? el.tagName.toLowerCase() : "";
    if (!tag) return "";
    const attrs = Array.from(el.attributes || []).filter((attr) =>
      attr.name === "id" || attr.name.startsWith("data-") || (tag === "input" && attr.name === "value")
    );
    if (!attrs.length) return "";
    const build = (list) => tag + list.map((attr) => `[${attr.name}="${escapeSelectorAttr(attr.value)}"]`).join("");
    const selector = build(attrs);
    try {
      if (document.querySelectorAll(selector).length === 1) return selector;
    } catch (error) {
      /* نادیده بگیر */
    }
    return "";
  }

  function focusQuietly(element) {
    if (!element || typeof element.focus !== "function") return;
    try {
      element.focus({ preventScroll: true });
    } catch (error) {
      try { element.focus(); } catch (ignored) { /* نادیده بگیر */ }
    }
  }

  function renderRoute(options = {}) {
    const opts = options && typeof options === "object" ? options : {};
    const preserve = opts.preserve === true;
    const savedScroll = preserve ? window.scrollY : 0;
    const focusSelector = preserve ? (opts.focus || captureFocusSelector(document.activeElement)) : "";
    if (state.loading) {
      renderLoadingState();
      return;
    }
    if (state.error) {
      view.innerHTML = errorHTML();
      updateNav("");
      return;
    }

    const raw = (location.hash || "#/").replace(/^#\/?/, "");
    const route = raw.split("?")[0];
    let nav = "home";

    if (route === "") {
      view.innerHTML = renderHome();
      nav = "home";
    } else if (route === "season/1" || route === "episodes") {
      view.innerHTML = renderEpisodes();
      nav = "season1";
    } else if (route === "season/2") {
      view.innerHTML = renderSeason2Home();
      nav = "season2";
    } else if (route.indexOf("episode/") === 0) {
      const rawId = decodeURIComponent(route.slice("episode/".length));
      const episode = getEpisode(rawId);
      if (episode && !isEpisodeUnlocked(episode)) {
        state.book = null;
        history.replaceState(null, "", "#/season/1");
        view.innerHTML = renderEpisodes();
        nav = "season1";
        showToast(lockedEpisodeMessage(episode));
      } else if (episode) {
        if (location.hash !== "#/episode/" + episode.id) {
          history.replaceState(null, "", "#/episode/" + episode.id);
        }
        if (episode.book && Array.isArray(episode.pages) && episode.pages.length) {
          ensureExam(episode);
          let startPage = getSavedBookPage(episode);
          if (isExamEpisode(episode) && startPage >= episode.pages.length && !examFinalized(episode)) {
            startPage = firstUnansweredPage(episode);
          }
          if (isExamEpisode(episode) && examFinalized(episode) && state.exam && !state.exam.completedAt) {
            state.exam.completedAt = new Date().toISOString();
            state.exam.score = examScore(episode);
            saveExamAttempt();
            recordBestBadge(episode, state.exam.score);
          }
          if (startPage >= episode.pages.length) markReachedLastPage(episode);
          state.book = { episodeId: episode.id, page: startPage, finished: false };
          view.innerHTML = renderBookEpisode(episode);
          preloadBookNeighbors(episode, startPage, false);
        } else {
          state.book = null;
          view.innerHTML = renderEpisode(episode);
        }
        cacheEpisode(episode);
      } else {
        state.book = null;
        view.innerHTML = renderNotFound();
      }
      nav = "season1";
    } else if (["daily", "labs", "workshop", "badges", "progress", "about"].indexOf(route) !== -1) {
      view.innerHTML = renderSectionPage(route);
      nav = "season1";
    } else if (route === "parents") {
      view.innerHTML = renderParents();
      nav = "parents";
    } else {
      view.innerHTML = renderNotFound();
      nav = "";
    }

    updateNav(nav);
    if (preserve) {
      let scrolled = false;
      if (opts.scrollToSelector) {
        const target = document.querySelector(opts.scrollToSelector);
        if (target) {
          const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 76);
          window.scrollTo(0, top);
          scrolled = true;
        }
      }
      if (!scrolled) window.scrollTo(0, savedScroll);
      if (opts.focusFirstInSelector) {
        const scope = document.querySelector(opts.focusFirstInSelector);
        const first = scope && scope.querySelector('button:not([disabled]), input:not([disabled]), a[href], select, textarea, summary');
        if (first) {
          focusQuietly(first);
          return;
        }
      }
      if (focusSelector) {
        const el = document.querySelector(focusSelector);
        if (el) focusQuietly(el);
      }
    } else {
      window.scrollTo(0, 0);
    }
  }

  /* ---------- صفحهٔ اصلی ---------- */


  /* نشان اختصاصی روبو؛ بدون لوگوی هیچ سازمانی. */
  function frameworkBadgeHTML(compact) {
    return `
      <div class="framework-badge${compact ? " framework-badge--compact" : ""}" role="note" aria-label="طراحی‌شده بر پایه چارچوب‌های بین‌المللی آموزش هوش مصنوعی">
        <span class="framework-badge__medal" aria-hidden="true">
          <svg viewBox="0 0 64 64" focusable="false">
            <defs><linearGradient id="fwGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".55" stop-color="#ffd15c"/><stop offset="1" stop-color="#f5a623"/></linearGradient></defs>
            <path d="M22 4h8l4 12-6 4-6-16Z" fill="#7b4dff"/>
            <path d="M42 4h-8l-4 12 6 4 6-16Z" fill="#27e0d0"/>
            <circle cx="32" cy="38" r="22" fill="url(#fwGold)" stroke="#fff3c4" stroke-width="2"/>
            <circle cx="32" cy="38" r="17" fill="#123a5c"/>
            <circle cx="32" cy="38" r="10" fill="none" stroke="#27e0d0" stroke-width="2"/>
            <path d="M22 38h20M32 28c4 3 4 17 0 20M32 28c-4 3-4 17 0 20" fill="none" stroke="#27e0d0" stroke-width="1.6"/>
            <path d="m32 18 1.8 4.2L38 24l-4.2 1.8L32 30l-1.8-4.2L26 24l4.2-1.8L32 18Z" fill="#ffd15c"/>
          </svg>
        </span>
        <span class="framework-badge__body">
          <strong class="framework-badge__title">طراحی‌شده بر پایه چارچوب‌های بین‌المللی</strong>
          ${compact ? "" : `<span class="framework-badge__text">محتوای این اپ با الهام از چارچوب‌های بین‌المللی آموزش هوش مصنوعی یونسکو، OECD و AI4K12 طراحی شده است.</span>
          <span class="framework-badge__note">این اپ وابسته یا مورد تأیید این سازمان‌ها نیست.</span>`}
        </span>
      </div>`;
  }


  /* ---------- چهار مزیت روبو: آزمایشگاه‌ها، برنامه ۲۰روزه، کارگاه سازنده و ۱۲ نشان ---------- */
  const trainPicks = new Set();
  const promptLabState = {};
  const newsChecks = new Set();
  const privacySend = new Set();
  const privacyTouched = new Set();
  const agentLabState = {};
  const WS_DATA = [
    { img: "ws-nature1", name: "چمنزار سبز", real: "nature" }, { img: "ws-nature2", name: "دریاچه کوهستانی", real: "nature" },
    { img: "ws-nature3", name: "موج دریا", real: "nature" }, { img: "ws-nature4", name: "کویر", real: "nature" },
    { img: "ws-tech1", name: "لپ‌تاپ", real: "tech" }, { img: "ws-tech2", name: "دوربین عکاسی", real: "tech" },
    { img: "ws-tech3", name: "گوشی هوشمند", real: "tech" }, { img: "ws-tech4", name: "مدار الکترونیکی", real: "tech" },
  ];
  const WS_TEST = [
    { img: "ws-test1", name: "آبشار جنگلی", real: "nature" }, { img: "ws-test2", name: "بازوی ربات کارگاه", real: "tech" },
    { img: "ws-test3", name: "قله برفی", real: "nature" }, { img: "ws-test4", name: "ماهواره", real: "tech" },
  ];
  const ws = { step: 1, labels: Array(8).fill(null), prediction: null, score: null, tested: false, self: new Set(), bigText: false, productName: "مرتب‌ساز عکس نشریه", cardMade: false };
  let activeLab = "model";
  const LAB_TABS = [
    { id: "model", label: "۱. آموزش مدل" }, { id: "prompt", label: "۲. دستور دقیق" },
    { id: "news", label: "۳. کارآگاه خبر" }, { id: "privacy", label: "۴. سپر حریم" },
    { id: "agent", label: "۵. ایجنت امن" },
  ];
  const TRAIN_CARDS = [
    { img: "nature1", name: "باغ جزیره", type: "طبیعت" }, { img: "tech1", name: "هزارتوی صفر و یک", type: "فناوری" },
    { img: "nature2", name: "دروازه شهر سازنده‌ها", type: "طبیعت" }, { img: "tech2", name: "میز ساخت فانوس", type: "فناوری" },
    { img: "nature3", name: "تراس جشن جزیره", type: "طبیعت" }, { img: "tech3", name: "شهر چراغ‌های خاموش", type: "فناوری" },
    { img: "nature4", name: "پل جزیره‌ها", type: "طبیعت" }, { img: "tech4", name: "دنیای بازی‌ها", type: "فناوری" },
  ];
  const PROMPT_CHOICES = [
    { key: "موضوع", title: "موضوع پوستر", options: ["کارگاه ساخت ربات برای نوجوانان", "مسابقه بازی‌سازی مدرسه"] },
    { key: "سبک", title: "سبک تصویر", options: ["تصویرسازی سینمایی با نور گرم", "طراحی ساده و مینیمال"] },
    { key: "رنگ", title: "رنگ و نوشته", options: ["فیروزه‌ای و بنفش، عنوان درشت بالا", "نارنجی و مشکی، نوشته کم"] },
  ];
  const NEWS_CHECKS = [
    "منبع را پیدا کردم: فقط یک حساب بدون نام گفته است.",
    "تاریخ را نگاه کردم: پیام هیچ تاریخی ندارد.",
    "منبع دوم را گشتم: سایت مدرسه چیزی نگفته است.",
  ];
  const PRIVACY_ITEMS = [
    { name: "نام مستعار بازی", risk: 0, why: "برای بازی کافی است و هویت واقعی را نشان نمی‌دهد." },
    { name: "رمز حساب", risk: 40, why: "رمز را هیچ‌وقت به بازی یا آدم دیگری نده." },
    { name: "مکان دقیق خانه", risk: 35, why: "برای بازی لازم نیست و جای زندگی‌ات را لو می‌دهد." },
    { name: "بازی مورد علاقه", risk: 0, why: "اطلاعات معمولی است و خطر خاصی ندارد." },
    { name: "عکس خودم", risk: 15, why: "عکس را فقط با اجازه بزرگ‌تر و در جای مطمئن بفرست." },
    { name: "کد تأیید پیامکی", risk: 40, why: "کد تأیید مثل کلید حساب است؛ برای هیچ‌کس نفرست." },
  ];
  const AGENT_LAB_CHOICES = [
    { key: "هدف", title: "هدف", options: ["کتاب مناسب سن کاربر را پیدا کند"] },
    { key: "ابزار", title: "ابزارها", options: ["فهرست کتاب‌های کتابخانه"] },
    { key: "ابزار خطرناک", title: "ابزار خطرناک", options: ["رمز حساب کاربر"] },
    { key: "قانون", title: "قانون ایمنی", options: ["قبل از رزرو کتاب از کاربر اجازه بگیرد و اطلاعات شخصی نخواهد"] },
  ];

  function todayKey(offsetDays) {
    const now = new Date();
    if (offsetDays) now.setDate(now.getDate() + offsetDays);
    return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  }
  function episodeDone(episode) {
    return !!episode && (state.completed.has(episode.id) || state.read.has(episode.id));
  }
  function labsDoneSet() {
    const saved = safeArray(readJSON(KEYS.labsDone, []));
    const set = new Set(saved.filter((x) => typeof x === "string"));
    if (readJSON(KEYS.labDone, "") || set.has("data")) set.add("model");
    return set;
  }
  function markLabDone(id) {
    const set = labsDoneSet();
    set.add(id);
    writeJSON(KEYS.labsDone, Array.from(set));
    const plan = planState();
    const today = plan.days[todayKey()] || {};
    today.lab = true;
    today.realLab = true;
    today.labId = id;
    today.labAt = Date.now();
    plan.days[todayKey()] = today;
    /* اگر آزمایشگاه در چرخه تایمر روزانه و بعد از نیمه‌شب تمام شود، همان
       چرخه قسمت هم کامل می‌شود تا روز واقعی کاربر از دست نرود. */
    const timer = activeDailyTimer();
    if (timer) {
      const cycleKey = dateKeyOf(timer.startedAt);
      if (cycleKey !== todayKey()) {
        const cycleDay = plan.days[cycleKey] || {};
        cycleDay.lab = true;
        cycleDay.realLab = true;
        cycleDay.labId = id;
        cycleDay.labAt = today.labAt;
        plan.days[cycleKey] = cycleDay;
      }
    }
    savePlan(plan);
    syncLabTabChecks();
  }
  function recordPlanEpisode(episode) {
    if (!episode) return;
    const plan = planState();
    const today = plan.days[todayKey()] || {};
    today.episode = true;
    today.realEpisode = true;
    today.episodeId = episode.id;
    today.episodeAt = Date.now();
    plan.days[todayKey()] = today;
    savePlan(plan);
  }
  function planState() {
    const saved = readJSON(KEYS.plan, {});
    const plan = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
    if (!plan.days || typeof plan.days !== "object" || Array.isArray(plan.days)) plan.days = {};
    return plan;
  }
  function savePlan(plan) { writeJSON(KEYS.plan, plan); }
  /* روز کامل تازه فقط با تمام‌کردن واقعی قسمت و آزمایشگاه ساخته می‌شود.
     روز کامل قبلی (قسمت + آزمایشگاه + چالش در رکورد قدیمی) هم حفظ می‌شود
     تا پیشرفت هیچ کاربری با این به‌روزرسانی از دست نرود. */
  function planDayFull(day) {
    return !!day && ((day.realEpisode && (day.realLab || day.lab)) || (day.episode && day.realLab) || (day.episode && day.lab && day.challenge));
  }
  function planCompletedDays(plan) {
    return Object.values(plan.days || {}).filter(planDayFull).length;
  }
  function planStreak(plan) {
    let streak = 0;
    for (let i = 0; i < 60; i++) {
      const day = plan.days[todayKey(-i)];
      if (planDayFull(day)) streak++;
      else if (i === 0) continue;
      else break;
    }
    return streak;
  }
  function dateKeyOf(time) {
    const date = new Date(time);
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }
  function planHTML(episodes) {
    const doneCount = episodes.filter(episodeDone).length;
    const next = episodes.find((episode) => !episodeDone(episode)) || null;
    const plan = planState();
    const today = plan.days[todayKey()] || {};
    const timer = state.reviewMode ? null : activeDailyTimer();
    const timerDay = timer ? (plan.days[dateKeyOf(timer.startedAt)] || {}) : {};
    const timerEpisode = timer ? getEpisode(timer.episodeId) : null;
    const timerNext = timer ? getEpisode(timer.nextEpisodeId) : null;
    /* انجام امروز فقط از رکورد واقعی می‌آید: رسیدن به صفحهٔ ۱۰ قسمت تازه
       (یا تایمر فعال همان چرخه) و تمام‌کردن واقعی یک آزمایشگاه. تیک دستی
       قبلی امروز هم برای حفظ پیشرفت کاربر شمرده می‌شود، ولی دیگر دکمه‌ای
       برای تیک‌زدن وجود ندارد. */
    const episodeToday = doneCount >= 20 || !!today.realEpisode || !!today.episode || !!timer;
    const labToday = !!today.realLab || !!timerDay.realLab || !!today.lab || readJSON(KEYS.labDone, "") === todayKey();
    const doneTasks = (episodeToday ? 1 : 0) + (labToday ? 1 : 0);
    const minutes = (episodeToday ? 8 : 0) + (labToday ? 7 : 0);
    const percent = Math.round((minutes / 15) * 100);
    const completedDays = Math.min(20, planCompletedDays(plan));
    const todayFull = doneTasks === 2;
    const dayNumber = Math.min(20, Math.max(completedDays, Math.min(doneCount, 20)) + (todayFull ? 0 : 1));
    const episodeTitle = timerEpisode
      ? `قسمت ${toFa(timerEpisode.number)}: «${esc(timerEpisode.title)}»`
      : next ? `قسمت ${toFa(next.number)}: «${esc(next.title)}»` : "مرور قسمت محبوبت";
    const episodeSub = episodeToday
      ? "قسمت تازه تا صفحهٔ ۱۰ تمام شد و خودش انجام‌شده شد."
      : next && !isEpisodeUnlocked(next)
        ? esc(lockedEpisodeMessage(next))
        : "داستان امروز را بخوان و به صفحهٔ ۱۰ برس؛ همان لحظه خودش انجام‌شده می‌شود و تایمر ۲۴ ساعته قسمت بعدی شروع می‌شود.";
    const tasks = [
      { id: "episode", minutes: 8, done: episodeToday, optional: false, title: episodeTitle, sub: episodeSub, href: !episodeToday && next && isEpisodeUnlocked(next) ? `#/episode/${next.id}` : "" },
      { id: "lab", minutes: 7, done: labToday, optional: false, title: "یک آزمایشگاه روبو", sub: labToday ? "آزمایشگاه تا آخر انجام شد و خودش انجام‌شده شد." : state.level === "2" ? "دو نتیجه را مقایسه کن و دلیل بهتر بودن یکی را بگو؛ با تمام شدنش خودش انجام‌شده می‌شود." : "یک آزمایشگاه کوتاه را تا آخر انجام بده؛ با تمام شدنش خودش انجام‌شده می‌شود.", href: "" },
      { id: "challenge", minutes: 0, done: false, optional: true, title: "چالش کوتاه قسمت", sub: "چالش روی کاغذ یا در ذهن انجام می‌شود و اپ نمی‌تواند راستش را ببیند؛ برای همین صادقانه امتیاز و تیک ندارد. انجامش برای یادگیری خودت است.", href: "" },
    ];
    const taskHTML = tasks.map((t) => `
      <div class="plan-task${t.done ? " is-done" : ""}${t.optional ? " is-optional" : ""}">
        <span class="plan-status" aria-hidden="true">${t.done ? "✓" : t.optional ? "★" : ""}</span>
        <span class="plan-task__body"><b>${t.title}</b> <span class="plan-pill${t.done ? " is-done" : ""}">${t.optional ? "اختیاری، بدون امتیاز" : t.done ? "واقعاً تمام شد" : "انجام نشده"}</span><small>${t.sub}${t.minutes ? ` • ${toFa(t.minutes)} دقیقه` : ""}</small></span>
        ${t.href ? `<a class="btn btn--gold btn--sm" href="${t.href}">شروع</a>` : ""}
      </div>`).join("");
    const path = Array.from({ length: 20 }, (_, i) => {
      const n = i + 1;
      const isDone = n <= completedDays;
      const isToday = !isDone && n === dayNumber;
      return `<div class="plan-path-day${isDone ? " is-done" : ""}${isToday ? " is-today" : ""}" aria-label="روز ${toFa(n)}${isDone ? " کامل" : isToday ? " امروز" : ""}">${isDone ? "✓" : toFa(n)}</div>`;
    }).join("");
    const remaining = timer ? Math.max(0, timer.unlockAt - Date.now()) : 0;
    const timerHTML = timer && timerNext ? `
          <div class="plan-timer" role="status">
            <span>قسمت ${toFa(timerNext.number)} بعد از پایان تایمر روزانه باز می‌شود؛ تا باز شدنش:</span>
            <strong class="plan-timer__clock" data-daily-countdown role="timer" aria-label="زمان باقی‌مانده تا قسمت بعدی">${formatCountdown(remaining)}</strong>
            <span>بازخوانی قسمت‌های خوانده‌شده همیشه آزاد است و تایمر ندارد.</span>
          </div>` : "";
    return `
        <section class="robo-card plan20" aria-label="برنامه روزانه ۲۰روزه روبو">
          <figure class="robo-section-head"><img src="assets/sections/section-daily.webp" alt="روبو، سارا و کیان روبه دوربین در مسیر نورانی برنامه روزانه جزیره‌های شناور" width="1280" height="720" loading="lazy" decoding="async" /><figcaption>روبو هدف امروز را نشان می‌دهد؛ سارا آزمایشگاه را انتخاب می‌کند؛ کیان می‌پرسد: «واقعاً انجامش دادیم یا فقط تیک زدیم؟»</figcaption></figure>
          <h2 class="robo-card__title">📅 برنامه روزانه روبو <span class="robo-star" aria-hidden="true">★</span></h2>
          <p class="robo-card__muted">دیگر تیک دستی نیست. انجام هر روز فقط از کار واقعی می‌آید: تمام‌کردن قسمت تازه و تمام‌کردن یک آزمایشگاه. روزی حدود ۱۵ دقیقه.</p>
          <h3 class="plan-today-title">امروز — روز ${toFa(dayNumber)} از ۲۰</h3>
          <div class="choice-row" role="group" aria-label="سطح برنامه">
            <button type="button" class="choice-btn${state.level === "1" ? " is-selected" : ""}" data-plan-level="1" aria-pressed="${state.level === "1"}">سطح ۱ (۱۰ تا ۱۲ سال)</button>
            <button type="button" class="choice-btn${state.level === "2" ? " is-selected" : ""}" data-plan-level="2" aria-pressed="${state.level === "2"}">سطح ۲ (۱۳ تا ۱۵ سال)</button>
          </div>
          <div class="plan-stats">
            <div><b>${toFa(doneTasks)} از ۲</b><span>کار واقعی امروز</span></div>
            <div><b>${toFa(minutes)} دقیقه</b><span>از هدف ۱۵ دقیقه</span></div>
            <div><b>${toFa(planStreak(plan))} روز</b><span>پشت سر هم</span></div>
          </div>
          <div class="progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="15" aria-valuenow="${minutes}" aria-label="پیشرفت امروز"><i style="width:${percent}%"></i></div>
          <p class="robo-card__muted">${doneTasks === 2 ? "هدف امروز با کار واقعی کامل شد؛ آفرین! ⭐" : doneTasks === 1 ? "یک کار واقعی انجام شد؛ یکی مانده است." : "هنوز کار واقعی امروز شروع نشده است."}</p>
          ${taskHTML}
          ${timerHTML}
          <h3 class="plan-today-title">مسیر ۲۰ روزه</h3>
          <p class="robo-card__muted">هر دایره یک روز است. روز فقط وقتی کامل می‌شود که قسمت و آزمایشگاه همان روز واقعاً تمام شده باشند.</p>
          <div class="plan-path">${path}</div>
          <p class="robo-card__muted">${toFa(completedDays)} روز کامل شده است؛ امروز روز ${toFa(dayNumber)} است.</p>
          <p class="robo-safety">👨‍👩‍👧 برای والدین: پیشرفت از رکورد واقعی تمام‌کردن قسمت و آزمایشگاه ساخته می‌شود، نه از تیک‌زدن کودک. روزی یک قسمت تازه با تایمر ۲۴ ساعته باز می‌شود تا برای تمرین و فکر کردن فرصت باشد؛ بازخوانی آزاد است. چالش آفلاین چون در اپ قابل بررسی نیست، امتیاز ندارد تا پیشرفت صادقانه بماند.</p>
        </section>`;
  }

  function labHead(number, title, mission, steps) {
    return `<span class="lab-tag">آزمایشگاه ${toFa(number)} از ${toFa(5)}</span><h3>${title}</h3>
      <div class="lab-mission">${mission}</div>
      <div class="lab-steps">${steps.map((step, i) => `<div class="lab-step"><b>قدم ${toFa(i + 1)}</b><br>${step}</div>`).join("")}</div>`;
  }

  function syncLabTabChecks() {
    const done = labsDoneSet();
    LAB_TABS.forEach((tab) => {
      const btn = document.querySelector(`[data-lab-tab="${tab.id}"]`);
      if (btn) btn.textContent = tab.label + (done.has(tab.id) ? " ✓" : "");
    });
  }

  function labsHTML() {
    const done = labsDoneSet();
    const tabs = LAB_TABS.map((tab) => `<button type="button" class="choice-btn${activeLab === tab.id ? " is-selected" : ""}" data-lab-tab="${tab.id}" aria-pressed="${activeLab === tab.id}">${tab.label}${done.has(tab.id) ? " ✓" : ""}</button>`).join("");
    const trainCards = TRAIN_CARDS.map((card, index) => `<button type="button" class="lab-photo-card${trainPicks.has(index) ? " is-selected" : ""}" data-train-pick="${index}" aria-pressed="${trainPicks.has(index)}"><img src="assets/labs/${card.img}.webp" alt="${esc(card.name)}" loading="lazy" decoding="async" /><span><b>${esc(card.name)}</b><br>دسته: ${esc(card.type)}${trainPicks.has(index) ? " ✓" : ""}</span></button>`).join("");
    const promptGroups = PROMPT_CHOICES.map((group) => `<p class="lab-choice-title"><b>${group.title}</b></p>` + group.options.map((option) => `<button type="button" class="lab-choice${promptLabState[group.key] === option ? " is-selected" : ""}" data-prompt-lab="${esc(group.key)}" data-prompt-value="${esc(option)}" aria-pressed="${promptLabState[group.key] === option}">${esc(option)}</button>`).join("")).join("");
    const promptEntries = Object.entries(promptLabState);
    const newsCheckButtons = NEWS_CHECKS.map((check, index) => `<button type="button" class="lab-choice${newsChecks.has(index) ? " is-selected" : ""}" data-news-check="${index}" aria-pressed="${newsChecks.has(index)}">${esc(check)}</button>`).join("");
    const privacyItems = PRIVACY_ITEMS.map((item, index) => `<button type="button" class="lab-choice${privacySend.has(index) ? " is-selected" : ""}" data-privacy-lab="${index}" aria-pressed="${privacySend.has(index)}">${privacySend.has(index) ? "می‌فرستم" : "نمی‌فرستم"}: ${esc(item.name)}</button>`).join("");
    const privacyRisk = Math.min(100, Array.from(privacySend).reduce((sum, index) => sum + PRIVACY_ITEMS[index].risk, 0));
    const agentGroups = AGENT_LAB_CHOICES.map((group) => `<p class="lab-choice-title"><b>${group.title}</b></p>` + group.options.map((option) => `<button type="button" class="lab-choice${agentLabState[group.key] === option ? " is-selected" : ""}" data-agent-lab="${esc(group.key)}" data-agent-value="${esc(option)}" aria-pressed="${agentLabState[group.key] === option}">${esc(option)}</button>`).join("")).join("");
    const panels = {
      model: `${labHead(1, "مدل را آموزش بده، بعد امتحانش کن", "<b>مأموریت سارا:</b> برای نشریه مدرسه یک مدل می‌خواهیم که عکس‌ها را به دو دسته «طبیعت» و «فناوری و ساخته انسان» تقسیم کند. تو داده آموزش را انتخاب می‌کنی؛ اگر داده‌ات یک‌طرفه باشد، مدل هم اشتباه یاد می‌گیرد.", ["از ۸ عکس زیر، ۶ عکس برای آموزش مدل انتخاب کن.", "دکمه آموزش را بزن تا مدل از انتخاب‌های تو یاد بگیرد.", "مدل یک عکس تازه را حدس می‌زند؛ ببین درست گفت یا نه و چرا."])}
        <div class="lab-photo-grid">${trainCards}</div>
        <button type="button" class="btn btn--gold lab-guess" data-train-lab>مدل را با عکس‌های انتخابی من آموزش بده</button>
        <p class="lab-result" id="train-lab-result" role="status">${trainPicks.size === 6 ? "شش عکس انتخاب شد. حالا دکمه آموزش را بزن." : trainPicks.size ? `${toFa(trainPicks.size)} عکس از ${toFa(6)} عکس انتخاب شده است.` : "هنوز مدلی آموزش نداده‌ای. اول ۶ عکس انتخاب کن."}</p>`,
      prompt: `${labHead(2, "دستور دقیق بساز", "<b>مأموریت کیان:</b> برای جشنواره مدرسه پوستر می‌خواهیم. دستور مبهم مثل «یک پوستر خوب بساز» نتیجه شانسی می‌دهد. تو چهار بخش دستور را کامل می‌کنی و پوستر همان لحظه جلوی چشمت ساخته می‌شود.", ["موضوع و مخاطب را انتخاب کن.", "سبک و رنگ را مشخص کن.", "دستور کامل و امتیاز وضوحش را ببین."])}
        <div class="lab-split"><div>${promptGroups}</div>
        <figure class="lab-poster"><img src="assets/labs/poster.webp" alt="روبو، سارا و کیان در کارگاه سازنده" loading="lazy" decoding="async" /><figcaption id="poster-lab-text">${promptEntries.length ? promptEntries.map(([key, value]) => `<b>${esc(key)}:</b> ${esc(value)}`).join("<br>") : "هنوز دستوری نساخته‌ای؛ از سمت راست انتخاب کن."}</figcaption></figure></div>
        <p class="lab-result" id="prompt-lab-result" role="status">امتیاز وضوح دستور: ${toFa(promptEntries.length)} از ${toFa(3)}.${promptEntries.length === 3 ? " دستور کامل شد؛ حالا هوش مصنوعی دقیقاً می‌داند چه بسازد." : " هر انتخاب، یک بخش نامعلوم را معلوم می‌کند."}</p>`,
      news: `${labHead(3, "کارآگاه خبر", "<b>مأموریت روبو:</b> این پیام در گروه مدرسه پخش شده است. قبل از فرستادن برای بقیه، سه نشانه را بررسی کن: چه کسی گفته، چه تاریخی دارد و منبع دیگری هم آن را تأیید می‌کند یا نه.", ["پیام را کامل بخوان.", "هر سه بررسی را انجام بده.", "تصمیم بگیر: بفرستم یا نه؟"])}
        <div class="lab-split"><div class="lab-phone"><small>گروه مدرسه · فرستنده: حساب بدون نام · بدون تاریخ</small><h4>جشنواره مدرسه لغو شد!</h4><p>همه برنامه‌های فردا لغو شده. سریع برای همه بفرستید تا کسی بی‌خبر نماند!</p><p><b>بررسی‌های تو:</b></p>${newsCheckButtons}</div>
        <img class="lab-side-img" src="assets/labs/news.webp" alt="روبو، سارا و کیان در حال بررسی خبر جشنواره" loading="lazy" decoding="async" /></div>
        <button type="button" class="btn btn--gold lab-guess" data-news-decision>تصمیم من: فعلاً نمی‌فرستم</button>
        <p class="lab-result" id="news-lab-result" role="status">هنوز تصمیم نگرفته‌ای. اول هر سه بررسی را انجام بده.</p>`,
      privacy: `${labHead(4, "سپر حریم خصوصی", "<b>مأموریت سارا:</b> یک بازی تازه برای ساخت حساب این اطلاعات را می‌خواهد. روی هر مورد بزن تا مشخص کنی «می‌فرستم» یا «نمی‌فرستم». بعضی اطلاعات برای بازی لازم نیستند و فرستادنشان خطر دارد.", ["هر شش مورد را بخوان.", "برای هر مورد تصمیم بگیر.", "میزان خطر و دلیلش را ببین."])}
        <div class="lab-split"><img class="lab-side-img" src="assets/labs/privacy.webp" alt="روبو، سارا و کیان و سپر حریم خصوصی" loading="lazy" decoding="async" /><div>${privacyItems}</div></div>
        <p><b>میزان خطر اطلاعات ارسالی</b></p><div class="lab-meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${privacyRisk}" aria-label="میزان خطر اطلاعات ارسالی"><i id="privacy-risk-bar" style="width:${privacyRisk}%"></i></div>
        <p class="lab-result" id="privacy-lab-result" role="status">${privacySend.size ? `<b>خطر: ${toFa(privacyRisk)} از ${toFa(100)}.</b><br>` + Array.from(privacySend).map((index) => esc(PRIVACY_ITEMS[index].why)).join("<br>") : "هنوز چیزی انتخاب نکرده‌ای."}</p>`,
      agent: `${labHead(5, "ایجنت امن بساز", "<b>مأموریت کیان:</b> ایجنت یعنی دستیاری که خودش قدم برمی‌دارد. برای کتابخانه مدرسه یک ایجنت طراحی کن: هدفش را بده، ابزارهایش را انتخاب کن و قانون ایمنی بگذار؛ بعد اجراش کن و ببین چه می‌شود.", ["هدف ایجنت را انتخاب کن.", "ابزارهای مجاز را مشخص کن.", "قانون ایمنی بگذار و اجرا کن."])}
        <div class="lab-split"><div>${agentGroups}</div>
        <img class="lab-side-img" src="assets/labs/agent.webp" alt="روبو، سارا و کیان در کارگاه طراحی ایجنت" loading="lazy" decoding="async" /></div>
        <button type="button" class="btn btn--gold lab-guess" data-run-agent-lab>ایجنت را اجرا کن</button>
        <p class="lab-result" id="agent-lab-result" role="status">هنوز ایجنتی نساخته‌ای. هدف، ابزار و قانون را انتخاب کن.</p>`,
    };
    return `
        <section class="robo-card robo-labs" aria-label="آزمایشگاه‌های تعاملی روبو">
          <figure class="robo-section-head"><img src="assets/sections/section-labs.webp" alt="روبو، سارا و کیان روبه دوربین در آزمایشگاه روبو" width="1280" height="720" loading="lazy" decoding="async" /><figcaption>هر آزمایشگاه یک مأموریت از روبو، سارا و کیان است.</figcaption></figure>
          <h2 class="robo-card__title">🧪 آزمایشگاه‌های روبو</h2>
          <p class="robo-card__muted">برای ۱۰ تا ۱۵ سال. در هر آزمایشگاه اول معلوم است چرا انجامش می‌دهی، بعد قدم‌به‌قدم خودت انجامش می‌دهی و نتیجه را همان لحظه می‌بینی. انجام‌شده‌ها با ✓ مشخص‌اند.</p>
          <div class="lab-tabs">${tabs}</div>
          <div class="lab-panel">${panels[activeLab] || panels.model}</div>
        </section>`;
  }

  function builderState() {
    const saved = readJSON(KEYS.builder, {});
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  }
  function wsGallery() {
    const saved = builderState();
    return Array.isArray(saved.gallery) ? saved.gallery : [];
  }
  function wsGalleryHTML(gallery) {
    return gallery.length
      ? gallery.map((item) => `<figure class="ws-gallery-item">${item.img ? `<img src="${item.img}" alt="کارت محصول ${esc(item.name)}" />` : ""}<figcaption>${esc(item.name)} — نسخه ${toFa(item.version || 1)} — دقت ${item.score === null || item.score === undefined ? "—" : toFa(item.score) + " از " + toFa(4)} — ${esc(item.date || "")}</figcaption></figure>`).join("")
      : `<p class="robo-card__muted">هنوز محصولی نساخته‌ای.</p>`;
  }
  function builderHTML() {
    const labels = ws.labels;
    const n = labels.filter((x) => x === "nature").length;
    const t = labels.filter((x) => x === "tech").length;
    const done = n + t;
    const correct = WS_DATA.filter((d, i) => labels[i] === d.real).length;
    const balance = done === 8 ? Math.round(Math.min(n, t) / Math.max(n, t) * 100) : 0;
    const steps = ["مأموریت", "داده", "ساخت", "امتحان", "محصول"].map((label, i) => {
      const num = i + 1;
      const cls = num < ws.step ? " is-done" : num === ws.step ? " is-on" : "";
      return `<span class="ws-step${cls}">${toFa(num)}. ${label}</span>`;
    }).join("");
    const photoCards = WS_DATA.map((d, i) => `
      <div class="ws-photo${labels[i] ? " is-" + labels[i] : ""}">
        <img src="assets/workshop/${d.img}.webp" alt="عکس ${esc(d.name)}" loading="lazy" decoding="async" />
        <span class="ws-photo__tag">${labels[i] === "nature" ? "برچسب: طبیعت ✓" : labels[i] === "tech" ? "برچسب: فناوری ✓" : "برچسب این عکس چیست؟"}</span>
        <span class="ws-label-btns">
          <button type="button" class="ws-lb${labels[i] === "nature" ? " is-selected" : ""}" data-ws-label="${i}" data-ws-value="nature" aria-pressed="${labels[i] === "nature"}">طبیعت</button>
          <button type="button" class="ws-lb${labels[i] === "tech" ? " is-selected" : ""}" data-ws-label="${i}" data-ws-value="tech" aria-pressed="${labels[i] === "tech"}">فناوری</button>
        </span>
      </div>`).join("");
    let testHTML = "";
    if (ws.tested) {
      const acc = (cat) => {
        const idx = WS_DATA.map((d, i) => i).filter((i) => WS_DATA[i].real === cat);
        return idx.filter((i) => labels[i] === cat).length / idx.length;
      };
      const conf = { nature: { nature: 0, tech: 0 }, tech: { nature: 0, tech: 0 } };
      const rows = WS_TEST.map((x, i) => {
        const guess = (acc(x.real) >= 0.75 && Math.min(n, t) >= 3) ? x.real : (n >= t ? "nature" : "tech");
        conf[x.real][guess]++;
        const good = guess === x.real;
        return `<div class="ws-test-row"><img src="assets/workshop/${x.img}.webp" alt="عکس تازه: ${esc(x.name)}" loading="lazy" decoding="async" /><div>عکس تازه ${toFa(i + 1)}: ${esc(x.name)}<br>حدس مدل: <b>${guess === "nature" ? "طبیعت" : "فناوری"}</b> — جواب درست: <b>${x.real === "nature" ? "طبیعت" : "فناوری"}</b> ${good ? "✓" : "✗"}</div></div>`;
      }).join("");
      testHTML = `
        <div class="${ws.score >= 3 ? "lab-result" : "ws-warn"}" role="status">نتیجه امتحان: <b>${toFa(ws.score)} از ${toFa(4)}</b> عکس درست دسته‌بندی شد.
        ${ws.score >= 3 ? "به هدف مأموریت رسیدی." : "هنوز به هدف ۳ از ۴ نرسیده‌ای؛ برگرد برچسب‌ها و تعادل داده را اصلاح کن، بعد دوباره امتحان کن."}
        <br>پیش‌بینی تو: ${toFa(ws.prediction)} از ${toFa(4)} — ${ws.prediction === ws.score ? "دقیقاً درست پیش‌بینی کردی." : "با نتیجه فرق داشت؛ همین تفاوت، جای یادگیری است."}</div>
        ${rows}
        <details class="ws-deep"><summary>عمیق‌تر ببین (۱۳ تا ۱۵ سال)</summary>
          <p>عکس‌های آموزش و عکس‌های امتحان جدا هستند؛ اگر مدل را با همان عکس‌های آموزش امتحان کنیم، نمره‌اش الکی بالا می‌رود. جدول زیر نشان می‌دهد خطاها کجا بوده‌اند:</p>
          <table class="ws-table"><tr><th>جواب درست</th><th>مدل گفت طبیعت</th><th>مدل گفت فناوری</th></tr>
          <tr><td>طبیعت</td><td>${toFa(conf.nature.nature)}</td><td>${toFa(conf.nature.tech)}</td></tr>
          <tr><td>فناوری</td><td>${toFa(conf.tech.nature)}</td><td>${toFa(conf.tech.tech)}</td></tr></table>
          <p class="robo-card__muted">اگر بیشتر خطاها در یک دسته‌اند، داده همان دسته کم یا برچسب‌هایش ضعیف بوده است. داده بیشتر همیشه کافی نیست؛ داده باید نماینده عکس‌های واقعی باشد.</p>
        </details>
        <h3>خودارزیابی من</h3>
        ${["می‌توانم بگویم مدل از چه داده‌ای یاد گرفت", "می‌توانم دلیل یک خطای مدل را توضیح بدهم", "می‌دانم قبل از چاپ، انسان باید نتیجه را بررسی کند"].map((text, i) => `<label class="ws-check"><input type="checkbox" data-ws-self="${i}" ${ws.self.has(i) ? "checked" : ""} /> ${text}</label>`).join("")}
        ${ws.score < 3 ? `<button type="button" class="btn btn--ghost lab-guess" data-ws-go="2">برگردم داده را اصلاح کنم</button>` : ""}
        <button type="button" class="btn btn--gold lab-guess" data-ws-go="5">برویم سراغ کارت محصول</button>`;
    }
    const gallery = wsGallery();
    const galleryHTML = wsGalleryHTML(gallery);
    const panels = {
      1: `<h3>قدم ۱ — مأموریت امروز</h3>
        <div class="lab-mission">نشریه مدرسه هر هفته صدها عکس می‌گیرد. عکس‌ها قاطی شده‌اند: بعضی <b>طبیعت</b>‌اند و بعضی <b>فناوری</b>. مأموریت تو: یک <b>مرتب‌ساز عکس</b> بسازی که عکس تازه را خودش در دسته درست بگذارد.</div>
        <div class="ws-recap"><b>یادت هست؟</b> در قسمت‌های داده و حدس دیدیم هوش مصنوعی از مثال‌ها الگو می‌گیرد و گاهی اشتباه حدس می‌زند. امروز همان را خودت می‌سازی و امتحان می‌کنی.</div>
        <p>سردبیر نشریه می‌گوید: «عکس اشتباه اگر چاپ شود، خواننده گمراه می‌شود؛ پس قبل از چاپ، یک انسان هم باید دسته‌بندی را نگاه کند.» محصول تو کمک می‌کند، ولی تصمیم نهایی با انسان است.</p>
        <p class="robo-card__muted">هدف روشن: در پایان، محصولت باید دست‌کم ۳ عکس تازه از ۴ عکس را درست دسته‌بندی کند. زمان: حدود ۱۵ دقیقه. بدون اینترنت و بدون اطلاعات شخصی. عکس خودت یا دیگران را بدون اجازه وارد هیچ ابزاری نکن؛ اینجا فقط با عکس‌های آماده کارگاه کار می‌کنیم.</p>
        <button type="button" class="btn btn--gold lab-guess" data-ws-go="2">شروع ساخت</button>`,
      2: `<h3>قدم ۲ — داده واقعی جمع کن</h3>
        <p>این ۸ عکس واقعی‌اند. زیر هر عکس دکمه «طبیعت» یا «فناوری» را بزن تا برچسبش مشخص شود. مدل تو فقط از همین برچسب‌ها یاد می‌گیرد؛ اگر برچسبی اشتباه باشد، محصولت هم اشتباه می‌کند.</p>
        <div class="ws-photo-grid">${photoCards}</div>
        <div class="lab-meter" role="progressbar" aria-valuemin="0" aria-valuemax="8" aria-valuenow="${done}" aria-label="پیشرفت برچسب‌زدن"><i style="width:${done / 8 * 100}%"></i></div>
        <p class="robo-card__muted" role="status">پیشرفت: ${toFa(done)} از ${toFa(8)} عکس برچسب خورده است (${toFa(n)} طبیعت و ${toFa(t)} فناوری). ${done < 8 ? "هر ۸ عکس را برچسب بزن تا مدل ساخته شود." : "آماده ساخت است."}</p>
        <button type="button" class="btn btn--gold lab-guess" data-ws-build ${done === 8 ? "" : "disabled"}>مدلم را بساز</button>`,
      3: `<h3>قدم ۳ — مدل ساخته شد</h3>
        <p>مدل تو از ۸ عکس برچسب‌خورده یاد گرفت: ${toFa(n)} طبیعت و ${toFa(t)} فناوری. از این ۸ برچسب، ${toFa(correct)} برچسب درست بود.</p>
        <div class="lab-meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${balance}" aria-label="تعادل داده"><i style="width:${balance}%"></i></div>
        <p class="robo-card__muted">${balance >= 70 ? "داده‌ات متعادل است؛ مدل هر دو دسته را خوب می‌شناسد." : "داده‌ات یک‌طرفه است؛ مدل دسته کم‌عکس را ضعیف می‌شناسد و ممکن است حدسش به سمت دسته پرعکس بچربد."}</p>
        <h3>قدم ۴ — کیان امتحانش می‌کند</h3>
        <p>کیان ۴ عکس تازه آورده که مدل تو ندیده است. اول پیش‌بینی کن، بعد دکمه را بزن تا حدس مدل و جواب درست را کنار هم ببینی.</p>
        <div class="ws-recap"><b>قبل از امتحان پیش‌بینی کن:</b> فکر می‌کنی مدلت چند عکس تازه را درست می‌گوید؟
        ${[4, 3, 2].map((v) => `<label class="ws-check"><input type="radio" name="ws-pred" value="${v}" data-ws-pred="${v}" ${ws.prediction === v ? "checked" : ""} /> ${v === 4 ? "هر ۴ عکس درست می‌شود" : v === 3 ? "۳ عکس درست می‌شود" : "۲ عکس یا کمتر درست می‌شود"}</label>`).join("")}</div>
        <p class="robo-card__muted">شفاف بگوییم: این یک مدل ساده آموزشی داخل اپ است. مدل واقعی از ویژگی‌های خود عکس‌ها الگو می‌گیرد؛ مدل ما اثر برچسب و تعادل داده را نشان می‌دهد. مدل احساس و فهم انسانی ندارد؛ فقط الگو را دنبال می‌کند.</p>
        <button type="button" class="btn btn--gold lab-guess" data-ws-test>عکس‌های تازه را امتحان کن</button>
        <p class="lab-result" id="ws-test-msg" role="status" hidden></p>
        ${testHTML}`,
      5: `<h3>قدم ۵ — کارت محصول تو</h3>
        <p>برای محصولت اسم انتخاب کن. کارت محصول با اسم، دقت امتحان و تعداد داده‌ات ساخته می‌شود؛ می‌توانی دانلودش کنی و در گالری کارگاه ذخیره می‌شود.</p>
        <input type="text" id="ws-prod-name" class="ws-input" maxlength="24" value="${esc(ws.productName)}" aria-label="اسم محصول" />
        <button type="button" class="btn btn--gold lab-guess" data-ws-card aria-disabled="${ws.cardMade}">${ws.cardMade ? "کارت محصول ساخته شد ✓" : "کارت محصولم را بساز"}</button>
        <canvas id="ws-card-canvas" width="800" height="500" class="ws-canvas" hidden></canvas>
        <button type="button" class="btn btn--ghost lab-guess" data-ws-download hidden>دانلود کارت محصول</button>
        <div class="lab-result" id="ws-done-box" role="status" hidden></div>
        <h3>گالری کارگاه من</h3>
        <p class="robo-card__muted">محصول‌هایی که ساخته‌ای اینجا ذخیره می‌شوند و دفعه بعد هم هستند.</p>
        <div class="ws-gallery">${galleryHTML}</div>
        <button type="button" class="btn btn--ghost lab-guess" data-ws-restart>نسخه بعدی را با داده بهتر بساز</button>`,
    };
    return `
        <section class="robo-card robo-builder${ws.bigText ? " ws-big" : ""}" aria-label="کارگاه سازنده روبو">
          <figure class="robo-section-head"><img src="assets/sections/section-workshop.webp" alt="روبو، سارا و کیان روبه دوربین در کارگاه چوبی و مسی سازنده" width="1280" height="720" loading="lazy" decoding="async" /><figcaption>سارا می‌سازد، کیان آزمایش می‌کند و روبو قانون ایمنی را یادآوری می‌کند.</figcaption></figure>
          <h2 class="robo-card__title">🛠️ کارگاه سازنده روبو</h2>
          <p class="robo-card__muted">اینجا آزمایش نمی‌کنی؛ یک محصول واقعی می‌سازی، امتحانش می‌کنی و کارت محصولت را ذخیره می‌کنی.</p>
          <button type="button" class="btn btn--ghost btn--sm" data-ws-bigtext aria-pressed="${ws.bigText}">${ws.bigText ? "کوچک‌کردن متن" : "بزرگ‌تر کردن متن"}</button>
          <div class="ws-roles"><div><b>سارا</b><br>می‌سازد</div><div><b>کیان</b><br>امتحان می‌کند</div><div><b>روبو</b><br>قانون ایمنی را یادآوری می‌کند</div></div>
          <p class="robo-card__muted">نقش‌ها ثابت نیستند؛ دفعه بعد سارا امتحان می‌کند و کیان می‌سازد.</p>
          <div class="ws-steps">${steps}</div>
          <div class="lab-panel">${panels[ws.step] || panels[1]}</div>
          <details class="ws-deep"><summary>برای والدین</summary>
            <p>در این کارگاه کودک چرخه واقعی ساخت را تجربه می‌کند: مسئله روشن، جمع‌کردن و برچسب‌زدن داده، ساخت مدل، امتحان با داده تازه، دیدن خطا و اصلاح. همه‌چیز داخل دستگاه انجام می‌شود؛ هیچ عکس یا اطلاعات شخصی فرستاده نمی‌شود. سطح ۱ (۱۰ تا ۱۲ سال): همین مسیر راهنما. سطح ۲ (۱۳ تا ۱۵ سال): داده یک‌طرفه بسازد، اثر سوگیری را پیش‌بینی کند و بعد با داده متعادل مقایسه کند. این مسیر با چارچوب‌های آموزش هوش مصنوعی یونسکو، OECD و AI4K12 هم‌جهت است: ساخت، آزمون، اخلاق و مسئولیت انسانی. عکس‌های این کارگاه برای همین اپ ساخته شده‌اند؛ همین احترام به حق عکس، بخشی از آموزش است. کار آفلاین داخل دستگاه، هم حریم کودک را نگه می‌دارد و هم مصرف انرژی کمتری دارد.</p>
          </details>
          <p class="robo-safety">🔒 همه‌چیز داخل اپ و آفلاین است؛ چت آزاد با غریبه و ارسال اطلاعات شخصی وجود ندارد.</p>
        </section>`;
  }

  function badges12HTML(episodes) {
    const done = labsDoneSet();
    const builder = builderState();
    const plan = planState();
    const best = loadBestBadge();
    const ep = (n) => episodeDone(episodes.find((item) => Number(item.number) === n));
    const episodeDays = Object.values(plan.days || {}).filter((day) => day && day.episode).length;
    const streakDays = Math.max(episodeDays, planStreak(plan));
    const galleryCount = Array.isArray(builder.gallery) ? builder.gallery.length : 0;
    /* شرط تازه مهارتی است؛ شرط قبلی (legacy) هم نگه داشته شده تا نشان گرفته‌شده هیچ کاربری از دست نرود. */
    const badges = [
      { id: "start", img: "path-01", tag: "کنجکاوی", name: "شروع سفر", condition: "قسمت ۱ را تمام کن و به سؤال پایانی‌اش جواب بده", cur: ep(1) ? 1 : 0, total: 1, earned: ep(1), legacy: ep(1) },
      { id: "data", img: "path-02", tag: "داده و مدل", name: "آزمایشگر داده", condition: "در ۳ آزمایشگاه، پیش‌بینی‌ات را قبل از دیدن نتیجه ثبت کن", cur: Math.min(done.size, 3), total: 3, earned: done.size >= 3, legacy: done.size >= 3 },
      { id: "prompt", img: "path-03", tag: "دستور دقیق", name: "دستورنویس روشن", condition: "در آزمایشگاه دستور دقیق، دستوری بنویس که هر ۴ بخشش روشن باشد", cur: done.has("prompt") ? 1 : 0, total: 1, earned: done.has("prompt"), legacy: done.has("prompt") },
      { id: "news", img: "path-04", tag: "بررسی منبع", name: "کارآگاه خبر", condition: "در آزمایشگاه کارآگاه خبر، خبر جعلی را با دلیل پیدا کن", cur: done.has("news") ? 1 : 0, total: 1, earned: done.has("news"), legacy: ep(14) },
      { id: "privacy", img: "path-05", tag: "حریم خصوصی", name: "نگهبان حریم", condition: "در آزمایشگاه سپر حریم، همه اطلاعات شخصی را درست جدا کن", cur: done.has("privacy") ? 1 : 0, total: 1, earned: done.has("privacy"), legacy: ep(15) },
      { id: "deepfake", img: "path-06", tag: "جعل عمیق", name: "شکارچی جعل", condition: "قسمت ۱۶ را تمام کن و چالش تشخیص جعل را درست انجام بده", cur: ep(16) ? 1 : 0, total: 1, earned: ep(16), legacy: ep(16) },
      { id: "learner", img: "path-07", tag: "یادگیری با هوش مصنوعی", name: "یادگیرنده هوشمند", condition: "قسمت ۱۷ را تمام کن و برنامه یادگیری خودت را بنویس", cur: ep(17) ? 1 : 0, total: 1, earned: ep(17), legacy: ep(17) },
      { id: "fair", img: "path-08", tag: "عدالت و سوگیری", name: "بازی‌ساز منصف", condition: "قسمت ۱۸ را تمام کن و قانون منصفانه بازی را انتخاب کن", cur: ep(18) ? 1 : 0, total: 1, earned: ep(18), legacy: ep(18) },
      { id: "builder", img: "path-09", tag: "ساختن محصول", name: "سازنده جوان", condition: "در کارگاه سازنده، مدل بساز و کارت محصولت را ذخیره کن", cur: galleryCount > 0 || builder.modelDone ? 1 : 0, total: 1, earned: galleryCount > 0 || !!builder.modelDone, legacy: ep(19) && !!builder.modelDone },
      { id: "agent", img: "path-10", tag: "ایجنت امن", name: "طراح ایجنت", condition: "در آزمایشگاه ایجنت امن، ایجنتی با قانون توقف و اجازه انسان بساز", cur: done.has("agent") || builder.agentDone ? 1 : 0, total: 1, earned: done.has("agent") || !!builder.agentDone, legacy: !!builder.agentDone || done.has("agent") },
      { id: "streak", img: "path-11", tag: "پیوستگی", name: "مسیر پیوسته", condition: "۷ روز، هر روز یک قسمت تازه را واقعاً تمام کن", cur: Math.min(streakDays, 7), total: 7, earned: streakDays >= 7, legacy: planStreak(plan) >= 7 },
      { id: "conqueror-path", img: "path-12", tag: "آزمون پایانی", name: "فاتح جزیره‌ها", condition: "در آزمون قسمت ۲۰ دست‌کم ۷ پاسخ درست از ۹ پاسخ بده", cur: best ? Math.min(best.bestScore, 9) : 0, total: 9, earned: !!best && best.bestScore >= 7, legacy: !!best },
    ];
    /* نشان گرفته‌شده برای همیشه می‌ماند: اجتماع شرط تازه، شرط قبلی و رکورد ذخیره‌شده. */
    const stored = new Set(safeArray(readJSON(KEYS.pathBadges, [])).filter((x) => typeof x === "string"));
    badges.forEach((b) => { b.earned = b.earned || b.legacy || stored.has(b.id); if (b.earned) { stored.add(b.id); b.cur = Math.max(b.cur, b.total === 9 ? b.cur : b.total); } });
    writeJSON(KEYS.pathBadges, Array.from(stored));
    const firstLocked = badges.findIndex((b) => !b.earned);
    const html = badges.map((b, i) => {
      const percent = Math.round((Math.min(b.cur, b.total) / b.total) * 100);
      const status = b.earned ? "گرفته شد" : i === firstLocked ? "نشان بعدی تو" : "هنوز گرفته نشده";
      return `<article class="path-badge${b.earned ? " is-earned" : i === firstLocked ? " is-next" : " is-locked"}"><img src="assets/badges/${b.img}.webp" alt="مدالیون نشان ${b.name}" width="360" height="360" loading="lazy" decoding="async" /><span class="path-badge__tag">${b.tag}</span><strong>${b.name}</strong><p>${b.condition}</p><span class="path-badge__bar" role="progressbar" aria-valuemin="0" aria-valuemax="${b.total}" aria-valuenow="${Math.min(b.cur, b.total)}" aria-label="پیشرفت نشان ${b.name}"><i style="width:${percent}%"></i></span><small>${status} • پیشرفت: ${toFa(Math.min(b.cur, b.total))} از ${toFa(b.total)}</small></article>`;
    }).join("");
    return `
        <section class="robo-card" aria-label="نشان‌های مسیر روبو">
          <figure class="robo-section-head"><img src="assets/sections/section-badges.webp" alt="روبو، سارا و کیان روبه دوربین زیر نشان‌های رنگی مسیر در تراس جشن جزیره‌ها" width="1280" height="720" loading="lazy" decoding="async" /><figcaption>هر نشان را روبو، سارا و کیان با هم به تو می‌دهند.</figcaption></figure>
          <h2 class="robo-card__title">نشان‌های مسیر روبو</h2>
          <p class="robo-card__muted">هر نشان برای یک مهارت واقعی است، نه فقط خواندن. نشان گرفته‌شده رنگی و روشن است؛ نشان گرفته‌نشده خاکستری است و شرط و پیشرفتت زیرش نوشته شده تا بدانی قدم بعدی چیست.</p>
          <div class="path-badges">${html}</div>
          <p class="robo-safety">برای والدین: شرط هر نشان به انجام واقعی کار گره خورده است: پیش‌بینی قبل از نتیجه، دلیل آوردن، جدا کردن اطلاعات شخصی، ساختن محصول و آزمون پایانی. این طراحی با چارچوب‌های بین‌المللی آموزش هوش مصنوعی هم‌جهت است؛ این اپ وابسته یا مورد تأیید آن سازمان‌ها نیست.</p>
        </section>`;
  }

  function seasonPathHTML(episodes, total) {
    const next = episodes.find((episode) => !hasReachedLastPage(episode) && isEpisodeUnlocked(episode))
      || episodes.find((episode) => !hasReachedLastPage(episode)) || null;
    const nodes = Array.from({ length: total }, (_, index) => {
      const number = index + 1;
      const episode = episodes.find((item) => Number(item.number) === number);
      if (!episode) return `<span class="path-node is-locked" aria-label="قسمت ${toFa(number)} هنوز منتشر نشده">${toFa(number)}</span>`;
      const access = episodeAccess(episode);
      if (hasReachedLastPage(episode)) {
        const review = access.savedProgress;
        return `<a class="path-node is-done${review ? " is-review" : ""}" href="#/episode/${episode.id}" aria-label="قسمت ${toFa(number)} ${review ? "از پیشرفت قبلی؛ باز برای مرور" : "تمام شده؛ باز برای مرور"}" title="قسمت ${toFa(number)}${review ? " · مرور" : ""}">✓</a>`;
      }
      if (!access.locked) return `<a class="path-node${next && next.id === episode.id ? " is-now" : ""}${access.reason === "free" ? " is-free" : ""}" href="#/episode/${episode.id}" aria-label="قسمت ${toFa(number)} باز است" title="قسمت ${toFa(number)}">${toFa(number)}</a>`;
      const lockClass = access.reason === "purchase" ? " is-purchase-locked" : access.reason === "timer" ? " is-timer-locked" : "";
      return `<button type="button" class="path-node is-locked${lockClass}" data-path-locked="${episode.id}" aria-label="قسمت ${toFa(number)} قفل است؛ ${esc(lockedEpisodeMessage(episode))}" title="قسمت ${toFa(number)}">${toFa(number)}</button>`;
    }).join("");
    return `
        <section class="robo-card" aria-label="مسیر ${toFa(total)} قسمت فصل اول">
          <h2 class="robo-card__title">🗺️ مسیر ${toFa(total)} قسمت فصل اول</h2>
          <div class="season-path">${nodes}</div>
          <p class="robo-card__muted">قسمت‌های ۱ و ۲ رایگان‌اند. بعد از تمام‌کردن هر قسمت، قسمت بعدی با تایمر ۲۴ ساعته باز می‌شود. قسمت‌های خوانده‌شده همیشه برای مرور آزادند.</p>
        </section>`;
  }

  function trustPillsHTML() {
    return `
        <div class="trust-pills" aria-label="ویژگی‌های برنامه">
          <span class="trust-pill">📴 کاملاً آفلاین</span>
          <span class="trust-pill">🚫 بدون تبلیغ</span>
          <span class="trust-pill">⭐ ۱۰ تا ۱۵ سال</span>
        </div>`;
  }

  function sectionBackHTML() {
    return `<a class="section-back" href="#/season/1">→ خانهٔ فصل اول</a>`;
  }

  function progressHTML(episodes) {
    const available = episodes.length;
    const total = getPlannedTotal();
    const readCount = episodes.filter((episode) => state.read.has(episode.id)).length;
    const percent = total ? Math.min(100, Math.round((readCount / total) * 100)) : 0;
    const nextEpisode = episodes.find((episode) => !state.read.has(episode.id)) || null;
    const allAvailableRead = available > 0 && readCount === available;
    const fullyComplete = allAvailableRead && available >= total;
    const dots = Array.from({ length: total }, (_, index) => {
      const number = index + 1;
      const episode = episodes.find((item) => Number(item.number) === number);
      const isRead = episode && state.read.has(episode.id);
      return `<span class="${isRead ? "is-read" : ""}" title="قسمت ${toFa(number)}"></span>`;
    }).join("");
    let progressSub;
    if (available === 0) {
      progressSub = "قسمت‌ها در حال بارگذاری‌اند؛ اگر نیامدند، اتصال اینترنت را بررسی کن.";
    } else if (fullyComplete) {
      progressSub = `${toFa(readCount)} از ${toFa(total)} قسمت را خوانده‌ای؛ آفرین، همهٔ ماجراجویی را تمام کردی! 🎉`;
    } else if (allAvailableRead) {
      progressSub = `${toFa(readCount)} از ${toFa(total)} قسمت را خوانده‌ای؛ همهٔ قسمت‌های در دسترس را تمام کردی.`;
    } else {
      progressSub = `${toFa(readCount)} از ${toFa(total)} قسمت را خوانده‌ای.`;
    }
    let sideHTML;
    if (available === 0) {
      sideHTML = `<span class="progress-card__next-label">فصل اول</span>
        <span class="progress-card__next-title">هر ۲۰ قسمت فصل اول «جزیره‌های شناور» منتشر شده‌اند.</span>
        <a class="btn btn--gold btn--sm" href="#/season/1">دیدن قسمت‌های فصل اول ${ICONS.arrow}</a>`;
    } else if (nextEpisode) {
      sideHTML = `<span class="progress-card__next-label">قسمت بعدی برای تو</span>
        <span class="progress-card__next-title">${esc(nextEpisode.title)}</span>
        <a class="btn btn--gold btn--sm" href="#/season/1">دیدن قسمت‌های فصل اول ${ICONS.arrow}</a>`;
    } else if (fullyComplete) {
      sideHTML = `<span class="progress-card__next-label">ماجراجویی کامل شد</span>
        <span class="progress-card__next-title">همهٔ ${toFa(total)} قسمت را خوانده‌ای!</span>
        <a class="btn btn--gold btn--sm" href="#/season/1">مرور فصل اول</a>`;
    } else {
      sideHTML = `<span class="progress-card__next-label">فصل اول</span>
        <span class="progress-card__next-title">همهٔ قسمت‌های در دسترس را خوانده‌ای؛ هر ۲۰ قسمت فصل اول منتشر شده‌اند.</span>
        <a class="btn btn--gold btn--sm" href="#/season/1">مرور فصل اول</a>`;
    }
    return `
        <section class="progress-card" aria-label="پیشرفت مطالعه">
          <div>
            <div class="progress-card__head">
              <h2 class="progress-card__title">پیشرفت تو در ماجراجویی</h2>
              <span class="progress-card__percent">${toFa(percent)}٪</span>
            </div>
            <p class="progress-card__sub">${progressSub}</p>
            <div class="progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${readCount}" aria-label="پیشرفت مطالعه"><i style="width:${percent}%"></i></div>
            <div class="progress-dots" aria-hidden="true">${dots}</div>
          </div>
          <div class="progress-card__side">
            ${sideHTML}
            ${profileBadgeHTML()}
          </div>
        </section>
        ${seasonPathHTML(episodes, total)}`;
  }

  function appVersionHTML() {
    return `<p class="app-version" data-app-version>${esc(appVersionText())}</p>`;
  }

  function aboutHTML() {
    const total = getPlannedTotal();
    return `
        <section class="features" aria-label="امکانات برنامه">
          <div class="feature">
            <span class="feature__icon">${ICONS.book}</span>
            <div><h3 class="feature__title">داستان و آموزش</h3><p class="feature__text">${toFa(total)} قسمت کوتاه دربارهٔ هوش مصنوعی</p></div>
          </div>
          <div class="feature">
            <span class="feature__icon">${ICONS.challenge}</span>
            <div><h3 class="feature__title">چالش دو سطحی</h3><p class="feature__text">سطح ۱ برای ۱۰ تا ۱۲ سال، سطح ۲ برای ۱۳ تا ۱۵ سال</p></div>
          </div>
          <div class="feature">
            <span class="feature__icon">${ICONS.download}</span>
            <div><h3 class="feature__title">ذخیره برای آفلاین</h3><p class="feature__text">هر قسمت را که بخوانی، بدون اینترنت هم در دسترس است</p></div>
          </div>
          <div class="feature">
            <span class="feature__icon">${ICONS.shield}</span>
            <div><h3 class="feature__title">فضای امن</h3><p class="feature__text">بدون تبلیغ، چت، کامنت و لینک بیرونی</p></div>
          </div>
        </section>
        <section class="framework-home" aria-label="چارچوب آموزشی">
          ${frameworkBadgeHTML(false)}
        </section>
        ${appVersionHTML()}`;
  }

  function renderSectionPage(route) {
    const episodes = state.episodes;
    const pages = {
      daily: { title: "برنامه روزانه", body: dailyTimerHTML() + planHTML(episodes) },
      labs: { title: "آزمایشگاه‌ها", body: labsHTML() },
      workshop: { title: "کارگاه سازنده", body: builderHTML() },
      badges: { title: "نشان‌های مسیر", body: badges12HTML(episodes) },
      progress: { title: "پیشرفت من", body: progressHTML(episodes) },
      about: { title: "امکانات و چارچوب آموزشی", body: aboutHTML() },
    };
    const page = pages[route];
    return `
      <div class="page page--section">
        <div class="section-topbar">${sectionBackHTML()}<h1>${page.title}</h1></div>
        ${page.body}
      </div>`;
  }

  function homeBannerHTML(banner) {
    const details = banner.details.map((d) => `<i>${d}</i>`).join("");
    return `
          <a class="home-banner${banner.wide ? " home-banner--wide" : ""}" href="${banner.href}" aria-label="${banner.title}؛ ${banner.go}">
            <img src="${banner.img}" alt="${banner.alt}" loading="lazy" decoding="async" />
            <span class="home-banner__body">
              <strong>${banner.title}</strong>
              <span class="home-banner__desc">${banner.desc}</span>
              <span class="home-banner__details">${details}</span>
              <span class="home-banner__go">${banner.go} ${ICONS.arrow}</span>
            </span>
          </a>`;
  }

  function renderHome() {
    const m = readMission1State();
    const s2status = m.completed ? "مأموریت اول انجام شده؛ برج روشن است" : m.started ? (m.phase === "section" ? `مأموریت اول نیمه‌کاره — بخش ${toFa(m.step)} از ۷` : "مأموریت اول نیمه‌کاره — ادامه بده") : "مأموریت اول: برج چشم‌وگوش شهر";
    mediaPreload(["assets/s2/season2-banner.webp"], { delay: 750, timeout: 2400 });
    return `
      <div class="page page--home page--season-gate">
        <h1 class="sr-only">ماجراجویی‌های روبو — انتخاب فصل</h1>
        <div class="season-banners">
          <a class="season-banner season-banner--s1 is-loading" href="#/season/1" data-media-frame aria-label="فصل اول: جزیره‌های شناور — ورود به خانهٔ فصل اول">
            <img class="season-banner__img" data-media-img src="assets/robo-world.webp" alt="فصل اول: جزیره‌های شناور؛ روبو در دنیای جزیره‌های شناور پر از کتاب، هنر، موسیقی و فناوری" width="1600" height="761" fetchpriority="high" decoding="async" />
            ${mediaLoaderHTML()}
            ${mediaErrorHTML()}
            <span class="season-banner__shade" aria-hidden="true"></span>
            <span class="season-banner__body">
              <span class="season-banner__eyebrow">فصل اول</span>
              <strong class="season-banner__title">جزیره‌های شناور</strong>
              <span class="season-banner__desc">۲۰ قسمت داستان تصویری دربارهٔ هوش مصنوعی با روبو، سارا و کیان؛ همراه چالش، آزمایشگاه، کارگاه سازنده و نشان‌های مسیر.</span>
              <span class="season-banner__details"><i>۲۰ قسمت کامل</i><i>۵ آزمایشگاه</i><i>کارگاه سازنده</i><i>۱۲ نشان مسیر</i></span>
              <span class="season-banner__go">ورود به فصل اول ${ICONS.arrow}</span>
            </span>
          </a>
          <a class="season-banner season-banner--s2 is-loading" href="#/season/2" data-media-frame aria-label="فصل دوم: شهر سازنده‌ها — ورود به خانهٔ فصل دوم">
            <img class="season-banner__img" data-media-img src="assets/s2/season2-banner.webp" alt="فصل دوم: شهر سازنده‌ها؛ روبو و مَش ربات در شهر ربات‌های متروکه زیر نور برج چشم‌وگوش" width="1600" height="900" loading="lazy" decoding="async" />
            ${mediaLoaderHTML()}
            ${mediaErrorHTML()}
            <span class="season-banner__shade" aria-hidden="true"></span>
            <span class="season-banner__body">
              <span class="season-banner__eyebrow">فصل دوم</span>
              <strong class="season-banner__title">شهر سازنده‌ها</strong>
              <span class="season-banner__desc">با روبو و مَش ربات به شهر سازنده‌ها برو؛ مأموریت اول «برج چشم‌وگوش شهر» را انجام بده و گذرگاه امن را دوباره روشن کن.</span>
              <span class="season-banner__details"><i>مأموریت اول فعال</i><i>۷ بخش طراحی</i><i>شبیه‌ساز خنثی</i><i>${esc(s2status)}</i></span>
              <span class="season-banner__go">ورود به فصل دوم ${ICONS.arrow}</span>
            </span>
          </a>
        </div>
      </div>`;
  }

  /* ============================================================
     دو فصل: خواندن پیشرفت مأموریت، خانهٔ فصل اول و خانهٔ فصل دوم
     ============================================================ */
  function readMission1State() {
    const empty = {
      exists: false,
      started: false,
      step: 1,
      phase: "intro",
      completed: false,
      completedAt: null,
      attempt: 0,
      doneSections: 0,
      level: 1,
      askedGuide: false,
      badges: { builder: false, safety: false, uncertain: false },
      lastResult: null,
      card: { name: "", limitation: "", nextStep: "" },
    };
    const missionKey = window.RoboSeason2 && window.RoboSeason2.review && typeof window.RoboSeason2.review.storageKey === "function"
      ? window.RoboSeason2.review.storageKey(KEYS.s2Mission)
      : KEYS.s2Mission;
    const raw = readJSON(missionKey, null);
    if (!raw || typeof raw !== "object" || Array.isArray(raw) || raw.version !== 2) return empty;
    const step = Math.min(7, Math.max(1, parseInt(raw.step, 10) || 1));
    const validPhases = ["intro", "section", "simulator", "prediction", "final"];
    const phase = validPhases.indexOf(raw.phase) !== -1 ? raw.phase : "intro";
    const confirmed = raw.confirmed && typeof raw.confirmed === "object" ? raw.confirmed : {};
    let doneSections = 0;
    for (let i = 1; i <= 7; i += 1) {
      if (Array.isArray(confirmed[String(i)])) doneSections += 1;
    }
    const lastResult = raw.lastResult && typeof raw.lastResult === "object" ? raw.lastResult : null;
    const completed = !!raw.completed;
    const badgesRaw = raw.badges && typeof raw.badges === "object" ? raw.badges : {};
    const badges = {
      builder: completed && badgesRaw.builder !== false,
      safety: completed && badgesRaw.safety !== false,
      uncertain: completed && badgesRaw.uncertain !== false,
    };
    const card = completed
      ? {
          name: "برج چشم‌وگوش شهر",
          limitation: "در مه غلیظ یا خرابی حسگر به نگهبان ربات نیاز دارد و باید محدودیتش به شهروندان ربات گفته شود.",
          nextStep: "آزمایش دوباره با رویدادهای سخت، شمردن هشدارهای اشتباه و خطرهای دیده‌نشده و بررسی علت آن‌ها.",
        }
      : { name: "", limitation: "", nextStep: "" };
    return {
      exists: true,
      started: !!raw.started,
      step,
      phase,
      completed,
      completedAt: typeof raw.completedAt === "string" ? raw.completedAt : null,
      attempt: Math.max(0, parseInt(raw.attempt, 10) || 0),
      doneSections,
      level: raw.level === 2 ? 2 : 1,
      askedGuide: Math.max(0, parseInt(raw.failedAttempts, 10) || 0) >= 2,
      badges,
      lastResult,
      card,
    };
  }

  function season1HubHTML() {
    const hubItems = [
      { key: "episodes", title: "۲۰ قسمت فصل اول", desc: "داستان‌های تصویری جزیره‌های شناور؛ هر قسمت ۱۰ صفحه با تصویر، چالش و نشان مسیر.", img: "assets/robo-main-banner.webp", alt: "دنیای جزیره‌های شناور و روبو، سارا و کیان", tag: "۲۰ قسمت", action: "data-scroll-episodes" },
      { key: "daily", title: "برنامه روزانه", desc: "قسمت تازهٔ امروز و یک کار واقعی؛ تایمر ۲۴ ساعتهٔ قسمت بعدی همین‌جاست.", img: "assets/sections/section-daily.webp", alt: "روبو، سارا و کیان در برنامه روزانه", tag: "هر روز", href: "#/daily" },
      { key: "labs", title: "آزمایشگاه‌ها", desc: "پنج آزمایشگاه عملی: آموزش مدل، دستور دقیق، کارآگاه خبر، سپر حریم و ایجنت امن.", img: "assets/sections/section-labs.webp", alt: "روبو، سارا و کیان در آزمایشگاه", tag: "۵ آزمایشگاه", href: "#/labs" },
      { key: "workshop", title: "کارگاه سازنده", desc: "در کارگاه سازنده محصول بساز، با عکس‌های تازه آزمایش کن و کارت محصولت را ذخیره کن.", img: "assets/sections/section-workshop.webp", alt: "روبو، سارا و کیان در کارگاه سازنده", tag: "آفلاین", href: "#/workshop" },
      { key: "badges", title: "نشان‌های مسیر", desc: "دوازده نشان تصویری برای مهارت‌های واقعی؛ هر نشان شرط روشن خودش را دارد.", img: "assets/sections/section-badges.webp", alt: "نشان‌های مسیر فصل اول", tag: "۱۲ نشان", href: "#/badges" },
      { key: "progress", title: "پیشرفت من", desc: "قسمت‌های خوانده‌شده، نشان‌های مسیر و نشان افتخار آزمون قسمت ۲۰.", img: "assets/sections/section-progress.webp", alt: "پیشرفت من در فصل اول", tag: "مسیر ۲۰ روزه", href: "#/progress" },
      { key: "about", title: "امکانات و چارچوب", desc: "روش آموزش، چالش دو سطحی ۱۰ تا ۱۲ و ۱۳ تا ۱۵ سال و چارچوب‌های آموزشی.", img: "assets/sections/section-about.webp", alt: "امکانات و چارچوب آموزشی", tag: "درباره", href: "#/about" },
      { key: "parents", title: "بخش والدین", desc: "هدف و روش آموزشی، حریم و امنیت کودک، تنظیمات و بازنشانی پیشرفت.", img: "assets/sections/section-parents.webp", alt: "بخش والدین", tag: "والدین", href: "#/parents" },
    ];
    return `
      <section class="s1-hub" aria-label="بخش‌های فصل اول">
        <h2 class="s1-hub__title">همهٔ بخش‌های فصل اول</h2>
        <div class="s1-hub__grid">
          ${hubItems.map((item) => {
            const inner = `<span class="s1-hub-card__media media-frame is-loading" data-media-frame><img data-media-img src="${item.img}" alt="${esc(item.alt)}" loading="lazy" decoding="async" />${mediaLoaderHTML()}</span>
              <span class="s1-hub-card__body"><strong>${esc(item.title)}</strong><span>${esc(item.desc)}</span><em>${esc(item.tag)}</em></span>`;
            return item.action
              ? `<button type="button" class="s1-hub-card s1-hub-card--episodes" ${item.action}>${inner}</button>`
              : `<a class="s1-hub-card" href="${item.href}">${inner}</a>`;
          }).join("")}
        </div>
      </section>`;
  }

  function season2Badges(m) {
    const b = m.badges || {};
    const builder = !!m.completed && b.builder !== false;
    /* نشان‌های بعدی فصل فقط با محتوای واقعی مأموریت‌های بعدی باز می‌شوند؛ با مأموریت اول همه باز نمی‌شوند. */
    const safety = false;
    const uncertain = false;
    return [
      {
        id: "builder",
        name: "نشان مأموریت اول: سازندهٔ برج",
        desc: "مأموریت اول «برج چشم‌وگوش شهر» را با موفقیت کامل کنی، برج را روشن کنی و محصول را در کارگاه ذخیره کنی.",
        img: "assets/s2/mission1-step7-presentation-maintenance.webp",
        alt: "نشان مأموریت اول؛ روبو و مَش ربات در شهر روشن کنار برج",
        earned: builder,
        state: builder ? "گرفته‌ای" : "هنوز نگرفته‌ای",
      },
      {
        id: "safety",
        name: "نشان نگهبان ایمنی",
        desc: "این نشان به مأموریت‌های بعدی فصل دوم وصل است و هنوز محتوایش اضافه نشده است.",
        img: "assets/s2/mission1-step5-safety-privacy.webp",
        alt: "نشان نگهبان ایمنی؛ روبو و مَش ربات کنار سپر حریم و کلیدهای ایمنی",
        earned: safety,
        state: "هنوز فعال نشده؛ با مأموریت‌های بعدی باز می‌شود",
      },
      {
        id: "uncertain",
        name: "نشان «مطمئن نیستم»",
        desc: "این نشان به مأموریت‌های بعدی فصل دوم وصل است و هنوز محتوایش اضافه نشده است.",
        img: "assets/s2/mission1-step6-testing-fixing.webp",
        alt: "نشان مطمئن نیستم؛ روبو و مَش ربات در حال آزمایش برج روی گذرگاه",
        earned: uncertain,
        state: "هنوز فعال نشده؛ با مأموریت‌های بعدی باز می‌شود",
      },
    ];
  }

  function season2Products(m) {
    const key = s2Engine() && s2Engine().review && typeof s2Engine().review.storageKey === "function"
      ? s2Engine().review.storageKey(KEYS.s2Products)
      : KEYS.s2Products;
    const stored = readJSON(key, []);
    let list = Array.isArray(stored) ? stored.filter((p) => p && typeof p === "object" && typeof p.name === "string") : [];
    if (!list.length && m.completed && m.card && m.card.name) {
      list = [{
        id: "m1",
        name: m.card.name,
        mission: "مأموریت اول: برج چشم‌وگوش شهر",
        completedAt: m.completedAt,
        limitation: m.card.limitation,
        nextStep: m.card.nextStep,
      }];
    }
    return list;
  }

  /* ============================================================
     معماری مشترک فصل دوم: نقشهٔ پویای شهر، نقشهٔ راه هفت سامانه،
     نمایشگاه هفت‌سامانه‌ای و پنل بررسی قفل‌ها/تایمر/فروش
     ============================================================ */
  function s2Engine() {
    return window.RoboSeason2 || null;
  }

  function s2Access() {
    return window.RoboSeason2Access || null;
  }

  function s2CompletedIds(m) {
    const engine = s2Engine();
    const set = new Set();
    if (engine && engine.progress && typeof engine.progress.completedIds === "function") {
      try {
        engine.progress.completedIds().forEach((id) => set.add(id));
      } catch (error) { /* نادیده بگیر */ }
    }
    if (m && m.completed) set.add("m1");
    return Array.from(set).filter((id) => {
      if (!engine) return id === "m1";
      const mission = engine.missions.get(id);
      return !!mission;
    });
  }

  function s2CitySystemsHTML(completedIds) {
    const engine = s2Engine();
    if (!engine || !completedIds.length) return "";
    return engine.missions
      .list()
      .filter((mission) => completedIds.indexOf(mission.id) !== -1)
      .map((mission) => `<span class="s2-city-system s2-city-system--${esc(mission.id)} is-online" data-s2-system="${esc(mission.id)}" style="--s2-x:${Number(mission.city && mission.city.x) || 50}%;--s2-y:${Number(mission.city && mission.city.y) || 50}%" aria-hidden="true"><span class="s2-city-system__pin">${mission.icon}</span><span class="s2-city-system__label">${esc(mission.systemName)}</span></span>`)
      .join("");
  }

  function s2RoadmapHTML(completedIds) {
    const engine = s2Engine();
    if (!engine) return "";
    const cards = engine.missions.list().map((mission) => {
      const done = completedIds.indexOf(mission.id) !== -1;
      const built = mission.built === true;
      if (built) {
        const stateText = done ? "✓ انجام شد" : "آمادهٔ شروع";
        const inner = `<span class="s2-roadmap-card__num">مأموریت ${toFa(mission.order)}</span>
          <span class="s2-roadmap-card__icon" aria-hidden="true">${mission.icon}</span>
          <strong>${esc(mission.title)}</strong>
          <span class="s2-roadmap-card__state">${stateText}</span>`;
        return `<a class="s2-roadmap-card ${done ? "is-done" : "is-open"}" href="${esc(mission.href)}" data-s2-roadmap="${esc(mission.id)}" aria-label="مأموریت ${toFa(mission.order)}: ${esc(mission.title)} — ${done ? "انجام شده؛ باز کردن دوباره" : "آمادهٔ شروع"}">${inner}</a>`;
      }
      return `<div class="s2-roadmap-card is-upcoming" data-s2-roadmap="${esc(mission.id)}" aria-label="مأموریت ${toFa(mission.order)}: ${esc(mission.title)} — به‌زودی">
        <span class="s2-roadmap-card__num">مأموریت ${toFa(mission.order)}</span>
        <span class="s2-roadmap-card__icon" aria-hidden="true">${mission.icon}</span>
        <strong>${esc(mission.title)}</strong>
        <span class="s2-roadmap-card__state">به‌زودی</span>
      </div>`;
    }).join("");
    return `<section class="s2-panel s2-roadmap" id="s2-roadmap" aria-labelledby="s2-roadmap-title">
      <div class="s2-panel__head">
        <span class="s2-kicker">مأموریت‌های شهر</span>
        <h2 id="s2-roadmap-title">نقشهٔ راه شهر سازنده‌ها</h2>
        <p class="s2-panel__sub">مأموریت اول آماده است و مأموریت‌های ۲ تا ۷ یکی‌یکی به شهر اضافه می‌شوند.</p>
      </div>
      <div class="s2-roadmap-grid">${cards}</div>
    </section>`;
  }

  function s2ExhibitionSlotsHTML(m, completedIds, products) {
    const engine = s2Engine();
    if (!engine) return "";
    const byId = {};
    products.forEach((p) => { if (p && p.id) byId[p.id] = p; });
    const fallbackM1 = m && m.completed && m.card && m.card.name ? { id: "m1", name: m.card.name } : null;
    if (fallbackM1 && !byId.m1) byId.m1 = fallbackM1;
    const missions = engine.missions.list();
    const total = missions.length;
    const doneCount = missions.filter((mission) => completedIds.indexOf(mission.id) !== -1).length;
    const open = total > 0 && doneCount >= total;
    const slots = missions.map((mission) => {
      const done = completedIds.indexOf(mission.id) !== -1;
      const product = byId[mission.id];
      let cls = "is-pending";
      let state = "به‌زودی؛ هنوز محتوایش اضافه نشده است";
      if (done && open) {
        cls = "is-online";
        state = `✓ در نمایشگاه${product && product.name ? " · " + esc(product.name) : ""}`;
      } else if (done) {
        cls = "is-workshop";
        state = `✓ کارت در کارگاه ذخیره شد${product && product.name ? " · " + esc(product.name) : ""}؛ نمایشگاه بعد از تکمیل همهٔ مأموریت‌های فصل باز می‌شود`;
      } else if (mission.built) {
        state = "هنوز محصولی برای نمایشگاه نساخته‌ای";
      }
      return `<article class="s2-exhibit-slot ${cls}" data-s2-exhibit="${esc(mission.id)}">
        <span class="s2-exhibit-slot__icon" aria-hidden="true">${mission.icon}</span>
        <div>
          <span class="s2-exhibit-slot__num">مأموریت ${toFa(mission.order)}</span>
          <strong>${esc(mission.title)}</strong>
          <span class="s2-exhibit-slot__state">${state}</span>
        </div>
      </article>`;
    }).join("");
    const headline = open
      ? "نمایشگاه هفت‌سامانه‌ای شهر باز است"
      : `در مسیر ساخت شهر · ${toFa(doneCount)} از ${toFa(total)} مأموریت کامل شده`;
    const sub = open
      ? "محصول هر هفت مأموریت در نمایشگاه پایانی دیده می‌شود."
      : "نمایشگاه پایانی تا کامل‌شدن همهٔ مأموریت‌های فصل باز نمی‌شود؛ محصول مأموریت اول در کارگاه نگهداری می‌شود و مأموریت‌های ۲ تا ۷ به‌زودی اضافه می‌شوند.";
    return `<div class="s2-exhibition-progress"><b>${headline}</b><span>${sub}</span></div>
      <div class="s2-exhibit-grid">${slots}</div>`;
  }

  function renderSeason2Home() {
    const m = readMission1State();
    const completedIds = s2CompletedIds(m);
    const completed = !!m.completed || completedIds.indexOf("m1") !== -1;
    const started = !!m.started && !completed;
    const engineRef = s2Engine();
    const availableMissions = engineRef ? engineRef.missions.list().filter((mission) => mission.built).length : 1;
    const onlineSystemCount = completedIds.length;
    const citySystemsHTML = s2CitySystemsHTML(completedIds);
    const step = Math.min(7, Math.max(1, m.step || 1));
    const doneSections = completed ? 7 : started ? Math.min(7, Math.max(0, m.doneSections || 0)) : 0;
    const currentStep = started ? (m.phase === "section" ? step : Math.min(7, doneSections + 1)) : 0;
    const percent = completed ? 100 : Math.round((doneSections / 7) * 100);
    const phaseText = m.phase === "simulator" ? "شبیه‌ساز خنثی" : m.phase === "prediction" ? "پیش از نتیجه" : m.phase === "final" ? "مرحلهٔ آخر" : `بخش ${toFa(step)} از ۷`;
    const missionStateText = completed ? "انجام‌شده" : started ? `نیمه‌کاره — ${phaseText}` : "آمادهٔ شروع";
    const ctaText = completed ? "دیدن کارت محصول و نتیجه" : started ? (m.phase === "section" ? `ادامهٔ مأموریت اول — بخش ${toFa(step)} از ۷` : "ادامهٔ مأموریت اول") : "ورود به مأموریت اول";
    const badges = season2Badges(m);
    const earnedBadges = badges.filter((b) => b.earned).length;
    const products = season2Products(m);
    const productCount = products.length;
    const productName = products[0] && products[0].name ? products[0].name : "";
    const completedDate = m.completedAt ? formatBadgeDate(m.completedAt) : "";
    const segments = Array.from({ length: 7 }, (_, i) => {
      const n = i + 1;
      const cls = n <= doneSections ? "is-done" : started && m.phase === "section" && n === currentStep ? "is-current" : "";
      return `<span class="s2-step ${cls}"></span>`;
    }).join("");
    const totalMissions = engineRef ? engineRef.missions.list().length : 7;
    const exhibitionOpen = totalMissions > 0 && completedIds.length >= totalMissions;
    const cityAwake = exhibitionOpen;
    const reviewActive = !!(engineRef && engineRef.review && typeof engineRef.review.active === "function" && engineRef.review.active());
    const cityImage = cityAwake ? "assets/s2/consequences/consequence-12.webp" : "assets/s2/season2-home-city-map.webp";
    const exhibitImage = exhibitionOpen ? "assets/s2/consequences/consequence-12.webp" : completed ? "assets/s2/mission1-step7-presentation-maintenance.webp" : "assets/s2/season2-home-city-map.webp";
    const missionImage = completed ? "assets/s2/consequences/consequence-12.webp" : "assets/s2/scene-entry.webp";
    /* عکس اصلی شهر بلافاصله بارگذاری می‌شود؛ عکس‌های پایین صفحه در زمان بیکاری و با احترام به اینترنت کاربر پیش‌بارگذاری می‌شوند. */
    mediaPreload([
      missionImage,
      "assets/s2/mission1-step7-presentation-maintenance.webp",
    ], { delay: 420, timeout: 1800 });
    return `
      <div class="page page--season2" id="season2-home">
        <div class="section-topbar"><a class="section-back" href="#/">→ خانه</a><h1>خانهٔ فصل دوم</h1></div>
        ${reviewActive ? '<div class="review-banner" role="note"><b>حالت بررسی/مهمان فعال است.</b> پیشرفت این تب در ذخیرهٔ جداگانه می‌ماند و پیشرفت اصلی دست‌نخورده است. <a href="index.html?review=0#/season/2">خروج از حالت بررسی</a></div>' : ""}
        <div class="s2-head">
          <p class="eyebrow">فصل دوم · شهر سازنده‌ها</p>
          <h1>شهر سازنده‌ها</h1>
          <p>${cityAwake ? "شهر سازنده‌ها بیدار شده است؛ مه کنار رفته، برج چشم‌وگوش روشن است و شهروندان ربات امن از گذرگاه رد می‌شوند. روبو و مَش ربات کنار هم ایستاده‌اند." : completed ? "مأموریت اول انجام شد و گذرگاه اول امن شده است، اما شهر سازنده‌ها تا کامل‌شدن هر ۷ مأموریت در مه و تاریکی باقی می‌ماند. روبو روشن و درخشان است و مَش ربات همراه اوست؛ مأموریت‌های بعدی به‌زودی شهر را کامل روشن می‌کنند." : "شهر ربات‌های سازنده در مه فرو رفته و برج چشم‌وگوش خاموش است. روبو روشن و درخشان است و مَش ربات همراه اوست؛ با طراحی، آزمایش و نگهداری برج، گذرگاه شهروندان ربات را امن کن و شهر را دوباره بیدار کن."}</p>
        </div>

        <section class="s2-city ${cityAwake ? "is-awake" : "is-dark"}" aria-label="نقشهٔ شهر سازنده‌ها">
          <div class="s2-city__frame media-frame is-loading" data-media-frame>
            <img class="s2-city__img media-img" data-media-img src="${cityImage}" alt="${cityAwake ? "شهر سازنده‌ها پس از پیروزی: برج چشم‌وگوش روشن، مه کنار رفته، روبو و مَش ربات و شهروندان ربات در حال عبور امن از گذرگاه" : completed ? "شهر سازنده‌ها هنوز در مه و تاریکی است؛ برج اول و گذرگاه آن روشن شده اما بقیهٔ شهر خاموش است و روبوی روشن و مَش ربات کنار هم ایستاده‌اند" : "نقشهٔ شهر سازنده‌ها در آغاز: شهر ربات‌های متروکه در مه و تاریکی، برج چشم‌وگوش خاموش و خیابان‌های خراب؛ روبو روشن و درخشان و مَش ربات کنار او"}" width="1600" height="900" fetchpriority="high" decoding="async" />
            ${mediaLoaderHTML()}
            ${mediaErrorHTML()}
            ${cityAwake ? "" : `<span class="s2-fog s2-fog--a" aria-hidden="true"></span><span class="s2-fog s2-fog--b" aria-hidden="true"></span><span class="s2-city__robo-glow" aria-hidden="true"></span>`}
            <div class="s2-city__systems" aria-label="سامانه‌های روشن‌شدهٔ شهر">${citySystemsHTML}</div>
            <span class="s2-city__badge ${cityAwake ? "is-awake" : ""}">${cityAwake ? "✦ شهر بیدار و امن" : completed ? "◐ در مسیر روشن‌شدن شهر" : "☾ شهر خاموش در مه"}</span>
          </div>
          <div class="s2-city__plate">
            <strong>${cityAwake ? "برج چشم‌وگوش روشن شد؛ شهر زنده و امن است." : completed ? "مأموریت اول انجام شد؛ بقیهٔ شهر هنوز در تاریکی منتظر است." : "برج چشم‌وگوش خاموش است؛ شهر در مه و تاریکی منتظر توست."}</strong>
            <span>${cityAwake ? "چراغ‌ها روشن‌اند، مه کنار رفته و شهروندان ربات امن از گذرگاه رد می‌شوند." : completed ? "روبو روشن و درخشان است؛ با کامل‌شدن مأموریت‌های واقعی بعدی، بخش‌های بیشتری از شهر روشن می‌شود." : "روبو همچنان روشن و درخشان است؛ با مَش ربات همراه شو و مأموریت اول را شروع کن."}</span>
            <span class="s2-city__systems-count" data-s2-city-progress><b>${toFa(onlineSystemCount)} از ${toFa(totalMissions)}</b> مأموریت شهر کامل شده است؛ مأموریت‌های ۲ تا ۷ به‌زودی اضافه می‌شوند.</span>
          </div>
        </section>

        <section class="s2-panel s2-mission" id="s2-missions" aria-labelledby="s2-missions-title">
          <div class="s2-panel__head">
            <span class="s2-kicker">نقشهٔ مأموریت‌ها</span>
            <h2 id="s2-missions-title">مأموریت‌ها</h2>
          </div>
          <article class="s2-mission-card ${completed ? "is-done" : started ? "is-progress" : ""}">
            <div class="s2-mission-card__media media-frame is-loading" data-media-frame>
              <img class="media-img" data-media-img src="${missionImage}" alt="${completed ? "برج چشم‌وگوش روشن و گذرگاه امن شهر با شهروندان ربات" : "ورود روبو و مَش ربات به شهر ربات‌های متروکه در مه و برج خاموش"}" width="1600" height="900" loading="lazy" decoding="async" />
              ${mediaLoaderHTML()}
              ${mediaErrorHTML()}
              <span class="s2-status-pill s2-status-pill--${completed ? "done" : started ? "progress" : "new"}">${esc(missionStateText)}</span>
            </div>
            <div class="s2-mission-card__body">
              <span class="s2-mission-num">مأموریت ۱ از ۱ مأموریت آماده</span>
              <h3>برج چشم‌وگوش شهر</h3>
              <p>با بودجه و انرژی محدود، سنسورها، قانون تصمیم، جای نصب، حریم خصوصی و آزمایش برج را طراحی کن؛ شبیه‌ساز خنثی رویدادها را نشان می‌دهد و نتیجه را در مرحلهٔ آخر می‌بینی. روبو و مَش ربات همراهت هستند.</p>
              <div class="s2-steps" role="img" aria-label="پیشرفت هفت بخش مأموریت: ${toFa(doneSections)} از ۷">${segments}</div>
              <div class="s2-mission-card__meta">
                <span>۷ بخش طراحی</span><span>شبیه‌ساز خنثی</span><span>آفلاین</span>
              </div>
              <a class="btn btn--primary btn--block" href="mission1.html" data-focus-key="s2-start-mission">${esc(ctaText)}</a>
              <p class="s2-note">این مأموریت فقط از خانهٔ فصل دوم باز می‌شود و پیشرفت و نشان‌های فصل اول را تغییر نمی‌دهد.</p>
            </div>
          </article>
        </section>

        ${s2RoadmapHTML(completedIds)}

        <section class="s2-panel" id="s2-exhibition" aria-labelledby="s2-exhibition-title">
          <div class="s2-panel__head">
            <span class="s2-kicker">نمایشگاه پایانی</span>
            <h2 id="s2-exhibition-title">نمایشگاه شهر سازنده‌ها</h2>
          </div>
          <div class="s2-exhibit">
            <span class="s2-exhibit__media media-frame is-loading" data-media-frame>
              <img class="media-img" data-media-img src="${exhibitImage}" alt="${exhibitionOpen ? "نمایشگاه پایانی شهر سازنده‌ها؛ برج روشن، روبو و مَش ربات و شهروندان ربات در شهر بیدار" : "شهر سازنده‌ها در مسیر ساخت؛ روبو و مَش ربات کنار برج و گذرگاه شهر"}" width="1600" height="900" loading="lazy" decoding="async" />
              ${mediaLoaderHTML()}
              ${mediaErrorHTML()}
            </span>
            <div class="s2-exhibit__body">
              <span class="s2-pill ${exhibitionOpen ? "is-on" : ""}">${exhibitionOpen ? "نمایشگاه باز شد" : "در مسیر ساخت شهر"}</span>
              <h3>${exhibitionOpen ? "محصول تو در نمایشگاه شهر نشسته است" : completed ? "مأموریت اول انجام شد؛ نمایشگاه هنوز باز نشده است" : "هنوز محصولی برای نمایشگاه نساخته‌ای"}</h3>
              <p>${exhibitionOpen ? `کارت محصول «${esc(productName || "برج چشم‌وگوش شهر")}» در نمایشگاه پایانی و کارگاه فصل دوم ثبت شد.${completedDate ? ` تاریخ ثبت: ${esc(completedDate)}` : ""}` : completed ? `کارت محصول «${esc(productName || "برج چشم‌وگوش شهر")}» در کارگاه فصل دوم ذخیره شد.${completedDate ? ` تاریخ ثبت: ${esc(completedDate)}` : ""} نمایشگاه پایانی وقتی باز می‌شود که هر ۷ مأموریت فصل کامل شوند؛ مأموریت‌های ۲ تا ۷ هنوز آماده نشده‌اند.` : "با کامل‌کردن مأموریت اول «برج چشم‌وگوش شهر»، کارت محصول تو در کارگاه فصل دوم ذخیره می‌شود. نمایشگاه پایانی بعد از کامل‌شدن همهٔ مأموریت‌های فصل باز می‌شود."}</p>
              ${completed ? `<a class="btn btn--ghost btn--sm" href="mission1.html">دیدن کارت محصول و نتیجه</a>` : ""}
            </div>
          </div>
          ${s2ExhibitionSlotsHTML(m, completedIds, products)}
        </section>

        <section class="s2-panel" id="s2-workshop" aria-labelledby="s2-workshop-title">
          <div class="s2-panel__head">
            <span class="s2-kicker">کارگاه فصل دوم</span>
            <h2 id="s2-workshop-title">محصولات کارگاه</h2>
          </div>
          ${productCount ? `
            <ul class="s2-product-list">
              ${products.map((p) => `<li class="s2-product">
                <img src="assets/s2/${completed ? "consequences/consequence-12.webp" : "mission1-step4-prototype.webp"}" alt="${completed ? "محصول کارگاه فصل دوم؛ برج چشم‌وگوش روشن در شهر بیدار" : "کارگاه فصل دوم؛ روبو و مَش ربات در حال ساخت نمونهٔ اول"}" width="1600" height="900" loading="lazy" decoding="async" />
                <div>
                  <strong>${esc(p.name || "برج چشم‌وگوش شهر")}</strong>
                  <span>${esc(p.mission || "مأموریت اول: برج چشم‌وگوش شهر")}</span>
                  ${p.limitation ? `<p><b>محدودیت باقی‌مانده:</b> ${esc(p.limitation)}</p>` : ""}
                  ${p.childLimitation ? `<p><b>محدودیت انتخابی کودک:</b> ${esc(p.childLimitation)}</p>` : ""}
                  ${p.nextStep ? `<p><b>قدم بعدی:</b> ${esc(p.nextStep)}</p>` : ""}
                  ${p.childNextStep ? `<p><b>قدم بعدی به زبان کودک:</b> ${esc(p.childNextStep)}</p>` : ""}
                  ${p.completedAt ? `<small>${esc(formatBadgeDate(p.completedAt))}</small>` : ""}
                </div>
              </li>`).join("")}
            </ul>` : `
            <div class="s2-empty">
              <span class="s2-empty__media media-frame is-loading" data-media-frame>
                <img class="media-img" data-media-img src="assets/s2/mission1-step4-prototype.webp" alt="کارگاه فصل دوم؛ روبو و مَش ربات در حال ساخت نمونهٔ اول روی میز کار" width="1600" height="900" loading="lazy" decoding="async" />
                ${mediaLoaderHTML()}
                ${mediaErrorHTML()}
              </span>
              <div><strong>کارگاه هنوز محصولی ندارد</strong><p>محصول‌هایی که در مأموریت‌های فصل دوم می‌سازی و ذخیره می‌کنی، همین‌جا نگه‌داری می‌شوند. اولین محصول با کامل‌کردن مأموریت اول ساخته می‌شود.</p></div>
            </div>`}
        </section>

        <section class="s2-panel" id="s2-badges" aria-labelledby="s2-badges-title">
          <div class="s2-panel__head">
            <span class="s2-kicker">نشان‌های فصل دوم</span>
            <h2 id="s2-badges-title">نشان‌ها</h2>
            <p class="s2-panel__sub">${toFa(earnedBadges)} نشان از ${toFa(badges.length)} نشان را گرفته‌ای؛ هر نشان به کار واقعی در مأموریت وصل است.</p>
          </div>
          <div class="s2-badge-grid">
            ${badges.map((b) => `<article class="s2-badge ${b.earned ? "is-earned" : "is-locked"}">
              <span class="s2-medal"><img src="${b.img}" alt="${esc(b.alt)}" width="1600" height="900" loading="lazy" decoding="async" /></span>
              <h3>${esc(b.name)}</h3>
              <p>${esc(b.desc)}</p>
              <span class="s2-badge-state">${b.earned ? "✓ " : "🔒 "}${esc(b.state)}</span>
            </article>`).join("")}
          </div>
        </section>

        <section class="s2-panel" id="s2-progress" aria-labelledby="s2-progress-title">
          <div class="s2-panel__head">
            <span class="s2-kicker">پیشرفت فصل دوم</span>
            <h2 id="s2-progress-title">پیشرفت من در شهر سازنده‌ها</h2>
          </div>
          <div class="s2-stats">
            <div class="s2-stat"><b>${toFa(doneSections)} از ۷</b><span>بخش مأموریت اول</span></div>
            <div class="s2-stat"><b>${toFa(earnedBadges)} از ${toFa(badges.length)}</b><span>نشان فصل دوم</span></div>
            <div class="s2-stat"><b>${toFa(productCount)}</b><span>محصول کارگاه</span></div>
          </div>
          <div class="s2-progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" aria-label="پیشرفت مأموریت اول فصل دوم"><i style="width:${percent}%"></i></div>
          <p class="s2-progress-line"><span>وضعیت مأموریت اول: <b>${esc(missionStateText)}</b></span><span><b>${toFa(percent)}٪</b></span></p>
          <p class="s2-note">مأموریت‌های بعدی فصل دوم به‌زودی اضافه می‌شوند؛ پیشرفت این صفحه فقط از کار واقعی خودت در مأموریت‌های موجود ساخته می‌شود.</p>
        </section>

        <p class="s2-trial-note">فصل دوم تازه شروع شده است؛ مأموریت‌های بعدی یکی‌یکی به شهر اضافه می‌شوند.</p>
      </div>`;
  }

  function epCardHTML(episode) {
    const isRead = state.read.has(episode.id);
    const access = episodeAccess(episode);
    const cover = episodeImages(episode)[0] || "";
    if (access.locked) {
      const lockLabel = lockedEpisodeLabel(episode);
      return `
      <div class="ep-card ep-card--locked${lockLabel.modifier}" aria-label="قسمت ${toFa(episode.number)} قفل است؛ ${esc(lockedEpisodeMessage(episode))}">
        <span class="ep-card__cover">
          ${cover ? `<img class="ep-card__img" src="${esc(cover)}" alt="" loading="lazy" decoding="async" />` : ""}
          <span class="ep-card__num">قسمت ${toFa(episode.number)}</span>
          <span class="ep-card__lock" aria-hidden="true">${ICONS.lock}</span>
        </span>
        <span class="ep-card__body">
          <strong class="ep-card__title">${esc(episode.title)}</strong>
          <span class="ep-card__summary">${lockLabel.summary}</span>
          <span class="ep-card__meta"><span>${ICONS.lock} ${lockLabel.pill}</span></span>
        </span>
      </div>`;
    }
    const review = access.reason === "saved-progress";
    const badge = review ? "مرور از پیشرفت قبلی" : access.reason === "free" ? "رایگان" : access.reason === "next" ? "قسمت بعدی" : isRead ? "خوانده‌شده" : "آمادهٔ مرور";
    return `
      <a class="ep-card${review ? " is-review" : ""}" href="#/episode/${episode.id}">
        <span class="ep-card__cover">
          ${cover ? `<img class="ep-card__img" src="${esc(cover)}" alt="${esc(episode.imageAlt || episode.title)}" loading="lazy" decoding="async" />` : ""}
          <span class="ep-card__num">قسمت ${toFa(episode.number)}</span>
          ${isRead || access.reason === "done" ? `<span class="ep-card__read" title="خوانده‌شده">${ICONS.check}</span>` : ""}
        </span>
        <span class="ep-card__body">
          <strong class="ep-card__title">${esc(episode.title)}</strong>
          ${episode.summary ? `<span class="ep-card__summary">${esc(episode.summary)}</span>` : ""}
          <span class="ep-card__meta">
            <span>${ICONS.clock} ${toFa(episode.minutes || 4)} دقیقه</span>
            <span>${badge}</span>
          </span>
        </span>
      </a>`;
  }

  /* ---------- فهرست قسمت‌ها ---------- */

  function renderEpisodes() {
    const episodes = state.episodes;
    const available = episodes.length;
    const total = getPlannedTotal();
    const readCount = episodes.filter((episode) => state.read.has(episode.id)).length;
    const percent = total ? Math.min(100, Math.round((readCount / total) * 100)) : 0;
    const seasonSlots = Array.from({ length: total }, (_, index) => {
      const number = index + 1;
      return episodes.find((episode) => Number(episode.number) === number) || { number, comingSoon: true };
    });
    const filtered = seasonSlots.filter((episode) => {
      if (state.filter === "read") return !episode.comingSoon && state.read.has(episode.id);
      if (state.filter === "unread") return !episode.comingSoon && !state.read.has(episode.id);
      return true;
    });

    let listHTML;
    if (available === 0) {
      listHTML = `<div class="empty-state">قسمت‌ها بارگذاری نشدند. اتصال اینترنت را بررسی کن و دوباره تلاش کن؛ هر ۲۰ قسمت فصل اول منتشر شده‌اند.</div>`;
    } else if (filtered.length) {
      listHTML = filtered.map((episode) => episode.comingSoon ? comingSoonRowHTML(episode.number) : epRowHTML(episode)).join("");
    } else {
      listHTML = `<div class="empty-state">${state.filter === "read" ? "هنوز هیچ قسمتی را نخوانده‌ای. از قسمت اول شروع کن!" : "همهٔ قسمت‌ها را خوانده‌ای! 🎉"}</div>`;
    }

    const filters = [
      { id: "all", label: "همه" },
      { id: "unread", label: "نخوانده" },
      { id: "read", label: "خوانده‌شده" },
    ]
      .map(
        (item) =>
          `<button class="filter-chip ${state.filter === item.id ? "is-active" : ""}" type="button" data-filter="${item.id}" aria-pressed="${state.filter === item.id}">${item.label}</button>`
      )
      .join("");
    const hubHTML = season1HubHTML();

    return `
      <div class="page page--episodes" id="episodes-page">
        <div class="section-topbar">${sectionBackHTML()}<h1>فصل اول: جزیره‌های شناور</h1></div>
        <div class="page-head">
          <div>
            <p class="eyebrow">${ICONS.book} فصل ۱ از ماجراجویی‌های روبو</p>
            <h1>فصل اول: جزیره‌های شناور</h1>
            <p>هر ۲۰ قسمت فصل اول اینجاست. قسمت‌های ۱ و ۲ رایگان‌اند؛ بعد از تمام‌کردن هر قسمت، تایمر ۲۴ ساعته شروع می‌شود و قسمت بعدی پس از پایان آن باز می‌شود. قسمت‌های خوانده‌شده همیشه برای مرور آزادند.</p>
          </div>
          <div class="mini-progress" aria-label="پیشرفت مطالعه">
            <div class="mini-progress__row"><span>${toFa(readCount)} از ${toFa(total)} قسمت</span><span>${toFa(percent)}٪</span></div>
            <div class="progress-bar"><i style="width:${percent}%"></i></div>
          </div>
        </div>
        ${dailyTimerHTML()}
        ${progressNoticeHTML()}
        ${hubHTML}
        <div class="episodes-anchor" id="episodes-anchor">
          <h2 class="episodes-list-title">۲۰ قسمت فصل اول</h2>
          ${available ? `<div class="filters" role="group" aria-label="فیلتر قسمت‌ها">${filters}</div>` : ""}
          <div class="ep-list">${listHTML}</div>
        </div>
      </div>`;
  }

  function comingSoonRowHTML(number) {
    return `
      <div class="ep-row ep-row--coming" aria-label="قسمت ${toFa(number)}، در حال حاضر در دسترس نیست">
        <span class="ep-row__thumb ep-row__thumb--coming">
          <span class="ep-row__num">${toFa(number)}</span>
        </span>
        <span class="ep-row__body">
          <strong class="ep-row__title">قسمت ${toFa(number)}</strong>
          <span class="ep-row__summary">این قسمت الان در دسترس نیست؛ اتصال اینترنت را بررسی کن و صفحه را تازه کن.</span>
          <span class="ep-row__meta"><span class="status-pill">${ICONS.clock} در دسترس نیست</span></span>
        </span>
      </div>`;
  }

  function epRowHTML(episode) {
    const isRead = state.read.has(episode.id);
    const isOffline = state.offline.has(episode.id);
    const access = episodeAccess(episode);
    const cover = episodeImages(episode)[0] || "";
    if (access.locked) {
      const lockLabel = lockedEpisodeLabel(episode);
      const modifier = lockLabel.modifier.replace("ep-card", "ep-row");
      const reasonText = lockedEpisodeMessage(episode).replace(/\s*🔒$/, "");
      return `
      <div class="ep-row ep-row--locked${modifier}" role="group" aria-label="قسمت ${toFa(episode.number)} قفل است؛ ${esc(reasonText)}">
        <span class="ep-row__thumb">
          ${cover ? `<img src="${esc(cover)}" alt="" loading="lazy" decoding="async" />` : ""}
          <span class="ep-row__num">${toFa(episode.number)}</span>
          <span class="ep-row__lock" aria-hidden="true">${ICONS.lock}</span>
        </span>
        <span class="ep-row__body">
          <strong class="ep-row__title">${esc(episode.title)}</strong>
          <span class="ep-row__summary">${lockLabel.summary}</span>
          <span class="ep-row__meta">
            <span class="status-pill status-pill--locked">${ICONS.lock} ${lockLabel.pill}</span>
            <span class="status-pill">${ICONS.clock} ${toFa(episode.minutes || 4)} دقیقه</span>
          </span>
        </span>
        <span class="ep-row__arrow ep-row__arrow--locked" aria-hidden="true">${ICONS.lock}</span>
      </div>`;
    }
    const review = access.reason === "saved-progress";
    const isDone = access.reason === "done" || review;
    const newPill = review
      ? `<span class="status-pill status-pill--review">${ICONS.check} مرور از پیشرفت قبلی</span>`
      : access.reason === "free"
        ? `<span class="status-pill status-pill--new">رایگان · آمادهٔ خواندن</span>`
        : access.reason === "next"
          ? `<span class="status-pill status-pill--new">${ICONS.spark} قسمت بعدی</span>`
          : isRead || isDone
            ? `<span class="status-pill status-pill--read">${ICONS.check} خوانده‌ای</span>`
            : `<span class="status-pill status-pill--new">قسمت ${toFa(episode.number)}</span>`;
    const secondaryPill = (review && isRead) ? `<span class="status-pill status-pill--read">${ICONS.check} خوانده‌ای</span>` : "";
    return `
      <a class="ep-row${isRead ? " is-read" : ""}${review ? " is-review" : ""}" href="#/episode/${episode.id}"${review ? ` aria-label="قسمت ${toFa(episode.number)}؛ از پیشرفت قبلی ذخیره‌شده باز است و برای مرور در دسترس است"` : ""}>
        <span class="ep-row__thumb">
          ${cover ? `<img src="${esc(cover)}" alt="" loading="lazy" decoding="async" />` : ""}
          <span class="ep-row__num">${toFa(episode.number)}</span>
        </span>
        <span class="ep-row__body">
          <strong class="ep-row__title">${esc(episode.title)}</strong>
          ${episode.summary ? `<span class="ep-row__summary">${esc(episode.summary)}</span>` : ""}
          <span class="ep-row__meta">
            <span class="status-pill">${ICONS.clock} ${toFa(episode.minutes || 4)} دقیقه</span>
            ${newPill}
            ${secondaryPill}
            ${isOffline ? `<span class="status-pill status-pill--offline">${ICONS.download} ذخیره برای آفلاین</span>` : ""}
          </span>
        </span>
        <span class="ep-row__arrow" aria-hidden="true">${ICONS.chevron}</span>
      </a>`;
  }

  /* ---------- صفحهٔ قسمت ---------- */

  function challengeHTML(episode) {
    const challenge = episode.challenge || {};
    const keys = ["level1", "level2"];
    const hasLevel = keys.some((key) => challenge[key] && challenge[key].prompt);
    if (!hasLevel) return "";
    const tabs = keys
      .map((key) => {
        const level = challenge[key];
        if (!level || !level.prompt) return "";
        const active = String(state.level) === String(level.level);
        return `
          <button class="level-tab ${active ? "is-active" : ""}" type="button" role="tab" aria-selected="${active}" data-level-tab="${level.level}" aria-controls="level-panel-${level.level}">
            <span>سطح ${toFa(level.level)} — ${esc(level.label)}</span>
            <small>${level.level === 1 ? "برای شروع و ماجراجویی ساده‌تر" : "برای چالش بیشتر و فکر عمیق‌تر"}</small>
          </button>`;
      })
      .join("");

    const panels = keys
      .map((key) => {
        const level = challenge[key];
        if (!level || !level.prompt) return "";
        const active = String(state.level) === String(level.level);
        return `
          <div class="level-panel ${active ? "is-active" : ""}" id="level-panel-${level.level}" role="tabpanel" data-level-panel="${level.level}">
            <p class="challenge__level-title">${ICONS.spark} ${esc(level.title || "چالش سطح " + toFa(level.level))} • ${esc(level.label)}</p>
            <p class="challenge__prompt">${esc(level.prompt)}</p>
            ${
              Array.isArray(level.steps) && level.steps.length
                ? `<ol class="steps">${level.steps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>`
                : ""
            }
            ${level.hint ? `<details class="hint"><summary>راهنمای کوچک</summary><p>${esc(level.hint)}</p></details>` : ""}
          </div>`;
      })
      .join("");

    return `
      <section class="challenge" aria-label="چالش امروز">
        <div class="challenge__head">
          <span class="challenge__icon">${ICONS.challenge}</span>
          <div>
            <h2 class="challenge__title">چالش امروز</h2>
            <p class="challenge__sub">یک سطح را انتخاب کن؛ هر دو سطح برای تو باز است.</p>
          </div>
        </div>
        <div class="level-tabs" role="tablist" aria-label="سطح چالش">${tabs}</div>
        ${panels}
      </section>`;
  }

  function readAreaHTML(episode) {
    if (state.read.has(episode.id)) {
      const next = getNextEpisode(episode);
      const total = getPlannedTotal();
      const ending =
        state.episodes.length < total
          ? "همهٔ قسمت‌های در دسترس را خوانده‌ای!"
          : "به پایان ماجراجویی رسیدی!";
      return `
        <div class="read-box">
          <span class="read-box__icon">${ICONS.check}</span>
          <div class="read-box__body">
            <p class="read-box__title">آفرین! این قسمت را خواندی.</p>
            <p class="read-box__text">محتوای این قسمت برای مطالعهٔ آفلاین ذخیره شد. ${next ? "حالا می‌توانی بروی سراغ قسمت بعدی." : ending}</p>
          </div>
          ${
            next && isEpisodeUnlocked(next)
              ? `<a class="btn btn--primary" href="#/episode/${next.id}">قسمت بعدی ${ICONS.arrow}</a>`
              : next
                ? `<span class="status-pill status-pill--locked">${ICONS.clock} ${esc(lockedEpisodeMessage(next))}</span>`
                : `<a class="btn btn--gold" href="#/season/1">بازگشت به فصل اول</a>`
          }
        </div>`;
    }
    return `<button class="btn btn--primary btn--lg btn--block" type="button" data-mark-read="${episode.id}">${ICONS.check} این قسمت را خواندم</button>`;
  }

  function renderBookEpisode(episode) {
    const pages = episode.pages || [];
    const isRead = state.read.has(episode.id);
    const current = state.book ? state.book.page : 1;
    const finished = state.book ? state.book.finished : false;
    return `
      <div class="page book-page">
        <a class="ep-back" href="#/season/1">${ICONS.arrow} فصل اول</a>
        <header class="book-head">
          <span class="ep-kicker">${ICONS.book} قسمت ${toFa(episode.number)} • کتاب مصور ${toFa(pages.length)} صفحه‌ای</span>
          <h1 class="book-title">${esc(episode.title)}</h1>
          ${episode.summary ? `<p class="book-subtitle">${esc(episode.summary)}</p>` : ""}
          ${isRead ? `<span class="status-pill status-pill--read book-head__read">${ICONS.check} خوانده‌ای</span>` : ""}
        </header>
        <div id="book-reader">${bookPageHTML(episode, current, finished)}</div>
      </div>`;
  }

  function episodeIntroHTML(episode) { const cm = episode.challengeMinutes || {}; const times = [episode.readingTimeLabel || (episode.readingMinutes ? `خواندن: حدود ${toFa(episode.readingMinutes)} دقیقه` : ""), cm.level1 ? `چالش سطح ۱: ${toFa(cm.level1)}${String(cm.level1).includes("دقیقه") ? "" : " دقیقه"}` : "", cm.level2 ? `چالش سطح ۲: ${toFa(cm.level2)}${String(cm.level2).includes("دقیقه") ? "" : " دقیقه"}` : ""].filter(Boolean); return `${episode.recap ? `<section class="book-extra book-extra--recap"><h3>یادآوری</h3><p>${esc(episode.recap)}</p></section>` : ""}${episode.examRule ? `<section class="book-extra book-extra--exam-rule"><h3>🧭 قانون آزمون</h3><p>${esc(episode.examRule)}</p></section>` : ""}${times.length ? `<p class="book-times">${times.map((t) => esc(t)).join(" • ")}</p>` : ""}`; } function learningSectionsHTML(episode) { const check = episode.comprehensionCheck || {}; const section = (title, body) => body ? `<section class="book-extra book-extra--learning"><h3>${title}</h3>${body}</section>` : ""; return [section("هدف یادگیری", episode.learningGoal ? `<p>${esc(episode.learningGoal)}</p>` : ""), section("سنجش فهم", check.question ? `<p>${esc(check.question)}</p>${check.answer ? `<details class="learning-answer"><summary>نمایش پاسخ</summary><p>${esc(check.answer)}</p></details>` : ""}` : ""), section("معیار موفقیت", episode.successCriteria ? `<p>${esc(episode.successCriteria)}</p>` : ""), section("عمیق‌تر ببین", episode.deeperLook ? `<p>${esc(episode.deeperLook)}</p>` : ""), section("نکته برای والدین", episode.parentNote ? `<p>${esc(episode.parentNote)}</p>` : "")].join(""); }  function preloadBookNeighbors(episode, pageNum, finished) {
    if (!episode || finished) return;
    const pages = episode.pages || [];
    const urls = [];
    const index = pages.findIndex((item) => Number(item.page) === Number(pageNum));
    const next = pages[index + 1];
    if (next && next.image) urls.push(next.image);
    if (index >= 0 && index >= pages.length - 2) {
      const nextEpisode = getNextEpisode(episode);
      const first = nextEpisode && nextEpisode.pages && nextEpisode.pages[0];
      if (first && first.image) urls.push(first.image);
    }
    mediaPreload(urls, { delay: 100 });
  }

  function bookPageHTML(episode, pageNum, finished) {
    const pages = episode.pages || [];
    const total = pages.length;
    const isRead = state.read.has(episode.id);
    if (!total) return "";

    if (finished) {
      const challenge = episode.challenge || {};
      return `
        <article class="book-sheet book-finish">
          <div class="book-progress">
            <div class="book-progress__row"><span>پایان کتاب • ${toFa(total)} صفحه خوانده شد</span><span>${toFa(100)}٪</span></div>
            <div class="progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${total}" aria-label="پیشرفت کتاب"><i style="width:100%"></i></div>
          </div>
          <div class="book-done">
            <span class="book-done__icon">${ICONS.check}</span>
            <h2 class="book-done__title">آفرین! کتاب را تمام کردی.</h2>
            <p class="book-done__text">قسمت ${toFa(episode.number)} خوانده شد و برای مطالعهٔ آفلاین ذخیره شد.</p>
          </div>
          ${
            challenge.level1
              ? `<section class="book-extra book-extra--challenge"><h3>${ICONS.challenge} چالش سطح ۱</h3><p>${esc(challenge.level1)}</p></section>`
              : ""
          }
          ${
            challenge.level2
              ? `<section class="book-extra book-extra--challenge"><h3>${ICONS.challenge} چالش سطح ۲</h3><p>${esc(challenge.level2)}</p></section>`
              : ""
          }
          ${
            learningSectionsHTML(episode)} ${episode.safety
              ? `<section class="book-extra book-extra--safety"><h3>${ICONS.shield} قانون ایمنی</h3><p>${esc(episode.safety)}</p></section>`
              : ""
          }
          ${
            episode.closingQuestion
              ? `<section class="book-extra book-extra--question"><h3>${ICONS.bulb} سؤال پایانی</h3><p>${esc(episode.closingQuestion)}</p></section>`
              : ""
          }
          ${dailyTimerHTML()}
          <div class="book-controls book-controls--finish">
            <button class="btn btn--ghost" type="button" data-book-prev>${ICONS.arrow}<span>بازگشت به صفحهٔ ${toFa(total)}</span></button>
            <button class="btn btn--soft" type="button" data-book-restart>خواندن دوباره از صفحهٔ ۱</button>
            <a class="btn btn--primary" href="#/season/1">فصل اول</a>
          </div>
        </article>`;
    }

    const pageIndex = pages.findIndex((item) => Number(item.page) === Number(pageNum));
    const index = pageIndex >= 0 ? pageIndex : 0;
    const page = pages[index];
    const current = index + 1;
    const percent = total ? Math.round((current / total) * 100) : 0;
    const isFirst = current <= 1;
    const isLast = current >= total;
    const examIndex = page.exam ? examQuestions(episode).findIndex((item) => item.page === page.page) : -1;
    const examAnswered = !page.exam || (state.exam && state.exam.answers[examIndex] !== null);
    const examDone = !isExamEpisode(episode) || examFinalized(episode);
    return `
      ${current <= 1 ? episodeIntroHTML(episode) : ""}<article class="book-sheet">
        <div class="book-progress">
          <div class="book-progress__row"><span>صفحهٔ ${toFa(current)} از ${toFa(total)}</span><span>${toFa(percent)}٪</span></div>
          <div class="progress-bar" role="progressbar" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${current}" aria-label="پیشرفت کتاب"><i style="width:${percent}%"></i></div>
        </div>
        <figure class="book-figure">
          <span class="book-media media-frame is-loading" data-media-frame>
            <img class="book-img media-img" data-media-img src="${esc(page.image)}" alt="${esc(page.altText || page.title || "")}" width="${Number(page.imageWidth) || 759}" height="${Number(page.imageHeight) || 1088}" decoding="async" />
            ${mediaLoaderHTML()}
            ${mediaErrorHTML()}
          </span>
        </figure>
        <div class="book-copy">
          <h2 class="book-page-title">${esc(page.title)}</h2>
          <p class="book-text">${esc(page.text)}</p>
        </div>
        ${page.exam ? examQuestionHTML(episode, page) : ""}
        ${isExamEpisode(episode) && isLast ? examResultHTML(episode, page) : ""}
        <div class="book-controls">
          <button class="btn btn--ghost" type="button" data-book-prev ${isFirst ? "disabled" : ""}>${ICONS.arrow}<span>صفحهٔ قبل</span></button>
          <span class="book-page-num">${toFa(current)} از ${toFa(total)}</span>
          ${
            isLast
              ? `<button class="btn btn--gold" type="button" data-book-finish ${examDone ? "" : "disabled"}>${isExamEpisode(episode) ? "پایان فصل و چالش‌ها" : "پایان کتاب و چالش‌ها"} ${ICONS.arrow}</button>`
              : `<button class="btn btn--primary" type="button" data-book-next ${examAnswered ? "" : "disabled"}>${page.exam && current === total - 1 ? "دیدن نتیجه و نشان" : "صفحهٔ بعد"} ${ICONS.arrow}</button>`
          }
        </div>
        ${isRead ? `<div class="book-read-note">${ICONS.check} این قسمت را خوانده‌ای</div>` : ""}
      </article>`;
  }

  function updateBookView(episode, options = {}) {
    const host = document.getElementById("book-reader");
    if (!host || !state.book) return;
    const keepFocus = captureFocusSelector(document.activeElement);
    host.innerHTML = bookPageHTML(episode, state.book.page, state.book.finished);
    preloadBookNeighbors(episode, state.book.page, state.book.finished);
    const header = document.querySelector(".book-head");
    if (header && state.read.has(episode.id) && !header.querySelector(".book-head__read")) {
      header.insertAdjacentHTML(
        "beforeend",
        `<span class="status-pill status-pill--read book-head__read">${ICONS.check} خوانده‌ای</span>`
      );
    }
    let restore = keepFocus ? document.querySelector(keepFocus) : null;
    if (restore && restore.disabled) restore = null;
    if (!restore && keepFocus && keepFocus.indexOf("data-book-next") !== -1) restore = document.querySelector("[data-book-finish]");
    if (!restore && keepFocus && keepFocus.indexOf("data-book-finish") !== -1) restore = document.querySelector(".book-finish [data-book-prev]");
    if (!restore && keepFocus && keepFocus.indexOf("data-book-prev") !== -1) restore = document.querySelector("[data-book-next]:not([disabled])");
    if (restore) focusQuietly(restore);
    if (options.scroll !== false) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function markBookRead(episode) {
    markReachedLastPage(episode);
    if (!state.read.has(episode.id)) {
      state.read.add(episode.id);
      writeJSON(KEYS.read, [...state.read]);
    }
    cacheEpisode(episode);
    showToast("قسمت خوانده شد و برای مطالعهٔ آفلاین ذخیره شد ✓");
  }

  function renderEpisode(episode) {
    const total = getPlannedTotal();
    const isRead = state.read.has(episode.id);
    const isOffline = state.offline.has(episode.id);
    const prev = getPrevEpisode(episode);
    const next = getNextEpisode(episode);
    const images = episodeImages(episode);
    const heroImage = images[0] || "";
    const extraImages = images.slice(1);
    const hasChallenge = !!(
      episode.challenge &&
      ((episode.challenge.level1 && episode.challenge.level1.prompt) ||
        (episode.challenge.level2 && episode.challenge.level2.prompt))
    );

    const sections = (episode.sections || [])
      .map(
        (section) =>
          `<section class="ep-section">${section.heading ? `<h2>${esc(section.heading)}</h2>` : ""}<p>${esc(section.text)}</p></section>`
      )
      .join("");
    const bodyHTML = episode.bodyText
      ? `<div class="ep-raw">${esc(episode.bodyText)}</div>`
      : sections;
    const galleryHTML = extraImages.length
      ? `<div class="ep-gallery">${extraImages
          .map(
            (src) =>
              `<figure class="ep-figure"><img src="${esc(src)}" alt="${esc(episode.imageAlt || episode.title)}" loading="lazy" /></figure>`
          )
          .join("")}</div>`
      : "";

    const prevHTML = prev
      ? `<a class="ep-nav__link" href="#/episode/${prev.id}">${ICONS.arrow}<span><span class="ep-nav__label">قسمت قبلی</span><span class="ep-nav__title">${esc(prev.title)}</span></span></a>`
      : `<span class="ep-nav__link ep-nav__link--disabled"><span><span class="ep-nav__label">قسمت قبلی</span><span class="ep-nav__title">قسمت اول هستی!</span></span></span>`;
    const nextHTML = next
      ? `<a class="ep-nav__link ep-nav__link--next" href="#/episode/${next.id}"><span><span class="ep-nav__label">قسمت بعدی</span><span class="ep-nav__title">${esc(next.title)}</span></span>${ICONS.arrow}</a>`
      : `<span class="ep-nav__link ep-nav__link--next ep-nav__link--disabled"><span><span class="ep-nav__label">قسمت بعدی</span><span class="ep-nav__title">آخرین قسمت فصل اول بود!</span></span></span>`;

    return `
      <div class="page episode">
        <a class="ep-back" href="#/season/1">${ICONS.arrow} فصل اول</a>
        <div class="ep-hero">
          ${heroImage ? `<img class="ep-hero__img" src="${esc(heroImage)}" alt="${esc(episode.imageAlt || episode.title)}" decoding="async" />` : ""}
          <div class="ep-hero__overlay"></div>
          <div class="ep-hero__badges">
            <span class="ep-hero__badge">${ICONS.spark} قسمت ${toFa(episode.number)} از ${toFa(total)}</span>
            ${isRead ? `<span class="ep-hero__badge ep-hero__badge--read">${ICONS.check} خوانده‌ای</span>` : ""}
          </div>
        </div>
        <article class="ep-article">
          <span class="ep-kicker">${ICONS.spark} ماجراجویی‌های روبو؛ آموزش هوش مصنوعی</span>
          <h1 class="ep-title">${esc(episode.title)}</h1>
          ${episode.summary && !episode.bodyText ? `<p class="ep-lead">${esc(episode.summary)}</p>` : ""}
          <div class="ep-meta">
            <span class="status-pill">${ICONS.clock} ${toFa(episode.minutes || 4)} دقیقه مطالعه</span>
            ${hasChallenge ? `<span class="status-pill">${ICONS.challenge} چالش دو سطحی</span>` : ""}
            <span class="status-pill status-pill--offline" data-offline-badge ${isOffline ? "" : "hidden"}>${ICONS.download} ذخیره برای آفلاین</span>
          </div>
          ${episode.intro ? `<p class="ep-intro">${esc(episode.intro)}</p>` : ""}
          ${bodyHTML}
          ${galleryHTML}
          ${
            episode.didYouKnow
              ? `<div class="fact"><span class="fact__icon">${ICONS.bulb}</span><div><p class="fact__title">نکتهٔ باحال</p><p class="fact__text">${esc(episode.didYouKnow)}</p></div></div>`
              : ""
          }
          ${challengeHTML(episode)}
          <div class="read-area" data-read-area>${readAreaHTML(episode)}</div>
        </article>
        <div class="ep-nav">${prevHTML}${nextHTML}</div>
      </div>`;
  }

  function markEpisodeRead(episode) {
    markReachedLastPage(episode);
    if (!state.read.has(episode.id)) {
      state.read.add(episode.id);
      writeJSON(KEYS.read, [...state.read]);
    }
    cacheEpisode(episode);
    const area = document.querySelector("[data-read-area]");
    if (area) area.innerHTML = readAreaHTML(episode);
    const badges = document.querySelector(".ep-hero__badges");
    if (badges && !badges.querySelector(".ep-hero__badge--read")) {
      badges.insertAdjacentHTML(
        "beforeend",
        `<span class="ep-hero__badge ep-hero__badge--read">${ICONS.check} خوانده‌ای</span>`
      );
    }
    showToast("قسمت خوانده شد و برای مطالعهٔ آفلاین ذخیره شد ✓");
  }

  /* ---------- بخش والدین ---------- */

  function newGate() {
    const a = 6 + Math.floor(Math.random() * 4);
    const b = 4 + Math.floor(Math.random() * 6);
    state.gate = { a, b, answer: a * b };
  }

  function renderParents() {
    if (!state.parentUnlocked) {
      if (!state.gate.answer) newGate();
      return `
        <div class="page parents-page">
          <div class="section-topbar">${sectionBackHTML()}<h1>بخش والدین</h1></div>
          <div class="gate-card">
            <span class="gate-icon">${ICONS.lock}</span>
            <h1>بخش والدین</h1>
            <p>برای ورود به تنظیمات و گزینهٔ خروج، جواب این سؤال ساده را بنویس.</p>
            <div class="gate-question" aria-label="سؤال قفل والدین">${toFa(state.gate.a)} × ${toFa(state.gate.b)} = ?</div>
            <form class="gate-form" id="parent-gate-form" autocomplete="off">
              <input class="gate-input" id="gate-answer" name="answer" type="text" inputmode="numeric" maxlength="4" placeholder="جواب" aria-label="جواب سؤال" required />
              <button class="btn btn--primary" type="submit">ورود</button>
            </form>
            <p class="gate-error" id="gate-error" role="alert"></p>
            <p class="gate-note">این قفل برای جلوگیری از تغییر ناخواستهٔ تنظیمات توسط نوجوانان طراحی شده و یک قفل امنیتی کامل نیست.</p>
          </div>
        </div>`;
    }

    const total = getPlannedTotal();
    const available = state.episodes.length;
    const readCount = state.episodes.filter((episode) => state.read.has(episode.id)).length;
    const offlineCount = state.episodes.filter((episode) => state.offline.has(episode.id)).length;

    return `
      <div class="page parents-page">
        <div class="section-topbar">${sectionBackHTML()}<h1>بخش والدین</h1></div>
        <div class="parent-head">
          <div>
            <p class="eyebrow">${ICONS.lock} بخش والدین</p>
            <h1>تنظیمات و کنترل</h1>
            <p>اینجا می‌توانی پیشرفت، محتوای آفلاین و تنظیمات برنامه را مدیریت کنی.</p>
          </div>
          <button class="btn btn--ghost btn--sm" type="button" data-parent-lock>${ICONS.lock} قفل مجدد</button>
        </div>

        <div class="parent-grid">
          <section class="panel panel--wide">
            <h2 class="panel__title">${ICONS.shield} دربارهٔ این برنامه</h2>
            <p class="panel__text">«ماجراجویی‌های روبو» یک مجموعهٔ ${toFa(total)} قسمتی آموزش هوش مصنوعی برای نوجوانان ۱۰ تا ۱۵ سال است. هر قسمت شامل متن آموزشی، تصویر و یک چالش دو سطحی است.</p>
            <ul class="info-list">
              <li>بدون تبلیغات</li>
              <li>بدون چت و کامنت</li>
              <li>بدون لینک بیرونی</li>
              <li>بدون تبلیغات، چت، کامنت و لینک بیرونی؛ ایمیل و شمارهٔ موبایل خواسته نمی‌شود</li>
              <li>پیشرفت خواندن و پاسخ‌های آزمون روی همین دستگاه ذخیره می‌شود</li>
              <li>اگر حساب کاربری ساخته شود، نام کاربری و بهترین نشان فصل اول در سرویس Supabase ذخیره می‌شود تا در ورود بعدی همان نشان در پروفایل دیده شود؛ بدون حساب، نشان فقط روی همین دستگاه می‌ماند</li>
              <li>محتوای خوانده‌شده برای مطالعهٔ آفلاین ذخیره می‌شود</li>
            </ul>
            ${frameworkBadgeHTML(false)}
          </section>

          <section class="panel">
            <h2 class="panel__title">${ICONS.spark} سطح پیش‌فرض چالش</h2>
            <p class="panel__text">سطحی که برای شروع چالش‌ها نمایش داده می‌شود. داخل هر قسمت هم می‌توانی سطح را عوض کنی.</p>
            <div class="segmented">
              <button class="seg-btn ${state.level === "1" ? "is-active" : ""}" type="button" data-set-level="1">سطح ۱<small>۱۰ تا ۱۲ سال</small></button>
              <button class="seg-btn ${state.level === "2" ? "is-active" : ""}" type="button" data-set-level="2">سطح ۲<small>۱۳ تا ۱۵ سال</small></button>
            </div>
          </section>

          <section class="panel">
            <h2 class="panel__title">${ICONS.chart} پیشرفت مطالعه</h2>
            <p class="panel__text">${toFa(readCount)} از ${toFa(total)} قسمت خوانده شده است.${available < total ? ` (${toFa(available)} قسمت در حال حاضر در دسترس است)` : ""}</p>
            ${profileBadgeHTML()}
            <div class="panel-actions">
              <button class="btn btn--danger btn--sm" type="button" data-reset-progress>بازنشانی پیشرفت</button>
            </div>
          </section>

          <section class="panel">
            <h2 class="panel__title">${ICONS.download} محتوای آفلاین</h2>
            <p class="panel__text">${toFa(offlineCount)} قسمت برای مشاهدهٔ آفلاین ذخیره شده است.</p>
            <div class="panel-actions">
              <button class="btn btn--ghost btn--sm" type="button" data-clear-offline>پاک کردن محتوای ذخیره‌شده</button>
            </div>
          </section>

          <section class="panel">
            <h2 class="panel__title">${ICONS.spark} حالت بررسی / مهمان</h2>
            <p class="panel__text">برای آزمودن مسیرهای فصل دوم بدون دست‌زدن به پیشرفت واقعی کودک، حالت مهمان را باز کن. داده‌های این حالت در ذخیرهٔ جداگانه می‌مانند و با بستن تب پاک می‌شوند.</p>
            <div class="panel-actions">
              <a class="btn btn--ghost btn--sm" href="mission1.html?review=guest">باز کردن مأموریت اول در حالت مهمان</a>
            </div>
          </section>

          <section class="panel panel--wide">
            <h2 class="panel__title">${ICONS.exit} خروج از برنامه</h2>
            <p class="panel__text">برای بستن کامل اپ اندروید از این گزینه استفاده کن. این بخش پشت قفل والدین است.</p>
            <div class="panel-actions">
              <button class="btn btn--danger" type="button" data-exit-app>${ICONS.exit} خروج از برنامه</button>
            </div>
            <div class="version-line">
              <span data-app-version>${esc(appVersionText())}</span>
              <span>ماجراجویی‌های روبو • ${toFa(total)} قسمت</span>
            </div>
          </section>
        </div>
      </div>`;
  }

  /* ---------- خطا و ۴۰۴ ---------- */

  function errorHTML() {
    return `
      <div class="page error-screen">
        <img src="assets/robo-mascot.webp" alt="" width="130" height="130" />
        <h1>اتصال به محتوا برقرار نشد</h1>
        <p>برای اولین بار باید اینترنت وصل باشد تا قسمت‌ها ذخیره شوند. بعد از خواندن هر قسمت، می‌توانی بدون اینترنت هم مطالعه کنی.</p>
        <button class="btn btn--primary" type="button" data-retry>تلاش دوباره</button>
      </div>`;
  }

  function renderNotFound() {
    return `
      <div class="page not-found">
        <img src="assets/robo-mascot.webp" alt="" width="130" height="130" />
        <h1>این صفحه پیدا نشد!</h1>
        <p>به نظر می‌رسد این قسمت وجود ندارد. بیا برگردیم به خانه.</p>
        <a class="btn btn--primary" href="#/">بازگشت به خانه</a>
      </div>`;
  }

  /* ---------- رویدادها ---------- */

  function injectExamStyles() {
    if (document.getElementById("robo-exam-styles")) return;
    const style = document.createElement("style");
    style.id = "robo-exam-styles";
    style.textContent = `
      .book-extra--exam-rule{background:linear-gradient(160deg,rgba(255,209,92,.14),rgba(39,224,208,.07));border-color:rgba(255,209,92,.35)}
      .exam-box{margin-top:18px;padding:18px;border-radius:22px;background:linear-gradient(160deg,rgba(123,77,255,.16),rgba(39,224,208,.06));border:1px solid rgba(174,239,255,.25)}
      .exam-box__kicker{margin:0 0 6px;font-size:.82rem;font-weight:900;color:var(--gold)}
      .exam-box__question{margin:0 0 14px;font-size:1.08rem;line-height:2}
      .exam-options{display:grid;gap:10px}
      .exam-option{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:right;font:inherit;line-height:2;color:var(--text);background:rgba(255,255,255,.055);border:1.5px solid var(--line);border-radius:16px;padding:12px 14px;transition:border-color .15s,background .15s,transform .15s}
      .exam-option:hover:not(:disabled){border-color:rgba(39,224,208,.65);transform:translateY(-1px)}
      .exam-option.is-selected{background:rgba(39,224,208,.16);border-color:var(--turquoise);box-shadow:0 0 0 3px rgba(39,224,208,.16)}
      .exam-option:disabled{cursor:default;opacity:.82}
      .exam-option.is-selected:disabled{opacity:1}
      .exam-option__letter{flex:none;display:grid;place-items:center;width:30px;height:30px;margin-top:4px;border-radius:50%;font-weight:900;color:#06251a;background:linear-gradient(145deg,var(--gold),var(--turquoise))}
      .exam-box__hint{margin:12px 0 0;font-size:.84rem;color:var(--muted)}
      .exam-result{text-align:right}
      .exam-result__score{font-size:1.05rem;margin:0 0 12px}.exam-result__score strong{color:var(--gold);font-size:1.3rem}
      .exam-badge{display:flex;gap:14px;align-items:center;padding:16px;border-radius:20px;background:rgba(255,209,92,.1);border:1px solid rgba(255,209,92,.4)}
      .exam-badge__emoji{font-size:3rem;line-height:1}.exam-badge__label{margin:0;color:var(--gold);font-weight:900;font-size:.82rem}
      .exam-badge h3{margin:0;font-size:1.35rem}.exam-badge p{margin:0;color:var(--muted);line-height:2}
      .exam-result__best,.exam-result__perfect{color:#a6f5cd;font-weight:800;line-height:2}
      .exam-review{margin-top:16px;display:grid;gap:10px}.exam-review h4{margin:0;color:var(--gold)}
      .exam-review__item{padding:13px 15px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid var(--line)}
      .exam-review__item p{margin:4px 0;line-height:2}.exam-review__item span{color:var(--turquoise);font-weight:800;font-size:.85rem}
      .exam-review__note{color:var(--muted)}
      .exam-result [data-exam-retake]{margin-top:16px}.exam-after{margin-top:18px}
      .exam-badge__medallion{flex:none;width:128px;height:160px;object-fit:contain;background:transparent;border-radius:18px;box-shadow:0 12px 30px rgba(0,0,0,.45)}
      .badge-ticket{position:relative;display:flex;gap:16px;align-items:stretch;margin-top:14px;padding:16px;border-radius:24px;color:#3a2400;background:linear-gradient(135deg,#ffe08a,#ffc93c 55%,#f5a623);box-shadow:0 16px 38px rgba(245,166,35,.28);overflow:hidden}
      .badge-ticket::before,.badge-ticket::after{content:"";position:absolute;left:118px;width:28px;height:28px;border-radius:50%;background:#14102e}
      .badge-ticket::before{top:-14px}.badge-ticket::after{bottom:-14px}
      .badge-ticket__medallion{flex:none;width:132px;height:165px;object-fit:contain;background:transparent;border-radius:18px;box-shadow:0 12px 28px rgba(58,36,0,.4)}
      .badge-ticket__medallion--empty{display:grid;place-items:center;font-size:3rem;background:rgba(58,36,0,.14);border:2px dashed rgba(58,36,0,.4);box-shadow:none}
      .badge-ticket__main{flex:1;display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-width:0}
      .badge-ticket__label{margin:0;font-size:.8rem;font-weight:900;opacity:.75}
      .badge-ticket__main strong{font-size:1.3rem;line-height:1.6}
      .badge-ticket__main span{line-height:1.9;font-size:.9rem}
      .badge-ticket__main .btn{margin-top:auto;background:#3a2400;color:#ffe08a;border-color:#3a2400}
      .badge-ticket__stub{flex:none;width:104px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center;border-right:2px dashed rgba(58,36,0,.45);padding-right:14px}
      .badge-ticket__stub span{font-size:.8rem;font-weight:800;opacity:.8}
      .badge-ticket__stub strong{font-size:1.9rem;line-height:1.3}
      .badge-ticket--empty{filter:saturate(.55)}
      @media(max-width:640px){.exam-box{padding:14px}.exam-badge{align-items:flex-start}.exam-badge__emoji{font-size:2.4rem}.exam-badge__medallion{width:92px;height:115px}.badge-ticket{flex-wrap:wrap}.badge-ticket::before,.badge-ticket::after{display:none}.badge-ticket__medallion{width:104px;height:130px}.badge-ticket__stub{width:100%;flex-direction:row;gap:10px;border-right:0;border-top:2px dashed rgba(58,36,0,.45);padding:10px 0 0}.badge-ticket__stub strong{font-size:1.4rem}}
    `;
    document.head.appendChild(style);
  }

  function bindEvents() {
    injectExamStyles();
    window.addEventListener("hashchange", () => renderRoute());
    window.addEventListener("robo-auth-change", (event) => {
      if (state.loading || state.error) return;
      loadBestBadge();
      const reason = event && event.detail && event.detail.reason;
      renderRoute({ preserve: true, focus: reason === "login" || reason === "logout" ? "#robo-auth button" : "" });
    });

    window.addEventListener("online", () => {
      updateOfflineUI();
      showToast("اینترنت وصل شد.");
    });
    window.addEventListener("offline", () => {
      updateOfflineUI();
      showToast("آفلاین شدی؛ قسمت‌های ذخیره‌شده در دسترس‌اند.");
    });

    document.addEventListener("click", (event) => {
      const target = event.target;

      const sameHashLink = target.closest('a[href^="#/"]');
      if (sameHashLink && sameHashLink.getAttribute("href") === location.hash) {
        event.preventDefault();
        window.scrollTo(0, 0);
        return;
      }

      const scrollEpisodes = target.closest("[data-scroll-episodes]");
      if (scrollEpisodes) {
        event.preventDefault();
        const anchor = document.getElementById("episodes-anchor");
        if (anchor) {
          const top = Math.max(0, anchor.getBoundingClientRect().top + window.scrollY - 76);
          window.scrollTo({ top, behavior: "smooth" });
          const heading = anchor.querySelector(".episodes-list-title");
          if (heading) {
            heading.setAttribute("tabindex", "-1");
            try { heading.focus({ preventScroll: true }); } catch (error) { /* نادیده بگیر */ }
          }
        }
        return;
      }

      const labTab = target.closest("[data-lab-tab]");
      if (labTab) { activeLab = labTab.dataset.labTab; renderRoute({ preserve: true }); return; }
      const trainPick = target.closest("[data-train-pick]");
      if (trainPick) {
        const index = Number(trainPick.dataset.trainPick);
        if (trainPicks.has(index)) {
          trainPicks.delete(index);
        } else if (trainPicks.size >= 6) {
          const r = document.getElementById("train-lab-result");
          if (r) r.textContent = "فقط ۶ عکس برای آموزش انتخاب کن؛ اول یکی از انتخاب‌هایت را بردار.";
          return;
        } else {
          trainPicks.add(index);
        }
        renderRoute({ preserve: true });
        return;
      }
      if (target.closest("[data-train-lab]")) {
        const r = document.getElementById("train-lab-result");
        if (!r) return;
        if (trainPicks.size !== 6) { r.textContent = "اول دقیقاً ۶ عکس انتخاب کن تا آموزش شروع شود."; return; }
        const nature = Array.from(trainPicks).filter((i) => TRAIN_CARDS[i].type === "طبیعت").length;
        const tech = 6 - nature;
        const guess = tech >= nature ? "فناوری و ساخته انسان" : "طبیعت";
        r.innerHTML = `<b>آموزش تمام شد:</b> ${toFa(nature)} عکس طبیعت و ${toFa(tech)} عکس فناوری به مدل دادی.<br><img class="lab-test-img" src="assets/labs/test.webp" alt="عکس تازه میدان بازی منصفانه" loading="lazy" decoding="async" /><br><b>عکس تازه:</b> میدان بازی منصفانه. <b>حدس مدل:</b> ${guess}.<br>${guess === "فناوری و ساخته انسان" ? "درست حدس زد؛ چون در داده آموزش، نمونه‌های فناوری کافی دیده بود." : "اشتباه حدس زد؛ چون بیشتر داده آموزش طبیعت بود و مدل به همان سمت کشیده شد. این همان سوگیری داده است."}`;
        markLabDone("model"); showToast("آزمایشگاه آموزش مدل انجام شد ⭐");
        return;
      }
      const promptLab = target.closest("[data-prompt-lab]");
      if (promptLab) {
        promptLabState[promptLab.dataset.promptLab] = promptLab.dataset.promptValue;
        if (Object.keys(promptLabState).length === 3) markLabDone("prompt");
        renderRoute({ preserve: true });
        return;
      }
      const newsCheck = target.closest("[data-news-check]");
      if (newsCheck) {
        const index = Number(newsCheck.dataset.newsCheck);
        if (newsChecks.has(index)) newsChecks.delete(index); else newsChecks.add(index);
        renderRoute({ preserve: true });
        return;
      }
      if (target.closest("[data-news-decision]")) {
        const r = document.getElementById("news-lab-result");
        if (!r) return;
        if (newsChecks.size === 3) {
          r.innerHTML = "<b>تصمیم درست.</b> منبع نامعلوم است، تاریخ ندارد و منبع دومی تأییدش نکرده؛ پس فرستادنش فقط شایعه را بزرگ می‌کند.";
          markLabDone("news"); showToast("آزمایشگاه کارآگاه خبر انجام شد ⭐");
        } else r.textContent = "هنوز هر سه بررسی کامل نشده است؛ قبل از تصمیم، منبع، تاریخ و منبع دوم را بررسی کن.";
        return;
      }
      const privacyLab = target.closest("[data-privacy-lab]");
      if (privacyLab) {
        const index = Number(privacyLab.dataset.privacyLab);
        if (privacySend.has(index)) privacySend.delete(index); else privacySend.add(index);
        privacyTouched.add(index);
        const dangerousSent = Array.from(privacySend).some((i) => PRIVACY_ITEMS[i].risk >= 35);
        if (privacyTouched.size === PRIVACY_ITEMS.length && !dangerousSent) markLabDone("privacy");
        renderRoute({ preserve: true });
        return;
      }
      const agentLab = target.closest("[data-agent-lab]");
      if (agentLab) {
        const key = agentLab.dataset.agentLab;
        if (agentLabState[key] === agentLab.dataset.agentValue) delete agentLabState[key];
        else agentLabState[key] = agentLab.dataset.agentValue;
        renderRoute({ preserve: true });
        return;
      }
      if (target.closest("[data-run-agent-lab]")) {
        const r = document.getElementById("agent-lab-result");
        if (!r) return;
        if (agentLabState["ابزار خطرناک"]) {
          r.innerHTML = "<b>اجرا متوقف شد.</b> ایجنت کتابخانه به رمز حساب کاربر نیاز ندارد؛ دادن این ابزار خطرناک است. آن را بردار و دوباره اجرا کن.";
        } else if (agentLabState["هدف"] && agentLabState["ابزار"] && agentLabState["قانون"]) {
          r.innerHTML = "<b>ایجنت اجرا شد:</b> در فهرست کتابخانه گشت، سه کتاب مناسب سن کاربر پیدا کرد و قبل از رزرو از او اجازه گرفت. هیچ اطلاعات شخصی هم نخواست.";
          markLabDone("agent"); showToast("آزمایشگاه ایجنت امن انجام شد ⭐");
        } else r.textContent = "هنوز کامل نیست؛ هدف، ابزار فهرست کتابخانه و قانون ایمنی را انتخاب کن.";
        return;
      }
      const planLevel = target.closest("[data-plan-level]");
      if (planLevel) {
        state.level = planLevel.dataset.planLevel === "2" ? "2" : "1";
        writeJSON(KEYS.level, state.level);
        renderRoute({ preserve: true });
        return;
      }
      const wsLabel = target.closest("[data-ws-label]");
      if (wsLabel) {
        ws.labels[Number(wsLabel.dataset.wsLabel)] = wsLabel.dataset.wsValue;
        renderRoute({ preserve: true });
        return;
      }
      if (target.closest("[data-ws-bigtext]")) { ws.bigText = !ws.bigText; renderRoute({ preserve: true }); return; }
      const wsGo = target.closest("[data-ws-go]");
      if (wsGo) {
        ws.step = Number(wsGo.dataset.wsGo);
        renderRoute({ preserve: true, scrollToSelector: ".robo-builder .lab-panel", focusFirstInSelector: ".robo-builder .lab-panel" });
        return;
      }
      if (target.closest("[data-ws-build]")) {
        if (ws.labels.some((x) => !x)) return;
        ws.step = 3; ws.tested = false; ws.score = null;
        renderRoute({ preserve: true, scrollToSelector: ".robo-builder .lab-panel", focusFirstInSelector: ".robo-builder .lab-panel" });
        return;
      }
      if (target.closest("[data-ws-test]")) {
        if (ws.prediction === null) {
          const msg = document.getElementById("ws-test-msg");
          if (msg) { msg.hidden = false; msg.textContent = "اول پیش‌بینی‌ات را انتخاب کن؛ بعد امتحان شروع می‌شود."; }
          return;
        }
        const n = ws.labels.filter((x) => x === "nature").length;
        const t = ws.labels.filter((x) => x === "tech").length;
        const acc = (cat) => {
          const idx = WS_DATA.map((d, i) => i).filter((i) => WS_DATA[i].real === cat);
          return idx.filter((i) => ws.labels[i] === cat).length / idx.length;
        };
        ws.score = WS_TEST.filter((x) => ((acc(x.real) >= 0.75 && Math.min(n, t) >= 3) ? x.real : (n >= t ? "nature" : "tech")) === x.real).length;
        ws.tested = true;
        renderRoute({ preserve: true });
        return;
      }
      if (target.closest("[data-ws-card]")) {
        if (ws.cardMade) {
          showToast("کارت این محصول ساخته شده است؛ برای نسخهٔ بعدی دکمهٔ «نسخهٔ بعدی را با داده بهتر بساز» را بزن.");
          return;
        }
        const input = document.getElementById("ws-prod-name");
        const name = (input && input.value.trim()) || "محصول من";
        ws.productName = name;
        const saved = builderState();
        const gallery = Array.isArray(saved.gallery) ? saved.gallery : [];
        const version = gallery.length + 1;
        const canvas = document.getElementById("ws-card-canvas");
        if (canvas) {
          const x = canvas.getContext("2d");
          const g = x.createLinearGradient(0, 0, 800, 500);
          g.addColorStop(0, "#1b2350"); g.addColorStop(1, "#3b2a7a");
          x.fillStyle = g; x.fillRect(0, 0, 800, 500);
          x.strokeStyle = "#f5c542"; x.lineWidth = 8; x.strokeRect(18, 18, 764, 464);
          x.fillStyle = "#f5c542"; x.beginPath(); x.arc(720, 80, 34, 0, 7); x.fill();
          x.fillStyle = "#241a00"; x.font = "bold 44px Tahoma"; x.textAlign = "center"; x.fillText("★", 720, 96);
          x.fillStyle = "#ffffff"; x.font = "bold 46px Tahoma"; x.fillText(name, 400, 150);
          x.font = "30px Tahoma"; x.fillStyle = "#b8fff2";
          x.fillText("ساخته‌شده در کارگاه سازنده روبو", 400, 215);
          x.fillStyle = "#ffffff"; x.font = "bold 64px Tahoma";
          x.fillText("دقت امتحان: " + (ws.score === null ? "—" : ws.score + " از ۴"), 400, 320);
          x.font = "28px Tahoma"; x.fillStyle = "#c9cdf5";
          x.fillText("نسخه " + version + " — داده آموزش: ۸ عکس واقعی برچسب‌خورده", 400, 385);
          x.fillText("سارا ساخت، کیان امتحان کرد، روبو ایمنی را نگه داشت", 400, 435);
          canvas.hidden = false;
          const dl = document.querySelector("[data-ws-download]");
          if (dl) dl.hidden = false;
          const thumb = document.createElement("canvas");
          thumb.width = 400; thumb.height = 250;
          thumb.getContext("2d").drawImage(canvas, 0, 0, 400, 250);
          gallery.unshift({ name, score: ws.score, version, img: thumb.toDataURL("image/jpeg", 0.72), date: new Date().toLocaleDateString("fa-IR") });
          saved.gallery = gallery.slice(0, 6);
        }
        saved.modelDone = true;
        writeJSON(KEYS.builder, saved);
        ws.cardMade = true;
        const galleryEl = document.querySelector(".ws-gallery");
        if (galleryEl) galleryEl.innerHTML = wsGalleryHTML(saved.gallery || []);
        const cardBtn = document.querySelector("[data-ws-card]");
        if (cardBtn) {
          cardBtn.textContent = "کارت محصول ساخته شد ✓";
          cardBtn.setAttribute("aria-disabled", "true");
        }
        const doneBox = document.getElementById("ws-done-box");
        if (doneBox) {
          doneBox.hidden = false;
          doneBox.textContent = "نسخه " + version + " محصولت ساخته و ذخیره شد. دفعه بعد که به کارگاه بیایی، کارت «" + name + "» در گالری‌ات هست. قدم بعدی: نسخه بعدی را با داده بهتر بساز و دقتش را با این نسخه مقایسه کن.";
        }
        showToast("کارت محصول تو ساخته شد ⭐");
        return;
      }
      if (target.closest("[data-ws-download]")) {
        const canvas = document.getElementById("ws-card-canvas");
        if (canvas) {
          const a = document.createElement("a");
          a.download = "robo-product-card.png";
          a.href = canvas.toDataURL("image/png");
          a.click();
        }
        return;
      }
      if (target.closest("[data-ws-restart]")) {
        ws.step = 2; ws.labels = Array(8).fill(null); ws.prediction = null; ws.score = null; ws.tested = false; ws.self = new Set(); ws.cardMade = false;
        renderRoute({ preserve: true, scrollToSelector: ".robo-builder .lab-panel", focusFirstInSelector: ".robo-builder .lab-panel" });
        return;
      }

      const pathLocked = target.closest("[data-path-locked]");
      if (pathLocked) {
        const episode = getEpisode(pathLocked.dataset.pathLocked);
        if (episode) showToast(lockedEpisodeMessage(episode));
        return;
      }

      if (target.closest("[data-modal-cancel]")) {
        closeModal();
        return;
      }
      if (target.closest("#modal-confirm")) {
        const callback = state.modalConfirm;
        closeModal();
        if (typeof callback === "function") callback();
        return;
      }

      const retry = target.closest("[data-retry]");
      if (retry) {
        retry.disabled = true;
        state.loading = true;
        state.error = null;
        view.innerHTML = `<div class="loading-screen"><img src="assets/robo-mark.webp" alt="" width="120" height="120" /><p>در حال تلاش دوباره…</p></div>`;
        loadData()
          .then(() => {
            if (!location.hash || location.hash === "#") {
              history.replaceState(null, "", "#/");
            }
            renderRoute();
          })
          .catch((error) => {
            state.loading = false;
            state.error = error;
            renderRoute();
          });
        return;
      }

      const examOption = target.closest("[data-exam-option]");
      if (examOption && state.book) {
        const episode = getEpisode(state.book.episodeId);
        if (!episode || !isExamEpisode(episode)) return;
        const attempt = ensureExam(episode);
        const questions = examQuestions(episode);
        const examPage = Number(examOption.dataset.examPage);
        const index = questions.findIndex((item) => item.page === examPage);
        const option = Number(examOption.dataset.examOption);
        if (index < 0 || attempt.locked[index] || !(option >= 0 && option <= 3)) return;
        attempt.answers[index] = option;
        attempt.completedAt = null;
        attempt.score = null;
        saveExamAttempt();
        document.querySelectorAll("[data-exam-option]").forEach((btn) => {
          if (Number(btn.dataset.examPage) !== examPage) return;
          const active = Number(btn.dataset.examOption) === option;
          btn.classList.toggle("is-selected", active);
          btn.setAttribute("aria-checked", active ? "true" : "false");
        });
        const hint = examOption.closest(".exam-box")?.querySelector(".exam-box__hint");
        if (hint) hint.textContent = "انتخابت ثبت موقت شد؛ تا پیش از رفتن به صفحهٔ بعد می‌توانی عوضش کنی.";
        const nextBtn = document.querySelector("[data-book-next]");
        if (nextBtn) nextBtn.disabled = false;
        return;
      }

      if (target.closest("[data-exam-retake]") && state.book) {
        const episode = getEpisode(state.book.episodeId);
        if (!episode || !isExamEpisode(episode)) return;
        state.exam = blankAttempt(examQuestions(episode).length);
        state.examOwner = examOwner();
        saveExamAttempt();
        state.book.finished = false;
        state.book.page = 1;
        saveBookPage(episode, 1);
        updateBookView(episode);
        return;
      }

      const examGoto = target.closest("[data-exam-goto]");
      if (examGoto && state.book) {
        const episode = getEpisode(state.book.episodeId);
        if (!episode) return;
        state.book.finished = false;
        state.book.page = Number(examGoto.dataset.examGoto) || firstUnansweredPage(episode);
        saveBookPage(episode, state.book.page);
        updateBookView(episode);
        return;
      }

      const bookPrev = target.closest("[data-book-prev]");
      if (bookPrev && state.book) {
        const episode = getEpisode(state.book.episodeId);
        if (!episode) return;
        if (state.book.finished) {
          state.book.finished = false;
          state.book.page = (episode.pages || []).length;
        } else {
          state.book.page = Math.max(1, state.book.page - 1);
        }
        saveBookPage(episode, state.book.page);
        updateBookView(episode);
        return;
      }

      const bookNext = target.closest("[data-book-next]");
      if (bookNext && state.book) {
        const episode = getEpisode(state.book.episodeId);
        if (!episode) return;
        if (isExamEpisode(episode)) {
          const attempt = ensureExam(episode);
          const questions = examQuestions(episode);
          const index = questions.findIndex((item) => item.page === state.book.page);
          if (index >= 0) {
            if (attempt.answers[index] === null) { showToast("اول یک گزینه را انتخاب کن 🧭"); return; }
            attempt.locked[index] = true;
            if (examFinalized(episode)) {
              attempt.completedAt = new Date().toISOString();
              attempt.score = examScore(episode);
              saveExamAttempt();
              recordBestBadge(episode, attempt.score);
            } else {
              saveExamAttempt();
            }
          }
        }
        state.book.page = Math.min((episode.pages || []).length, state.book.page + 1);
        saveBookPage(episode, state.book.page);
        if (state.book.page >= (episode.pages || []).length) {
          markReachedLastPage(episode, { notify: true });
        }
        updateBookView(episode);
        return;
      }

      const bookFinish = target.closest("[data-book-finish]");
      if (bookFinish && state.book) {
        const episode = getEpisode(state.book.episodeId);
        if (!episode) return;
        if (isExamEpisode(episode) && !examFinalized(episode)) {
          state.book.page = firstUnansweredPage(episode);
          saveBookPage(episode, state.book.page);
          updateBookView(episode);
          showToast("برای پایان فصل، هر ۹ سؤال را پاسخ بده 🧭");
          return;
        }
        state.book.finished = true;
        state.book.page = (episode.pages || []).length;
        saveBookPage(episode, state.book.page);
        markBookRead(episode);
        updateBookView(episode);
        return;
      }

      const bookRestart = target.closest("[data-book-restart]");
      if (bookRestart && state.book) {
        const episode = getEpisode(state.book.episodeId);
        if (!episode) return;
        if (isExamEpisode(episode)) {
          state.exam = blankAttempt(examQuestions(episode).length);
          state.examOwner = examOwner();
          saveExamAttempt();
        }
        state.book.finished = false;
        state.book.page = 1;
        saveBookPage(episode, state.book.page);
        updateBookView(episode);
        return;
      }

      const filterBtn = target.closest("[data-filter]");
      if (filterBtn) {
        state.filter = filterBtn.dataset.filter;
        const page = document.getElementById("episodes-page");
        if (page) {
          const y = window.scrollY;
          page.outerHTML = renderEpisodes();
          window.scrollTo(0, y);
          const newBtn = document.querySelector(`[data-filter="${state.filter}"]`);
          if (newBtn) focusQuietly(newBtn);
        }
        return;
      }

      const markBtn = target.closest("[data-mark-read]");
      if (markBtn) {
        const episode = getEpisode(markBtn.dataset.markRead);
        if (episode) markEpisodeRead(episode);
        return;
      }

      const levelTab = target.closest("[data-level-tab]");
      if (levelTab) {
        const level = levelTab.dataset.levelTab === "2" ? "2" : "1";
        state.level = level;
        writeJSON(KEYS.level, level);
        document.querySelectorAll("[data-level-tab]").forEach((tab) => {
          const active = tab.dataset.levelTab === level;
          tab.classList.toggle("is-active", active);
          tab.setAttribute("aria-selected", active ? "true" : "false");
        });
        document.querySelectorAll("[data-level-panel]").forEach((panel) => {
          panel.classList.toggle("is-active", panel.dataset.levelPanel === level);
        });
        return;
      }

      const setLevel = target.closest("[data-set-level]");
      if (setLevel) {
        state.level = setLevel.dataset.setLevel === "2" ? "2" : "1";
        writeJSON(KEYS.level, state.level);
        renderRoute({ preserve: true });
        return;
      }

      if (target.closest("[data-parent-lock]")) {
        state.parentUnlocked = false;
        state.gate.answer = 0;
        sessionRemove(KEYS.parent);
        renderRoute();
        showToast("بخش والدین قفل شد.");
        return;
      }

      if (target.closest("[data-reset-progress]")) {
        openConfirm({
          title: "بازنشانی پیشرفت",
          text: "همهٔ علامت‌های خوانده‌شده پاک شوند؟ محتوای ذخیره‌شده برای آفلاین پاک نمی‌شود.",
          confirmText: "بازنشانی کن",
          onConfirm: () => {
            state.read.clear();
            writeJSON(KEYS.read, []);
            state.completed.clear();
            writeJSON(KEYS.completed, []);
            writeJSON(KEYS.bookProgress, {});
            clearDailyTimer();
            writeJSON(KEYS.plan, { days: {} });
            writeJSON(KEYS.pathBadges, []);
            renderRoute({ preserve: true });
            showToast("پیشرفت مطالعه بازنشانی شد.");
          },
        });
        return;
      }

      if (target.closest("[data-clear-offline]")) {
        openConfirm({
          title: "پاک کردن محتوای آفلاین",
          text: "قسمت‌های ذخیره‌شده برای مطالعهٔ آفلاین پاک شوند؟ پیشرفت مطالعه حفظ می‌شود.",
          confirmText: "پاک کن",
          onConfirm: async () => {
            state.offline.clear();
            writeJSON(KEYS.offline, []);
            try {
              localStorage.removeItem(KEYS.data);
              localStorage.removeItem(KEYS.legacyBook);
              Object.keys(localStorage)
                .filter((key) => key.indexOf(KEYS.bookCache) === 0)
                .forEach((key) => localStorage.removeItem(key));
            } catch (error) {
              /* نادیده بگیر */
            }
            try {
              if ("caches" in window) await caches.delete(CONTENT_CACHE);
            } catch (error) {
              /* نادیده بگیر */
            }
            renderRoute({ preserve: true });
            showToast("محتوای ذخیره‌شده برای آفلاین پاک شد.");
          },
        });
        return;
      }

      if (target.closest("[data-exit-app]")) {
        openConfirm({
          title: "خروج از برنامه",
          text: "از ماجراجویی‌های روبو خارج می‌شوی؟",
          confirmText: "خروج",
          onConfirm: () => {
            try {
              if (window.RoboApp && typeof window.RoboApp.exitApp === "function") {
                window.RoboApp.exitApp();
                return;
              }
            } catch (error) {
              /* ادامه بده */
            }
            showToast("خروج از برنامه فقط در اپ اندروید فعال است.");
          },
        });
      }
    });

    document.addEventListener("submit", (event) => {
      const form = event.target.closest("#parent-gate-form");
      if (!form) return;
      event.preventDefault();
      const input = document.getElementById("gate-answer");
      const errorEl = document.getElementById("gate-error");
      const answer = parseNumber(input ? input.value : "");
      if (answer === state.gate.answer) {
        state.parentUnlocked = true;
        state.gate.answer = 0;
        sessionSet(KEYS.parent, "1");
        renderRoute();
        showToast("بخش والدین باز شد.");
      } else if (errorEl) {
        errorEl.textContent = "جواب درست نیست؛ دوباره امتحان کن.";
        if (input) {
          input.value = "";
          input.focus();
        }
      }
    });

    document.addEventListener("change", (event) => {
      const target = event.target;
      const wsPred = target.closest("[data-ws-pred]");
      if (wsPred) {
        ws.prediction = Number(wsPred.dataset.wsPred);
        if (ws.tested) renderRoute({ preserve: true });
        return;
      }
      const wsSelf = target.closest("[data-ws-self]");
      if (wsSelf) {
        const i = Number(wsSelf.dataset.wsSelf);
        if (wsSelf.checked) ws.self.add(i); else ws.self.delete(i);
      }
    });

    document.addEventListener("input", (event) => {
      if (event.target && event.target.id === "ws-prod-name") ws.productName = event.target.value;
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && modalEl && !modalEl.hidden) closeModal();
    });
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    try {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    } catch (error) {
      /* نادیده بگیر */
    }
  }

  async function boot() {
    bindEvents();
    ensureDailyTimerTicker();
    updateOfflineUI();
    updateVersionDisplays();
    syncVersionFromNetwork();
    registerServiceWorker();
    try {
      await loadData();
    } catch (error) {
      state.loading = false;
      state.error = error;
      renderRoute();
      return;
    }
    if (!location.hash || location.hash === "#") {
      history.replaceState(null, "", "#/");
    }
    renderRoute();
  }

  boot();
})();
