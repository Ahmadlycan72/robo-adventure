/* Chapter 1 access model: episodes 1-2 free; episode 3+ unlock with a one-time chapter purchase. No real payment yet, so no active buy button is created. Episode data is not changed here. */
(function () {
  "use strict";
  var FREE_EPISODE_MAX = 999; // Purchase lock not active yet; sequential unlock lives in app.js (review via ?review=1)
  var CHAPTER_TITLE = "جزیره‌های شناور";
  var LOCKED_TEXT = "با خرید یک‌بارهٔ فصل باز می‌شود";
  var COMING_SOON_TEXT = "خرید فصل به‌زودی فعال می‌شود";
  function episodeNumberFromHash(hash) {
    var match = String(hash || "").match(/^#\/(?:episode|book)\/(?:ep|book-?)?0*(\d+)(?:[/?#]|$)/);
    return match ? parseInt(match[1], 10) : null;
  }
  function isLocked(number) { return number !== null && number > FREE_EPISODE_MAX; }
  function guardRoute() {
    if (isLocked(episodeNumberFromHash(window.location.hash))) {
      window.location.hash = "#/episodes";
      return true;
    }
    return false;
  }
  function makeAccessCard() {
    var card = document.createElement("section");
    card.className = "access-card";
    card.setAttribute("aria-label", "دسترسی فصل اول: " + CHAPTER_TITLE);
    card.innerHTML =
      '<p class="access-card__eyebrow">فصل اول</p>' +
      '<h2 class="access-card__title">' + CHAPTER_TITLE + "</h2>" +
      '<p class="access-card__text">قسمت‌های ۱ و ۲ رایگان و بازند. ادامهٔ فصل از قسمت ۳ با خرید یک‌بارهٔ فصل باز می‌شود.</p>' +
      '<p class="access-card__soon">' + COMING_SOON_TEXT + "</p>";
    return card;
  }
  function insertAccessCard(view) {
    return; // TEMPORARY
    var hash = window.location.hash;
    var onListPage = hash === "" || hash === "#/" || hash === "#/episodes";
    if (!onListPage || view.querySelector(".access-card")) return;
    var card = makeAccessCard();
    var anchor = view.querySelector(".hero, .page-head, .episodes-head");
    if (anchor) { anchor.insertAdjacentElement("afterend", card); return; }
    var firstEpisode = view.querySelector(".ep-card, .ep-row");
    if (firstEpisode && firstEpisode.parentNode) {
      firstEpisode.parentNode.insertBefore(card, firstEpisode);
      return;
    }
    view.appendChild(card);
  }
  function addBadge(link, className, text) {
    if (link.querySelector("." + className)) return;
    var badge = document.createElement("span");
    badge.className = "access-badge " + className;
    badge.textContent = text;
    var meta = link.querySelector(".ep-card__meta, .ep-row__meta");
    (meta || link).appendChild(badge);
  }
  function lockLink(link) {
    link.classList.add("is-locked");
    link.setAttribute("aria-disabled", "true");
    link.removeAttribute("href");
    link.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
    });
    addBadge(link, "access-badge--locked", "🔒 با خرید فصل");
    if (!link.querySelector(".access-lock-note")) {
      var note = document.createElement("span");
      note.className = "access-lock-note";
      note.textContent = LOCKED_TEXT + "؛ " + COMING_SOON_TEXT;
      var body = link.querySelector(".ep-card__body, .ep-row__body");
      (body || link).appendChild(note);
    }
  }
  function applyAccessRules() {
    if (guardRoute()) return;
    var view = document.getElementById("view");
    if (!view) return;
    insertAccessCard(view);
    var links = view.querySelectorAll('a[href^="#/episode/"], a[href^="#/book/"]');
    Array.prototype.forEach.call(links, function (link) {
      if (link.dataset.accessApplied) return;
      var number = episodeNumberFromHash(link.getAttribute("href"));
      if (number === null) return;
      link.dataset.accessApplied = "1";
      if (isLocked(number)) lockLink(link);
      else if (number <= 2 && (link.classList.contains("ep-card") || link.classList.contains("ep-row"))) addBadge(link, "access-badge--free", "رایگان");
    });
  }
  var scheduled = false;
  function scheduleApply() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(function () { scheduled = false; applyAccessRules(); });
  }
  guardRoute();
  window.addEventListener("hashchange", scheduleApply);
  document.addEventListener("DOMContentLoaded", scheduleApply);
  scheduleApply();
  var view = document.getElementById("view");
  if (view && "MutationObserver" in window) {
    new MutationObserver(scheduleApply).observe(view, { childList: true, subtree: true });
  }
})();
