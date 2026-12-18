/* ============================================================
   Shared REALTOR.ca DDF® helpers for api/listings.js (cards) and
   api/listing-page.js (one page per listing).
   The leading underscore keeps Vercel from serving this file as
   its own endpoint.
   ============================================================ */

var TOKEN_URL = "https://identity.crea.ca/connect/token";
var API_URL = "https://ddfapi.realtor.ca/odata/v1";

async function getToken() {
  var user = process.env.DDF_USERNAME;
  var pass = process.env.DDF_PASSWORD;
  if (!user || !pass) {
    var e = new Error("Listings feed not configured.");
    e.status = 503;
    throw e;
  }
  var body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: user,
    client_secret: pass,
    scope: "DDFApi_Read"
  });
  var r = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString()
  });
  if (!r.ok) throw new Error("CREA login failed (" + r.status + ")");
  var j = await r.json();
  if (!j.access_token) throw new Error("CREA login returned no token");
  return j.access_token;
}

async function getJSON(url, token) {
  var r = await fetch(url, { headers: { Authorization: "Bearer " + token, Accept: "application/json" } });
  if (!r.ok) throw new Error("DDF request failed (" + r.status + ")");
  return r.json();
}

function odataString(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }

// Only Cédric's listings: he is the listing or co-listing agent.
function agentFilter() {
  var k = process.env.DDF_AGENT_KEY;
  if (!k) return "";
  var q = odataString(k);
  return "(ListAgentKey eq " + q + " or CoListAgentKey eq " + q + ")";
}

// Pull every page of a Property query (OData paging via @odata.nextLink).
async function getProperties(token, filter, maxPages) {
  var url = API_URL + "/Property?$top=100&$orderby=ModificationTimestamp%20desc" +
    (filter ? "&$filter=" + encodeURIComponent(filter) : "");
  var out = [];
  for (var page = 0; url && page < (maxPages || 10); page++) {
    var j = await getJSON(url, token);
    out = out.concat(j.value || []);
    url = j["@odata.nextLink"] || null;
  }
  return out;
}

// Brokerage names (DDF® rules require showing the listing brokerage).
async function officeNames(props, token) {
  var keys = Array.from(new Set(props.map(function (p) { return p.ListOfficeKey; }).filter(Boolean))).slice(0, 25);
  var names = {};
  await Promise.all(keys.map(async function (k) {
    try {
      var o = await getJSON(API_URL + "/Office('" + encodeURIComponent(k) + "')", token);
      names[k] = o.OfficeName || "";
    } catch (e) { names[k] = ""; }
  }));
  return names;
}

// Every brokerage name for a set of office keys, a few requests at a time
// (used by the search index, which can span 100+ brokerages).
async function officeNamesAll(keys, token) {
  keys = Array.from(new Set(keys.filter(Boolean)));
  var names = {};
  for (var i = 0; i < keys.length; i += 10) {
    await Promise.all(keys.slice(i, i + 10).map(async function (k) {
      try {
        var o = await getJSON(API_URL + "/Office('" + encodeURIComponent(k) + "')", token);
        names[k] = o.OfficeName || "";
      } catch (e) { names[k] = ""; }
    }));
  }
  return names;
}

// Is this one of Cédric's listings (listing or co-listing agent)?
function isMine(p) {
  var k = process.env.DDF_AGENT_KEY;
  if (!k) return false;
  return [p.ListAgentKey, p.CoListAgentKey, p.CoListAgentKey2, p.CoListAgentKey3].some(function (x) { return String(x || "") === String(k); });
}

