/* ============================================================
   Cédric's search region: southeast New Brunswick + Rogersville.
   Defined by the first three characters of the postal code
   (Canada Post "FSA"), grouped into the areas shown in the
   search filter. Moncton, Dieppe and Riverview get their own
   entries by town name.

   To add a community later, add its FSA to the right group.
   The leading underscore keeps Vercel from serving this file.
   ============================================================ */

var GROUPS = [
  { id: "greater-moncton", name: "Greater Moncton (surrounding)", fsa: ["E1A", "E1B", "E1C", "E1E", "E1G", "E1H", "E1J", "E1K", "E1P"] },
  { id: "shediac", name: "Shediac & the coast", fsa: ["E4P", "E4R", "E4N", "E4M"] },
  { id: "kent", name: "Bouctouche, Richibucto & Kent", fsa: ["E4S", "E4W", "E4X", "E4V", "E4T", "E4U"] },
  { id: "sackville", name: "Sackville, Memramcook & Salisbury", fsa: ["E4L", "E4K", "E4J"] },
  { id: "albert", name: "Hillsborough, Petitcodiac & Albert", fsa: ["E4H", "E4Z", "E3H"] },
  { id: "rogersville", name: "Rogersville area", fsa: ["E4Y"] }
];

// The three core towns, matched by the listing's City.
var TOWNS = [
  { id: "moncton", name: "Moncton", match: /^moncton$/i },
  { id: "dieppe", name: "Dieppe", match: /^dieppe$/i },
  { id: "riverview", name: "Riverview", match: /^riverview$/i }
];

// Order of the area filter.
var AREAS = TOWNS.map(function (t) { return { id: t.id, name: t.name }; })
  .concat(GROUPS.map(function (g) { return { id: g.id, name: g.name }; }));

var FSA_TO_GROUP = {};
GROUPS.forEach(function (g) { g.fsa.forEach(function (f) { FSA_TO_GROUP[f] = g.id; }); });

function fsa(postal) {
  return String(postal || "").replace(/\s/g, "").slice(0, 3).toUpperCase();
}

// Area id for a listing, or "" when it's outside the region.
function areaOf(p) {
  var g = FSA_TO_GROUP[fsa(p.PostalCode)];
  if (!g) return "";
  var city = String(p.City || "").trim();
  for (var i = 0; i < TOWNS.length; i++) {
    if (TOWNS[i].match.test(city)) return TOWNS[i].id;
  }
  return g;
}

// A box around the region, used to narrow the feed query
// (exact membership is then checked by postal code).
var BOX = { latMin: 45.5, latMax: 47.0, lngMin: -65.85, lngMax: -63.7 };

function boxFilter() {
  return "Latitude ge " + BOX.latMin + " and Latitude le " + BOX.latMax +
    " and Longitude ge " + BOX.lngMin + " and Longitude le " + BOX.lngMax;
}

module.exports = { AREAS: AREAS, GROUPS: GROUPS, areaOf: areaOf, fsa: fsa, boxFilter: boxFilter, BOX: BOX };
