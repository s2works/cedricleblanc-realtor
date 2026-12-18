/* ============================================================
   /listing/<MLS® number> — one page per listing (rewritten here
   by vercel.json). Server-rendered from the REALTOR.ca DDF® feed
   so search engines index each listing on Cédric's own domain.

   Only Cédric's listings are served (DDF_AGENT_KEY); anything else,
   or a listing that has sold or been taken down, gets a friendly
   404 page. Pages are cached at Vercel's edge for 1 hour, like the
   listing cards.
   ============================================================ */

var ddf = require("./_ddf");

var SITE = "https://www.cedricleblancrealtor.ca";
var ASSET_V = "20261218-3";
var PHONE = "(506) 233-2124";
var PHONE_TEL = "+15062332124";
var EMAIL = "cedric@exitmoncton.ca";
var FORM_ACTION = "https://script.google.com/macros/s/AKfycbyvSC-H5vl7iVgopxMND54cZ0z92MoWgLWiIe2f3PJfZ62TztTJ8eZ17loAq8qJIy1P/exec";

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function money(n) { return "$" + Number(n).toLocaleString("en-CA", { maximumFractionDigits: 0 }); }

function list(a) {
  if (!Array.isArray(a)) return a == null ? "" : String(a);
  return a.filter(Boolean).join(", ");
}

// Agents mark emphasis as **text**: show it bold on the page...
function remarksHtml(s) {
  return esc(s).replace(/\*\*\s*([^*]+?)\s*\*\*/g, "<strong>$1</strong>");
}
// ...and drop the asterisks from plain-text uses (search snippets, schema).
function plainRemarks(s) {
  return String(s || "").replace(/\*\*/g, "").replace(/\s{2,}/g, " ").trim();
}

function cleanRemarks(s) {
  return String(s || "").replace(/\s*\(id:\d+\)\s*$/i, "").trim();
}

