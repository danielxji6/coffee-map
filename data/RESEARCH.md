# US coffee roaster research (Nov 29, 2026)

56 US roasters compiled from awards, a cupping-score ranking, and press "best of" lists. Files:

- `roasters.json`: map-ready (`lat`/`lng`, city, state, website, focus, offerings, origins, subscription, citations)
- `roasters.csv`: same data, flat

## What is verified vs guessed

- **Verified (from sources read):** roaster name, the award or list that cites it, and for award winners the city/state.
- **Guessed (general knowledge, needs checking):** website, focus/style, offerings, origins, subscription (`yes`/`unknown`), and `lat`/`lng`, which are approximate city centers, not shop addresses. Every record carries an `unverified` field listing these.

## Sources

| Source | What it gives |
|---|---|
| [Roast Magazine Roaster of the Year](https://www.roastmagazine.com/roasteroftheyear) 2023–2027 ([2027](https://dailycoffeenews.com/2026/10/19/roast-magazine-announces-2027-roaster-of-the-year-winners/), [2026](https://roastmagazine.com/stories/roast-magazine-announces-2026-roaster-of-the-year-winners), [2025](https://www.roastmagazine.com/stories/roast-magazine-announces-2025-roaster-of-the-year-winners), [2024](https://dailycoffeenews.com/2023/10/18/roast-magazine-announces-2024-roaster-of-the-year-winners)) | Industry's main roaster award, judged on quality, sourcing and operations |
| [Good Food Awards](https://dailycoffeenews.com/2026/01/30/20-u-s-roasters-named-2026-good-food-awards-coffee-finalists/) 2024 winners, 2026 finalists | Blind-tasted coffees plus sustainability criteria |
| [Coffee Review Top 50 of 2025](https://www.coffeereview.com/top-50-coffees-2025/) | Highest cupping scores; skews to rare Geshas and Hawaiian coffees. Many entries are Taiwanese, so only US roasters I could place were kept |
| [Chowhound 2025](https://www.chowhound.com/1796418/best-coffee-roasters-america/), [Gear Patrol](https://www.gearpatrol.com/food/a442840/best-coffee-roasters-america/) | Editorial "best roasters" lists |
| [America's Test Kitchen 2025](https://www.americastestkitchen.com/taste_tests/2790-the-best-coffee-subscription-services), [Saveur](https://www.saveur.com/best-coffee-subscriptions) | Subscription taste tests (Stumptown won ATK) |

## Takeaways for choosing beans

- **Most cited across sources:** Blue Bottle, Black & White, Corvus, Counter Culture, Driftaway, Equator, Intelligentsia, Onyx, Verve, Utopian.
- **Very light, clarity-focused:** Sey, Heart, Passenger, George Howell, Sweet Bloom, Black & White.
- **Rare and high-scoring lots (Geshas, experimental processing):** JBC, Red Rooster, Corvus, Klatch, Mostra, Paradise, Onyx.
- **Organic or regenerative:** Equator, Utopian, Wonderstate, Dean's Beans, Linea.
- **Subscription-first:** Driftaway (taste-profile matching), Stumptown, Counter Culture.

## Gaps

- 2026 Good Food Awards *winners* weren't in the sources I read, so only the finalists are included.
- Wirecutter's full subscription guide wasn't readable, and only Black & White is attributed to it.
- Sprudge and Bon Appétit lists weren't covered.
