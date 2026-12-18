/* ============================================================
   Shared page frame for server-rendered pages (listing pages and
   the /listings index): <head>, nav, footer, message pages.
   The leading underscore keeps Vercel from serving this file.
   ============================================================ */

var SITE = "https://www.cedricleblancrealtor.ca";
var ASSET_V = "20261218-5";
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

/* ---------- Page pieces ---------- */

function navHtml(cta) {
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
        '<a href="/#reviews">Reviews</a>' +
        '<a href="/#services">Services</a>' +
        '<a href="/#approach">Approach</a>' +
        '<a href="/listings">Listings</a>' +
        '<a href="' + (cta || "/#contact") + '" class="nav__cta">Let\'s Talk</a>' +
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
        '<a href="/#about">About</a><a href="/#reviews">Reviews</a><a href="/#services">Services</a><a href="/#approach">Approach</a>' +
        '<a href="/listings">Listings</a><a href="/#contact">Let\'s Talk</a>' +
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
    '<link rel="stylesheet" href="/styles.css?v=20261218-8" />\n' +
    '<link rel="stylesheet" href="/listing.css?v=' + ASSET_V + '" />\n' +
    '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 100 100\'%3E%3Crect width=\'100\' height=\'100\' rx=\'10\' fill=\'%2322252b\'/%3E%3Ctext x=\'50\' y=\'68\' font-family=\'Arial,sans-serif\' font-weight=\'700\' font-size=\'46\' fill=\'%2300acbc\' text-anchor=\'middle\'%3ECL%3C/text%3E%3C/svg%3E" />\n' +
    '<script>window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };</script>\n' +
    '<script defer src="/_vercel/insights/script.js"></script>\n' +
    '</head>\n<body class="lp">\n' +
    navHtml(opts.cta) + '\n<main>' + opts.body + '</main>\n' + footerHtml() + '\n' +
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
          '<a class="btn btn--dark" href="/listings">See current listings</a>' +
          '<a class="btn lp-btn-outline" href="tel:' + PHONE_TEL + '">Call or text ' + PHONE + '</a>' +
        '</div>' +
      '</section>'
  });
}

module.exports = {
  SITE: SITE, ASSET_V: ASSET_V, PHONE: PHONE, PHONE_TEL: PHONE_TEL, EMAIL: EMAIL, FORM_ACTION: FORM_ACTION,
  esc: esc, money: money, shell: shell, messagePage: messagePage
};
