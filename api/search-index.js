/* ============================================================
   /api/search-index — every active listing in Cédric's search
   region (southeast NB + Rogersville, see api/_region.js), from
   the REALTOR.ca DDF® national shared pool, in a compact shape
   for the /search page.

   Built from the feed at most once an hour: the response is
   cached at Vercel's edge (s-maxage=3600) and served stale while
   it rebuilds (stale-while-revalidate), so visitors never wait on
   CREA. Only the first request after a deploy builds it fresh.

   Each item (short keys keep the download small):
     m  MLS® number          p  price          t  property type
     k  kind: house|condo|land|multi|commercial|other
     b  beds   ba baths   s  sq ft   l  lot size (land only)
     a  street address ("" when the seller hides it)
     c  city   r  area id  la/lg  map position (omitted when hidden)
     i  first photo   o  brokerage index into `offices`
     me 1 when it's Cédric's listing   d  days since listed
   ============================================================ */

var ddf = require("./_ddf");
var region = require("./_region");

var FIELDS = [
  "ListingKey", "ListingId", "ListPrice", "PropertySubType", "CommonInterest", "StructureType",
  "City", "PostalCode", "StreetNumber", "StreetDirPrefix", "StreetName", "StreetSuffix", "StreetDirSuffix",
  "UnitNumber", "UnparsedAddress", "BedroomsTotal", "BathroomsTotalInteger", "LivingArea",
  "LotSizeArea", "LotSizeUnits", "Latitude", "Longitude", "ListOfficeKey", "ListAgentKey",
  "CoListAgentKey", "CoListAgentKey2", "CoListAgentKey3", "InternetEntireListingDisplayYN",
  "InternetAddressDisplayYN", "OriginalEntryTimestamp", "StandardStatus", "Media"
].join(",");

function kind(p) {
  var t = String(ddf.propType(p) || "");
  if (/vacant|land|lot|acreage|recreational|agricultur/i.test(t)) return "land";
  if (/multi/i.test(t)) return "multi";
  if (/business|office|retail|industrial|institutional|commercial/i.test(t)) return "commercial";
  if (/single family/i.test(t)) return /condo|strata/i.test(String(p.CommonInterest || "")) ? "condo" : "house";
  return "other";
}

function firstPhoto(p) {
  var pics = ddf.photos(p);
  return pics.length ? pics[0].url : "";
}

async function build() {
  var token = await ddf.getToken();
  var url = ddf.API_URL + "/Property?$top=100&$select=" + encodeURIComponent(FIELDS) +
    "&$filter=" + encodeURIComponent(region.boxFilter());
  var props = [];
  for (var page = 0; url && page < 80; page++) {
    var j = await ddf.getJSON(url, token);
    props = props.concat(j.value || []);
    url = j["@odata.nextLink"] || null;
  }

  var now = Date.now();
  var rows = [];
  props.forEach(function (p) {
    if (p.InternetEntireListingDisplayYN === false) return;
    if (/closed|sold|expired|withdrawn|cancel/i.test(String(p.StandardStatus || ""))) return;
    var area = region.areaOf(p);
    if (!area || !p.ListingId) return;
    rows.push({ p: p, area: area });
  });

  var officeKeys = rows.map(function (r) { return r.p.ListOfficeKey; });
  var names = await ddf.officeNamesAll(officeKeys, token);
  var offices = [], officeIdx = {};
  function office(k) {
    if (!k || !names[k]) return -1;
    if (!(k in officeIdx)) { officeIdx[k] = offices.length; offices.push(names[k]); }
    return officeIdx[k];
  }

  var items = rows.map(function (r) {
    var p = r.p;
    var showAddr = p.InternetAddressDisplayYN !== false;
    var k = kind(p);
    var it = {
      m: p.ListingId,
      p: Number(p.ListPrice) || 0,
      t: ddf.propType(p),
      k: k,
      c: p.City || "",
      r: r.area,
      a: showAddr ? ddf.address(p) : "",
      i: firstPhoto(p),
      o: office(p.ListOfficeKey),
      d: p.OriginalEntryTimestamp ? Math.max(0, Math.floor((now - Date.parse(p.OriginalEntryTimestamp)) / 86400000)) : 9999
    };
    if (Number(p.BedroomsTotal) > 0) it.b = Number(p.BedroomsTotal);
    if (Number(p.BathroomsTotalInteger) > 0) it.ba = Number(p.BathroomsTotalInteger);
    if (Number(p.LivingArea) > 0) it.s = Math.round(Number(p.LivingArea));
    if (k === "land") { var lot = ddf.lotSize(p); if (lot) it.l = lot; }
    if (showAddr && p.Latitude && p.Longitude) { it.la = Math.round(p.Latitude * 1e5) / 1e5; it.lg = Math.round(p.Longitude * 1e5) / 1e5; }
    if (ddf.isMine(p)) it.me = 1;
    return it;
  });

  return { updated: new Date().toISOString(), areas: region.AREAS, offices: offices, items: items };
}

module.exports = async (req, res) => {
  try {
    var t0 = Date.now();
    var data = await build();
    if (req.query && req.query.stats) {
      // Counts only (no listing data), to check the index.
      var by = function (f) { var o = {}; data.items.forEach(function (it) { var k = f(it); o[k] = (o[k] || 0) + 1; }); return o; };
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({ ms: Date.now() - t0, total: data.items.length, bytes: JSON.stringify(data).length,
        offices: data.offices.length, mine: data.items.filter(function (it) { return it.me; }).length,
        noPhoto: data.items.filter(function (it) { return !it.i; }).length,
        noMap: data.items.filter(function (it) { return !it.la; }).length,
        byArea: by(function (it) { return it.r; }), byKind: by(function (it) { return it.k; }) });
      return;
    }
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).json(data);
  } catch (err) {
    res.setHeader("Cache-Control", "no-store");
    res.status(err.status || 502).json({ error: "Search listings are temporarily unavailable." });
  }
};

module.exports.kind = kind;
