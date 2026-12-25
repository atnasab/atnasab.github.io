// The scrolling story. The map is redrawn from the scroll position alone, so it runs the same way backwards.
const DIR = 'assets/flood/';
const $ = id => document.getElementById(id);
const load = src => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = src; });
const getJSON = u => fetch(u).then(r => r.json());

// Where the camera is and what is drawn at each step. x, y and size are in pixels of the detailed picture (10 m each).
const BASE = { x: 700, y: 620, size: 1150, date: 'before', dim: 0, km: 0, line: 0, lost: 0, land: 0, field: 0, cut: 0 };
const RIVER = { x: -880, y: -420, size: 8600, date: 'before', dim: .25, line: 1 };
const STEPS = {
  title: { x: 760, y: 700, size: 1150, dim: .45 }, green: { x: 560, y: 1030, size: 560 },
  ice: { ...RIVER, x: 2700, y: -2900, size: 3400, line: 0 },
  border: { ...RIVER, x: 1900, y: -2000, size: 4800, km: 6 }, betrawati: { ...RIVER, x: 900, y: -1000, size: 6200, km: 44.5 },
  malekhu: { ...RIVER, km: 103.5 }, mugling: { ...RIVER, date: 'after', km: 146.5 }, toll: { ...RIVER, date: 'after', km: 146.5, dim: .72, line: .3 },
  dayafter: { x: 760, y: 700, size: 1050, date: 'day_after' }, lost: { x: 760, y: 700, size: 1050, date: 'after', lost: 1 },
  voice: { x: 1060, y: 200, size: 520, date: 'after', dim: .3 }, farmland: { x: 560, y: 1000, size: 640, date: 'after', dim: .3, land: 1 },
  fields: { x: 470, y: 1110, size: 420, date: 'after', dim: .3, land: .3, field: 1 }, cut: { x: 470, y: 1110, size: 420, date: 'after', dim: .3, land: .3, field: 1, cut: 1 },
  november: { x: 640, y: 900, size: 760, date: 'november' },
};
const WHEN = { before: '12 August 2026', after: '21 September 2026', day_after: '27 August 2026', november: '20 November 2026' };

function tint(image, colour, channel) {
  const c = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }), x = c.getContext('2d');
  x.drawImage(image, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), rgb = [1, 3, 5].map(i => parseInt(colour.slice(i, i + 2), 16));
  for (let i = 0; i < d.data.length; i += 4) { const a = d.data[i + channel]; d.data.set(rgb, i); d.data[i + 3] = a; }
  x.putImageData(d, 0, 0); return c;
}

async function startMap() {
  const [world, data] = await Promise.all([getJSON(DIR + 'story.json'), getJSON(DIR + 'data.json')]);
  const canvas = $('map'), ctx = canvas.getContext('2d'), sections = [...document.querySelectorAll('[data-step]')];
  const states = sections.map(s => ({ ...BASE, ...STEPS[s.dataset.step] })), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(document.documentElement), colour = n => css.getPropertyValue(n).trim();
  const [ox, oy] = world.origin, wide = world.size.map(n => n * world.shrink), pictures = {}, tints = {};
  const fields = data.fields[2025].filter(f => f[1]).map(([score, , , ring]) => { const p = new Path2D(); for (let i = 0; i < ring.length; i += 2) p.lineTo(ring[i], ring[i + 1]); p.closePath(); return { score, p }; });
  const mix = (a, b, t) => a + (b - a) * t;
  let W, H, ratio, queued;

  const now = () => {
    const middle = innerHeight / 2, centres = sections.map(s => { const r = s.getBoundingClientRect(); return r.top + r.height / 2; });
    let i = centres.findLastIndex(c => c <= middle); if (i < 0) return [states[0], states[0], 0];
    if (i >= states.length - 1) return [states.at(-1), states.at(-1), 0];
    let t = (middle - centres[i]) / (centres[i + 1] - centres[i]);
    t = still ? Math.round(t) : Math.min(1, Math.max(0, (t - .2) / .6)); 
    return [states[i], states[i + 1], t * t * (3 - 2 * t)];
  };
  const backdrop = (date, alpha) => {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    const far = pictures['river_' + date], near = pictures[date];
    if (far) ctx.drawImage(far, ox, oy, ...wide);
    if (near) ctx.drawImage(near, 0, 0);
    ctx.globalAlpha = 1;
  };
  const paint = () => {
    queued = false;
    const [a, b, t] = now(), s = {};
    for (const k of Object.keys(BASE)) if (k !== 'date' && k !== 'size') s[k] = mix(a[k], b[k], t);
    s.size = Math.exp(mix(Math.log(a.size), Math.log(b.size), t));
    const tall = W <= 760, title = a === states[0] ? 1 - t : 0;
    const roomW = tall ? W : W * mix(.62, 1, title), roomH = tall ? H * .62 : H, scale = Math.min(roomW, roomH) / s.size * (tall && s.line ? .92 : 1);
    const px = tall ? W / 2 : W - roomW / 2, py = tall ? H * .36 : H / 2;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.fillStyle = colour('--bg'); ctx.fillRect(0, 0, W, H);
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * (px - s.x * scale), ratio * (py - s.y * scale));
    backdrop(a.date, 1); if (b.date !== a.date) backdrop(b.date, t);
    // soften the edges of the whole-river picture
    const fade = 900, edge = (x0, y0, x1, y1, r) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, colour('--bg')); g.addColorStop(1, 'rgba(12,21,18,0)'); ctx.fillStyle = g; ctx.fillRect(...r); };
    edge(ox, 0, ox + fade, 0, [ox - 9, oy - 9, fade + 9, wide[1] + 18]); edge(ox + wide[0], 0, ox + wide[0] - fade, 0, [ox + wide[0] - fade, oy - 9, fade + 9, wide[1] + 18]);
    edge(0, oy, 0, oy + fade, [ox - 9, oy - 9, wide[0] + 18, fade + 9]); edge(0, oy + wide[1], 0, oy + wide[1] - fade, [ox - 9, oy + wide[1] - fade, wide[0] + 18, fade + 9]);
    if (s.dim) { ctx.globalAlpha = s.dim; ctx.fillStyle = colour('--bg'); ctx.fillRect(ox, oy, ...wide); ctx.globalAlpha = 1; }
    for (const k of ['lost', 'land']) if (tints[k] && s[k]) { ctx.globalAlpha = s[k] * .92; ctx.drawImage(tints[k], 0, 0); }
    if (s.field) for (const f of fields) {
      ctx.globalAlpha = s.field * (f.score < .5 ? 1 - s.cut : 1); ctx.fillStyle = colour('--field'); ctx.strokeStyle = '#04202a'; ctx.lineWidth = 1 / scale; ctx.fill(f.p); ctx.stroke(f.p);
    }
    if (s.line) {
      ctx.globalAlpha = s.line; ctx.lineJoin = ctx.lineCap = 'round';
      const path = new Path2D(); world.river.forEach(([x, y, km]) => { if (km <= s.km) path.lineTo(x, y); });
      for (const [w, c] of [[9, 'rgba(12,21,18,.6)'], [4, colour('--lost')]]) { ctx.lineWidth = w / scale; ctx.strokeStyle = c; ctx.stroke(path); }
      ctx.font = `600 ${15 / scale}px Inter, sans-serif`; ctx.textBaseline = 'middle';
      for (const [name, km] of Object.entries(world.stops)) {
        const [x, y] = world.river.reduce((p, q) => Math.abs(q[2] - km) < Math.abs(p[2] - km) ? q : p), reached = Math.min(1, Math.max(0, (s.km - km + 4) / 4));
        if (!reached) continue;
        ctx.globalAlpha = s.line * reached; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 5 / scale, 0, 7); ctx.fill();
        const left = name === 'China border', up = name === 'Malekhu', above = up || name === 'Mugling';
        ctx.textAlign = left ? 'right' : up ? 'center' : 'left'; ctx.lineWidth = 4 / scale; ctx.strokeStyle = 'rgba(12,21,18,.85)';
        const at = [x + (left ? -12 : up ? 0 : name === 'Mugling' ? -4 : 12) / scale, y - (above ? 20 : 0) / scale]; ctx.strokeText(name, ...at); ctx.fillText(name, ...at);
      }
    }
    ctx.globalAlpha = 1;
