/* ============================================================
   مأموریت اول فصل دوم — برج چشم‌وگوش شهر
   منطق بازی: هفت بخش، بودجه و انرژی، شبیه‌ساز خنثی، پیش‌بینی و پیامدها
   ============================================================ */
(function () {
  "use strict";

  const D = window.ROBO_M1_DATA;
  if (!D) {
    const root = document.getElementById("app");
    if (root) root.innerHTML = '<p class="load-error">دادهٔ مأموریت بارگذاری نشد. صفحه را دوباره باز کن.</p>';
    return;
  }

  const S2 = window.RoboSeason2 || null;
  const REVIEW_MODE = !!(S2 && S2.review && typeof S2.review.active === "function" && S2.review.active());
  const STORAGE_KEY = "robo:s2:m1:tower:v2" + (REVIEW_MODE ? ":review" : "");
  const PRODUCTS_KEY = "robo:s2:products:v1" + (REVIEW_MODE ? ":review" : "");
  const TOTAL_SECTIONS = D.SECTIONS.length;
  const TOTAL_COINS = D.TOTALS.coins;
  const TOTAL_ENERGY = D.TOTALS.energy;
  const RESERVE = D.RESERVE || { coins: 2, energy: 1 };
  const MAX_ATTEMPTS_KEPT = 50;
  const PHASES = ["intro", "section", "simulator", "prediction", "final"];
  const ASSETS = {
    robo: "assets/s2/robo-trained.webp",
    mash: "assets/s2/mash-robot.webp",
    darkCity: "assets/s2/season2-home-city-map.webp",
    brightCity: "assets/s2/consequences/consequence-12.webp",
    chaoticCity: "assets/s2/consequences/consequence-11.webp",
  };
  const MASH_QUESTION_SIM = "فکر می‌کنی برج اینجا چه چیزی را دیده است؟";

  /* نسخه و شناسهٔ ساخت و کامیت کوتاه؛ مرجع نهایی version.json است و در boot از شبکه هم تازه می‌شود. */
  const APP_VERSION = "0.3.3";
  const APP_BUILD = "2026-12-24";
  const APP_BUILD_ID = "20261224-04";
  const APP_COMMIT = "0000000";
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
    return `نسخهٔ ${fa(version)} · ساخت ${fa(build)} · شناسهٔ ساخت ${fa(buildId)} · کامیت ${commit}`;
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

  const appRoot = document.getElementById("app");
  const liveStatus = document.getElementById("liveStatus");
  let storageOk = true;
  let speechActive = false;
  let speechRun = 0;
  let currentAudio = null;

  /* ---------- ابزارهای پایه ---------- */
  const esc = (value = "") =>
    String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const fa = (value = "") => String(value).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const cssEscape = (value) =>
    window.CSS && typeof window.CSS.escape === "function" ? window.CSS.escape(String(value)) : String(value).replace(/["\\]/g, "\\$&");
  const unique = (list) => Array.from(new Set(list));

  function mediaLoaderHTML() {
    return `<span class="media-loader" aria-hidden="true"><span class="media-spinner"></span><span class="media-loader__text">در حال بارگذاری تصویر…</span></span>`;
  }

  function mediaErrorHTML() {
    return `<span class="media-error" role="status"><span>تصویر بارگذاری نشد. اتصال اینترنت را بررسی کن.</span><button type="button" class="media-retry" data-media-retry hidden>تلاش دوباره</button></span>`;
  }

  function mediaPreload(urls, options) {
    const media = window.RoboMedia;
    if (!media || typeof media.preloadWhenIdle !== "function") return;
    const list = (Array.isArray(urls) ? urls : [urls]).filter(Boolean);
    if (!list.length) return;
    try { media.preloadWhenIdle(list, options || { delay: 180, timeout: 1500 }); } catch (error) { /* پیش‌بارگذاری اختیاری است */ }
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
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
      window.crypto.getRandomValues(values);
      return values[0].toString(36) + values[1].toString(36);
    } catch (error) {
      return Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
  }

  function orderForSection(section, seed = state.runSeed) {
    return seededShuffle(section.options, `${seed}|${section.id}`).map((opt) => opt.id);
  }

  function freshSeed(prevSeed) {
    for (let tries = 0; tries < 120; tries += 1) {
      const candidate = randomSeed();
      if (!prevSeed) return candidate;
      if (candidate === prevSeed) continue;
      const sameSomewhere = D.SECTIONS.some((section) => {
        const a = seededShuffle(section.options, `${candidate}|${section.id}`).map((o) => o.id).join(",");
        const b = seededShuffle(section.options, `${prevSeed}|${section.id}`).map((o) => o.id).join(",");
        return a === b;
      });
      if (!sameSomewhere) return candidate;
    }
    return randomSeed() + "-" + Date.now().toString(36);
  }

  function sectionById(id) {
    return D.SECTIONS.find((section) => section.id === Number(id)) || null;
  }

  function optionById(section, id) {
    return section ? section.options.find((opt) => opt.id === id) || null : null;
  }

  function predictionById(id) {
    return D.PREDICTIONS.find((p) => p.id === id) || null;
  }

  function predictionText(pred) {
    if (!pred) return "";
    return state.level === 1 ? pred.short || pred.card : pred.card;
  }

  function simEventsForLevel(level) {
    return D.SIM_EVENTS.filter((event) => event.minLevel <= level);
  }

  function variantIndex(option) {
    const arr = option.texts[state.level] || option.texts[1];
    const base = hashString(option.id) % arr.length;
    return (base + Math.max(0, state.attempt - 1)) % arr.length;
  }

  function optionText(option) {
    const arr = option.texts[state.level] || option.texts[1];
    return arr[variantIndex(option) % arr.length];
  }

  function outcomeText(option, level = state.level) {
    return (option.outcome && (option.outcome[level] || option.outcome[1])) || "";
  }

  function helpText(option, level = state.level) {
    return (option.help && (option.help[level] || option.help[1])) || "";
  }

  function cleanIds(section, raw) {
    if (!section || !Array.isArray(raw)) return [];
    const set = new Set(raw);
    return section.options.filter((opt) => set.has(opt.id)).map((opt) => opt.id);
  }

  /* حسگر حرکت اضافه فقط وقتی «بی‌ضرر» است که با مقایسهٔ دو نشانه (بخش ۳) و آزمایش برگ و سایه (بخش ۶) بازبینی شده باشد. */
  function motionRescuedFrom(confirmed) {
    const list = (sectionId) => {
      const raw = confirmed && typeof confirmed === "object" ? confirmed[String(sectionId)] : null;
      return Array.isArray(raw) ? raw : [];
    };
    return (
      list(2).indexOf("s3-motion") !== -1 &&
      list(3).indexOf("r4-compare-two") !== -1 &&
      list(6).indexOf("t6-leaves-birds") !== -1
    );
  }

  /* یک بخش فقط وقتی «کامل» است که همهٔ انتخاب‌های درستش انجام شده باشد و انتخاب زیان‌باری در آن نباشد.
     حسگر حرکتِ بازبینی‌شده انتخاب زیان‌بار نیست؛ فقط هزینهٔ بودجه و ذخیرهٔ نگهداری دارد. */
  function computeSuccessSections(confirmed) {
    const out = [];
    const rescuedMotion = motionRescuedFrom(confirmed);
    for (const section of D.SECTIONS) {
      const raw = confirmed && typeof confirmed === "object" ? confirmed[String(section.id)] : null;
      const set = new Set(Array.isArray(raw) ? raw : []);
      const allCorrect = section.options.filter((opt) => opt.correct).every((opt) => set.has(opt.id));
      const noWrong = section.options.filter((opt) => !opt.correct).every((opt) => {
        if (!set.has(opt.id)) return true;
        return section.id === 2 && opt.id === "s3-motion" && rescuedMotion;
      });
      if (allCorrect && noWrong) out.push(section.id);
    }
    return out;
  }

  function finalSteps(result) {
    if (S2 && S2.final && typeof S2.final.buildSteps === "function") return S2.final.buildSteps(result, D.SUCCESS);
    const steps = [];
    const groups = result && Array.isArray(result.consequences) ? result.consequences : [];
    groups.forEach((group, index) => steps.push({ type: "consequence", group, index }));
    const raw = result && Array.isArray(result.successSections) ? result.successSections : [];
    raw.forEach((sectionId, index) => {
      if (D.SUCCESS[sectionId]) steps.push({ type: "success", sectionId, index });
    });
    steps.push({ type: "final" });
    return steps;
  }

  function registerMissionMeta() {
    if (!S2 || !S2.missions || typeof S2.missions.register !== "function") return;
    try {
      const audioUrls = window.ROBO_M1_AUDIO && window.ROBO_M1_AUDIO.clips ? Object.values(window.ROBO_M1_AUDIO.clips) : [];
      S2.missions.register({
        id: "m1",
        built: true,
        media: (Array.isArray(D.MISSION_MEDIA) ? D.MISSION_MEDIA.slice() : []).concat(audioUrls),
        shapes: "sensor-rule",
      });
    } catch (error) {
      /* ثبت اختیاری است؛ بازی با fallback ادامه می‌دهد */
    }
  }

  function warmMissionMedia() {
    registerMissionMeta();
    preloadUpcomingMedia();
  }

  function finalStepMediaURLs(step) {
    if (!step) return [];
    if (step.type === "consequence") {
      const meta = D.CONSEQUENCES[step.group && step.group.consequenceId];
      return meta && meta.img ? [meta.img] : [];
    }
    if (step.type === "success") {
      const meta = D.SUCCESS[step.successId];
      return meta && meta.img ? [meta.img] : [];
    }
    return [];
  }

  /* فقط عکس بخش یا رویداد بعدی پیش‌بارگذاری می‌شود؛ نه همهٔ تصاویر مأموریت یک‌جا. */
  function nextMediaURLs() {
    if (state.phase === "intro") {
      const first = sectionById(1);
      return first ? [first.sceneImg] : [];
    }
    if (state.phase === "section") {
      const section = sectionById(state.step);
      if (!section) return [];
      if (section.id < 6) {
        const next = sectionById(section.id + 1);
        return next ? [next.sceneImg] : [];
      }
      if (section.id === 6) {
        const events = simEventsForLevel(state.level);
        const nextSection = sectionById(7);
        return [events[0] && events[0].img, nextSection && nextSection.sceneImg];
      }
      return [];
    }
    if (state.phase === "simulator") {
      const events = simEventsForLevel(state.level);
      const nextEvent = events[clamp(state.simIndex + 1, 0, events.length - 1)];
      if (state.simIndex + 1 < events.length && nextEvent) return [nextEvent.img];
      const nextSection = sectionById(7);
      return nextSection ? [nextSection.sceneImg] : [];
    }
    if (state.phase === "final" && state.lastResult) {
      const steps = finalSteps(state.lastResult);
      const next = steps[clamp(state.finalStep + 1, 0, steps.length - 1)];
      return finalStepMediaURLs(next);
    }
    return [];
  }

  function preloadUpcomingMedia() {
    const urls = unique(nextMediaURLs().filter(Boolean));
    if (!urls.length) return;
    mediaPreload(urls, { delay: 180, timeout: 1500 });
  }

  /* ---------- وضعیت ---------- */
  function defaultState() {
    return {
      version: 2,
      started: false,
      completed: false,
      completedAt: null,
      level: 1,
      attempt: 0,
      failedAttempts: 0,
      step: 1,
      phase: "intro",
      confirmed: {},
      draft: [],
      simIndex: 0,
      simPredictions: {},
      simLocked: {},
      hints: {},
      prediction: [],
      transfer: { answers: {}, submitted: false },
      workshop: { limitationId: "", nextStepText: "", saved: false, savedAt: null },
      lastResult: null,
      finalStep: 0,
      badges: { builder: false, safety: false, uncertain: false },
      runSeed: "",
    };
  }

  function normalizeSimPredictions(raw, level) {
    const out = {};
    if (!raw || typeof raw !== "object") return out;
    const events = simEventsForLevel(level);
    for (const ev of events) {
      const chosen = raw[ev.id];
      if (typeof chosen !== "string") continue;
      const valid = ev.predict && Array.isArray(ev.predict.options) && ev.predict.options.some((item) => item.id === chosen);
      if (valid) out[ev.id] = chosen;
    }
    return out;
  }

  function normalizeSimLocked(raw, level) {
    const out = {};
    if (!raw || typeof raw !== "object") return out;
    const events = simEventsForLevel(level);
    for (const ev of events) {
      if (raw[ev.id] === true) out[ev.id] = true;
    }
    return out;
  }

  function normalizeHints(raw) {
    const out = {};
    if (!raw || typeof raw !== "object") return out;
    for (const section of D.SECTIONS) {
      const value = clamp(parseInt(raw[String(section.id)], 10) || 0, 0, 3);
      if (value > 0) out[String(section.id)] = value;
    }
    return out;
  }

  function normalizeTransfer(raw) {
    const out = { answers: {}, submitted: false };
    if (!raw || typeof raw !== "object") return out;
    const answers = raw.answers && typeof raw.answers === "object" ? raw.answers : {};
    if (D.TRANSFER && Array.isArray(D.TRANSFER.questions)) {
      for (const q of D.TRANSFER.questions) {
        const value = answers[q.id];
        if (typeof value === "string" && q.options.some((opt) => opt.id === value)) out.answers[q.id] = value;
      }
    }
    out.submitted = raw.submitted === true && D.TRANSFER.questions.every((q) => !!out.answers[q.id]);
    return out;
  }

  function normalizeWorkshop(raw) {
    const out = { limitationId: "", nextStepText: "", saved: false, savedAt: null };
    if (!raw || typeof raw !== "object") return out;
    const limits = D.WORKSHOP && Array.isArray(D.WORKSHOP.limitations) ? D.WORKSHOP.limitations : [];
    if (typeof raw.limitationId === "string" && limits.some((item) => item.id === raw.limitationId)) out.limitationId = raw.limitationId;
    out.nextStepText = typeof raw.nextStepText === "string" ? raw.nextStepText.slice(0, 180) : "";
    out.saved = raw.saved === true && !!out.limitationId && out.nextStepText.trim().length >= 3;
    out.savedAt = out.saved && typeof raw.savedAt === "string" ? raw.savedAt : null;
    return out;
  }

  function normalizeMistake(raw) {
    if (!raw || typeof raw !== "object") return null;
    const consequenceId = parseInt(raw.consequenceId, 10);
    if (!D.CONSEQUENCES[consequenceId]) return null;
    const kind = ["wrong", "missed", "maintenance"].indexOf(raw.kind) !== -1 ? raw.kind : "wrong";
    return {
      kind,
      sectionId: clamp(parseInt(raw.sectionId, 10) || 1, 1, TOTAL_SECTIONS),
      optionId: typeof raw.optionId === "string" ? raw.optionId.slice(0, 80) : "",
      consequenceId,
      label: typeof raw.label === "string" ? raw.label.slice(0, 500) : "",
      outcome: typeof raw.outcome === "string" ? raw.outcome.slice(0, 800) : "",
    };
  }

  function normalizeLastResult(raw) {
    if (!raw || typeof raw !== "object" || typeof raw.success !== "boolean") return null;
    const groups = [];
    if (Array.isArray(raw.consequences)) {
      for (const group of raw.consequences) {
        if (!group || typeof group !== "object") continue;
        const consequenceId = parseInt(group.consequenceId, 10);
        if (!D.CONSEQUENCES[consequenceId] || !Array.isArray(group.mistakes)) continue;
        const mistakes = group.mistakes.map(normalizeMistake).filter(Boolean);
        if (mistakes.length) groups.push({ consequenceId, mistakes });
      }
    }
    const prediction = Array.isArray(raw.prediction)
      ? D.PREDICTIONS.filter((p) => raw.prediction.indexOf(p.id) !== -1).map((p) => p.id)
      : [];
    const chaos = ["single", "multiple", "danger", "success"].indexOf(raw.chaos) !== -1
      ? raw.chaos
      : raw.success
        ? "success"
        : "single";
    const level = raw.level === 2 ? 2 : 1;
    return {
      success: raw.success,
      chaos,
      consequences: groups,
      mistakes: groups.reduce((all, group) => all.concat(group.mistakes), []),
      coinsLeft: Math.max(0, parseInt(raw.coinsLeft, 10) || 0),
      energyLeft: Math.max(0, parseInt(raw.energyLeft, 10) || 0),
      spentCoins: clamp(parseInt(raw.spentCoins, 10) || 0, 0, TOTAL_COINS),
      spentEnergy: clamp(parseInt(raw.spentEnergy, 10) || 0, 0, TOTAL_ENERGY),
      prediction,
      simPredictions: normalizeSimPredictions(raw.simPredictions, level),
      attempt: Math.max(1, parseInt(raw.attempt, 10) || 1),
      level,
    };
  }

  function loadState() {
    const base = defaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || parsed.version !== 2) return base;
      const out = { ...base, badges: { ...base.badges }, confirmed: {} };
      out.started = !!parsed.started;
      out.completed = !!parsed.completed;
      out.completedAt = typeof parsed.completedAt === "string" ? parsed.completedAt : null;
      out.level = parsed.level === 2 ? 2 : 1;
      out.attempt = Math.max(0, parseInt(parsed.attempt, 10) || 0);
      out.failedAttempts = Math.max(0, parseInt(parsed.failedAttempts, 10) || 0);
      out.step = clamp(parseInt(parsed.step, 10) || 1, 1, TOTAL_SECTIONS);
      out.phase = PHASES.indexOf(parsed.phase) !== -1 ? parsed.phase : "intro";
      out.runSeed = typeof parsed.runSeed === "string" && parsed.runSeed.length <= 120 ? parsed.runSeed : "";
      if (parsed.confirmed && typeof parsed.confirmed === "object") {
        for (const section of D.SECTIONS) {
          const ids = parsed.confirmed[String(section.id)];
          if (Array.isArray(ids)) out.confirmed[String(section.id)] = cleanIds(section, ids);
        }
      }
      const currentSection = sectionById(out.step);
      out.draft = currentSection ? cleanIds(currentSection, parsed.draft) : [];
      const events = simEventsForLevel(out.level);
      out.simIndex = clamp(parseInt(parsed.simIndex, 10) || 0, 0, events.length - 1);
      out.simPredictions = normalizeSimPredictions(parsed.simPredictions, out.level);
      out.simLocked = normalizeSimLocked(parsed.simLocked, out.level);
      out.hints = normalizeHints(parsed.hints);
      out.prediction = Array.isArray(parsed.prediction)
        ? D.PREDICTIONS.filter((p) => parsed.prediction.indexOf(p.id) !== -1).map((p) => p.id)
        : [];
      out.transfer = normalizeTransfer(parsed.transfer);
      out.workshop = normalizeWorkshop(parsed.workshop);
      out.finalStep = Math.max(0, parseInt(parsed.finalStep, 10) || 0);
      out.badges = {
        builder: !!(parsed.badges && parsed.badges.builder),
        safety: !!(parsed.badges && parsed.badges.safety),
        uncertain: !!(parsed.badges && parsed.badges.uncertain),
      };
      out.lastResult = normalizeLastResult(parsed.lastResult);
      if (out.lastResult) {
        const rawSuccess = parsed.lastResult && Array.isArray(parsed.lastResult.successSections)
          ? parsed.lastResult.successSections.map((id) => parseInt(id, 10)).filter((id) => Number.isFinite(id))
          : null;
        if (rawSuccess) {
          out.lastResult.successSections = D.SECTIONS.filter((section) => rawSuccess.indexOf(section.id) !== -1).map((section) => section.id);
        } else {
          out.lastResult.successSections = computeSuccessSections(out.confirmed);
          if (out.lastResult.success && out.lastResult.successSections.length === 0) {
            out.lastResult.successSections = D.SECTIONS.map((section) => section.id);
          }
        }
      }
      if (!out.started && out.phase !== "intro") {
        out.phase = "intro";
        out.step = 1;
        out.draft = [];
      }
      if (out.phase === "section" && out.confirmed[String(out.step)]) {
        /* اگر بخش فعلی از قبل تأیید شده، به صفحهٔ بعدی برو */
        if (out.step < 6) out.step += 1;
        else if (out.step === 6) out.phase = "simulator";
        else out.phase = "prediction";
        out.draft = [];
      }
      if (out.phase === "simulator") {
        const simEvents = simEventsForLevel(out.level);
        out.simIndex = clamp(out.simIndex, 0, simEvents.length - 1);
        out.draft = [];
      }
      if (out.phase === "prediction") {
        out.step = 7;
        out.draft = [];
      }
      if (out.phase === "final") {
        if (!out.lastResult) {
          out.phase = out.completed ? "intro" : "section";
          out.step = TOTAL_SECTIONS;
          out.draft = [];
          out.finalStep = 0;
        } else {
          const steps = finalSteps(out.lastResult);
          out.finalStep = clamp(out.finalStep, 0, steps.length - 1);
        }
      }
      if (out.phase === "intro") {
        out.step = 1;
        out.draft = [];
        out.simIndex = 0;
        out.finalStep = 0;
        out.prediction = [];
      }
      return out;
    } catch (error) {
      storageOk = false;
      return base;
    }
  }

  let state = loadState();

  function saveState(announce = false) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      storageOk = true;
    } catch (error) {
      storageOk = false;
    }
    updateChrome();
    if (announce && liveStatus) {
      liveStatus.textContent = "پیشرفت مأموریت ذخیره شد.";
    }
  }

  function updateChrome() {
    const offlineTag = document.getElementById("offlineTag");
    if (offlineTag) offlineTag.hidden = navigator.onLine !== false;
    const note = document.getElementById("storageNote");
    if (note) {
      note.textContent = storageOk
        ? REVIEW_MODE
          ? "حالت بررسی/مهمان: ذخیرهٔ خودکار فقط در ذخیرهٔ جداگانهٔ همین بررسی انجام می‌شود و پیشرفت اصلی تغییر نمی‌کند."
          : "ذخیرهٔ خودکار مأموریت روی همین دستگاه روشن است."
        : "ذخیرهٔ خودکار در این مرورگر ممکن نیست؛ تا وقتی این صفحه باز است می‌توانی ادامه بدهی.";
    }
    const banner = document.getElementById("reviewBanner");
    if (banner) {
      banner.hidden = !REVIEW_MODE;
      banner.innerHTML = REVIEW_MODE
        ? '<b>حالت بررسی/مهمان فعال است.</b> تغییرات فقط در ذخیرهٔ جداگانهٔ همین بررسی می‌ماند و پیشرفت اصلی دست‌نخورده است. <a href="index.html?review=0#/season/2">خروج از حالت بررسی و بازگشت به پیشرفت واقعی</a>'
        : "";
    }
  }

  function remainingBefore(step) {
    const spent = { coins: 0, energy: 0 };
    for (const section of D.SECTIONS) {
      if (section.id >= step) continue;
      const ids = state.confirmed[String(section.id)] || [];
      const cost = costOfIds(section, ids);
      spent.coins += cost.coins;
      spent.energy += cost.energy;
    }
    return { coins: TOTAL_COINS - spent.coins, energy: TOTAL_ENERGY - spent.energy };
  }

  function spentAll() {
    const spent = { coins: 0, energy: 0 };
    for (const section of D.SECTIONS) {
      const ids = state.confirmed[String(section.id)] || [];
      const cost = costOfIds(section, ids);
      spent.coins += cost.coins;
      spent.energy += cost.energy;
    }
    return spent;
  }

  function costOfIds(section, ids) {
    const set = new Set(ids || []);
    const cost = { coins: 0, energy: 0 };
    if (!section) return cost;
    for (const opt of section.options) {
      if (!set.has(opt.id)) continue;
      cost.coins += opt.cost[0];
      cost.energy += opt.cost[1];
    }
    return cost;
  }

  function draftCost(section) {
    return costOfIds(section, state.draft);
  }

  function isDraftOverBudget(section) {
    if (!section) return false;
    const rem = remainingBefore(section.id);
    const draft = draftCost(section);
    return draft.coins > rem.coins || draft.energy > rem.energy;
  }

  /* کمترین هزینهٔ ممکنِ هر بخش، برای نمایش بازهٔ کلی هزینه‌های آینده (بدون اشاره به درست یا غلط). */
  function futureCostRange(fromSectionId = 1) {
    let minCoins = 0;
    let minEnergy = 0;
    for (const section of D.SECTIONS) {
      if (section.id < fromSectionId) continue;
      minCoins += Math.min.apply(null, section.options.map((opt) => opt.cost[0]));
      minEnergy += Math.min.apply(null, section.options.map((opt) => opt.cost[1]));
    }
    return { minCoins, minEnergy };
  }

  function totalRange() {
    const min = futureCostRange(1);
    return {
      minCoins: min.minCoins,
      minEnergy: min.minEnergy,
      maxCoins: Math.max(0, TOTAL_COINS - RESERVE.coins),
      maxEnergy: Math.max(0, TOTAL_ENERGY - RESERVE.energy),
    };
  }

  function reserveBelow(coinsLeft, energyLeft) {
    return coinsLeft < RESERVE.coins || energyLeft < RESERVE.energy;
  }

  /* گزارش هر بخش: کامل، نیمه‌کامل یا نیازمند اصلاح — بدون رتبه‌بندی و تحقیر. */
  function sectionStatus(section, ids) {
    const selected = new Set(Array.isArray(ids) ? ids : []);
    const correctSelected = section.options.filter((opt) => opt.correct && selected.has(opt.id)).length;
    const correctTotal = section.options.filter((opt) => opt.correct).length;
    const motionReviewed = section.id === 2 && selected.has("s3-motion") && motionRescuedFrom(state.confirmed);
    /* حسگر حرکتِ بازبینی‌شده انتخاب زیان‌بار شمرده نمی‌شود؛ هزینه‌اش فقط از بودجه و ذخیره کم می‌شود. */
    const wrongSelected = section.options.filter((opt) => !opt.correct && selected.has(opt.id) && !(opt.id === "s3-motion" && motionReviewed)).length;
    const unreviewedMotion = section.id === 2 && selected.has("s3-motion") && !motionReviewed;
    if (correctSelected === correctTotal && wrongSelected === 0) {
      return { status: "complete", label: "کامل", correctSelected, correctTotal, wrongSelected, motionReviewed, unreviewedMotion };
    }
    if (correctSelected > 0 && wrongSelected === 0) {
      return { status: "partial", label: "نیمه‌کامل", correctSelected, correctTotal, wrongSelected, motionReviewed, unreviewedMotion };
    }
    return { status: "needs-fix", label: "نیازمند اصلاح", correctSelected, correctTotal, wrongSelected, motionReviewed, unreviewedMotion };
  }

  function sectionReport() {
    return D.SECTIONS.map((section) => {
      const ids = state.confirmed[String(section.id)] || [];
      const info = sectionStatus(section, ids);
      let detail;
      if (info.status === "complete") {
        detail = info.motionReviewed
          ? "همهٔ انتخاب‌های درست این بخش انجام شد و انتخاب زیان‌باری هم نبود. حسگر حرکت هم با مقایسهٔ دو نشانه و آزمایش برگ و سایه کنترل شد و هشدار اشتباه نساخت؛ فقط هزینهٔ اضافه‌اش از بودجه و ذخیرهٔ نگهداری کم کرد."
          : "همهٔ انتخاب‌های درست این بخش انجام شد و انتخاب اشتباهی در آن نبود.";
      } else if (info.status === "partial") {
        detail = info.motionReviewed
          ? "بخشی از انتخاب‌های درست این بخش انجام شد؛ حسگر حرکت با مقایسهٔ دو نشانه و آزمایش برگ و سایه کنترل شد و هشدار اشتباه نساخت، اما جای سنسورهای ضروری این بخش را پر نمی‌کند."
          : "بخشی از انتخاب‌های درست انجام شد؛ یک یا چند انتخاب درست این بخش جا افتاد.";
      } else if (info.unreviewedMotion && info.wrongSelected === 1) {
        detail = "حسگر حرکت بدون مقایسهٔ دو نشانه و آزمایش برگ و سایه رها شد؛ حرکت برگ، سایه و پرنده را با شهروند ربات اشتباه می‌گیرد و هشدار اشتباه می‌سازد.";
      } else if (info.wrongSelected > 0) {
        detail = "یک یا چند انتخاب اشتباه در این بخش بود؛ با بررسی پیامدها می‌توانی آن‌ها را اصلاح کنی.";
      } else {
        detail = "هنوز انتخاب درستی از این بخش ثبت نشده است؛ با راهنمای پایان می‌توانی از نو بسازی.";
      }
      return Object.assign({ section }, info, { detail });
    });
  }

  function selectedIdsOf(sectionId) {
    return state.confirmed[String(sectionId)] || [];
  }

  function motionRescued() {
    return motionRescuedFrom(state.confirmed);
  }

  function cityGrade(result, report = sectionReport()) {
    if (result && result.success) {
      return {
        grade: "bright",
        icon: "✦",
        label: "درجهٔ شهر: روشن و بیدار",
        title: "شهر روشن و بیدار شد!",
        desc: "برج چشم‌وگوش روشن شد، مه کنار رفت و شهروندان ربات و ربات‌های پیک با آرامش از گذرگاه عبور می‌کنند. روبو و مَش ربات در شهر روشن و بیدار کنار هم ایستاده‌اند.",
        image: ASSETS.brightCity,
        alt: D.CONSEQUENCES[12].alt,
      };
    }
    const hasDanger = !!(result && Array.isArray(result.consequences) && result.consequences.some((group) => {
      const meta = D.CONSEQUENCES[group.consequenceId];
      return meta && meta.danger === true;
    }));
    const completeCount = report.filter((row) => row.status === "complete").length;
    const mistakeCount = result && Array.isArray(result.mistakes) ? result.mistakes.length : 0;
    const designMistakes = result && Array.isArray(result.mistakes)
      ? result.mistakes.filter((mistake) => mistake.kind !== "maintenance")
      : [];
    /* همهٔ بخش‌ها کامل‌اند و تنها مشکل، کم‌آوردن ذخیرهٔ نگهداری است (مثلاً هزینهٔ اضافهٔ حسگر حرکتِ بازبینی‌شده). */
    const maintenanceOnly = !!(result && result.reserveShort) && designMistakes.length === 0;
    /* درجهٔ میانی: وقتی بیشتر بخش‌ها (۵ بخش یا بیشتر) کامل شده‌اند، شهر نیمه‌روشن است؛
       مسیر پرخطا با بخش‌های کامل کمتر، شهر آشفته/خاموش می‌گیرد. شروع دوباره در هر دو لازم است. */
    const semi = completeCount >= 5;
    if (semi) {
      const errorKind = hasDanger
        ? "یک اشتباه مهم و خطرناک"
        : designMistakes.length === 0
          ? "کم‌آوردن ذخیرهٔ نگهداری"
          : mistakeCount === 1
            ? "یک اشتباه کم‌خطر"
            : "چند اشتباه";
      const errorTail = maintenanceOnly
        ? "برای تمیز کردن، تعمیر و آزمایش دوبارهٔ برج سکه و انرژی کافی کنار نمانده است"
        : hasDanger
          ? "شهروند ربات در گذرگاه در خطر است یا شهر بی‌اعتماد شده است"
          : "چند خطای طراحی هنوز در شهر دیده می‌شود";
      return {
        grade: "semi",
        icon: "◐",
        label: "درجهٔ شهر: نیمه‌روشن / ناتمام",
        title: "شهر نیمه‌روشن و ناتمام ماند",
        desc: maintenanceOnly
          ? `همهٔ بخش‌ها (${fa(completeCount)} بخش از ${fa(totalSectionsCount(report))}) درست کامل شدند، اما ذخیرهٔ نگهداری کمتر از هدف (دست‌کم ${fa(RESERVE.coins)} سکه و ${fa(RESERVE.energy)} واحد انرژی) ماند؛ برای تمیز کردن، تعمیر و آزمایش دوبارهٔ برج سکه و انرژی کافی کنار نماند و شهر هنوز روشن و بیدار نشده است. مأموریت باید از اول شروع شود؛ کارهای درستت در گزارش پایانی دیده شده‌اند.`
          : `بیشتر بخش‌ها (${fa(completeCount)} بخش از ${fa(totalSectionsCount(report))}) کامل شدند، اما ${errorKind} در طراحی مانده است و ${errorTail}؛ شهر هنوز تاریک و ناتمام است و مأموریت باید از اول شروع شود. کارهای درستت در گزارش پایانی دیده شده‌اند.`,
        image: "assets/s2/scene-rain-alert.webp",
        alt: "شهر سازنده‌ها در شب و باران تاریک و ناتمام است؛ روبوی روشن و درخشان و مَش ربات در خیابان کنار برج خاموش ایستاده‌اند.",
      };
    }
    return {
      grade: "chaotic",
      icon: "⚠️",
      label: "درجهٔ شهر: آشفته / خاموش",
      title: "شهر آشفته و خاموش شد",
      desc: maintenanceOnly
        ? `ذخیرهٔ نگهداری کمتر از هدف ماند و برای تمیز کردن، تعمیر و آزمایش دوبارهٔ برج سکه و انرژی کافی کنار نماند؛ شهر خاموش و ناتمام است و مأموریت باید از اول شروع شود.`
        : hasDanger
          ? "اشتباه خطرناک در طراحی مانده است؛ شهروند ربات در گذرگاه در خطر است یا شهر بی‌اعتماد و ناآرام شده است. این وضعیت برای شهر امن نیست و مأموریت باید از اول شروع شود."
          : `چند اشتباه روی هم انباشته شده‌اند؛ فقط ${fa(completeCount)} بخش از ${fa(totalSectionsCount(report))} بخش کامل است و صف‌ها، هشدارهای اشتباه و سردرگمی شهروندان ربات دیده می‌شود. شهر خاموش و آشفته است و مأموریت باید از اول شروع شود.`,
      image: ASSETS.chaoticCity,
      alt: D.CONSEQUENCES[11].alt,
    };
  }

  function totalSectionsCount(report) {
    return Array.isArray(report) && report.length ? report.length : TOTAL_SECTIONS;
  }

  /* ---------- خواندن صوتی ---------- */
  function setSpeechStatus(text) {
    const el = document.getElementById("speechStatus");
    if (el) el.textContent = text || "";
  }

  function updateSpeechUI(active) {
    speechActive = !!active;
    const btn = document.querySelector('[data-action="speak"]');
    const label = document.getElementById("speakLabel");
    if (!btn || !label) return;
    label.textContent = active ? "توقف خواندن صوتی" : btn.dataset.speakIdle || "خواندن صوتی";
    btn.setAttribute("aria-label", active ? "توقف خواندن صوتی" : btn.dataset.speakIdle || "خواندن صوتی");
  }

  function stopSpeech() {
    speechRun += 1;
    if (currentAudio) {
      try {
        currentAudio.pause();
        currentAudio.onended = null;
        currentAudio.onerror = null;
        if (typeof currentAudio.removeAttribute === "function") currentAudio.removeAttribute("src");
      } catch (error) {
        /* نادیده بگیر */
      }
      currentAudio = null;
    }
    try {
      if (window.speechSynthesis && typeof window.speechSynthesis.cancel === "function") window.speechSynthesis.cancel();
    } catch (error) {
      /* نادیده بگیر */
    }
    updateSpeechUI(false);
    setSpeechStatus("");
  }

  function costSpeech(opt) {
    return `${fa(opt.cost[0])} سکه و ${fa(opt.cost[1])} واحد انرژی`;
  }

  function clipURL(key) {
    const manifest = window.ROBO_M1_AUDIO;
    if (!manifest || !manifest.clips || !key) return "";
    const value = manifest.clips[key];
    return typeof value === "string" && value ? value : "";
  }

  /* صف فایل‌های صوتی ضبط‌شده برای صفحهٔ فعلی؛ ترتیب گزینه‌ها با ترتیب نمایش‌داده‌شده یکی است. */
  function audioQueueForPhase() {
    if (state.phase === "intro") return ["intro.story"];
    if (state.phase === "section") {
      const section = sectionById(state.step);
      if (!section) return [];
      const keys = [`sec${section.id}.q.${state.level}`];
      for (const id of orderForSection(section)) {
        const opt = optionById(section, id);
        if (!opt) continue;
        const arr = opt.texts[state.level] || opt.texts[1];
        const index = variantIndex(opt) % arr.length;
        keys.push(`sec${section.id}.o.${opt.id}.${state.level}.${index}`);
      }
      return keys;
    }
    if (state.phase === "simulator") {
      const events = simEventsForLevel(state.level);
      const ev = events[clamp(state.simIndex, 0, events.length - 1)];
      if (!ev) return [];
      const keys = [`sim.${ev.id}.event`];
      for (const opt of (ev.predict && ev.predict.options) || []) keys.push(`sim.${ev.id}.opt.${opt.id}`);
      return keys;
    }
    if (state.phase === "prediction") {
      const keys = [`pred.q.${state.level}`];
      for (const pred of D.PREDICTIONS) keys.push(`pred.o.${pred.id}.${state.level}`);
      return keys;
    }
    if (state.phase === "final" && state.lastResult) {
      const result = state.lastResult;
      const report = sectionReport();
      const grade = cityGrade(result, report);
      const keys = [`final.grade.${grade.grade}`];
      for (const row of report) keys.push(`final.section.${row.section.id}.${row.status}`);
      keys.push("final.closing");
      return keys;
    }
    return [];
  }

  function playAudioQueue(keys) {
    const urls = (keys || []).map(clipURL).filter(Boolean);
    if (!urls.length || typeof window.Audio !== "function") return false;
    const run = ++speechRun;
    const finish = () => {
      if (run !== speechRun) return;
      currentAudio = null;
      updateSpeechUI(false);
      setSpeechStatus("خواندن متن تمام شد.");
    };
    const fallback = () => {
      if (run !== speechRun) return;
      currentAudio = null;
      const text = buildSpeechText();
      if (text) speakBrowserText(text);
      else {
        updateSpeechUI(false);
        setSpeechStatus("خواندن صوتی در این مرورگر در دسترس نیست.");
      }
    };
    let audio = currentAudio;
    if (!audio) {
      try {
        audio = new window.Audio();
        currentAudio = audio;
      } catch (error) {
        fallback();
        return;
      }
    }
    const playAt = (index) => {
      if (run !== speechRun) return;
      if (index >= urls.length) {
        finish();
        return;
      }
      let started = false;
      audio.onended = () => {
        if (run !== speechRun) return;
        playAt(index + 1);
      };
      audio.onerror = () => {
        if (run !== speechRun) return;
        if (index === 0 && !started) fallback();
        else playAt(index + 1);
      };
      try {
        audio.src = urls[index];
        if (typeof audio.load === "function") audio.load();
        const pending = audio.play();
        if (pending && typeof pending.then === "function") {
          pending.then(() => { started = true; }).catch(() => {
            if (run !== speechRun) return;
            if (index === 0 && !started) fallback();
            else playAt(index + 1);
          });
        } else {
          started = true;
        }
      } catch (error) {
        if (index === 0) fallback();
        else playAt(index + 1);
      }
    };
    updateSpeechUI(true);
    setSpeechStatus("در حال خواندن با صدای فارسی…");
    playAt(0);
    return true;
  }

  function buildSpeechText() {
    if (state.phase === "intro") {
      return "مأموریت اول فصل دوم، برج چشم و گوش شهر. شهر سازنده‌ها در مه و تاریکی فرو رفته و برج خاموش است. روبو روشن و درخشان است و مش ربات همراه توست. هدف این مأموریت این است که یاد بگیری چطور یک سامانهٔ هوش مصنوعی را طوری بچینی که نیاز شهروندان ربات را ببیند، اشتباه‌هایش را کم کند، حریم خصوصی‌شان را نگه دارد و برای نگهداری‌اش بودجه کنار بگذارد. برای نگهداری برج دست‌کم دو سکه و یک واحد انرژی نگه دار.";
    }
    if (state.phase === "final" && state.lastResult) {
      const report = sectionReport();
      const grade = cityGrade(state.lastResult, report);
      const parts = [grade.title + ".", grade.desc, "گزارش بخش‌ها:"];
      report.forEach((row) => parts.push(`بخش ${fa(row.section.id)}، ${row.section.short}: ${row.label}.`));
      parts.push("برای دیدن جزئیات هر بخش، همین صفحه را بخوان. اگر اشتباهی مانده باشد، مأموریت از اول شروع می‌شود.");
      return parts.join(" ");
    }
    if (state.phase === "section") {
      const section = sectionById(state.step);
      if (!section) return "";
      const order = orderForSection(section);
      const options = order.map((id) => optionById(section, id)).filter(Boolean);
      const parts = [`بخش ${fa(section.id)} از ${fa(TOTAL_SECTIONS)}. ${section.title}.`, section.scene, `پرسش: ${section.question}`];
      if (section.id === 2) parts.push("روی کارت هر سنسور، قوت و ضعف آن نوشته شده است.");
      parts.push("گزینه‌ها:");
      options.forEach((opt, i) => {
        parts.push(`گزینه ${fa(i + 1)}: ${optionText(opt)} هزینه: ${costSpeech(opt)}.`);
      });
      parts.push("هزینه‌ها را بسنج، گزینه‌هایت را انتخاب کن و بعد دکمهٔ تأیید را بزن.");
      return parts.join(" ");
    }
    if (state.phase === "simulator") {
      const events = simEventsForLevel(state.level);
      const ev = events[clamp(state.simIndex, 0, events.length - 1)];
      if (!ev) return "";
      const parts = [`شبیه‌ساز خنثی. رویداد ${fa(events.indexOf(ev) + 1)} از ${fa(events.length)}: ${ev.title}. ${ev.text}`];
      if (ev.predict) {
        parts.push(`مَش ربات می‌پرسد: ${ev.predict.question}`);
        (ev.predict.options || []).forEach((opt, i) => parts.push(`گزینه ${fa(i + 1)}: ${opt.label}.`));
        parts.push("یکی را به عنوان پیش‌بینی این رویداد انتخاب کن؛ نتیجه را در پایان می‌بینی.");
      }
      return parts.join(" ");
    }
    if (state.phase === "prediction") {
      const parts = ["پیش از نتیجه، مَش ربات می‌پرسد: فکر می‌کنی برج تو کجا بیشتر ممکن است اشتباه کند؟", "گزینه‌ها:"];
      D.PREDICTIONS.forEach((p, i) => parts.push(`گزینه ${fa(i + 1)}: ${predictionText(p)}.`));
      parts.push("یک یا چند مورد را انتخاب کن و بعد پیش‌بینی را ثبت کن.");
      return parts.join(" ");
    }
    return "";
  }

  function speakBrowserText(text) {
    const synth = window.speechSynthesis;
    if (!synth || typeof window.SpeechSynthesisUtterance !== "function") {
      updateSpeechUI(false);
      setSpeechStatus("خواندن صوتی در این مرورگر در دسترس نیست؛ متن پرسش و گزینه‌ها در همین صفحه آمده است.");
      return;
    }
    try {
      synth.cancel();
      const run = ++speechRun;
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = "fa-IR";
      utterance.rate = state.level === 1 ? 0.88 : 0.95;
      utterance.pitch = 1;
      let hasFaVoice = false;
      try {
        const voices = typeof synth.getVoices === "function" ? synth.getVoices() : [];
        const faVoice = voices.find((v) => /^fa/i.test(v.lang || ""));
        if (faVoice) {
          utterance.voice = faVoice;
          hasFaVoice = true;
        }
      } catch (error) {
        /* بدون انتخاب صدا ادامه بده */
      }
      const readingText = hasFaVoice ? "در حال خواندن…" : "فایل صوتی در دسترس نبود؛ خواندن با قابلیت مرورگر انجام می‌شود (صدای فارسی روی دستگاه پیدا نشد).";
      utterance.onstart = () => {
        if (run !== speechRun) return;
        setSpeechStatus(readingText);
        updateSpeechUI(true);
      };
      utterance.onend = () => {
        if (run !== speechRun) return;
        updateSpeechUI(false);
        setSpeechStatus(hasFaVoice ? "خواندن متن تمام شد." : "خواندن با قابلیت مرورگر انجام شد؛ برای صدای طبیعی فارسی، فایل صوتی یا صدای فارسی روی دستگاه لازم است.");
      };
      utterance.onerror = () => {
        if (run !== speechRun) return;
        updateSpeechUI(false);
        setSpeechStatus("خواندن صوتی در این مرورگر در دسترس نیست؛ متن پرسش و گزینه‌ها در همین صفحه آمده است.");
      };
      updateSpeechUI(true);
      setSpeechStatus(readingText);
      synth.speak(utterance);
    } catch (error) {
      updateSpeechUI(false);
      setSpeechStatus("خواندن صوتی در این مرورگر در دسترس نیست؛ متن پرسش و گزینه‌ها در همین صفحه آمده است.");
    }
  }

  function speakCurrent() {
    if (speechActive) {
      stopSpeech();
      return;
    }
    if (playAudioQueue(audioQueueForPhase())) return;
    const text = buildSpeechText();
    if (!text) return;
    speakBrowserText(text);
  }

  /* ---------- قطعه‌های مشترک رابط ---------- */
  function stepTrackHTML(current, mode = "section") {
    const items = D.SECTIONS.map((section) => {
      let cls = "";
      if (mode === "all-done" || section.id < current) cls = "is-done";
      else if (section.id === current) cls = "is-current";
      const dot = cls === "is-done" ? "✓" : fa(section.id);
      const stateText = cls === "is-done" ? "تأیید‌شده" : cls === "is-current" ? "بخش فعلی" : "بعدی";
      return `<li class="step-track__item ${cls}" ${cls === "is-current" ? 'aria-current="step"' : ""} aria-label="بخش ${fa(section.id)}: ${esc(section.short)}، ${stateText}"><span class="step-dot" aria-hidden="true">${dot}</span></li>`;
    }).join("");
    return `<ol class="step-track" aria-label="پیشرفت هفت بخش مأموریت">${items}</ol>`;
  }

  function guideHTML() {
    return `<div class="mash-guide" role="note">
      <img class="avatar avatar--mash" src="${ASSETS.mash}" alt="" aria-hidden="true" />
      <div>
        <b>راهنمای مستقیم مَش ربات · بعد از دو تلاش ناموفق</b>
        <p>«به جای تکرار همهٔ گزینه‌ها، بخشی را که در گزارش «نیازمند اصلاح» بود پیدا کن، پیامد همان اشتباه را بخوان و علتش را با قانون‌های همان بخش بسنج.»</p>
        <span>این راهنما هیچ گزینهٔ درستی را نام نمی‌برد؛ فقط مسیر فکر‌کردن را نشان می‌دهد.</span>
      </div>
    </div>`;
  }

  function sectionGuideHTML(section) {
    if (!section || !section.hint) return "";
    const revealed = clamp(parseInt(state.hints[String(section.id)], 10) || 0, 0, 3);
    const directAllowed = state.failedAttempts >= 2;
    const maxLevel = directAllowed ? 3 : 2;
    const blocks = [];
    if (revealed >= 1) blocks.push(`<div class="hint-block hint-block--think"><span>۱ · سؤال برای فکر‌کردن</span><p>${esc(section.hint.think)}</p></div>`);
    if (revealed >= 2) blocks.push(`<div class="hint-block hint-block--limited"><span>۲ · راهنمایی محدود</span><p>${esc(section.hint.limited)}</p></div>`);
    if (revealed >= 3) blocks.push(`<div class="hint-block hint-block--direct"><span>۳ · راهنمایی مستقیم‌تر</span><p>${esc(section.hint.direct)}</p></div>`);
    let action = "";
    if (revealed < maxLevel) {
      const labels = ["یک سؤال برای فکر‌کردن", "راهنمایی محدود", "راهنمایی مستقیم‌تر"];
      action = `<button type="button" class="btn btn--ghost btn--sm" data-action="hint-next">راهنمای مَش ربات: ${labels[revealed]}</button>`;
    } else if (revealed < 3) {
      action = `<p class="hint-lock">راهنمایی مستقیم‌تر بعد از دو تلاش ناموفق باز می‌شود؛ تا آن موقع با همین دو سطح فکر کن.</p>`;
    } else {
      action = `<p class="hint-lock">این راهنماها فقط مسیر فکر‌کردن را نشان می‌دهند و گزینهٔ درست را نام نمی‌برند.</p>`;
    }
    return `<div class="mash-guide section-guide" role="note">
      <img class="avatar avatar--mash" src="${ASSETS.mash}" alt="" aria-hidden="true" />
      <div>
        <b>راهنمای مرحله‌ای مَش ربات</b>
        ${blocks.join("")}
        ${action}
        <span>این راهنما فقط برای فکر‌کردن است و دربارهٔ درستی یا نادرستی هیچ گزینه‌ای تصمیم نمی‌گیرد.</span>
      </div>
    </div>`;
  }

  function glossaryHTML() {
    const rows = (D.GLOSSARY || []).map((item) => `<li><b>${esc(item.term)}:</b> ${esc(item.def)}</li>`).join("");
    return `<details class="glossary-box" open>
      <summary>واژه‌های مهم به زبان ساده</summary>
      <ul class="glossary-list">${rows}</ul>
    </details>`;
  }

  function termsHTML(section) {
    const terms = section && Array.isArray(section.terms) ? section.terms : [];
    if (!terms.length) return "";
    return `<ul class="term-list" aria-label="توضیح واژه‌های این بخش">${terms.map((item) => `<li><b>${esc(item.term)}:</b> ${esc(item.def)}</li>`).join("")}</ul>`;
  }

  function learningGoalHTML() {
    return `<section class="goal-card" aria-labelledby="goalTitle">
      <h2 id="goalTitle">هدف این مأموریت چیست؟</h2>
      <p>در این داستان، تو سازندهٔ برج چشم‌وگوش شهر هستی. می‌خواهی یاد بگیری چطور یک سامانهٔ هوش مصنوعی را طوری بچینی که نیاز شهروندان ربات را ببیند، اشتباه‌هایش را کم کند، حریم خصوصی‌شان را نگه دارد و برای نگهداری‌اش بودجه کنار بگذارد. در پایان، همان اصل‌ها را روی یک موقعیت تازه هم به کار می‌بری.</p>
    </section>`;
  }

  function conceptsHTML() {
    return `<section class="concept-card" aria-labelledby="conceptTitle">
      <h2 id="conceptTitle">سنسور، قانون تصمیم و مدل یادگیرنده</h2>
      <div class="concept-grid">
        <div><b>سنسور</b><span>داده را از دنیای واقعی می‌گیرد؛ مثل چشم و گوش برج: دوربین، حسگر فاصله یا میکروفون.</span></div>
        <div><b>قانون تصمیم</b><span>می‌گوید با این داده‌ها چه کنیم؛ مثل آیین‌نامهٔ عبور: اگر نشانه‌ها اختلاف داشتند، چراغ زرد شود.</span></div>
        <div><b>مدل یادگیرنده</b><span>از نمونه‌های زیاد الگو یاد می‌گیرد و حدس می‌زند. در این مأموریت برج مدل یادگیرنده ندارد؛ قانون‌ها را خودت انتخاب می‌کنی.</span></div>
      </div>
    </section>`;
  }

  function reserveGoalHTML() {
    return `<p class="reserve-goal"><span aria-hidden="true">🏦</span> برای نگهداری برج، دست‌کم <b>${fa(RESERVE.coins)} سکه</b> و <b>${fa(RESERVE.energy)} واحد انرژی</b> کنار بگذار. هزینهٔ بخش‌ها بازهٔ کلی دارد و خودت باید برنامه‌ریزی کنی.</p>`;
  }

  function parentNoteHTML() {
    return `<aside class="parent-area" aria-label="یادداشت برای والدین">
      <details class="parent-note parent-note--separate">
        <summary>یادداشت برای والدین (بزرگسالان)</summary>
        <p>فرزند شما در این مأموریت با نقش سنسورها، تبدیل داده به تصمیم، خطای سامانه، حریم خصوصی، دسترس‌پذیری و تصمیم‌گیری در تردید آشنا می‌شود. او بدون بازخورد فوری فکر می‌کند، پیامد انتخاب‌ها را در پایان می‌بیند و یادگیری را در تمرین انتقال به کار می‌برد. تکرار تلاش بخشی از یادگیری است و تعداد تلاش‌ها رتبه‌بندی یا کم‌کردن نشان ندارد. همهٔ اهالی شهر ربات‌اند و همراه روبو، مَش ربات است.</p>
        <p class="parent-note__version" data-app-version>${esc(appVersionText())}</p>
      </details>
    </aside>`;
  }

  function partnerRowHTML() {
    return `<div class="partner-row">
      <div class="partner-chip partner-chip--robo">
        <img class="avatar avatar--robo" src="${ASSETS.robo}" alt="روبوی روشن و درخشان" width="720" height="1280" decoding="async" />
        <div><b>روبو</b><span>روشن و درخشان؛ آمادهٔ ساختن</span></div>
      </div>
      <div class="partner-chip partner-chip--mash">
        <img class="avatar avatar--mash" src="${ASSETS.mash}" alt="مَش ربات؛ ربات پیر با ریش سفید و آچار" width="640" height="800" decoding="async" />
        <div><b>مَش ربات</b><span>همراه و راهنمای تو</span></div>
      </div>
    </div>`;
  }

  function optionMarkHTML(selected) {
    return `<span class="option-mark__icon" aria-hidden="true">${selected ? "✓" : "○"}</span><span>${selected ? "انتخاب شد" : "انتخاب"}</span>`;
  }

  function costBadgesHTML(opt) {
    return `<span class="cost-badges">
      <span class="cost-badge"><span aria-hidden="true">🪙</span> ${fa(opt.cost[0])} سکه</span>
      <span class="cost-badge"><span aria-hidden="true">⚡</span> ${fa(opt.cost[1])} انرژی</span>
    </span>`;
  }

  function optionsGridHTML(section, options, selectedSet) {
    const cards = options.map((opt) => {
      const selected = selectedSet.has(opt.id);
      const text = optionText(opt);
      const info = opt.info ? `<span class="option-info"><span class="option-info__label">قوت و ضعف:</span> ${esc(opt.info)}</span>` : "";
      return `<button type="button" class="option-card${selected ? " is-selected" : ""}" data-action="toggle-option" data-option-id="${esc(opt.id)}" aria-pressed="${selected ? "true" : "false"}">
        <span class="option-icon" aria-hidden="true">${opt.icon}</span>
        <span class="option-body">
          <span class="option-text">${esc(text)}</span>
          ${info}
          <span class="option-foot">
            ${costBadgesHTML(opt)}
            <span class="option-mark">${optionMarkHTML(selected)}</span>
          </span>
        </span>
      </button>`;
    }).join("");
    return `<div class="options-grid" role="group" aria-labelledby="questionTitle">${cards}</div>`;
  }

  /* ---------- نقشهٔ بخش ۴ ---------- */
  function renderMapHTML(selectedSet) {
    const marks = [];
    const mark = (cls, icon, text) =>
      `<span class="map-mark map-mark--${cls}" aria-hidden="true"><span class="map-mark__pin">${icon}</span><span>${esc(text)}</span></span>`;
    if (selectedSet.has("m1-roof")) marks.push(mark("roof", "📡", "سنسور روی سقف"));
    if (selectedSet.has("m2-both-entrances")) {
      marks.push(mark("entrance-a", "📡", "ورودی ۱"));
      marks.push(mark("entrance-b", "📡", "ورودی ۲"));
    }
    if (selectedSet.has("m3-tower-door")) marks.push(mark("door", "📡", "سنسور کنار در"));
    if (selectedSet.has("m4-under-shadow")) marks.push(mark("shadow", "📡", "دید زیر سایه"));
    if (selectedSet.has("m5-city-on-day-one")) marks.push(mark("lights", "💡", "روشن برای کل شهر"));
    if (selectedSet.has("m6-prototype-test")) marks.push(mark("testing", "🧪", "آزمایش نمونهٔ اول"));

    const names = [];
    if (selectedSet.has("m1-roof")) names.push("سنسور روی سقف");
    if (selectedSet.has("m2-both-entrances")) names.push("پوشش دو ورودی");
    if (selectedSet.has("m3-tower-door")) names.push("سنسور کنار در برج");
    if (selectedSet.has("m4-under-shadow")) names.push("دید زیر سایهٔ ساختمان");
    if (selectedSet.has("m5-city-on-day-one")) names.push("روشن برای کل شهر");
    if (selectedSet.has("m6-prototype-test")) names.push("آزمایش نمونهٔ اول");
    const mapLabel = names.length
      ? `نقشهٔ گذرگاه و برج چشم‌وگوش؛ جای نصب‌ها و آزمایش‌های انتخاب‌شده: ${names.join("، ")}`
      : "نقشهٔ گذرگاه و برج چشم‌وگوش؛ هنوز جای نصب یا برنامهٔ آزمایش انتخاب نشده است";

    const litClass = selectedSet.has("m5-city-on-day-one") ? " is-lit" : "";
    const testClass = selectedSet.has("m6-prototype-test") ? " is-testing" : "";
    return `<div class="map-frame">
      <div class="city-map${litClass}${testClass}" id="cityMap" role="img" aria-label="${esc(mapLabel)}">
        <svg class="city-map__svg" viewBox="0 0 640 360" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="mapSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#0b1230" />
              <stop offset="1" stop-color="#182451" />
            </linearGradient>
            <linearGradient id="mapTower" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#2d4a8f" />
              <stop offset="1" stop-color="#16244f" />
            </linearGradient>
            <pattern id="mapGrid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M32 0H0V32" fill="none" stroke="#6b86d9" stroke-opacity=".18" stroke-width="1" />
            </pattern>
          </defs>
          <rect width="640" height="360" fill="url(#mapSky)" />
          <rect width="640" height="360" fill="url(#mapGrid)" />
          <g class="map-buildings">
            <rect x="18" y="152" width="132" height="112" rx="10" />
            <rect x="44" y="180" width="20" height="22" rx="3" />
            <rect x="82" y="180" width="20" height="22" rx="3" />
            <rect x="44" y="220" width="20" height="22" rx="3" />
            <rect x="82" y="220" width="20" height="22" rx="3" />
            <rect x="492" y="128" width="130" height="136" rx="10" />
            <rect x="520" y="158" width="20" height="22" rx="3" />
            <rect x="558" y="158" width="20" height="22" rx="3" />
            <rect x="520" y="198" width="20" height="22" rx="3" />
            <rect x="558" y="198" width="20" height="22" rx="3" />
          </g>
          <path class="map-shadow-zone" d="M492 264 L622 264 L640 300 L470 300 Z" />
          <rect x="0" y="282" width="640" height="78" class="map-road" />
          <path d="M0 318 H640" class="map-road-line" />
          <g class="map-crossing">
            <rect x="292" y="288" width="56" height="6" rx="3" />
            <rect x="292" y="301" width="56" height="6" rx="3" />
            <rect x="292" y="314" width="56" height="6" rx="3" />
            <rect x="292" y="327" width="56" height="6" rx="3" />
            <rect x="292" y="340" width="56" height="6" rx="3" />
          </g>
          <g class="map-lamps">
            <circle cx="72" cy="286" r="6" /><circle cx="176" cy="286" r="6" />
            <circle cx="248" cy="286" r="6" /><circle cx="392" cy="286" r="6" />
            <circle cx="464" cy="286" r="6" /><circle cx="568" cy="286" r="6" />
          </g>
          <g class="map-tower">
            <rect x="270" y="96" width="100" height="150" rx="14" />
            <path d="M256 100 L320 52 L384 100 Z" />
            <circle cx="320" cy="130" r="20" class="map-lens" />
            <circle cx="320" cy="130" r="7" class="map-lens-core" />
            <rect x="304" y="212" width="32" height="34" rx="6" class="map-door" />
          </g>
          <g class="map-labels">
            <text x="174" y="92">برج چشم‌وگوش</text>
            <text x="86" y="278">ورودی ۱</text>
            <text x="554" y="278">ورودی ۲</text>
            <text x="320" y="354">گذرگاه</text>
          </g>
        </svg>
        <span class="map-weather" aria-hidden="true"><span class="map-rain"></span><span class="map-fog map-fog--a"></span><span class="map-fog map-fog--b"></span></span>
        ${marks.join("")}
        ${marks.length === 0 ? '<span class="map-empty" aria-hidden="true">هنوز چیزی روی نقشه گذاشته نشده است</span>' : ""}
      </div>
      <p class="map-caption">${marks.length ? "این نقشه فقط جای نصب‌ها و آزمایش‌های انتخاب‌شدهٔ تو را نشان می‌دهد." : "با انتخاب گزینه‌ها، جای نصب و آزمایش آن‌ها همین‌جا روی نقشه دیده می‌شود."}</p>
    </div>`;
  }

  /* ---------- پنل بودجه ---------- */
  function pipsHTML(total, filled, kind) {
    let html = "";
    for (let i = 0; i < total; i += 1) {
      html += `<span class="pip${i < filled ? " is-filled" : ""}" aria-hidden="true"></span>`;
    }
    return `<span class="budget-pips budget-pips--${kind}" aria-hidden="true">${html}</span>`;
  }

  function budgetInnerHTML() {
    const section = sectionById(state.step);
    if (!section) return "";
    const prior = remainingBefore(section.id);
    const draft = draftCost(section);
    const coinsAfter = prior.coins - draft.coins;
    const energyAfter = prior.energy - draft.energy;
    const coinsOver = Math.max(0, -coinsAfter);
    const energyOver = Math.max(0, -energyAfter);
    const coinFilled = Math.max(0, Math.min(TOTAL_COINS, coinsAfter));
    const energyFilled = Math.max(0, Math.min(TOTAL_ENERGY, energyAfter));
    let warning = "";
    if (coinsOver > 0 || energyOver > 0) {
      if (coinsOver > 0 && energyOver > 0) {
        warning = "هزینهٔ انتخاب‌های فعلی هم از سکهٔ ساخت و هم از انرژی شهر بیشتر است. برای فعال‌شدن دکمهٔ تأیید، چند گزینه را کم کن.";
      } else if (coinsOver > 0) {
        warning = `هزینهٔ انتخاب‌های فعلی ${fa(coinsOver)} سکه از بودجهٔ ساخت بیشتر است. برای فعال‌شدن دکمهٔ تأیید، چند گزینه را کم کن.`;
      } else {
        warning = `هزینهٔ انتخاب‌های فعلی ${fa(energyOver)} واحد از انرژی شهر بیشتر است. برای فعال‌شدن دکمهٔ تأیید، چند گزینه را کم کن.`;
      }
      warning += " این پیام فقط قانون بودجه است و دربارهٔ درست یا غلط بودن انتخاب‌ها چیزی نمی‌گوید.";
    }
    const reserveShort = reserveBelow(coinsAfter, energyAfter) && coinsOver === 0 && energyOver === 0;
    const range = futureCostRange(section.id + 1);
    const futureText = section.id < TOTAL_SECTIONS
      ? `بخش‌های بعدی از حداقل ${fa(range.minCoins)} سکه و ${fa(range.minEnergy)} واحد انرژی شروع می‌شوند و می‌توانند تا باقی‌ماندهٔ بودجه پیش بروند.`
      : "این بخش آخر است؛ بعد از تأیید آن، ذخیرهٔ نگهداری (۲ سکه و ۱ انرژی) بررسی می‌شود.";
    const reserveText = reserveBelow(coinsAfter, energyAfter)
      ? `بعد از انتخاب‌های فعلی ${fa(Math.max(0, coinsAfter))} سکه و ${fa(Math.max(0, energyAfter))} واحد انرژی باقی می‌ماند؛ کمتر از ذخیرهٔ نگهداری (${fa(RESERVE.coins)} سکه و ${fa(RESERVE.energy)} انرژی). این جلوی تأیید را نمی‌گیرد، اما در پایان به نگهداری برج آسیب می‌زند.`
      : `بعد از انتخاب‌های فعلی ${fa(coinsAfter)} سکه و ${fa(energyAfter)} واحد انرژی باقی می‌ماند؛ ذخیرهٔ نگهداری (${fa(RESERVE.coins)} سکه و ${fa(RESERVE.energy)} انرژی) تأمین است.`;
    return `<div class="budget-grid">
        <div class="budget-item budget-item--coins${coinsOver > 0 ? " is-over" : ""}">
          <div class="budget-head">
            <span class="budget-label"><span aria-hidden="true">🪙</span> سکهٔ ساخت</span>
            <b>${coinsOver > 0 ? `کمبود ${fa(coinsOver)} سکه` : `${fa(coinsAfter)} از ${fa(TOTAL_COINS)} باقی می‌ماند`}</b>
          </div>
          ${pipsHTML(TOTAL_COINS, coinFilled, "coins")}
          <span class="budget-meta">هزینهٔ انتخاب‌های فعلی این بخش: ${fa(draft.coins)} سکه</span>
        </div>
        <div class="budget-item budget-item--energy${energyOver > 0 ? " is-over" : ""}">
          <div class="budget-head">
            <span class="budget-label"><span aria-hidden="true">⚡</span> انرژی شهر</span>
            <b>${energyOver > 0 ? `کمبود ${fa(energyOver)} واحد` : `${fa(energyAfter)} از ${fa(TOTAL_ENERGY)} باقی می‌ماند`}</b>
          </div>
          ${pipsHTML(TOTAL_ENERGY, energyFilled, "energy")}
          <span class="budget-meta">هزینهٔ انتخاب‌های فعلی این بخش: ${fa(draft.energy)} واحد</span>
        </div>
      </div>
      ${warning ? `<p class="budget-warning" role="status">${esc(warning)}</p>` : `<p class="budget-summary">هزینهٔ انتخاب‌های این بخش: ${fa(draft.coins)} سکه و ${fa(draft.energy)} انرژی. ${state.draft.length === 0 ? "می‌توانی چند گزینه انتخاب کنی یا بدون انتخاب هم تأیید کنی." : "با تأیید، همین مقدار از بودجه و انرژی کم می‌شود."}</p>`}
      <p class="budget-reserve${reserveBelow(coinsAfter, energyAfter) ? " is-warning" : ""}" role="status"><span aria-hidden="true">🏦</span> ${esc(reserveText)}</p>
      <p class="budget-future">${esc(futureText)}</p>`;
  }

  function updateBudgetUI() {
    const panel = document.getElementById("budgetInner");
    if (panel) panel.innerHTML = budgetInnerHTML();
    const section = sectionById(state.step);
    const over = isDraftOverBudget(section);
    const btn = document.getElementById("confirmBtn");
    if (btn) {
      btn.disabled = over;
      btn.setAttribute("aria-disabled", over ? "true" : "false");
    }
    const note = document.getElementById("confirmNote");
    if (note) {
      note.textContent = over
        ? "تأیید ممکن نیست؛ ابتدا هزینهٔ انتخاب‌ها را کم کن."
        : "پس از تأیید، انتخاب‌های این بخش ثابت می‌مانند.";
      note.classList.toggle("is-warning", over);
    }
  }

  function confirmLabel(step) {
    if (step === 6) return "تأیید برنامهٔ آزمایش و دیدن شبیه‌ساز";
    if (step === 7) return "تأیید این بخش و رفتن به پیش‌بینی";
    return "تأیید انتخاب‌های این بخش و ادامه";
  }

  /* ---------- صفحه‌ها ---------- */
  function renderIntro() {
    const levelCards = [1, 2].map((lvl) => {
      const info = D.LEVELS[lvl];
      const picked = state.level === lvl;
      return `<label class="level-option${picked ? " is-picked" : ""}">
        <input type="radio" name="mission-level" value="${lvl}" ${picked ? "checked" : ""} />
        <span class="level-option__body">
          <strong>${esc(info.title)} · ${esc(info.ages)}</strong>
          <span>${esc(info.note)}</span>
        </span>
      </label>`;
    }).join("");
    return `<section class="screen screen--intro" aria-labelledby="introTitle">
      <p class="eyebrow">فصل دوم · شهر سازنده‌ها · مأموریت اول</p>
      <h1 id="introTitle" data-autofocus>برج چشم‌وگوش شهر</h1>
      <p class="lead">شهر سازنده‌ها در مه و تاریکی فرو رفته و برج چشم‌وگوش خاموش است. روبو روشن و درخشان است و مَش ربات همراه توست. با طراحی، آزمایش و نگهداری برج، گذرگاه شهروندان ربات را امن کن و شهر را دوباره بیدار کن.</p>
      <button type="button" class="btn btn--ghost btn--sm speak-btn intro-listen" data-action="speak" data-speak-idle="شنیدن معرفی مأموریت" aria-label="شنیدن معرفی مأموریت"><span aria-hidden="true">🔊</span> <span id="speakLabel">شنیدن معرفی مأموریت</span></button>
      <p class="speech-status" id="speechStatus" role="status" aria-live="polite"></p>
      <figure class="hero-city media-frame is-loading" data-media-frame>
        <img class="media-img" data-media-img src="${ASSETS.darkCity}" alt="شهر ربات‌های سازنده در مه و تاریکی؛ برج چشم‌وگوش خاموش است و روبوی روشن و درخشان و مَش ربات در آغاز شهر ایستاده‌اند." width="1600" height="900" fetchpriority="high" decoding="async" />
        ${mediaLoaderHTML()}
        ${mediaErrorHTML()}
        <span class="fog fog--a" aria-hidden="true"></span>
        <span class="fog fog--b" aria-hidden="true"></span>
        <figcaption><span class="lit-star" aria-hidden="true">✦</span> شهر خاموش، تاریک و مه‌آلود است؛ روبو روشن و درخشان است و مَش ربات همراه اوست.</figcaption>
      </figure>
      ${partnerRowHTML()}
      ${state.completed ? '<p class="notice notice--done"><span aria-hidden="true">✦</span> شهر را قبلاً روشن کرده‌ای. می‌توانی سطح را عوض کنی و مأموریت را از اول انجام بدهی.</p>' : ""}
      ${state.failedAttempts >= 2 ? guideHTML() : ""}
      ${learningGoalHTML()}
      <div class="brief-grid">
        <div class="brief-card"><b>۷ بخش</b><span>از شهروندان ربات تا نگهداری برج</span></div>
        <div class="brief-card"><b>${fa(TOTAL_COINS)} سکه</b><span>بودجهٔ ساخت برای همهٔ مأموریت</span></div>
        <div class="brief-card"><b>${fa(TOTAL_ENERGY)} انرژی</b><span>انرژی شهر برای همهٔ مأموریت</span></div>
        <div class="brief-card"><b>۶ گزینه</b><span>در هر بخش، با هزینهٔ نوشته‌شده</span></div>
      </div>
      ${reserveGoalHTML()}
      <p class="budget-range">بازهٔ کلی هزینهٔ هفت بخش: از ${fa(totalRange().minCoins)} سکه و ${fa(totalRange().minEnergy)} انرژی تا سقف ${fa(totalRange().maxCoins)} سکه و ${fa(totalRange().maxEnergy)} انرژی، بعد از کنارگذاشتن ذخیرهٔ نگهداری.</p>
      ${conceptsHTML()}
      ${glossaryHTML()}
      <div class="rules-card">
        <h2>قانون‌های مأموریت</h2>
        <ul>
          <li>در هر بخش شش گزینه داری؛ می‌توانی چند گزینه انتخاب کنی یا هیچ گزینه‌ای انتخاب نکنی.</li>
          <li>در هر بخش چند گزینه درست و چند گزینهٔ باورپذیر هست؛ تعدادشان از قبل گفته نمی‌شود و باید با فکر کردن تشخیص بدهی.</li>
          <li>هزینهٔ هر گزینه روی کارتش نوشته شده است. اگر هزینهٔ انتخاب‌ها از بودجه یا انرژی بیشتر شود، دکمهٔ تأیید فعال نمی‌شود.</li>
          <li>برای نگهداری برج دست‌کم ${fa(RESERVE.coins)} سکه و ${fa(RESERVE.energy)} انرژی نگه دار. هزینه‌های بخش‌های بعدی بازهٔ کلی دارند تا بتوانی برنامه‌ریزی کنی.</li>
          <li>تا وقتی دکمهٔ تأیید را نزنی می‌توانی انتخاب‌های همان بخش را عوض کنی؛ بعد از تأیید، آن بخش ثابت می‌ماند و قابل برگشت نیست.</li>
          <li>وسط مأموریت دربارهٔ درست یا غلط بودن انتخاب‌ها پیامی نمی‌بینی. نتیجه و پیامد هر انتخاب را در مرحلهٔ آخر می‌بینی.</li>
          <li>در شبیه‌ساز، پیش از رفتن به رویداد بعدی، پیش‌بینی‌ات را ثبت می‌کنی؛ مقایسه با پیامدهای واقعی در پایان دیده می‌شود.</li>
          <li>اگر اشتباه مهمی باشد، شهر در پایان درجه می‌گیرد (نیمه‌روشن یا آشفته) و مأموریت از اول شروع می‌شود؛ جای گزینه‌ها و متن آن‌ها در تلاش بعدی کمی عوض می‌شود.</li>
          <li>موفقیت کامل یعنی همهٔ انتخاب‌های درست هفت بخش بدون انتخاب اشتباه انجام شوند و ذخیرهٔ نگهداری باقی بماند.</li>
        </ul>
      </div>
      <fieldset class="level-pick">
        <legend>سطح مأموریت را انتخاب کن</legend>
        <div class="level-options">${levelCards}</div>
      </fieldset>
      <button type="button" class="btn btn--primary btn--block btn--lg" data-action="start-run">${state.completed ? "شروع دوبارهٔ مأموریت" : "شروع مأموریت"}</button>
      ${parentNoteHTML()}
    </section>`;
  }

  function renderSection() {
    const section = sectionById(state.step);
    if (!section) return renderIntro();
    const selectedSet = new Set(state.draft);
    const options = orderForSection(section).map((id) => optionById(section, id)).filter(Boolean);
    const isPlacement = section.id === 4;
    const optionsBlock = `<div class="options-col">${optionsGridHTML(section, options, selectedSet)}</div>`;
    const mapBlock = isPlacement ? `<div class="map-col" id="mapWrap">${renderMapHTML(selectedSet)}</div>` : "";
    const layout = isPlacement ? `<div class="map-layout">${mapBlock}${optionsBlock}</div>` : optionsBlock;
    return `<section class="screen screen--section" aria-labelledby="screenTitle">
      ${stepTrackHTML(state.step)}
      <p class="eyebrow">بخش ${fa(section.id)} از ${fa(TOTAL_SECTIONS)} · ${esc(section.short)}</p>
      <h2 id="screenTitle" data-autofocus>${esc(section.title)}</h2>
      <div class="scene-block">
        <figure class="scene-figure media-frame is-loading" data-media-frame>
          <img class="media-img" data-media-img src="${esc(section.sceneImg)}" alt="${esc(section.sceneAlt)}" width="1600" height="900" fetchpriority="high" decoding="async" />
          ${mediaLoaderHTML()}
          ${mediaErrorHTML()}
          <figcaption>${esc(section.sceneCaption)}</figcaption>
        </figure>
        <div class="mash-say">
          <img class="avatar avatar--mash" src="${ASSETS.mash}" alt="" aria-hidden="true" />
          <div><b>مَش ربات</b><p>${esc(section.scene)}</p></div>
        </div>
      </div>
      <section class="budget-panel" aria-label="بودجه و انرژی">
        <div id="budgetInner">${budgetInnerHTML()}</div>
      </section>
      <div class="question-card">
        <div class="question-card__head">
          <span class="kicker">پرسش این بخش</span>
          <button type="button" class="btn btn--ghost btn--sm speak-btn" data-action="speak" data-speak-idle="خواندن پرسش و گزینه‌ها" aria-label="خواندن پرسش و گزینه‌ها"><span aria-hidden="true">🔊</span> <span id="speakLabel">خواندن پرسش و گزینه‌ها</span></button>
        </div>
        <h3 id="questionTitle">${esc(section.question)}</h3>
        ${termsHTML(section)}
        <p class="speech-status" id="speechStatus" role="status" aria-live="polite"></p>
      </div>
      ${sectionGuideHTML(section)}
      ${section.id === 2 ? '<p class="sensor-hint"><span aria-hidden="true">🔎</span> پیش از انتخاب، قوت و ضعف هر سنسور روی کارتش نوشته شده است. حسگر حرکت برگ و سایه و پرنده را هم می‌بیند؛ فقط همراه مقایسهٔ دو نشانه و آزمایش برگ و سایه هشدار اشتباهش کنترل می‌شود.</p>' : ""}
      ${section.id === 4 ? '<p class="map-hint">با انتخاب هر گزینه، جای آن همان لحظه روی نقشه دیده می‌شود. نقشه فقط انتخاب‌های تو را نشان می‌دهد و دربارهٔ درست یا غلط بودن چیزی نمی‌گوید.</p>' : ""}
      ${section.id === 6 ? '<p class="neutral-note"><span aria-hidden="true">⚖️</span> شبیه‌ساز خنثی است: در هر رویداد پیش‌بینی‌ات را ثبت می‌کنی، اما تا مرحلهٔ آخر دربارهٔ درست یا غلط بودن چیزی به تو گفته نمی‌شود.</p>' : ""}
      ${layout}
      <div class="confirm-area">
        <p class="confirm-note" id="confirmNote"></p>
        <button type="button" class="btn btn--primary btn--block btn--lg" id="confirmBtn" data-action="confirm-section" aria-describedby="confirmNote">${esc(confirmLabel(section.id))}</button>
        <p class="fixed-note"><span aria-hidden="true">🔒</span> پس از تأیید، انتخاب‌های این بخش ثابت می‌مانند و در ادامه قابل اصلاح نیستند.</p>
      </div>
    </section>`;
  }

  function simOverlayHTML(overlays) {
    const list = overlays || [];
    const rain = list.indexOf("rain") !== -1;
    const fog = list.indexOf("fog") !== -1;
    const crowd = list.indexOf("crowd") !== -1;
    if (!rain && !fog && !crowd) return "";
    return `<span class="sim-weather" aria-hidden="true">
      ${rain ? '<span class="sim-rain"></span>' : ""}
      ${fog ? '<span class="sim-fog sim-fog--a"></span><span class="sim-fog sim-fog--b"></span>' : ""}
      ${crowd ? '<span class="sim-crowd"><i>🤖</i><i>🤖</i><i>🤖</i></span>' : ""}
    </span>`;
  }

  function renderSimulator() {
    const events = simEventsForLevel(state.level);
    const index = clamp(state.simIndex, 0, events.length - 1);
    const ev = events[index];
    const isLast = index === events.length - 1;
    const predict = ev.predict || { question: "فکر می‌کنی برج اینجا چه چیزی را می‌بیند؟", options: [] };
    const chosen = state.simPredictions[ev.id] || "";
    const locked = !!state.simLocked[ev.id];
    const predictCards = (predict.options || []).map((opt) => {
      const selected = chosen === opt.id;
      return `<button type="button" class="option-card option-card--sim${selected ? " is-selected" : ""}" data-action="sim-predict" data-choice-id="${esc(opt.id)}" aria-pressed="${selected ? "true" : "false"}" ${locked ? "disabled" : ""}>
        <span class="option-body">
          <span class="option-text">${esc(opt.label)}</span>
          <span class="option-foot"><span class="option-mark">${optionMarkHTML(selected)}</span></span>
        </span>
      </button>`;
    }).join("");
    return `<section class="screen screen--sim" aria-labelledby="simTitle">
      ${stepTrackHTML(6)}
      <p class="eyebrow">شبیه‌ساز خنثی · رویداد ${fa(index + 1)} از ${fa(events.length)}</p>
      <h2 id="simTitle" data-autofocus>شبیه‌ساز خنثی</h2>
      <p class="lead lead--sm">شبیه‌ساز فقط رویداد را نشان می‌دهد و قبل از لحظهٔ نتیجه متوقف می‌شود. هیچ رنگ چراغ، برچسب داوری یا پیامد نهایی اینجا دیده نمی‌شود.</p>
      <figure class="sim-figure media-frame is-loading" data-media-frame>
        <img class="media-img" data-media-img src="${esc(ev.img)}" alt="${esc(ev.alt)}" width="1600" height="900" fetchpriority="high" decoding="async" />
        ${mediaLoaderHTML()}
        ${mediaErrorHTML()}
        ${simOverlayHTML(ev.overlays)}
        <figcaption>
          <span class="sim-chip"><span aria-hidden="true">${ev.icon}</span> ${esc(ev.title)}</span>
          <strong>${esc(ev.text)}</strong>
        </figcaption>
      </figure>
      <div class="mash-question-card">
        <img class="avatar avatar--mash" src="${ASSETS.mash}" alt="" aria-hidden="true" />
        <div>
          <b>مَش ربات می‌پرسد</b>
          <p class="mash-question">«${esc(predict.question)}»</p>
          <span class="mash-question__hint">پیش از رفتن به رویداد بعدی، حدس خودت را انتخاب کن. اینجا نتیجهٔ حدس را نمی‌بینی؛ مقایسه با پیامدهای واقعی در مرحلهٔ آخر است.</span>
          <button type="button" class="btn btn--ghost btn--sm speak-btn" data-action="speak" data-speak-idle="خواندن رویداد و پرسش" aria-label="خواندن رویداد و پرسش"><span aria-hidden="true">🔊</span> <span id="speakLabel">خواندن رویداد و پرسش</span></button>
          <p class="speech-status" id="speechStatus" role="status" aria-live="polite"></p>
        </div>
      </div>
      <div class="sim-predict" role="group" aria-label="پیش‌بینی این رویداد">
        <p class="sim-predict__label">پیش‌بینی تو برای این رویداد <span>(فقط برای فکر‌کردن، بدون داوری)</span></p>
        <div class="options-grid options-grid--sim">${predictCards}</div>
      </div>
      <div class="sim-nav">
        <button type="button" class="btn btn--primary btn--block btn--lg" id="simNextBtn" data-action="sim-next" ${chosen ? "" : "disabled"}>${isLast ? "پایان شبیه‌ساز و ادامه به بخش ۷" : "ثبت پیش‌بینی و رفتن به رویداد بعدی"}</button>
      </div>
      <p class="confirm-note" id="simNextNote">${chosen ? "پیش‌بینی این رویداد ثبت شد؛ با رفتن به رویداد بعدی، این پیش‌بینی قفل می‌شود و دیگر قابل ویرایش نیست." : "برای رفتن به رویداد بعدی، یکی از پیش‌بینی‌های این رویداد را انتخاب کن. بعد از رفتن به رویداد بعدی، پیش‌بینی قبلی قفل می‌شود."}</p>
      <p class="fixed-note">در این مرحله هیچ نتیجه یا داوری‌ای ثبت نمی‌شود؛ فقط رویدادها را می‌بینی و پیش‌بینی می‌کنی. برگشت به رویداد قبلی وجود ندارد و پیش‌بینی‌ها در مرحلهٔ آخر با پیامد واقعی همان رویداد مقایسه می‌شوند.</p>
    </section>`;
  }

  function renderPrediction() {
    const selectedSet = new Set(state.prediction);
    const cards = D.PREDICTIONS.map((pred) => {
      const selected = selectedSet.has(pred.id);
      return `<button type="button" class="option-card option-card--pred${selected ? " is-selected" : ""}" data-action="toggle-prediction" data-pred-id="${esc(pred.id)}" aria-pressed="${selected ? "true" : "false"}">
        <span class="option-icon" aria-hidden="true">${pred.icon}</span>
        <span class="option-body">
          <span class="option-text">${esc(predictionText(pred))}</span>
          <span class="option-foot">
            <span class="option-mark">${optionMarkHTML(selected)}</span>
          </span>
        </span>
      </button>`;
    }).join("");
    return `<section class="screen screen--prediction" aria-labelledby="predTitle">
      ${stepTrackHTML(7, "all-done")}
      <p class="eyebrow">پیش از نتیجه · همهٔ بخش‌ها تأیید شد</p>
      <div class="prediction-head">
        <img class="avatar avatar--mash avatar--lg" src="${ASSETS.mash}" alt="مَش ربات" width="640" height="800" decoding="async" />
        <div>
          <h2 id="predTitle" data-autofocus>پیش‌بینی کن</h2>
          <h3 id="predQuestion" class="pred-question">«فکر می‌کنی برج تو کجا بیشتر ممکن است اشتباه کند؟»</h3>
          <p class="pred-note">یک یا چند مورد را انتخاب کن. این پیش‌بینی نمره یا نتیجهٔ مأموریت را تغییر نمی‌دهد؛ فقط برای فکر‌کردن است و در پایان نتیجه را با آن مقایسه می‌کنی.</p>
          <button type="button" class="btn btn--ghost btn--sm speak-btn" data-action="speak" data-speak-idle="خواندن پرسش و گزینه‌ها" aria-label="خواندن پرسش و گزینه‌ها"><span aria-hidden="true">🔊</span> <span id="speakLabel">خواندن پرسش و گزینه‌ها</span></button>
          <p class="speech-status" id="speechStatus" role="status" aria-live="polite"></p>
        </div>
      </div>
      <div class="options-grid options-grid--pred" role="group" aria-labelledby="predQuestion">${cards}</div>
      <div class="confirm-area">
        <p class="confirm-note" id="predConfirmNote"></p>
        <button type="button" class="btn btn--primary btn--block btn--lg" id="predConfirmBtn" data-action="confirm-prediction" aria-describedby="predConfirmNote">ثبت پیش‌بینی و دیدن نتیجه</button>
        <p class="fixed-note">پیش‌بینی جواب مأموریت را لو نمی‌دهد و در پایان فقط برای مقایسه نشان داده می‌شود.</p>
      </div>
    </section>`;
  }

  function updatePredictionConfirmState() {
    const btn = document.getElementById("predConfirmBtn");
    const note = document.getElementById("predConfirmNote");
    const empty = state.prediction.length === 0;
    if (btn) {
      btn.disabled = empty;
      btn.setAttribute("aria-disabled", empty ? "true" : "false");
    }
    if (note) {
      note.textContent = empty
        ? "دست‌کم یک مورد را انتخاب کن تا بتوانی پیش‌بینی را ثبت کنی."
        : state.level === 1
          ? "می‌توانی یک مورد یا چند مورد را انتخاب کنی."
          : "می‌توانی چند مورد را با هم انتخاب کنی.";
      note.classList.toggle("is-warning", false);
    }
  }

  function actualConsequenceTags(result) {
    return unique(
      (result && Array.isArray(result.consequences) ? result.consequences : []).reduce((all, group) => {
        const meta = D.CONSEQUENCES[group.consequenceId];
        return all.concat(meta && meta.tags ? meta.tags : []);
      }, [])
    );
  }

  /* وضعیت واقعی هر رویداد بر اساس سنسورها و قانون‌های مرتبط همان رویداد محاسبه می‌شود. */
  function simSetupFromSelections() {
    const has = (sectionId, optId) => selectedIdsOf(sectionId).indexOf(optId) !== -1;
    const motion = has(2, "s3-motion");
    const compare = has(3, "r4-compare-two");
    const leafTest = has(6, "t6-leaves-birds");
    return {
      rainLight: has(2, "s2-rain-light"),
      anonCount: has(2, "s4-anon-count"),
      distance: has(2, "s6-distance"),
      motion,
      compare,
      leafTest,
      motionReviewed: motion && compare && leafTest,
      yellow: has(3, "r2-yellow-slow"),
      guard: has(3, "r6-guard-safe-mode"),
    };
  }

  function simEventActual(ev, setup) {
    const safe = (label) => ({ status: "safe", tag: "safe", label });
    const miss = (tag, label) => ({ status: "miss", tag, label });
    const alarm = (label) => ({ status: "alarm", tag: "leaves", label });
    const motionUnreviewed = setup.motion && !setup.motionReviewed;
    switch (ev.id) {
      case "cloudShadow":
        if (motionUnreviewed) return alarm("سایهٔ ابر در حسگر حرکت هشدار اشتباه ساخت و چراغ بیدلیل قرمز ماند.");
        return safe("سایه را با شهروند اشتباه نگرفت و هشدار بیدلیل نداد.");
      case "bird":
        if (motionUnreviewed) return alarm("پرنده در حسگر حرکت هشدار اشتباه ساخت و صف شهر طولانی شد.");
        return safe("پرنده را از شهروند جدا شناخت و هشدار بیدلیل نداد.");
      case "childBall":
        if (!setup.distance) return miss("slowCitizen", "نزدیک‌شدن ربات کودک دیر دیده شد و تغییر مسیر ناگهانی‌اش خطرناک بود.");
        return safe("ربات کودک از دور دیده شد و برای تغییر مسیر ناگهانی‌اش وقت بود.");
      case "wheelchair":
        if (!setup.distance) return miss("slowCitizen", "سرعت آرام شهروند ویلچرنشین دیر سنجیده شد و زمان عبورش کم آمد.");
        return safe("سرعت آرام شهروند ویلچرنشین سنجیده شد و زمان عبورش کافی بود.");
      case "heavyRain":
        if (!setup.rainLight) return miss("fog", "باران شدید دیر فهمیده شد و دید ضعیف برج خطر را دیر نشان داد.");
        return safe("باران را فهمید و با احتیاط بیشتری تصمیم گرفت.");
      case "leaves":
        if (motionUnreviewed) return alarm("برگ‌های زیاد در حسگر حرکت هشدار اشتباه ساختند و چراغ قرمز ماند.");
        if (setup.motionReviewed) return safe("حسگر حرکت برگ‌ها را دید، اما مقایسهٔ دو نشانه و آزمایش برگ و سایه جلوی هشدار اشتباه را گرفت.");
        return safe("برگ‌ها روی تصمیم برج اثری نگذاشتند.");
      case "fogCrowd":
        if (!setup.rainLight) return miss("fog", "مه دید برج را کم کرد و خطر پنهان دیر دیده شد.");
        if (!setup.anonCount) return miss("conflict", "چند شهروند هم‌زمان نزدیک بودند و بدون شمارندهٔ حضور، شلوغی دیر سنجیده شد.");
        if (!setup.compare) return miss("conflict", "نشانه‌های چند شهروند ناهمخوان بودند و بدون مقایسهٔ دو نشانه، تصمیم سخت شد.");
        return safe("مه با حسگر باران فهمیده شد، تعداد با شمارنده سنجیده شد و نشانه‌ها مقایسه شدند.");
      case "rainLeaves":
        if (motionUnreviewed) return alarm("برگ‌های خیس در حسگر حرکت هشدار اشتباه ساختند.");
        if (!setup.rainLight) return miss("fog", "باران و برگ‌ها هم‌زمان دید برج را کم کردند و خطر دیر دیده شد.");
        return safe("باران و برگ‌ها با هم مدیریت شدند؛ هشدار اشتباهی ساخته نشد.");
      case "rainFogCrowd":
        if (!setup.rainLight) return miss("fog", "باران و مه دید برج را کم کردند و خطر پنهان دیر دیده شد.");
        if (!setup.anonCount || !setup.compare) return miss("conflict", "در شلوغی بارانی، تعداد و نشانه‌های ناهمخوان به‌درستی سنجیده نشدند.");
        if (motionUnreviewed) return alarm("در باران و شلوغی، حسگر حرکت هشدار اشتباه ساخت.");
        return safe("باران و مه فهمیده شد، تعداد سنجیده شد و نشانه‌های ناهمخوان مقایسه شدند.");
      default:
        return safe("برج این رویداد را با نشانه‌های موجود مدیریت کرد.");
    }
  }

  function simPredictionCompareHTML(result) {
    const level = result && result.level === 2 ? 2 : 1;
    const events = simEventsForLevel(level);
    const predicted = result && result.simPredictions && typeof result.simPredictions === "object" ? result.simPredictions : {};
    const predictedKeys = Object.keys(predicted).filter((key) => typeof predicted[key] === "string");
    if (!predictedKeys.length) {
      return `<div class="sim-compare">
        <h4>پیش‌بینی‌های شبیه‌ساز و پیامدهای واقعی</h4>
        <p class="sim-compare__lead">برای این اجرا پیش‌بینی شبیه‌ساز ذخیره نشده بود؛ مقایسه‌ای هم انجام نمی‌شود.</p>
      </div>`;
    }
    const setup = simSetupFromSelections();
    let matchedCount = 0;
    let surpriseCount = 0;
    let missingCount = 0;
    const rows = events.map((ev, index) => {
      const choiceId = predicted[ev.id];
      const options = ev.predict && Array.isArray(ev.predict.options) ? ev.predict.options : [];
      const choice = options.find((item) => item.id === choiceId);
      const actual = simEventActual(ev, setup);
      if (!choice) {
        missingCount += 1;
        return `<li class="sim-compare-row is-missing">
          <div class="sim-compare-row__head"><span class="sim-compare-row__icon" aria-hidden="true">${ev.icon}</span><b>رویداد ${fa(index + 1)}: ${esc(ev.title)}</b></div>
          <div class="sim-compare-pair">
            <div class="sim-compare-cell"><span>پیش‌بینی تو</span><p>برای این رویداد پیش‌بینی ثبت نشده بود.</p></div>
            <div class="sim-compare-cell sim-compare-cell--actual"><span>پیامد واقعی</span><p>${esc(actual.label)}</p></div>
          </div>
          <p class="sim-compare-row__note">برای این رویداد داده‌ای برای مقایسه نیست.</p>
        </li>`;
      }
      const matched = choice.tag === actual.tag;
      if (matched) matchedCount += 1;
      else surpriseCount += 1;
      let note;
      if (matched) {
        note = actual.status === "safe"
          ? "هم‌خوان بود: برج از این رویداد سالم گذشت."
          : "هم‌خوان بود: پیش‌بینی تو با پیامد واقعی این رویداد جور درآمد.";
      } else if (actual.status === "safe") {
        note = "غافلگیری نبود، اما پیش‌بینی تو خطا را حدس زده بود؛ برج این رویداد را سالم مدیریت کرد.";
      } else {
        note = "اینجا غافلگیری بود: پیامد واقعی با پیش‌بینی تو فرق داشت.";
      }
      return `<li class="sim-compare-row${matched ? " is-match" : " is-surprise"}">
        <div class="sim-compare-row__head"><span class="sim-compare-row__icon" aria-hidden="true">${ev.icon}</span><b>رویداد ${fa(index + 1)}: ${esc(ev.title)}</b></div>
        <div class="sim-compare-pair">
          <div class="sim-compare-cell"><span>پیش‌بینی تو</span><p>«${esc(choice.label)}»</p></div>
          <div class="sim-compare-cell sim-compare-cell--actual"><span>پیامد واقعی</span><p>${esc(actual.label)}</p></div>
        </div>
        <p class="sim-compare-row__note">${esc(note)}</p>
      </li>`;
    }).join("");
    const summary = `${fa(matchedCount)} پیش‌بینی هم‌خوان و ${fa(surpriseCount)} غافلگیری${missingCount ? ` و ${fa(missingCount)} رویداد بدون پیش‌بینی` : ""}.`;
    return `<div class="sim-compare">
      <h4>پیش‌بینی‌های شبیه‌ساز و پیامد واقعی هر رویداد</h4>
      <p class="sim-compare__lead">${esc(summary)} این مقایسه فقط برای دیدن هم‌خوانی‌ها و غافلگیری‌هاست و روی نتیجه یا قانون شروع دوباره اثری ندارد.</p>
      <ul class="sim-compare-list">${rows}</ul>
    </div>`;
  }

  function predictionCompareHTML(result) {
    const predicted = (result.prediction || []).map((id) => D.PREDICTION_LABELS[id]).filter(Boolean);
    const predictedText = predicted.length ? predicted.map((t) => `«${esc(t)}»`).join("، ") : "چیزی انتخاب نکردی.";
    const actualTags = actualConsequenceTags(result);
    const actualLabels = actualTags.map((tag) => D.PREDICTION_LABELS[tag]).filter(Boolean);
    const simBlock = simPredictionCompareHTML(result);
    if (result.success) {
      return `<section class="prediction-compare" aria-labelledby="predCompareTitle">
        <h3 id="predCompareTitle">پیش‌بینی تو و نتیجهٔ واقعی</h3>
        <p><b>پیش‌بینی پایانی تو:</b> ${predictedText}</p>
        <p>چون همهٔ انتخاب‌ها درست بود، در این اجرا ضعف واقعی نداشتیم؛ پیش‌بینی‌ات فقط برای فکر‌کردن بود و روی نتیجه اثری نداشت. جاهایی که حدس زدی، همان بخش‌هایی هستند که باید در هر طراحی مراقبشان باشی.</p>
        ${simBlock}
      </section>`;
    }
    const matchedTags = actualTags.filter((tag) => (result.prediction || []).indexOf(tag) !== -1);
    const matchedLabels = matchedTags.map((tag) => D.PREDICTION_LABELS[tag]).filter(Boolean);
    const actualText = actualLabels.length ? actualLabels.map((t) => `«${esc(t)}»`).join("، ") : "ضعف مشخصی ثبت نشد.";
    const matchText = matchedLabels.length
      ? `پیش‌بینی پایانی‌ات با ${fa(matchedLabels.length)} مورد از ضعف‌های واقعی این اجرا هم‌خوان بود: ${matchedLabels.map((t) => `«${esc(t)}»`).join("، ")}.`
      : "پیش‌بینی پایانی‌ات در این اجرا با ضعف‌های واقعی هم‌خوان نبود؛ اشکالی ندارد، این بخش فقط برای فکر‌کردن بود و روی نتیجه اثری نداشت.";
    return `<section class="prediction-compare" aria-labelledby="predCompareTitle">
      <h3 id="predCompareTitle">پیش‌بینی تو و نتیجهٔ واقعی</h3>
      <p><b>پیش‌بینی پایانی تو:</b> ${predictedText}</p>
      <p><b>ضعف‌های واقعی این اجرا:</b> ${actualText}</p>
      <p>${matchText}</p>
      ${simBlock}
    </section>`;
  }

  function explainListHTML() {
    return D.SECTIONS.map((section) => {
      const ids = state.confirmed[String(section.id)] || [];
      const selectedCorrect = section.options.filter((opt) => ids.indexOf(opt.id) !== -1 && opt.correct);
      const rows = selectedCorrect.map((opt) => `<li class="explain-item">
          <span class="explain-item__icon" aria-hidden="true">${opt.icon}</span>
          <div><b>${esc(optionText(opt))}</b><p>${esc(helpText(opt))}</p></div>
        </li>`).join("");
      return `<li class="explain-section">
        <h3><span class="explain-num" aria-hidden="true">${fa(section.id)}</span> ${esc(section.title)}</h3>
        <ul>${rows}</ul>
      </li>`;
    }).join("");
  }

  function sectionReportHTML() {
    const rows = sectionReport();
    const complete = rows.filter((row) => row.status === "complete").length;
    const partial = rows.filter((row) => row.status === "partial").length;
    const needs = rows.filter((row) => row.status === "needs-fix").length;
    const items = rows.map((row) => `<li class="report-row report-row--${row.status}" data-report-status="${row.status}">
        <span class="report-row__num" aria-hidden="true">${fa(row.section.id)}</span>
        <div class="report-row__body">
          <b>${esc(row.section.title)} <span class="report-tag report-tag--${row.status}">${esc(row.label)}</span></b>
          <p>${esc(row.detail)}</p>
        </div>
      </li>`).join("");
    return `<section class="section-report" aria-labelledby="reportTitle">
      <h2 id="reportTitle">گزارش بخش‌ها</h2>
      <p class="report-summary">${fa(complete)} بخش کامل، ${fa(partial)} بخش نیمه‌کامل، ${fa(needs)} بخش نیازمند اصلاح. این گزارش فقط برای دیدن وضعیت هر بخش است؛ رتبه‌بندی یا مقایسه‌ای در کار نیست و عکس موفقیت فقط برای بخش کامل نمایش داده می‌شود.</p>
      <ul class="report-list">${items}</ul>
    </section>`;
  }

  const PRINCIPLE_NOTES = {
    "مقایسهٔ دو نشانه": "دو نشانهٔ متفاوت را کنار هم بسنج تا حرکت برگ و سایه با شهروند اشتباه نشود.",
    "کمینه‌سازی داده و حریم خصوصی": "فقط دادهٔ لازم برای عبور امن را نگه دار و دادهٔ اضافه، حتی بی‌نام، ذخیره نکن.",
    "ذخیرهٔ نگهداری": "دست‌کم ۲ سکه و ۱ انرژی برای تمیز‌کردن، تعمیر و آزمایش دوبارهٔ سامانه کنار بگذار.",
  };

  function transferHTML() {
    const data = D.TRANSFER;
    if (!data) return "";
    const answers = state.transfer.answers || {};
    const submitted = !!state.transfer.submitted;
    const qs = data.questions.map((q, qi) => {
      const picked = answers[q.id] || "";
      const options = q.options.map((opt) => {
        const selected = picked === opt.id;
        return `<button type="button" class="option-card option-card--transfer${selected ? " is-selected" : ""}" data-action="transfer-answer" data-q-id="${esc(q.id)}" data-opt-id="${esc(opt.id)}" aria-pressed="${selected ? "true" : "false"}" ${submitted ? "disabled" : ""}>
          <span class="option-body"><span class="option-text">${esc(opt.label)}</span><span class="option-foot"><span class="option-mark">${optionMarkHTML(selected)}</span></span></span>
        </button>`;
      }).join("");
      return `<li class="transfer-q">
        <h3>موقعیت ${fa(qi + 1)}: ${esc(q.prompt)}</h3>
        <div class="options-grid options-grid--transfer" role="group" aria-label="${esc(q.prompt)}">${options}</div>
      </li>`;
    }).join("");
    const allAnswered = data.questions.every((q) => !!answers[q.id]);
    const feedback = submitted ? `<div class="transfer-feedback"><h3>بازخورد تمرین انتقال</h3>${data.questions.map((q) => {
      const chosen = q.options.find((opt) => opt.id === answers[q.id]);
      if (!chosen) return "";
      const note = PRINCIPLE_NOTES[chosen.principle] || "";
      return `<div class="transfer-feedback__row${chosen.ok ? " is-ok" : " is-review"}">
        <p><b>${esc(q.prompt)}</b></p>
        <p>پاسخ تو: «${esc(chosen.label)}»</p>
        <p>${chosen.ok ? `این پاسخ با اصل «${esc(chosen.principle)}» هم‌خوان است. ${esc(note)}` : `برای این موقعیت، اصل «${esc(chosen.principle)}» بهتر جواب می‌دهد: ${esc(note)}`}</p>
      </div>`;
    }).join("")}</div>` : "";
    return `<section class="transfer-box" aria-labelledby="transferTitle">
      <h2 id="transferTitle">${esc(data.title)}</h2>
      <p class="transfer-scene">${esc(data.scene)}</p>
      <p class="transfer-note">این موقعیت تازه در پایان مأموریت است تا همان اصل‌ها را در جای دیگری به کار ببری؛ روی نتیجهٔ مأموریت اصلی اثری ندارد.</p>
      <ol class="transfer-list">${qs}</ol>
      <div class="confirm-area">
        <button type="button" class="btn btn--primary btn--block" id="transferSubmitBtn" data-action="submit-transfer" ${allAnswered && !submitted ? "" : "disabled"}>${submitted ? "پاسخ‌های تمرین انتقال ثبت شد" : "ثبت پاسخ‌های تمرین انتقال"}</button>
        <p class="confirm-note" id="transferNote">${submitted ? "پاسخ‌هایت ذخیره شد و در همین صفحه بازخوردش را می‌بینی." : allAnswered ? "همهٔ موقعیت‌ها پاسخ داده شد؛ برای دیدن بازخورد، پاسخ‌ها را ثبت کن." : "برای هر سه موقعیت یک پاسخ انتخاب کن."}</p>
      </div>
      ${feedback}
    </section>`;
  }

  function workshopHTML() {
    const data = D.WORKSHOP;
    if (!data) return "";
    const w = state.workshop || { limitationId: "", nextStepText: "", saved: false };
    const options = (data.limitations || []).map((item) => {
      const selected = w.limitationId === item.id;
      return `<button type="button" class="option-card option-card--limit${selected ? " is-selected" : ""}" data-action="workshop-limit" data-limit-id="${esc(item.id)}" aria-pressed="${selected ? "true" : "false"}">
        <span class="option-body"><span class="option-text">${esc(item.label)}</span><span class="option-foot"><span class="option-mark">${optionMarkHTML(selected)}</span></span></span>
      </button>`;
    }).join("");
    const saved = w.saved && w.limitationId && w.nextStepText.trim().length >= 3;
    const savedLimit = saved ? (data.limitations.find((item) => item.id === w.limitationId) || {}).label || "" : "";
    return `<section class="workshop-editor" aria-labelledby="workshopEditorTitle">
      <h3 id="workshopEditorTitle">کارت کارگاه را خودت کامل کن</h3>
      <p>در کارت کارگاه، فقط متن از پیش نوشته‌شده کافی نیست؛ محدودیت واقعی برج را خودت انتخاب کن و قدم بعدی را با جملهٔ خودت بنویس تا در محصول ذخیره شود.</p>
      <div class="workshop-step">
        <p class="workshop-step__label">۱) محدودیت واقعی سامانه را انتخاب کن:</p>
        <div class="options-grid options-grid--workshop" role="group" aria-label="محدودیت واقعی سامانه">${options}</div>
      </div>
      <div class="workshop-step">
        <label class="workshop-step__label" for="workshopNextStep">۲) ${esc(data.nextStepPrompt)}</label>
        <textarea id="workshopNextStep" class="workshop-textarea" rows="3" maxlength="180" placeholder="${esc(data.nextStepPlaceholder)}">${esc(w.nextStepText || "")}</textarea>
      </div>
      <button type="button" class="btn btn--primary btn--block" id="workshopSaveBtn" data-action="save-workshop">ذخیره در کارت کارگاه</button>
      <p class="confirm-note" id="workshopNote" role="status">${saved ? "انتخاب و جملهٔ تو در کارت کارگاه ذخیره شد." : "برای ذخیره، یک محدودیت انتخاب کن و جملهٔ کوتاهی بنویس."}</p>
      <div class="workshop-saved${saved ? " is-saved" : ""}" id="workshopSaved">
        <p><b>ذخیرهٔ تو در کارت کارگاه:</b> ${saved ? `«${esc(savedLimit)}»` : "هنوز ذخیره نشده است."}</p>
        <p class="workshop-saved__sentence">${saved ? `«${esc(w.nextStepText.trim())}»` : ""}</p>
      </div>
    </section>`;
  }

  function badgesForSuccess() {
    return [
      {
        img: "assets/s2/mission1-step7-presentation-maintenance.webp",
        alt: "نشان مأموریت اول؛ روبو و مَش ربات در شهر روشن کنار برج",
        name: "نشان مأموریت اول: سازندهٔ برج",
        desc: "مأموریت اول «برج چشم‌وگوش شهر» را کامل کردی، برج را روشن کردی و محصول را در کارگاه ذخیره کردی. نشان‌های دیگر فصل دوم با مأموریت‌های بعدی باز می‌شوند.",
      },
    ];
  }

  function workshopChildFieldsHTML() {
    const w = state.workshop || { limitationId: "", nextStepText: "", saved: false };
    const saved = w.saved && w.limitationId && w.nextStepText.trim().length >= 3;
    const item = saved && D.WORKSHOP ? D.WORKSHOP.limitations.find((entry) => entry.id === w.limitationId) : null;
    return `<p><b>محدودیت انتخابی تو:</b> <span id="productChildLimit">${saved && item ? `«${esc(item.label)}»` : "هنوز خودت انتخاب نکرده‌ای و ذخیره نکرده‌ای."}</span></p>
      <p><b>قدم بعدی به زبان تو:</b> <span id="productChildNext">${saved ? `«${esc(w.nextStepText.trim())}»` : "هنوز جملهٔ خودت را ننوشته‌ای."}</span></p>`;
  }

  function resultListenHTML() {
    return `<div class="result-listen">
      <button type="button" class="btn btn--ghost btn--sm speak-btn" data-action="speak" data-speak-idle="شنیدن خلاصهٔ نتیجه" aria-label="شنیدن خلاصهٔ نتیجه"><span aria-hidden="true">🔊</span> <span id="speakLabel">شنیدن خلاصهٔ نتیجه</span></button>
      <p class="speech-status" id="speechStatus" role="status" aria-live="polite"></p>
    </div>`;
  }

  function reportCountsText() {
    const rows = sectionReport();
    const complete = rows.filter((row) => row.status === "complete").length;
    const partial = rows.filter((row) => row.status === "partial").length;
    const needs = rows.filter((row) => row.status === "needs-fix").length;
    return `${fa(complete)} کامل، ${fa(partial)} نیمه‌کامل، ${fa(needs)} نیازمند اصلاح`;
  }

  function renderSuccess() {
    const result = state.lastResult;
    const spentC = result.spentCoins;
    const spentE = result.spentEnergy;
    const grade = cityGrade(result);
    const counts = reportCountsText();
    const badges = badgesForSuccess().map((b) => `<article class="award-badge">
        <span class="award-badge__img"><img src="${b.img}" alt="${esc(b.alt)}" width="1600" height="900" loading="lazy" decoding="async" /></span>
        <strong>${esc(b.name)}</strong>
        <span>${esc(b.desc)}</span>
      </article>`).join("");
    return `<section class="screen screen--success result-screen" aria-labelledby="finalTitle" data-city-grade="bright">
      <p class="eyebrow">مأموریت کامل شد · پایان موفق</p>
      <h1 id="finalTitle" data-autofocus>${esc(grade.title)}</h1>
      <section class="result-summary-card" aria-label="خلاصهٔ نتیجه">
        <p class="grade-pill grade-pill--bright"><span aria-hidden="true">${grade.icon}</span> ${esc(grade.label)}</p>
        <p class="result-count"><b>نتیجهٔ بخش‌ها:</b> ${esc(counts)}</p>
        <p class="result-next"><b>قدم بعد:</b> کارت کارگاه را با محدودیت و جملهٔ خودت کامل کن و محصولت را در خانهٔ فصل دوم ببین.</p>
        <p class="result-budget-brief">برای نگهداری باقی مانده: ${fa(result.coinsLeft)} سکه از ${fa(TOTAL_COINS)} و ${fa(result.energyLeft)} انرژی از ${fa(TOTAL_ENERGY)}.</p>
        ${resultListenHTML()}
        <div class="final-actions final-actions--top">
          <a class="btn btn--primary btn--block btn--lg" href="index.html#/season/2">بازگشت به خانهٔ فصل دوم</a>
          <button type="button" class="btn btn--ghost btn--block" data-action="restart-run">شروع دوبارهٔ مأموریت</button>
        </div>
      </section>
      <figure class="outcome-figure outcome-figure--bright media-frame is-loading" data-media-frame>
        <img class="media-img" data-media-img src="${ASSETS.brightCity}" alt="${esc(D.CONSEQUENCES[12].alt)}" width="1600" height="900" fetchpriority="high" decoding="async" />
        ${mediaLoaderHTML()}
        ${mediaErrorHTML()}
      </figure>
      <details class="result-section">
        <summary>شهر چه شد و چرا؟</summary>
        <p class="lead">${esc(grade.desc)}</p>
      </details>
      <details class="result-section">
        <summary>بودجه و مصرف این تلاش</summary>
        <div class="result-stats">
          <div class="result-stat"><span>سکهٔ ساخت</span><b>${fa(spentC)} از ${fa(TOTAL_COINS)} مصرف شد</b><small>${fa(result.coinsLeft)} سکه برای نگهداری باقی ماند</small></div>
          <div class="result-stat"><span>انرژی شهر</span><b>${fa(spentE)} از ${fa(TOTAL_ENERGY)} مصرف شد</b><small>${fa(result.energyLeft)} واحد برای نگهداری باقی ماند</small></div>
          <div class="result-stat"><span>نتیجه</span><b>بدون اشتباه مهم</b><small>ذخیرهٔ نگهداری و همهٔ انتخاب‌های درست تأمین شد</small></div>
        </div>
      </details>
      <details class="result-section">
        <summary>گزارش بخش‌ها <span class="result-section__meta">${esc(counts)}</span></summary>
        ${sectionReportHTML()}
      </details>
      <details class="result-section">
        <summary>پیش‌بینی من و پیامدهای واقعی</summary>
        ${predictionCompareHTML(result)}
      </details>
      <details class="result-section">
        <summary>تمرین انتقال: دروازهٔ کتابخانه</summary>
        ${transferHTML()}
      </details>
      <details class="result-section">
        <summary>کارت کارگاه و محصول من</summary>
        <section class="product-save" aria-labelledby="productTitle">
          <h2 id="productTitle">محصول در کارگاه ذخیره شد</h2>
          <div class="product-card">
            <img src="${ASSETS.brightCity}" alt="برج چشم‌وگوش روشن در شهر بیدار؛ روبو و مَش ربات و شهروندان ربات" width="1600" height="900" loading="lazy" decoding="async" />
            <div>
              <strong>${esc(D.PRODUCT.name)}</strong>
              <span class="saved-tag">ذخیره‌شده در کارگاه فصل دوم</span>
              <p><b>محدودیت واقعی (متن کارگاه):</b> ${esc(D.PRODUCT.limitation)}</p>
              <p><b>قدم بعدی (متن کارگاه):</b> ${esc(D.PRODUCT.nextStep)}</p>
              ${workshopChildFieldsHTML()}
            </div>
          </div>
          ${workshopHTML()}
        </section>
      </details>
      <details class="result-section">
        <summary>نشان‌ها و توضیح انتخاب‌های درست</summary>
        <section class="badges-award" aria-labelledby="badgeTitle">
          <h2 id="badgeTitle">نشان‌های این مأموریت</h2>
          <div class="badge-grid">${badges}</div>
          <p class="badges-note">نشان‌های دیگر فصل دوم فقط با مأموریت‌های واقعی بعدی باز می‌شوند و با کامل‌شدن مأموریت اول همه باز نمی‌شوند.</p>
        </section>
        <div class="explain-wrap">
          <h3>چرا این انتخاب‌ها کمک کرد؟</h3>
          <ol class="explain-list">${explainListHTML()}</ol>
        </div>
      </details>
      <details class="result-section">
        <summary>مفاهیم کلیدی این مأموریت</summary>
        <p class="concept-recap">یادت باشد: سنسور داده را می‌گیرد، قانون تصمیم با آن تصمیم می‌گیرد و مدل یادگیرنده از نمونه‌ها الگو می‌آموزد؛ در این مأموریت برج مدل یادگیرنده نداشت و قانون‌ها را خودت چیدی.</p>
      </details>
      <details class="result-section">
        <summary>تنظیمات تلاش</summary>
        <div class="final-actions final-actions--secondary">
          <button type="button" class="btn btn--text" data-action="choose-level">تغییر سطح و شروع از ابتدا</button>
        </div>
      </details>
      ${parentNoteHTML()}
    </section>`;
  }

  function chaosInfo(chaos, maintenanceOnly) {
    if (maintenanceOnly) {
      return {
        icon: "🔧",
        label: "ذخیرهٔ نگهداری کم ماند",
        desc: "همهٔ بخش‌ها درست کامل شدند، اما ذخیرهٔ نگهداری (دست‌کم ۲ سکه و ۱ واحد انرژی) برای تمیز کردن، تعمیر و آزمایش دوبارهٔ برج کم آمد؛ برج کامل روشن نشد.",
      };
    }
    if (chaos === "danger") {
      return {
        icon: "⛔",
        label: "شدت خطا: اشتباه خطرناک",
        desc: "شهروند ربات در گذرگاه در خطر است یا شهر کاملاً متوقف و بی‌اعتماد شده است. این وضعیت برای شهر امن نیست.",
      };
    }
    if (chaos === "multiple") {
      return {
        icon: "🌪️",
        label: "شدت خطا: چند اشتباه",
        desc: "چند اشتباه روی هم انباشته شده‌اند؛ صف‌ها طولانی‌تر شده، هشدارهای اشتباه بیشتر شده و شهروندان ربات گیج مانده‌اند.",
      };
    }
    return {
      icon: "⚠️",
      label: "شدت خطا: یک اشتباه کم‌خطر",
      desc: "یک اشتباه در طراحی مانده است؛ شهر هنوز کار می‌کند، اما همان پیامد را در خیابان می‌بینی و برج کامل روشن نشده است.",
    };
  }

  function renderFinalStage() {
    const result = state.lastResult;
    if (!result) return renderIntro();
    const steps = finalSteps(result);
    const index = clamp(state.finalStep, 0, steps.length - 1);
    const step = steps[index];

    if (step.type !== "final") {
      if (S2 && S2.final && typeof S2.final.renderStep === "function") {
        return S2.final.renderStep({
          result,
          steps,
          index,
          consequenceCatalog: D.CONSEQUENCES,
          successCatalog: D.SUCCESS,
          mashAvatar: ASSETS.mash,
          choiceProvider: (successId) => {
            const section = sectionById(successId);
            if (!section) return [];
            const selected = new Set(state.confirmed[String(section.id)] || []);
            return section.options
              .filter((opt) => opt.correct && selected.has(opt.id))
              .map((opt) => ({ icon: opt.icon, label: optionText(opt), detail: helpText(opt) }));
          },
        });
      }
      return renderIntro();
    }

    if (result.success) return renderSuccess();

    const report = sectionReport();
    const grade = cityGrade(result, report);
    const designMistakes = result.mistakes.filter((mistake) => mistake.kind !== "maintenance");
    const maintenanceOnly = !!result.reserveShort && designMistakes.length === 0;
    const info = chaosInfo(result.chaos, maintenanceOnly);
    const counts = reportCountsText();
    const nextStep = maintenanceOnly
      ? "برای رسیدن به شهر روشن، این بار کمتر خرج کن تا دست‌کم ۲ سکه و ۱ واحد انرژی برای نگهداری بماند و بعد مأموریت را از اول شروع کن؛ در شروع دوباره انتخاب‌ها پاک و جای گزینه‌ها و متنشان کمی عوض می‌شود."
      : "اشتباه‌های این تلاش را در بخش‌های زیر ببین و مأموریت را از اول شروع کن؛ در شروع دوباره انتخاب‌ها پاک و جای گزینه‌ها و متنشان کمی عوض می‌شود.";
    return `<section class="screen screen--outcome screen--chaos result-screen grade-${grade.grade}" aria-labelledby="outcomeTitle" data-city-grade="${grade.grade}">
      <p class="eyebrow">مرحلهٔ آخر · پایان این تلاش</p>
      <h2 id="outcomeTitle" data-autofocus>${esc(grade.title)}</h2>
      <section class="result-summary-card" aria-label="خلاصهٔ نتیجه">
        <p class="grade-pill grade-pill--${grade.grade}"><span aria-hidden="true">${grade.icon}</span> ${esc(grade.label)}</p>
        <p class="result-count"><b>نتیجهٔ بخش‌ها:</b> ${esc(counts)}</p>
        <p class="result-next"><b>قدم بعد:</b> ${esc(nextStep)}</p>
        <p class="result-budget-brief">برای نگهداری باقی مانده: ${fa(result.coinsLeft)} سکه از ${fa(TOTAL_COINS)} و ${fa(result.energyLeft)} انرژی از ${fa(TOTAL_ENERGY)}. ذخیرهٔ هدف: دست‌کم ${fa(RESERVE.coins)} سکه و ${fa(RESERVE.energy)} انرژی.</p>
        ${resultListenHTML()}
        <div class="final-actions final-actions--top">
          <button type="button" class="btn btn--primary btn--block btn--lg" data-action="restart-run">شروع دوباره مأموریت</button>
          <a class="btn btn--ghost btn--block" href="index.html#/season/2">بازگشت به خانهٔ فصل دوم</a>
        </div>
        <p class="fixed-note">این تلاش ${fa(state.attempt)} بود؛ تعداد تلاش فقط برای خودت نگه داشته می‌شود و رتبه‌بندی یا کم‌کردن نشان ندارد.</p>
      </section>
      <figure class="outcome-figure outcome-figure--${grade.grade === "semi" ? "semi" : "chaos"} media-frame is-loading" data-media-frame>
        <img class="media-img" data-media-img src="${esc(grade.image)}" alt="${esc(grade.alt)}" width="1600" height="900" fetchpriority="high" decoding="async" />
        ${mediaLoaderHTML()}
        ${mediaErrorHTML()}
      </figure>
      <details class="result-section">
        <summary>شهر چه شد و چرا؟</summary>
        <div class="chaos-card chaos-card--${result.chaos}">
          <span class="chaos-icon" aria-hidden="true">${info.icon}</span>
          <div><strong>${esc(info.label)} · ${esc(result.mistakes.length ? fa(result.mistakes.length) + " نکته برای اصلاح" : "نیازمند اصلاح")}</strong><p>${esc(grade.desc)}</p></div>
        </div>
      </details>
      <details class="result-section">
        <summary>بودجه و مصرف این تلاش</summary>
        <p class="result-summary">مصرف این تلاش: ${fa(result.spentCoins)} از ${fa(TOTAL_COINS)} سکه و ${fa(result.spentEnergy)} از ${fa(TOTAL_ENERGY)} واحد انرژی. باقی‌مانده برای نگهداری: ${fa(result.coinsLeft)} سکه و ${fa(result.energyLeft)} واحد انرژی. ذخیرهٔ هدف: دست‌کم ${fa(RESERVE.coins)} سکه و ${fa(RESERVE.energy)} انرژی.</p>
      </details>
      <details class="result-section">
        <summary>گزارش بخش‌ها <span class="result-section__meta">${esc(counts)}</span></summary>
        ${sectionReportHTML()}
      </details>
      <details class="result-section">
        <summary>پیش‌بینی من و پیامدهای واقعی</summary>
        ${predictionCompareHTML(result)}
      </details>
      <details class="result-section">
        <summary>تمرین انتقال: دروازهٔ کتابخانه</summary>
        ${transferHTML()}
      </details>
      <details class="result-section">
        <summary>مفاهیم کلیدی این مأموریت</summary>
        <p class="concept-recap">یادت باشد: سنسور داده را می‌گیرد، قانون تصمیم با آن تصمیم می‌گیرد و مدل یادگیرنده از نمونه‌ها الگو می‌آموزد؛ در این مأموریت برج مدل یادگیرنده نداشت و قانون‌ها را خودت چیدی.</p>
      </details>
      ${state.failedAttempts >= 2 ? `<details class="result-section"><summary>راهنمای مستقیم مَش ربات بعد از دو تلاش</summary>${guideHTML()}</details>` : ""}
      ${parentNoteHTML()}
    </section>`;
  }

  /* ---------- رندر اصلی ---------- */
  function render(options = {}) {
    const opts = options && typeof options === "object" ? options : {};
    stopSpeech();
    let html = "";
    if (state.phase === "intro") html = renderIntro();
    else if (state.phase === "section") html = renderSection();
    else if (state.phase === "simulator") html = renderSimulator();
    else if (state.phase === "prediction") html = renderPrediction();
    else if (state.phase === "final") html = renderFinalStage();
    else html = renderIntro();
    if (appRoot) appRoot.innerHTML = html;
    if (state.phase === "section") updateBudgetUI();
    if (state.phase === "prediction") updatePredictionConfirmState();
    updateChrome();
    preloadUpcomingMedia();
    if (opts.scroll !== false) window.scrollTo(0, 0);
    if (opts.focus !== false) {
      window.requestAnimationFrame(() => {
        const target = appRoot ? appRoot.querySelector("[data-autofocus]") : null;
        if (target) {
          target.setAttribute("tabindex", "-1");
          try {
            target.focus({ preventScroll: true });
          } catch (error) {
            try { target.focus(); } catch (ignored) { /* نادیده بگیر */ }
          }
        }
      });
    }
  }

  /* ---------- کنش‌ها ---------- */
  function startRun() {
    const prevSeed = state.runSeed;
    stopSpeech();
    state.attempt = Math.max(0, state.attempt) + 1;
    state.runSeed = freshSeed(prevSeed);
    state.started = true;
    state.step = 1;
    state.phase = "section";
    state.confirmed = {};
    state.draft = [];
    state.simIndex = 0;
    state.simPredictions = {};
    state.simLocked = {};
    state.hints = {};
    state.prediction = [];
    state.transfer = { answers: {}, submitted: false };
    state.workshop = { limitationId: "", nextStepText: "", saved: false, savedAt: null };
    state.lastResult = null;
    state.finalStep = 0;
    saveState(true);
    warmMissionMedia();
    render({ focus: true });
  }

  function toggleOption(id) {
    if (state.phase !== "section") return;
    const section = sectionById(state.step);
    const opt = optionById(section, id);
    if (!section || !opt) return;
    const set = new Set(state.draft);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    state.draft = section.options.filter((o) => set.has(o.id)).map((o) => o.id);
    saveState(false);
    const selected = set.has(id);
    const card = document.querySelector(`[data-option-id="${cssEscape(id)}"]`);
    if (card) {
      card.classList.toggle("is-selected", selected);
      card.setAttribute("aria-pressed", selected ? "true" : "false");
      const mark = card.querySelector(".option-mark");
      if (mark) mark.innerHTML = optionMarkHTML(selected);
    }
    if (section.id === 4) {
      const wrap = document.getElementById("mapWrap");
      if (wrap) wrap.innerHTML = renderMapHTML(new Set(state.draft));
    }
    updateBudgetUI();
  }

  function confirmSection() {
    if (state.phase !== "section") return;
    const section = sectionById(state.step);
    if (!section || isDraftOverBudget(section)) return;
    const ids = section.options.filter((o) => state.draft.indexOf(o.id) !== -1).map((o) => o.id);
    state.confirmed[String(section.id)] = ids;
    state.draft = [];
    if (section.id < 6) {
      state.step = section.id + 1;
      state.phase = "section";
    } else if (section.id === 6) {
      state.phase = "simulator";
      state.simIndex = 0;
      state.simPredictions = {};
    state.simLocked = {};
    } else {
      state.phase = "prediction";
      state.step = 7;
      state.prediction = [];
    }
    saveState(true);
    render({ focus: true });
  }

  function toggleSimPrediction(choiceId) {
    if (state.phase !== "simulator") return;
    const events = simEventsForLevel(state.level);
    const ev = events[clamp(state.simIndex, 0, events.length - 1)];
    if (!ev || !ev.predict || !Array.isArray(ev.predict.options)) return;
    if (state.simLocked && state.simLocked[ev.id]) return;
    const choice = ev.predict.options.find((opt) => opt.id === choiceId);
    if (!choice) return;
    state.simPredictions[ev.id] = choiceId;
    saveState(false);
    document.querySelectorAll('.option-card--sim[data-action="sim-predict"]').forEach((card) => {
      const selected = card.dataset.choiceId === choiceId;
      card.classList.toggle("is-selected", selected);
      card.setAttribute("aria-pressed", selected ? "true" : "false");
      const mark = card.querySelector(".option-mark");
      if (mark) mark.innerHTML = optionMarkHTML(selected);
    });
    const nextBtn = document.getElementById("simNextBtn");
    if (nextBtn) nextBtn.disabled = false;
    const note = document.getElementById("simNextNote");
    if (note) note.textContent = "پیش‌بینی این رویداد ثبت شد؛ با رفتن به رویداد بعدی قفل می‌شود و دیگر قابل ویرایش نیست.";
  }

  function goSim(delta) {
    if (state.phase !== "simulator") return;
    if (delta < 0) return;
    const events = simEventsForLevel(state.level);
    const current = events[clamp(state.simIndex, 0, events.length - 1)];
    if (current && !state.simPredictions[current.id]) return;
    if (current) {
      /* بعد از رفتن به رویداد بعد، پیش‌بینی همین رویداد قفل می‌شود و برگشتی وجود ندارد. */
      state.simLocked[current.id] = true;
    }
    const next = state.simIndex + 1;
    if (next >= events.length) {
      stopSpeech();
      state.phase = "section";
      state.step = 7;
      state.draft = [];
      state.simIndex = 0;
      saveState(true);
      render({ focus: true });
      return;
    }
    state.simIndex = next;
    saveState(false);
    render({ focus: true });
  }

  function togglePrediction(id) {
    if (state.phase !== "prediction") return;
    if (!predictionById(id)) return;
    const set = new Set(state.prediction);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    state.prediction = D.PREDICTIONS.filter((p) => set.has(p.id)).map((p) => p.id);
    saveState(false);
    const selected = set.has(id);
    const card = document.querySelector(`[data-pred-id="${cssEscape(id)}"]`);
    if (card) {
      card.classList.toggle("is-selected", selected);
      card.setAttribute("aria-pressed", selected ? "true" : "false");
      const mark = card.querySelector(".option-mark");
      if (mark) mark.innerHTML = optionMarkHTML(selected);
    }
    updatePredictionConfirmState();
  }

  function buildMistake(kind, sectionId, optionId, consequenceId, label, outcome) {
    return { kind, sectionId, optionId, consequenceId, label, outcome };
  }

  function evaluateRun() {
    const mistakes = [];
    const rescuedMotion = motionRescued();
    let allCorrectSelected = true;
    let anyWrongSelected = false;
    for (const section of D.SECTIONS) {
      const ids = state.confirmed[String(section.id)] || [];
      const selected = new Set(ids);
      for (const opt of section.options) {
        const isSelected = selected.has(opt.id);
        if (isSelected && !opt.correct) {
          /* حسگر حرکت با مقایسهٔ دو نشانه و آزمایش برگ/سایه بازبینی شده باشد، انتخاب زیان‌بار نیست:
             نه خطای هشدار اشتباه به او نسبت داده می‌شود و نه بخش را ناتمام می‌کند؛ فقط هزینهٔ بودجه و ذخیره دارد. */
          if (opt.id === "s3-motion" && rescuedMotion) continue;
          anyWrongSelected = true;
          mistakes.push(buildMistake("wrong", section.id, opt.id, opt.consequence, optionText(opt), outcomeText(opt)));
        } else if (!opt.correct && !isSelected) {
          continue;
        } else if (opt.correct && !isSelected) {
          allCorrectSelected = false;
          mistakes.push(buildMistake("missed", section.id, opt.id, opt.consequence, optionText(opt), outcomeText(opt)));
        }
      }
    }

    const spent = spentAll();
    const coinsLeft = Math.max(0, TOTAL_COINS - spent.coins);
    const energyLeft = Math.max(0, TOTAL_ENERGY - spent.energy);
    const reserveShort = reserveBelow(coinsLeft, energyLeft);
    if (reserveShort) {
      const belowCoins = coinsLeft < RESERVE.coins;
      const belowEnergy = energyLeft < RESERVE.energy;
      const both = belowCoins && belowEnergy;
      const label = `ذخیرهٔ نگهداری کافی نماند: ${fa(coinsLeft)} سکه و ${fa(energyLeft)} واحد انرژی باقی ماند؛ هدف دست‌کم ${fa(RESERVE.coins)} سکه و ${fa(RESERVE.energy)} انرژی بود.`;
      let outcome;
      if (state.level === 1) {
        if (both) outcome = "ذخیرهٔ نگهداری کافی نماند؛ برای تمیز‌کردن و تعمیر برج هم سکه و هم انرژی کم آمد و سنسورها کثیف و چراغ‌ها خاموش ماندند.";
        else if (belowCoins) outcome = "سکهٔ کافی برای تمیز‌کردن و تعمیر برج کنار نماند؛ سنسورها کثیف شدند و برج در باران و شلوغی درست کار نکرد.";
        else outcome = "انرژی کافی برای تمیز‌کردن سنسورها و ادامهٔ کار برج کنار نماند؛ چراغ‌ها خاموش شدند و شهروندان ربات گیج ماندند.";
      } else if (both) {
        outcome = "وقتی ذخیرهٔ نگهداری کمتر از هدف (۲ سکه و ۱ انرژی) بماند، برای تمیز‌کردن حسگرها، تعمیر برج و ادامهٔ کار سکه و انرژی کافی نمی‌ماند؛ حسگرها کثیف می‌شوند و چراغ‌ها خاموش می‌مانند.";
      } else if (belowCoins) {
        outcome = "باقی‌ماندن کمتر از ۲ سکه یعنی برای تعمیر و تمیز‌کردن برج ذخیرهٔ کافی نمانده است؛ حسگرها کثیف می‌شوند و برج در باران و شلوغی درست کار نمی‌کند.";
      } else {
        outcome = "باقی‌ماندن کمتر از ۱ واحد انرژی یعنی برج توان ادامهٔ کار و نگهداری ندارد؛ چراغ‌ها خاموش می‌شوند و شهروندان ربات سرگردان می‌مانند.";
      }
      mistakes.push(buildMistake("maintenance", 7, "maintenance", 10, label, outcome));
    }

    /* موفقیت کامل فقط با همهٔ انتخاب‌های درست، بدون هیچ انتخاب اشتباه و با ذخیرهٔ نگهداری کافی. */
    const success = allCorrectSelected && !anyWrongSelected && !reserveShort && mistakes.length === 0;
    const extra = {
      coinsLeft,
      energyLeft,
      spentCoins: spent.coins,
      spentEnergy: spent.energy,
      prediction: state.prediction.slice(),
      simPredictions: Object.assign({}, state.simPredictions),
      attempt: state.attempt,
      level: state.level,
      reserveShort,
      motionRescued: rescuedMotion,
    };
    if (S2 && S2.evaluation && typeof S2.evaluation.buildResult === "function") {
      return S2.evaluation.buildResult({
        success,
        mistakes,
        consequenceCatalog: D.CONSEQUENCES,
        successIds: computeSuccessSections(state.confirmed),
        extra,
      });
    }

    const grouped = {};
    for (const mistake of mistakes) {
      const key = String(mistake.consequenceId);
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(mistake);
    }
    const consequences = Object.keys(grouped)
      .map((key) => Number(key))
      .sort((a, b) => a - b)
      .map((cid) => ({ consequenceId: cid, mistakes: grouped[String(cid)] }));
    let chaos = "success";
    if (!success) {
      const hasDanger = consequences.some((group) => D.CONSEQUENCES[group.consequenceId] && D.CONSEQUENCES[group.consequenceId].danger);
      if (hasDanger) chaos = "danger";
      else if (mistakes.length > 1 || consequences.length > 1) chaos = "multiple";
      else chaos = "single";
    }
    return Object.assign({ success, chaos, consequences, successSections: computeSuccessSections(state.confirmed), mistakes }, extra);
  }

  function workshopFieldsForProduct() {
    const w = state.workshop || {};
    const data = D.WORKSHOP || { limitations: [] };
    const saved = w.saved && w.limitationId && w.nextStepText && w.nextStepText.trim().length >= 3;
    if (!saved) return {};
    const item = (data.limitations || []).find((entry) => entry.id === w.limitationId);
    return {
      childLimitation: item ? item.label : "",
      childNextStep: w.nextStepText.trim(),
      workshopSavedAt: w.savedAt || null,
    };
  }

  function saveProduct(completedAt) {
    const product = Object.assign({
      id: D.PRODUCT.id,
      name: D.PRODUCT.name,
      mission: D.PRODUCT.mission,
      limitation: D.PRODUCT.limitation,
      nextStep: D.PRODUCT.nextStep,
      completedAt,
      level: state.level,
    }, workshopFieldsForProduct());
    /* مسیر مشترک فصل دوم: ذخیره در کارگاه، ثبت پیشرفت/سامانهٔ شهر و شروع تایمر روزانهٔ مأموریت بعد. */
    if (S2 && S2.progress && typeof S2.progress.recordMissionSuccess === "function") {
      try {
        registerMissionMeta();
        const saved = S2.progress.recordMissionSuccess({ missionId: "m1", product, completedAt });
        return !!(saved && saved.ok);
      } catch (error) {
        return false;
      }
    }
    const list = [];
    try {
      const raw = localStorage.getItem(PRODUCTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item === "object" && typeof item.name === "string") list.push(item);
        }
      }
    } catch (error) {
      /* فهرست تازه ساخته می‌شود */
    }
    const next = [product].concat(list.filter((item) => item.id !== product.id)).slice(0, MAX_ATTEMPTS_KEPT);
    try {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(next));
      return true;
    } catch (error) {
      return false;
    }
  }

  function persistChildProduct() {
    let list = [];
    try {
      const raw = localStorage.getItem(PRODUCTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) list = parsed.filter((item) => item && typeof item === "object");
    } catch (error) {
      list = [];
    }
    const fields = workshopFieldsForProduct();
    const index = list.findIndex((item) => item.id === D.PRODUCT.id);
    if (index === -1) {
      const base = Object.assign({
        id: D.PRODUCT.id,
        name: D.PRODUCT.name,
        mission: D.PRODUCT.mission,
        limitation: D.PRODUCT.limitation,
        nextStep: D.PRODUCT.nextStep,
        completedAt: state.completedAt || new Date().toISOString(),
        level: state.level,
      }, fields);
      list = [base].concat(list).slice(0, MAX_ATTEMPTS_KEPT);
    } else {
      list[index] = Object.assign({}, list[index], fields);
    }
    try {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(list));
      return true;
    } catch (error) {
      return false;
    }
  }

  function confirmPrediction() {
    if (state.phase !== "prediction" || state.prediction.length === 0) return;
    stopSpeech();
    const result = evaluateRun();
    state.lastResult = result;
    state.finalStep = 0;
    state.phase = "final";
    if (result.success) {
      const now = new Date().toISOString();
      state.completed = true;
      state.completedAt = state.completedAt || now;
      state.failedAttempts = 0;
      state.badges = { builder: true, safety: false, uncertain: false };
      const saved = saveProduct(now);
      if (!saved) storageOk = false;
    } else {
      state.failedAttempts += 1;
    }
    saveState(true);
    render({ focus: true });
  }

  function nextFinalStep() {
    if (state.phase !== "final" || !state.lastResult) return;
    const steps = finalSteps(state.lastResult);
    state.finalStep = clamp(state.finalStep + 1, 0, steps.length - 1);
    saveState(false);
    render({ focus: true });
  }

  function chooseLevel() {
    stopSpeech();
    state.phase = "intro";
    state.started = false;
    state.step = 1;
    state.confirmed = {};
    state.draft = [];
    state.simIndex = 0;
    state.simPredictions = {};
    state.simLocked = {};
    state.hints = {};
    state.prediction = [];
    state.transfer = { answers: {}, submitted: false };
    state.workshop = { limitationId: "", nextStepText: "", saved: false, savedAt: null };
    state.lastResult = null;
    state.finalStep = 0;
    saveState(false);
    render({ focus: true });
  }

  /* ---------- راهنمای مرحله‌ای، تمرین انتقال و کارگاه ---------- */
  function advanceHint() {
    if (state.phase !== "section") return;
    const section = sectionById(state.step);
    if (!section || !section.hint) return;
    const current = clamp(parseInt(state.hints[String(section.id)], 10) || 0, 0, 3);
    const max = state.failedAttempts >= 2 ? 3 : 2;
    if (current >= max) return;
    state.hints[String(section.id)] = current + 1;
    saveState(false);
    render({ focus: false, scroll: false });
  }

  function updateTransferUI() {
    const data = D.TRANSFER;
    if (!data) return;
    const answers = state.transfer.answers || {};
    document.querySelectorAll('[data-action="transfer-answer"]').forEach((card) => {
      const qid = card.dataset.qId;
      const oid = card.dataset.optId;
      const selected = answers[qid] === oid;
      card.classList.toggle("is-selected", selected);
      card.setAttribute("aria-pressed", selected ? "true" : "false");
      card.disabled = !!state.transfer.submitted;
      const mark = card.querySelector(".option-mark");
      if (mark) mark.innerHTML = optionMarkHTML(selected);
    });
    const allAnswered = data.questions.every((q) => !!answers[q.id]);
    const btn = document.getElementById("transferSubmitBtn");
    if (btn) btn.disabled = !allAnswered || !!state.transfer.submitted;
    const note = document.getElementById("transferNote");
    if (note) note.textContent = state.transfer.submitted
      ? "پاسخ‌هایت ذخیره شد و بازخوردش را پایین می‌بینی."
      : allAnswered
        ? "همهٔ موقعیت‌ها پاسخ داده شد؛ برای دیدن بازخورد، پاسخ‌ها را ثبت کن."
        : "برای هر سه موقعیت یک پاسخ انتخاب کن.";
  }

  function answerTransfer(qId, optId) {
    if (state.transfer.submitted || !D.TRANSFER) return;
    const question = D.TRANSFER.questions.find((q) => q.id === qId);
    if (!question || !question.options.some((opt) => opt.id === optId)) return;
    state.transfer.answers[qId] = optId;
    saveState(false);
    updateTransferUI();
  }

  function submitTransfer() {
    if (!D.TRANSFER || state.transfer.submitted) return;
    const allAnswered = D.TRANSFER.questions.every((q) => !!state.transfer.answers[q.id]);
    if (!allAnswered) return;
    state.transfer.submitted = true;
    saveState(true);
    render({ focus: false, scroll: false });
    if (appRoot) {
      appRoot.querySelectorAll("details.result-section").forEach((node) => {
        const title = node.querySelector("summary");
        if (title && /تمرین انتقال/.test(title.textContent || "")) node.open = true;
      });
    }
  }

  function updateWorkshopUI() {
    const w = state.workshop || {};
    document.querySelectorAll('[data-action="workshop-limit"]').forEach((card) => {
      const selected = card.dataset.limitId === w.limitationId;
      card.classList.toggle("is-selected", selected);
      card.setAttribute("aria-pressed", selected ? "true" : "false");
      const mark = card.querySelector(".option-mark");
      if (mark) mark.innerHTML = optionMarkHTML(selected);
    });
    const saved = !!w.saved && !!w.limitationId && (w.nextStepText || "").trim().length >= 3;
    const note = document.getElementById("workshopNote");
    if (note) note.textContent = saved
      ? "انتخاب و جملهٔ تو در کارت کارگاه ذخیره شد."
      : "برای ذخیره، یک محدودیت انتخاب کن و جملهٔ کوتاهی بنویس.";
    const savedBox = document.getElementById("workshopSaved");
    if (savedBox) {
      const item = D.WORKSHOP ? D.WORKSHOP.limitations.find((entry) => entry.id === w.limitationId) : null;
      savedBox.classList.toggle("is-saved", saved);
      savedBox.innerHTML = saved
        ? `<p><b>ذخیرهٔ تو در کارت کارگاه:</b> «${esc(item ? item.label : "")}»</p><p class="workshop-saved__sentence">«${esc((w.nextStepText || "").trim())}»</p>`
        : `<p><b>ذخیرهٔ تو در کارت کارگاه:</b> هنوز ذخیره نشده است.</p>`;
    }
    const childLimit = document.getElementById("productChildLimit");
    if (childLimit) {
      const item = saved && D.WORKSHOP ? D.WORKSHOP.limitations.find((entry) => entry.id === w.limitationId) : null;
      childLimit.textContent = saved ? `«${item ? item.label : ""}»` : "هنوز خودت انتخاب نکرده‌ای و ذخیره نکرده‌ای.";
    }
    const childNext = document.getElementById("productChildNext");
    if (childNext) {
      childNext.textContent = saved ? `«${(w.nextStepText || "").trim()}»` : "هنوز جملهٔ خودت را ننوشته‌ای.";
    }
  }

  function chooseWorkshopLimit(id) {
    if (!D.WORKSHOP || !D.WORKSHOP.limitations.some((item) => item.id === id)) return;
    state.workshop.limitationId = id;
    state.workshop.saved = false;
    state.workshop.savedAt = null;
    saveState(false);
    updateWorkshopUI();
  }

  function saveWorkshop() {
    if (!D.WORKSHOP) return;
    const ta = document.getElementById("workshopNextStep");
    if (ta) state.workshop.nextStepText = ta.value.slice(0, 180);
    const limitOk = D.WORKSHOP.limitations.some((item) => item.id === state.workshop.limitationId);
    const textOk = (state.workshop.nextStepText || "").trim().length >= 3;
    if (!limitOk || !textOk) {
      state.workshop.saved = false;
      saveState(false);
      updateWorkshopUI();
      const note = document.getElementById("workshopNote");
      if (note) note.textContent = !limitOk
        ? "اول یک محدودیت واقعی برای برج انتخاب کن."
        : "جملهٔ کوتاهی بنویس (دست‌کم چند کلمه) تا در کارت کارگاه ذخیره شود.";
      return;
    }
    if (ta) ta.value = state.workshop.nextStepText.trim();
    state.workshop.nextStepText = state.workshop.nextStepText.trim();
    state.workshop.saved = true;
    state.workshop.savedAt = new Date().toISOString();
    saveState(true);
    persistChildProduct();
    updateWorkshopUI();
  }

  /* ---------- رویدادها ---------- */
  function handleClick(event) {
    const target = event.target && event.target.closest ? event.target.closest("[data-action]") : null;
    if (!target) return;
    const action = target.dataset.action;
    if (action === "start-run" || action === "restart-run") {
      startRun();
    } else if (action === "toggle-option") {
      toggleOption(target.dataset.optionId);
    } else if (action === "confirm-section") {
      confirmSection();
    } else if (action === "hint-next") {
      advanceHint();
    } else if (action === "sim-next") {
      goSim(1);
    } else if (action === "sim-predict") {
      toggleSimPrediction(target.dataset.choiceId);
    } else if (action === "toggle-prediction") {
      togglePrediction(target.dataset.predId);
    } else if (action === "confirm-prediction") {
      confirmPrediction();
    } else if (action === "final-next") {
      nextFinalStep();
    } else if (action === "choose-level") {
      chooseLevel();
    } else if (action === "transfer-answer") {
      answerTransfer(target.dataset.qId, target.dataset.optId);
    } else if (action === "submit-transfer") {
      submitTransfer();
    } else if (action === "workshop-limit") {
      chooseWorkshopLimit(target.dataset.limitId);
    } else if (action === "save-workshop") {
      saveWorkshop();
    } else if (action === "speak") {
      speakCurrent();
    }
  }

  function handleInput(event) {
    const target = event.target;
    if (!target || target.id !== "workshopNextStep") return;
    state.workshop.nextStepText = target.value.slice(0, 180);
    if (state.workshop.saved) {
      state.workshop.saved = false;
      state.workshop.savedAt = null;
      updateWorkshopUI();
    }
    saveState(false);
  }

  function handleChange(event) {
    const target = event.target;
    if (!target || target.name !== "mission-level") return;
    const next = target.value === "2" ? 2 : 1;
    if (next === state.level) return;
    state.level = next;
    saveState(false);
    document.querySelectorAll(".level-option").forEach((label) => {
      const input = label.querySelector('input[name="mission-level"]');
      label.classList.toggle("is-picked", !!(input && input.checked));
    });
  }

  function handleKeydown(event) {
    if (event.key === "Escape" && speechActive) stopSpeech();
  }

  function handleOnlineChange() {
    updateChrome();
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    try {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    } catch (error) {
      /* نادیده بگیر */
    }
  }

  function warmAllMissionMedia() {
    if (!S2 || !S2.media || typeof S2.media.warm !== "function") return;
    if (navigator.onLine === false) return;
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn && (conn.saveData === true || /(^|-)2g$/.test(String(conn.effectiveType || "")))) return;
    window.setTimeout(() => {
      try {
        const pending = S2.media.warm("m1");
        if (pending && typeof pending.catch === "function") pending.catch(() => {});
      } catch (error) {
        /* گرم‌کردن کش رسانه اختیاری است */
      }
    }, 1400);
  }

  function boot() {
    registerMissionMeta();
    document.addEventListener("click", handleClick);
    document.addEventListener("change", handleChange);
    document.addEventListener("input", handleInput);
    document.addEventListener("keydown", handleKeydown);
    window.addEventListener("online", handleOnlineChange);
    window.addEventListener("offline", handleOnlineChange);
    updateVersionDisplays();
    syncVersionFromNetwork();
    updateChrome();
    render({ focus: false, scroll: false });
    registerServiceWorker();
    if (state.started && state.phase !== "intro") warmMissionMedia();
    warmAllMissionMedia();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
