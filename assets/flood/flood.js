// The flood project page. All numbers come from assets/flood/data.json, written by the project's code.
const DIR = 'assets/flood/';
const SOURCES = {
  worldcover_2020: 'WorldCover 2020', worldcover_2021: 'WorldCover 2021',
  land_use_2023: 'Impact Observatory 2023', land_use_2024: 'Impact Observatory 2024', land_use_2025: 'Impact Observatory 2025',
  field_map_2025: 'Global field map 2025', field_map_2024: 'Global field map 2024',
};
const isFieldMap = s => s.startsWith('field_map');
const COLOURS = { land: '#c98a12', fields: '#5b2be0', flood: '#e4572e', other: '#1c9bb5' };
const ha = v => `${v < 10 ? +v.toFixed(1) : Math.round(v)} ha`;
const pc = v => `${Math.round(100 * v)}%`;
const picture = src => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = src; });
const small = innerWidth < 640;   // charts are drawn narrower on phones
const options = (name, entries, chosen, type = 'radio') => entries.map(([v, label, colour]) =>
  `<label class="opt"${colour ? ` style="--c:${colour}"` : ''}><input type="${type}" name="${name}" value="${v}"${[].concat(chosen).map(String).includes(String(v)) ? ' checked' : ''}><span>${esc(label)}</span></label>`).join('');
const checked = name => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(i => i.value);
const onChange = (names, run) => names.forEach(n => document.querySelectorAll(`input[name="${n}"]`).forEach(i => i.addEventListener('input', run)));

// ---------- before and after ----------
const swipe = () => `<div class="fview" id="swipe">
    <img src="${DIR}after.jpg" alt="The Trishuli valley on 21 September 2026: a wide band of bare grey sediment along the river">
    <img class="layer" src="${DIR}before.jpg" alt="The same valley on 12 August 2026: a narrow river with green banks">
    <span class="tag l">12 August 2026</span><span class="tag r">21 September 2026</span>
    <input type="range" min="0" max="100" value="50" step="0.5" aria-label="Move between the images from before and after the flood">
    <span class="handle"></span></div>`;

function startSwipe() {
  const box = $('swipe'), top = box.querySelector('.layer'), handle = box.querySelector('.handle');
  const move = v => { top.style.clipPath = `inset(0 ${100 - v}% 0 0)`; handle.style.left = `calc(${v}% - 1px)`; };
  box.querySelector('input').addEventListener('input', e => move(+e.target.value));
  move(50);
}

// ---------- explore the map ----------
const PLACES = { all: ['Whole stretch', 700, 675, 1], devighat: ['Devighat', 400, 1140, 3.4], bidur: ['Bidur', 770, 800, 3.4], north: ['Upstream', 1010, 330, 3.4] };

const mapSection = d => `<div class="fmap">
    <div class="fview" id="mapbox" tabindex="0" aria-label="Map. Drag to move, use plus and minus to zoom, and select a place to see what each map says.">
      <canvas id="map-canvas"></canvas>
      <div class="zoom"><button type="button" id="zin" aria-label="Zoom in">+</button><button type="button" id="zout" aria-label="Zoom out">−</button></div>
      <span class="tag l" id="mapdate"></span></div>
    <div class="fctl">
      <fieldset><legend>Date</legend><div class="opts">${options('date', Object.entries(d.dates), 'before')}</div></fieldset>
      <fieldset><legend>Show</legend><div class="opts">${options('layer', [['flood', 'Flood footprint', COLOURS.flood], ['wc', 'Cropland, WorldCover 2021', COLOURS.land], ['io', 'Cropland, Impact Observatory 2025', COLOURS.other], ['f2025', 'Global field map 2025', COLOURS.fields], ['f2024', 'Global field map 2024', '#e05bbd']], ['wc', 'f2025'], 'checkbox')}</div></fieldset>
      <label class="flab" for="cut">Hide mapped fields scoring below <output id="cutv"></output></label>
      <input type="range" id="cut" min="0" max="0.6" step="0.01" value="0">
      <fieldset><legend>Go to</legend><div class="opts">${Object.entries(PLACES).map(([k, p]) => `<button type="button" data-place="${k}">${p[0]}</button>`).join('')}</div></fieldset>
      <p class="finfo" id="info" aria-live="polite">Select any place on the map to see what each source says is there.</p>
    </div></div>`;

