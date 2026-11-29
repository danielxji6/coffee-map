// Coffee Map
// Roasters load from data/roasters.json. Your bean log, want-to-try list and flags
// are saved in this browser's localStorage.
(function () {
  'use strict';

  const DATA_URL = 'data/roasters.json';
  const TOP_URL = 'data/top-coffees.json';
  const SHIP_URL = 'data/shipping.json';
  const STYLE_URL = 'data/styles.json';
  const COVERAGE_URL = 'data/coverage.json';
  // Same flavor families as scripts/flavors.py, used to read your own tasting notes.
  const FAMILIES = {"Fruity": ["berry", "berries", "cherry", "citrus", "orange", "lemon", "lime", "grapefruit", "tangerine", "mandarin", "peach", "apricot", "plum", "mango", "pineapple", "passion", "tropical", "papaya", "grape", "apple", "pear", "lychee", "raisin", "currant", "pomegranate", "guava", "melon", "nectarine", "kumquat", "fruit", "date", "fig", "cranberry", "yuzu", "persimmon", "banana", "coconut", "kiwi", "tamarind", "zest"], "Floral": ["jasmine", "rose", "lavender", "honeysuckle", "lilac", "magnolia", "hibiscus", "floral", "blossom", "gardenia", "freesia", "violet", "bergamot", "lily", "narcissus", "orchid", "frangipani", "geranium", "neroli", "wisteria", "verbena", "plumeria", "elderflower", "chamomile", "lemongrass"], "Chocolate": ["chocolate", "cocoa", "cacao", "mocha", "fudge", "brownie"], "Caramel & nutty": ["caramel", "toffee", "honey", "molasses", "brown sugar", "maple", "butterscotch", "nougat", "almond", "hazelnut", "walnut", "nutty", "nuts", "pecan", "marzipan", "praline", "vanilla", "sugar", "syrup", "baking", "graham", "malt", "pastry", "biscuit", "cookie", "panela", "pistachio", "chestnut", "macadamia", "halvah", "honeycomb", "sugarcane", "cane", "cashew", "brittle", "muscovado"], "Spice": ["cinnamon", "clove", "ginger", "nutmeg", "cardamom", "pepper", "anise", "spice", "allspice", "baking spice", "saffron", "turmeric", "coriander", "thyme", "basil"], "Boozy": ["wine", "winey", "rum", "whiskey", "brandy", "liqueur", "champagne", "sherry", "bourbon barrel", "cognac", "sake", "boozy"], "Woody & earthy": ["cedar", "sandalwood", "tobacco", "oak", "wood", "earthy", "smoky", "smoke", "leather", "incense", "spruce", "myrrh"]};
  const FAMILY_ICON = { Fruity: '🍓', Floral: '🌸', Chocolate: '🍫', 'Caramel & nutty': '🌰', Spice: '🌶️', Boozy: '🍷', 'Woody & earthy': '🌲' };
  function familiesOf(text) {
    const t = ' ' + String(text || '').toLowerCase() + ' ';
    return Object.keys(FAMILIES).filter((f) => FAMILIES[f].some((w) => new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(t)));
  }
  function flavHtml(roasts, fams) {
    const r = (roasts || []).map((x) => `<span class="roast">${esc(x)}</span>`).join('');
    const f = (fams || []).map((x) => `<span>${esc(x)}</span>`).join('');
    return r || f ? `<div class="flav">${r}${f}</div>` : '';
  }
  // A five-step roast scale, like the one printed on a bag label.
  const ROAST_STEP = { light: 1, 'medium-light': 2, 'medium light': 2, medium: 3, 'medium-dark': 4, 'medium dark': 4, dark: 5 };
  function roastMeter(levels) {
    const steps = new Set();
    (levels || []).forEach((l) => {
      const k = String(l).toLowerCase().trim();
      const n = ROAST_STEP[k];
      if (n) steps.add(n);
      else if (k.includes('light')) steps.add(1);
      else if (k.includes('dark')) steps.add(5);
      else if (k.includes('medium')) steps.add(3);
    });
    if (!steps.size) return '';
    const name = (levels || []).join(', ');
    return `<span class="meter" role="img" aria-label="Roast: ${esc(name)}">${[1, 2, 3, 4, 5].map((i) => `<i class="r${i}${steps.has(i) ? ' on' : ''}"></i>`).join('')}</span><span class="meter-txt">${esc(name)}</span>`;
  }
  function specHtml(rows) {
    const body = rows.filter((r) => r && r[1]).map(([k, v]) => `<div class="row"><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('');
    return body ? `<dl class="spec">${body}</dl>` : '';
  }
  const KEYS = { log: 'coffee-map.log.v1', wish: 'coffee-map.wish.v1', flags: 'coffee-map.flags.v1', ui: 'coffee-map.ui.v1' };
  const PAGE = 60;
  const FLAG_REASONS = { 'not-roaster': 'Not a roaster', closed: 'Closed', location: 'Wrong location', info: 'Wrong info' };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s ?? '').trim().toLowerCase();
  const money = (n) => '$' + Number(n || 0).toFixed(2);
  const dollars = (n) => '$' + (Number(n) % 1 ? Number(n).toFixed(2) : Number(n));
  function shipText(s) {
    if (!s) return '';
    if (s.free_shipping_over === 0) return 'Free shipping';
    if (s.free_shipping_over != null) return `Free shipping over ${dollars(s.free_shipping_over)}`;
    if (s.flat_shipping != null) return `Shipping ${dollars(s.flat_shipping)}`;
    return '';
  }
  // What one bag costs delivered, and how many bags reach free shipping.
  function deliveredText(price, s) {
    if (!s || price == null) return '';
    if (s.free_shipping_over === 0 || (s.free_shipping_over != null && price >= s.free_shipping_over)) return 'ships free';
    const parts = [];
    if (s.flat_shipping != null) parts.push(`${money(price + s.flat_shipping)} delivered`);
    if (s.free_shipping_over != null) parts.push(`${Math.ceil(s.free_shipping_over / price)} bags ship free`);
    return parts.join(' · ');
  }

  // ---------- Storage ----------
  function load(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { note('Could not save in this browser. Export a backup from Stats to keep your data.'); }
  }
  let log = load(KEYS.log, []);
  if (!Array.isArray(log)) log = [];
  let wish = load(KEYS.wish, {}); // id -> ISO date added
  let flags = load(KEYS.flags, {}); // id -> {reason, at, name}
  const saveLog = () => save(KEYS.log, log);
  const saveWish = () => save(KEYS.wish, wish);
  const saveFlags = () => save(KEYS.flags, flags);

  // ---------- State ----------
  let roasters = [];
  let byId = new Map();
  let selectedId = null;
  let shown = PAGE;
  let lastFiltered = [];
  let topCoffees = [];

  // ---------- Awards ----------
  function rankText(a) {
    if (typeof a.rank === 'number') return `#${a.rank}`;
    const r = String(a.rank || '');
    return r ? r.charAt(0).toUpperCase() + r.slice(1) : '';
  }
  function awardScore(a) {
    let s;
    if (a.rank === 1) s = 100;
    else if (a.rank === 'winner' || a.rank === 'gold' || a.rank === 'category winner') s = 90;
    else if (typeof a.rank === 'number') s = a.rank <= 10 ? 75 : 60;
    else if (a.rank === 'finalist') s = 40;
    else s = 50;
    return s + ((a.year || 2000) - 2000) * 0.5;
  }
  // "2025 Global Coffee Awards: #1 Overall (best roaster in region), US & Canada"
  function awardLabel(a) {
    const where = a.region && a.region !== 'US' && a.region !== 'World' ? `, ${a.region}` : '';
    const cat = a.category && a.category !== 'Coffee' ? ` ${a.category}` : '';
    const item = !cat && a.item ? ` · ${a.item}` : '';
    return `${a.year || ''} ${a.award}: ${rankText(a)}${cat}${where}${item}`.trim();
  }
  function awardTitle(a) {
    const where = a.region && a.region !== 'US' && a.region !== 'World' ? ` (${a.region})` : '';
    return `${rankText(a)}${a.category && a.category !== 'Coffee' ? ' · ' + a.category : ''}${where}`;
  }

  // ---------- Normalize data ----------
  function normalize(r, i) {
    const awards = (r.awards || []).slice().sort((a, b) => awardScore(b) - awardScore(a));
    let mentions = r.mentions || (r.citations && !r.awards ? r.citations.map((c) => (typeof c === 'string' ? c : c.source)) : []);
    // Records from the area-by-area search carry the local sources they were found in
    // (e.g. "wweek", "kqed"). Those say where we found it, not that a critic picked it.
    let foundIn = [];
    if (r.source === 'area-list' || r.source === 'overture') { foundIn = mentions; mentions = []; }
    // Bare source slugs like "tablejourney" are also search sources, not press picks.
    foundIn = foundIn.concat(mentions.filter((m) => /^[a-z0-9-]+$/.test(m)));
    mentions = mentions.filter((m) => !/^[a-z0-9-]+$/.test(m)).map((m) => m.replace(/^Colipse /, 'Colipse Coffee blog: '));
    const out = {
      ...r,
      id: r.id || `r${i}`,
      focusText: Array.isArray(r.focus) ? r.focus.join(', ') : (r.focus || ''),
      origins: r.origins || [],
      awards,
      award_count: awards.length,
      mentions,
      foundIn,
      topAward: awards[0] || null,
      latestYear: awards.reduce((m, a) => Math.max(m, a.year || 0), 0),
      subscription: r.subscription && r.subscription !== 'unknown' ? r.subscription : (r.ship && r.ship.subscription === true ? 'yes' : r.ship && r.ship.subscription === false ? 'no' : 'unknown'),
      pick: awards.length > 0 || mentions.length > 0 || r.source === 'research' || r.source === 'press+overture' || (r.reviews || []).length > 0,
      reviews: r.reviews || [],
      bestScore: (r.reviews || []).reduce((m, c) => Math.max(m, c.score), 0),
    };
    out.hay = norm([out.name, out.city, out.state, out.region, out.focusText, out.offerings, ...out.origins,
      ...awards.map(awardLabel), ...awards.map((a) => a.item), ...mentions, ...out.reviews.map((c) => c.coffee)].filter(Boolean).join(' '));
    return out;
  }

  const triedCount = (r) => {
    const n = norm(r.name);
    return log.filter((e) => e.roasterId === r.id || norm(e.roaster) === n).length;
  };
  let triedCache = new Map();
  function refreshTried() {
    triedCache = new Map();
    for (const e of log) {
      const r = e.roasterId ? byId.get(e.roasterId) : roasters.find((x) => norm(x.name) === norm(e.roaster));
      if (r) triedCache.set(r.id, (triedCache.get(r.id) || 0) + 1);
    }
  }
  const tried = (r) => triedCache.get(r.id) || 0;

  // ---------- Map ----------
  const map = L.map('map', { zoomControl: false });
  if (window.matchMedia('(min-width: 900px)').matches) L.control.zoom({ position: 'topright' }).addTo(map);
  else map.attributionControl.setPosition('topright');
  // Fit the lower 48 into the part of the screen the panel leaves free.
  const fitUS = () => {
    const wide = window.matchMedia('(min-width: 900px)').matches;
    const sh = document.getElementById('sidebar').getBoundingClientRect();
    map.fitBounds([[24.5, -124.8], [49.4, -66.9]], wide ? { paddingTopLeft: [sh.right + 16, 16], paddingBottomRight: [16, 16] } : { paddingTopLeft: [8, 24], paddingBottomRight: [8, window.innerHeight - sh.top + 8] });
  };
  fitUS();
  // Muted CARTO basemaps keep the map quiet so the roaster pins stand out.
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const tiles = L.tileLayer('', {
    maxZoom: 19, subdomains: 'abcd', detectRetina: true,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a> · Places: <a href="https://overturemaps.org">Overture Maps Foundation</a>',
  }).addTo(map);
  const setTiles = () => tiles.setUrl(`https://{s}.basemaps.cartocdn.com/${darkQuery.matches ? 'dark_all' : 'light_all'}/{z}/{x}/{y}.png`);
  setTiles();
  if (darkQuery.addEventListener) darkQuery.addEventListener('change', setTiles);

  const cluster = L.markerClusterGroup({
    chunkedLoading: true,
    showCoverageOnHover: false,
    maxClusterRadius: (z) => (z >= 10 ? 30 : 50),
    disableClusteringAtZoom: 13,
    iconCreateFunction: (c) => {
      const kids = c.getAllChildMarkers();
      const n = c.getChildCount();
      const award = kids.some((m) => m.options.awarded);
      const size = n < 10 ? 30 : n < 100 ? 36 : n < 1000 ? 44 : 52;
      return L.divIcon({ html: `<div class="cluster${award ? ' has-award' : ''}">${n}</div>`, className: '', iconSize: [size, size] });
    },
  });
  map.addLayer(cluster);

  const iconCache = new Map();
  function pinKind(r) {
    if (tried(r)) return 'tried';
    if (wish[r.id]) return 'wish';
    if (r.award_count) return 'award';
    return '';
  }
  function pinSize(r) {
    if (r.award_count) return Math.min(14 + r.award_count * 2, 26);
    return r.pick ? 13 : 11;
  }
  function iconFor(r) {
    const kind = pinKind(r);
    const size = pinSize(r);
    const sel = r.id === selectedId ? ' selected' : '';
    const key = `${kind}|${size}|${sel}`;
    if (!iconCache.has(key)) {
      iconCache.set(key, L.divIcon({ className: '', html: `<div class="pin ${kind}${sel}"></div>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2] }));
    }
    return iconCache.get(key);
  }

  const markers = new Map();
  function markerFor(r) {
    let m = markers.get(r.id);
    if (!m) {
      m = L.marker([r.lat, r.lng], { icon: iconFor(r), title: r.name, awarded: r.award_count > 0, zIndexOffset: r.award_count * 100 });
      m.on('click', () => select(r.id, { fromMap: true }));
      markers.set(r.id, m);
    }
    return m;
  }
  function refreshIcon(id) {
    const r = byId.get(id);
    const m = markers.get(id);
    if (r && m) m.setIcon(iconFor(r));
  }

  let markerKey = '';
  function renderMarkers(list) {
    const key = list.map((r) => r.id).join(',');
    if (key === markerKey) return;
    markerKey = key;
    cluster.clearLayers();
    cluster.addLayers(list.filter((r) => typeof r.lat === 'number' && typeof r.lng === 'number').map(markerFor));
  }

  // ---------- Filters ----------
  const ui = load(KEYS.ui, {});
  function scope() { return document.querySelector('input[name=scope]:checked').value; }

  function filtered() {
    const q = norm($('search').value);
    const sc = scope();
    const rg = $('filter-region').value;
    const st = $('filter-state').value;
    const aw = $('filter-award').value;
    const og = $('filter-origin').value;
    const sub = $('filter-sub').checked;
    const shipMax = $('filter-ship').value;
    const roastF = $('filter-roast').value;
    const flavF = $('filter-flavor').value;
    const tasteF = $('filter-taste').checked && taste.families.length;
    const untried = $('filter-untried').checked;
    const hideFlag = $('filter-hideflag').checked;
    const out = roasters.filter((r) => {
      if (sc === 'picks' && !r.pick && !q) return false;
      if (rg && r.region !== rg) return false;
      if (st && r.state !== st) return false;
      if (aw && !r.awards.some((a) => a.award === aw)) return false;
      if (og && !r.origins.includes(og)) return false;
      if (sub && r.subscription !== 'yes') return false;
      if (roastF && !(r.style && r.style.roast.includes(roastF))) return false;
      if (flavF && !(r.style && r.style.families.includes(flavF))) return false;
      if (tasteF && !matchesTaste(r.style)) return false;
      if (shipMax !== '' && !(r.ship && r.ship.free_shipping_over != null && r.ship.free_shipping_over <= Number(shipMax))) return false;
      if (untried && tried(r)) return false;
      if (hideFlag && flags[r.id] && r.id !== selectedId) return false;
      if (q && !r.hay.includes(q)) return false;
      return true;
    });
    const byName = (a, b) => a.name.localeCompare(b.name);
    const s = $('sort').value;
    const topScore = (r) => (r.topAward ? awardScore(r.topAward) : 0);
    if (s === 'name') out.sort(byName);
    else if (s === 'state') out.sort((a, b) => (a.state || '').localeCompare(b.state || '') || byName(a, b));
    else if (s === 'score') out.sort((a, b) => b.bestScore - a.bestScore || b.award_count - a.award_count || byName(a, b));
    else if (s === 'recent') out.sort((a, b) => b.latestYear - a.latestYear || topScore(b) - topScore(a) || byName(a, b));
    else out.sort((a, b) => b.award_count - a.award_count || topScore(b) - topScore(a) || b.mentions.length - a.mentions.length || (b.pick - a.pick) || byName(a, b));
    return out;
  }

  function activeFilterCount() {
    return ['filter-region', 'filter-state', 'filter-award', 'filter-origin', 'filter-ship', 'filter-roast', 'filter-flavor'].filter((id) => $(id).value).length
      + ['filter-sub', 'filter-untried', 'filter-view', 'filter-taste'].filter((id) => $(id).checked).length;
  }

  // ---------- Cards ----------
  const ICONS = {
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    save: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    web: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    log: '<path d="M12 5v14M5 12h14"/>',
  };
  const icon = (n) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
  const roastText = (r) => (r.style && r.style.roast.length ? `${r.style.roast.join('–')} roast` : '');

  // One list row per roaster: name, place, and the single best credential.
  function cardHtml(r) {
    const n = tried(r);
    const flag = flags[r.id];
    const sub = [`${esc(r.city)}, ${esc(r.state)}`, roastText(r) && esc(roastText(r)), n ? `<span class="tag tried">Bought ${n}×</span>` : '', flag ? `<span class="tag flag">Flagged</span>` : ''].filter(Boolean).join(' · ');
    const cred = r.topAward
      ? `<p class="cred award">${icon('award')}<span>${esc(awardLabel(r.topAward))}${r.award_count > 1 ? ` <span class="more-n">+${r.award_count - 1}</span>` : ''}</span></p>`
      : !r.bestScore && r.mentions.length ? `<p class="cred">${esc(r.mentions[0])}</p>` : '';
    return `<li class="card row${r.id === selectedId ? ' selected' : ''}" data-id="${esc(r.id)}">
      <div class="row-main">
        <h3>${esc(r.name)}</h3>
        <p class="sub">${sub}</p>
        ${cred}
      </div>
      <div class="row-side">
        ${r.bestScore ? `<span class="pts" title="Best Coffee Review score"><b>${r.bestScore}</b>pts</span>` : ''}
        <button type="button" class="star${wish[r.id] ? ' on' : ''}" data-wish="${esc(r.id)}" title="${wish[r.id] ? 'Remove from' : 'Add to'} want to try" aria-label="Want to try" aria-pressed="${wish[r.id] ? 'true' : 'false'}">${icon('save')}</button>
      </div>
    </li>`;
  }

  function placeHtml(r) {
    const n = tried(r);
    return `<div class="place-head">
        <div>
          <h2>${esc(r.name)}</h2>
          <p class="sub">${esc(r.city)}, ${esc(r.state)}${r.locations > 1 ? ` · ${r.locations} locations` : ''}${n ? ` · <span class="tag tried">Bought ${n}×</span>` : ''}</p>
        </div>
        <button type="button" class="icon-btn" data-close aria-label="Close">${icon('close')}</button>
      </div>
      <div class="place-actions">
        ${r.website ? `<a class="action" href="${esc(r.website)}" target="_blank" rel="noopener">${icon('web')}<span>Shop beans</span></a>` : ''}
        <button type="button" class="action" data-log="${esc(r.id)}">${icon('log')}<span>Log a bag</span></button>
        <button type="button" class="action${wish[r.id] ? ' on' : ''}" data-wish="${esc(r.id)}">${icon('save')}<span>${wish[r.id] ? 'Saved' : 'Want to try'}</span></button>
      </div>
      ${r.focusText ? `<p class="focus">${esc(r.focusText)}</p>` : ''}
      ${detailHtml(r)}`;
  }

  function detailHtml(r) {
    const flag = flags[r.id];
    const sourceNote = r.source === 'overture'
      ? 'Found in Overture Maps place listings and not reviewed by hand. It may be a café that doesn\'t roast.'
      : r.source === 'press+overture' ? 'Named on a press list, located with Overture Maps.' : '';
    return `<div class="detail">
      ${r.awards.length ? `<h4>Awards</h4><ul class="awards">${r.awards.map((a) => `<li>
          <div class="a-title">${esc(awardTitle(a))}</div>
          <div class="a-meta">${esc(a.award)} ${esc(a.year || '')}${a.item ? ` · ${esc(a.item)}` : ''}</div></li>`).join('')}</ul>` : ''}
      ${r.reviews.length ? `<h4>Coffee Review scores</h4><ul class="awards">${r.reviews.map((c) => `<li>
          <div class="a-title">${c.score} pts · ${esc(c.coffee)}</div>
          ${c.notes && c.notes.length ? `<div class="tnotes">${esc(c.roast_level || '')}${c.roast_level ? ' · ' : ''}${esc(c.notes.join(', '))}</div>` : ''}
          <div class="a-meta">${esc(c.price)}${c.per_oz ? ` (${money(c.per_oz)}/oz)` : ''} · ${esc(c.date)} · <a href="${esc(c.url)}" target="_blank" rel="noopener">Review ↗</a></div></li>`).join('')}</ul>` : ''}
      ${r.mentions.length ? `<h4>Press mentions</h4><ul>${r.mentions.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}
      ${r.offerings ? `<h4>Beans</h4><p>${esc(r.offerings)}</p>` : ''}
      ${r.style ? `<h4>Roast and flavor</h4><p>${esc([roastText(r), r.style.families.join(', ')].filter(Boolean).join(' · '))}</p>` : ''}
      ${r.style && r.style.source === 'description' ? '<p class="fine">Roast style is read from the roaster\'s description, not from a tasting.</p>' : ''}
      ${r.origins.length ? `<h4>Origins</h4><div class="chips">${r.origins.map((o) => `<span class="chip">${esc(o)}</span>`).join('')}</div>` : ''}
      ${r.ship ? `<h4>Ordering</h4>
        ${shipText(r.ship) ? `<p>${esc(shipText(r.ship))}${r.ship.flat_shipping != null && r.ship.free_shipping_over ? `, otherwise ${dollars(r.ship.flat_shipping)}` : ''}</p>` : ''}
        ${r.ship.subscription ? `<p>Subscription${r.ship.subscription_discount ? `: ${esc(r.ship.subscription_discount)}` : ' available'}</p>` : ''}
        ${r.ship.note ? `<p class="meta">${esc(r.ship.note)}</p>` : ''}
        ${r.ship.source_url ? `<p class="fine">From <a href="${esc(r.ship.source_url)}" target="_blank" rel="noopener">their site</a>, checked ${esc(r.ship.checked || '')}. Prices change, so confirm at checkout.</p>` : ''}`
        : r.subscription !== 'unknown' ? `<h4>Subscription</h4><p>${r.subscription === 'yes' ? 'Yes' : 'No'}</p>` : ''}
      ${r.location_note ? `<p class="fine">${esc(r.location_note)}</p>` : ''}
      ${r.foundIn && r.foundIn.length ? `<p class="fine">Found in: ${esc(r.foundIn.join(', '))}</p>` : ''}
      <div class="flagrow">
        <span>Something wrong?</span>
        <select data-flag="${esc(r.id)}" aria-label="Flag this roaster">
          <option value="">${flag ? 'Remove flag' : 'Flag it…'}</option>
          ${Object.entries(FLAG_REASONS).map(([k, v]) => `<option value="${k}"${flag && flag.reason === k ? ' selected' : ''}>${v}</option>`).join('')}
        </select>
      </div>
      ${sourceNote ? `<p class="fine">${esc(sourceNote)}</p>` : ''}
      ${r.unverified ? `<p class="fine">Not checked yet: ${esc(r.unverified)}</p>` : ''}
    </div>`;
  }

  function renderList() {
    let items = filtered();
    if ($('filter-view').checked) {
      const b = map.getBounds();
      items = items.filter((r) => b.contains([r.lat, r.lng]));
    }
    lastFiltered = items;
    const total = scope() === 'picks' && !$('search').value ? roasters.filter((r) => r.pick).length : roasters.length;
    $('result-count').textContent = `${items.length.toLocaleString()} of ${total.toLocaleString()} roasters`;
    const fc = activeFilterCount();
    $('filter-badge').hidden = !fc;
    $('filter-badge').textContent = fc;
    // Keep the selected roaster visible even if it's past the first page.
    let page = items.slice(0, shown);
    if (selectedId && !page.some((r) => r.id === selectedId)) {
      const sel = items.find((r) => r.id === selectedId);
      if (sel) page = [sel, ...page];
    }
    $('roaster-list').innerHTML = page.length ? page.map((r) => cardHtml(r)).join('') : '<li class="note">No roasters match. Try clearing filters or switching to All roasters.</li>';
    $('more-btn').hidden = items.length <= shown;
    $('more-btn').textContent = `Show more (${(items.length - shown).toLocaleString()} left)`;
  }

  function renderWish() {
    const ids = Object.keys(wish).sort((a, b) => String(wish[b]).localeCompare(String(wish[a])));
    const list = ids.map((id) => byId.get(id)).filter(Boolean);
    $('wish-count').textContent = list.length || '';
    $('wish-list').innerHTML = list.length ? list.map((r) => cardHtml(r)).join('') : '<li class="note">Nothing here yet.</li>';
  }

  function renderRoasters() {
    renderList();
    renderMarkers(filtered());
  }

  function renderAll() {
    refreshTried();
    computeTaste();
    renderRoasters();
    renderWish();
    renderTop();
    renderLog();
    renderStats();
  }

  // ---------- Top coffees ----------
  function renderTop() {
    const untried = $('top-untried').checked;
    const s = $('top-sort').value;
    const tr = $('top-roast').value;
    const tf = $('top-flavor').value;
    const tt = $('top-taste').checked && taste.families.length;
    let list = topCoffees.filter((c) => !untried || !(c.roaster_id && byId.has(c.roaster_id) && tried(byId.get(c.roaster_id))))
      .filter((c) => !tr || c.roast === tr)
      .filter((c) => !tf || (c.families || []).includes(tf))
      .filter((c) => !tt || matchesTaste({ roast: c.roast ? [c.roast] : [], families: c.families || [] }));
    const big = 1e9;
    const delivered = (c) => {
      const r = c.roaster_id && byId.get(c.roaster_id);
      const sh = r && r.ship;
      if (c.price_usd == null) return 1e9;
      if (!sh) return c.price_usd + 8; // unknown shipping: assume a typical ~$8
      if (sh.free_shipping_over === 0 || (sh.free_shipping_over != null && c.price_usd >= sh.free_shipping_over)) return c.price_usd;
      return c.price_usd + (sh.flat_shipping ?? 8);
    };
    if (s === 'delivered') list.sort((a, b) => delivered(a) - delivered(b) || b.score - a.score);
    else if (s === 'value') list.sort((a, b) => (a.per_oz ?? big) - (b.per_oz ?? big) || b.score - a.score);
    else if (s === 'cheap') list.sort((a, b) => (a.price_usd ?? big) - (b.price_usd ?? big) || b.score - a.score);
    else list.sort((a, b) => b.score - a.score || (a.per_oz ?? big) - (b.per_oz ?? big));
    const medianOz = (() => { const v = topCoffees.map((c) => c.per_oz).filter(Boolean).sort((a, b) => a - b); return v[Math.floor(v.length / 2)] || 0; })();
    $('top-list').innerHTML = list.length ? list.map((c, i) => {
      const r = c.roaster_id ? byId.get(c.roaster_id) : null;
      const value = c.per_oz && c.per_oz <= medianOz * 0.85 && c.score >= 93;
      const ship = r && r.ship && deliveredText(c.price_usd, r.ship);
      return `<li class="card row top-item" data-i="${topCoffees.indexOf(c)}">
        <span class="score">${c.score}</span>
        <div class="row-main">
          <h3>${esc(c.coffee)}</h3>
          <p class="sub">${r ? `<button type="button" class="roaster-link" data-act="roaster">${esc(r.name)}</button> · ${esc(r.city)}, ${esc(r.state)}` : esc(c.roaster)}</p>
          ${c.notes && c.notes.length ? `<p class="tnotes">${esc(c.notes.join(', '))}</p>` : ''}
          <p class="sub">${[c.roast_level && `${esc(c.roast_level)} roast`, esc(c.price), c.per_oz && `${money(c.per_oz)}/oz`].filter(Boolean).join(' · ')}${value ? ' · <span class="value-tag">Good value</span>' : ''}</p>
          <p class="sub">${ship ? esc(ship) : 'Shipping cost unknown'}${r && tried(r) ? ' · <span class="tag tried">Bought before</span>' : ''}</p>
          <div class="btns">
            <a class="chip-btn" href="${esc(c.url)}" target="_blank" rel="noopener">Review</a>
            ${r && r.website ? `<a class="chip-btn" href="${esc(r.website)}" target="_blank" rel="noopener">Shop</a>` : ''}
            <button type="button" class="chip-btn" data-act="log">Log this bag</button>
          </div>
        </div>
      </li>`;
    }).join('') : '<li class="note">No coffees match.</li>';
  }
  $('top-sort').addEventListener('change', renderTop);
  $('top-untried').addEventListener('change', renderTop);
  ['top-roast', 'top-flavor', 'top-taste'].forEach((id) => $(id).addEventListener('change', renderTop));

  // ---------- Your taste ----------
  // Built from bags you rated 4★ or 5★: their roast, plus flavor families from your notes,
  // the bean name, and Coffee Review's notes when the bean is one of the top coffees.
  let taste = { families: [], roast: [], count: 0 };
  function computeTaste() {
    const fam = new Map();
    const roast = new Map();
    const liked = log.filter((e) => Number(e.rating) >= 4);
    liked.forEach((e) => {
      const cr = topCoffees.find((c) => norm(c.coffee) === norm(e.bean));
      const fs = new Set([...familiesOf(`${e.notes || ''} ${e.bean || ''}`), ...((cr && cr.families) || [])]);
      fs.forEach((f) => fam.set(f, (fam.get(f) || 0) + 1));
      const rb = e.roast || (cr && cr.roast);
      if (rb) roast.set(rb, (roast.get(rb) || 0) + 1);
    });
    const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map((x) => x[0]);
    taste = { families: top(fam, 2), roast: top(roast, 1), count: liked.length };
    const hint = taste.families.length ? `(${[...taste.roast, ...taste.families].join(', ')})` : '(rate bags 4★+ with tasting notes first)';
    $('taste-hint').textContent = hint;
  }
  function matchesTaste(style) {
    if (!style || !taste.families.length) return false;
    const famOk = taste.families.some((f) => style.families.includes(f));
    const roastOk = !taste.roast.length || !style.roast.length || style.roast.some((x) => taste.roast.includes(x));
    return famOk && roastOk;
  }
  $('top-list').addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    const c = topCoffees[Number(btn.closest('.top-item').dataset.i)];
    const r = c && c.roaster_id ? byId.get(c.roaster_id) : null;
    if (btn.dataset.act === 'roaster' && r) {
      document.querySelector('input[name=scope][value=all]').checked = true;
      select(r.id);
      renderRoasters();
    } else if (btn.dataset.act === 'log') {
      startLog(r);
      if (!r) $('log-roaster').value = c.roaster;
      $('log-bean').value = c.coffee;
      if (c.price_usd != null) $('log-price').value = c.price_usd;
      const size = (c.price.split('/')[1] || '').replace('ounces', 'oz').replace('grams', 'g').trim();
      $('log-size').value = size;
    }
  });

  // ---------- Bottom sheet ----------
  const sheet = $('sidebar');
  const sheetBody = $('sheet-body');
  const desktop = window.matchMedia('(min-width: 900px)');
  function setSnap(name) { sheet.dataset.snap = name; sheet.style.height = ''; }
  function sheetTop() { return desktop.matches ? 0 : sheet.getBoundingClientRect().top; }
  // Center a point in the part of the map the sheet doesn't cover.
  function flyToVisible(latlng, zoom) {
    const size = map.getSize();
    let dx = 0; let dy = 0;
    if (desktop.matches) {
      const right = sheet.getBoundingClientRect().right;
      dx = size.x / 2 - (right + (size.x - right) / 2);
    } else {
      const top = sheetTop();
      dy = size.y / 2 - top / 2;
    }
    const p = map.project(latlng, zoom).add([dx, dy]);
    map.flyTo(map.unproject(p, zoom), zoom, { duration: 0.6 });
  }
  (function initSheet() {
    const g = $('grabber');
    const order = ['peek', 'half', 'full'];
    let startY = 0; let startH = 0; let dragging = false; let moved = false;
    g.addEventListener('pointerdown', (e) => {
      if (desktop.matches) return;
      dragging = true; moved = false; startY = e.clientY; startH = sheet.getBoundingClientRect().height;
      g.setPointerCapture(e.pointerId); sheet.classList.add('dragging');
    });
    g.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dy = startY - e.clientY;
      if (Math.abs(dy) > 4) moved = true;
      sheet.style.height = `${Math.max(96, Math.min(window.innerHeight - 40, startH + dy))}px`;
    });
    const end = () => {
      if (!dragging) return;
      dragging = false; sheet.classList.remove('dragging');
      if (!moved) { const i = order.indexOf(sheet.dataset.snap); setSnap(order[(i + 1) % order.length]); return; }
      const h = sheet.getBoundingClientRect().height / window.innerHeight;
      setSnap(h < 0.33 ? 'peek' : h < 0.72 ? 'half' : 'full');
    };
    g.addEventListener('pointerup', end);
    g.addEventListener('pointercancel', end);
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const i = order.indexOf(sheet.dataset.snap); setSnap(order[(i + 1) % order.length]); }
    });
    $('search').addEventListener('focus', () => { if (!desktop.matches && sheet.dataset.snap === 'peek') setSnap('half'); });
  })();

  let detailFrom = 'roasters';
  function currentTab() { const t = document.querySelector('.tab.active'); return t ? t.dataset.tab : 'roasters'; }
  function renderDetail() {
    const r = selectedId && byId.get(selectedId);
    if (!r || $('detail-view').hidden) return;
    $('detail-view').innerHTML = placeHtml(r);
  }
  function openDetail(r) {
    detailFrom = currentTab();
    ['roasters', 'top', 'wish', 'log', 'stats'].forEach((p) => { $(`panel-${p}`).hidden = true; });
    $('detail-view').hidden = false;
    renderDetail();
    sheetBody.scrollTop = 0;
    if (!desktop.matches && sheet.dataset.snap !== 'full') setSnap('half');
  }
  function closeDetail() {
    const old = selectedId;
    selectedId = null;
    if (old) refreshIcon(old);
    $('detail-view').hidden = true;
    showTab(detailFrom);
    renderList();
    renderWish();
  }

  function select(id, { fly = true, fromMap = false } = {}) {
    const prev = selectedId;
    selectedId = id;
    if (prev) refreshIcon(prev);
    refreshIcon(id);
    const r = byId.get(id);
    if (!r) return;
    openDetail(r);
    renderList();
    renderWish();
    if (fly || fromMap) flyToVisible([r.lat, r.lng], fromMap ? map.getZoom() : Math.max(map.getZoom(), 13));
  }

  function toggleWish(id) {
    if (wish[id]) delete wish[id]; else wish[id] = new Date().toISOString();
    saveWish();
    refreshIcon(id);
    renderList();
    renderWish();
    renderDetail();
  }

  function setFlag(id, reason) {
    const r = byId.get(id);
    if (reason) flags[id] = { reason, at: new Date().toISOString(), name: r ? r.name : id };
    else delete flags[id];
    saveFlags();
    renderList();
    renderWish();
    renderDetail();
    renderStats();
  }

  function onListClick(e) {
    const w = e.target.closest('[data-wish]');
    if (w) { e.stopPropagation(); toggleWish(w.dataset.wish); return; }
    const lg = e.target.closest('[data-log]');
    if (lg) { startLog(byId.get(lg.dataset.log)); return; }
    if (e.target.closest('[data-close]')) { closeDetail(); return; }
    if (e.target.closest('a, select, .detail')) return;
    const card = e.target.closest('.card');
    if (!card || !card.dataset.id) return;
    select(card.dataset.id);
  }
  function onListChange(e) {
    const f = e.target.closest('[data-flag]');
    if (f) setFlag(f.dataset.flag, f.value);
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('detail-view').hidden) closeDetail(); });
  ['roaster-list', 'wish-list', 'detail-view'].forEach((id) => {
    $(id).addEventListener('click', onListClick);
    $(id).addEventListener('change', onListChange);
  });

  const onFilter = () => { shown = PAGE; saveUi(); renderRoasters(); };
  let searchTimer;
  $('search').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(onFilter, 150); });
  ['filter-region', 'filter-state', 'filter-award', 'filter-origin', 'filter-ship', 'filter-roast', 'filter-flavor', 'filter-taste', 'filter-sub', 'filter-untried', 'filter-view', 'filter-hideflag', 'sort']
    .forEach((id) => $(id).addEventListener('change', onFilter));
  document.querySelectorAll('input[name=scope]').forEach((el) => el.addEventListener('change', onFilter));
  $('clear-filters').addEventListener('click', () => {
    ['filter-region', 'filter-state', 'filter-award', 'filter-origin', 'filter-ship', 'filter-roast', 'filter-flavor'].forEach((id) => { $(id).value = ''; });
    ['filter-sub', 'filter-untried', 'filter-view', 'filter-taste'].forEach((id) => { $(id).checked = false; });
    onFilter();
  });
  $('more-btn').addEventListener('click', () => { shown += PAGE; renderList(); });
  map.on('moveend', () => { if ($('filter-view').checked) { shown = PAGE; renderList(); } });

  function saveUi() {
    save(KEYS.ui, {
      scope: scope(), sort: $('sort').value, hideflag: $('filter-hideflag').checked,
    });
  }

  // ---------- Tabs ----------
  function showTab(name) {
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
    ['roasters', 'top', 'wish', 'log', 'stats'].forEach((p) => { $(`panel-${p}`).hidden = p !== name; });
    $('detail-view').hidden = true;
    if (name === 'stats') renderStats();
    if (name === 'top') renderTop();
    sheetBody.scrollTop = 0;
    if (!desktop.matches && sheet.dataset.snap === 'peek') setSnap('half');
  }
  document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => showTab(t.dataset.tab)));

  // ---------- Bean log ----------
  function rateHtml(e) {
    const v = Number(e.rating) || 0;
    return `<span class="rate" role="group" aria-label="Rating">${[1, 2, 3, 4, 5].map((i) =>
      `<button type="button" class="${i <= v ? 'on' : ''}" data-rate="${i}" aria-label="${i} star${i > 1 ? 's' : ''}">★</button>`).join('')}</span>`;
  }

  function renderLog() {
    $('log-count').textContent = log.length || '';
    const sorted = [...log].sort((a, b) => String(b.date || b.createdAt).localeCompare(String(a.date || a.createdAt)));
    $('log-list').innerHTML = sorted.length ? sorted.map((e) => `<li class="card row log-item" data-id="${esc(e.id)}">
      <div class="row-main">
        <div class="log-top"><h3>${esc(e.bean)}</h3>${rateHtml(e)}</div>
        <p class="sub">${[esc(e.roaster), e.origin && esc(e.origin), e.roast && `${esc(e.roast)} roast`].filter(Boolean).join(' · ')}</p>
        <p class="sub">${[e.date && esc(e.date), e.price != null && e.price !== '' && money(e.price), e.size && esc(e.size)].filter(Boolean).join(' · ')}</p>
        ${e.notes ? `<p class="tnotes">${esc(e.notes)}</p>` : ''}
      <div class="btns">
        <button type="button" class="chip-btn" data-act="edit">Edit</button>
        <button type="button" class="chip-btn" data-act="again">Bought again</button>
        ${e.roasterId && byId.has(e.roasterId) ? '<button type="button" class="chip-btn" data-act="show">Show on map</button>' : ''}
        <button type="button" class="chip-btn danger" data-act="delete">Delete</button>
      </div>
      </div>
    </li>`).join('') : '<li class="note">No beans logged yet. Pick a roaster on the map and tap "Log a bag".</li>';
  }

  function resetForm() {
    $('log-form').reset();
    $('log-id').value = '';
    $('log-date').value = new Date().toISOString().slice(0, 10);
    $('log-form-title').textContent = 'Log a bag';
    $('log-cancel').hidden = true;
  }

  function fillForm(e, keepId) {
    $('log-id').value = keepId ? e.id : '';
    $('log-roaster').value = e.roaster || '';
    $('log-bean').value = e.bean || '';
    $('log-origin').value = e.origin || '';
    $('log-roast').value = e.roast || '';
    $('log-date').value = keepId ? (e.date || '') : new Date().toISOString().slice(0, 10);
    $('log-price').value = e.price ?? '';
    $('log-size').value = e.size || '';
    $('log-rating').value = keepId ? (e.rating ?? '') : '';
    $('log-notes').value = keepId ? (e.notes || '') : '';
  }

  function startLog(r) {
    resetForm();
    if (r) $('log-roaster').value = r.name;
    showTab('log');
    $('log-bean').focus();
  }

  $('log-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const roasterName = $('log-roaster').value.trim();
    const match = roasters.find((r) => norm(r.name) === norm(roasterName));
    const id = $('log-id').value;
    const prev = id ? log.find((e) => e.id === id) : null;
    const entry = {
      id: id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
      roaster: roasterName,
      roasterId: match ? match.id : null,
      bean: $('log-bean').value.trim(),
      origin: $('log-origin').value.trim(),
      roast: $('log-roast').value,
      date: $('log-date').value,
      price: $('log-price').value !== '' ? Number($('log-price').value) : null,
      size: $('log-size').value.trim(),
      rating: $('log-rating').value ? Number($('log-rating').value) : null,
      notes: $('log-notes').value.trim(),
      createdAt: prev ? prev.createdAt : new Date().toISOString(),
    };
    log = id ? log.map((e) => (e.id === id ? entry : e)) : [...log, entry];
    // Bought it, so it's no longer just "want to try".
    if (match && wish[match.id]) { delete wish[match.id]; saveWish(); }
    saveLog();
    resetForm();
    renderAll();
    if (match) refreshIcon(match.id);
  });
  $('log-cancel').addEventListener('click', resetForm);

  $('log-list').addEventListener('click', (ev) => {
    const item = ev.target.closest('.log-item');
    if (!item) return;
    const e = log.find((x) => x.id === item.dataset.id);
    if (!e) return;
    const rate = ev.target.closest('[data-rate]');
    if (rate) {
      const v = Number(rate.dataset.rate);
      e.rating = e.rating === v ? null : v;
      saveLog();
      renderLog();
      return;
    }
    const btn = ev.target.closest('button[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'delete') {
      if (btn.dataset.confirm !== '1') { btn.dataset.confirm = '1'; btn.textContent = 'Tap again to delete'; return; }
      log = log.filter((x) => x.id !== e.id);
      saveLog();
      renderAll();
      if (e.roasterId) refreshIcon(e.roasterId);
    } else if (act === 'edit' || act === 'again') {
      fillForm(e, act === 'edit');
      $('log-form-title').textContent = act === 'edit' ? 'Edit bag' : 'Log the same bean again';
      $('log-cancel').hidden = false;
      sheetBody.scrollTop = 0;
    } else if (act === 'show') {
      select(e.roasterId);
    }
  });

  // ---------- Stats ----------
  function bars(rows, fmt = (v) => v) {
    const max = Math.max(...rows.map((r) => r[1]), 1);
    return `<div class="bars">${rows.map(([k, v]) => `<div class="bar"><span class="lbl" title="${esc(k)}">${esc(k)}</span><span class="track"><span class="fill" style="display:block;width:${(v / max) * 100}%"></span></span><span class="val">${esc(fmt(v))}</span></div>`).join('')}</div>`;
  }
  function countBy(arr, fn) {
    const m = new Map();
    arr.forEach((x) => { const k = fn(x); if (k) m.set(k, (m.get(k) || 0) + 1); });
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }

  function renderStats() {
    const el = $('stats');
    const priced = log.filter((e) => e.price != null && e.price !== '');
    const spend = priced.reduce((s, e) => s + Number(e.price), 0);
    const rated = log.filter((e) => e.rating);
    const avg = rated.length ? rated.reduce((s, e) => s + e.rating, 0) / rated.length : 0;
    const roasterCount = new Set(log.map((e) => e.roasterId || norm(e.roaster))).size;
    let html = `<h2>My coffee stats</h2>
      <div class="stat-tiles">
        <div class="tile"><b>${log.length}</b><span>bags logged</span></div>
        <div class="tile"><b>${roasterCount}</b><span>roasters tried</span></div>
        <div class="tile"><b>${money(spend)}</b><span>total spent${priced.length ? `, ${money(spend / priced.length)} per bag` : ''}</span></div>
        <div class="tile"><b>${avg ? avg.toFixed(1) + ' ★' : '–'}</b><span>average rating</span></div>
      </div>`;
    if (taste.families.length) {
      html += `<h3 class="sub">Your taste</h3><p>From ${taste.count} bag${taste.count > 1 ? 's' : ''} you rated 4★ or higher:</p>${flavHtml(taste.roast, taste.families)}
        <p class="note">Use "Matches my taste" in Filters or "My taste" in Top coffees to find more like these.</p>`;
    }
    if (!log.length) {
      html += '<p class="note">Log a few bags to see your favorite origins, roasters and spending here.</p>';
    } else {
      const origins = countBy(log, (e) => e.origin && e.origin.trim());
      if (origins.length) html += `<h3 class="sub">Origins you buy most</h3>${bars(origins.slice(0, 8))}`;
      const perRoaster = new Map();
      rated.forEach((e) => { const k = e.roaster; const v = perRoaster.get(k) || [0, 0]; perRoaster.set(k, [v[0] + e.rating, v[1] + 1]); });
      const best = [...perRoaster.entries()].map(([k, [s, n]]) => [k, s / n, n]).sort((a, b) => b[1] - a[1] || b[2] - a[2]);
      if (best.length) html += `<h3 class="sub">Average rating by roaster</h3>${bars(best.slice(0, 8).map(([k, v]) => [k, v]), (v) => v.toFixed(1) + '★')}`;
      const roasts = countBy(log, (e) => e.roast);
      if (roasts.length) html += `<h3 class="sub">Roast levels</h3>${bars(roasts)}`;
      const months = new Map();
      priced.forEach((e) => { const k = (e.date || e.createdAt || '').slice(0, 7); if (k) months.set(k, (months.get(k) || 0) + Number(e.price)); });
      const mrows = [...months.entries()].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 6);
      if (mrows.length) html += `<h3 class="sub">Spending by month</h3>${bars(mrows, money)}`;
    }
    const flagList = Object.entries(flags);
    if (flagList.length) {
      html += `<h3 class="sub">Roasters you flagged (${flagList.length})</h3>
        <p class="note">Export a backup and share it so these fixes can go into the roaster list for everyone.</p>
        <ul class="list">${flagList.map(([id, f]) => `<li class="note">⚑ ${esc(f.name || id)}: ${esc(FLAG_REASONS[f.reason] || f.reason)}</li>`).join('')}</ul>`;
    }
    el.innerHTML = html;
  }

  // ---------- Backup ----------
  $('export-btn').addEventListener('click', () => {
    const payload = { app: 'coffee-map', version: 2, exportedAt: new Date().toISOString(), entries: log, wish, flags };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `coffee-map-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $('import-file').addEventListener('change', async (ev) => {
    const file = ev.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const entries = Array.isArray(data) ? data : data.entries;
      if (!Array.isArray(entries)) throw new Error('bad file');
      const m = new Map(log.map((e) => [e.id, e]));
      entries.forEach((e) => { if (e && e.id && e.bean) m.set(e.id, e); });
      log = [...m.values()];
      if (data.wish && typeof data.wish === 'object') wish = { ...wish, ...data.wish };
      if (data.flags && typeof data.flags === 'object') flags = { ...flags, ...data.flags };
      saveLog(); saveWish(); saveFlags();
      markers.forEach((_, id) => refreshIcon(id));
      renderAll();
      $('io-note').textContent = `Imported ${entries.length} bags${data.wish ? `, ${Object.keys(data.wish).length} want-to-try` : ''}${data.flags ? `, ${Object.keys(data.flags).length} flags` : ''}.`;
    } catch (e) {
      $('io-note').textContent = 'That file is not a Coffee Map backup.';
    }
    ev.target.value = '';
  });

  function note(msg) {
    const p = $('data-note');
    p.textContent = msg;
    p.hidden = false;
  }

  // ---------- Load ----------
  function fillSelect(id, values, label) {
    $(id).innerHTML = `<option value="">${label}</option>` + values.map((v) => `<option>${esc(v)}</option>`).join('');
  }

  resetForm();
  renderLog();
  renderStats();

  fetch(COVERAGE_URL).then((r) => (r.ok ? r.json() : { areas: [] })).then((c) => {
    const areas = (c && c.areas) || [];
    $('coverage').innerHTML = areas.length ? areas.map((a) => { const place = new RegExp(`,\\s*${a.state}$`).test(a.area) ? a.area : `${a.area}, ${a.state}`; return `<li class="note cov"><b>${esc(place)}</b><span>${Number(a.roasters).toLocaleString()} roasters${a.added_this_pass ? `, ${a.added_this_pass} newly found` : ''}</span></li>`; }).join('')
      : '<li class="note">No areas finished yet.</li>';
  }).catch(() => {});

  const getJson = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); });
  Promise.all([getJson(DATA_URL), getJson(TOP_URL).catch(() => ({ coffees: [] })), getJson(SHIP_URL).catch(() => ({ roasters: {} })), getJson(STYLE_URL).catch(() => ({ roasters: {} }))])
    .then(([data, top, ship, styles]) => {
      const styleBy = (styles && styles.roasters) || {};
      const shipBy = (ship && ship.roasters) || {};
      topCoffees = top.coffees || [];
      const reviewsBy = new Map();
      topCoffees.forEach((c) => { if (c.roaster_id) reviewsBy.set(c.roaster_id, [...(reviewsBy.get(c.roaster_id) || []), c]); });
      roasters = (Array.isArray(data) ? data : data.roasters || [])
        .map((r) => (reviewsBy.has(r.id) ? { ...r, reviews: reviewsBy.get(r.id).slice().sort((a, b) => b.score - a.score) } : r))
        .map((r) => (shipBy[r.id] ? { ...r, ship: { ...shipBy[r.id], checked: ship.checked } } : r))
        .map((r) => (styleBy[r.id] ? { ...r, style: styleBy[r.id] } : r))
        .map(normalize);
      byId = new Map(roasters.map((r) => [r.id, r]));
      fillSelect('filter-region', [...new Set(roasters.map((r) => r.region).filter(Boolean))].sort(), 'All regions');
      fillSelect('filter-state', [...new Set(roasters.map((r) => r.state).filter(Boolean))].sort(), 'All states');
      fillSelect('filter-award', [...new Set(roasters.flatMap((r) => r.awards.map((a) => a.award)))].sort(), 'Any award');
      const origins = [...new Set(roasters.flatMap((r) => r.origins))].filter((o) => o && o !== 'Unknown').sort();
      fillSelect('filter-origin', origins, 'Any origin');
      fillSelect('filter-flavor', Object.keys(FAMILIES), 'Any flavor');
      fillSelect('top-flavor', Object.keys(FAMILIES), 'Any flavor');
      $('origin-names').innerHTML = origins.map((o) => `<option value="${esc(o)}">`).join('');
      $('roaster-names').innerHTML = roasters.map((r) => `<option value="${esc(r.name)}">${esc(r.city)}, ${esc(r.state)}</option>`).join('');
      if (ui.scope) { const el = document.querySelector(`input[name=scope][value="${ui.scope}"]`); if (el) el.checked = true; }
      if (ui.sort) $('sort').value = ui.sort;
      if (typeof ui.hideflag === 'boolean') $('filter-hideflag').checked = ui.hideflag;
      renderAll();
    })
    .catch((err) => {
      note('Could not load roaster data. If you opened index.html straight from disk, run a local server instead (see README).');
      console.error(err);
    });
})();
