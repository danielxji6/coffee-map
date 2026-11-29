"""Build data/award-updates.json from award source files.

Currently: 2026 Good Food Awards coffee winners (data/gfa-2026.src.jsonl, from
https://goodfoodfdn.org/awards/winners/2026/coffee/). Winners replace that roaster's
2026 finalist entry. scripts/slim.py applies the updates when it builds roasters.json.
Usage: python3 scripts/build_awards.py
"""
import json

IDS = {  # Good Food Awards name -> roaster id
    "Boxcar Coffee Roasters": "boxcar-coffee-roasters",
    "Crimson Coffee": "crimson-cup-coffee-tea",  # Crimson Cup, Columbus OH (was a 2026 finalist)
    "Driftaway Coffee": "driftaway-coffee",
    "Drink Coffee Do Stuff": "drink-coffee-do-stuff",
    "Equator Coffees": "equator-coffees",
    "Evermore Coffee": "evermore-coffee-roasters",
    "Keia & Martyn's Coffee": "keia-martyns-coffee",
    "Linea Caffe": "linea-caffe",
    "Little Waves Coffee Roasters": "little-waves-coffee-roasters",
    "Magnolia Coffee": "magnolia-coffee",
    "Mikava": "mikava",
    "Noble Coyote Coffee Roasters": "noble-coyote-coffee-roasters",
    "Partners Coffee": "partners-coffee",
}
add, winners = [], set()
for line in open("data/gfa-2026.src.jsonl"):
    w = json.loads(line)
    rid = IDS[w["roaster"]]
    winners.add(rid)
    add.append({"id": rid, "award": {"award": "Good Food Awards", "year": 2026, "category": "Coffee", "rank": "winner",
                                      "region": "US", "item": w["coffee"]}})
remove = [{"id": rid, "award": "Good Food Awards", "year": 2026, "rank": "finalist"} for rid in sorted(winners)]
json.dump({"sources": ["https://goodfoodfdn.org/awards/winners/2026/coffee/"], "remove": remove, "add": add},
          open("data/award-updates.json", "w"), indent=1, ensure_ascii=False)
print(len(add), "awards for", len(winners), "roasters")