const here = t < .5 ? a : b, flood = here.size > 2000;
    $('when').textContent = flood ? '26 August 2026' : WHEN[here.date];
    $('credit').textContent = (flood ? `Image from ${WHEN[here.date].slice(0, -5)}. ` : '') + 'Contains modified Copernicus Sentinel-2 data, 2026';
  };
  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  const resize = () => { ratio = Math.min(2, devicePixelRatio || 1); W = $('stage').clientWidth; H = $('stage').clientHeight; canvas.width = W * ratio; canvas.height = H * ratio; draw(); };
  new ResizeObserver(resize).observe($('stage'));
  addEventListener('scroll', draw, { passive: true }); resize();

  const put = (name, file) => load(DIR + file).then(i => { pictures[name] = i; draw(); });
  await Promise.all([put('before', 'before.jpg'), put('river_before', 'river_before.jpg')]);
  load(DIR + 'story_layers.png').then(i => { tints.lost = tint(i, colour('--lost'), 0); tints.land = tint(i, colour('--land'), 1); draw(); });
  for (const n of ['after', 'day_after', 'november']) for (const f of ['river_' + n, n]) put(f, f + '.jpg');
}

const squares = (n, per, colour) => `<svg viewBox="0 0 ${per * 10 - 2} ${Math.ceil(n / per) * 10 - 2}" style="max-width:${per * 17}px" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<rect x="${i % per * 10}" y="${Math.floor(i / per) * 10}" width="8" height="8" rx="1" fill="${colour}"/>`).join('')}</svg>`;
$('squares').innerHTML = [[347, 25, 'var(--land)', '347 hectares', 'Cropland on WorldCover 2021, the highest of five land cover maps. The lowest shows 212.'],
  [29, 8, 'var(--field)', '29 hectares', 'Fields on the global field map for 2025. The 2024 edition shows 3.'], [4, 8, 'var(--field)', '4 hectares', 'The same field map for 2025, hiding scores below 0.5']]
  .map(([n, per, c, big, text]) => `<div>${squares(n, per, c)}<b>${big}</b><span>${text}</span></div>`).join('');
const COUNTS = [['Farmland affected, in the government\'s assessment', '1,806 ha', 1806, 1806, '#cfd6d0', 6], ['Land of all kinds damaged, in the National Planning Commission\'s report', '1,206 ha', 1206, 1206, '#cfd6d0', 7],
  ['Green ground still bare a month later, seen by satellite', '959 ha', 959, 959, 'var(--lost)'], ['Cropland in the flood\'s path, on five land cover maps', '212 to 347 ha', 347, 212, 'var(--land)'], ['Fields in the flood\'s path, on the 2025 global field map', '29 ha', 29, 29, 'var(--field)']];
$('counts').innerHTML = COUNTS.map(([name, text, high, low, c, ref]) => `<div><p><span>${name}${ref ? `<a class="ref" href="#s${ref}">${ref}</a>` : ''}</span><b>${text}</b></p><i style="--c:${c};--low:${100 * low / high}%;width:${100 * high / 1806}%"></i></div>`).join('');
startMap();