async function startMap(d) {
  const canvas = $('map-canvas'), ctx = canvas.getContext('2d'), box = $('mapbox');
  const W = canvas.width = d.width, H = canvas.height = d.height;
  const dates = {};
  const layer = await picture(DIR + 'layers.png');
  const scratch = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
  scratch.drawImage(layer, 0, 0);
  const bits = scratch.getImageData(0, 0, W, H).data;
  const tint = (channel, colour) => {
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d'), out = x.createImageData(W, H);
    const rgb = [1, 3, 5].map(i => parseInt(colour.slice(i, i + 2), 16));
    for (let i = 0; i < bits.length; i += 4) if (bits[i + channel] > 127) { out.data.set(rgb, i); out.data[i + 3] = 165; }
    x.putImageData(out, 0, 0); return c;
  };
  const tints = { flood: tint(0, COLOURS.flood), wc: tint(1, COLOURS.land), io: tint(2, COLOURS.other) };
  const paths = Object.fromEntries(Object.entries(d.fields).map(([year, rows]) => [year, rows.map(([score, hit, area, ring]) => {
    const p = new Path2D(); for (let i = 0; i < ring.length; i += 2) p.lineTo(ring[i], ring[i + 1]); p.closePath(); return { score, hit, area, p };
  })]));
  let zoom = 1, cx = W / 2, cy = H / 2, pin = null, shown = null, queued = false;

  const clamp = () => {
    zoom = Math.min(8, Math.max(1, zoom));
    cx = Math.min(W - W / 2 / zoom, Math.max(W / 2 / zoom, cx)); cy = Math.min(H - H / 2 / zoom, Math.max(H / 2 / zoom, cy));
    box.style.touchAction = zoom > 1 ? 'none' : 'pan-y';
  };
  const paint = () => {
    queued = false; clamp();
    const on = checked('layer'), cut = +$('cut').value;
    ctx.setTransform(zoom, 0, 0, zoom, W / 2 - cx * zoom, H / 2 - cy * zoom);
    if (shown) ctx.drawImage(shown, 0, 0);
    for (const k of ['flood', 'wc', 'io']) if (on.includes(k)) ctx.drawImage(tints[k], 0, 0);
    ctx.lineWidth = 1.6 / zoom;
    for (const [year, fill] of [['2024', '#e05bbd'], ['2025', COLOURS.fields]]) if (on.includes('f' + year))
      for (const f of paths[year]) if (f.score >= cut) { ctx.fillStyle = fill; ctx.strokeStyle = '#fff'; ctx.fill(f.p); ctx.stroke(f.p); }
    if (pin) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 / zoom; const r = 9 / zoom; for (const w of [5, 2.5]) { ctx.lineWidth = w / zoom; ctx.strokeStyle = w > 3 ? '#fff' : '#1b1b1b'; ctx.beginPath(); ctx.arc(...pin, r, 0, 7); ctx.stroke(); } }
    $('cutv').textContent = cut.toFixed(2);
  };
  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  const setDate = async () => {
    const [date] = checked('date');
    dates[date] ??= picture(`${DIR}${date}.jpg`);
    const image = await dates[date];
    if (checked('date')[0] !== date) return;
    shown = image; $('mapdate').textContent = d.dates[date] + ' 2026'; draw();
  };
  const place = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  const toMap = ([x, y]) => [(x - W / 2) / zoom + cx, (y - H / 2) / zoom + cy];
  const zoomTo = (z, at = [W / 2, H / 2]) => { const [mx, my] = toMap(at); zoom = Math.min(8, Math.max(1, z)); cx = mx - (at[0] - W / 2) / zoom; cy = my - (at[1] - H / 2) / zoom; draw(); };
  const inspect = ([x, y]) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    pin = [x, y];
    const i = (Math.floor(y) * W + Math.floor(x)) * 4, flag = c => bits[i + c] > 127;
    const field = year => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const f = paths[year].find(f => ctx.isPointInPath(f.p, x, y)); ctx.restore(); return f ? `yes, ${ha(f.area)}, score ${f.score.toFixed(2)}` : 'no field'; };
    $('info').innerHTML = `<b>At this place</b><br>In the flood footprint: ${flag(0) ? 'yes' : 'no'}<br>WorldCover 2021: ${flag(1) ? 'cropland' : 'not cropland'}<br>Impact Observatory 2025: ${flag(2) ? 'cropland' : 'not cropland'}<br>Global field map 2025: ${field('2025')}<br>Global field map 2024: ${field('2024')}<br><small>Fields are shown for the valley floor only.</small>`;
    draw();
  };

  const fingers = new Map(); let moved = 0, gap = 0;
  box.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; fingers.set(e.pointerId, place(e)); moved = 0; gap = 0; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return;
    const was = fingers.get(e.pointerId), now = place(e); fingers.set(e.pointerId, now);
    moved += Math.hypot(now[0] - was[0], now[1] - was[1]);
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (gap) zoomTo(zoom * g / gap, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); gap = g;
    } else { cx -= (now[0] - was[0]) / zoom; cy -= (now[1] - was[1]) / zoom; draw(); }
  });
  const lift = e => { if (!fingers.delete(e.pointerId)) return; if (e.type === 'pointerup' && moved < 14 && !fingers.size) inspect(toMap(place(e))); gap = 0; };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('dblclick', e => zoomTo(zoom * 2, place(e)));
  canvas.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoomTo(zoom * Math.exp(-e.deltaY / 200), place(e)); }, { passive: false });
  box.addEventListener('keydown', e => {
    const step = 120 / zoom, go = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (e.key === '+' || e.key === '=') zoomTo(zoom * 1.5); else if (e.key === '-') zoomTo(zoom / 1.5);
    else if (e.key === 'Enter' && e.target === box) inspect([cx, cy]); else if (go) { cx += go[0]; cy += go[1]; draw(); } else return;
    e.preventDefault();
  });
  $('zin').onclick = () => zoomTo(zoom * 1.6); $('zout').onclick = () => zoomTo(zoom / 1.6);
  document.querySelectorAll('[data-place]').forEach(b => b.addEventListener('click', () => { [, cx, cy, zoom] = PLACES[b.dataset.place]; draw(); }));
  onChange(['date'], setDate); onChange(['layer'], draw); $('cut').addEventListener('input', draw);
  [, cx, cy, zoom] = PLACES.devighat;
  await setDate();
}

