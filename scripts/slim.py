"""Shrink the roaster database for the website.

Usage: python3 scripts/slim.py SOURCE.json data/roasters.json
Drops empty fields and build-only fields, and rounds coordinates.
"""
import json, sys

KEEP = ["id", "name", "city", "state", "region", "lat", "lng", "website", "focus", "offerings",
        "origins", "subscription", "awards", "award_count", "mentions", "location_note",
        "unverified", "source", "roaster_confidence", "locations"]

src, dst = sys.argv[1], sys.argv[2]
data = json.load(open(src))
import os
try:  # hand-added roasters (e.g. from Coffee Review) that the database is missing
    import os
    extra = json.load(open(os.path.join(os.path.dirname(dst), "extra-roasters.json")))["roasters"]
except FileNotFoundError:
    extra = []
known = {r["id"] for r in data["roasters"]}
try:  # award corrections/additions built by scripts/build_awards.py
    updates = json.load(open(os.path.join(os.path.dirname(dst), "award-updates.json")))
except FileNotFoundError:
    updates = {"remove": [], "add": []}

def apply_awards(r):
    awards = [a for a in (r.get("awards") or []) if not any(
        u["id"] == r["id"] and a.get("award") == u["award"] and a.get("year") == u["year"] and a.get("rank") == u["rank"]
        for u in updates["remove"])]
    awards += [u["award"] for u in updates["add"] if u["id"] == r["id"]]
    r = dict(r, awards=awards, award_count=len(awards))
    return r
out = []
for r in [apply_awards(x) for x in data["roasters"] + [e for e in extra if e["id"] not in known]]:
    s = {}
    for k in KEEP:
        v = r.get(k)
        if v in (None, "", [], 0) and k not in ("lat", "lng"):
            continue
        if v is None and k in ("lat", "lng"):
            continue
        if k in ("lat", "lng"):
            v = round(v, 5)
        if k == "awards":
            v = [{kk: vv for kk, vv in a.items() if vv not in (None, "")} for a in v]
        s[k] = v
    out.append(s)
meta = {k: data[k] for k in ("generated", "notes", "license", "sources") if k in data}
meta["count"] = len(out)
meta["roasters"] = out
with open(dst, "w") as f:
    json.dump(meta, f, separators=(",", ":"), ensure_ascii=False)
print(len(out), "roasters written to", dst)
