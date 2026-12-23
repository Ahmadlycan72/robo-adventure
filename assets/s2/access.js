/* ============================================================
   دسترسی فصل دوم — قفل پیشرفت، تایمر روزانه و قفل خرید (جدا از فصل اول)
   در نسخهٔ آزمایشی فروش واقعی فعال نیست و هیچ پرداخت یا قفل جعلی وجود ندارد.
   فعال‌سازی فروش فقط با سیاست «server-verified» و بررسی سمت سرور ممکن است.
   ============================================================ */
(function (global) {
  "use strict";

  const TIMER_KEY = "robo:s2:daily-timer:v1";
  const TIMER_HOURS = 24;
  const DEFAULT_POLICY = {
    progressionEnabled: true,
    dailyTimerEnabled: true,
    /* "off": فروش خاموش؛ "server-verified": قفل خرید فقط با تصمیم سرور */
    salesMode: "off",
    serverSalesReady: false,
    freeMissionMax: 1,
    entitlements: [],
  };
  let override = {};

  const fa = (value = "") => String(value).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
  const pad2 = (n) => (n < 10 ? "0" + n : String(n));

  function clonePolicy(source) {
    return {
      progressionEnabled: source.progressionEnabled !== false,
      dailyTimerEnabled: source.dailyTimerEnabled !== false,
      salesMode: source.salesMode === "server-verified" ? "server-verified" : "off",
      serverSalesReady: source.serverSalesReady === true,
      freeMissionMax: Math.max(0, parseInt(source.freeMissionMax, 10) || 0),
      entitlements: Array.isArray(source.entitlements) ? source.entitlements.filter((x) => typeof x === "string") : [],
    };
  }

  function policy() {
    return clonePolicy(Object.assign({}, DEFAULT_POLICY, override));
  }

  function configure(patch) {
    if (!patch || typeof patch !== "object") return policy();
    override = Object.assign({}, override, patch);
    return policy();
  }

  function resetPolicy() {
    override = {};
    return policy();
  }

  function readDailyTimer() {
    try {
      if (!global.localStorage) return null;
      const raw = global.localStorage.getItem(TIMER_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      if (typeof parsed.nextMissionId !== "string") return null;
      const unlockAt = Number(parsed.unlockAt);
      const startedAt = Number(parsed.startedAt);
      if (!Number.isFinite(unlockAt) || !Number.isFinite(startedAt)) return null;
      return {
        missionId: typeof parsed.missionId === "string" ? parsed.missionId : "",
        nextMissionId: parsed.nextMissionId,
        startedAt,
        unlockAt,
      };
    } catch (error) {
      return null;
    }
  }

  function writeDailyTimer(timer) {
    try {
      if (global.localStorage) global.localStorage.setItem(TIMER_KEY, JSON.stringify(timer));
    } catch (error) {
      /* ذخیرهٔ تایمر ممکن نشد */
    }
  }

  function startDailyTimer(fromMissionId, nextMissionId, durationMs) {
    if (typeof nextMissionId !== "string" || !nextMissionId) return null;
    const now = Date.now();
    const duration = Number.isFinite(durationMs) && durationMs > 0 ? durationMs : TIMER_HOURS * 3600 * 1000;
    const timer = {
      missionId: typeof fromMissionId === "string" ? fromMissionId : "",
      nextMissionId,
      startedAt: now,
      unlockAt: now + duration,
    };
    writeDailyTimer(timer);
    return timer;
  }

  function activeDailyTimer(now) {
    const timer = readDailyTimer();
    const stamp = Number.isFinite(now) ? now : Date.now();
    if (!timer || timer.unlockAt <= stamp) return null;
    return timer;
  }

  function timerRemaining(now) {
    const timer = activeDailyTimer(now);
    return timer ? Math.max(0, timer.unlockAt - (Number.isFinite(now) ? now : Date.now())) : 0;
  }

  function clearDailyTimer() {
    try {
      if (global.localStorage) global.localStorage.removeItem(TIMER_KEY);
    } catch (error) {
      /* نادیده بگیر */
    }
  }

  function formatCountdown(ms) {
    const total = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    return fa(pad2(hours) + ":" + pad2(minutes) + ":" + pad2(seconds));
  }

  function completedIds(progress) {
    const engine = global.RoboSeason2;
    if (engine && engine.progress && typeof engine.progress.completedIds === "function") {
      return engine.progress.completedIds(progress);
    }
    return [];
  }

  function missionsList() {
    const engine = global.RoboSeason2;
    return engine && engine.missions && typeof engine.missions.list === "function" ? engine.missions.list() : [];
  }

  function salesStatus(p) {
    const pol = p || policy();
    const active = pol.salesMode === "server-verified" && pol.serverSalesReady === true;
    let message;
    if (active) {
      message = "قفل خرید آزمایشی فعال است؛ فقط برای بررسی سیاست و بدون پرداخت واقعی. فروش واقعی همچنان نیازمند بررسی سمت سرور است.";
    } else if (pol.salesMode === "server-verified") {
      message = "حالت فروش انتخاب شده اما بررسی سمت سرور آماده نیست؛ خرید و قفل خرید فعال نیست.";
    } else {
      message = "فروش فصل دوم فعال نیست و هیچ پرداخت یا قفل جعلی وجود ندارد؛ فعال‌سازی فروش نیازمند بررسی سمت سرور است.";
    }
    return { active, salesMode: pol.salesMode, serverSalesReady: pol.serverSalesReady, message };
  }

  function missionStatus(missionId, options) {
    const opts = options && typeof options === "object" ? options : {};
    const engine = global.RoboSeason2;
    const mission = engine && engine.missions ? engine.missions.get(missionId) : null;
    if (!mission) return null;
    const pol = policy();
    const progress = opts.progress || (engine && engine.progress ? engine.progress.get() : { completed: {} });
    const done = completedIds(progress);
    const previous = missionsList().find((item) => item.order === mission.order - 1) || null;
    const built = mission.built === true;
    const previousDone = !previous || done.indexOf(previous.id) !== -1;
    const progressionLocked = pol.progressionEnabled && !previousDone;
    const timer = activeDailyTimer(opts.now);
    const timerLocked = pol.dailyTimerEnabled && !!timer && timer.nextMissionId === missionId;
    const purchaseGateActive = pol.salesMode === "server-verified" && pol.serverSalesReady === true;
    const requiresPurchase = purchaseGateActive && mission.order > pol.freeMissionMax;
    const hasEntitlement = pol.entitlements.indexOf(missionId) !== -1 || pol.entitlements.indexOf("all") !== -1;
    const purchaseLocked = requiresPurchase && !hasEntitlement;
    const unlocked = built && !progressionLocked && !timerLocked && !purchaseLocked;
    const reasons = [];
    if (!built) reasons.push("در ساخت");
    if (progressionLocked) reasons.push(previous ? "پیش‌نیاز: مأموریت «" + previous.title + "» کامل نشده است" : "پیش‌نیاز کامل نشده است");
    if (timerLocked) reasons.push("تایمر روزانهٔ فصل دوم فعال است");
    if (purchaseLocked) reasons.push("قفل خرید (نیازمند بررسی سمت سرور)");
    return {
      missionId,
      order: mission.order,
      title: mission.title,
      built,
      unlocked,
      completed: done.indexOf(missionId) !== -1,
      previousMissionId: previous ? previous.id : null,
      previousDone,
      progressionEnabled: pol.progressionEnabled,
      progressionLocked,
      timerEnabled: pol.dailyTimerEnabled,
      timerLocked,
      activeTimer: timer,
      purchaseGateActive,
      requiresPurchase,
      hasEntitlement,
      purchaseLocked,
      reasons,
    };
  }

  function allStatuses(options) {
    return missionsList().map((mission) => missionStatus(mission.id, options));
  }

  global.RoboSeason2Access = {
    timerKey: TIMER_KEY,
    defaultPolicy: DEFAULT_POLICY,
    policy,
    configure,
    resetPolicy,
    readDailyTimer,
    activeDailyTimer,
    timerRemaining,
    startDailyTimer,
    clearDailyTimer,
    formatCountdown,
    salesStatus,
    missionStatus,
    allStatuses,
  };
})(window);
