// Renders the site from site.json, courses.json and courses/<slug>/course.json.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getJSON = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
const statusOf = c => c.status || 'current';   // current | past | hidden
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const hasFiles = w => w.items.some(i => i.slides) || w.tutorial || w.workshop;
let site, courses;

const mark = `<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#2d7737"/><path d="M9 29c6-1 10-5 12-11s6-9 10-9c-2 3-3 6-4 10-2 7-8 11-18 10Z" fill="#fff" opacity=".95"/><circle cx="29" cy="11.5" r="1.4" fill="#2d7737"/></svg>`;

// Faint network of nodes behind the hero, a nod to the lab site.
const net = (() => {
  const p = [[4,22],[11,8],[19,30],[27,14],[33,40],[44,9],[52,26],[58,6],[66,34],[73,16],[81,42],[88,10],[95,28],[8,62],[22,78],[38,66],[61,84],[77,70],[92,88],[48,94]];
  const e = [[0,1],[1,3],[0,2],[2,3],[3,5],[2,4],[4,6],[5,6],[5,7],[6,8],[7,9],[8,9],[9,11],[8,10],[10,12],[11,12],[0,13],[13,14],[14,15],[15,4],[15,19],[16,19],[16,17],[17,10],[17,18],[18,12]];
  return `<svg class="net" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    ${e.map(([a, b]) => `<line x1="${p[a][0]}" y1="${p[a][1]}" x2="${p[b][0]}" y2="${p[b][1]}" vector-effect="non-scaling-stroke"/>`).join('')}
    ${p.map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".35"/>`).join('')}</svg>`;
})();

const ecg = (() => {
  let d = 'M0 22', x = 0;
  while (x < 1200) { d += ` L${x + 120} 22 l6 -4 l6 4 l8 0 l4 10 l6 -28 l6 22 l6 -4 l8 0`; x += 170; }
  return `<svg class="ecg" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
})();

async function renderChrome() {
  [site, courses] = await Promise.all([getJSON('site.json'), getJSON('courses.json')]);
  courses = courses.filter(c => statusOf(c) !== 'hidden');
  const page = location.pathname.split('/').pop() || 'index.html';
  // Home is index.html; Teaching is index.html#teaching and every course page.
  const cur = page === 'course.html' || (page === 'index.html' && location.hash === '#teaching')
    ? 'index.html#teaching' : page;
  const nav = site.nav.map(n => `<a href="${esc(n.href)}"${n.href === cur ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`).join('');
  $('head').innerHTML = `<div class="wrap bar"><a class="brand" href="index.html">${mark}<span><b>${esc(site.name)}</b><small>Teaching · course materials</small></span></a><nav aria-label="Main">${nav}</nav></div>`;
  const contact = site.nav.find(n => n.href.startsWith('mailto:'));
  const links = site.nav.filter(n => n.href !== 'index.html');
  $('foot').innerHTML = `${ecg}<div class="wrap">
      <div><p class="fb">${esc(site.name)}</p>${site.lines.map(l => `<p>${esc(l)}</p>`).join('')}</div>
      <div><h4>Courses</h4><ul>${courses.map(c => `<li><a href="course.html?c=${encodeURIComponent(c.slug)}">${esc(c.title)}</a></li>`).join('')}</ul></div>
      <div><h4>Links</h4><ul>${links.map(n => `<li><a href="${esc(n.href)}">${esc(n.label)}</a></li>`).join('')}</ul>
        ${contact ? `<p style="margin-top:14px"><a href="${esc(contact.href)}">${esc(contact.href.slice(7))}</a></p>` : ''}</div>
      <p class="legal">© ${new Date().getFullYear()} ${esc(site.name)} · Materials are released weekly.</p>
    </div>`;
}

const cta = () => {
  const contact = site.nav.find(n => n.href.startsWith('mailto:'));
  const research = site.nav.find(n => /^https?:/.test(n.href));
  return contact ? `<section class="cta"><div class="wrap">
      <div><p class="eyebrow"><i></i>Questions welcome</p><h2>Stuck on a lecture or a lab?</h2>
        <p>Write about anything in the slides, tutorials or workshops, or about research projects at the lab.</p></div>
      <div class="acts"><a class="btn go" href="${esc(contact.href)}">Email me</a>${research ? `<a class="btn ghost" href="${esc(research.href)}">Visit the lab</a>` : ''}</div>
    </div></section>` : '';
};

