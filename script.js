/* ============================================================
   Cédric LeBlanc — interactions
   ============================================================ */
(function () {
  "use strict";

  /* ---------- Year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Nav: scrolled state + scroll progress ---------- */
  var nav = document.getElementById("nav");
  var progress = document.getElementById("scrollProgress");

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (nav) nav.classList.toggle("scrolled", y > 40);

    if (progress) {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var toggle = document.getElementById("navToggle");
  var links = document.getElementById("navLinks");

  function closeMenu() {
    if (!links) return;
    links.classList.remove("open");
    document.body.classList.remove("menu-open");
    toggle.setAttribute("aria-expanded", "false");
  }
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      document.body.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", String(open));
    });
    links.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMenu();
    });
    // Tap outside the panel (on the scrim) to close
    document.addEventListener("click", function (e) {
      if (!document.body.classList.contains("menu-open")) return;
      if (nav.contains(e.target)) return;
      closeMenu();
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var io = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -8% 0px" });
  }
  // Register one or more elements for the reveal animation (works for
  // elements added dynamically after load, e.g. listing cards).
  function registerReveal(els) {
    els.forEach(function (el) {
      if (io) { io.observe(el); } else { el.classList.add("in"); }
    });
  }
  registerReveal(Array.prototype.slice.call(document.querySelectorAll(".reveal")));

  /* ---------- Animated stat counters ---------- */
  var counters = document.querySelectorAll(".stat__num[data-count]");
  if ("IntersectionObserver" in window && counters.length) {
    var cObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var target = parseInt(el.getAttribute("data-count"), 10);
        var start = null;
        var dur = 1400;
        function step(ts) {
          if (start === null) start = ts;
          var p = Math.min((ts - start) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(eased * target);
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        cObs.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cObs.observe(el); });
  }

  /* ---------- Hero parallax ---------- */
  var heroBg = document.querySelector(".hero__bg");
  if (heroBg && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.addEventListener("scroll", function () {
      var y = window.scrollY || window.pageYOffset;
      if (y < window.innerHeight) {
        heroBg.style.transform = "scale(1.12) translateY(" + y * 0.18 + "px)";
      }
    }, { passive: true });
  }

  /* ---------- Contact form (AJAX submit to Google Sheet via Apps Script) ---------- */
  var form = document.getElementById("contactForm");
  var statusEl = document.getElementById("formStatus");
  var submitBtn = document.getElementById("formSubmit");

  // Timeline question only makes sense for buyers/sellers — hide it (and
  // disable it, so it's left out of the submission) for other interests.
  var interestSelect = document.getElementById("interest");
  var timelineField = document.getElementById("timelineField");
  var timelineSelect = document.getElementById("timeline");
  var TIMELINE_INTERESTS = ["Buying", "Selling", "Both"];

  function updateTimelineVisibility() {
    if (!interestSelect || !timelineField || !timelineSelect) return;
    var show = TIMELINE_INTERESTS.indexOf(interestSelect.value) !== -1;
    timelineField.hidden = !show;
    timelineSelect.disabled = !show;
  }

  if (interestSelect) {
    interestSelect.addEventListener("change", updateTimelineVisibility);
    updateTimelineVisibility();
  }

  if (form && statusEl) {
    function setStatus(msg, type) {
      statusEl.textContent = msg;
      statusEl.className = "form-status" + (type ? " form-status--" + type : "");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      var btnText = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Sending…"; }
      setStatus("", "");

      // Apps Script web apps don't return browser-readable CORS responses,
      // so this is a fire-and-forget submit: we can't inspect success/failure
      // from the response, only whether the request itself went out.
      fetch(form.action, {
        method: "POST",
        mode: "no-cors",
        body: new FormData(form)
      }).then(function () {
        form.reset();
        updateTimelineVisibility();
        setStatus("Thank you — your message is on its way. I'll be in touch shortly.", "success");
      }).catch(function () {
        setStatus("Network error. Please try again, or call/text (506) 233-2124.", "error");
      }).finally(function () {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = btnText; }
      });
    });
  }

  /* ---------- Recent listings (from a published Google Sheet) ---------- */
  var listingsGrid = document.getElementById("listingsGrid");
  if (listingsGrid) {
    /* ===== CONFIG =================================================
       1. Publish/share your Google Sheet as view-only.
       2. Paste the Sheet ID below — it's the long string in the sheet
          URL between "/d/" and "/edit".
       3. SHEET_NAME is the tab name; leave "" to use the first tab.
       Until a real ID is set, sample cards are shown so the design
       is visible. ============================================== */
    var SHEET_ID = "1fBBEdocjds6n-AdynnDR4zNJjWU0p0-0zPu_AkQpFBs";
    var SHEET_NAME = "";

    var emptyEl = document.getElementById("listingsEmpty");
    var FALLBACK_IMG = "https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=900&q=70";

    var SAMPLE = [
      { status: "Active", price: "459000", address: "12 Rue Belliveau", city: "Dieppe, NB", beds: "3", baths: "2", sqft: "1,820", image: "https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=900&q=70", link: "https://www.exitmoncton.ca/Cedric-LeBlanc" },
      { status: "Pending", price: "329900", address: "47 Hennessey Road", city: "Moncton, NB", beds: "4", baths: "3", sqft: "2,100", image: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=900&q=70", link: "https://www.exitmoncton.ca/Cedric-LeBlanc" },
      { status: "Active", price: "289000", address: "9 Coverdale Court", city: "Riverview, NB", beds: "3", baths: "2", sqft: "1,540", image: "https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?auto=format&fit=crop&w=900&q=70", link: "https://www.exitmoncton.ca/Cedric-LeBlanc" }
    ];

    // DRAFT placeholder data for the "Land & Lots" carousel — shown until
    // the sheet has real rows with Type = "Lot" (or Land/Acreage/Vacant).
    var SAMPLE_LOTS = [
      { status: "Active", type: "Lot", price: "79900", address: "Lot 14, Chemin Belliveau", city: "Rogersville, NB", lotSize: "1.2 acres", image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=70", link: "https://www.exitmoncton.ca/Cedric-LeBlanc" },
      { status: "Active", type: "Vacant Land", price: "54900", address: "Lot 6, Route 126", city: "Shediac, NB", lotSize: "0.75 acres", image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=70", link: "https://www.exitmoncton.ca/Cedric-LeBlanc" },
      { status: "Pending", type: "Lot", price: "112000", address: "Lot 3, Rue Amirault", city: "Dieppe, NB", lotSize: "2.4 acres", image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=70", link: "https://www.exitmoncton.ca/Cedric-LeBlanc" }
    ];

    function esc(s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }
    function money(v) {
      if (!v) return "";
      var s = String(v).trim();
      var n = parseFloat(s.replace(/[^0-9.]/g, ""));
      if (isNaN(n)) return s; // already formatted text — show as-is
      return "$" + n.toLocaleString("en-CA", { maximumFractionDigits: 0 });
    }
    // Google Drive "share" links don't render as <img>. Rewrite them to
    // Drive's image endpoint so a pasted Drive link still previews.
    function normalizeImg(url) {
      if (!url) return "";
      var u = String(url).trim();
      if (u.indexOf("drive.google.com") !== -1) {
        var m = u.match(/\/d\/([-\w]{20,})/) || u.match(/[?&]id=([-\w]{20,})/);
        if (m) { return "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w1200"; }
      }
      return u;
    }
    // Ensure a listing link is absolute. A value like "www.realtor.ca/..."
    // (no protocol) would otherwise resolve relative to this site and go
    // to the wrong place — prepend https:// when a scheme is missing.
    function normalizeLink(url) {
      if (!url) return "";
      var u = String(url).trim();
      if (!u) return "";
      if (/^https?:\/\//i.test(u)) return u;
      if (/^\/\//.test(u)) return "https:" + u;
      return "https://" + u.replace(/^\/+/, "");
    }
    function statusClass(s) {
      var k = (s || "").toLowerCase();
      if (k.indexOf("sold") !== -1) return "sold";
      if (k.indexOf("pend") !== -1 || k.indexOf("cond") !== -1) return "pending";
      return "active";
    }

    function card(it) {
      var specs = [];
      if (it.beds)  specs.push("<li>" + esc(it.beds) + " bd</li>");
      if (it.baths) specs.push("<li>" + esc(it.baths) + " ba</li>");
      if (it.sqft)  specs.push("<li>" + esc(it.sqft) + " sq ft</li>");
      if (it.lotSize) specs.push("<li>" + esc(it.lotSize) + "</li>");
      var img = normalizeImg(it.image) || FALLBACK_IMG;
      // Feed listings open their own page on this site; Google Sheet
      // listings link out (e.g. to REALTOR.ca) in a new tab.
      var href = it.page || it.link;
      var hasLink = !!href;
      var target = it.page ? "" : ' target="_blank" rel="noopener"';
      var openTag = hasLink
        ? '<a class="listing__media" href="' + esc(href) + '"' + target + '>'
        : '<div class="listing__media">';
      var closeTag = hasLink ? "</a>" : "</div>";
      var status = it.status
        ? '<span class="listing__status listing__status--' + statusClass(it.status) + '">' + esc(it.status) + "</span>"
        : "";
      var linkRow = hasLink
        ? '<a class="listing__link" href="' + esc(href) + '"' + target + '>View details ' + (it.page ? "→" : "↗") + '</a>'
        : "";
      // Location line: "City, Province  ·  Postal"
      var place = [it.city, it.province].filter(Boolean).join(", ");
      if (it.postal) { place += (place ? " · " : "") + it.postal; }
      return '<article class="listing">' +
          openTag +
            '<img src="' + esc(img) + '" alt="' + esc(it.address || "Listing") + '" loading="lazy" />' +
            status +
          closeTag +
          '<div class="listing__body">' +
            (it.type ? '<p class="listing__type">' + esc(it.type) + "</p>" : "") +
            (it.price ? '<div class="listing__price">' + esc(money(it.price)) + "</div>" : "") +
            (it.address ? '<h3 class="listing__addr">' + esc(it.address) + "</h3>" : "") +
            (place ? '<p class="listing__city">' + esc(place) + "</p>" : "") +
            (specs.length ? '<ul class="listing__specs">' + specs.join("") + "</ul>" : "") +
            (it.brokerage ? '<p class="listing__brokerage">' + esc(it.brokerage) + (it.mls ? " · MLS® " + esc(it.mls) : "") + "</p>" : "") +
            linkRow +
          "</div>" +
        "</article>";
    }

    /* ----- Carousel: click arrows advance one card, wrapping at either end -----
       Draft: wired as a reusable helper so the "Homes" and "Lots" carousels
       (and their empty states) can each get their own instance. ----- */
    function makeCarousel(grid, prevBtn, nextBtn, emptyEl) {
      function maxScroll() { return grid.scrollWidth - grid.clientWidth; }

      // Arrows stay visible the whole time there's anything to scroll through —
      // navigation wraps around, so there's no "start" or "end" to hide them at.
      function updateEdges() {
        if (!prevBtn || !nextBtn) return;
        var overflow = maxScroll() > 4;
        prevBtn.hidden = !overflow;
        nextBtn.hidden = !overflow;
      }

      function cardStep() {
        var first = grid.querySelector(".listing");
        if (!first) return grid.clientWidth;
        var gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
        return first.getBoundingClientRect().width + gap;
      }

      if (prevBtn && nextBtn) {
        [["prev", prevBtn, -1], ["next", nextBtn, 1]].forEach(function (cfg) {
          var btn = cfg[1], dir = cfg[2];
          btn.addEventListener("click", function () {
            var max = maxScroll();
            if (dir < 0 && grid.scrollLeft <= 2) {
              grid.scrollTo({ left: max, behavior: "smooth" });
            } else if (dir > 0 && grid.scrollLeft >= max - 2) {
              grid.scrollTo({ left: 0, behavior: "smooth" });
            } else {
              grid.scrollBy({ left: dir * cardStep(), behavior: "smooth" });
            }
          });
        });
        window.addEventListener("resize", updateEdges);
      }

      function render(items) {
        grid.setAttribute("aria-busy", "false");
        if (!items || !items.length) {
          grid.innerHTML = "";
          if (emptyEl) emptyEl.hidden = false;
          return;
        }
        if (emptyEl) emptyEl.hidden = true;
        grid.innerHTML = items.map(card).join("");
        updateEdges();
      }

      return { render: render };
    }

    var propertiesCarousel = makeCarousel(listingsGrid, document.getElementById("listingsPrev"), document.getElementById("listingsNext"), emptyEl);

    var lotsGrid = document.getElementById("lotsGrid");
    var lotsCarousel = lotsGrid
      ? makeCarousel(lotsGrid, document.getElementById("lotsPrev"), document.getElementById("lotsNext"), document.getElementById("lotsEmpty"))
      : null;

    // A row counts as a "lot" when its Type column mentions land/lot(s)/acreage.
    function isLotType(it) { return /\b(lot|lots|land|acreage|vacant)\b/i.test(it.type || ""); }

    function render(items) {
      items = items || [];
      var properties = items.filter(function (it) { return !isLotType(it); });
      var lots = items.filter(isLotType);
      propertiesCarousel.render(properties);
      if (lotsCarousel) {
        // No "Lot"-typed rows in the sheet yet — show placeholder lots so
        // the draft layout is visible rather than an empty carousel.
        lotsCarousel.render(lots.length ? lots : SAMPLE_LOTS);
      }
    }

    // Minimal RFC-4180-ish CSV parser (handles quoted commas + newlines).
    function parseCSV(text) {
      var rows = [], row = [], field = "", inQuotes = false;
      for (var i = 0; i < text.length; i++) {
        var c = text[i];
        if (inQuotes) {
          if (c === '"') {
            if (text[i + 1] === '"') { field += '"'; i++; }
            else { inQuotes = false; }
          } else { field += c; }
        } else if (c === '"') { inQuotes = true; }
        else if (c === ",") { row.push(field); field = ""; }
        else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
        else if (c !== "\r") { field += c; }
      }
      if (field.length || row.length) { row.push(field); rows.push(row); }
      return rows;
    }

    function rowsToListings(rows) {
      if (!rows.length) return [];
      var headers = rows[0].map(function (h) { return h.trim().toLowerCase(); });
      function idx(names) {
        for (var n = 0; n < names.length; n++) {
          var k = headers.indexOf(names[n]);
          if (k !== -1) return k;
        }
        return -1;
      }
      var col = {
        status:   idx(["status"]),
        type:     idx(["type", "property type"]),
        price:    idx(["price"]),
        address:  idx(["address", "street"]),
        city:     idx(["city", "town"]),
        province: idx(["province", "prov", "state"]),
        postal:   idx(["postal code", "postal", "zip", "postal/zip"]),
        beds:     idx(["beds", "bedrooms", "bed"]),
        baths:    idx(["baths", "bathrooms", "bath"]),
        sqft:     idx(["sqft", "sq ft", "size", "square feet"]),
        lotSize:  idx(["lot size", "lotsize", "acreage", "acres", "lot"]),
        image:    idx(["image", "photo", "image url", "photo url"]),
        link:     idx(["link", "url", "details"]),
        featured: idx(["featured", "show"]),
        order:    idx(["order", "sort"])
      };
      var out = [];
      for (var r = 1; r < rows.length; r++) {
        var cells = rows[r];
        var get = function (k) { return k !== -1 && cells[k] != null ? cells[k].trim() : ""; };
        var address = get(col.address), price = get(col.price);
        if (!address && !price) continue; // skip blank rows
        if (col.featured !== -1) {
          var f = get(col.featured).toLowerCase();
          if (f && ["no", "false", "0", "hide"].indexOf(f) !== -1) continue;
        }
        out.push({
          status: get(col.status), type: get(col.type), price: price, address: address,
          city: get(col.city), province: get(col.province), postal: get(col.postal),
          beds: get(col.beds), baths: get(col.baths),
          sqft: get(col.sqft), lotSize: get(col.lotSize), image: get(col.image), link: normalizeLink(get(col.link)),
          order: col.order !== -1 ? parseFloat(get(col.order)) : NaN
        });
      }
      out.sort(function (a, b) {
        var ao = isNaN(a.order) ? Infinity : a.order;
        var bo = isNaN(b.order) ? Infinity : b.order;
        return ao - bo;
      });
      return out;
    }

    // 1st choice: Cédric's live REALTOR.ca DDF® feed (api/listings.js).
    // If it isn't configured or is down, fall back to the Google Sheet.
    var ddfNote = document.getElementById("listingsDdf");
    function load() {
      fetch("/api/listings")
        .then(function (r) { if (!r.ok) throw new Error("feed unavailable"); return r.json(); })
        .then(function (data) {
          var items = (data && data.listings) || [];
          if (!items.length) throw new Error("feed empty");
          if (ddfNote) ddfNote.hidden = false;
          render(items);
        })
        .catch(loadSheet);
    }
    function loadSheet() {
      if (SHEET_ID === "YOUR_SHEET_ID" || !SHEET_ID) { render(SAMPLE); return; }
      var url = "https://docs.google.com/spreadsheets/d/" + SHEET_ID + "/gviz/tq?tqx=out:csv";
      if (SHEET_NAME) { url += "&sheet=" + encodeURIComponent(SHEET_NAME); }
      fetch(url)
        .then(function (r) { if (!r.ok) throw new Error("sheet fetch failed"); return r.text(); })
        .then(function (text) {
          var items = rowsToListings(parseCSV(text));
          render(items.length ? items : SAMPLE);
        })
        .catch(function () { render(SAMPLE); });
    }
    load();
  }

  /* ---------- Reviews marquee (continuous auto-scroll, no hover/click needed) ---------- */
  var reviewsTrack = document.getElementById("reviewsTrack");
  if (reviewsTrack) {
    // Duplicate the original card set once so translating the track exactly
    // -50% loops seamlessly, forever, in one direction.
    var originalReviews = Array.prototype.slice.call(reviewsTrack.children);
    originalReviews.forEach(function (card) {
      var clone = card.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      reviewsTrack.appendChild(clone);
    });

    // Keep a constant visual speed (px/sec) regardless of how many review
    // cards exist, by sizing the animation duration to the track's width.
    var REVIEWS_SPEED_PX_PER_SEC = 40;
    function sizeReviewsMarquee() {
      var setWidth = reviewsTrack.scrollWidth / 2;
      var duration = setWidth / REVIEWS_SPEED_PX_PER_SEC;
      reviewsTrack.style.setProperty("--reviews-duration", duration + "s");
    }
    sizeReviewsMarquee();
    window.addEventListener("resize", sizeReviewsMarquee);
  }

})();
