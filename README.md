# Coffee Map

A map of US coffee roasters to help pick where to order beans next, plus a personal log of the bags you've bought.

- **Roasters tab:** 56 roasters on a map (Leaflet + OpenStreetMap). Search, filter by state, origin and subscription, sort by how many rankings/lists cite them, and hide roasters you've already tried.
- **My beans tab:** log each bag (roaster, bean, date, price, size, roast, rating, notes). Roasters you've bought from turn green on the map.

The bean log lives in your browser's `localStorage` only. Use **Export log** to back it up and **Import log** to restore it or move it to another device.

## Run locally

It's a static site with no build step, but it loads `data/roasters.json` with `fetch`, so open it through a server rather than as a file:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Host on GitHub Pages

Settings → Pages → Deploy from a branch → `main` / root.

## Roaster data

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

Leaflet 1.9.4 is vendored in `vendor/leaflet` (BSD-2-Clause).
