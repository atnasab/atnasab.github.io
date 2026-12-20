// Renders the site from site.json, courses.json and courses/<slug>/course.json.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getJSON = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
const statusOf = c => c.status || 'current';   // current | past | hidden
const $ = id => document.getElementById(id);
let site;

async function renderChrome() {
  site = await getJSON('site.json');
  const page = location.pathname.split('/').pop() || 'index.html';
  // Home is index.html; Teaching is index.html#teaching and every course page.
  const cur = page === 'course.html' || (page === 'index.html' && location.hash === '#teaching')
    ? 'index.html#teaching' : page;
  const nav = site.nav.map(n => `<a href="${esc(n.href)}"${n.href === cur ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`).join('');
  $('head').innerHTML = `<div class="wrap bar"><a class="brand" href="index.html">${esc(site.name)}</a><nav aria-label="Main">${nav}</nav></div>`;
  const contact = site.nav.find(n => n.href.startsWith('mailto:'));
  $('foot').innerHTML = `<div class="wrap"><div><b>${esc(site.name)}</b>${site.lines.slice(0, 2).map(l => `<p>${esc(l)}</p>`).join('')}</div>
    <div><p>Materials are released weekly.</p>${contact ? `<p><a href="${esc(contact.href)}">${esc(contact.href.slice(7))}</a></p>` : ''}</div></div>`;
}

const icons = {
  slides: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/></svg>',
  tutorial: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/></svg>',
  workshop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/></svg>'
};
const posted = w => w.items.some(i => i.slides) || w.tutorial || w.workshop;

async function renderHome() {
  await renderChrome();
  const list = (await getJSON('courses.json')).filter(c => statusOf(c) !== 'hidden');
  // Week counts come from each course file; a missing one just leaves the count out.
  const details = await Promise.all(list.map(c => getJSON(`courses/${encodeURIComponent(c.slug)}/course.json`).catch(() => null)));
  const weeks = details.map(d => d?.weeks?.length || 0);
  const [role, place, ...more] = site.lines;
  const research = site.nav.find(n => /^https?:/.test(n.href));
  const contact = site.nav.find(n => n.href.startsWith('mailto:'));
  // The hero panel previews the first course's opening weeks.
  const pi = Math.max(0, list.findIndex(c => statusOf(c) === 'current'));
  const pc = details[pi];
  const preview = pc ? `<div class="shot" aria-hidden="true"><div class="win"><div class="dots"><i></i><i></i><i></i></div>
      <h4>${esc(pc.title)}</h4><p class="sub">${esc(pc.code)} · ${esc(pc.term)}</p>
      <ol>${pc.weeks.slice(0, 7).map((w, n) => `<li><b>Week ${n + 1}</b><span>${esc(w.topic)}</span>${posted(w) ? '<em class="on">Slides</em>' : '<em>Soon</em>'}</li>`).join('')}</ol>
    </div></div>` : '';
  const tile = c => {
    const i = list.indexOf(c);
    return `<li><a href="course.html?c=${encodeURIComponent(c.slug)}">
      <span class="term">${esc(c.term)}</span>
      <span class="ttl">${esc(c.title)}</span>
      <span class="meta"><b>${esc(c.code)}</b>${weeks[i] ? `<span>${weeks[i]} weeks</span>` : ''}</span></a></li>`;
  };
  const group = (st, label, many) => {
    const g = list.filter(c => statusOf(c) === st);
    return g.length ? `${many ? `<h3 class="grp">${label}</h3>` : ''}<ul class="tiles">${g.map(tile).join('')}</ul>` : '';
  };
  const both = list.some(c => statusOf(c) === 'current') && list.some(c => statusOf(c) === 'past');
  const feats = [
    ['slides', 'Lecture slides', 'Every lecture topic gets its own slide deck, posted as a PDF after class.'],
    ['tutorial', 'Tutorials', 'Weekly problem sets that work through the ideas from that week\u2019s lectures.'],
    ['workshop', 'Workshops', 'Hands-on lab sessions that apply each technique to a real problem in code.']
  ];
  $('main').innerHTML = `
    <div class="wrap">
      <section class="hero">
        <div>
          ${place ? `<p class="kicker"><i></i>${esc(place)}</p>` : ''}
          <h1>${esc(site.name)} <span>teaches AI and computer science.</span></h1>
          <p class="lede">${[role, ...more].filter(Boolean).map(esc).join('. ')}.</p>
          <div class="acts"><a class="btn pri" href="#teaching">Browse courses</a>${research ? `<a class="btn" href="${esc(research.href)}">${esc(research.label)}</a>` : ''}</div>
          <p class="note">Materials are released weekly through each term.</p>
        </div>
        ${preview}
      </section>
    </div>
    <section class="band" aria-label="What each course offers">
      <div class="wrap feats">${feats.map(([k, h, p]) => `<div class="feat">${icons[k]}<h3>${h}</h3><p>${p}</p></div>`).join('')}</div>
    </section>
    <div class="wrap">
      <section class="sec" aria-labelledby="teaching">
        <h2 class="th" id="teaching">${list.length} courses in the BTech in AI <span>at Purbanchal University.</span></h2>
        <p class="thnote">${weeks.reduce((a, b) => a + b, 0)} weeks of lectures, tutorials and workshops</p>
        ${group('current', 'Current courses', both)}${group('past', 'Past courses', both)}
      </section>
      ${contact ? `<section class="cta"><h2>Questions about a course? <span>Write any time.</span></h2><a class="btn pri" href="${esc(contact.href)}">Get in touch</a></section>` : ''}
    </div>`;
  if (location.hash === '#teaching') $('teaching').scrollIntoView();
}

