// Coffee Map: roasters from data/roasters.json, personal bean log in localStorage.
(function () {
  'use strict';

  const DATA_URL = 'data/roasters.json';
  const LOG_KEY = 'coffee-map.log.v1';

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s ?? '').trim().toLowerCase();

  let roasters = [];
  let markers = new Map();
  let selectedId = null;

  // ---------- Bean log (localStorage) ----------
  function loadLog() {
    try {
      const raw = localStorage.getItem(LOG_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }
  function saveLog(entries) {
    try {
      localStorage.setItem(LOG_KEY, JSON.stringify(entries));
    } catch (e) {
      alertInline('Could not save to this browser (storage may be blocked). Export your log to keep it.');
    }
  }
  let log = loadLog();

  function triedCount(roaster) {
    const n = norm(roaster.name);
    return log.filter((e) => e.roasterId === roaster.id || norm(e.roaster) === n).length;
  }

  // ---------- Map ----------
  const map = L.map('map', { zoomControl: true }).setView([39.5, -98.35], 4);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  function icon(tried) {
    return L.divIcon({ className: '', html: `<div class="marker-dot${tried ? ' tried' : ''}"></div>`, iconSize: [16, 16], iconAnchor: [8, 8], popupAnchor: [0, -8] });
  }

  function popupHtml(r) {
    const n = triedCount(r);
    return `<h3>${esc(r.name)}</h3>
      <div>${esc(r.city)}, ${esc(r.state)}</div>
      ${r.focusText ? `<div class="meta">${esc(r.focusText)}</div>` : ''}
      ${r.citation_count ? `<div class="meta">Cited by ${r.citation_count} source${r.citation_count > 1 ? 's' : ''}</div>` : ''}
      ${n ? `<div class="badge-tried">Bought ${n}×</div>` : ''}
      ${r.website ? `<div><a href="${esc(r.website)}" target="_blank" rel="noopener">Website</a></div>` : ''}`;
  }

  function renderMarkers() {
    markers.forEach((m) => m.remove());
    markers = new Map();
    for (const r of filtered()) {
      if (typeof r.lat !== 'number' || typeof r.lng !== 'number') continue;
      const m = L.marker([r.lat, r.lng], { icon: icon(triedCount(r) > 0), title: r.name })
        .bindPopup(popupHtml(r))
        .on('click', () => select(r.id, false))
        .addTo(map);
      markers.set(r.id, m);
    }
  }

  // ---------- Roaster list + filters ----------
  function filtered() {
    const q = norm($('search').value);
    const st = $('filter-state').value;
    const og = $('filter-origin').value;
    const sub = $('filter-sub').checked;
    const untried = $('filter-untried').checked;
    const sort = $('sort').value;
    const out = roasters.filter((r) => {
      if (st && r.state !== st) return false;
      if (og && !r.origins.includes(og)) return false;
      if (sub && r.subscription !== 'yes') return false;
      if (untried && triedCount(r) > 0) return false;
      if (!q) return true;
      const hay = [r.name, r.city, r.state, r.focusText, r.offerings, ...r.origins, ...r.citations.map((c) => c.source),
        ...(r.beans || []).flatMap((b) => [b.name, b.origin, b.process, b.notes])].map(norm).join(' ');
      return hay.includes(q);
    });
    const byName = (a, b) => a.name.localeCompare(b.name);
    if (sort === 'name') out.sort(byName);
    else if (sort === 'state') out.sort((a, b) => (a.state || '').localeCompare(b.state || '') || byName(a, b));
    else out.sort((a, b) => b.citation_count - a.citation_count || byName(a, b));
    return out;
  }

  function detailHtml(r) {
    const beans = r.beans || [];
    const ranks = r.citations;
    return `<div class="detail">
      ${r.description ? `<p>${esc(r.description)}</p>` : ''}
      <h4>Beans</h4>
      ${r.offerings ? `<p>${esc(r.offerings)}</p>` : ''}
      ${beans.length ? `<ul>${beans.map((b) => `<li><strong>${esc(b.name)}</strong>${b.origin ? `, ${esc(b.origin)}` : ''}${b.process ? `, ${esc(b.process)}` : ''}${b.roast ? ` (${esc(b.roast)})` : ''}${b.notes ? `<br><span class="meta">${esc(b.notes)}</span>` : ''}</li>`).join('')}</ul>` : ''}
      ${!r.offerings && !beans.length ? '<p class="meta">No bean data yet.</p>' : ''}
      ${r.origins.length ? `<h4>Origins</h4><div class="chips">${r.origins.map((o) => `<span class="chip">${esc(o)}</span>`).join('')}</div>` : ''}
      <h4>Subscription</h4><p>${r.subscription === 'yes' ? 'Yes' : r.subscription === 'no' ? 'No' : 'Not sure'}</p>
      <h4>Rankings &amp; mentions</h4>
      ${ranks.length ? `<ul>${ranks.map((k) => `<li>${k.url ? `<a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.source)}</a>` : esc(k.source)}${k.detail ? `: ${esc(k.detail)}` : ''}</li>`).join('')}</ul>` : '<p class="meta">No rankings yet.</p>'}
      ${r.unverified ? `<p class="badge-guess">Not yet checked against the roaster's site: ${esc(r.unverified)}</p>` : ''}
      <div class="actions">
        ${r.website ? `<a href="${esc(r.website)}" target="_blank" rel="noopener"><button type="button">Shop beans</button></a>` : ''}
        <button type="button" class="primary" data-log="${esc(r.id)}">Log a bag from here</button>
      </div>
    </div>`;
  }

  function renderList() {
    const items = filtered();
    $('result-count').textContent = `${items.length} of ${roasters.length}`;
    $('roaster-list').innerHTML = items.length ? items.map((r) => {
      const n = triedCount(r);
      return `<li class="card${r.id === selectedId ? ' selected' : ''}" data-id="${esc(r.id)}">
        <h3><span>${esc(r.name)}</span>${n ? `<span class="badge-tried">Bought ${n}×</span>` : ''}</h3>
        <div class="meta">${esc(r.city)}, ${esc(r.state)}${r.citation_count ? ` · cited ${r.citation_count}×` : ''}${r.placeholder ? ' · <span class="badge-guess">sample data</span>' : ''}</div>
        ${r.focusText ? `<div>${esc(r.focusText)}</div>` : ''}
        ${r.id === selectedId ? detailHtml(r) : ''}
      </li>`;
    }).join('') : '<li class="note">No roasters match.</li>';
  }

  function renderFilters() {
    const states = [...new Set(roasters.map((r) => r.state).filter(Boolean))].sort();
    const origins = [...new Set(roasters.flatMap((r) => r.origins))].filter((o) => o !== 'Unknown').sort();
    $('filter-state').innerHTML = '<option value="">All states</option>' + states.map((s) => `<option>${esc(s)}</option>`).join('');
    $('filter-origin').innerHTML = '<option value="">Any origin</option>' + origins.map((o) => `<option>${esc(o)}</option>`).join('');
    $('roaster-names').innerHTML = roasters.map((r) => `<option value="${esc(r.name)}">`).join('');
  }

  function renderAll() {
    renderList();
    renderMarkers();
    renderLog();
  }

  function select(id, fly = true) {
    selectedId = id;
    const r = roasters.find((x) => x.id === id);
    renderList();
    if (r && fly && typeof r.lat === 'number') {
      map.flyTo([r.lat, r.lng], Math.max(map.getZoom(), 9), { duration: 0.6 });
      markers.get(id)?.openPopup();
    }
    showTab('roasters');
    document.querySelector(`.card[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  $('roaster-list').addEventListener('click', (e) => {
    const logBtn = e.target.closest('[data-log]');
    if (logBtn) {
      const r = roasters.find((x) => x.id === logBtn.dataset.log);
      startLog(r);
      return;
    }
    if (e.target.closest('a')) return;
    const card = e.target.closest('.card');
    if (!card) return;
    if (card.dataset.id === selectedId && !e.target.closest('.detail')) {
      selectedId = null;
      renderList();
    } else if (!e.target.closest('.detail')) {
      select(card.dataset.id);
    }
  });
  ['search', 'filter-state', 'filter-origin', 'filter-sub', 'filter-untried', 'sort'].forEach((id) =>
    $(id).addEventListener('input', () => { renderList(); renderMarkers(); }));

  // ---------- Tabs ----------
  function showTab(name) {
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
    $('panel-roasters').hidden = name !== 'roasters';
    $('panel-log').hidden = name !== 'log';
  }
  document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => showTab(t.dataset.tab)));

  // ---------- Log UI ----------
  function stars(n) { return n ? '★'.repeat(n) + '☆'.repeat(5 - n) : ''; }

  function renderLog() {
    $('log-count').textContent = log.length;
    const sorted = [...log].sort((a, b) => String(b.date || b.createdAt).localeCompare(String(a.date || a.createdAt)));
    $('log-list').innerHTML = sorted.length ? sorted.map((e) => `<li class="card log-item" data-id="${esc(e.id)}">
      <div class="row"><h3>${esc(e.bean)}</h3><span class="stars">${stars(Number(e.rating))}</span></div>
      <div class="meta">${esc(e.roaster)}${e.date ? ` · ${esc(e.date)}` : ''}${e.price ? ` · $${esc(Number(e.price).toFixed(2))}` : ''}${e.size ? ` · ${esc(e.size)}` : ''}${e.roast ? ` · ${esc(e.roast)}` : ''}</div>
      ${e.notes ? `<div>${esc(e.notes)}</div>` : ''}
      <div class="btns">
        <button type="button" data-act="edit">Edit</button>
        <button type="button" data-act="delete">Delete</button>
        ${e.roasterId ? '<button type="button" data-act="show">Show on map</button>' : ''}
      </div>
    </li>`).join('') : '<li class="note">No beans logged yet. Pick a roaster and log your first bag.</li>';
  }

  function resetForm() {
    $('log-form').reset();
    $('log-id').value = '';
    $('log-date').value = new Date().toISOString().slice(0, 10);
    $('log-form-title').textContent = 'Log a bag';
    $('log-cancel').hidden = true;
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
    const entry = {
      id: id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
      roaster: roasterName,
      roasterId: match ? match.id : null,
      bean: $('log-bean').value.trim(),
      date: $('log-date').value,
      price: $('log-price').value ? Number($('log-price').value) : null,
      size: $('log-size').value.trim(),
      roast: $('log-roast').value,
      rating: $('log-rating').value ? Number($('log-rating').value) : null,
      notes: $('log-notes').value.trim(),
      createdAt: id ? (log.find((e) => e.id === id)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
    };
    log = id ? log.map((e) => (e.id === id ? entry : e)) : [...log, entry];
    saveLog(log);
    resetForm();
    renderAll();
  });
  $('log-cancel').addEventListener('click', resetForm);

  $('log-list').addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-act]');
    if (!btn) return;
    const id = btn.closest('.log-item').dataset.id;
    const e = log.find((x) => x.id === id);
    if (!e) return;
    if (btn.dataset.act === 'delete') {
      if (btn.dataset.confirm !== '1') { btn.dataset.confirm = '1'; btn.textContent = 'Tap again to delete'; return; }
      log = log.filter((x) => x.id !== id);
      saveLog(log);
      renderAll();
    } else if (btn.dataset.act === 'edit') {
      $('log-id').value = e.id;
      $('log-roaster').value = e.roaster || '';
      $('log-bean').value = e.bean || '';
      $('log-date').value = e.date || '';
      $('log-price').value = e.price ?? '';
      $('log-size').value = e.size || '';
      $('log-roast').value = e.roast || '';
      $('log-rating').value = e.rating ?? '';
      $('log-notes').value = e.notes || '';
      $('log-form-title').textContent = 'Edit bag';
      $('log-cancel').hidden = false;
      $('log-form').scrollIntoView({ block: 'start' });
    } else if (btn.dataset.act === 'show') {
      select(e.roasterId);
    }
  });

  $('export-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), entries: log }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `coffee-log-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $('import-file').addEventListener('change', async (ev) => {
    const file = ev.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const entries = Array.isArray(data) ? data : data.entries;
      if (!Array.isArray(entries)) throw new Error('bad file');
      const byId = new Map(log.map((e) => [e.id, e]));
      entries.forEach((e) => { if (e && e.id && e.bean) byId.set(e.id, e); });
      log = [...byId.values()];
      saveLog(log);
      renderAll();
      alertInline(`Imported ${entries.length} entries.`);
    } catch (e) {
      alertInline('That file is not a Coffee Map log export.');
    }
    ev.target.value = '';
  });

  function alertInline(msg) {
    const p = $('data-note');
    p.textContent = msg;
    p.hidden = false;
    showTab('roasters');
  }

  // ---------- Load data ----------
  // Accepts either the researched schema (focus string, origins[], citations[] of strings)
  // or a richer one (focus[], beans[], rankings[] of {source, detail, url}).
  function normalize(r, i) {
    const cites = (r.citations || r.rankings || []).map((c) => (typeof c === 'string' ? { source: c } : c));
    const beans = r.beans || [];
    return {
      ...r,
      id: r.id || `r${i}`,
      focusText: Array.isArray(r.focus) ? r.focus.join(', ') : (r.focus || ''),
      origins: r.origins || [...new Set(beans.map((b) => b.origin).filter(Boolean))],
      citations: cites,
      citation_count: typeof r.citation_count === 'number' ? r.citation_count : cites.length,
      subscription: r.subscription || 'unknown',
    };
  }

  fetch(DATA_URL)
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => {
      roasters = (Array.isArray(data) ? data : data.roasters || []).map(normalize);
      if (roasters.some((r) => r.placeholder)) {
        $('data-note').textContent = 'Showing a small sample list. Full researched roaster data is coming.';
        $('data-note').hidden = false;
      } else if (data.notes) {
        $('data-note').textContent = `${roasters.length} roasters. Map pins are approximate city centers, and focus, beans and subscription info are best guesses still to be checked.`;
        $('data-note').hidden = false;
      }
      renderFilters();
      resetForm();
      renderAll();
    })
    .catch(() => {
      $('data-note').textContent = 'Could not load roaster data. If you opened index.html directly, run a local server (see README).';
      $('data-note').hidden = false;
      resetForm();
      renderLog();
    });
})();