// ---------- every possible answer ----------
const answersSection = (d, note) => {
  const rows = d.other.every_answer.rows, pick = i => [...new Set(rows.map(r => r[i]))].sort((a, b) => a - b);
  return `<div class="fsplit"><div><div class="fscroll"><svg class="fchart" id="dots" viewBox="0 0 ${small ? 390 : 620} 330" role="img" aria-label="Farmland in the footprint for every map and every rule"></svg></div>
      <p class="fnote">${inline(note)}</p></div>
    <div class="fctl">
      <fieldset><legend>Which map says where farmland is?</legend><div class="opts">${options('source', Object.entries(SOURCES), 'worldcover_2021')}</div></fieldset>
      <fieldset><legend>How bare must the ground be after the flood? (NDVI below)</legend><div class="opts">${options('bare', pick(1).map(v => [v, v.toFixed(2)]), 0.3)}</div></fieldset>
      <fieldset><legend>How high above the river can the flood reach?</legend><div class="opts">${options('height', pick(2).map(v => [v, `${v} m`]), 40)}</div></fieldset>
      <fieldset id="scoreset"><legend>Hide fields scoring below (field map only)</legend><div class="opts">${options('score', [[0, 'no filter'], [0.4, '0.4'], [0.5, '0.5']], 0)}</div></fieldset>
      <p class="fbig"><b id="answer"></b> <span id="answer-note"></span></p>
    </div></div>`;
};

