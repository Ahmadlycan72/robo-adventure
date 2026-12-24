/* ============================================================
   موتور و معماری مشترک فصل دوم — شهر سازنده‌ها
   قانون یکدست: تصمیم‌های پنهان‌مانند در میانهٔ مأموریت، نمایش پایانی
   پیامدها ← موفقیت‌های کامل ← شهر آشفته/روشن، شروع دوباره و ذخیرهٔ کنترل‌شده.
   این فایل عمداً هیچ محتوای مأموریت ۲ تا ۷ را نمی‌سازد؛ فقط زیرساخت مشترک است.
   ============================================================ */
(function (global) {
  "use strict";

  const VERSION = 1;
  const KEYS = {
    products: "robo:s2:products:v1",
    progress: "robo:s2:progress:v1",
    mediaCache: "robo-trial-media-v12",
  };
  const REVIEW_SESSION_KEY = "robo:s2:review-mode";

  /* حالت بررسی/مهمان: با ?review=1 (یا guest) فعال می‌شود، در همان تب می‌ماند و همهٔ
     داده‌های فصل دوم را در کلیدهای جداگانهٔ :review ذخیره می‌کند تا پیشرفت واقعی دست‌نخورده بماند. */
  /* در زمان بارگذاری اسکریپت خوانده می‌شود؛ چون app.js ممکن است پارامتر review را از نشانی پاک کند. */
  let reviewModeActive = (function () {
    try {
      const search = (global.location && global.location.search) || "";
      const flag = new URLSearchParams(search).get("review");
      if (flag === "1" || flag === "guest" || flag === "review" || flag === "true") {
        if (global.sessionStorage) global.sessionStorage.setItem(REVIEW_SESSION_KEY, "1");
        return true;
      }
      if (flag === "0" || flag === "off" || flag === "false") {
        if (global.sessionStorage) global.sessionStorage.removeItem(REVIEW_SESSION_KEY);
        return false;
      }
      return !!(global.sessionStorage && global.sessionStorage.getItem(REVIEW_SESSION_KEY) === "1");
    } catch (error) {
      return false;
    }
  })();

  function isReviewMode() {
    return reviewModeActive;
  }

  function storageKey(base) {
    return isReviewMode() ? String(base) + ":review" : String(base);
  }

  /* هفت سامانهٔ فصل دوم: فقط مأموریت ۱ ساخته شده است؛ بقیه قفل «در ساخت»اند و محتوای جعلی ندارند. */
  const SYSTEM_DEFS = [
    {
      id: "m1", order: 1, built: true, href: "mission1.html",
      title: "برج چشم‌وگوش شهر", shortTitle: "برج چشم‌وگوش",
      systemName: "برج چشم‌وگوش", icon: "🗼",
      shape: "sensor-rule", shapeLabel: "انتخاب سنسور و قانون تصمیم",
      city: { x: 63, y: 24 },
    },
    {
      id: "m2", order: 2, built: false, href: "",
      title: "ایستگاه ربات‌های پیک", shortTitle: "ایستگاه پیک",
      systemName: "ایستگاه ربات‌های پیک", icon: "📦",
      shape: "route-rules", shapeLabel: "چیدن مسیر و قانون حرکت و دیدن گیر‌کردن یا رسیدن در پایان",
      city: { x: 60, y: 48 },
    },
    {
      id: "m3", order: 3, built: false, href: "",
      title: "بازار پیشنهادها", shortTitle: "بازار پیشنهادها",
      systemName: "بازار پیشنهادها", icon: "🏪",
      shape: "offer-rules", shapeLabel: "تنظیم قانون پیشنهاد و دیدن شهروند و فروشندهٔ دیده‌شده یا حذف‌شده",
      city: { x: 24, y: 57 },
    },
    {
      id: "m4", order: 4, built: false, href: "",
      title: "رصدخانهٔ پیش‌بینی", shortTitle: "رصدخانه",
      systemName: "رصدخانهٔ پیش‌بینی", icon: "🔭",
      shape: "forecast-model", shapeLabel: "انتخاب داده و مدل و اجرای یک روز واقعی شهر با کمبود یا هدررفت",
      city: { x: 72, y: 22 },
    },
    {
      id: "m5", order: 5, built: false, href: "",
      title: "کتابخانه", shortTitle: "کتابخانه",
      systemName: "کتابخانهٔ شهر", icon: "📚",
      shape: "dialogue-path", shapeLabel: "ساختن مسیر گفت‌وگو و حرف‌زدن چند شهروند با دستیار در پایان",
      city: { x: 44, y: 62 },
    },
    {
      id: "m6", order: 6, built: false, href: "",
      title: "ایجنت شهر", shortTitle: "ایجنت شهر",
      systemName: "ایجنت شهر", icon: "🧭",
      shape: "permissions-tools", shapeLabel: "تعیین اجازه‌ها و ابزارها و اجرای جشن و خرابکاری احتمالی در پایان",
      city: { x: 80, y: 58 },
    },
    {
      id: "m7", order: 7, built: false, href: "",
      title: "نیروگاه سبز", shortTitle: "نیروگاه سبز",
      systemName: "نیروگاه سبز", icon: "⚡",
      shape: "energy-allocation", shapeLabel: "تقسیم انرژی و انتخاب مدل‌ها و آزمایش روز ابری و جشن شبانه",
      city: { x: 15, y: 35 },
    },
  ];

  const registry = {};
  const SHAPES = {
    "sensor-rule": { label: "انتخاب چندگزینه‌ای + نقشه و شبیه‌ساز", firstMission: true },
    "route-rules": { label: "چیدن مسیر و قانون حرکت", firstMission: false },
    "offer-rules": { label: "قانون پیشنهاد و مشاهدهٔ شهروند/فروشنده", firstMission: false },
    "forecast-model": { label: "انتخاب داده و مدل و اجرای روز شهر", firstMission: false },
    "dialogue-path": { label: "ساختن مسیر گفت‌وگو", firstMission: false },
    "permissions-tools": { label: "تعیین اجازه‌ها و ابزارها", firstMission: false },
    "energy-allocation": { label: "تقسیم انرژی و آزمایش سناریو", firstMission: false },
  };

  /* ---------- ابزارهای پایه ---------- */
  const esc = (value = "") =>
    String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const fa = (value = "") => String(value).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const MEDIA_LOADER = '<span class="media-loader" aria-hidden="true"><span class="media-spinner"></span><span class="media-loader__text">در حال بارگذاری تصویر…</span></span>';
  const MEDIA_ERROR = '<span class="media-error" role="status"><span>تصویر بارگذاری نشد. اتصال اینترنت را بررسی کن.</span><button type="button" class="media-retry" data-media-retry hidden>تلاش دوباره</button></span>';

  function readJSON(key, fallback) {
    try {
      const raw = global.localStorage ? global.localStorage.getItem(key) : null;
      if (!raw) return fallback;
      const value = JSON.parse(raw);
      return value === null || value === undefined ? fallback : value;
    } catch (error) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      if (!global.localStorage) return false;
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function hashString(str) {
    let h = 2166136261;
    const text = String(str);
    for (let i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seededShuffle(list, seedText) {
    const rng = mulberry32(hashString(seedText));
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function randomSeed() {
    try {
      const values = new Uint32Array(2);
      global.crypto.getRandomValues(values);
      return values[0].toString(36) + values[1].toString(36);
    } catch (error) {
      return Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
  }

  function freshSeed(prevSeed) {
    let candidate = randomSeed();
    for (let tries = 0; tries < 20 && candidate === prevSeed; tries += 1) candidate = randomSeed();
    return candidate;
  }

  /* ---------- ثبت و فهرست مأموریت‌ها ---------- */
  function registerMission(definition) {
    if (!definition || typeof definition !== "object" || !definition.id) throw new Error("mission id required");
    const known = SYSTEM_DEFS.find((item) => item.id === definition.id);
    if (!known) throw new Error("unknown season 2 mission: " + definition.id);
    if (definition.id !== "m1" && definition.built !== true) {
      /* مأموریت‌های ۲ تا ۷ فقط وقتی محتوای واقعی و تأیید‌شده دارند ثبت می‌شوند. */
      throw new Error("mission content for 2..7 is not part of this package");
    }
    registry[definition.id] = Object.assign({}, registry[definition.id] || {}, definition, {
      id: known.id,
      order: known.order,
      built: known.built,
    });
    return getMission(definition.id);
  }

  function getMission(id) {
    const known = SYSTEM_DEFS.find((item) => item.id === id);
    if (!known) return null;
    return Object.assign({}, known, registry[id] || {}, {
      id: known.id,
      order: known.order,
      built: known.built,
      href: known.href,
      media: registry[id] && Array.isArray(registry[id].media) ? registry[id].media.slice() : [],
    });
  }

  function listMissions() {
    return SYSTEM_DEFS.slice().sort((a, b) => a.order - b.order).map((known) => getMission(known.id));
  }

  function getNextMission(id) {
    const current = getMission(id);
    if (!current) return null;
    return listMissions().find((item) => item.order === current.order + 1) || null;
  }

  /* ---------- پیشرفت، محصول‌ها و اثر شهر ---------- */
  function getProducts() {
    const raw = readJSON(storageKey(KEYS.products), []);
    return Array.isArray(raw) ? raw.filter((p) => p && typeof p === "object" && typeof p.name === "string") : [];
  }

  function getProgress() {
    const raw = readJSON(storageKey(KEYS.progress), null);
    const progress = {
      version: 1,
      completed: {},
      updatedAt: null,
    };
    if (raw && typeof raw === "object" && raw.version === 1 && raw.completed && typeof raw.completed === "object") {
      Object.keys(raw.completed).forEach((id) => {
        if (getMission(id) && raw.completed[id] && typeof raw.completed[id] === "object") progress.completed[id] = raw.completed[id];
      });
      progress.updatedAt = typeof raw.updatedAt === "string" ? raw.updatedAt : null;
    }
    /* سازگاری با نسخه‌های قبلی: محصول مأموریت ۱ یا وضعیت ذخیره‌شدهٔ قدیمی هم تکمیل‌شدن را نشان می‌دهد. */
    const products = getProducts();
    if (products.some((p) => p.id === "m1") && !progress.completed.m1) {
      const p = products.find((item) => item.id === "m1");
      progress.completed.m1 = { completedAt: p.completedAt || null, productId: "m1" };
    }
    const legacyState = readJSON(storageKey("robo:s2:m1:tower:v2"), null);
    if (legacyState && legacyState.completed === true && !progress.completed.m1) {
      progress.completed.m1 = { completedAt: legacyState.completedAt || null, productId: "m1" };
    }
    return progress;
  }

  function completedMissionIds(progress) {
    const p = progress || getProgress();
    return listMissions().filter((mission) => !!p.completed[mission.id]).map((mission) => mission.id);
  }

  function recordMissionSuccess(options) {
    const opts = options && typeof options === "object" ? options : {};
    const mission = getMission(opts.missionId);
    if (!mission) return { ok: false, products: getProducts(), progress: getProgress() };
    const now = typeof opts.completedAt === "string" && opts.completedAt ? opts.completedAt : new Date().toISOString();
    const products = getProducts();
    let product = opts.product && typeof opts.product === "object" ? Object.assign({}, opts.product) : null;
    if (!product) {
      product = {
        id: mission.id,
        name: mission.title,
        mission: "مأموریت " + fa(mission.order) + ": " + mission.title,
        completedAt: now,
      };
    }
    if (!product.id) product.id = mission.id;
    if (!product.completedAt) product.completedAt = now;
    const nextProducts = [product].concat(products.filter((item) => item.id !== product.id)).slice(0, 50);
    const productsOk = writeJSON(storageKey(KEYS.products), nextProducts);

    const progress = getProgress();
    progress.completed[mission.id] = { completedAt: product.completedAt, productId: product.id };
    progress.updatedAt = now;
    const progressOk = writeJSON(storageKey(KEYS.progress), progress);

    /* تایمر روزانهٔ فصل دوم جدا از تایمر فصل اول است و فقط برای مأموریت بعدی تنظیم می‌شود.
       در حالت بررسی/مهمان تایمر واقعی تنظیم نمی‌شود. */
    let timer = null;
    const access = global.RoboSeason2Access;
    const nextMission = getNextMission(mission.id);
    if (!isReviewMode() && access && nextMission && typeof access.startDailyTimer === "function" && access.policy && access.policy().dailyTimerEnabled !== false) {
      timer = access.startDailyTimer(mission.id, nextMission.id);
    }
    return { ok: productsOk && progressOk, products: nextProducts, progress, timer };
  }

  /* ---------- ارزیابی مشترک: پیامدها ← موفقیت‌ها ← پایان ---------- */
  function defaultMistakeTag(kind, explicitTag) {
    if (explicitTag) return explicitTag;
    if (kind === "missed") return "انتخاب‌نشده";
    if (kind === "maintenance") return "باقی‌ماندهٔ نگهداری";
    if (kind === "wrong") return "انتخاب تو";
    return "اشتباه";
  }

  function buildResult(options) {
    const opts = options && typeof options === "object" ? options : {};
    const mistakes = Array.isArray(opts.mistakes) ? opts.mistakes.slice() : [];
    const catalog = opts.consequenceCatalog && typeof opts.consequenceCatalog === "object" ? opts.consequenceCatalog : {};
    const grouped = {};
    mistakes.forEach((mistake) => {
      if (!mistake || typeof mistake !== "object") return;
      const key = String(mistake.consequenceId);
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(mistake);
    });
    const consequenceGroups = Object.keys(grouped)
      .map((key) => ({
        key,
        id: /^-?\d+(\.\d+)?$/.test(key) ? Number(key) : key,
        mistakes: grouped[key],
      }))
      .sort((a, b) => {
        if (typeof a.id === "number" && typeof b.id === "number") return a.id - b.id;
        return 0;
      })
      .map((group) => ({ consequenceId: group.id, mistakes: group.mistakes }));
    const consequences = consequenceGroups;
    const success = !!opts.success;
    let chaos = "success";
    if (!success) {
      const hasDanger = consequences.some((group) => catalog[group.consequenceId] && catalog[group.consequenceId].danger === true);
      if (hasDanger) chaos = "danger";
      else if (mistakes.length > 1 || consequences.length > 1) chaos = "multiple";
      else chaos = "single";
    }
    const successIds = Array.isArray(opts.successIds) ? opts.successIds.slice() : [];
    return Object.assign(
      {
        success,
        chaos,
        consequences,
        successSections: successIds,
        mistakes,
      },
      opts.extra && typeof opts.extra === "object" ? opts.extra : {}
    );
  }

  function buildSteps(result, successCatalog) {
    const steps = [];
    const groups = result && Array.isArray(result.consequences) ? result.consequences : [];
    groups.forEach((group, index) => steps.push({ type: "consequence", group, index }));
    const rawSuccess = result && Array.isArray(result.successSections) ? result.successSections : [];
    const catalog = successCatalog && typeof successCatalog === "object" ? successCatalog : null;
    const successIds = [];
    rawSuccess.forEach((id) => {
      if (successIds.indexOf(id) !== -1) return;
      if (catalog && !catalog[id]) return;
      successIds.push(id);
    });
    successIds.forEach((successId, index) => steps.push({ type: "success", successId, index }));
    steps.push({ type: "final" });
    return steps;
  }

  function nextLabel(result, steps, index) {
    const current = steps[index];
    const next = steps[index + 1];
    if (!current || !next) return "";
    if (next.type === "consequence") return "دیدن پیامد بعدی";
    if (next.type === "success") {
      return current.type === "success" ? "دیدن موفقیت بعدی" : "دیدن عکس‌های موفقیت بخش‌ها";
    }
    if (result && result.success) return "دیدن شهر روشن و بیدار";
    /* برچسب باید با همان درجهٔ شهر در صفحهٔ پایان یکی باشد. */
    const complete = result && Array.isArray(result.successSections) ? result.successSections.length : 0;
    return complete >= 5 ? "دیدن شهر نیمه‌روشن و ناتمام" : "دیدن شهر آشفته و خاموش";
  }

  function renderStep(options) {
    const opts = options && typeof options === "object" ? options : {};
    const result = opts.result;
    const steps = Array.isArray(opts.steps) ? opts.steps : buildSteps(result, opts.successCatalog);
    const index = clamp(parseInt(opts.index, 10) || 0, 0, steps.length - 1);
    const step = steps[index];
    if (!step || step.type === "final") return "";
    const catalog = opts.consequenceCatalog || {};
    const successCatalog = opts.successCatalog || {};
    const mashAvatar = opts.mashAvatar || "";
    const next = nextLabel(result, steps, index);

    if (step.type === "success") {
      const meta = successCatalog[step.successId];
      if (!meta) return "";
      const totalSuccess = steps.filter((item) => item.type === "success").length;
      const choices = typeof opts.choiceProvider === "function" ? opts.choiceProvider(step.successId) || [] : [];
      const choicesHTML = choices.map((choice) => `<li class="success-choice">
          <span class="success-choice__icon" aria-hidden="true">${esc(choice.icon || "✓")}</span>
          <div>
            <b>${esc(choice.label || "")}</b>
            <p>${esc(choice.detail || "")}</p>
          </div>
        </li>`).join("");
      return `<section class="screen screen--section-success" aria-labelledby="outcomeTitle">
        <p class="eyebrow">مرحلهٔ آخر · موفقیت‌های بخش‌ها · موفقیت ${fa(step.index + 1)} از ${fa(totalSuccess)}</p>
        <h2 id="outcomeTitle" data-autofocus>${esc(meta.title || "")}</h2>
        <figure class="outcome-figure outcome-figure--success media-frame is-loading" data-media-frame>
          <img class="media-img" data-media-img src="${esc(meta.img || "")}" alt="${esc(meta.alt || "")}" width="1600" height="900" loading="lazy" decoding="async" />
          ${MEDIA_LOADER}
          ${MEDIA_ERROR}
        </figure>
        <p class="lead lead--sm">${esc((opts.successNotes && opts.successNotes[step.successId]) || meta.note || "")}</p>
        <div class="success-box">
          <h3>${esc(opts.successChoicesTitle || "انتخاب‌های درست این بخش:")}</h3>
          <ul class="success-choice-list">${choicesHTML}</ul>
        </div>
        <div class="final-actions">
          <button type="button" class="btn btn--primary btn--block btn--lg" data-action="final-next">${esc(next)}</button>
          <p class="fixed-note">${esc((opts.successFixedNotes && opts.successFixedNotes[step.successId]) || opts.successNote || "این عکس موفقیت فقط وقتی دیده می‌شود که همهٔ انتخاب‌های درست این بخش انجام شده باشد و انتخاب اشتباهی در آن نباشد.")}</p>
        </div>
      </section>`;
    }

    if (step.type === "consequence") {
      const group = step.group || { mistakes: [] };
      const meta = catalog[group.consequenceId];
      if (!meta) return "";
      const groups = result && Array.isArray(result.consequences) ? result.consequences : [];
      const mistakesHTML = (group.mistakes || []).map((mistake) => `<li class="mistake-item">
          <span class="mistake-tag mistake-tag--${esc(mistake.kind || "wrong")}">${esc(defaultMistakeTag(mistake.kind, mistake.tag))}</span>
          <p class="mistake-choice">«${esc(mistake.label || "")}»</p>
          <p class="mistake-outcome">${esc(mistake.outcome || "")}</p>
        </li>`).join("");
      return `<section class="screen screen--outcome" aria-labelledby="outcomeTitle">
        <p class="eyebrow">مرحلهٔ آخر · شهر چه شد؟ · پیامد ${fa(step.index + 1)} از ${fa(groups.length)}</p>
        <h2 id="outcomeTitle" data-autofocus>${esc(meta.title || "")}</h2>
        <figure class="outcome-figure media-frame is-loading" data-media-frame>
          <img class="media-img" data-media-img src="${esc(meta.img || "")}" alt="${esc(meta.alt || "")}" width="1600" height="900" loading="lazy" decoding="async" />
          ${MEDIA_LOADER}
          ${MEDIA_ERROR}
        </figure>
        <div class="mistake-box">
          <h3>${(group.mistakes || []).length > 1 ? "این پیامد از این انتخاب‌ها آمد:" : "چرا این پیامد پیش آمد؟"}</h3>
          <ul class="mistake-list">${mistakesHTML}</ul>
        </div>
        <div class="mash-question-card">
          <img class="avatar avatar--mash" src="${esc(mashAvatar)}" alt="" aria-hidden="true" />
          <div>
            <b>مَش ربات می‌پرسد</b>
            <p class="mash-question">«${esc(meta.question || "")}»</p>
            <span class="mash-question__hint">این سؤال جواب آماده نمی‌دهد؛ فقط برای فکر‌کردن است.</span>
          </div>
        </div>
        <div class="final-actions">
          <button type="button" class="btn btn--primary btn--block btn--lg" data-action="final-next">${esc(next)}</button>
          <p class="fixed-note">پیامدها یکی‌یکی نشان داده می‌شوند. اصلاح وسط راه وجود ندارد؛ بعد از دیدن همهٔ پیامدها و موفقیت بخش‌ها می‌توانی مأموریت را از اول شروع کنی.</p>
        </div>
      </section>`;
    }

    return "";
  }

  /* ---------- بارگذاری تنبل و کنترل‌شدهٔ عکس‌های هر مأموریت ---------- */
  function mediaUrls(missionId) {
    const mission = getMission(missionId);
    if (!mission || !Array.isArray(mission.media)) return [];
    const seen = {};
    return mission.media.filter((url) => {
      if (typeof url !== "string" || !url || seen[url]) return false;
      seen[url] = true;
      return true;
    });
  }

  async function warmMedia(missionId) {
    const urls = mediaUrls(missionId);
    if (!urls.length || !global.caches) return { missionId, total: urls.length, cached: 0 };
    let cache;
    try {
      cache = await global.caches.open(KEYS.mediaCache);
    } catch (error) {
      return { missionId, total: urls.length, cached: 0 };
    }
    let cached = 0;
    const pending = urls.slice();
    async function worker() {
      while (pending.length) {
        const url = pending.shift();
        const abs = new URL(url, global.location.href).href;
        try {
          const hit = await cache.match(abs, { ignoreSearch: true });
          if (hit) {
            cached += 1;
            continue;
          }
          const res = await global.fetch(abs, { credentials: "same-origin" });
          if (res && res.ok) {
            try {
              await cache.put(abs, res.clone());
            } catch (error) {
              /* کش پر یا غیرفعال؛ تصویر همچنان در مرورگر بارگذاری شده است */
            }
            cached += 1;
          }
        } catch (error) {
          /* نبود شبکه: تصویر بعداً هنگام اتصال گرم می‌شود */
        }
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    return { missionId, total: urls.length, cached };
  }

  async function isMediaWarmed(missionId) {
    const urls = mediaUrls(missionId);
    if (!urls.length) return false;
    if (!global.caches) return false;
    try {
      const cache = await global.caches.open(KEYS.mediaCache);
      for (const url of urls) {
        const hit = await cache.match(new URL(url, global.location.href).href, { ignoreSearch: true });
        if (!hit) return false;
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  async function clearMediaCache() {
    if (!global.caches) return false;
    try {
      return await global.caches.delete(KEYS.mediaCache);
    } catch (error) {
      return false;
    }
  }

  /* ---------- کنترلر عمومی مأموریت‌های آینده (بازی متفاوت، قانون یکدست) ----------
     هر مأموریت آینده فقط مراحل بازی خودش را در قالب render/کنش تعریف می‌کند؛
     پنهان‌ماندن نتیجه، ارزیابی پایانی، ترتیب پیامد/موفقیت/پایان، ذخیره و شروع دوباره
     را همین کنترلر انجام می‌دهد. مراحل می‌توانند مسیر، قانون پیشنهاد، گفت‌وگو،
     اجازه‌ها یا تقسیم انرژی باشند و هیچ اجباری به کپی‌کردن گزینه‌های مأموریت اول نیست. */
  function createRuntime(definition, env) {
    if (!definition || typeof definition !== "object" || !definition.id) throw new Error("mission definition required");
    const options = env && typeof env === "object" ? env : {};
    const meta = getMission(definition.id);
    if (!meta || !meta.built) throw new Error("only registered built missions can run");
    const storageKey = definition.storageKey || "robo:s2:" + definition.id + ":run:v1";
    const stages = Array.isArray(definition.stages) ? definition.stages : [];
    const successCatalog = definition.successes || {};
    const consequenceCatalog = definition.consequences || {};
    const onChange = typeof options.onChange === "function" ? options.onChange : function () {};

    function freshState(level) {
      return {
        version: 1, started: false, completed: false, completedAt: null,
        level: level === 2 ? 2 : 1, attempt: 0, failedAttempts: 0,
        stageIndex: 0, phase: "intro", drafts: {}, seed: "", result: null, finalStep: 0,
      };
    }
    function load() {
      const raw = readJSON(storageKey, null);
      if (!raw || typeof raw !== "object" || raw.version !== 1) return freshState(1);
      const base = freshState(raw.level);
      const state = Object.assign(base, raw);
      if (!state.started && state.phase !== "intro") state.phase = "intro";
      if (state.phase === "final" && state.result) {
        const steps = buildSteps(state.result, successCatalog);
        state.finalStep = clamp(parseInt(state.finalStep, 10) || 0, 0, steps.length - 1);
      }
      return state;
    }
    let state = load();
    function save(announce) {
      writeJSON(storageKey, state);
      onChange(state, { announce: !!announce });
    }
    function context() {
      return {
        runtime: api,
        state,
        stage: stages[state.stageIndex] || null,
        level: state.level,
        attempt: state.attempt,
        seed: state.seed,
        helpers: { esc, fa, clamp, shuffle: (items, salt) => seededShuffle(items, state.seed + "|" + (salt || "")), hash: hashString },
      };
    }
    function startRun(level) {
      const prevSeed = state.seed;
      if (level === 1 || level === 2) state.level = level;
      state.attempt = Math.max(0, state.attempt || 0) + 1;
      state.seed = freshSeed(prevSeed);
      state.started = true;
      state.phase = stages.length ? "stage" : "final";
      state.stageIndex = 0;
      state.drafts = {};
      state.result = null;
      state.finalStep = 0;
      save(true);
      return state;
    }
    function restart() {
      if (state.phase !== "final" || (state.result && state.result.success)) return state;
      return startRun();
    }
    function submitStage(draft) {
      if (state.phase !== "stage") return state;
      const stage = stages[state.stageIndex];
      if (!stage) return state;
      if (typeof definition.validateStage === "function" && !definition.validateStage(state, draft, context())) return state;
      state.drafts[stage.id] = draft;
      if (state.stageIndex < stages.length - 1) {
        state.stageIndex += 1;
        save(false);
        return state;
      }
      const raw = typeof definition.evaluate === "function" ? definition.evaluate(state, context()) || {} : {};
      const successIds = Array.isArray(raw.successSections) ? raw.successSections : Array.isArray(raw.successIds) ? raw.successIds : [];
      const extra = Object.assign({}, raw.extra && typeof raw.extra === "object" ? raw.extra : {});
      state.result = buildResult({
        success: !!raw.success,
        mistakes: Array.isArray(raw.mistakes) ? raw.mistakes : [],
        consequenceCatalog,
        successIds,
        extra,
      });
      for (const key of Object.keys(raw)) {
        if (["success", "mistakes", "successSections", "successIds", "extra"].indexOf(key) === -1) state.result[key] = raw[key];
      }
      state.finalStep = 0;
      state.phase = "final";
      if (state.result.success) {
        state.completed = true;
        state.completedAt = state.completedAt || new Date().toISOString();
        state.failedAttempts = 0;
        if (typeof definition.onSuccess === "function") definition.onSuccess(state, state.result, context());
      } else {
        state.failedAttempts = Math.max(0, state.failedAttempts || 0) + 1;
      }
      save(true);
      return state;
    }
    function nextFinal() {
      if (state.phase !== "final" || !state.result) return state;
      const steps = buildSteps(state.result, successCatalog);
      state.finalStep = clamp(state.finalStep + 1, 0, steps.length - 1);
      save(false);
      return state;
    }
    function render() {
      if (state.phase === "intro" && typeof definition.renderIntro === "function") return definition.renderIntro(context());
      if (state.phase === "stage") {
        const stage = stages[state.stageIndex];
        return stage && typeof stage.render === "function" ? stage.render(context()) : "";
      }
      if (state.phase === "final" && state.result) {
        const steps = buildSteps(state.result, successCatalog);
        const index = clamp(state.finalStep, 0, steps.length - 1);
        const step = steps[index];
        if (step.type !== "final") {
          return renderStep({
            result: state.result, steps, index,
            consequenceCatalog, successCatalog,
            mashAvatar: (definition.assets && definition.assets.mash) || "",
            choiceProvider: (successId) => (typeof definition.choiceProvider === "function" ? definition.choiceProvider(successId, state, context()) : []),
            successChoicesTitle: definition.successChoicesTitle,
            successNote: definition.successNote,
          });
        }
        if (state.result.success && definition.ending && typeof definition.ending.renderSuccess === "function") {
          return definition.ending.renderSuccess(context());
        }
        if (!state.result.success && definition.ending && typeof definition.ending.renderChaos === "function") {
          return definition.ending.renderChaos(context());
        }
        return "";
      }
      return "";
    }
    const api = {
      id: definition.id,
      storageKey,
      getState: () => state,
      reload: () => { state = load(); return state; },
      startRun,
      restart,
      submitStage,
      nextFinal,
      setLevel: (level) => { state.level = level === 2 ? 2 : 1; save(false); return state; },
      setDraft: (stageId, draft) => { if (stageId) { state.drafts[stageId] = draft; save(false); } return state; },
      getContext: context,
      render,
      steps: () => (state.result ? buildSteps(state.result, successCatalog) : []),
      finalIndex: () => (state.result ? clamp(state.finalStep, 0, buildSteps(state.result, successCatalog).length - 1) : 0),
    };
    return api;
  }

  global.RoboSeason2 = {
    version: VERSION,
    keys: KEYS,
    shapes: SHAPES,
    systems: listMissions,
    missions: {
      list: listMissions,
      get: getMission,
      register: registerMission,
      next: getNextMission,
    },
    storage: { readJSON, writeJSON, keys: KEYS },
    progress: {
      get: getProgress,
      completedIds: completedMissionIds,
      products: getProducts,
      recordMissionSuccess,
    },
    evaluation: { buildResult, buildSteps, nextLabel, defaultMistakeTag },
    final: {
      buildSteps,
      nextLabel,
      renderStep,
    },
    media: {
      cacheName: KEYS.mediaCache,
      urls: mediaUrls,
      warm: warmMedia,
      isWarmed: isMediaWarmed,
      clear: clearMediaCache,
    },
    runtime: { create: createRuntime },
    review: { active: isReviewMode, storageKey },
    helpers: { esc, fa, clamp, hashString, mulberry32, seededShuffle, randomSeed, freshSeed },
  };
})(window);
