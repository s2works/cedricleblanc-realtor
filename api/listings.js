/* ============================================================
   /api/listings — Cédric's listings from REALTOR.ca DDF®
   ------------------------------------------------------------
   Logs in to CREA's identity server with the data feed's
   username/password (Vercel environment variables, never in code),
   pulls Cédric's active listings from the DDF® Web API and returns
   them in the shape the site's listing cards use. Each card links
   to its own page on the site, /listing/<MLS® number>
   (api/listing-page.js).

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
   (no values), to check the mapping against the real feed.
   /api/listings?member=LeBlanc lists REALTOR® members with that last
   name and their MemberKey (public roster data), to find DDF_AGENT_KEY.
   ============================================================ */

var ddf = require("./_ddf");

module.exports = async (req, res) => {
  var q = req.query || {};
  try {
    if (!process.env.DDF_AGENT_KEY && !q.fields && !q.member) {
      var e = new Error("Listings feed agent not configured.");
      e.status = 503;
      throw e;
    }

    var token = await ddf.getToken();

    if (q.member) {
      var name = String(q.member).slice(0, 60);
      var m = await ddf.getJSON(ddf.API_URL + "/Member?$top=50&$filter=" +
        encodeURIComponent("MemberLastName eq " + ddf.odataString(name)), token);
      var members = (m.value || []).map(function (x) {
        return { key: x.MemberKey, first: x.MemberFirstName, last: x.MemberLastName,
          city: x.MemberCity, province: x.MemberStateOrProvince, officeKey: x.OfficeKey };
      });
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({ count: members.length, members: members });
      return;
    }

    var props = await ddf.getProperties(token, ddf.agentFilter());

    if (q.fields) {
      var keys = {};
      props.slice(0, 5).forEach(function (p) { Object.keys(p).forEach(function (k) { keys[k] = true; }); });
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({ count: props.length, fields: Object.keys(keys).sort() });
      return;
    }

    var offices = await ddf.officeNames(props, token);
    var listings = props.map(function (p) { return ddf.toCard(p, offices); });

    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).json({ source: "REALTOR.ca DDF", updated: new Date().toISOString(), listings: listings });
  } catch (err) {
    res.setHeader("Cache-Control", "no-store");
    res.status(err.status || 502).json({ error: String(err.message || err) });
  }
};
