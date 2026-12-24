import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const sizeOf = (rel) => fs.statSync(path.join(ROOT, rel)).size;
const walk = (dir, out = []) => {
  for (const name of fs.readdirSync(path.join(ROOT, dir))) {
    const rel = path.join(dir, name).replaceAll("\\", "/");
    const stat = fs.statSync(path.join(ROOT, rel));
    if (stat.isDirectory()) walk(rel, out);
    else out.push(rel);
  }
  return out;
};

const uiFiles = [
  "index.html",
  "mission1.html",
  "manifest.webmanifest",
  "assets/app.js",
  "assets/mission1.js",
  "assets/mission1-data.js",
  "assets/access.js",
  "assets/s2/access.js",
  "assets/s2/engine.js",
];

test("child-facing UI has no trial/review wording", () => {
  const forbidden = /نسخه[ٔ\s]*آزمایشی|نسخه آزمایشی|نهایی نیست|بررسی نسخه|آزمایشی/;
  for (const file of uiFiles) {
    if (file.endsWith(".webmanifest")) {
      const data = JSON.parse(read(file));
      const text = Object.values(data).filter((value) => typeof value === "string").join(" ");
      assert.doesNotMatch(text, forbidden, `${file} should not expose trial wording`);
    } else {
      assert.doesNotMatch(read(file), forbidden, `${file} should not expose trial wording`);
    }
  }
  assert.doesNotMatch(read("assets/app.js"), /s2-access-panel|s2AccessPanelHTML/);
});

