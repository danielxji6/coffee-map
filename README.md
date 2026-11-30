# Coffee Map

**Live site:** https://danielxji6.github.io/coffee-map/

A map of 3,072 US coffee roasters with their awards, to help pick where to order beans next, plus a personal log of the bags you've bought.

- **Roasters:** by default shows the 217 roasters with awards or press mentions. Switch to *All roasters* for the full list. Award winners have gold pins and show their best award up front, for example "2025 Global Coffee Awards: #1 Overall, US & Canada". Search, filter by region, state, award, origin and subscription, and sort by most awarded or newest award. Nearby pins group into clusters when zoomed out.
- **Top coffees:** US coffees that scored 92+ on Coffee Review (every review Sep–Nov 2026, plus 94+ reviews sampled back to Jul 2025), sortable by score, price per ounce or bag price. Tap the roaster to jump to it on the map, or "Log this bag" to prefill your log. Roasters with a recent score show it on their card. Rebuild with `python3 scripts/build_top.py` after adding lines to `data/top-coffees.src.jsonl`.
- **Shipping:** free-shipping minimums, flat rates and subscription deals for 30 top roasters, read from their sites on Nov 29, 2026 (`data/shipping.json`, source lines in `data/shipping.src.jsonl`). Roaster cards show them, *Filters* can limit to cheap free shipping, and Top coffees can sort by price for one bag delivered.
- **2026 Good Food Awards winners:** the 15 winning coffees from the official list replace those roasters' finalist entries (`data/gfa-2026.src.jsonl` → `scripts/build_awards.py` → `data/award-updates.json`, applied by `scripts/slim.py`).
- **Roast and flavor:** roast level (Light / Medium / Dark) and flavor families (fruity, floral, chocolate, caramel & nutty, spice, boozy, woody) from Coffee Review tasting notes (`data/flavor.src.jsonl`), or from roast words in a roaster's description. Filter roasters and Top coffees by them. **Matches my taste** uses the bags you rated 4★+ (roast, your tasting notes, and Coffee Review notes when the bean is a top coffee). Built into `data/styles.json` by `scripts/build_top.py`.
- **Want to try:** tap ☆ on any roaster. These show as blue pins.
- **My beans:** log each bag (roaster, bean, origin, roast, date, price, size, rating, notes). Rate with one tap, or use "Bought again". Roasters you've bought from turn green.
- **Stats:** bags, spend, average rating, favorite origins, rating by roaster and spending by month.
- **Flag bad data:** in a roaster's details, flag it as not a roaster, closed, wrong location or wrong info. Flagged roasters are hidden, and the flags go in your backup so fixes can be added to the data.

Your log, want-to-try list and flags live only in your browser's `localStorage`. Use **Stats → Export backup** to keep them or move them to another device.

## Affiliate links and newsletter

See [MONETIZE.md](MONETIZE.md). Both are off until `data/monetize.json` is filled in. The same file covers the per-roaster search pages (`roasters/`, `states/`, `cities/`, built by `scripts/build_pages.py`) and the "Claim this listing" link.

## Run locally

It's a static site with no build step, but it loads `data/roasters.json` with `fetch`, so open it through a server rather than as a file:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Host on GitHub Pages

Settings → Pages → Deploy from a branch → `main` / root.

## Roaster data

`data/roasters.json` is built from the project's roaster database with `python3 scripts/slim.py SOURCE.json data/roasters.json`. See `data/DATABASE.md` (where the 3,072 places come from, and how a place counts as a roaster) and `data/RESEARCH.md` (award and press sources).

Place data includes [Overture Maps Foundation](https://overturemaps.org) data under CDLA-Permissive-2.0.

### Older schema notes

`data/roasters.json` holds `{ "roasters": [ ... ] }`. Each roaster:

| field | notes |
|---|---|
| `id`, `name`, `city`, `state` | required |
| `lat`, `lng` | approximate city centers for now |
| `website` | |
| `focus` | string (or array of strings) |
| `offerings` | free text on the beans/blends they sell |
| `origins` | array of countries |
| `subscription` | `yes` / `no` / `unknown` |
| `citations` | array of strings (or `{source, detail, url}` objects) |
| `citation_count` | used for "Most cited first" |
| `unverified` | which fields still need checking |

An optional `beans: [{name, origin, process, roast, notes}]` array is also shown if present. See `data/RESEARCH.md` for sources and what's verified versus guessed.

The map is a zoomable SVG of US states and county lines (`data/us-states.json`, `data/us-counties.json`, built from us-atlas 3.0.1, US Census Bureau boundaries) drawn with d3-geo 3.1.1 (ISC), vendored in `vendor/d3/`. Interstates and highways (`data/us-interstates.json`, `data/us-highways.json`) come from Natural Earth 1:10m roads (public domain). City names come from the roaster data. No map tile server is used.
