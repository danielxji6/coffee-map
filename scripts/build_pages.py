#!/usr/bin/env python3
"""Build static, crawlable pages so search engines can find each roaster.

Writes (all generated, safe to delete and rebuild):
  roasters/<id>.html      one page per roaster
  states/index.html       list of states
  states/<st>.html        roasters in a state, grouped by city
  cities/<st>-<city>.html cities with 5 or more roasters
  sitemap.xml (submit it in Google Search Console; a robots.txt only works at a domain root)

Run from the repo root after data changes (rebuild.sh does this):
  python3 scripts/build_pages.py
"""
import html
import json
import os
import re
import shutil
from collections import defaultdict
from datetime import date

SITE = "https://danielxji6.github.io/coffee-map/"
CITY_MIN = 5

STATES = {
    "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California", "CO": "Colorado",
    "CT": "Connecticut", "DE": "Delaware", "DC": "Washington, DC", "FL": "Florida", "GA": "Georgia", "HI": "Hawaii",
    "ID": "Idaho", "IL": "Illinois", "IN": "Indiana", "IA": "Iowa", "KS": "Kansas", "KY": "Kentucky",
    "LA": "Louisiana", "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota",
    "MS": "Mississippi", "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada", "NH": "New Hampshire",
    "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York", "NC": "North Carolina", "ND": "North Dakota",
    "OH": "Ohio", "OK": "Oklahoma", "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island",
    "SC": "South Carolina", "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont",
    "VA": "Virginia", "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming",
    "PR": "Puerto Rico",
}

e = lambda s: html.escape(str(s if s is not None else ""), quote=True)


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def rank_text(a):
    r = a.get("rank")
    if isinstance(r, int):
        return f"#{r}"
    r = str(r or "")
    return r[:1].upper() + r[1:]


def award_score(a):
    r = a.get("rank")
    if r == 1:
        s = 100
    elif r in ("winner", "gold", "category winner"):
        s = 90
    elif isinstance(r, int):
        s = 75 if r <= 10 else 60
    elif r == "finalist":
        s = 40
    else:
        s = 50
    return s + ((a.get("year") or 2000) - 2000) * 0.5


def award_line(a):
    cat = a.get("category") if a.get("category") and a.get("category") != "Coffee" else ""
    where = a.get("region") if a.get("region") not in (None, "US", "World") else ""
    head = " ".join(x for x in [str(a.get("year") or ""), a.get("award", "")] if x)
    tail = " · ".join(x for x in [rank_text(a), cat, where, a.get("item") or ""] if x)
    return f"{head}: {tail}" if tail else head


def shop(r, aff):
    a = aff.get(r["id"]) or {}
    if a.get("url"):
        return a["url"], "sponsored noopener", True
    w = r.get("website")
    if not w:
        return None, None, False
    if not re.match(r"^https?://", w):
        w = "https://" + w
    sep = "&" if "?" in w else "?"
    return (w if "utm_source=" in w else f"{w}{sep}utm_source=coffeemap"), "noopener", False


