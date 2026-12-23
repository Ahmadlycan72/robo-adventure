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
