# Affiliate links and newsletter

Everything is switched by one file, `data/monetize.json`. Until you fill it in, the site behaves exactly as before: "Shop beans" goes to the roaster's own site, and the newsletter box stays hidden.

## How it works

- **Shop beans** (roaster page and Top coffees "Shop" button): if `affiliates.<roaster id>.url` is set, the link goes there, is marked `rel="sponsored"`, and the roaster page shows one line: "Affiliate link: Coffee Map may earn a commission, at no cost to you." Otherwise it goes to the roaster's site with `?utm_source=coffeemap` added, so roasters can see visits came from Coffee Map. That traffic number is what you'd show a roaster when asking them to join an affiliate program or pay for a listing later.
- **Newsletter**: when `newsletter.action` is set, a small "The Coffee Map letter" box appears at the bottom of the Roasters list and in Stats. It's a plain HTML form that posts to the provider in a new tab, so it needs no server.
- **Disclosure**: the footer in Stats says some links are affiliate links and that roasters can't pay to change awards or ranking. The FTC requires a clear disclosure near affiliate links; keep both lines.

A roaster's id is the last part of its entry in `data/roasters.json` (for example `onyx-coffee-lab`).

## Your to-do (needs your own accounts)

1. **Newsletter (Kit, free up to 10,000 subscribers).** Sign up at kit.com. Create a form (Grow → Landing Pages & Forms → New form → Inline). Open it → Embed → HTML. In that HTML, copy the `<form action="...">` URL into `newsletter.action`, and check the email input's `name` (usually `email_address`) matches `newsletter.email_field`. Set up a sending domain later if you buy one. Kit's free plan has unlimited sends and lets you sell a paid tier later (3.5% + 30¢ per sale).
2. **Affiliate networks.** Apply as a publisher (website: the live site URL). Each network reviews your site first, so apply after the newsletter box is live.
   - **Awin** (one account covers Onyx, Stumptown, Intelligentsia, Canyon Coffee, Bean Box). Awin charges new US publishers a small refundable deposit at signup.
   - **FlexOffers** (Blue Bottle, Trade Coffee, Stumptown). Free.
   - **ShareASale / Awin** for Volcanica, Koa and Lifeboost, which ship beans but aren't on our map.
3. For each approved program, make a deep link to the roaster's coffee page in the network dashboard and paste it into `affiliates.<roaster id>.url`. Commit. GitHub Pages updates in about a minute.
4. **Email roasters directly.** Many small roasters run in-house programs (UpPromote, Refersion, GoAffPro on Shopify) that aren't on any network. Award winners are the best ask: "Coffee Map lists your 2026 Good Food Award. Do you have an affiliate or referral program?"

## Search pages (SEO)

`scripts/build_pages.py` writes a plain HTML page for every roaster (`roasters/<id>.html`), every state (`states/`) and every city with 5+ roasters (`cities/`), plus `sitemap.xml`. Each page has its own title, description, share tags and LocalBusiness data, links to nearby roasters, and an "Open on the map" button (`#r=<id>` opens that roaster in the app; `#s=CA` filters to a state). `scripts/rebuild.sh` runs it, so pages stay in step with the data. Don't edit the generated folders by hand.

To get indexed: add the site in [Google Search Console](https://search.google.com/search-console) (URL prefix `https://danielxji6.github.io/coffee-map/`, verify with the HTML-file method), then submit `sitemap.xml`. Do the same in Bing Webmaster Tools. A custom domain later would help (and lets a `robots.txt` work, which it can't under `github.io/coffee-map/`); if you buy one, change `SITE` at the top of `build_pages.py`.

## Claim your listing

Set `listings.claim_url` in `data/monetize.json` to a form link and every roaster page (static and in the app) shows "Own <roaster>? Claim this listing". Empty = hidden. A free [Tally](https://tally.so) or Google Form works: ask for roaster name, their role, a work email, the page URL, and what they want changed (photos, details, new releases). No payments yet; once a few roasters claim, we can offer a paid featured spot.

## Programs found (Nov 30, 2026)

Rates come from network listings and roundup articles and change often. Confirm in the network after you're approved.

| Program | On the map | Rate | Cookie | Network |
|---|---|---|---|---|
| Onyx Coffee Lab | yes | up to 20% | 30 days | Awin |
| Stumptown | yes | 8% new, 4% returning, $5 per subscription | 7 days | Awin (also FlexOffers: 6.4% / 3.2%, $16 per subscription) |
| Blue Bottle | yes | 8% (not subscriptions or gift cards) | 30 days | FlexOffers |
| Intelligentsia | yes | not published | 7 days | Awin |
| Bean Box (Seattle, sampler subscriptions) | yes | flat fee per subscription | 30 days | Awin |
| Trade Coffee (marketplace of ~50 roasters) | no | 5% (new customers) | 30 days | FlexOffers |
| Peet's | no | 4–10% plus per-subscription bonus | varies | CJ / FlexOffers |
| Volcanica (Atlanta) | no | 10–15% | 30 days | ShareASale / in-house |
| Koa Coffee (Hawaii) | no | 10–20% | 45 days | ShareASale |
| Spirit Animal (CA) | no | 20% new, 8% returning | 30–60 days | in-house / Awin |
| Black Ink (Austin) | no | 15% | 30 days | in-house |
| Coffee Bros | no | 10%, rising with volume | — | Impact / in-house |
| Amazon Associates | — | 1% beans | 24 hours | direct (low; skip) |

La Colombe's FlexOffers program is closed. Counter Culture, Sightglass, Verve, Ritual, Equator and Partners had no public program in what we found: ask them directly.

Sources: Awin merchant profiles (Onyx 43395, Stumptown 35221, Intelligentsia 35273, Canyon 124382, Bean Box 88885), FlexOffers program pages, linkwhisper.com, uppromote.com and brandid.app coffee affiliate roundups (2026).
