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

// Flat poster of a Himalayan ridge under a crimson sky.
const mountains = `<svg class="art" viewBox="0 0 600 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration of a Himalayan mountain range under a crimson sky">
  <rect width="600" height="500" fill="var(--sky)"/>
  <circle cx="452" cy="132" r="54" fill="#fff" opacity=".92"/>
  <path d="M0 300 60 252 104 270 178 186 224 222 300 104 352 168 384 140 440 206 506 170 600 236V500H0Z" fill="var(--far)"/>
  <path d="M300 104 352 168 330 176 318 214 282 236 300 104Z M178 186 224 222 200 236 178 186Z M384 140 440 206 412 214 384 140Z" fill="#e7aab3"/>
  <path d="M300 104 316 128 305 125 296 142 287 128 279 136Z M384 140 394 156 386 154 380 164 375 152Z" fill="#fff"/>
  <path d="M0 352 92 288 150 318 232 262 320 330 402 276 470 306 540 268 600 292V500H0Z" fill="var(--mid)"/>
  <path d="M232 262 320 330 286 336 232 262Z M402 276 470 306 446 314 402 276Z M92 288 150 318 120 322 92 288Z" fill="#6a0617"/>
  <path d="M0 404Q120 352 226 384T424 372T600 364V500H0Z" fill="var(--near)"/>
  <path d="M0 470Q160 430 300 452T600 440V500H0Z" fill="#000" opacity=".5"/>
</svg>`;

async function renderHome() {
  await renderChrome();
  const list = (await getJSON('courses.json')).filter(c => statusOf(c) !== 'hidden');
  // Week counts come from each course file; a missing one just leaves the count out.
  const details = await Promise.all(list.map(c => getJSON(`courses/${encodeURIComponent(c.slug)}/course.json`).catch(() => null)));
  const weeks = details.map(d => d?.weeks?.length || 0);
  const lectures = details.reduce((t, d) => t + (d?.weeks || []).reduce((s, w) => s + (w.items?.length || 0), 0), 0);
  const [role, place, ...more] = site.lines;
  const row = (c, i) => `<li><a href="course.html?c=${encodeURIComponent(c.slug)}">
    <span class="code">${esc(c.code)}</span>
    <span class="ttl">${esc(c.title)}<span class="term">${esc(c.term)}</span></span>
    <span class="wks">${weeks[list.indexOf(c)] ? `${weeks[list.indexOf(c)]} weeks` : ''}</span>
    <span class="go" aria-hidden="true">→</span></a></li>`;
  const group = (st, label) => {
    const g = list.filter(c => statusOf(c) === st);
    return g.length ? `<h3 class="grp">${label}</h3><ul class="courses">${g.map(row).join('')}</ul>` : '';
  };
  const research = site.nav.find(n => /^https?:/.test(n.href));
  $('main').innerHTML = `
    <div class="wrap">
      <section class="hero">
        <div>
          <h1>${esc(site.name)}</h1>
          <ul class="roles">${[role, place, ...more].filter(Boolean).map(l => `<li>${esc(l)}</li>`).join('')}</ul>
          <div class="acts"><a class="btn pri" href="#teaching">Browse courses</a>${research ? `<a class="btn" href="${esc(research.href)}">${esc(research.label)}</a>` : ''}</div>
        </div>
        ${mountains}
      </section>
      <div class="figs">
        <div><b>${list.length}</b><span>courses</span></div>
        <div><b>${weeks.reduce((a, b) => a + b, 0)}</b><span>weeks of lectures</span></div>
        <div><b>${lectures}</b><span>lecture topics</span></div>
      </div>
      <section class="sec" aria-labelledby="teaching">
        <div class="sh"><h2 id="teaching">Teaching</h2><p>Slides, tutorials and workshops for each course. New materials are posted week by week through the term.</p></div>
        ${group('current', 'Current courses')}${group('past', 'Past courses')}
      </section>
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
  const posted = files.filter(Boolean).length;
  const list = (h, arr) => arr && arr.length ? `<section><h2>${h}</h2><ul>${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : '';
  const week = (w, n) => `<li class="wk">
      <div class="n"><small>Week</small>${n + 1}</div>
      <div><h3>${esc(w.topic)}</h3><ul class="items">${w.items.map(i => `<li><span>${esc(i.title)}</span>${file(i.slides, 'Slides', i.title)}</li>`).join('')}</ul></div>
      <div class="ex"><h4>Practice</h4>${file(w.tutorial, 'Tutorial', w.topic)}${file(w.workshop, 'Workshop', w.topic)}</div>
    </li>`;
  $('main').innerHTML = `
    <div class="wrap">
      <a class="back" href="index.html#teaching">← All courses</a>
      <header class="ch">
        <p class="code">${esc(c.code)}</p>
        <h1>${esc(c.title)}</h1>
        <p class="term">${esc(c.term)}</p>
      </header>
      <div class="about">
        <div>
          ${c.description ? `<p>${esc(c.description)}</p>` : ''}
          <div class="prog"><b>${posted} of ${files.length}</b> files posted so far
            <div class="meter" role="img" aria-label="${posted} of ${files.length} files posted"><i style="width:${files.length ? posted / files.length * 100 : 0}%"></i></div>
            Slides, tutorials and workshops appear here as each week is taught.</div>
        </div>
        <aside>${list('Prerequisites', c.prerequisites)}${list('Textbooks and readings', c.textbooks)}</aside>
      </div>
      <div class="sched-h"><h2>Weekly schedule</h2><p>${c.weeks.length} weeks</p></div>
      <ol class="weeks">${c.weeks.map(week).join('')}</ol>
    </div>`;
}

function showError(text) {
  $('main').innerHTML = `<div class="wrap msg"><h1>Not found</h1><p>${esc(text)}</p><a class="btn" href="index.html#teaching">See all courses</a></div>`;
}
