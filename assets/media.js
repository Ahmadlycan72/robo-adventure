/* ============================================================
   ماجراجویی‌های روبو — مدیر بارگذاری و پیش‌بارگذاری هوشمند تصاویر
   - نمایش وضعیت بارگذاری/خطا برای عکس‌های مهم
   - تلاش دوباره برای عکس خطادیده
   - پیش‌بارگذاری کم‌مصرف بخش بعدی، با احترام به Save-Data و 2G
   ============================================================ */
(function (global) {
  "use strict";

  var bound = typeof WeakSet === "function" ? new WeakSet() : null;
  var preloaded = {};
  var scanQueued = false;

  function frameOf(img) {
    return img && img.closest ? img.closest("[data-media-frame]") : null;
  }

  function setState(img, state) {
    var frame = frameOf(img);
    if (!frame) return;
    frame.classList.toggle("is-loading", state === "loading");
    frame.classList.toggle("is-loaded", state === "loaded");
    frame.classList.toggle("is-error", state === "error");
    img.classList.toggle("is-loaded", state === "loaded");
    var retry = frame.querySelector("[data-media-retry]");
    if (retry) retry.hidden = state !== "error";
    if (state === "loaded") frame.removeAttribute("aria-busy");
    else frame.setAttribute("aria-busy", "true");
  }

  function markLoaded(img) {
    if (img.naturalWidth > 0) setState(img, "loaded");
    else setState(img, "error");
  }

  function bind(img) {
    if (!img || img.tagName !== "IMG") return;
    if (bound && bound.has(img)) return;
    if (bound) bound.add(img);
    else img.dataset.mediaBound = "1";

    img.addEventListener("load", function () { markLoaded(img); });
    img.addEventListener("error", function () { setState(img, "error"); });

    if (img.complete) {
      /* اگر عکس از کش آماده باشد، همان لحظه حالت نهایی را بگیرد. */
      markLoaded(img);
    } else {
      setState(img, "loading");
    }
  }

  function scan(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var images = scope.querySelectorAll("img[data-media-img]");
    for (var i = 0; i < images.length; i += 1) bind(images[i]);
  }

  function queueScan() {
    if (scanQueued) return;
    scanQueued = true;
    var run = function () {
      scanQueued = false;
      scan(document);
    };
    if (typeof global.requestAnimationFrame === "function") global.requestAnimationFrame(run);
    else global.setTimeout(run, 16);
  }

  function canPreload() {
    if (global.navigator && global.navigator.onLine === false) return false;
    var connection = global.navigator && (global.navigator.connection || global.navigator.mozConnection || global.navigator.webkitConnection);
    if (!connection) return true;
    if (connection.saveData === true) return false;
    var type = String(connection.effectiveType || "");
    if (type === "slow-2g" || type === "2g") return false;
    return true;
  }

  function alreadyShowing(url) {
    var images = document.querySelectorAll("img[data-media-img]");
    for (var i = 0; i < images.length; i += 1) {
      var img = images[i];
      var src = img.getAttribute("src") || "";
      if (src === url && img.complete && img.naturalWidth > 0) return true;
    }
    return false;
  }

  function preload(url) {
    if (!url || typeof url !== "string") return Promise.resolve(false);
    if (!canPreload()) return Promise.resolve(false);
    if (alreadyShowing(url)) return Promise.resolve(true);
    if (preloaded[url]) return preloaded[url];
    preloaded[url] = new Promise(function (resolve) {
      var img = new global.Image();
      img.decoding = "async";
      img.onload = function () { resolve(true); };
      img.onerror = function () { resolve(false); };
      img.src = url;
    });
    return preloaded[url];
  }

  function preloadWhenIdle(urls, options) {
    var list = (Array.isArray(urls) ? urls : [urls]).filter(function (url, index, all) {
      return typeof url === "string" && url && all.indexOf(url) === index;
    });
    if (!list.length || !canPreload()) return;
    var opts = options && typeof options === "object" ? options : {};
    var delay = Number.isFinite(opts.delay) ? Math.max(0, opts.delay) : 220;
    var timeout = Number.isFinite(opts.timeout) ? opts.timeout : 1400;
    var start = function () {
      global.setTimeout(function () {
        list.forEach(function (url, index) {
          global.setTimeout(function () { preload(url); }, index * 90);
        });
      }, delay);
    };
    if (typeof global.requestIdleCallback === "function") global.requestIdleCallback(start, { timeout: timeout });
    else global.setTimeout(start, Math.max(delay, 350));
  }

  function retry(target) {
    var frame = target && target.closest ? target.closest("[data-media-frame]") : null;
    if (!frame) return;
    var img = frame.querySelector("img[data-media-img]");
    if (!img) return;
    if (bound) bound.delete(img);
    setState(img, "loading");
    var original = img.getAttribute("data-src") || img.getAttribute("src") || "";
    if (!img.getAttribute("data-src")) img.setAttribute("data-src", original);
    /* با پارامتر تازه، مرورگر تلاش دوباره را از کش خطا جدا می‌کند. */
    var joiner = original.indexOf("?") === -1 ? "?" : "&";
    img.src = original + joiner + "retry=" + Date.now();
    bind(img);
    if (img.complete) markLoaded(img);
  }

  global.addEventListener("click", function (event) {
    var target = event.target && event.target.closest ? event.target.closest("[data-media-retry]") : null;
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    retry(target);
  }, true);

  global.addEventListener("keydown", function (event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    var target = event.target && event.target.closest ? event.target.closest("[data-media-retry]") : null;
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    retry(target);
  }, true);

  function boot() {
    scan(document);
    if (typeof global.MutationObserver === "function") {
      var observer = new global.MutationObserver(queueScan);
      observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
    }
    global.addEventListener("online", function () {
      /* بعد از برگشت اینترنت، قاب‌های خطادیده را دوباره بررسی کن. */
      var frames = document.querySelectorAll("[data-media-frame].is-error");
      for (var i = 0; i < frames.length; i += 1) {
        var img = frames[i].querySelector("img[data-media-img]");
        if (img && img.complete && img.naturalWidth === 0) {
          var src = img.getAttribute("src") || "";
          if (src.indexOf("retry=") !== -1) retry(frames[i].querySelector("[data-media-retry]") || frames[i]);
          else bind(img);
        }
      }
    });
  }

  global.RoboMedia = {
    scan: scan,
    preload: preload,
    preloadWhenIdle: preloadWhenIdle,
    canPreload: canPreload,
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(window);
