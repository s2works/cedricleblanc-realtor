/* ============================================================
   Buyers / Sellers Guide — slideshow controller
   - One slide at a time; arrows, keyboard, swipe, dots, contents
   - URL hash tracks the slide (#5), so slides can be linked to
   - Without JS the slides simply stack as a long page
   ============================================================ */
(function () {
  "use strict";

  var deck = document.querySelector(".deck");
  if (!deck) return;
  var slides = Array.prototype.slice.call(deck.querySelectorAll(".slide"));
  if (!slides.length) return;

  var root = document.documentElement;
  root.classList.add("js-deck");

  var ART = (deck.getAttribute("data-art") || "").split(",").filter(Boolean);
  var total = slides.length;
  var current = -1;

  /* ---------- Chapters + decorative side art ---------- */
  var chapters = [];
  slides.forEach(function (slide) {
    var ch = slide.getAttribute("data-chapter");
    if (ch && chapters.indexOf(ch) === -1) chapters.push(ch);
  });

  slides.forEach(function (slide, i) {
    slide.id = slide.id || "slide-" + (i + 1);
    slide.setAttribute("role", "group");
    slide.setAttribute("aria-roledescription", "slide");
    slide.setAttribute("aria-label", (i + 1) + " of " + total + ": " + titleOf(slide));
    if (slide.classList.contains("slide--hero")) return;

    var ch = slide.getAttribute("data-chapter") || "";
    var n = chapters.indexOf(ch);
    var art = document.createElement("div");
    art.className = "slide__art";
    art.setAttribute("aria-hidden", "true");
    if (ART.length) {
      var img = document.createElement("img");
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.src = ART[Math.max(n, 0) % ART.length];
      art.appendChild(img);
    }
    var shot = slide.querySelector(":scope > .slide__shot");
    if (shot) { art.appendChild(shot); art.classList.add("has-shot"); art.removeAttribute("aria-hidden"); }
    var label = document.createElement("div");
    label.className = "slide__chapter";
    label.innerHTML = "<b>" + pad(n + 1) + "</b><span></span>";
    label.querySelector("span").textContent = ch;
    art.appendChild(label);
    slide.appendChild(art);
    slide.classList.add("has-art");
  });

  /* ---------- Footer controls ---------- */
  var foot = document.querySelector(".gfoot");
  var prevBtn = foot.querySelector("[data-prev]");
  var nextBtn = foot.querySelector("[data-next]");
  var countEl = foot.querySelector(".gfoot__count");
  var chapterEl = foot.querySelector(".gfoot__chapter");
  var barEl = foot.querySelector(".gfoot__progress i");
  var dotsEl = foot.querySelector(".gfoot__dots");

  slides.forEach(function (slide, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", "Go to slide " + (i + 1) + ": " + titleOf(slide));
    b.addEventListener("click", function () { go(i); });
    dotsEl.appendChild(b);
  });
  var dots = Array.prototype.slice.call(dotsEl.children);

  prevBtn.addEventListener("click", function () { go(current - 1); });
  nextBtn.addEventListener("click", function () { go(current + 1); });

  /* ---------- Contents drawer ---------- */
  var toc = document.querySelector(".toc");
  var scrim = document.querySelector(".scrim");
  var tocBtn = document.querySelector("[data-toc]");
  var tocItems = [];
  toc.hidden = false;
  toc.inert = true;
  tocBtn.hidden = false;
  (function buildToc() {
    var list = null, lastCh = null;
    slides.forEach(function (slide, i) {
      var ch = slide.getAttribute("data-chapter") || "Welcome";
      if (ch !== lastCh) {
        var h = document.createElement("h2");
        h.textContent = ch;
        toc.appendChild(h);
        list = document.createElement("ol");
        toc.appendChild(list);
        lastCh = ch;
      }
      var li = document.createElement("li");
      var b = document.createElement("button");
      b.type = "button";
      b.innerHTML = "<span></span><em></em>";
      b.querySelector("span").textContent = i + 1;
      b.querySelector("em").textContent = titleOf(slide);
      b.querySelector("em").style.fontStyle = "normal";
      b.addEventListener("click", function () { go(i); closeToc(); });
      li.appendChild(b);
      list.appendChild(li);
      tocItems.push(b);
    });
  })();

  function openToc() {
    toc.classList.add("is-open");
    scrim.classList.add("is-open");
    toc.inert = false;
    tocBtn.setAttribute("aria-expanded", "true");
    var cur = tocItems[current];
    if (cur) { cur.focus(); cur.scrollIntoView({ block: "center" }); }
  }
  function closeToc() {
    toc.classList.remove("is-open");
    scrim.classList.remove("is-open");
    toc.inert = true;
    tocBtn.setAttribute("aria-expanded", "false");
  }
  tocBtn.addEventListener("click", function () {
    toc.classList.contains("is-open") ? closeToc() : openToc();
  });
  scrim.addEventListener("click", closeToc);

  /* ---------- Navigation ---------- */
  function go(i, opts) {
    i = Math.max(0, Math.min(total - 1, i));
    if (i === current) return;
    var forward = i > current;
    slides.forEach(function (s, k) {
      s.classList.toggle("is-active", k === i);
      s.classList.toggle("is-prev", k < i);
      s.setAttribute("aria-hidden", k === i ? "false" : "true");
      if ("inert" in s) s.inert = k !== i;
    });
    var slide = slides[i];
    slide.scrollTop = 0;
    current = i;

    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === total - 1;
    countEl.textContent = (i + 1) + " / " + total;
    chapterEl.textContent = slide.getAttribute("data-chapter") || titleOf(slide);
    barEl.style.width = ((i + 1) / total * 100) + "%";
    dots.forEach(function (d, k) { d.setAttribute("aria-current", k === i ? "true" : "false"); });
    tocItems.forEach(function (b, k) { b.setAttribute("aria-current", k === i ? "true" : "false"); });

    var hash = "#" + (i + 1);
    if (location.hash !== hash) {
      try { history.replaceState(null, "", i === 0 ? location.pathname + location.search : hash); } catch (e) {}
    }
    if (!(opts && opts.silent)) {
      // Move focus for keyboard / screen reader users without scrolling the page
      var heading = slide.querySelector("h1, h2");
      if (heading && document.activeElement && document.activeElement.closest && !document.activeElement.closest(".gfoot")) {
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      }
    }
    slide.dispatchEvent(new CustomEvent("slide:enter", { bubbles: true, detail: { forward: forward } }));
  }

  function fromHash() {
    var n = parseInt((location.hash || "").replace("#", ""), 10);
    return isNaN(n) ? 0 : n - 1;
  }
  window.addEventListener("hashchange", function () { go(fromHash()); });

  /* Links inside slides like <a href="#next"> / data-goto="5" */
  deck.addEventListener("click", function (e) {
    var t = e.target.closest("[data-goto], [data-next-slide]");
    if (!t) return;
    e.preventDefault();
    if (t.hasAttribute("data-next-slide")) go(current + 1);
    else go(parseInt(t.getAttribute("data-goto"), 10) - 1);
  });

  /* Keyboard */
  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    if (e.key === "Escape" && toc.classList.contains("is-open")) { closeToc(); tocBtn.focus(); return; }
    if (toc.classList.contains("is-open")) return;
    switch (e.key) {
      case "ArrowRight": case "PageDown": go(current + 1); e.preventDefault(); break;
      case "ArrowLeft": case "PageUp": go(current - 1); e.preventDefault(); break;
      case "Home": go(0); e.preventDefault(); break;
      case "End": go(total - 1); e.preventDefault(); break;
      case " ":
        if (tag === "button" || tag === "a") return;
        var s = slides[current];
        // Space scrolls a long slide first, then advances
        if (s.scrollHeight - s.clientHeight - s.scrollTop > 4) return;
        go(current + (e.shiftKey ? -1 : 1)); e.preventDefault(); break;
    }
  });

  /* Swipe (horizontal only, so vertical scrolling inside a slide still works) */
  var sx = 0, sy = 0, st = 0, tracking = false;
  deck.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); tracking = true;
  }, { passive: true });
  deck.addEventListener("touchend", function (e) {
    if (!tracking) return;
    tracking = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4 && Date.now() - st < 800) {
      go(current + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  /* ---------- Interactive pieces ---------- */

  // Step-through process lists: click a step (or it auto-reveals as you hover)
  Array.prototype.forEach.call(document.querySelectorAll(".process"), function (list) {
    var items = Array.prototype.slice.call(list.children);
    function activate(k) {
      items.forEach(function (li, j) {
        li.classList.toggle("is-active", j === k);
        li.classList.toggle("is-done", j < k);
        var btn = li.querySelector("button");
        btn.setAttribute("aria-expanded", j === k ? "true" : "false");
        var d = li.querySelector(".process__detail");
        if (d) d.hidden = j !== k;
      });
    }
    items.forEach(function (li, j) {
      li.querySelector("button").addEventListener("click", function () { activate(j); });
    });
    activate(0);
    var slide = list.closest(".slide");
    if (slide) slide.addEventListener("slide:enter", function () { activate(0); });
  });

  // Pie chart: hovering a slice or legend row highlights both
  Array.prototype.forEach.call(document.querySelectorAll(".pie"), function (pie) {
    var svg = pie.querySelector(".pie__chart");
    var arcs = Array.prototype.slice.call(svg.querySelectorAll("circle[data-k]"));
    var rows = Array.prototype.slice.call(pie.querySelectorAll(".pie__legend li"));
    function on(k) {
      svg.classList.toggle("is-hovering", k != null);
      arcs.forEach(function (a) { a.classList.toggle("is-on", a.getAttribute("data-k") === k); });
      rows.forEach(function (r) { r.classList.toggle("is-on", r.getAttribute("data-k") === k); });
    }
    arcs.concat(rows).forEach(function (el) {
      el.addEventListener("mouseenter", function () { on(el.getAttribute("data-k")); });
      el.addEventListener("mouseleave", function () { on(null); });
      el.addEventListener("click", function () { on(el.getAttribute("data-k")); });
    });
  });

  /* ---------- Start ---------- */
  go(fromHash(), { silent: true });

  /* ---------- helpers ---------- */
  function titleOf(slide) {
    if (slide.getAttribute("data-title")) return slide.getAttribute("data-title");
    var h = slide.querySelector("h1, h2");
    return h ? h.textContent.replace(/\s+/g, " ").trim() : "Slide";
  }
  function pad(n) { return n < 10 ? "0" + n : String(n); }
})();
