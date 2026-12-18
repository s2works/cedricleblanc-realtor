// TEMPORARY (preview only): sizes the listing search. Removed before merge.
var ddf = require("./_ddf");
module.exports = async (req, res) => {
  var q = req.query || {};
  res.setHeader("Cache-Control", "no-store");
  try {
    var token = await ddf.getToken();
    var t0 = Date.now();
    if (q.raw) {
      var j = await ddf.getJSON(ddf.API_URL + "/Property?" + q.raw, token);
      res.status(200).json({ ms: Date.now() - t0, count: j["@odata.count"], next: j["@odata.nextLink"] || null,
        n: (j.value || []).length, sample: (j.value || []).slice(0, 2) });
      return;
    }
    var filter = q.filter || "StateOrProvince eq 'New Brunswick'";
    var url = ddf.API_URL + "/Property?$top=" + Number(q.top || 100) + "&$select=" +
      encodeURIComponent("ListingKey,City,PostalCode,ListPrice,PropertySubType,Latitude,Longitude,StandardStatus,SubdivisionName,ListAgentKey") +
      "&$filter=" + encodeURIComponent(filter);
    var all = [], pages = 0, max = Number(q.pages || 60);
    while (url && pages < max && Date.now() - t0 < 50000) {
      var r = await ddf.getJSON(url, token); all = all.concat(r.value || []); url = r["@odata.nextLink"] || null; pages++;
    }
    function tally(f) { var o = {}; all.forEach(function (p) { var k = f(p) || "?"; o[k] = (o[k] || 0) + 1; });
      return Object.entries(o).sort(function (a, b) { return b[1] - a[1]; }); }
    res.status(200).json({ ms: Date.now() - t0, pages: pages, more: !!url, total: all.length,
      byFSA: tally(function (p) { return String(p.PostalCode || "").replace(/\s/g, "").slice(0, 3).toUpperCase(); }),
      byCity: q.cities ? tally(function (p) { return p.City; }) : undefined,
      fsaTowns: (function () { var o = {}; all.forEach(function (p) { var f = String(p.PostalCode || "").replace(/\s/g, "").slice(0, 3).toUpperCase(); var c = p.City || "?";
        o[f] = o[f] || {}; o[f][c] = (o[f][c] || 0) + 1; });
        var out = {}; Object.keys(o).forEach(function (f) { out[f] = Object.entries(o[f]).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 5).map(function (x) { return x[0] + " " + x[1]; }).join(", "); }); return out; })(),
      radius: (function () { var lat0 = 46.0878, lng0 = -64.7782; function km(p) { var R = 6371, dl = (p.Latitude - lat0) * Math.PI / 180, dg = (p.Longitude - lng0) * Math.PI / 180;
        var a = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(lat0 * Math.PI / 180) * Math.cos(p.Latitude * Math.PI / 180) * Math.sin(dg / 2) * Math.sin(dg / 2); return 2 * R * Math.asin(Math.sqrt(a)); }
        var o = {}; [30, 50, 60, 80, 100].forEach(function (r) { o[r + "km"] = all.filter(function (p) { return p.Latitude && km(p) <= r; }).length; }); return o; })(),
      byType: tally(function (p) { return p.PropertySubType; }),
      byStatus: tally(function (p) { return p.StandardStatus; }),
      withGeo: all.filter(function (p) { return p.Latitude && p.Longitude; }).length });
  } catch (e) { res.status(502).json({ error: String(e.message || e) }); }
};
