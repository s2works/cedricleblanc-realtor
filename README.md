# Cédric LeBlanc — REALTOR® Landing Page

A modern, elegant, mobile-first landing page for **Cédric LeBlanc**, REALTOR® with
**EXIT Realty Associates** in Dieppe, New Brunswick.

This is a duplicate of the Danie Gagnon realtor landing page, adapted for Cédric LeBlanc.

## Highlights

- **Single-page, no build step** — plain HTML/CSS/JS, deploys anywhere (Vercel, Netlify, GitHub Pages, any static host).
- **Sleek, modern design** — graphite black + brass bronze + stone palette, Oswald / Manrope typography, EXIT Realty logo on dark sections.
- **Smooth section transitions** — scroll-reveal animations, animated stat counters, hero parallax & zoom, sticky nav, scroll-progress bar.
- **Services section** — the 4 services from Cédric's current site (Homes for Sale, Home Evaluation, Buyers Guide, Sellers Guide).
- **Listings CTA** — a section linking out to Cédric's EXIT Realty profile page (kept current by the brokerage).
- **Fully responsive** — slide-in mobile menu, fluid type, single-column layouts on small screens.
- **Accessible** — semantic markup, focus states, `prefers-reduced-motion` support.

## Structure

| File | Purpose |
|------|---------|
| `index.html` | Page markup & content |
| `styles.css` | All styling & responsive rules |
| `script.js`  | Nav, scroll reveals, stat counters, hero parallax |
| `cedric.jpg` | About section headshot |
| `exit-logo-white.png` | EXIT Realty Associates brokerage logo |
| `buyers-guide.html` | Buyers Guide slideshow (served at `/buyers-guide`) |
| `sellers-guide.html` | Sellers Guide slideshow (served at `/sellers-guide`) |
| `guide.css` / `guide.js` | Shared slideshow styles and controls for both guides |

## Buyers & Sellers Guides

The two guides are HTML rebuilds of Cédric's EXIT Realty presentation decks, so the text is readable by search engines. Each slide is a `<section class="slide">` in the page; `data-chapter` groups slides in the contents menu and sets the label on the teal side panel. To edit a slide, change its text in the HTML. To add one, copy a `<section>` (numbering updates automatically). Visitors can use the arrows, keyboard, swipe, dots or the contents menu, and each slide has its own link (e.g. `/sellers-guide#24`). Without JavaScript, the slides show as one long page.

## ⚠️ Still to configure before launch

- **Contact form:** the form `action` in `index.html` is set to `https://formspree.io/f/YOUR_FORM_ID` — create a Formspree form (or similar service) for Cédric and paste the real endpoint in.
- **"See all of my listings" link:** currently points to `https://www.exitmoncton.ca/Cedric-LeBlanc` (his brokerage profile page) — replace with his direct `properties_for_agent/<id>/all` listings URL if you have his agent ID.

## Listings feed

**Live feed (REALTOR.ca DDF®):** `api/listings.js` logs in to CREA with the data feed's username and password and returns the feed's listings for the cards. Add these in Vercel → Project → Settings → Environment Variables (Production and Preview):

- `DDF_USERNAME`: data feed username
- `DDF_PASSWORD`: data feed password
- `DDF_AGENT_KEY`: Cédric's MemberKey (the feed is CREA's national pool, so this keeps only his listings). Until it is set the site keeps using the Google Sheet. Find it with `/api/listings?member=LeBlanc`.

Never commit these. Responses are cached at Vercel's edge for an hour. `/api/listings?fields=1` lists the field names the feed returns (no values) to check the mapping. If the feed isn't configured or fails, the site falls back to the Google Sheet below.

**All listings page:** `/listings` (`api/listings-index.js`, rewritten in `vercel.json`) shows every current listing in a grid, split into Homes for sale and Land & lots. Each section shows 8 cards, and a "Load more" button (`listings-page.js`) adds 8 at a time. The homepage carousels stay; a "View all listings" button under them links here. Shared page frame (head, nav, footer) is in `api/_page.js`.

**Listing pages:** each feed listing has its own page at `/listing/<MLS® number>` (e.g. `/listing/NB150047`), rendered on the server by `api/listing-page.js` (`vercel.json` rewrites the URL). It has a photo gallery with a full-screen viewer (`listing.js`), the description, rooms, building, heating/utility and lot details, a map, and an "Ask about this home" form that sends to the same leads sheet as the contact form. Styles are in `listing.css`. A listing that has sold or been taken down shows a "no longer available" page. `/listings-sitemap.xml` (`api/listings-sitemap.js`) lists the current listing pages for search engines and is referenced in `robots.txt`. Shared CREA code is in `api/_ddf.js`.

**Google Sheet (fallback):**

The Listings section pulls live from a published Google Sheet, same as the Danie Gagnon site. `SHEET_ID` in `script.js` points to:
<https://docs.google.com/spreadsheets/d/1fBBEdocjds6n-AdynnDR4zNJjWU0p0-0zPu_AkQpFBs/edit>

For it to load, the sheet must be shared as "Anyone with the link — Viewer", and the first tab needs a header row with (any of, case-insensitive): `status`, `price`, `address`, `city`, `province`, `postal code`, `beds`, `baths`, `sqft`, `image`, `link`, `featured`, `order`. If the sheet is private or the fetch fails, the section silently falls back to sample listing cards.

## Contact details on the page

Pulled from Cédric LeBlanc's public EXIT Realty / REALTOR.ca profiles:

- 📞 (506) 233-2124 · ✉️ cedric@exitmoncton.ca
- Monday to Friday 9am–5pm, Saturday & Sunday closed
- Instagram [@cedricleblanc.realtor](https://www.instagram.com/cedricleblanc.realtor/) · [Facebook](https://www.facebook.com/p/Cedric-LeBlanc-Real-Estate-61550345272494/) · [REALTOR.ca profile](https://www.realtor.ca/agent/2195400/cedric-leblanc-260-champlain-st-dieppe-new-brunswick-e1a1p3)

## Run locally

```bash
# any static server, e.g.
python3 -m http.server 8000
# then open http://localhost:8000
```

---

*Each office independently owned & operated. Not intended to solicit properties already listed for sale.*

## Homepage versions

| Version | Section order (D = dark, L = light) | Code |
|---|---|---|
| **v1** | Hero · About · Stats (D) · Services (L) · Approach (D) · Listings (L) · Areas banner · Reviews (L) · Contact (D) | commit `c0cf003` on `main` |
| **v2** | Hero · About · Stats (D) · **Reviews (L)** · Services (L) · Approach (D) · Listings (L) · Areas banner · Contact (D) | commit `829e202` on `main` |
| **v3** (current) | Hero · About · Stats (D) · Reviews (L) · **Services (D)** · **Approach (L)** · **Areas banner** · Listings (L) · Contact (D) | the "Homepage v3" PR, right after `829e202` |

- v2 moves Reviews up, right after About.
- v3 keeps that order, flips the colours (Services dark, Approach light), and moves the "Where I Work" banner above Listings, so the page alternates dark and light all the way down.
- The menu and footer (in `index.html` and `api/_page.js`) read About, Reviews, Services, Approach, Listings, Let's Talk since v2.

**To go back** to an earlier version, restore the three homepage files from its commit and bump the `styles.css?v=` number:

    git checkout <commit> -- index.html styles.css api/_page.js

(`c0cf003` for v1, `829e202` for v2.) Check `git log` for later changes to those files first, so you don't undo them.

The phone "compact layout" block at the end of `styles.css` (smaller type and spacing at 520px and below) was added after v3. If you restore an older `styles.css`, copy that block back in so phones keep the shorter page.