function startAnswers(d, share) {
  const rows = d.other.every_answer.rows, names = Object.keys(SOURCES), W = small ? 390 : 620, L = small ? 172 : 180, R = W - 16, top = 400, x = v => L + (R - L) * v / top, y = i => 28 + i * 38;
  const draw = () => {
    const [source] = checked('source'), bare = +checked('bare')[0], height = +checked('height')[0], score = +checked('score')[0];
    const mine = r => r[1] === bare && r[2] === height && r[3] === (isFieldMap(r[0]) ? score : 0);
    $('scoreset').disabled = !isFieldMap(source);
    $('dots').innerHTML = (small ? [0, 200, 400] : [0, 100, 200, 300, 400]).map(t => `<line x1="${x(t)}" x2="${x(t)}" y1="8" y2="${y(6) + 18}" stroke="var(--line)"/><text x="${x(t)}" y="${y(6) + 38}" text-anchor="middle">${t}</text>`).join('')
      + names.map((n, i) => `<g data-source="${n}" class="row${n === source ? ' on' : ''}"><rect x="0" y="${y(i) - 18}" width="${W}" height="36" fill="${n === source ? 'var(--chip)' : 'transparent'}"/><text x="${L - 14}" y="${y(i) + 5}" text-anchor="end">${SOURCES[n]}</text>
        ${rows.filter(r => r[0] === n).sort((a, b) => mine(a) - mine(b)).map(r => `<circle cx="${x(r[4])}" cy="${y(i)}" r="${mine(r) ? 7 : 5}" fill="${isFieldMap(n) ? COLOURS.fields : COLOURS.land}" ${mine(r) ? 'stroke="var(--ink)" stroke-width="2.5"' : 'fill-opacity=".28"'}/>`).join('')}</g>`).join('')
      + `<text x="${R}" y="${y(6) + 60}" text-anchor="end">Farmland in the flood footprint (hectares)</text>`;
    const value = rows.find(r => r[0] === source && mine(r))[4];
    $('answer').textContent = ha(value);
    $('answer-note').textContent = `of farmland in the footprint, going by ${SOURCES[source]}.`;
    $('dots').querySelectorAll('[data-source]').forEach(g => g.addEventListener('click', () => { document.querySelector(`input[name="source"][value="${g.dataset.source}"]`).checked = true; draw(); }));
    share(source);
  };
  onChange(['source', 'bare', 'height', 'score'], draw);
  draw();
}

// ---------- other explanations ----------
function explanations(d, items) {
  const o = d.other, rows = o.every_answer.rows, land = Object.keys(SOURCES).filter(s => !isFieldMap(s));
  const base = s => rows.find(r => r[0] === s && r[1] === 0.3 && r[2] === 40 && r[3] === 0)[4];
  const values = land.map(base), day = o.greenness.find(g => g.date === 'day_after');
  const share = list => list.map(([label, v]) => [label, v, pc(v)]);
  const values_for = [
    { lowest: ha(Math.min(...values)), highest: ha(Math.max(...values)), mapped: pc(o.agreed_cropland.share_mapped_in_footprint) },
    { mapped: pc(o.by_slope[0].share) },
    { mapped: pc(o.by_patch_ha.at(-1).share) },
    { mapped: pc(o.plains.share['0']), mapped_strict: pc(o.plains.share['0.5']) },
    { fields_2024: o.fields_hit.field_map_2024, fields_2025: o.fields_hit.field_map_2025 },
    { still_green: pc(day.flooded_green_share) },
  ];
  const charts = [
    [[...land, 'field_map_2025'].map(s => [SOURCES[s], base(s), ha(base(s))])],
    [share(o.by_slope.map(r => [r.to > 60 ? `Over ${r.from}°` : `${r.from} to ${r.to}°`, r.share]))],
    [share(o.by_patch_ha.map(r => [r.to > 1e6 ? `Over ${r.from} ha` : `${r.from} to ${r.to} ha`, r.share]))],
    [share([['Plains near Biratnagar', o.plains.share['0']], ['Plains, scores of 0.5 and up', o.plains.share['0.5']], ['Hills and valleys here', o.agreed_cropland.share_mapped_whole_area]])],
    [['field_map_2025', 'field_map_2024'].map(s => [SOURCES[s], base(s), ha(base(s))])],
    [o.greenness.slice(0, 3).map(g => [`${g.label}, flooded`, Math.max(0, g.flooded), g.flooded.toFixed(2)]).concat(o.greenness.slice(0, 3).map(g => [`${g.label}, not flooded`, g.not_flooded, g.not_flooded.toFixed(2)])), 'Median greenness (NDVI)'],
  ];
  return charts.map((c, i) => { const w = obj(items[i]); return [w.question, w.verdict, fill(w.text, values_for[i]), ...c]; });
}

