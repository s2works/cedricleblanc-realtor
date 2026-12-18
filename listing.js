/* ============================================================
   Listing detail pages — full-screen photo viewer.
   Opens from the gallery; arrows, keyboard (←/→/Esc) and swipe.
   ============================================================ */
(function () {
  "use strict";

  var dataEl = document.getElementById("photoData");
  var box = document.getElementById("lightbox");
  var gallery = document.getElementById("gallery");
  if (!dataEl || !box || !gallery) return;

  var photos = [];
  try { photos = JSON.parse(dataEl.textContent) || []; } catch (e) { return; }
  if (!photos.length) return;

  var img = box.querySelector("img");
  var count = box.querySelector(".lp-lightbox__count");
  var closeBtn = box.querySelector(".lp-lightbox__close");
  var current = 0;
  var lastFocus = null;

  function preload(i) {
    var n = (i + photos.length) % photos.length;
    var im = new Image();
    im.src = photos[n];
  }

  function show(i) {
    current = (i + photos.length) % photos.length;
    img.src = photos[current];
    img.alt = "Photo " + (current + 1) + " of " + photos.length;
    count.textContent = (current + 1) + " / " + photos.length;
    preload(current + 1);
    preload(current - 1);
  }

  function open(i) {
    lastFocus = document.activeElement;
    box.hidden = false;
    document.body.classList.add("lp-noscroll");
    show(i);
    closeBtn.focus();
  }

  function close() {
    box.hidden = true;
    document.body.classList.remove("lp-noscroll");
    img.removeAttribute("src");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  gallery.addEventListener("click", function (e) {
    var t = e.target.closest("[data-index]");
    if (!t) return;
    e.preventDefault();
    open(parseInt(t.getAttribute("data-index"), 10) || 0);
  });

  box.querySelector(".lp-lightbox__prev").addEventListener("click", function () { show(current - 1); });
  box.querySelector(".lp-lightbox__next").addEventListener("click", function () { show(current + 1); });
  closeBtn.addEventListener("click", close);
  box.addEventListener("click", function (e) {
    if (e.target === box || e.target.classList.contains("lp-lightbox__fig")) close();
  });

  document.addEventListener("keydown", function (e) {
    if (box.hidden) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") show(current + 1);
    else if (e.key === "ArrowLeft") show(current - 1);
  });

  // Swipe left/right on touch screens
  var startX = null, startY = null;
  box.addEventListener("touchstart", function (e) {
    startX = e.touches[0].clientX; startY = e.touches[0].clientY;
  }, { passive: true });
  box.addEventListener("touchend", function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    var dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
    startX = startY = null;
  });
})();
