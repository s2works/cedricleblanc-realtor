/* ============================================================
   /listings — all of Cédric's current listings in a grid
   (rewritten here by vercel.json). Server-rendered from the
   REALTOR.ca DDF® feed: a "Homes for sale" section and a
   "Land & lots" section, 8 cards each to start, with a
   "Load more" button that shows 8 more at a time (listings-page.js).
   Without JavaScript every card simply shows. Cached at Vercel's
   edge for 1 hour, like the homepage cards.
   ============================================================ */

var ddf = require("./_ddf");
var pg = require("./_page");
var esc = pg.esc;

var PAGE_SIZE = 8;

function money(v) { return v ? pg.money(v) : ""; }

function card(c) {
  var specs = [];
  if (c.beds) specs.push("<li>" + esc(c.beds) + " bd</li>");
  if (c.baths) specs.push("<li>" + esc(c.baths) + " ba</li>");
  if (c.sqft) specs.push("<li>" + esc(c.sqft) + " sq ft</li>");
  if (c.lotSize) specs.push("<li>" + esc(c.lotSize) + "</li>");
  var place = [c.city, c.province].filter(Boolean).join(", ") + (c.postal ? " · " + c.postal : "");
  var href = c.page || c.link;
  return '<article class="listing">' +
    '<a class="listing__media" href="' + esc(href) + '">' +
      (c.image ? '<img src="' + esc(c.image) + '" alt="' + esc(c.address || "Listing") + '" loading="lazy" />' : '') +
      '<span class="listing__status listing__status--' + esc(c.status.toLowerCase()) + '">' + esc(c.status) + '</span>' +
    '</a>' +
    '<div class="listing__body">' +
      (c.type ? '<p class="listing__type">' + esc(c.type) + '</p>' : '') +
      (c.price ? '<div class="listing__price">' + esc(money(c.price)) + '</div>' : '') +
      (c.address ? '<h3 class="listing__addr">' + esc(c.address) + '</h3>' : '') +
      (place ? '<p class="listing__city">' + esc(place) + '</p>' : '') +
      (specs.length ? '<ul class="listing__specs">' + specs.join("") + '</ul>' : '') +
      (c.brokerage ? '<p class="listing__brokerage">' + esc(c.brokerage) + (c.mls ? ' · MLS® ' + esc(c.mls) : '') + '</p>' : '') +
      '<a class="listing__link" href="' + esc(href) + '">View details →</a>' +
    '</div>' +
  '</article>';
}

function group(id, title, items, noun, emptyText) {
  var body = items.length
    ? '<div class="lx-grid" id="' + id + 'Grid" data-page-size="' + PAGE_SIZE + '">' + items.map(card).join("") + '</div>' +
      (items.length > PAGE_SIZE
        ? '<div class="lx-more"><button class="btn btn--dark lx-more__btn" type="button" data-grid="' + id + 'Grid" data-noun="' + esc(noun) + '" hidden>Load more ' + esc(noun) + '</button></div>'
        : '')
    : '<p class="lx-empty">' + emptyText + '</p>';
  return '<section class="lx-group" id="' + id + '">' +
    '<h2 class="listings__subhead">' + esc(title) + ' <span class="lx-count">' + items.length + '</span></h2>' +
    body +
  '</section>';
}

function page(cards) {
  var homes = cards.filter(function (c) { return !/\b(lot|lots|land|acreage|vacant)\b/i.test(c.type || ""); });
  var lots = cards.filter(function (c) { return /\b(lot|lots|land|acreage|vacant)\b/i.test(c.type || ""); });
  var emptyBase = 'New listings are on the way. Call or text <a href="tel:' + pg.PHONE_TEL + '">' + pg.PHONE + '</a> and Cédric will keep you posted.';

  var body = '' +
    '<section class="lp-top"></section>' +
    '<div class="lx-wrap">' +
      '<header class="lx-head">' +
        '<p class="eyebrow">Current Listings</p>' +
        '<h1 class="section__title">Homes &amp; land for sale</h1>' +
        '<p class="lx-lead">Every property Cédric is currently representing across Greater Moncton, Rogersville and southeast New Brunswick.</p>' +
        '<nav class="lx-jump" aria-label="Jump to">' +
          '<a href="#homes">Homes <span>' + homes.length + '</span></a>' +
          '<a href="#lots">Land &amp; lots <span>' + lots.length + '</span></a>' +
        '</nav>' +
      '</header>' +
      group("homes", "Homes for sale", homes, "homes", emptyBase) +
      group("lots", "Land & lots", lots, "lots", emptyBase) +
      '<section class="lx-cta">' +
        '<div>' +
          '<p class="lx-cta__title">Don\'t see the right fit?</p>' +
          '<p>Search every home for sale across southeast New Brunswick, or have Cédric send you new listings the moment they hit the market.</p>' +
        '</div>' +
        '<div class="lx-cta__actions"><a class="btn btn--gold" href="/search">Search all homes</a><a class="btn lx-cta__ghost" href="/#contact">Let\'s talk</a></div>' +
      '</section>' +
      '<p class="listings__ddf">Listings <a href="https://www.realtor.ca/" target="_blank" rel="noopener">powered by REALTOR.ca</a>. ' +
        'MLS® and REALTOR® are trademarks of CREA.<a class="listings__ddf-star" href="#ddf-notice" aria-label="Full REALTOR.ca notice">*</a></p>' +
    '</div>';

  var ld = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Cédric LeBlanc's current listings",
    "itemListElement": cards.filter(function (c) { return c.page; }).map(function (c, i) {
      return { "@type": "ListItem", "position": i + 1, "url": pg.SITE + c.page, "name": [c.address, c.city].filter(Boolean).join(", ") };
    })
  };

  return pg.shell({
    title: "Homes & Land for Sale | Cédric LeBlanc, REALTOR® · EXIT Realty Associates",
    description: "All of Cédric LeBlanc's current listings: " + homes.length + " homes and " + lots.length +
      " lots for sale across Greater Moncton, Rogersville and southeast New Brunswick, with photos, prices and details.",
    canonical: pg.SITE + "/listings",
    head: '<meta property="og:type" content="website" />\n' +
      '<meta property="og:title" content="Homes &amp; land for sale · Cédric LeBlanc, REALTOR®" />\n' +
      '<meta property="og:url" content="' + pg.SITE + '/listings" />\n' +
      (cards[0] && cards[0].image ? '<meta property="og:image" content="' + esc(cards[0].image) + '" />\n' : '') +
      '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + '</script>\n',
    body: body,
    scripts: '<script src="/listings-page.js?v=' + pg.ASSET_V + '"></script>\n'
  });
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  try {
    var agent = ddf.agentFilter();
    if (!agent) {
      var e = new Error("Listings feed agent not configured.");
      e.status = 503;
      throw e;
    }
    var token = await ddf.getToken();
    var props = await ddf.getProperties(token, agent);
    props = props.filter(function (p) { return p.InternetEntireListingDisplayYN !== false; });
    var offices = await ddf.officeNames(props, token);
    var cards = props.map(function (p) { return ddf.toCard(p, offices); });
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).send(page(cards));
  } catch (err) {
    res.setHeader("Cache-Control", "no-store");
    res.status(err.status || 502).send(pg.messagePage("Listings temporarily unavailable",
      "We couldn't load the listings right now. Please try again in a few minutes, or call or text Cédric at " + pg.PHONE + "."));
  }
};

module.exports.page = page;