function startExplanations(list) {
  const show = i => {
    const [q, verdict, text, bars, title] = list[i], top = Math.max(...bars.map(b => b[1]));
    document.querySelectorAll('#asks button').forEach((b, j) => b.setAttribute('aria-pressed', i === j));
    $('why').innerHTML = `<p class="num">${esc(verdict)}</p><h3>${esc(q)}</h3><p>${inline(text)}</p>${title ? `<p class="fnote">${esc(title)}</p>` : ''}
      ${bars.map(([label, v, shown]) => `<div class="fbar"><p><span>${esc(label)}</span><b>${esc(shown)}</b></p><i style="--c:${/field map/i.test(label) ? COLOURS.fields : 'var(--acc)'};width:${100 * v / top}%"></i></div>`).join('')}`;
  };
  document.querySelectorAll('#asks button').forEach((b, i) => b.addEventListener('click', () => show(i)));
  show(0);
}

// ---------- is it coming back ----------
function greenChart(rows) {
  const days = { before: 0, day_after: 15, after: 40, later: 70, november: 100 }, W = small ? 390 : 760, H = 300, step = small ? 3 : 5.4, box = small ? 44 : 74, end = 60 + 100 * step, y = v => 20 + (H - 95) * (1 - v / 0.9);
  const x = r => 60 + days[r.date] * step;
  const line = (key, colour, dash) => `<path d="${rows.map((r, i) => `${i ? 'L' : 'M'}${x(r)},${y(Math.max(0, r[key]))}`).join('')}" fill="none" stroke="${colour}" stroke-width="3"${dash ? ' stroke-dasharray="7 5"' : ''}/>
    ${rows.map(r => `<circle cx="${x(r)}" cy="${y(Math.max(0, r[key]))}" r="5.5" fill="${colour}"/>`).join('')}`;
  return `<div class="fscroll"><svg class="fchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Greenness of flooded and unflooded ground from August to November">
      ${[0, .3, .6, .9].map(t => `<line x1="50" x2="${end}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)"/><text x="42" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join('')}
      <line x1="${60 + 14 * step}" x2="${60 + 14 * step}" y1="12" y2="${y(0)}" stroke="var(--mut)" stroke-dasharray="3 4"/><text x="${60 + 14 * step - 6}" y="${y(0) - 10}" text-anchor="end">flood</text>
      ${line('not_flooded', '#3f7d4e', true)}${line('flooded', 'var(--acc)')}
      <text x="${small ? W - 4 : end + 14}" y="${y(rows.at(-1).not_flooded) + (small ? 24 : 5)}"${small ? ' text-anchor="end"' : ''}>${small ? 'Not flooded' : 'Farmland not flooded'}</text><text x="${small ? W - 4 : end + 14}" y="${y(rows.at(-1).flooded) - (small ? 14 : 0)}"${small ? ' text-anchor="end"' : ''}>Flooded ground</text>
      ${rows.map(r => `<g class="day" data-date="${r.date}" tabindex="0" role="button" aria-label="Show ${r.label} on the map"><rect x="${x(r) - box / 2}" y="${y(0) + 10}" width="${box}" height="32" rx="5" fill="var(--bg)" stroke="var(--line)"/><text x="${x(r)}" y="${y(0) + 31}" text-anchor="middle"${small ? ' style="font-size:11.5px"' : ''}>${r.label.replace('August', 'Aug').replace('September', 'Sep').replace('October', 'Oct').replace('November', 'Nov')}</text></g>`).join('')}
      <text x="${small ? 14 : 50}" y="${H - 6}">Greenness (NDVI, median). Select a date for the map.</text></svg></div>`;
}

function startGreen() {
  const go = g => { const i = document.querySelector(`input[name="date"][value="${g.dataset.date}"]`); i.checked = true; i.dispatchEvent(new Event('input')); $('map').scrollIntoView(); };
  document.querySelectorAll('.day').forEach(g => { g.addEventListener('click', () => go(g)); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(g); } }); });
}

// ---------- along the river ----------
function drawRiver(d, source) {
  const green = d.per_10_km.map(r => r.greenery_lost_ha), crop = d.other.along_river[source];
  const W = small ? 390 : 760, H = 270, L = small ? 36 : 48, B = 44, top = Math.max(...green) * 1.08, step = (W - L - 8) / green.length, y = v => 8 + (H - B - 8) * (1 - v / top);
  const colour = isFieldMap(source) ? COLOURS.fields : 'var(--acc)';
  $('river-chart').innerHTML = `<div class="fscroll"><svg class="fchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Green ground lost and farmland in the footprint for each 10 km of river">
      ${[0, 50, 100, 150].map(t => `<line x1="${L}" x2="${W}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join('')}
      ${green.map((g, i) => { const x = L + i * step, v = crop[i] ?? 0; return `<g class="bar" data-i="${i}" tabindex="0"><rect x="${x}" width="${step}" y="0" height="${H - B}" fill="transparent"/>
        <rect x="${x + 3}" width="${step - 6}" y="${y(g)}" height="${y(0) - y(g)}" fill="#d8b9a4"/><rect x="${x + step * .28}" width="${step * .44}" y="${y(v)}" height="${y(0) - y(v)}" fill="${colour}"/>
        ${i % (small ? 4 : 2) ? '' : `<text x="${x + 3}" y="${H - B + 18}">${10 * i}</text>`}</g>`; }).join('')}
      <text x="${(W + L) / 2}" y="${H - 6}" text-anchor="middle">${small ? 'Distance from the China border (km)' : 'Distance along the valley from the China border (km)'}</text></svg></div>
    <ul class="fkey"><li style="--c:#d8b9a4">Green ground lost, hectares per 10 km</li><li style="--c:${colour}">Farmland in the footprint, ${SOURCES[source]}</li></ul>`;
  const say = i => { $('river-info').innerHTML = `<b>${10 * i} to ${10 * i + 10} km:</b> ${ha(green[i])} of green ground lost, and ${ha(crop[i] ?? 0)} of farmland in the footprint by ${SOURCES[source]}.`; };
  $('river-chart').querySelectorAll('.bar').forEach(b => ['pointerenter', 'focus', 'click'].forEach(e => b.addEventListener(e, () => say(+b.dataset.i))));
  say(green.indexOf(Math.max(...green)));
}

const labelled = r => `<p class="lead">By eye, over ${r.points} random points: about <b>${ha(r.farmland_lost.ha)}</b> of farmland was lost (95% interval ${ha(r.farmland_lost.low)} to ${ha(r.farmland_lost.high)}).</p>`;

// Words come from content/flood-map.json. A name in curly brackets, such as {mapped}, is filled in from the data.
const fill = (text, values = {}) => String(text ?? '').replace(/\{(\w+)\}/g, (m, k) => values[k] ?? m);

async function renderFlood() {
  const t = await getJSON('content/flood-map.json');
  await renderChrome('projects.html', t);
  const d = await getJSON(DIR + 'data.json');
  const part = k => obj(t[k]), note = (x, v) => x ? `<p class="fnote">${inline(fill(x, v))}</p>` : '';
  const points = (xs, v) => `<ul class="flist">${arr(xs).map(x => `<li>${inline(fill(x, v))}</li>`).join('')}</ul>`;
  const why = explanations(d, arr(part('reasons').items)), usual = s => d.other.every_answer.rows.find(r => r[0] === s && r[1] === 0.3 && r[2] === 40 && r[3] === 0)[4];
  const land = Object.keys(SOURCES).filter(s => !isFieldMap(s)).map(usual), green = d.other.greenness.at(-1);
  const quiet = Object.entries(d.controls).map(([k, v]) => `${v.lost_ha_per_km2} in the ${k} valley`).join(' and ');
  const top = part('top'), worst = Math.min(...d.other.greenness.flatMap(g => [g.flooded_clear, g.not_flooded_clear]));
  $('main').innerHTML = `
    <section class="sec top"><div class="wrap">
      <p><a class="back" href="projects.html">← ${esc(top.back)}</a></p>
      ${label(top.label)}<h1>${esc(top.heading)}</h1>${lead(top.intro)}
      <p><a href="flood-story.html">${esc(top.story_link)}</a></p>
      <div style="margin-top:28px">${swipe()}</div>
      ${note(top.image_note)}
      <div class="fnums">
        <div><b>${ha(d.greenery_lost_ha)}</b><span>${inline(top.number_1)}</span></div>
        <div><b>${Math.round(Math.min(...land))} to ${ha(Math.max(...land))}</b><span>${inline(top.number_2)}</span></div>
        <div><b>${ha(usual('field_map_2025'))}</b><span>${inline(fill(top.number_3, { fields_2024: ha(usual('field_map_2024')) }))}</span></div>
      </div>
    </div></section>
    ${section('map', part('map').label, esc(part('map').heading), mapSection(d) + note(part('map').note), 'alt')}
    ${section('answers', part('answers').label, esc(part('answers').heading), answersSection(d, part('answers').note))}
    ${section('why-section', part('reasons').label, esc(part('reasons').heading), `<div class="fsplit even"><div id="asks">${why.map(w => `<button type="button"><span>${esc(w[0])}</span><small>${esc(w[1])}</small></button>`).join('')}</div><div id="why" class="box" aria-live="polite"></div></div>`, 'alt')}
    ${section('green', part('green').label, esc(part('green').heading), `${lead(fill(part('green').intro, { green_again: green.flooded_green_share < .015 ? 'about 1%' : pc(green.flooded_green_share) }))}${greenChart(d.other.greenness)}${note(part('green').note, { clear: pc(worst) })}`)}
    ${section('river', part('river').label, esc(part('river').heading), `<div class="opts" id="river-pick">${options('river', Object.entries(SOURCES), 'worldcover_2021')}</div><p class="finfo" id="river-info" aria-live="polite"></p><div id="river-chart"></div>${note(part('river').note)}`, 'alt')}
    ${section('checks', part('checks').label, esc(part('checks').heading), `
      ${points(part('checks').points, { lost: d.lost_ha_per_km2.toFixed(1), other_valleys: quiet })}
      <h2 class="gh">${esc(part('checks').eye_heading)}</h2>
      ${d.labels ? labelled(d.labels) : lead(part('checks').eye_text)}`)}
    ${section('sources', part('sources').label, esc(part('sources').heading), points(part('sources').items), 'alt')}`;
  startSwipe();
  drawRiver(d, 'worldcover_2021');
  onChange(['river'], () => drawRiver(d, checked('river')[0]));
  startAnswers(d, source => { document.querySelector(`input[name="river"][value="${source}"]`).checked = true; drawRiver(d, source); });
  startExplanations(why);
  startGreen();
  await startMap(d);
}