async function renderCourse() {
  await renderChrome();
  const slug = new URLSearchParams(location.search).get('c');
  const entry = (await getJSON('courses.json')).find(c => c.slug === slug);
  if (!entry || statusOf(entry) === 'hidden') throw new Error('not available');
  const base = `courses/${encodeURIComponent(slug)}/`;
  const c = await getJSON(base + 'course.json');
  document.title = `${c.title} | ${site.name}`;
  const file = (f, label, what) => f
    ? `<a class="f" href="${base}${esc(f)}" target="_blank" rel="noopener" aria-label="${esc(label)}: ${esc(what)} (PDF, opens in a new tab)">${label}</a>`
    : `<span class="f off" title="Not posted yet">${label} soon</span>`;
  const files = c.weeks.flatMap(w => [...w.items.map(i => i.slides), w.tutorial, w.workshop]);
  const done = files.filter(Boolean).length;
  const list = (h, arr) => arr && arr.length ? `<h2>${h}</h2><ul>${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  const week = (w, n) => `<li class="wk">
      <div><p class="no">Week ${n + 1}</p><h3>${esc(w.topic)}</h3>
        <ul class="items">${w.items.map(i => `<li><span>${esc(i.title)}</span>${file(i.slides, 'Slides', i.title)}</li>`).join('')}</ul></div>
      <div class="ex">${file(w.tutorial, 'Tutorial', w.topic)}${file(w.workshop, 'Workshop', w.topic)}</div>
    </li>`;
  $('main').innerHTML = `
    <div class="wrap">
      <a class="back" href="index.html#teaching">← All courses</a>
      <section class="chero">
        <div>
          <p class="pill">${esc(c.code)}</p>
          <h1>${esc(c.title)}</h1>
          <p class="term">${esc(c.term)}</p>
          ${c.description ? `<p class="desc">${esc(c.description)}</p>` : ''}
          <div class="acts"><a class="btn pri" href="#schedule">Weekly schedule</a></div>
        </div>
        <aside class="side">
          ${list('Prerequisites', c.prerequisites)}${list('Textbooks and readings', c.textbooks)}
          <div class="prog"><p><b>${done}/${files.length}</b>files posted so far</p>
            <div class="meter" role="img" aria-label="${done} of ${files.length} files posted"><i style="width:${files.length ? done / files.length * 100 : 0}%"></i></div></div>
        </aside>
      </section>
      <h2 class="th" id="schedule">Weekly schedule <span>${c.weeks.length} weeks of material.</span></h2>
      <p class="thnote">Slides, tutorials and workshops appear here as each week is taught.</p>
      <ol class="weeks">${c.weeks.map(week).join('')}</ol>
    </div>`;
}

function showError(text) {
  $('main').innerHTML = `<div class="wrap msg"><h1>Not found</h1><p>${esc(text)}</p><a class="btn" href="index.html#teaching">See all courses</a></div>`;
}