async function renderHome() {
  await renderChrome();
  const details = await Promise.all(courses.map(c => getJSON(`courses/${encodeURIComponent(c.slug)}/course.json`).catch(() => null)));
  const weeks = details.map(d => d?.weeks?.length || 0);
  const topics = details.reduce((t, d) => t + (d?.weeks || []).reduce((s, w) => s + w.items.length, 0), 0);
  const files = details.flatMap(d => (d?.weeks || []).flatMap(w => [...w.items.map(i => i.slides), w.tutorial, w.workshop]));
  const [role, place, ...more] = site.lines;
  const research = site.nav.find(n => /^https?:/.test(n.href));
  const pi = Math.max(0, courses.findIndex(c => statusOf(c) === 'current'));
  const pc = details[pi];
  const fig = pc ? `<figure class="fig" style="margin:0">
      <div class="fig-h"><span>Weekly schedule · ${esc(pc.code)}</span><span class="key"><span class="on">posted</span><span>soon</span></span></div>
      <ol>${pc.weeks.slice(0, 7).map((w, n) => `<li><b>W${pad(n + 1)}</b><span>${esc(w.topic)}</span><i class="${hasFiles(w) ? 'on' : ''}"></i></li>`).join('')}</ol>
      <figcaption class="cap"><b>Fig. 1</b> — The opening weeks of ${esc(pc.title)}. Green marks a week whose slides, tutorial or workshop are already posted.</figcaption>
    </figure>` : '';
  const row = c => {
    const i = courses.indexOf(c), d = details[i];
    return `<li><a class="crow" href="course.html?c=${encodeURIComponent(c.slug)}">
      <span class="k"><b>${esc(c.code)}</b>${esc(c.term)}</span>
      <span><h3>${esc(c.title)}</h3>${d?.description ? `<p>${esc(d.description)}</p>` : ''}<span class="m">${weeks[i] ? `${weeks[i]} weeks` : ''}</span></span>
      <span class="ar" aria-hidden="true">↗</span></a></li>`;
  };
  const both = courses.some(c => statusOf(c) === 'current') && courses.some(c => statusOf(c) === 'past');
  const group = (st, label) => {
    const g = courses.filter(c => statusOf(c) === st);
    return g.length ? `${both ? `<p class="grp">${label}</p>` : ''}<ul class="rows">${g.map(row).join('')}</ul>` : '';
  };
  $('main').innerHTML = `
    <section class="hero">${net}<div class="wrap">
      <div>
        <p class="eyebrow"><i></i>${esc(place || 'Teaching')}</p>
        <h1><em>Teaching</em> AI and computer science, week by week.</h1>
        <p class="lede">${[role, ...more].filter(Boolean).map(esc).join('. ')}.</p>
        <div class="acts"><a class="btn pri" href="#teaching">Browse courses</a>${research ? `<a class="btn" href="${esc(research.href)}">Danphe Intelligence Lab</a>` : ''}</div>
        <ul class="tags">${courses.map(c => `<li><a href="course.html?c=${encodeURIComponent(c.slug)}">${esc(c.title)}</a></li>`).join('')}</ul>
      </div>
      ${fig}
    </div></section>
    <section class="stats" aria-label="At a glance">
      <div><small>Courses</small><b>${courses.length}</b></div>
      <div><small>Weeks of lectures</small><b>${weeks.reduce((a, b) => a + b, 0)}</b></div>
      <div><small>Lecture topics</small><b>${topics}</b></div>
      <div><small>Files posted</small><b>${files.filter(Boolean).length}</b></div>
    </section>
    <section class="sec" aria-labelledby="teaching"><div class="wrap">
      <div class="sh"><div><p class="eyebrow">Teaching</p><h2 id="teaching">Courses</h2></div>
        <p>Each course follows its official syllabus: a lecture topic every week, with slides, a tutorial and a hands-on workshop.</p></div>
      ${group('current', 'Current courses')}${group('past', 'Past courses')}
    </div></section>
    <section class="sec alt"><div class="wrap split">
      <div><p class="eyebrow">How it works</p><h2>Every week, three kinds of material</h2>
        <p>Theory first, then practice. Lectures introduce an idea, tutorials work through it on paper, and workshops put it into code.</p></div>
      <ul class="checks">
        <li>Slides for every lecture topic, as a PDF</li>
        <li>A tutorial sheet that works through the week’s ideas</li>
        <li>A workshop that applies the technique to a real problem</li>
        <li>Posted here as each week is taught</li>
      </ul>
    </div></section>
    ${cta()}`;
  if (location.hash === '#teaching') $('teaching').scrollIntoView();
}

