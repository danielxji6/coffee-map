"""Build data/top-coffees.json from data/top-coffees.src.jsonl.

Matches each review's roaster to data/roasters.json (plus data/extra-roasters.json),
drops non-US roasters, and works out price per ounce.
Usage: python3 scripts/build_top.py
"""
import json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(__file__))
from flavors import families, roast_bucket, roast_from_text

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

tasting = {}  # review url -> {roast, process, notes} from data/flavor.src.jsonl
if os.path.exists("data/flavor.src.jsonl"):
    for line in open("data/flavor.src.jsonl"):
        t = json.loads(line)
        if not t.get("failed"):
            tasting[t["url"]] = t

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
    t = tasting.get(c["url"])
    if t:
        out[-1].update({"roast_level": t.get("roast"), "roast": roast_bucket(t.get("roast")), "process": t.get("process"),
                        "notes": t.get("notes") or [], "families": families(t.get("notes") or [])})
    if not rid:
        print("no roaster match:", c["roaster"])
out.sort(key=lambda x: -x["score"])

# Roast style and flavor families per roaster: from Coffee Review tastings where we have them,
# otherwise from roast words in the roaster's own description (marked "description").
styles = {}
for c in out:
    if c.get("roast") and c["roaster_id"]:
        s = styles.setdefault(c["roaster_id"], {"roast": [], "families": [], "source": "Coffee Review"})
        if c["roast"] not in s["roast"]:
            s["roast"].append(c["roast"])
        for f in c.get("families", []):
            if f not in s["families"]:
                s["families"].append(f)
for r in roasters:
    if r["id"] in styles:
        continue
    found = roast_from_text(" ".join(filter(None, [r.get("focus"), r.get("offerings")])))
    if found:
        styles[r["id"]] = {"roast": found, "families": [], "source": "description"}
# Roast levels and single origin / blends read from roasters' own shop pages
# (data/roast-style.src.jsonl, one line per roaster we checked).
import os, re
research = {}
if os.path.exists("data/roast-style.src.jsonl"):
    for line in open("data/roast-style.src.jsonl"):
        line = line.strip()
        if line:
            x = json.loads(line)
            research[x["id"]] = x
known_ids = {r["id"] for r in roasters}
for rid, x in research.items():
    if rid not in known_ids:
        print("roast-style: unknown roaster id", rid)
        continue
    s = styles.setdefault(rid, {"roast": [], "families": [], "source": "roaster site"})
    roast = [roast_bucket(v) for v in (x.get("roast") or []) if roast_bucket(v)]
    if roast:
        if s["source"] == "description":
            s["roast"] = []
        for v in roast:
            if v not in s["roast"]:
                s["roast"].append(v)
        if s["source"] == "description":
            s["source"] = "roaster site"
    s["offer"] = [k for k, flag in (("Single origin", x.get("single_origin")), ("Blends", x.get("blends"))) if flag]
    s["checked"] = x.get("checked")
    s["source_url"] = x.get("source_url")
# Otherwise guess single origin / blends from the roaster's own description words.
for r in roasters:
    text = " ".join(filter(None, [r.get("focus"), r.get("offerings")])).lower()
    offer = []
    if re.search(r"single[- ]origin|microlot|gesha|geisha|estate|\blots?\b", text):
        offer.append("Single origin")
    if re.search(r"\bblends?\b", text):
        offer.append("Blends")
    if offer and r["id"] in styles and "offer" not in styles[r["id"]]:
        styles[r["id"]]["offer"] = offer
    elif offer and r["id"] not in styles:
        styles[r["id"]] = {"roast": [], "families": [], "source": "description", "offer": offer}
for s in styles.values():
    s["roast"].sort(key=["Light", "Medium", "Dark"].index)
json.dump({"note": "roast = Light/Medium/Dark. source 'Coffee Review' = from reviewed coffees; 'description' = words in the roaster's own description (weaker); 'roaster site' = read from the roaster's shop page. offer = Single origin / Blends.",
           "roasters": styles}, open("data/styles.json", "w"), indent=1, ensure_ascii=False)
print(len(styles), "roaster styles,", sum(1 for s in styles.values() if s["source"] == "Coffee Review"), "from reviews")
json.dump({"source": "Coffee Review (coffeereview.com), US roasters, reviews Jul 2025 - Nov 2026", "updated": "2026-11-29", "coffees": out},
          open("data/top-coffees.json", "w"), indent=1, ensure_ascii=False)
print(len(out), "coffees")
