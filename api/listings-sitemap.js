/* /listings-sitemap.xml (rewritten here by vercel.json): one URL per
   current listing page, so search engines find them. */
var ddf = require("./_ddf");

module.exports = async (req, res) => {
  var urls = [];
  try {
    if (ddf.agentFilter()) {
      var token = await ddf.getToken();
      var props = await ddf.getProperties(token, ddf.agentFilter());
      urls = props.filter(function (p) { return p.ListingId && p.InternetEntireListingDisplayYN !== false; })
        .map(function (p) {
          return "  <url><loc>https://www.cedricleblancrealtor.ca/listing/" + encodeURIComponent(p.ListingId) + "</loc>" +
            (p.ModificationTimestamp ? "<lastmod>" + String(p.ModificationTimestamp).slice(0, 10) + "</lastmod>" : "") +
            "</url>";
        });
    }
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
  }
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.status(200).send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.join("\n") + (urls.length ? "\n" : "") + "</urlset>\n");
};
