"""Build data/top-coffees.json from data/top-coffees.src.jsonl.

Matches each review's roaster to data/roasters.json (plus data/extra-roasters.json),
drops non-US roasters, and works out price per ounce.
Usage: python3 scripts/build_top.py
"""
import json, re, unicodedata

NON_US = {"El Gran Café", "El Gran Cafe", "DeerFriend Coffee Company", "Euphora Coffee"}  # Guatemala, Taiwan
ALIASES = {  # Coffee Review name -> roaster id in the database
    "Roadmap CoffeeWorks": "roadmap-coffeeworks-roastery-tasting-room-and-drive-thru",
    "Topeca Coffee": "topeca-coffee-roastery",
    "Indaba Coffee Roasters": "indaba-coffee-roasters",
}

def key(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"&", " and ", s)
    s = re.sub(r"[^a-z0-9 ]", " ", s)
    s = re.sub(r"\b(coffee|roasters?|roastery|roasting|company|co|the|and|specialty)\b", " ", s)
    return " ".join(s.split())

roasters = json.load(open("data/roasters.json"))["roasters"] + json.load(open("data/extra-roasters.json"))["roasters"]
by_key = {}
for r in roasters:
    by_key.setdefault(key(r["name"]), r["id"])

def ounces(price):
    m = re.search(r"/\s*([\d.]+)\s*(ounces?|oz|grams?|g)\b", price)
    if not m:
        return None
    n = float(m.group(1))
    return round(n / 28.3495, 2) if m.group(2).startswith("g") else n

out, seen = [], set()
for line in open("data/top-coffees.src.jsonl"):
    c = json.loads(line)
    if c["roaster"] in NON_US or c["url"] in seen:
        continue
    seen.add(c["url"])
    usd = re.match(r"\$([\d.]+)", c["price"])
    oz = ounces(c["price"])
    rid = ALIASES.get(c["roaster"]) or by_key.get(key(c["roaster"]))
    out.append({
        "score": c["score"], "coffee": c["coffee"], "roaster": c["roaster"], "roaster_id": rid,
        "price": c["price"], "price_usd": float(usd.group(1)) if usd else None, "oz": oz,
        "per_oz": round(float(usd.group(1)) / oz, 2) if usd and oz else None,
        "date": c["date"], "url": c["url"], "best_value": c.get("list") == "Best value",
    })
    if not rid:
        print("no roaster match:", c["roaster"])
out.sort(key=lambda x: -x["score"])
json.dump({"source": "Coffee Review (coffeereview.com), US roasters, reviews Jul 2025 - Nov 2026", "updated": "2026-11-29", "coffees": out},
          open("data/top-coffees.json", "w"), indent=1, ensure_ascii=False)
print(len(out), "coffees")
