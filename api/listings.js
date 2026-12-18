/* ============================================================
   /api/listings — Cédric's listings from REALTOR.ca DDF®
   ------------------------------------------------------------
   Logs in to CREA's identity server with the data feed's
   username/password (Vercel environment variables, never in code),
   pulls the feed's active listings from the DDF® Web API and returns
   them in the shape the site's listing cards already use.

   Environment variables (Vercel → Project → Settings → Environment Variables):
     DDF_USERNAME    data feed username   (required)
     DDF_PASSWORD    data feed password   (required)
     DDF_AGENT_KEY   Cédric's MemberKey: only his listings are shown
                     (the feed is CREA's national pool). Until it is set,
                     /api/listings answers 503 and the site keeps using
                     the Google Sheet.

   Responses are cached at Vercel's edge for 1 hour so CREA isn't
   called on every page view.

   Debug: /api/listings?fields=1 lists the field names CREA returns
   (no values), to check the mapping below against the real feed.
   /api/listings?member=LeBlanc lists REALTOR® members with that last
   name and their MemberKey (public roster data), to find DDF_AGENT_KEY.
   ============================================================ */

var TOKEN_URL = "https://identity.crea.ca/connect/token";
var API_URL = "https://ddfapi.realtor.ca/odata/v1";

async function getToken(user, pass) {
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

// Pull every page of the feed (OData paging via @odata.nextLink).
async function getAllProperties(token, filter) {
  var url = API_URL + "/Property?$top=100&$orderby=ModificationTimestamp%20desc" +
    (filter ? "&$filter=" + encodeURIComponent(filter) : "");
  var out = [];
  for (var page = 0; url && page < 10; page++) {
    var j = await getJSON(url, token);
    out = out.concat(j.value || []);
    url = j["@odata.nextLink"] || null;
  }
  return out;
}

function first() {
  for (var i = 0; i < arguments.length; i++) {
    var v = arguments[i];
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return "";
}

function photo(p) {
  var media = Array.isArray(p.Media) ? p.Media.slice() : [];
  media = media.filter(function (m) { return m && m.MediaURL; });
  media.sort(function (a, b) {
    if (a.PreferredPhotoYN && !b.PreferredPhotoYN) return -1;
    if (b.PreferredPhotoYN && !a.PreferredPhotoYN) return 1;
    return (a.Order || 0) - (b.Order || 0);
  });
  return media.length ? media[0].MediaURL : "";
}

function address(p) {
  var street = [p.StreetNumber, p.StreetName, p.StreetSuffix].filter(Boolean).join(" ");
  if (p.UnitNumber && street) street = p.UnitNumber + " - " + street;
  return street || (p.UnparsedAddress ? String(p.UnparsedAddress).split(",")[0] : "");
}

function statusLabel(p) {
  var s = String(first(p.StandardStatus, p.MlsStatus, "Active"));
  if (/active under contract|pending/i.test(s)) return "Pending";
  if (/closed|sold/i.test(s)) return "Sold";
  return "Active";
}

function lotSize(p) {
  if (!p.LotSizeArea) return "";
  var units = String(p.LotSizeUnits || "").toLowerCase();
  var n = Number(p.LotSizeArea);
  if (!isFinite(n)) return String(p.LotSizeArea);
  if (units.indexOf("acre") !== -1) return n.toLocaleString("en-CA", { maximumFractionDigits: 2 }) + " acres";
  if (units.indexOf("square feet") !== -1 || units === "sqft") return n.toLocaleString("en-CA", { maximumFractionDigits: 0 }) + " sq ft";
  return n.toLocaleString("en-CA", { maximumFractionDigits: 2 }) + (units ? " " + units : "");
}

function toCard(p, offices) {
  var type = first(p.PropertySubType, Array.isArray(p.PropertyType) ? p.PropertyType[0] : p.PropertyType);
  var area = p.LivingArea ? Number(p.LivingArea).toLocaleString("en-CA", { maximumFractionDigits: 0 }) : "";
  return {
    id: p.ListingKey,
    mls: p.ListingId || "",
    status: statusLabel(p),
    type: String(type || ""),
    price: p.ListPrice ? String(p.ListPrice) : "",
    address: address(p),
    city: p.City || "",
    province: /^new brunswick$/i.test(p.StateOrProvince || "") ? "NB" : (p.StateOrProvince || ""),
    postal: p.PostalCode || "",
    beds: Number(p.BedroomsTotal) > 0 ? String(p.BedroomsTotal) : "",
    baths: first(p.BathroomsTotalInteger, p.BathroomsTotal) !== "" ? String(first(p.BathroomsTotalInteger, p.BathroomsTotal)) : "",
    sqft: area,
    lotSize: /lot|land|vacant|acreage/i.test(String(type)) ? lotSize(p) : "",
    image: photo(p),
    link: p.ListingURL ? (/^https?:/i.test(p.ListingURL) ? p.ListingURL : "https://" + p.ListingURL) : "",
    brokerage: offices[p.ListOfficeKey] || "",
    lat: p.Latitude || null,
    lng: p.Longitude || null
  };
}

// Look up brokerage names (DDF® rules require showing the listing brokerage).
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

module.exports = async (req, res) => {
  var user = process.env.DDF_USERNAME;
  var pass = process.env.DDF_PASSWORD;
  if (!user || !pass) {
    res.status(503).json({ error: "Listings feed not configured." });
    return;
  }

  try {
    var token = await getToken(user, pass);
    var q = req.query || {};

    if (q.member) {
      var name = String(q.member).slice(0, 60);
      var m = await getJSON(API_URL + "/Member?$top=50&$filter=" +
        encodeURIComponent("MemberLastName eq " + odataString(name)), token);
      var members = (m.value || []).map(function (x) {
        return { key: x.MemberKey, first: x.MemberFirstName, last: x.MemberLastName,
          city: x.MemberCity, province: x.MemberStateOrProvince, officeKey: x.OfficeKey };
      });
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({ count: members.length, members: members });
      return;
    }

    var agentKey = process.env.DDF_AGENT_KEY;
    if (!agentKey && !q.fields) {
      res.setHeader("Cache-Control", "no-store");
      res.status(503).json({ error: "Listings feed agent not configured." });
      return;
    }
    var filter = agentKey
      ? "ListAgentKey eq " + odataString(agentKey) + " or CoListAgentKey eq " + odataString(agentKey)
      : "";
    var props = await getAllProperties(token, filter);

    if (q.raw) { // TEMP debug, removed before PR
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json(props.filter(function (p) { return p.ListingId === q.raw; })[0] || null);
      return;
    }

    if (q.fields) {
      var keys = {};
      props.slice(0, 5).forEach(function (p) { Object.keys(p).forEach(function (k) { keys[k] = true; }); });
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({ count: props.length, fields: Object.keys(keys).sort() });
      return;
    }

    var offices = await officeNames(props, token);
    var listings = props.map(function (p) { return toCard(p, offices); });

    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).json({ source: "REALTOR.ca DDF", updated: new Date().toISOString(), listings: listings });
  } catch (err) {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: String(err.message || err) });
  }
};
