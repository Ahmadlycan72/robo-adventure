/* لایهٔ ۱ دسترسی فصل اول — قفل خرید:
   قسمت‌های ۱ و ۲ رایگان‌اند؛ قسمت ۳ به بعد برای کاربری که فصل را نخریده
   «قفل خرید» است. این با قانون پله‌پله (لایهٔ ۲ در app.js) فرق دارد:
   پله‌پله برای خریدار فصل است و با رسیدن به صفحهٔ آخر هر قسمت، قسمت بعدی را باز می‌کند.
   پرداخت واقعی هنوز فعال نیست؛ هیچ دکمهٔ خرید یا پرداخت جعلی ساخته نمی‌شود.
   FREE_EPISODE_MAX=999 یعنی قفل خرید فعلاً برای بررسی احمد غیرفعال است؛
   با برگرداندن آن به ۲ قفل خرید فعال می‌شود. hasSeasonAccess تنها از
   entitlement ذخیره‌شده می‌خواند که فقط بعد از تأیید پرداخت واقعی (سرور) ثبت می‌شود. */
(function () {
  "use strict";
  var FREE_EPISODE_MAX = 999; // 999 = purchase lock inactive for Ahmad's review; set to 2 to activate
  var SEASON_ACCESS_KEY = "robo:season-access:v1";
  var PURCHASE_LOCK_TEXT = "با خرید فصل باز می‌شود";

  function hasSeasonAccess() {
    try { return window.localStorage.getItem(SEASON_ACCESS_KEY) === "1"; }
    catch (error) { return false; }
  }
  function isFreeEpisode(number) {
    return number !== null && number !== undefined && number <= Math.min(FREE_EPISODE_MAX, 2);
  }
  /* قفل خرید فقط وقتی برقرار است که قفل فعال باشد (FREE_EPISODE_MAX=2)،
     قسمت از قسمت‌های رایگان جلوتر باشد و کاربر فصل را نخریده باشد. */
  function isPurchaseLocked(number) {
    if (number === null || number === undefined) return false;
    if (FREE_EPISODE_MAX > 2) return false; // inactive during review period
    if (number <= FREE_EPISODE_MAX) return false;
    return !hasSeasonAccess();
  }
  function episodeNumberFromHash(hash) {
    var match = String(hash || "").match(/^#\/(?:episode|book)\/(?:ep|book-?)?0*(\d+)(?:[/?#]|$)/);
    return match ? parseInt(match[1], 10) : null;
  }

  /* app.js هر دو لایه را رندر می‌کند؛ اینجا فقط API و برچسب «رایگان» می‌ماند
     تا قفل خرید و قفل پله‌پله با هم قاطی نشوند. */
  window.RoboAccess = {
    FREE_EPISODE_MAX: FREE_EPISODE_MAX,
    PURCHASE_LOCK_TEXT: PURCHASE_LOCK_TEXT,
    hasSeasonAccess: hasSeasonAccess,
    isFreeEpisode: isFreeEpisode,
    isPurchaseLocked: isPurchaseLocked
  };

  function addFreeBadge(link) {
    if (link.querySelector(".access-badge--free")) return;
    var badge = document.createElement("span");
    badge.className = "access-badge access-badge--free";
    badge.textContent = "رایگان";
    var meta = link.querySelector(".ep-card__meta, .ep-row__meta");
    (meta || link).appendChild(badge);
  }
  function applyAccessRules() {
    var view = document.getElementById("view");
    if (!view) return;
    var links = view.querySelectorAll('a[href^="#/episode/"], a[href^="#/book/"]');
    Array.prototype.forEach.call(links, function (link) {
      if (link.dataset.accessApplied) return;
      var number = episodeNumberFromHash(link.getAttribute("href"));
      if (number === null) return;
      link.dataset.accessApplied = "1";
      if (number <= 2 && (link.classList.contains("ep-card") || link.classList.contains("ep-row"))) addFreeBadge(link);
    });
  }
  var scheduled = false;
  function scheduleApply() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(function () { scheduled = false; applyAccessRules(); });
  }
  window.addEventListener("hashchange", scheduleApply);
  document.addEventListener("DOMContentLoaded", scheduleApply);
  scheduleApply();
  var view = document.getElementById("view");
  if (view && "MutationObserver" in window) {
    new MutationObserver(scheduleApply).observe(view, { childList: true, subtree: true });
  }
})();