test("chapter 2 roadmap keeps missions 2..7 clean and upcoming", () => {
  const app = read("assets/app.js");
  const engine = read("assets/s2/engine.js");
  const road = app.slice(app.indexOf("function s2RoadmapHTML"), app.indexOf("function s2ExhibitionSlotsHTML"));
  assert.match(road, /is-upcoming/);
  assert.match(road, /به‌زودی/);
  assert.doesNotMatch(road, /🔒|قفل خرید|در ساخت|جعلی/);
  assert.match(engine, /mission content for 2\.\.7 is not part of this package/);
  const home = app.slice(app.indexOf("function renderHome()"), app.indexOf("function readMission1State()"));
  assert.equal((home.match(/class="season-banner season-banner--s[12]/g) || []).length, 2, "home page must keep exactly two season banners");
});

test("chapter 1 access keeps free episodes, stepwise path, timer and disabled purchase lock", () => {
  const app = read("assets/app.js");
  const access = read("assets/access.js");
  assert.match(access, /var FREE_EPISODE_MAX = 999/);
  assert.match(access, /var PURCHASE_LOCK_TEXT = "با خرید فصل باز می‌شود"/);
  assert.doesNotMatch(app, /checkout|stripe|paypal|درگاه پرداخت/i);
  assert.match(access, /localStorage\.getItem\(SEASON_ACCESS_KEY\) === "1"/);
  assert.doesNotMatch(app, /setItem\([^)]*season-access/i);
  assert.match(app, /if \(number <= 2\) return true;/);
  assert.match(app, /function sequentialFrontier\(\)/);
  assert.match(app, /if \(state\.reviewMode\) return \{ locked: false, reason: "review-mode"/);
  assert.match(app, /if \(isPurchaseLocked\(episode\)\) return \{ locked: true, reason: "purchase"/);
  assert.match(app, /saved-progress/);
  assert.match(app, /progressNoticeHTML/);
  assert.match(app, /مرور از پیشرفت قبلی/);
  assert.match(app, /تایمر روزانه/);
  assert.match(app, /قسمت‌های ۱ و ۲ رایگان‌اند/);
});

test("key images have loading states, fixed frames and smart preloading", () => {
  const mediaJs = read("assets/media.js");
  const mediaCss = read("assets/media.css");
  const app = read("assets/app.js");
  const mission = read("assets/mission1.js");
  const engine = read("assets/s2/engine.js");
  for (const src of [app, mission, engine]) assert.match(src, /media-loader/);
  assert.match(mediaJs, /RoboMedia/);
  assert.match(mediaJs, /data-media-retry/);
  assert.match(mediaJs, /preloadWhenIdle/);
  assert.match(mediaJs, /saveData/);
  assert.match(mediaJs, /2g/);
  assert.match(mediaCss, /aspect-ratio: 16 \/ 9/);
  assert.match(mediaCss, /\.media-spinner/);
  assert.match(mediaCss, /\.media-frame\.is-loaded/);
  assert.match(mediaCss, /\.media-error/);
  assert.match(app, /fetchpriority="high"/);
  assert.match(app, /mediaPreload\(\[/);
  assert.match(mission, /function nextMediaURLs/);
  assert.match(mission, /preloadUpcomingMedia/);
  assert.match(mission, /state\.simIndex \+ 1 < events\.length/);
  const images = walk("assets/s2").filter((file) => file.endsWith(".webp"));
  const total = images.reduce((sum, file) => sum + sizeOf(file), 0);
  assert.ok(total < 11 * 1024 * 1024, `chapter 2 images should stay lightweight, got ${total} bytes`);
  for (const file of ["assets/s2/mission1-step1-problem-user.webp", "assets/s2/mission1-step2-data-sensors.webp", "assets/s2/mission1-step6-testing-fixing.webp", "assets/s2/mission1-step7-presentation-maintenance.webp", "assets/s2/season2-home-city-map.webp"]) {
    assert.ok(sizeOf(file) < 450 * 1024, `${file} should stay under 450 KiB`);
  }
});

test("mission 1 keeps seven sections, 22 coins, 14 energy and testable neutral simulator", () => {
  const sandbox = { window: {} };
  vm.runInNewContext(read("assets/mission1-data.js"), sandbox);
  const d = sandbox.window.ROBO_M1_DATA;
  assert.equal(d.SECTIONS.length, 7);
  assert.equal(d.TOTALS.coins, 22);
  assert.equal(d.TOTALS.energy, 14);
  assert.equal(d.SIM_EVENTS.filter((event) => event.minLevel <= 1).length, 7);
  assert.equal(d.PRODUCT.id, "m1");
  const mission = read("assets/mission1.js");
  assert.match(mission, /data-action="confirm-section"/);
  assert.match(mission, /confirm-prediction/);
  assert.doesNotMatch(mission.slice(mission.indexOf("function optionsGridHTML"), mission.indexOf("function renderMapHTML")), /درست|غلط|correct/);
});

test("book frame uses real image ratio metadata and a non-black media frame", () => {
  for (const file of walk("data").filter((name) => /episode-\d+\.json$/.test(name))) {
    const data = JSON.parse(read(file));
    for (const page of data.pages || []) {
      assert.ok(Number(page.imageWidth) > 0 && Number(page.imageHeight) > 0, `${file} page ${page.page} needs image dimensions`);
    }
  }
  const app = read("assets/app.js");
  const css = read("assets/styles.css") + "\n" + read("assets/media.css");
  assert.match(app, /class="book-media media-frame is-loading"/);
  assert.match(app, /page\.imageWidth/);
  assert.match(css, /\.book-media > \.book-img/);
  assert.match(css, /\.book-media\.is-loaded > \.book-img/);
  assert.doesNotMatch(css, /\.book-img\s*\{[^}]*background:\s*#07061a/s);
});

test("mobile bottom dock clears content and respects safe-area", () => {
  const css = read("assets/styles.css");
  assert.match(css, /scroll-padding-bottom:\s*calc\(150px \+ env\(safe-area-inset-bottom/);
  assert.match(css, /padding:\s*22px max\(20px,[^;]+calc\(190px \+ env\(safe-area-inset-bottom/);
  assert.match(css, /padding:\s*16px max\(16px,[^;]+calc\(206px \+ env\(safe-area-inset-bottom/);
  assert.match(css, /bottom:\s*calc\(14px \+ env\(safe-area-inset-bottom/);
  assert.match(css, /body::after\s*\{/);
});

test("mission 1 options are balanced, plausible and hide the answer key", () => {
  const sandbox = { window: {} };
  vm.runInNewContext(read("assets/mission1-data.js"), sandbox);
  const d = sandbox.window.ROBO_M1_DATA;
  assert.equal(d.SECTIONS.length, 7);
  assert.equal(d.RESERVE.coins, 2);
  assert.equal(d.RESERVE.energy, 1);
  const banned = /(فروش|پنهان‌کردن|سرزنش|نادیده گرفتن|بی‌خیال|هرگز|هیچ|همیشه|کاملاً|قطعاً|صددرصد|صد درصد|حتماً|مطلق)/;
  let correctCoins = 0;
  let correctEnergy = 0;
  let optionCount = 0;
  for (const section of d.SECTIONS) {
    assert.equal(section.options.length, 6, `section ${section.id} must keep 6 options`);
    assert.equal(section.options.filter((opt) => opt.correct).length, 3, `section ${section.id} must keep 3 correct options`);
    assert.equal(section.options.filter((opt) => !opt.correct).length, 3, `section ${section.id} must keep 3 plausible wrong options`);
    for (const opt of section.options) {
      if (opt.correct) {
        assert.ok(opt.help, `${opt.id} correct option needs help text`);
        correctCoins += opt.cost[0];
        correctEnergy += opt.cost[1];
      } else {
        assert.ok(!opt.help, `${opt.id} wrong option should not ship answer help`);
      }
    }
    for (const level of [1, 2]) {
      const lengths = [];
      const correctLengths = [];
      const wrongLengths = [];
      for (const opt of section.options) {
        assert.equal(opt.texts[level].length, 2, `${opt.id} needs two text variants`);
        if (opt.correct) {
          assert.ok(opt.help && opt.help[level], `${opt.id} correct option needs help text`);
        } else {
          wrongLengths.push(...opt.texts[level].map((text) => text.length));
        }
        for (const text of opt.texts[level]) {
          lengths.push(text.length);
          if (opt.correct) correctLengths.push(text.length);
          assert.doesNotMatch(text, banned, `${opt.id} option text should avoid obvious cue words`);
        }
        assert.ok(opt.outcome && opt.outcome[level], `${opt.id} needs outcome text`);
        if (section.id === 2) assert.ok(opt.info && opt.info.length > 15, `${opt.id} sensor card needs neutral strength/weakness info`);
      }
      assert.ok(Math.max(...lengths) - Math.min(...lengths) <= 22, `section ${section.id} level ${level} option lengths should stay balanced`);
      const corrAvg = correctLengths.reduce((a, b) => a + b, 0) / correctLengths.length;
      const wrongAvg = wrongLengths.reduce((a, b) => a + b, 0) / wrongLengths.length;
      assert.ok(Math.abs(corrAvg - wrongAvg) <= 8, `section ${section.id} level ${level} correct/wrong average length should stay close`);
    }
    assert.ok(section.hint && section.hint.think && section.hint.limited && section.hint.direct, `section ${section.id} needs 3-step hints`);
    assert.doesNotMatch(section.hint.direct, /c[0-9]-|s[0-9]-|r[0-9]-|m[0-9]-|p[0-9]-|t[0-9]-|d[0-9]-/, "direct hint must not name option ids");
    assert.doesNotMatch(section.hint.think + section.hint.limited, /درست است|غلط است|گزینهٔ درست/, "mid-mission hints must not reveal correctness");
    optionCount += section.options.length;
  }
  assert.equal(optionCount, 42);
  assert.equal(d.TOTALS.coins - correctCoins, d.RESERVE.coins, "correct path must leave the 2-coin maintenance reserve");
  assert.equal(d.TOTALS.energy - correctEnergy, d.RESERVE.energy, "correct path must leave the 1-energy maintenance reserve");
  for (const ev of d.SIM_EVENTS) {
    assert.ok(ev.predict && ev.predict.question && ev.predict.options.length === 3, `${ev.id} needs a neutral prediction before moving on`);
    assert.ok(ev.predict.options.some((opt) => opt.tag === "safe"), `${ev.id} needs a safe prediction option`);
    for (const opt of ev.predict.options) assert.ok(opt.id && opt.tag && opt.label && opt.label.length > 10);
  }
  assert.ok(d.GLOSSARY.some((g) => g.term === "حریم خصوصی") && d.GLOSSARY.some((g) => g.term === "حالت امن موقت") && d.GLOSSARY.some((g) => g.term === "کالیبراسیون"));
  assert.ok(d.GLOSSARY.some((g) => /خطای معمولی/.test(g.term)) && d.GLOSSARY.some((g) => /هشدار اشتباه/.test(g.term)) && d.GLOSSARY.some((g) => /خطر دیده‌نشده/.test(g.term)) && d.GLOSSARY.some((g) => /سوگیری/.test(g.term)));
  assert.equal(d.TRANSFER.questions.length, 3);
  for (const q of d.TRANSFER.questions) {
    assert.equal(q.options.length, 3);
    assert.equal(q.options.filter((opt) => opt.ok).length, 1);
  }
  assert.ok(d.WORKSHOP.limitations.length >= 3 && d.WORKSHOP.nextStepPrompt);
  assert.ok(d.MISSION_MEDIA.includes("assets/s2/scene-rain-alert.webp"));
  assert.ok(!d.MISSION_MEDIA.includes("assets/s2/scene-awake.webp"), "bright scene must not be used as a failure image");
  const dataText = read("assets/mission1-data.js");
  assert.doesNotMatch(dataText, /♿|🚶|🧍/u, "human wheelchair/pedestrian pictograms must be replaced with robot symbols");
  assert.match(dataText, /"icon": "🤖"/);
});

test("mission 1 logic keeps hidden answers, stepwise hints, fair motion rescue, reserve, grades and transfer", () => {
  const mission = read("assets/mission1.js");
  const data = read("assets/mission1-data.js");
  const engine = read("assets/s2/engine.js");
  const app = read("assets/app.js");
  assert.match(mission, /function sectionGuideHTML/);
  assert.match(mission, /const directAllowed = state\.failedAttempts >= 2/);
  assert.match(mission, /function motionRescued/);
  assert.match(mission, /function motionRescuedFrom/);
  assert.match(mission, /const motionReviewed = section\.id === 2 && selected\.has\("s3-motion"\) && motionRescuedFrom\(state\.confirmed\)/);
  assert.match(mission, /section\.id === 2 && opt\.id === "s3-motion" && rescuedMotion/);
  assert.ok(
    mission.indexOf('if (opt.id === "s3-motion" && rescuedMotion) continue;') > -1 &&
      mission.indexOf('if (opt.id === "s3-motion" && rescuedMotion) continue;') <
        mission.indexOf("anyWrongSelected = true;", mission.indexOf("function evaluateRun")),
    "reviewed motion must be skipped before anyWrongSelected is set"
  );
  assert.match(mission, /info\.unreviewedMotion/);
  assert.match(mission, /const maintenanceOnly = !!/);
  assert.match(mission, /ذخیرهٔ نگهداری کم ماند/);
  assert.match(mission, /if \(motionUnreviewed\) return alarm/);
  assert.match(mission, /if \(setup\.motionReviewed\) return safe/);
  assert.match(mission, /const success = allCorrectSelected && !anyWrongSelected && !reserveShort && mistakes\.length === 0/);
  assert.match(mission, /const reserveShort = reserveBelow\(coinsLeft, energyLeft\)/);
  assert.match(mission, /label: "کامل"/);
  assert.match(mission, /label: "نیمه‌کامل"/);
  assert.match(mission, /label: "نیازمند اصلاح"/);
  assert.match(mission, /const semi = completeCount >= 5;/);
  assert.match(mission, /درجهٔ شهر: نیمه‌روشن \/ ناتمام/);
  assert.match(mission, /درجهٔ شهر: آشفته \/ خاموش/);
  assert.match(mission, /scene-rain-alert\.webp/);
  assert.doesNotMatch(mission, /sim-prev/);
  assert.match(mission, /state\.simLocked\[current\.id\] = true/);
  assert.match(mission, /function simEventActual/);
  assert.match(mission, /function simSetupFromSelections/);
  assert.match(mission, /simPredictions: Object\.assign\(\{\}, state\.simPredictions\)/);
  assert.match(mission, /پیش‌بینی شبیه‌ساز ذخیره نشده بود؛ مقایسه‌ای هم انجام نمی‌شود/);
  assert.match(mission, /grade\.grade === "semi" \? "semi" : "chaos"/);
  assert.match(mission, /function transferHTML/);
  assert.match(mission, /function workshopHTML/);
  assert.match(mission, /childLimitation/);
  assert.match(mission, /childNextStep/);
  assert.match(mission, /function simPredictionCompareHTML/);
  assert.match(mission, /function toggleSimPrediction/);
  assert.match(mission, /state\.phase !== "simulator"/);
  assert.match(mission, /data-action="sim-predict"/);
  assert.match(mission, /speechSynthesis/);
  assert.match(mission, /خواندن با قابلیت مرورگر/);
  assert.match(mission, /مدل یادگیرنده/);
  assert.match(mission, /برج مدل یادگیرنده ندارد/);
  assert.match(mission, /بازهٔ کلی هزینهٔ هفت بخش/);
  assert.match(mission, /ذخیرهٔ نگهداری/);
  assert.doesNotMatch(mission + data + engine, /هر سه انتخاب درست|۳ گزینهٔ درست|سه گزینهٔ درست|۳ درست و ۳ غلط/);
  assert.doesNotMatch(data, /برج از اشتباه‌های واقعی یاد می‌گیرد/);
  assert.match(data, /برج از روی گزارش اشتباه‌ها اصلاح می‌شود/);
  assert.doesNotMatch(mission.slice(mission.indexOf("function optionsGridHTML"), mission.indexOf("function renderMapHTML")), /درست|غلط|correct/);
  assert.match(app, /const safety = false;/);
  assert.match(app, /const uncertain = false;/);
  assert.match(app, /در مسیر ساخت شهر/);
  assert.match(app, /نمایشگاه پایانی تا کامل‌شدن همهٔ مأموریت‌های فصل باز نمی‌شود/);
  assert.match(app, /محدودیت انتخابی کودک/);
  assert.match(app, /قدم بعدی به زبان کودک/);
  assert.match(mission, /function playAudioQueue/);
  assert.match(mission, /function audioQueueForPhase/);
  assert.match(mission, /ROBO_M1_AUDIO/);
  assert.match(mission, /resultListenHTML/);
  assert.match(mission, /result-section/);
  assert.match(mission, /parent-area/);
  assert.match(app, /APP_VERSION = "0\.3\.5"/);
  assert.match(app, /APP_BUILD = "2026-12-24"/);
  assert.match(app, /APP_BUILD_ID = "20261224-06"/);
  const versionInfo = JSON.parse(read("version.json"));
  assert.equal(versionInfo.version, "0.3.5");
  assert.equal(versionInfo.buildId, "20261224-06");
  assert.equal(versionInfo.build, "2026-12-24");
  assert.match(versionInfo.commit, /^[0-9a-f]{7,40}$/);
  const shortCommit = versionInfo.commit.slice(0, 7);
  assert.match(app, new RegExp(`APP_COMMIT = "${shortCommit}"`));
  assert.match(app, /window\.ROBO_APP_COMMIT/);
  assert.match(app, /کامیت \$\{commit\}/);
  assert.match(app, /data-app-version/);
  assert.match(mission, new RegExp(`APP_COMMIT = "${shortCommit}"`));
  assert.match(mission, /window\.ROBO_APP_COMMIT = APP_COMMIT/);
  assert.match(mission, /function syncVersionFromNetwork/);
  assert.match(mission, /parent-note__version/);
  assert.match(mission, /کامیت \$\{commit\}/);
  assert.match(read("index.html"), /fetch\("version\.json\?ts="/);
  assert.match(mission, /result-summary-card/);
  assert.match(mission, /<summary>شهر چه شد و چرا؟<\/summary>/);
  assert.match(mission, /<summary>بودجه و مصرف این تلاش<\/summary>/);
  assert.match(mission, /<summary>مفاهیم کلیدی این مأموریت<\/summary>/);
  assert.doesNotMatch(mission.slice(mission.indexOf("function renderSuccess"), mission.indexOf("function chaosInfo")), /<details class="result-section"[^>]*open/);
  assert.match(mission.slice(mission.indexOf("function renderFinalStage")), /result-summary-card/);
  assert.match(app, /review\.storageKey/);
  assert.match(app, /حالت بررسی \/ مهمان/);
  assert.match(mission, /index\.html\?review=0#\/season\/2/);
  assert.match(mission, /بازگشت به پیشرفت واقعی/);
  assert.match(read("mission1.html"), new RegExp(`نسخهٔ ۰\\.۳\\.۵ · ساخت ۲۰۲۶-۱۲-۲۴ · شناسهٔ ساخت ۲۰۲۶۱۲۲۴-۰۶ · کامیت ${shortCommit}`));
  assert.match(read("mission1.html"), /data-app-version/);
  assert.match(read("mission1.html"), /fetch\("version\.json\?ts="/);
  assert.match(read("sw.js"), /robo-trial-shell-v13/);
  assert.match(read("sw.js"), /robo-trial-content-v13/);
  assert.match(read("sw.js"), /robo-trial-media-v13/);
  assert.match(read("sw.js"), /version: "0\.3\.5"/);
  assert.match(read("sw.js"), /buildId: "20261224-06"/);
  assert.match(read("sw.js"), new RegExp(`commit: "${shortCommit}"`));
  assert.match(read("sw.js"), /cache\.match\(request\)/);
  assert.match(read("sw.js"), /\.\/assets\/app\.js\?v=68/);
  assert.match(read("sw.js"), /\.\/assets\/mission1\.js\?v=12/);
  assert.match(read("sw.js"), /\.\/assets\/mission1\.css\?v=12/);
  assert.match(read("sw.js"), /\.\/assets\/mission1-data\.js\?v=9/);
  assert.match(read("sw.js"), /\.\/assets\/s2\/engine\.js\?v=9/);
  assert.match(read("assets/s2/engine.js"), /mediaCache: "robo-trial-media-v13"/);
  assert.match(read("assets/mission1.css"), /\.avatar\.avatar--mash\s*\{[^}]*height: 72px/);
  /* همهٔ تصاویر مأموریت ۱ و پایان‌ها از اولین نصب پیش‌کش می‌شوند تا آفلاین بعد از بارگذاری اول کامل باشد. */
  {
    const swText = read("sw.js");
    const shellStart = swText.indexOf("const SHELL");
    const shellBlock = swText.slice(shellStart, swText.indexOf("];", shellStart) + 2);
    const shellEntries = [...shellBlock.matchAll(/"\.\/([^"]+)"/g)].map((m) => m[1]);
    const shellNoQuery = new Set(shellEntries.map((entry) => entry.split("?")[0]));
    const dataBox = { window: {} };
    vm.runInNewContext(read("assets/mission1-data.js"), dataBox);
    const missionMedia = dataBox.window.ROBO_M1_DATA.MISSION_MEDIA;
    for (const media of missionMedia) {
      assert.ok(shellNoQuery.has(media), `SHELL must precache ${media} for offline mission 1`);
      assert.ok(fs.existsSync(path.join(ROOT, media)), `missing mission media file ${media}`);
    }
    for (const required of [
      "assets/s2/mission1-step1-problem-user.webp",
      "assets/s2/mission1-step2-data-sensors.webp",
      "assets/s2/mission1-step3-logic-model.webp",
      "assets/s2/scene-awake.webp",
      "assets/s2/consequences/consequence-12.webp",
      "assets/s2/success/success-05.webp",
      "assets/s2/event-heavy-rain.webp",
      "assets/icons/icon-maskable-512.png",
    ]) {
      assert.ok(shellNoQuery.has(required), `SHELL missing offline asset ${required}`);
    }
    for (const entry of shellEntries) {
      if (entry === "./" || entry === ".") continue;
      assert.ok(fs.existsSync(path.join(ROOT, entry.split("?")[0])), `SHELL entry does not exist: ${entry}`);
    }
  }
  /* شبیه‌ساز و نقشه دیگر روکش تخت باران/مه/قرص ربات ندارند؛ آب‌وهوا در تصویر اختصاصی رویداد حل شده است. */
  assert.doesNotMatch(mission, /simOverlayHTML|sim-weather|sim-rain|sim-fog|sim-crowd|map-weather|map-rain|map-fog/);
  assert.doesNotMatch(read("assets/mission1.css"), /\.sim-rain|\.sim-fog|\.sim-crowd|\.sim-weather|\.map-rain|\.map-fog|\.map-weather|simRain/);
  const simSandbox = { window: {} };
  vm.runInNewContext(read("assets/mission1-data.js"), simSandbox);
  const simData = simSandbox.window.ROBO_M1_DATA;
  const byId = Object.fromEntries(simData.SIM_EVENTS.map((ev) => [ev.id, ev]));
  assert.equal(byId.heavyRain.img, "assets/s2/event-heavy-rain.webp");
  assert.equal(byId.rainLeaves.img, "assets/s2/event-rain-leaves.webp");
  assert.equal(byId.fogCrowd.img, "assets/s2/event-fog-crowd.webp");
  assert.equal(byId.rainFogCrowd.img, "assets/s2/event-rain-fog-crowd.webp");
  for (const ev of simData.SIM_EVENTS) assert.equal(ev.overlays.length, 0);
  for (const img of ["event-heavy-rain.webp", "event-rain-leaves.webp", "event-fog-crowd.webp", "event-rain-fog-crowd.webp"]) {
    assert.ok(fs.existsSync(path.join(ROOT, "assets/s2", img)), `missing weather scene ${img}`);
    assert.ok(sizeOf(`assets/s2/${img}`) > 60000, `weather scene too small ${img}`);
    assert.ok(simData.MISSION_MEDIA.includes(`assets/s2/${img}`), `MISSION_MEDIA missing ${img}`);
  }
  /* متن موفقیت بخش ۲ با سنسور حرکت اضافه با گزارش یکی است. */
  assert.match(mission, /successNotes\[2\] = "سه انتخاب لازم این بخش کامل‌اند/);
  assert.match(mission, /successFixedNotes\[2\] = /);
  assert.match(mission, /فقط هزینهٔ بودجه و ذخیره/);
  assert.match(read("assets/s2/engine.js"), /opts\.successNotes && opts\.successNotes\[step\.successId\]/);
  assert.match(read("assets/s2/engine.js"), /opts\.successFixedNotes && opts\.successFixedNotes\[step\.successId\]/);
  const engineText = read("assets/s2/engine.js");
  assert.match(engineText, /return complete >= 5 \? "دیدن شهر نیمه‌روشن و ناتمام" : "دیدن شهر آشفته و خاموش"/);
  assert.match(engineText, /return "دیدن شهر روشن و بیدار"/);
  assert.match(engineText, /function isReviewMode/);
  assert.match(engineText, /function storageKey/);
  assert.match(engineText, /base\) \+ ":review"/);
  assert.match(engineText, /!isReviewMode\(\) && access/);
  assert.match(mission, /REVIEW_MODE/);
  assert.match(mission, /STORAGE_KEY = "robo:s2:m1:tower:v2" \+ \(REVIEW_MODE \? ":review" : ""\)/);
  assert.match(mission, /reviewBanner/);
  assert.match(read("mission1.html"), /assets\/s2\/m1-audio\.js/);
  assert.match(read("mission1.html"), /reviewBanner/);

  /* همهٔ پیش‌بینی‌ها در گزارش ذخیره می‌شوند؛ اگر داده‌ای نباشد مقایسه ادعا نمی‌شود. */
  const audioBox = { window: {} };
  vm.runInNewContext(read("assets/s2/m1-audio.js"), audioBox);
  const clips = audioBox.window.ROBO_M1_AUDIO.clips;
  const keys = Object.keys(clips);
  assert.ok(keys.length > 200, `audio manifest should cover full mission, got ${keys.length}`);
  for (const key of keys) {
    assert.ok(fs.existsSync(path.join(ROOT, clips[key])), `missing audio file ${clips[key]}`);
    assert.ok(sizeOf(clips[key]) > 600, `audio file too small ${clips[key]}`);
  }
  const dataBox = { window: {} };
  vm.runInNewContext(read("assets/mission1-data.js"), dataBox);
  const m1 = dataBox.window.ROBO_M1_DATA;
  for (const section of m1.SECTIONS) {
    for (const level of [1, 2]) {
      assert.ok(clips[`sec${section.id}.q.${level}`], `missing question audio for section ${section.id} level ${level}`);
      for (const opt of section.options) {
        for (const idx of [0, 1]) {
          assert.ok(clips[`sec${section.id}.o.${opt.id}.${level}.${idx}`], `missing option audio ${opt.id} level ${level} variant ${idx}`);
        }
      }
    }
  }
  for (const ev of m1.SIM_EVENTS) {
    assert.ok(clips[`sim.${ev.id}.event`], `missing event audio ${ev.id}`);
    for (const opt of ev.predict.options) assert.ok(clips[`sim.${ev.id}.opt.${opt.id}`], `missing sim option audio ${ev.id}/${opt.id}`);
  }
  for (const key of ["intro.story", "final.grade.bright", "final.grade.semi", "final.grade.chaotic", "final.closing"]) assert.ok(clips[key], `missing audio ${key}`);
});

test("Persian visible strings use half-space and avoid the reported glued forms", () => {
  const glued = ["ماجراجوییهای", "جزیرههای", "سازندهها", "شبیهساز", "تمامکردن", "تمیزکردن", "فکرکردن", "خبرکردن", "گیرکردن", "بازکردن", "تأییدشده", "تعمیرشده", "پیشنهادشده"];
  const files = [...uiFiles, ...walk("data").filter((name) => name.endsWith(".json"))];
  for (const file of files) {
    const text = read(file);
    for (const word of glued) assert.ok(!text.includes(word), `${file} should not contain glued form ${word}`);
  }
  assert.match(read("assets/mission1.css"), /text-wrap: pretty/);
  assert.match(read("assets/styles.css"), /text-wrap: pretty/);
  assert.match(read("assets/mission1.js"), /فکر‌کردن/);
  assert.match(read("assets/mission1-data.js"), /تمیز‌کردن/);
});
