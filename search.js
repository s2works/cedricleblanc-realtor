/* ============================================================
   /search — home search for Cédric's region.
   Loads /api/search-index once, then filters, sorts and renders
   in the browser: no reloads while you change filters. The
   filters live in the page address (?area=dieppe&beds=3…), so a
   search can be bookmarked or texted to a client.
   The map (Leaflet + marker clustering, self-hosted in /vendor)
   loads only the first time someone opens the map view.
   ============================================================ */
(function () {
  "use strict";

  var PAGE = 24;
  var LEAFLET_V = "1.9.4";
  var $ = function (id) { return document.getElementById(id); };

  var form = $("sxForm"), grid = $("sxGrid"), more = $("sxMore"), count = $("sxCount");
  var listEl = $("sxList"), mapEl = $("sxMap"), resetBtn = $("sxReset"), sortSel = $("sxSort");
  if (!form || !grid) return;

  var fields = {
    q: $("sxQ"), area: $("sxArea"), type: $("sxType"), min: $("sxMin"),
    max: $("sxMax"), beds: $("sxBeds"), baths: $("sxBaths"), sort: sortSel
  };
  var KIND_NOUN = { house: "houses", condo: "condos", land: "lots", multi: "multi-family properties", commercial: "commercial properties" };

  var data = null, offices = [], areaNames = {};
  var results = [], shown = 0, view = "list";
  var map = null, cluster = null, mapLoading = null;

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) { return n ? "$" + Number(n).toLocaleString("en-CA") : "Price on request"; }
  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }

  /* ---------- state <-> URL ---------- */
  function readUrl() {
    var u = new URLSearchParams(location.search);
    Object.keys(fields).forEach(function (k) { if (fields[k] && u.has(k)) fields[k].value = u.get(k); });
    view = u.get("view") === "map" ? "map" : "list";
  }
  function state() {
    var s = {};
    Object.keys(fields).forEach(function (k) { var v = fields[k] && fields[k].value.trim(); if (v) s[k] = v; });
    return s;
  }
  function writeUrl() {
    var s = state();
    if (view === "map") s.view = "map";
    var qs = new URLSearchParams(s).toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
    var filtered = Object.keys(s).some(function (k) { return k !== "sort" && k !== "view"; });
    resetBtn.hidden = !filtered;
  }

  /* ---------- filtering ---------- */
  function apply() {
    if (!data) return;
    var s = state();
    var words = norm(s.q).split(" ").filter(Boolean);
    var min = Number(s.min) || 0, max = Number(s.max) || Infinity;
    var beds = Number(s.beds) || 0, baths = Number(s.baths) || 0;

    results = data.items.filter(function (it) {
      if (s.area && it.r !== s.area) return false;
      if (s.type && it.k !== s.type) return false;
      if (it.p && (it.p < min || it.p > max)) return false;
      if (!it.p && (min || max !== Infinity)) return false;
      if (beds && !(it.b >= beds)) return false;
      if (baths && !(it.ba >= baths)) return false;
      if (words.length) {
        var hay = it._hay || (it._hay = norm([it.a, it.c, areaNames[it.r], it.m, it.t].join(" ")));
        for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) === -1) return false;
      }
      return true;
    });

    var sort = s.sort || "";
    results.sort(function (a, b) {
      if (sort === "asc") return (a.p || Infinity) - (b.p || Infinity);
      if (sort === "desc") return (b.p || 0) - (a.p || 0);
      if (sort === "" && (a.me || 0) !== (b.me || 0)) return (b.me || 0) - (a.me || 0);
      return a.d - b.d;
    });

    var noun = s.type ? KIND_NOUN[s.type] || "properties" : "properties";
    count.innerHTML = '<strong>' + results.length.toLocaleString("en-CA") + '</strong> ' +
      (results.length === 1 ? noun.replace(/ies$/, "y").replace(/s$/, "") : noun) +
      (s.area ? ' in ' + esc(areaNames[s.area] || "") : '');

    shown = 0;
    grid.innerHTML = "";
    if (!results.length) {
      grid.innerHTML = '<div class="sx-empty"><p class="sx-empty__title">No properties match those filters.</p>' +
        '<p>Try a wider price range or another area, or <a href="/#contact">tell Cédric what you\'re looking for</a>. He hears about new listings first.</p>' +
        '<button type="button" class="btn btn--dark" data-reset>Clear filters</button></div>';
    }
    renderMore();
    writeUrl();
    if (view === "map") drawMap();
  }

  /* ---------- cards ---------- */
  function card(it) {
    var specs = [];
    if (it.b) specs.push("<li>" + it.b + " bd</li>");
    if (it.ba) specs.push("<li>" + it.ba + " ba</li>");
    if (it.s) specs.push("<li>" + it.s.toLocaleString("en-CA") + " sq ft</li>");
    if (it.l) specs.push("<li>" + esc(it.l) + "</li>");
    var href = "/listing/" + encodeURIComponent(it.m);
    var office = it.o >= 0 ? offices[it.o] : "";
    var badge = it.me ? '<span class="sx-mine">Cédric\'s listing</span>'
      : (it.d <= 7 ? '<span class="listing__status listing__status--active">New</span>' : '');
    return '<article class="listing' + (it.me ? ' listing--mine' : '') + '">' +
      '<a class="listing__media" href="' + href + '">' +
        (it.i ? '<img src="' + esc(it.i) + '" alt="' + esc(it.a || it.c) + '" loading="lazy" decoding="async" />' : '') +
        badge +
      '</a>' +
      '<div class="listing__body">' +
        (it.t ? '<p class="listing__type">' + esc(it.t) + '</p>' : '') +
        '<div class="listing__price">' + esc(money(it.p)) + '</div>' +
        '<h3 class="listing__addr">' + esc(it.a || "Address on request") + '</h3>' +
        '<p class="listing__city">' + esc(it.c) + ', NB</p>' +
        (specs.length ? '<ul class="listing__specs">' + specs.join("") + '</ul>' : '') +
        '<p class="listing__brokerage">' + (office ? 'Listed by ' + esc(office) + ' · ' : '') + 'MLS® ' + esc(it.m) + '</p>' +
        '<a class="listing__link" href="' + href + '">View details →</a>' +
      '</div>' +
    '</article>';
  }

  function renderMore() {
    var next = results.slice(shown, shown + PAGE);
    grid.insertAdjacentHTML("beforeend", next.map(card).join(""));
    shown += next.length;
    var left = results.length - shown;
    more.hidden = left <= 0;
    more.textContent = "Load more (" + left.toLocaleString("en-CA") + " more)";
  }

  /* ---------- map ---------- */
  function loadLeaflet() {
    if (mapLoading) return mapLoading;
    function css(href) { var l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.appendChild(l); }
    function js(src) {
      return new Promise(function (ok, fail) {
        var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s);
      });
    }
    css("/vendor/leaflet/leaflet.css?v=" + LEAFLET_V);
    css("/vendor/leaflet/markercluster.css?v=" + LEAFLET_V);
    mapLoading = js("/vendor/leaflet/leaflet.js?v=" + LEAFLET_V).then(function () {
      return js("/vendor/leaflet/leaflet.markercluster.js?v=" + LEAFLET_V);
    });
    return mapLoading;
  }

  function priceShort(n) {
    if (!n) return "—";
    if (n >= 1000000) return "$" + (Math.round(n / 100000) / 10) + "M";
    return "$" + Math.round(n / 1000) + "k";
  }

  function popup(it) {
    var href = "/listing/" + encodeURIComponent(it.m);
    var specs = [it.b ? it.b + " bd" : "", it.ba ? it.ba + " ba" : "", it.s ? it.s.toLocaleString("en-CA") + " sq ft" : "", it.l || ""].filter(Boolean).join(" · ");
    return '<a class="sx-pop" href="' + href + '">' +
      (it.i ? '<img src="' + esc(it.i) + '" alt="" />' : '') +
      '<span class="sx-pop__body">' +
        '<strong>' + esc(money(it.p)) + '</strong>' +
        '<span>' + esc(it.a || "Address on request") + '</span>' +
        '<span class="sx-pop__city">' + esc(it.c) + (specs ? ' · ' + esc(specs) : '') + '</span>' +
        '<span class="sx-pop__link">View details →</span>' +
      '</span></a>';
  }

  function drawMap() {
    loadLeaflet().then(function () {
      var L = window.L;
      if (!map) {
        map = L.map(mapEl, { scrollWheelZoom: true, zoomControl: true }).setView([46.1, -64.8], 9);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
        }).addTo(map);
        cluster = L.markerClusterGroup({
          showCoverageOnHover: false,
          maxClusterRadius: 50,
          iconCreateFunction: function (c) {
            var n = c.getChildCount();
            var size = n < 10 ? 34 : n < 100 ? 40 : 48;
            return L.divIcon({ html: "<span>" + n + "</span>", className: "sx-cluster", iconSize: [size, size] });
          }
        });
        map.addLayer(cluster);
      }
      cluster.clearLayers();
      var pts = [];
      results.forEach(function (it) {
        if (!it.la || !it.lg) return;
        var icon = L.divIcon({
          className: "sx-pin" + (it.me ? " sx-pin--mine" : ""),
          html: "<span>" + priceShort(it.p) + "</span>",
          iconSize: null
        });
        var m = L.marker([it.la, it.lg], { icon: icon, title: (it.a || it.c) + " " + money(it.p) });
        m.bindPopup(popup(it), { maxWidth: 260, minWidth: 240, className: "sx-popup" });
        pts.push(m);
      });
      cluster.addLayers(pts);
      map.invalidateSize();
      if (pts.length) {
        map.fitBounds(cluster.getBounds(), { padding: [30, 30], maxZoom: 14 });
      }
      var missing = results.length - pts.length;
      mapEl.setAttribute("data-note", missing > 0 ? missing + " listing" + (missing === 1 ? " has" : "s have") + " no map location (address withheld by the seller)." : "");
    }).catch(function () {
      mapEl.innerHTML = '<p class="sx-empty">The map couldn\'t load. Switch back to the list view.</p>';
    });
  }

  function setView(v) {
    view = v;
    document.querySelectorAll(".sx-view button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === v));
    });
    listEl.hidden = v === "map";
    mapEl.hidden = v !== "map";
    writeUrl();
    if (v === "map" && data) drawMap();
  }

  /* ---------- events ---------- */
  var t;
  fields.q.addEventListener("input", function () { clearTimeout(t); t = setTimeout(apply, 180); });
  form.addEventListener("submit", function (e) { e.preventDefault(); fields.q.blur(); apply(); });
  ["area", "type", "min", "max", "beds", "baths", "sort"].forEach(function (k) {
    fields[k].addEventListener("change", apply);
  });
  more.addEventListener("click", function () {
    var firstNew = shown;
    renderMore();
    var link = grid.children[firstNew] && grid.children[firstNew].querySelector("a");
    if (link) link.focus({ preventScroll: true });
  });
  function reset() {
    Object.keys(fields).forEach(function (k) { if (k !== "sort") fields[k].value = ""; });
    apply();
  }
  resetBtn.addEventListener("click", reset);
  grid.addEventListener("click", function (e) { if (e.target.closest("[data-reset]")) reset(); });
  document.querySelectorAll(".sx-view button").forEach(function (b) {
    b.addEventListener("click", function () { setView(b.getAttribute("data-view")); });
  });

  /* ---------- go ---------- */
  readUrl();
  setView(view);
  fetch("/api/search-index", { credentials: "same-origin" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) {
      data = j;
      offices = j.offices || [];
      (j.areas || []).forEach(function (a) { areaNames[a.id] = a.name; });
      apply();
    })
    .catch(function () {
      count.textContent = "";
      grid.innerHTML = '<div class="sx-empty"><p class="sx-empty__title">Listings are temporarily unavailable.</p>' +
        '<p>Please try again in a few minutes, or call or text Cédric at <a href="tel:+15062332124">(506) 233-2124</a>.</p></div>';
    });
})();
