# US coffee roaster database (Nov 29, 2026)

**3,072 US roasters** in all 50 states plus DC. Same JSON schema as `roaster-research/roasters.json`, so the map can load `roasters.json` directly.

## Where the data comes from

| Source | Records | License |
|---|---|---|
| `roaster-research/roasters.json` (curated, awards and press) | 118, copied unchanged | ours |
| Press-list names (Stacker, Colipse, Coffee Bros), located via Overture | 99 | ours |
| [Overture Maps Places](https://docs.overturemaps.org/guides/places), release 2026-11-18.0 | 2,855 | CDLA-Permissive-2.0 (credit "Overture Maps Foundation") |
| [alexcarpenter/us-coffee-roasters](https://www.npmjs.com/package/@alexcarpenter/us-coffee-roasters) (319 entries) | used to cross-check; 176 matched | MIT |

Overture pulls together Meta and Microsoft place data. It's the only big open dataset this cloud session could reach; OpenStreetMap's Overpass API was blocked here.

## How a place counts as a roaster

Daniel's rule is that a roaster buys green beans and roasts them, and cafés that only serve someone else's coffee don't count. Applied as:
- **`roaster_confidence: high`**: Overture tags it `coffee_roastery`, or its name says Roasters, Roastery, or Roasting.
- **`medium`** (12 records, a guess): big chains whose cafés Overture tags as roasteries (Starbucks, Peet's, Dutch Bros, Caribou, Philz, PJ's, Biggby). Each chain is one record, placed at one of its stores.
- Dropped: closed places, single places with Overture confidence under 0.5, chains that don't roast in the US, and street-corner chain branches.
- Each company appears once. Locations are grouped by website domain, or by name plus state. `locations` says how many places were merged.

## Accuracy (guesses marked)

- From a spot check of about 25 random records, I'd guess **10 to 15% are cafés that don't roast**, for example a café named "Roasted Bean". This hasn't been verified one by one.
- For Overture records, lat/lng are real place points. For research records, lat/lng are city centers. Every record lists what is unverified.
- Focus, origins, and subscription are empty for Overture records.

## Not included yet: `candidates-to-review.json`

- 196 places with "roast" in the name that are probably cafés
- 51 press-list names that weren't found in Overture
- 143 alexcarpenter entries that didn't match (no coordinates)

## Rebuild

`scripts/scan.py` reads Overture from S3, then `scripts/build.py` and `scripts/post.py` merge the sources.