function first() {
  for (var i = 0; i < arguments.length; i++) {
    var v = arguments[i];
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return "";
}

// All photos, preferred first, then in listing order.
function photos(p) {
  var media = Array.isArray(p.Media) ? p.Media.slice() : [];
  media = media.filter(function (m) { return m && m.MediaURL && !/document|video/i.test(m.MediaCategory || ""); });
  media.sort(function (a, b) {
    if (a.PreferredPhotoYN && !b.PreferredPhotoYN) return -1;
    if (b.PreferredPhotoYN && !a.PreferredPhotoYN) return 1;
    return (a.Order || 0) - (b.Order || 0);
  });
  return media.map(function (m) { return { url: m.MediaURL, caption: m.LongDescription || "" }; });
}

function address(p) {
  var street = [p.StreetNumber, p.StreetDirPrefix, p.StreetName, p.StreetSuffix, p.StreetDirSuffix].filter(Boolean).join(" ");
  if (p.UnitNumber && street) street = p.UnitNumber + " - " + street;
  return street || (p.UnparsedAddress ? String(p.UnparsedAddress).split(",")[0] : "");
}

function statusLabel(p) {
  var s = String(first(p.StandardStatus, p.MlsStatus, "Active"));
  if (/active under contract|pending/i.test(s)) return "Pending";
  if (/closed|sold/i.test(s)) return "Sold";
  return "Active";
}

function num(n, digits) {
  return Number(n).toLocaleString("en-CA", { maximumFractionDigits: digits || 0 });
}

function lotSize(p) {
  if (!p.LotSizeArea) return "";
  var units = String(p.LotSizeUnits || "").toLowerCase();
  var n = Number(p.LotSizeArea);
  if (!isFinite(n)) return String(p.LotSizeArea);
  if (units.indexOf("acre") !== -1) return num(n, 2) + (n === 1 ? " acre" : " acres");
  if (units.indexOf("square feet") !== -1 || units === "sqft") return num(n) + " sq ft";
  if (units.indexOf("square met") !== -1) return num(n) + " m²";
  return num(n, 2) + (units ? " " + units : "");
}

function propType(p) {
  return String(first(p.PropertySubType, Array.isArray(p.PropertyType) ? p.PropertyType[0] : p.PropertyType) || "");
}

function isLand(p) { return /lot|land|vacant|acreage/i.test(propType(p)); }

function listingUrl(p) {
  return p.ListingURL ? (/^https?:/i.test(p.ListingURL) ? p.ListingURL : "https://" + p.ListingURL) : "";
}

// Shape used by the homepage listing cards.
function toCard(p, offices) {
  var pics = photos(p);
  return {
    id: p.ListingKey,
    mls: p.ListingId || "",
    status: statusLabel(p),
    type: propType(p),
    price: p.ListPrice ? String(p.ListPrice) : "",
    address: address(p),
    city: p.City || "",
    province: /^new brunswick$/i.test(p.StateOrProvince || "") ? "NB" : (p.StateOrProvince || ""),
    postal: p.PostalCode || "",
    beds: Number(p.BedroomsTotal) > 0 ? String(p.BedroomsTotal) : "",
    baths: first(p.BathroomsTotalInteger, p.BathroomsTotal) !== "" ? String(first(p.BathroomsTotalInteger, p.BathroomsTotal)) : "",
    sqft: p.LivingArea ? num(p.LivingArea) : "",
    lotSize: isLand(p) ? lotSize(p) : "",
    image: pics.length ? pics[0].url : "",
    link: listingUrl(p),
    page: p.ListingId ? "/listing/" + encodeURIComponent(p.ListingId) : "",
    brokerage: offices[p.ListOfficeKey] || "",
    lat: p.Latitude || null,
    lng: p.Longitude || null
  };
}

module.exports = {
  API_URL: API_URL,
  getToken: getToken,
  getJSON: getJSON,
  odataString: odataString,
  agentFilter: agentFilter,
  getProperties: getProperties,
  officeNames: officeNames,
  officeNamesAll: officeNamesAll,
  isMine: isMine,
  first: first,
  photos: photos,
  address: address,
  statusLabel: statusLabel,
  num: num,
  lotSize: lotSize,
  propType: propType,
  isLand: isLand,
  listingUrl: listingUrl,
  toCard: toCard
};
