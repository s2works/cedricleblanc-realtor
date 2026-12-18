/* ============================================================
   /search — search every listing in Cédric's region (southeast
   NB + Rogersville) by town, street or MLS®, with filters and a
   list / map view. Rewritten here by vercel.json.

   The page itself is light: the filters and result area are
   rendered here, then search.js loads /api/search-index once
   (a compact list, cached hourly) and filters it instantly in
   the browser. Photos load only for cards on screen; the map
   library loads only when the map is opened.
   ============================================================ */

var pg = require("./_page");
var region = require("./_region");
var esc = pg.esc;

var PRICES = [100000, 150000, 200000, 250000, 300000, 350000, 400000, 500000, 600000, 750000, 1000000];

function options(list, any) {
  return '<option value="">' + esc(any) + '</option>' + list.map(function (o) {
    return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>';
  }).join("");
}

function priceLabel(n) { return n >= 1000000 ? "$" + (n / 1000000) + "M" : "$" + (n / 1000) + "k"; }

function page() {
  var areaOpts = options(region.AREAS.map(function (a) { return [a.id, a.name]; }), "All areas");
  var typeOpts = options([["house", "Houses"], ["condo", "Condos"], ["land", "Land & lots"], ["multi", "Multi-family"], ["commercial", "Commercial"]], "All types");
  var minOpts = options(PRICES.map(function (n) { return [n, priceLabel(n) + "+"]; }), "No min");
  var maxOpts = options(PRICES.map(function (n) { return [n, "Up to " + priceLabel(n)]; }), "No max");
  var bedOpts = options([1, 2, 3, 4, 5].map(function (n) { return [n, n + "+ beds"]; }), "Any beds");
  var bathOpts = options([1, 2, 3, 4].map(function (n) { return [n, n + "+ baths"]; }), "Any baths");

  function field(id, label, inner) {
    return '<div class="sx-field"><label for="' + id + '">' + label + '</label>' + inner + '</div>';
  }

  var body = '' +
    '<section class="lp-top"></section>' +
    '<div class="sx-wrap">' +
      '<header class="lx-head sx-head">' +
        '<p class="eyebrow">Home Search</p>' +
        '<h1 class="section__title">Search homes for sale</h1>' +
        '<p class="lx-lead">Every listing across Greater Moncton, southeast New Brunswick and the Rogersville area, updated hourly. ' +
          'See something you like? Cédric can show you any home, whoever it\'s listed with.</p>' +
      '</header>' +

      '<form class="sx-filters" id="sxForm" role="search" autocomplete="off">' +
        '<div class="sx-search">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
          '<label class="sr-only" for="sxQ">Search by town, street or MLS® number</label>' +
          '<input type="search" id="sxQ" name="q" placeholder="Town, street or MLS® number" enterkeyhint="search" />' +
        '</div>' +
        '<div class="sx-row">' +
          field("sxArea", "Area", '<select id="sxArea" name="area">' + areaOpts + '</select>') +
          field("sxType", "Type", '<select id="sxType" name="type">' + typeOpts + '</select>') +
          field("sxMin", "Min price", '<select id="sxMin" name="min">' + minOpts + '</select>') +
          field("sxMax", "Max price", '<select id="sxMax" name="max">' + maxOpts + '</select>') +
          field("sxBeds", "Beds", '<select id="sxBeds" name="beds">' + bedOpts + '</select>') +
          field("sxBaths", "Baths", '<select id="sxBaths" name="baths">' + bathOpts + '</select>') +
        '</div>' +
      '</form>' +

      '<div class="sx-bar">' +
        '<p class="sx-count" id="sxCount" aria-live="polite">Loading listings…</p>' +
        '<div class="sx-bar__right">' +
          '<button type="button" class="sx-reset" id="sxReset" hidden>Clear filters</button>' +
          '<label class="sx-sort"><span>Sort</span><select id="sxSort" name="sort">' +
            '<option value="">Featured</option><option value="new">Newest</option>' +
            '<option value="asc">Price: low to high</option><option value="desc">Price: high to low</option>' +
          '</select></label>' +
          '<div class="sx-view" role="group" aria-label="View">' +
            '<button type="button" data-view="list" aria-pressed="true">List</button>' +
            '<button type="button" data-view="map" aria-pressed="false">Map</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div id="sxList">' +
        '<div class="lx-grid sx-grid" id="sxGrid"></div>' +
        '<div class="lx-more"><button class="btn btn--dark" type="button" id="sxMore" hidden>Load more</button></div>' +
      '</div>' +
      '<div class="sx-map" id="sxMap" hidden></div>' +

      '<noscript><p class="lx-empty">The home search needs JavaScript. You can still browse <a href="/listings">Cédric\'s listings</a> or call ' + pg.PHONE + '.</p></noscript>' +

      '<section class="lx-cta">' +
        '<div>' +
          '<p class="lx-cta__title">Want new listings first?</p>' +
          '<p>Tell Cédric what you\'re looking for and he\'ll send you matching homes the moment they hit the market.</p>' +
        '</div>' +
        '<a class="btn btn--gold" href="/#contact">Let\'s talk</a>' +
      '</section>' +
      '<p class="listings__ddf">Listings <a href="https://www.realtor.ca/" target="_blank" rel="noopener">powered by REALTOR.ca</a>. ' +
        'Listing brokerage shown on each property. MLS® and REALTOR® are trademarks of CREA.<a class="listings__ddf-star" href="#ddf-notice" aria-label="Full REALTOR.ca notice">*</a></p>' +
    '</div>';

  return pg.shell({
    title: "Search Homes for Sale in Moncton & Southeast NB | Cédric LeBlanc, REALTOR®",
    description: "Search every home, condo and lot for sale across Moncton, Dieppe, Riverview, Shediac, Bouctouche, Sackville, Rogersville and southeast New Brunswick, with a map, filters and photos.",
    canonical: pg.SITE + "/search",
    head: '<link rel="preload" href="/api/search-index" as="fetch" crossorigin />\n',
    body: body,
    scripts: '<script src="/search.js?v=' + pg.ASSET_V + '"></script>\n'
  });
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.status(200).send(page());
};

module.exports.page = page;