function dims(s) {
  return String(s || "").replace(/''/g, "″").replace(/'/g, "′").replace(/\s*x\s*/i, " × ");
}

function province(p) {
  return /^new brunswick$/i.test(p.StateOrProvince || "") ? "NB" : (p.StateOrProvince || "");
}

/* ---------- Page pieces ---------- */

function navHtml() {
  return '' +
  '<header class="nav" id="nav">' +
    '<div class="nav__inner">' +
      '<a href="/" class="brand" aria-label="Cédric LeBlanc home">' +
        '<span class="brand__text">' +
          '<span class="brand__name">Cédric LeBlanc</span>' +
          '<span class="brand__sub">REALTOR® · EXIT Realty Associates</span>' +
        '</span>' +
      '</a>' +
      '<nav class="nav__links" id="navLinks" aria-label="Primary">' +
        '<a href="/#about">About</a>' +
        '<a href="/#services">Services</a>' +
        '<a href="/#approach">Approach</a>' +
        '<a href="/#listings">Listings</a>' +
        '<a href="/#reviews">Reviews</a>' +
        '<a href="#ask" class="nav__cta">Let\'s Talk</a>' +
      '</nav>' +
      '<button class="nav__toggle" id="navToggle" aria-label="Open menu" aria-expanded="false">' +
        '<span></span><span></span><span></span>' +
      '</button>' +
    '</div>' +
  '</header>';
}

function footerHtml() {
  return '' +
  '<footer class="footer">' +
    '<div class="footer__inner">' +
      '<div class="footer__brand"><div>' +
        '<strong>Cédric LeBlanc</strong>' +
        '<span>REALTOR® · EXIT Realty Associates, Brokerage*</span>' +
      '</div></div>' +
      '<nav class="footer__links" aria-label="Footer">' +
        '<a href="/#about">About</a><a href="/#services">Services</a><a href="/#approach">Approach</a>' +
        '<a href="/#listings">Listings</a><a href="/#reviews">Reviews</a><a href="/#contact">Let\'s Talk</a>' +
      '</nav>' +
      '<p class="footer__legal">© <span id="year"></span> Cédric LeBlanc. Each office independently owned &amp; operated. ' +
        'Not intended to solicit properties already listed for sale.</p>' +
      '<p class="footer__ddf" id="ddf-notice">* Listing data is provided through REALTOR.ca DDF® and is deemed reliable but not guaranteed. ' +
        'The trademarks REALTOR®, REALTORS® and the REALTOR® logo are controlled by The Canadian Real Estate Association (CREA) ' +
        'and identify real estate professionals who are members of CREA. The trademarks MLS®, Multiple Listing Service® and the ' +
        'associated logos are owned by CREA and identify the quality of services provided by real estate professionals who are members of CREA.</p>' +
    '</div>' +
  '</footer>';
}

function shell(opts) {
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n' +
    '<meta charset="UTF-8" />\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />\n' +
    '<title>' + esc(opts.title) + '</title>\n' +
    (opts.description ? '<meta name="description" content="' + esc(opts.description) + '" />\n' : '') +
    '<meta name="theme-color" content="#22252b" />\n' +
    (opts.canonical ? '<link rel="canonical" href="' + esc(opts.canonical) + '" />\n' : '') +
    (opts.noindex ? '<meta name="robots" content="noindex" />\n' : '') +
    (opts.head || '') +
    '<link rel="preconnect" href="https://fonts.googleapis.com" />\n' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n' +
    '<link href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Manrope:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />\n' +
    '<link rel="stylesheet" href="/styles.css?v=20261218-2" />\n' +
    '<link rel="stylesheet" href="/listing.css?v=' + ASSET_V + '" />\n' +
    '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 100 100\'%3E%3Crect width=\'100\' height=\'100\' rx=\'10\' fill=\'%2322252b\'/%3E%3Ctext x=\'50\' y=\'68\' font-family=\'Arial,sans-serif\' font-weight=\'700\' font-size=\'46\' fill=\'%2300acbc\' text-anchor=\'middle\'%3ECL%3C/text%3E%3C/svg%3E" />\n' +
    '</head>\n<body class="lp">\n' +
    navHtml() + '\n<main>' + opts.body + '</main>\n' + footerHtml() + '\n' +
    '<script src="/script.js?v=20261218-2"></script>\n' +
    (opts.scripts || '') +
    '</body>\n</html>\n';
}

function messagePage(title, text) {
  return shell({
    title: title + " | Cédric LeBlanc, REALTOR®",
    noindex: true,
    body: '<section class="lp-top lp-top--short"></section>' +
      '<section class="lp-msg">' +
        '<p class="eyebrow">Listings</p>' +
        '<h1 class="section__title">' + esc(title) + '</h1>' +
        '<p>' + text + '</p>' +
        '<div class="lp-msg__actions">' +
          '<a class="btn btn--dark" href="/#listings">See current listings</a>' +
          '<a class="btn lp-btn-outline" href="tel:' + PHONE_TEL + '">Call or text ' + PHONE + '</a>' +
        '</div>' +
      '</section>'
  });
}

function rowsHtml(rows) {
  rows = rows.filter(function (r) { return r[1] !== "" && r[1] != null; });
  if (!rows.length) return "";
  return '<dl class="lp-facts">' + rows.map(function (r) {
    return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
  }).join("") + '</dl>';
}

function section(id, title, inner) {
  if (!inner) return "";
  return '<section class="lp-section" id="' + id + '"><h2 class="lp-h2">' + esc(title) + '</h2>' + inner + '</section>';
}

var LEVEL_ORDER = ["main level", "second level", "third level", "fourth level", "upper level", "basement", "lower level"];

function roomsHtml(p) {
  var rooms = Array.isArray(p.Rooms) ? p.Rooms.filter(function (r) { return r && r.RoomType; }) : [];
  if (!rooms.length) return "";
  var groups = {};
  var order = [];
  rooms.forEach(function (r) {
    var lvl = r.RoomLevel || "Other";
    if (!groups[lvl]) { groups[lvl] = []; order.push(lvl); }
    groups[lvl].push(r);
  });
  order.sort(function (a, b) {
    var ia = LEVEL_ORDER.indexOf(a.toLowerCase()), ib = LEVEL_ORDER.indexOf(b.toLowerCase());
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  return '<div class="lp-rooms">' + order.map(function (lvl) {
    return '<div class="lp-rooms__level"><h3>' + esc(lvl) + '</h3><table><tbody>' +
      groups[lvl].map(function (r) {
        var d = r.RoomDimensions ? dims(r.RoomDimensions)
          : (r.RoomLength && r.RoomWidth ? r.RoomLength + " × " + r.RoomWidth + (r.RoomLengthWidthUnits ? " " + r.RoomLengthWidthUnits : "") : "");
        return '<tr><th scope="row">' + esc(r.RoomType) + '</th><td>' + esc(d) + '</td></tr>';
      }).join("") + '</tbody></table></div>';
  }).join("") + '</div>';
}

function galleryHtml(pics, alt) {
  if (!pics.length) return '<div class="lp-gallery lp-gallery--empty"><div class="lp-gallery__main"><span>Photos coming soon</span></div></div>';
  var shown = pics.slice(0, 5);
  var cls = "lp-gallery lp-gallery--n" + shown.length;
  return '<div class="' + cls + '" id="gallery">' +
    shown.map(function (ph, i) {
      return '<a class="lp-gallery__item' + (i === 0 ? ' lp-gallery__main' : '') + '" href="' + esc(ph.url) + '" data-index="' + i + '">' +
        '<img src="' + esc(ph.url) + '" alt="' + esc(alt + " photo " + (i + 1)) + '"' + (i === 0 ? ' fetchpriority="high"' : ' loading="lazy"') + ' />' +
        '</a>';
    }).join("") +
    '<button class="lp-gallery__all" type="button" data-index="0">' +
      '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3zM11 11h6v6h-6z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>' +
      'View all ' + pics.length + ' photos</button>' +
  '</div>';
}

function listingPage(p, office) {
  var pics = ddf.photos(p);
  var showAddr = p.InternetAddressDisplayYN !== false;
  var addr = showAddr ? ddf.address(p) : "Address available on request";
  var city = p.City || "";
  var prov = province(p);
  var place = [city, prov].filter(Boolean).join(", ") + (showAddr && p.PostalCode ? " · " + p.PostalCode : "");
  var type = ddf.propType(p);
  var land = ddf.isLand(p);
  var status = ddf.statusLabel(p);
  var price = p.ListPrice ? money(p.ListPrice) : (p.LeaseAmount ? money(p.LeaseAmount) + (p.LeaseAmountFrequency ? " / " + String(p.LeaseAmountFrequency).toLowerCase() : "") : "Price on request");
  var remarks = cleanRemarks(p.PublicRemarks);
  var mls = p.ListingId || "";
  var realtorUrl = ddf.listingUrl(p);
  var canonical = SITE + "/listing/" + encodeURIComponent(mls);
  var fullAddr = [showAddr ? ddf.address(p) : "", city, prov].filter(Boolean).join(", ");
  var lot = ddf.lotSize(p);

  /* Key facts strip */
  var key = [];
  if (Number(p.BedroomsTotal) > 0) {
    var bedNote = (p.BedroomsAboveGrade != null && Number(p.BedroomsBelowGrade) > 0) ? " (" + p.BedroomsAboveGrade + " + " + p.BedroomsBelowGrade + ")" : "";
    key.push([p.BedroomsTotal + bedNote, Number(p.BedroomsTotal) === 1 ? "Bedroom" : "Bedrooms"]);
  }
  if (Number(p.BathroomsTotalInteger) > 0) {
    var bathNote = Number(p.BathroomsPartial) > 0 ? " (" + p.BathroomsPartial + " half)" : "";
    key.push([p.BathroomsTotalInteger + bathNote, Number(p.BathroomsTotalInteger) === 1 ? "Bathroom" : "Bathrooms"]);
  }
  if (p.LivingArea) key.push([ddf.num(p.LivingArea), "Sq ft"]);
  if (lot) key.push([lot.replace(/ (acres?|sq ft|m²)$/, ""), (lot.match(/ (acres?|sq ft|m²)$/) || [, "Lot"])[1].replace(/^./, function (c) { return c.toUpperCase(); }) + " lot"]);
  if (p.YearBuilt) key.push([p.YearBuilt, "Built"]);

  /* Detail tables */
  var overview = rowsHtml([
    ["Property type", type],
    ["Building type", list(p.StructureType)],
    ["Style", list(p.ArchitecturalStyle)],
    ["Storeys", p.Stories ? String(p.Stories) : ""],
    ["Year built", p.YearBuilt ? String(p.YearBuilt) : ""],
    ["Living area", p.LivingArea ? ddf.num(p.LivingArea) + " sq ft" : ""],
    ["Above grade", p.AboveGradeFinishedArea ? ddf.num(p.AboveGradeFinishedArea) + " sq ft" : ""],
    ["Below grade", p.BelowGradeFinishedArea ? ddf.num(p.BelowGradeFinishedArea) + " sq ft" : ""],
    ["Lot size", lot],
    ["Lot dimensions", p.LotSizeDimensions && p.LotSizeDimensions !== String(p.LotSizeArea) ? p.LotSizeDimensions : ""],
    ["Ownership", p.CommonInterest || ""],
    ["Annual taxes", p.TaxAnnualAmount ? money(p.TaxAnnualAmount) + (p.TaxYear ? " (" + p.TaxYear + ")" : "") : ""],
    ["Condo / association fee", p.AssociationFee ? money(p.AssociationFee) + (p.AssociationFeeFrequency ? " / " + String(p.AssociationFeeFrequency).toLowerCase() : "") : ""],
    ["Fee includes", list(p.AssociationFeeIncludes)],
    ["Zoning", list(p.ZoningDescription || p.Zoning)],
    ["PID", p.ParcelNumber || ""],
    ["MLS® number", mls]
  ]);

  var building = rowsHtml([
    ["Basement", list(p.Basement)],
    ["Foundation", list(p.FoundationDetails)],
    ["Exterior", list(p.ExteriorFeatures)],
    ["Construction", list(p.ConstructionMaterials)],
    ["Roof", list(p.Roof)],
    ["Flooring", list(p.Flooring)],
    ["Fireplace", p.FireplaceYN ? (list(p.FireplaceFeatures) || (p.FireplacesTotal ? String(p.FireplacesTotal) : "Yes")) : ""],
    ["Appliances", list(p.Appliances)],
    ["Features", list(p.BuildingFeatures)],
    ["Accessibility", list(p.AccessibilityFeatures)],
    ["Condition", list(p.PropertyCondition)]
  ]);

  var systems = rowsHtml([
    ["Heating", list(p.Heating)],
    ["Cooling", list(p.Cooling)],
    ["Water", list(p.WaterSource)],
    ["Sewer", list(p.Sewer)],
    ["Electric", list(p.Electric)],
    ["Utilities", list(p.Utilities)]
  ]);

  var outside = rowsHtml([
    ["Parking", [list(p.ParkingFeatures), p.ParkingTotal ? p.ParkingTotal + " spaces" : ""].filter(Boolean).join(" · ")],
    ["Lot features", list(p.LotFeatures)],
    ["View", list(p.View)],
    ["Waterfront", [p.WaterBodyName, list(p.WaterfrontFeatures)].filter(Boolean).join(" · ")],
    ["Frontage", p.FrontageLengthNumeric ? p.FrontageLengthNumeric + (p.FrontageLengthNumericUnits ? " " + p.FrontageLengthNumericUnits : "") : ""],
    ["Fencing", list(p.Fencing)],
    ["Pool", list(p.PoolFeatures)],
    ["Road", list(p.RoadSurfaceType)],
    ["Community", list(p.CommunityFeatures)],
    ["Possible use", list(p.PossibleUse)]
  ]);

  var hasMap = showAddr && p.Latitude && p.Longitude;
  var mapHtml = "";
  if (hasMap) {
    var lat = Number(p.Latitude), lng = Number(p.Longitude), d = 0.012;
    var bbox = [lng - d * 1.6, lat - d, lng + d * 1.6, lat + d].map(function (x) { return x.toFixed(5); }).join(",");
    mapHtml = '<div class="lp-map"><iframe title="Map of ' + esc(addr) + '" loading="lazy" ' +
      'src="https://www.openstreetmap.org/export/embed.html?bbox=' + bbox + '&amp;layer=mapnik&amp;marker=' + lat.toFixed(6) + ',' + lng.toFixed(6) + '"></iframe></div>' +
      '<p class="lp-map__links"><a href="https://www.google.com/maps/search/?api=1&amp;query=' + lat.toFixed(6) + ',' + lng.toFixed(6) + '" target="_blank" rel="noopener">Open in Google Maps ↗</a></p>';
  }

  var inquiry = "Hi Cédric, I'd like more information about " + (showAddr ? ddf.address(p) + ", " : "") + city + " (MLS® " + mls + ").";

  var body = '' +
    '<section class="lp-top"></section>' +
    '<div class="lp-wrap">' +
      '<a class="lp-back" href="/#listings">← All listings</a>' +
      galleryHtml(pics, addr) +
      '<div class="lp-grid">' +
        '<div class="lp-main">' +
          '<header class="lp-head">' +
            '<div class="lp-head__tags">' +
              '<span class="listing__status listing__status--' + status.toLowerCase() + '">' + esc(status) + '</span>' +
              (type ? '<span class="lp-head__type">' + esc(type) + '</span>' : '') +
            '</div>' +
            '<p class="lp-price">' + esc(price) + '</p>' +
            '<h1 class="lp-addr">' + esc(addr) + '</h1>' +
            '<p class="lp-place">' + esc(place) + '</p>' +
            (key.length ? '<ul class="lp-key">' + key.map(function (k) {
              return '<li><strong>' + esc(k[0]) + '</strong><span>' + esc(k[1]) + '</span></li>';
            }).join("") + '</ul>' : '') +
          '</header>' +
          section("about-home", land ? "About this property" : "About this home",
            remarks ? '<div class="lp-remarks"><p>' + remarksHtml(remarks) + '</p></div>' : "") +
          section("details", "Property details", overview) +
          (land ? "" : section("rooms", "Rooms", roomsHtml(p))) +
          section("building", "Building", building) +
          section("systems", land ? "Utilities" : "Heating & utilities", systems) +
          section("outside", land ? "Land & access" : "Outside & parking", outside) +
          section("location", "Location", mapHtml) +
          '<section class="lp-section lp-source">' +
            '<p>Listed by <strong>' + esc(office || "EXIT Realty Associates") + '</strong>' + (mls ? ' · MLS® ' + esc(mls) : '') + '</p>' +
            (realtorUrl ? '<p><a href="' + esc(realtorUrl) + '" target="_blank" rel="noopener">View this listing on REALTOR.ca ↗</a></p>' : '') +
            '<p class="lp-source__note">Listing data <a href="https://www.realtor.ca/" target="_blank" rel="noopener">powered by REALTOR.ca</a>. ' +
            'MLS® and REALTOR® are trademarks of CREA.<a href="#ddf-notice">*</a></p>' +
          '</section>' +
        '</div>' +
        '<aside class="lp-side" id="ask">' +
          '<div class="lp-agent">' +
            '<img class="lp-agent__photo" src="/cedric.jpg?v=1" alt="Cédric LeBlanc" width="72" height="72" />' +
            '<div>' +
              '<p class="lp-agent__name">Cédric LeBlanc</p>' +
              '<p class="lp-agent__role">REALTOR® · EXIT Realty Associates</p>' +
            '</div>' +
          '</div>' +
          '<div class="lp-agent__actions">' +
            '<a class="btn btn--gold lp-btn-block" href="tel:' + PHONE_TEL + '">Call or text ' + PHONE + '</a>' +
            '<a class="lp-agent__email" href="mailto:' + EMAIL + '?subject=' + encodeURIComponent("MLS® " + mls + " – " + (showAddr ? ddf.address(p) : city)) + '">' + EMAIL + '</a>' +
          '</div>' +
          '<form class="contact__form lp-form" id="contactForm" action="' + FORM_ACTION + '" method="POST">' +
            '<p class="lp-form__title">Ask about this ' + (land ? 'property' : 'home') + '</p>' +
            '<input type="hidden" name="_subject" value="' + esc("Listing inquiry: " + (showAddr ? ddf.address(p) + ", " : "") + city + " (MLS® " + mls + ")") + '" />' +
            '<input type="hidden" name="interest" value="Buying" />' +
            '<input type="hidden" name="listing" value="' + esc("MLS® " + mls + " – " + fullAddr) + '" />' +
            '<input type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0;height:0;width:0;" />' +
            '<div class="field"><label for="name">Your name</label><input type="text" id="name" name="name" required placeholder="e.g. Jane Doe" /></div>' +
            '<div class="field"><label for="email">Email address</label><input type="email" id="email" name="email" required placeholder="you@email.com" /></div>' +
            '<div class="field"><label for="phone">Phone</label><input type="tel" id="phone" name="phone" required placeholder="(506) 000-0000" /></div>' +
            '<div class="field"><label for="message">Message</label><textarea id="message" name="message" rows="4">' + esc(inquiry) + '</textarea></div>' +
            '<button type="submit" class="btn btn--gold btn--block" id="formSubmit">Send message</button>' +
            '<p class="form-status" id="formStatus" role="status" aria-live="polite"></p>' +
          '</form>' +
        '</aside>' +
      '</div>' +
    '</div>' +
    '<div class="lp-mobilebar">' +
      '<a class="btn btn--dark" href="tel:' + PHONE_TEL + '">Call</a>' +
      '<a class="btn btn--gold" href="#ask">Ask about this ' + (land ? 'property' : 'home') + '</a>' +
    '</div>' +
    '<div class="lp-lightbox" id="lightbox" hidden role="dialog" aria-modal="true" aria-label="Photos">' +
      '<button class="lp-lightbox__close" type="button" aria-label="Close photos">×</button>' +
      '<button class="lp-lightbox__nav lp-lightbox__prev" type="button" aria-label="Previous photo">‹</button>' +
      '<figure class="lp-lightbox__fig"><img alt="" /></figure>' +
      '<button class="lp-lightbox__nav lp-lightbox__next" type="button" aria-label="Next photo">›</button>' +
      '<p class="lp-lightbox__count" aria-live="polite"></p>' +
    '</div>' +
    '<script type="application/json" id="photoData">' +
      JSON.stringify(pics.map(function (ph) { return ph.url; })).replace(/</g, "\\u003c") +
    '</script>';

  var title = (showAddr ? ddf.address(p) + ", " : "") + [city, prov].filter(Boolean).join(", ") +
    (p.ListPrice ? " | " + money(p.ListPrice) : "") + " | Cédric LeBlanc, REALTOR®";
  var desc = (p.ListPrice ? money(p.ListPrice) + " · " : "") +
    [Number(p.BedroomsTotal) > 0 ? p.BedroomsTotal + " bed" : "", Number(p.BathroomsTotalInteger) > 0 ? p.BathroomsTotalInteger + " bath" : "", lot && land ? lot : "", type].filter(Boolean).join(" · ") +
    " in " + city + ". " + plainRemarks(remarks);
  if (desc.length > 158) desc = desc.slice(0, 155).replace(/\s+\S*$/, "") + "…";

  var ld = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    "name": title.split(" | ")[0],
    "url": canonical,
    "description": plainRemarks(remarks).slice(0, 500),
    "image": pics.slice(0, 6).map(function (ph) { return ph.url; }),
    "datePosted": p.OriginalEntryTimestamp || undefined,
    "offers": p.ListPrice ? { "@type": "Offer", "price": p.ListPrice, "priceCurrency": "CAD", "availability": "https://schema.org/InStock" } : undefined,
    "address": { "@type": "PostalAddress", "streetAddress": showAddr ? ddf.address(p) : undefined, "addressLocality": city, "addressRegion": prov, "postalCode": showAddr ? p.PostalCode : undefined, "addressCountry": "CA" },
    "provider": { "@type": "RealEstateAgent", "name": "Cédric LeBlanc", "telephone": "+1-506-233-2124", "url": SITE + "/" }
  };

  var head = '' +
    '<meta property="og:type" content="website" />\n' +
    '<meta property="og:title" content="' + esc(title.replace(" | Cédric LeBlanc, REALTOR®", "")) + '" />\n' +
    '<meta property="og:description" content="' + esc(desc) + '" />\n' +
    '<meta property="og:url" content="' + esc(canonical) + '" />\n' +
    (pics.length ? '<meta property="og:image" content="' + esc(pics[0].url) + '" />\n' : '') +
    '<meta property="og:locale" content="en_CA" />\n' +
    '<meta name="twitter:card" content="summary_large_image" />\n' +
    (pics.length ? '<link rel="preload" as="image" href="' + esc(pics[0].url) + '" />\n' : '') +
    '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + '</script>\n';

  return shell({
    title: title,
    description: desc,
    canonical: canonical,
    head: head,
    body: body,
    scripts: '<script src="/listing.js?v=' + ASSET_V + '"></script>\n'
  });
}

module.exports = async (req, res) => {
  var id = String((req.query && req.query.id) || "").trim();
  res.setHeader("Content-Type", "text/html; charset=utf-8");

  if (!/^[A-Za-z0-9-]{3,24}$/.test(id)) {
    res.setHeader("Cache-Control", "public, s-maxage=600");
    res.status(404).send(messagePage("Listing not found", "We couldn't find that listing. It may have sold or been taken off the market."));
    return;
  }

  try {
    var agent = ddf.agentFilter();
    if (!agent) {
      var e = new Error("Listings feed agent not configured.");
      e.status = 503;
      throw e;
    }
    var token = await ddf.getToken();
    var props = await ddf.getProperties(token, "ListingId eq " + ddf.odataString(id) + " and " + agent, 1);
    var p = props[0];

    if (!p || p.InternetEntireListingDisplayYN === false) {
      res.setHeader("Cache-Control", "public, s-maxage=600");
      res.status(404).send(messagePage("This listing is no longer available",
        "MLS® " + esc(id) + " has sold or is no longer on the market. Have a look at Cédric's current listings, or reach out and he'll help you find something similar."));
      return;
    }

    var offices = await ddf.officeNames([p], token);
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).send(listingPage(p, offices[p.ListOfficeKey]));
  } catch (err) {
    res.setHeader("Cache-Control", "no-store");
    res.status(err.status || 502).send(messagePage("Listing temporarily unavailable",
      "We couldn't load this listing right now. Please try again in a few minutes, or call or text Cédric at " + PHONE + "."));
  }
};

// Exposed for local rendering tests.
module.exports.listingPage = listingPage;
module.exports.messagePage = messagePage;