async function renderCourse() {
  await renderChrome();
  const slug = new URLSearchParams(location.search).get('c');
  const entry = courses.find(c => c.slug === slug);
  if (!entry) throw new Error('not available');
  const base = `courses/${encodeURIComponent(slug)}/`;
  const c = await getJSON(base + 'course.json');
  document.title = `${c.title} | ${site.name}`;
  const file = (f, label, what) => f
    ? `<a class="f" href="${base}${esc(f)}" target="_blank" rel="noopener" aria-label="${esc(label)}: ${esc(what)} (PDF, opens in a new tab)">${label}</a>`
    : `<span class="f off" title="Not posted yet">${label} · soon</span>`;
  const files = c.weeks.flatMap(w => [...w.items.map(i => i.slides), w.tutorial, w.workshop]);
  const done = files.filter(Boolean).length;
  const list = (h, arr) => arr && arr.length ? `<h2>${h}</h2><ul>${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  const week = (w, n) => `<li class="wk">
      <div class="k">Week<b>${pad(n + 1)}</b></div>
      <div><h3>${esc(w.topic)}</h3><ul class="items">${w.items.map(i => `<li><span>${esc(i.title)}</span>${file(i.slides, 'Slides', i.title)}</li>`).join('')}</ul></div>
      <div class="ex">${file(w.tutorial, 'Tutorial', w.topic)}${file(w.workshop, 'Workshop', w.topic)}</div>
    </li>`;
  $('main').innerHTML = `
    <section class="hero chero">${net}<div class="wrap">
      <div>
        <a class="back" href="index.html#teaching">← All courses</a>
        <p class="eyebrow"><i></i>${esc(c.code)} · ${esc(c.term)}</p>
        <h1>${esc(c.title)}</h1>
        ${c.description ? `<p class="lede">${esc(c.description)}</p>` : ''}
        <div class="acts"><a class="btn pri" href="#schedule">Weekly schedule</a></div>
      </div>
      <aside class="fig side">
        ${list('Prerequisites', c.prerequisites)}${list('Textbooks and readings', c.textbooks)}
        <div class="prog"><div class="fig-h"><span>Files posted</span><span>${files.length ? Math.round(done / files.length * 100) : 0}%</span></div>
          <b>${done}</b> <span style="color:var(--mut)">of ${files.length}</span>
          <div class="meter" role="img" aria-label="${done} of ${files.length} files posted"><i style="width:${files.length ? done / files.length * 100 : 0}%"></i></div></div>
      </aside>
    </div></section>
    <section class="sec"><div class="wrap">
      <div class="sh"><div><p class="eyebrow">Schedule</p><h2 id="schedule">Weekly schedule</h2></div>
        <p>${c.weeks.length} weeks. Slides, tutorials and workshops appear here as each week is taught.</p></div>
      <ol class="rows">${c.weeks.map(week).join('')}</ol>
    </div></section>
    ${cta()}`;
}

function showError(text) {
  $('main').innerHTML = `<div class="wrap msg"><p class="eyebrow"><i></i>Not found</p><h1>Nothing here yet</h1><p>${esc(text)}</p><a class="btn pri" href="index.html#teaching">See all courses</a></div>`;
}