def page(title, desc, path, body, depth, extra_head=""):
    up = "../" * depth
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{SITE}{path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Coffee Map">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{SITE}{path}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>☕</text></svg>">
<link rel="stylesheet" href="{up}pages.css">
{extra_head}</head>
<body>
<header class="top"><a href="{up}" class="brand">Coffee Map</a><a href="{up}states/" class="nav">Browse by state</a></header>
<main>
{body}
</main>
<footer>
<p>Roaster places include data from <a href="https://overturemaps.org" rel="noopener">Overture Maps Foundation</a> (CDLA-Permissive-2.0). Awards from Roast Magazine, Good Food Awards, Coffee Review, Global Coffee Awards, U.S. Roasters Championship and USA Today. Some shop links are affiliate links: Coffee Map may earn a commission at no cost to you. Roasters can't pay to change their awards or ranking.</p>
</footer>
</body>
</html>
"""


def row(r, depth):
    up = "../" * depth
    best = r["awards"][0] if r["awards"] else None
    cred = f'<span class="cred">{e(award_line(best))}</span>' if best else (
        f'<span class="cred plain">{e(r["mentions"][0])}</span>' if r.get("mentions") else "")
    return (f'<li><a href="{up}roasters/{e(r["id"])}.html"><b>{e(r["name"])}</b>'
            f'<span class="sub">{e(", ".join(x for x in [r.get("city"), r.get("state")] if x))}</span>{cred}</a></li>')


def order(rs):
    return sorted(rs, key=lambda r: (-(award_score(r["awards"][0]) if r["awards"] else 0), -len(r.get("mentions") or []), r["name"].lower()))


def main():
    data = json.load(open("data/roasters.json"))
    roasters = data["roasters"] if isinstance(data, dict) else data
    try:
        top = json.load(open("data/top-coffees.json")).get("coffees", [])
    except FileNotFoundError:
        top = []
    try:
        cfg = json.load(open("data/monetize.json"))
    except FileNotFoundError:
        cfg = {}
    aff = cfg.get("affiliates") or {}
    claim = (cfg.get("listings") or {}).get("claim_url") or ""

    reviews = defaultdict(list)
    for c in top:
        if c.get("roaster_id"):
            reviews[c["roaster_id"]].append(c)
    for r in roasters:
        r["awards"] = sorted(r.get("awards") or [], key=award_score, reverse=True)
        r["reviews"] = sorted(reviews.get(r["id"], []), key=lambda c: -c["score"])
        r["mentions"] = r.get("mentions") or []

    by_state = defaultdict(list)
    by_city = defaultdict(list)
    for r in roasters:
        if r.get("state") in STATES:
            by_state[r["state"]].append(r)
            if r.get("city"):
                by_city[(r["state"], r["city"])].append(r)
    city_pages = {k: f"cities/{slug(k[0])}-{slug(k[1])}.html" for k, v in by_city.items() if len(v) >= CITY_MIN}

    for d in ("roasters", "states", "cities"):
        shutil.rmtree(d, ignore_errors=True)
        os.makedirs(d)

    urls = [("", "weekly"), ("states/", "weekly")]

    # Roaster pages
    for r in roasters:
        st = r.get("state", "")
        city = r.get("city", "")
        place = f"{city}, {st}" if city else st
        best = r["awards"][0] if r["awards"] else None
        bits = []
        if best:
            bits.append(award_line(best) + ".")
        if r["reviews"]:
            bits.append(f'Top Coffee Review score {r["reviews"][0]["score"]} points.')
        if r.get("focus"):
            bits.append(r["focus"].rstrip(".") + ".")
        desc = f"{r['name']} is a coffee roaster in {place}. " + " ".join(bits)
        desc = desc[:300]
        title = f"{r['name']}, coffee roaster in {place} | Coffee Map"

        href, rel, is_aff = shop(r, aff)
        ckey = (st, city)
        city_link = f'<a href="../{city_pages[ckey]}">{e(city)}</a>' if ckey in city_pages else e(city)
        state_link = f'<a href="../states/{st.lower()}.html">{e(STATES.get(st, st))}</a>' if st in STATES else e(st)
        locs = f" · {r['locations']} locations" if (r.get("locations") or 0) > 1 else ""
        parts = [f'<p class="crumbs"><a href="../states/">States</a> / {state_link}</p>',
                 f'<h1>{e(r["name"])}</h1>',
                 f'<p class="sub">{city_link}, {e(st)}{locs}</p>']
        acts = []
        if href:
            acts.append(f'<a class="btn primary" href="{e(href)}" rel="{rel}" target="_blank">Shop beans</a>')
        acts.append(f'<a class="btn" href="../#r={e(r["id"])}">Open on the map</a>')
        parts.append(f'<p class="actions">{"".join(acts)}</p>')
        if is_aff:
            parts.append('<p class="fine">Affiliate link: Coffee Map may earn a commission, at no cost to you.</p>')
        if r.get("focus"):
            parts.append(f'<p class="lead">{e(r["focus"])}</p>')
        if r.get("roaster_confidence") == "medium" or r.get("source") == "overture":
            parts.append('<p class="fine">Found in public place listings and not yet checked by hand. It may be a café that doesn\'t roast.</p>')
        if r["awards"]:
            parts.append("<h2>Awards</h2><ul class=\"plain\">" + "".join(f"<li>{e(award_line(a))}</li>" for a in r["awards"]) + "</ul>")
        if r["reviews"]:
            parts.append("<h2>Coffee Review scores</h2><ul class=\"plain\">" + "".join(
                f'<li><b>{c["score"]}</b> {e(c["coffee"])} · {e(c.get("price", ""))} · {e(c.get("date", ""))}'
                f'{" · " + e(", ".join(c["notes"][:5])) if c.get("notes") else ""} '
                f'<a href="{e(c["url"])}" rel="noopener">Review</a></li>' for c in r["reviews"]) + "</ul>")
        if r["mentions"]:
            parts.append("<h2>Press</h2><ul class=\"plain\">" + "".join(f"<li>{e(m)}</li>" for m in r["mentions"]) + "</ul>")
        about = []
        if r.get("offerings"):
            about.append(f"<dt>Beans</dt><dd>{e(r['offerings'])}</dd>")
        origins = [o for o in (r.get("origins") or []) if o and o != "Unknown"]
        if origins:
            about.append(f"<dt>Origins</dt><dd>{e(', '.join(origins))}</dd>")
        if r.get("subscription") in ("yes", "no"):
            about.append(f"<dt>Subscription</dt><dd>{'Yes' if r['subscription'] == 'yes' else 'No'}</dd>")
        if about:
            parts.append("<h2>About</h2><dl>" + "".join(about) + "</dl>")
        near = [x for x in by_city.get(ckey, []) if x["id"] != r["id"]]
        if near:
            parts.append(f"<h2>More roasters in {e(city)}</h2><ul class=\"list\">" + "".join(row(x, 1) for x in order(near)[:8]) + "</ul>")
        owner = (f'<a href="{e(claim)}" rel="noopener" target="_blank">Claim this listing</a> to add photos, fix details or tell us about new releases.'
                 if claim else "")
        if owner:
            parts.append(f'<p class="owner">Own {e(r["name"])}? {owner}</p>')

        ld = {"@context": "https://schema.org", "@type": "LocalBusiness", "name": r["name"],
              "address": {"@type": "PostalAddress", "addressLocality": city, "addressRegion": st, "addressCountry": "US"},
              "url": SITE + f"roasters/{r['id']}.html"}
        if r.get("website"):
            ld["sameAs"] = [r["website"]]
        if r.get("lat") is not None:
            ld["geo"] = {"@type": "GeoCoordinates", "latitude": r["lat"], "longitude": r["lng"]}
        head = '<script type="application/ld+json">' + json.dumps(ld).replace("</", "<\\/") + "</script>\n"
        with open(f"roasters/{r['id']}.html", "w") as f:
            f.write(page(title, desc, f"roasters/{r['id']}.html", "\n".join(parts), 1, head))
        urls.append((f"roasters/{r['id']}.html", "monthly"))

    # State pages
    for st, rs in sorted(by_state.items()):
        name = STATES[st]
        n = len(rs)
        won = sum(1 for r in rs if r["awards"])
        cities = defaultdict(list)
        for r in rs:
            cities[r.get("city") or "Other"].append(r)
        big = sorted(cities.items(), key=lambda kv: (-len(kv[1]), kv[0]))
        body = [f'<p class="crumbs"><a href="../states/">States</a></p>',
                f"<h1>Coffee roasters in {e(name)}</h1>",
                f'<p class="lead">{n:,} roasters in {e(name)}' + (f", {won} with awards." if won else ".") +
                f' <a href="../#s={st}">See them on the map</a>.</p>']
        aw = order([r for r in rs if r["awards"]])[:12]
        if aw:
            body.append("<h2>Award winners</h2><ul class=\"list\">" + "".join(row(r, 1) for r in aw) + "</ul>")
        body.append("<h2>By city</h2>")
        for c, crs in big:
            k = (st, c)
            head = f'<a href="../{city_pages[k]}">{e(c)}</a>' if k in city_pages else e(c)
            body.append(f'<h3 id="{slug(c)}">{head} <span class="n">{len(crs)}</span></h3><ul class="list">' + "".join(row(r, 1) for r in order(crs)) + "</ul>")
        desc = f"All {n:,} coffee roasters in {name} on one map, with their awards and Coffee Review scores." + (
            f" Top: {', '.join(r['name'] for r in aw[:3])}." if aw else "")
        with open(f"states/{st.lower()}.html", "w") as f:
            f.write(page(f"Coffee roasters in {name} ({n:,}) | Coffee Map", desc, f"states/{st.lower()}.html", "\n".join(body), 1))
        urls.append((f"states/{st.lower()}.html", "weekly"))

    # City pages
    for (st, c), p in sorted(city_pages.items()):
        rs = order(by_city[(st, c)])
        name = f"{c}, {st}"
        body = [f'<p class="crumbs"><a href="../states/">States</a> / <a href="../states/{st.lower()}.html">{e(STATES[st])}</a></p>',
                f"<h1>Coffee roasters in {e(name)}</h1>",
                f'<p class="lead">{len(rs)} roasters in {e(c)}, award winners first.</p>',
                '<ul class="list">' + "".join(row(r, 1) for r in rs) + "</ul>"]
        top3 = ", ".join(r["name"] for r in rs[:3])
        with open(p, "w") as f:
            f.write(page(f"Coffee roasters in {name} ({len(rs)}) | Coffee Map",
                         f"{len(rs)} coffee roasters in {name}, with awards and scores. Including {top3}.", p, "\n".join(body), 1))
        urls.append((p, "weekly"))

    # State index
    items = "".join(f'<li><a href="{st.lower()}.html"><b>{e(STATES[st])}</b><span class="sub">{len(rs):,} roasters</span></a></li>'
                    for st, rs in sorted(by_state.items(), key=lambda kv: STATES[kv[0]]))
    with open("states/index.html", "w") as f:
        f.write(page("US coffee roasters by state | Coffee Map",
                     f"Browse {len(roasters):,} US coffee roasters by state and city, with their awards and scores.",
                     "states/", f'<h1>Coffee roasters by state</h1><p class="lead">{len(roasters):,} US roasters.</p><ul class="list cols">{items}</ul>', 1))

    today = date.today().isoformat()
    with open("sitemap.xml", "w") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
        for u, freq in urls:
            f.write(f"<url><loc>{SITE}{u}</loc><lastmod>{today}</lastmod><changefreq>{freq}</changefreq></url>\n")
        f.write("</urlset>\n")
    print(f"{len(roasters)} roaster pages, {len(by_state)} states, {len(city_pages)} cities, {len(urls)} urls in sitemap")


if __name__ == "__main__":
    main()
