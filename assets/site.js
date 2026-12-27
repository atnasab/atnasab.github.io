// Renders every page. All words and pictures come from the JSON files at the site root and in content/,
// which are edited with forms at app.pagescms.org (see .pages.yml). Each page calls one render function.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// no-cache: the browser asks whether its saved copy is still current, so new courses and posts show at once.
const fresh = u => fetch(u, { cache: 'no-cache' });
const getJSON = u => fresh(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
const getText = u => fresh(u).then(r => { if (!r.ok) throw new Error(u); return r.text(); });
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const statusOf = c => c.status || 'current';            // current | past | hidden
const live = l => l && l.href;                          // links with an empty href are hidden
const arr = v => Array.isArray(v) ? v : [];             // the editor may leave out empty lists and boxes
const obj = v => v || {};
const newTab = u => /^https?:/.test(u) ? ' target="_blank" rel="noopener"' : '';
const go = (l, cls = 'go') => live(l) ? `<a class="${cls}" href="${esc(l.href)}"${newTab(l.href)}>${esc(l.label)}</a>` : '';
const slugify = t => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
const slugOf = x => x.slug || slugify(x.title);          // the last part of a course or post address
// Short formatting inside any text box: **bold**, *italic*, `code`, [link](address), ![picture](address)
const inline = s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1">')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => /^(https?:|mailto:|[\w./#?=&;%~-]+$)/.test(u) ? `<a href="${u}">${t}</a>` : t)
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
const lead = t => t ? `<p class="lead">${inline(t)}</p>` : '';
const label = t => t ? `<p class="label">${esc(t)}</p>` : '';
const chips = t => arr(t).length ? `<ul class="chips">${arr(t).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
const linkList = (ls, cls = 'links') => arr(ls).filter(live).length
  ? `<ul class="${cls}">${arr(ls).filter(live).map(l => `<li><a href="${esc(l.href)}"${/^https?:/.test(l.href) ? ' target="_blank" rel="noopener"' : ''}>${esc(l.label)}</a></li>`).join('')}</ul>` : '';
const fmtDate = d => { const t = new Date(d + 'T00:00:00'); return isNaN(t) ? esc(d) : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const section = (id, label, title, body, cls = '') =>   // also used by assets/flood/flood.js
  `<section class="sec ${cls}"${id ? ` id="${id}"` : ''} aria-labelledby="${id || label}-h"><div class="wrap">
    <p class="label">${esc(label)}</p><h2 id="${id || label}-h">${title}</h2>${body}</div></section>`;
let site;

const COLOURS_OF = { background: ['--bg'], cards: ['--card', '--band'], text: ['--ink'], links: ['--acc'], highlight: ['--hi'] };

// page: its file name, to mark the menu. content: its words, with a title and a search description.
async function renderChrome(page, content = {}) {
  site = await getJSON('site.json');
  for (const [k, names] of Object.entries(COLOURS_OF)) {
    const v = obj(site.colours)[k];
    if (/^#[0-9a-f]{6}$/i.test(v || '')) names.forEach(n => document.documentElement.style.setProperty(n, v));
  }
  const home = page === 'index.html';
  document.title = content.title && !home ? `${content.title} | ${site.name}` : site.name;
  if (content.description) document.querySelector('meta[name="description"]')?.setAttribute('content', content.description);
  const nav = arr(site.nav).filter(live).map(n => `<a href="${esc(n.href)}"${n.href === page && !home ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`).join('');
  $('head').innerHTML = `<div class="wrap bar"><a class="brand" href="index.html">${esc(site.name)}</a><nav aria-label="Main">${nav}</nav></div>`;
  $('foot').innerHTML = `<div class="wrap" id="contact">${home && site.contact_heading ? `<h2>${esc(site.contact_heading)}</h2>` : ''}
    <a class="mail" href="mailto:${esc(site.email)}">${esc(site.email)}</a>
    <div class="frow">${linkList(site.links)}${linkList(site.more)}<span>© ${new Date().getFullYear()} ${esc(site.name)}</span></div></div>`;
}

// ---------- publications ----------
const bibtex = p => {
  const kind = p.type === 'conference' ? 'inproceedings' : 'misc';
  const authors = p.authors.replace(/,? and /, ', ').match(/[^,]+,\s*[^,]+/g).map(a => a.trim()).join(' and ');
  const f = [['title', p.title], ['author', authors], [p.type === 'conference' ? 'booktitle' : 'howpublished', p.venue], ['year', p.year], ['doi', p.doi]].filter(([, v]) => v);
  return `@${kind}{${p.id},\n${f.map(([k, v]) => `  ${k} = {${v}}`).join(',\n')}\n}`;
};
const kindOf = (p, t) => p.label || (p.type === 'conference' || p.type === 'journal' ? t.reviewed_label || 'Peer-reviewed' : t.preprint_label || 'Preprint');
const authorsOf = (p, t) => { const me = esc(t.my_name); return me ? esc(p.authors).replace(me, `<b>${me}</b>`) : esc(p.authors); };
const pubItem = (p, t) => `<li class="pub"><p class="kind"><b>${esc(kindOf(p, t))}</b>${esc(p.year)}</p>
    <div class="what"><h2>${esc(p.title)}</h2>
      <p class="au">${authorsOf(p, t)}<br><em>${esc(p.venue)}</em></p>
      ${p.abstract || p.takeaway ? `<p class="ab">${inline(p.abstract || p.takeaway)}</p>` : ''}
      <div class="act">${arr(p.links).map(l => go(l, '')).join('')}
        <details><summary>${esc(t.cite || 'Cite this')}</summary><pre tabindex="0">${esc(bibtex(p))}</pre></details></div></div></li>`;

// ---------- home ----------
async function renderHome() {
  const c = await getJSON('content/home.json');
  await renderChrome('index.html', c);
  const q = obj(c.question), research = obj(c.research), cmp = obj(c.compare);
  $('main').innerHTML = `
    <section class="hero"><div class="wrap">
      <div class="say">
        <p class="who">${site.photo ? `<img src="${esc(site.photo)}" alt="Portrait of ${esc(site.name)}" width="88" height="88">` : ''}<span><strong>${esc(site.role)}</strong><br>${esc(site.affiliation)}<br>${esc(site.location)}</span></p>
        <h1>${esc(c.headline)}</h1>
        <p>${inline(c.intro)}</p>
        <div class="acts">${arr(c.buttons).map((b, i) => go(b, i ? 'btn' : 'btn fill')).join('')}</div>
      </div>
      ${q.hide || !q.question ? '' : `<div class="ask" id="ask">
        <div class="sat"><img alt=""><img class="cloud" src="${esc(q.cover_image)}" alt="${esc(q.cover_alt)}"><i aria-hidden="true"></i></div>
        <div class="panel" id="q"><h2 tabindex="-1">${esc(q.question)}</h2>
          <div class="picks">${arr(q.choices).map(x => `<button type="button">${esc(x.label)}</button>`).join('')}</div>
          <p>${inline(q.note)}</p></div>
        <div class="panel" id="a" hidden><h2 tabindex="-1"></h2>
          <dl class="said">${arr(q.models).map(m => `<dt>${esc(m.name)}</dt><dd><span${m.highlight ? ' class="yes"' : ''}>${esc(m.answer)}</span></dd>`).join('')}</dl>
          <div class="next">${go(q.link, '')}<button type="button" id="again">${esc(q.reset || 'Start again')}</button></div>
          ${q.credit ? `<p>${esc(q.credit)}</p>` : ''}</div>
      </div>`}
    </div></section>
    ${research.hide ? '' : `<section class="sec alt" id="research"><div class="wrap"><h2>${esc(research.heading)}</h2>
      ${arr(research.themes).map(t => `<article class="rq"><h3>${esc(t.q)}</h3><div><p>${inline(t.text)}</p>${go(t.link)}</div></article>`).join('')}
    </div></section>`}
    ${cmp.hide ? '' : `<section class="sec dark"><div class="wrap">
      <div class="txt"><h2>${esc(cmp.heading)}</h2>
        <p>${inline(cmp.text)}</p>
        <dl class="ha">${arr(cmp.numbers).map(n => `<div><dt>${esc(n.text)}</dt><dd>${esc(n.value)}</dd></div>`).join('')}</dl>
        ${cmp.note ? `<p class="small">${inline(cmp.note)}</p>` : ''}${go(cmp.link)}</div>
      <div class="cmp" id="cmp"><div class="sat">
          <img src="${esc(cmp.after_image)}" alt="${esc(cmp.after_alt)}" loading="lazy">
          <img class="top" src="${esc(cmp.before_image)}" alt="${esc(cmp.before_alt)}" loading="lazy"><i aria-hidden="true"></i></div>
        <p class="ends"><span>${esc(cmp.before_label)}</span><span>${esc(cmp.after_label)}</span></p>
        <input type="range" min="0" max="100" value="50" aria-label="Slide between the two pictures">
        ${cmp.credit ? `<p class="small">${esc(cmp.credit)}</p>` : ''}</div>
    </div></section>`}
    ${arr(c.columns).length ? `<section class="sec" id="teaching"><div class="wrap duo">
      ${c.columns.map(x => `<div><h2>${esc(x.heading)}</h2>${arr(x.paragraphs).map(p => `<p>${inline(p)}</p>`).join('')}${arr(x.links).map(l => go(l)).join('')}</div>`).join('')}
    </div></section>` : ''}`;
  if ($('ask')) startQuestion(q);
  $('cmp')?.querySelector('input').addEventListener('input', e => $('cmp').style.setProperty('--cut', e.target.value + '%'));
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
}

function startQuestion(q) {
  const ask = $('ask'), [clear, cloud] = ask.querySelectorAll('img');
  // Load the answer picture only once the other covers it, so the answer never shows early.
  const loadClear = () => { if (!clear.src) clear.src = q.answer_image; };
  if (cloud.complete) loadClear(); else { cloud.addEventListener('load', loadClear); cloud.addEventListener('error', loadClear); }
  const show = reply => {
    loadClear();
    const done = reply !== null;
    ask.classList.toggle('done', done);
    $('q').hidden = done; $('a').hidden = !done;
    clear.alt = done ? q.answer_alt || '' : '';
    cloud.alt = done ? '' : q.cover_alt || '';
    const h = $(done ? 'a' : 'q').querySelector('h2');
    if (done) h.textContent = reply;
    h.focus({ preventScroll: true });
  };
  ask.querySelectorAll('.picks button').forEach((b, i) => b.addEventListener('click', () => show(q.choices[i].reply || '')));
  $('again').addEventListener('click', () => show(null));
}

// ---------- publications page ----------
async function renderPublications() {
  const t = await getJSON('content/papers.json');
  await renderChrome('publications.html', t);
  const pubs = await getJSON('publications.json');
  const done = pubs.filter(p => p.type !== 'progress'), prep = pubs.filter(p => p.type === 'progress');
  $('main').innerHTML = `<section class="sec top"><div class="wrap"><h1>${esc(t.heading)}</h1>
      ${lead(t.intro)}
      <ul class="pubs">${done.map(p => pubItem(p, t)).join('')}</ul>
      ${prep.length ? `<h2 class="gh">${esc(t.prep_heading)}</h2><ul class="prep">${prep.map(p => `<li><h3>${esc(p.title)}</h3><p>${authorsOf(p, t)} ${inline(p.abstract)}</p></li>`).join('')}</ul>` : ''}
    </div></section>`;
}

// ---------- projects page ----------
async function renderProjects() {
  const t = await getJSON('content/projects.json');
  await renderChrome('projects.html', t);
  const groups = await getJSON('projects.json');
  $('main').innerHTML = `<section class="sec top"><div class="wrap">
      ${label(t.label)}<h1>${esc(t.heading)}</h1>${lead(t.intro)}
      ${groups.map(g => `<h2 class="gh">${esc(g.group)}</h2><div class="cards">${arr(g.items).map(p => `<article class="card${p.image ? ' pic' : ''}">
        ${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : ''}<h3>${esc(p.title)}</h3><p>${inline(p.text)}</p>${chips(p.tags)}
        ${arr(p.links).filter(live).length ? `<p class="pl">${p.links.filter(live).map(l => `<a href="${esc(l.href)}"${newTab(l.href)}>${esc(l.label)} ${newTab(l.href) ? '↗' : '→'}</a>`).join('')}</p>` : ''}
      </article>`).join('')}</div>`).join('')}
    </div></section>`;
}

// ---------- animations ----------
async function renderAnimations() {
  const t = await getJSON('content/animations.json');
  await renderChrome('animations.html', t);
  const groups = await getJSON('animations.json');
  $('main').innerHTML = `<section class="sec top"><div class="wrap">
      ${label(t.label)}<h1>${esc(t.heading)}</h1>${lead(t.intro)}
      ${groups.map(g => `<h2 class="gh">${esc(g.group)}</h2><div class="cards">${arr(g.items).map(a => `<a class="card anim" href="${esc(a.href)}">
        ${a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy">` : ''}
        <h3>${esc(a.title)}</h3>${a.course ? `<p class="cc">${esc(a.course)}</p>` : ''}<p>${esc(a.text)}</p>${chips(a.tags)}
        <p class="pl"><span class="go">${esc(t.open)} →</span></p>
      </a>`).join('')}</div>`).join('')}
    </div></section>`;
}

// ---------- CV page ----------
async function renderCV() {
  const [cv, pubs, words] = await Promise.all([getJSON('cv.json'), getJSON('publications.json'), getJSON('content/papers.json')]);
  await renderChrome('cv.html', cv);
  const h = obj(cv.headings), done = pubs.filter(p => p.type !== 'progress');
  const side = (title, rows) => arr(rows).length ? `<h2>${esc(title)}</h2>${rows.map(r => `<p><b>${esc(r.what)}</b><small>${[r.where, r.when].filter(Boolean).map(esc).join('<br>')}</small></p>`).join('')}` : '';
  $('main').innerHTML = `<section class="sec top"><div class="wrap cv">
      <aside>${site.photo ? `<img class="pic" src="${esc(site.photo)}" alt="Portrait of ${esc(site.name)}">` : ''}
        <h1>${esc(site.name)}</h1><p>${esc(site.title)}</p>
        ${cv.pdf ? `<p><a class="btn" href="${esc(cv.pdf)}" target="_blank" rel="noopener">${esc(h.pdf || 'Download PDF')}</a></p>` : ''}
        ${side(h.education, cv.education)}${side(h.awards, cv.awards)}
        ${arr(cv.skills).length ? `<h2>${esc(h.skills)}</h2>${cv.skills.map(x => `<p><b>${esc(x.name)}</b><small>${esc(x.text)}</small></p>`).join('')}` : ''}</aside>
      <div class="main"><h2>${esc(h.experience)}</h2>
        <ul class="cvl">${arr(cv.experience).map(r => `<li><h3>${esc(r.what)}</h3><p class="where">${[r.where, r.when].filter(Boolean).map(esc).join('<br>')}</p>
          ${arr(r.points).length > 1 ? `<ul>${r.points.map(x => `<li>${inline(x)}</li>`).join('')}</ul>` : `<div>${inline(arr(r.points)[0])}</div>`}</li>`).join('')}</ul>
        ${arr(cv.sections).map(x => `<h2>${esc(x.heading)}</h2><ul class="cvl">${arr(x.items).map(r => `<li><h3>${esc(r.what)}</h3>${r.where || r.when ? `<p class="where">${[r.where, r.when].filter(Boolean).map(esc).join('<br>')}</p>` : ''}${r.text ? `<div>${inline(r.text)}</div>` : ''}</li>`).join('')}</ul>`).join('')}
        ${done.length ? `<h2>${esc(h.papers)}</h2><ul class="cvl">${done.map(p => `<li><h3>${esc(p.title)}</h3><p class="where">${esc(kindOf(p, words))}, ${esc(p.year)}</p></li>`).join('')}</ul>
        <a class="go" href="publications.html">${esc(h.papers_link)}</a>` : ''}</div>
    </div></section>`;
}

// ---------- teaching ----------
const courseItem = c => `<li><a href="course.html?c=${encodeURIComponent(slugOf(c))}"><span class="cc">${esc(c.code)}</span><span class="ct">${esc(c.title)}</span><span class="cm">${esc(c.term)}</span></a></li>`;

async function renderTeaching() {
  const t = await getJSON('content/teaching.json');
  await renderChrome('teaching.html', t);
  const courses = await getJSON('courses.json');
  const group = (st, h) => { const g = courses.filter(c => statusOf(c) === st);
    return g.length ? `<h2 class="gh">${esc(h)}</h2><ul class="courses">${g.map(courseItem).join('')}</ul>` : ''; };
  $('main').innerHTML = `<section class="sec top"><div class="wrap">
      ${label(t.label)}<h1>${esc(t.heading)}</h1>${lead(t.intro)}
      ${group('current', t.current_heading)}${group('past', t.past_heading)}
      ${arr(t.sections).map(x => `<h2 class="gh">${esc(x.heading)}</h2><p>${inline(x.text)}</p>`).join('')}
    </div></section>`;
}

async function renderCourse() {
  const t = await getJSON('content/teaching.json'), w = obj(t.course);
  await renderChrome('teaching.html', { title: t.title });
  const slug = new URLSearchParams(location.search).get('c');
  const c = (await getJSON('courses.json')).find(x => slugOf(x) === slug && statusOf(x) !== 'hidden');
  if (!c) throw new Error('not available');
  document.title = `${c.title} | ${site.name}`;
  const urlOf = f => /^(\/|https?:)/.test(f) ? f : `courses/${encodeURIComponent(slug)}/${f}`;
  const file = (f, name, what) => { if (!f) return ''; const kind = f.split('.').pop();
    return /\.pdf$/i.test(f)
      ? `<a class="f" href="${esc(urlOf(f))}" target="_blank" rel="noopener" aria-label="${esc(name)}: ${esc(what)} (PDF, opens in a new tab)">${esc(name)}</a>`
      : /^https?:/.test(f) ? `<a class="f" href="${esc(f)}" target="_blank" rel="noopener">${esc(name)}</a>`
      : `<a class="f" href="${esc(urlOf(f))}" download aria-label="${esc(name)}: ${esc(what)} (${esc(kind)}, download)">${esc(name)} (.${esc(kind)})</a>`; };
  const list = (h, xs) => arr(xs).length ? `<h3>${esc(h)}</h3><ul>${xs.map(x => `<li>${inline(x)}</li>`).join('')}</ul>` : '';
  const week = (k, n) => `<li class="wk"><div class="wn">${esc(w.week || 'Week')} ${pad(n + 1)}</div>
      <div><h3>${esc(k.topic)}</h3><ul class="items">${arr(k.items).map(i => `<li><span>${esc(i.title)}</span>${file(i.slides, w.slides || 'Slides', i.title)}</li>`).join('')}</ul>${k.note ? `<p class="wnote">${inline(k.note)}</p>` : ''}</div>
      <div class="ex">${file(k.tutorial, w.tutorial || 'Tutorial', k.topic)}${file(k.workshop, w.workshop || 'Workshop', k.topic)}${arr(k.files).map(x => file(x.file, x.label, k.topic)).join('')}</div></li>`;
  const aside = list(w.prerequisites, c.prerequisites) + list(w.textbooks, c.textbooks);
  $('main').innerHTML = `<section class="sec top"><div class="wrap">
      <p><a class="back" href="teaching.html">← ${esc(w.back)}</a></p>
      ${label([c.code, c.term].filter(Boolean).join(' · '))}<h1>${esc(c.title)}</h1>
      ${c.description || aside ? `<div class="csplit"><div>${lead(c.description)}</div>${aside ? `<aside class="box">${aside}</aside>` : ''}</div>` : ''}
      ${arr(c.weeks).length ? `<h2 class="gh" id="schedule">${esc(w.schedule)}</h2>
      <ol class="weeks">${c.weeks.map(week).join('')}</ol>` : `<p>${esc(w.empty)}</p>`}
    </div></section>`;
}

// ---------- blog ----------
const postItem = p => `<li><a href="post.html?p=${encodeURIComponent(slugOf(p))}"><time>${fmtDate(p.date)}</time>
    <h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></a>${chips(p.tags)}</li>`;

async function renderBlog() {
  const t = await getJSON('content/blog.json');
  await renderChrome('blog.html', t);
  const posts = (await getJSON('posts.json')).filter(p => !p.draft).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  $('main').innerHTML = `<section class="sec top"><div class="wrap narrow">
      ${label(t.label)}<h1>${esc(t.heading)}</h1>${lead(t.intro)}
      ${posts.length ? `<ul class="posts">${posts.map(postItem).join('')}</ul>` : `<p class="empty">${esc(t.empty)}</p>`}
    </div></section>`;
}

async function renderPost() {
  const t = await getJSON('content/blog.json');
  await renderChrome('blog.html', { title: t.title });
  const q = new URLSearchParams(location.search);
  const p = (await getJSON('posts.json')).find(x => slugOf(x) === q.get('p') && (!x.draft || q.has('preview')));
  if (!p) throw new Error('not available');
  document.title = `${p.title} | ${site.name}`;
  $('main').innerHTML = `<article class="sec top"><div class="wrap narrow">
      <p><a class="back" href="blog.html">← ${esc(t.back)}</a></p>
      <p class="label"><time>${fmtDate(p.date)}</time>${arr(p.tags).length ? ` · ${p.tags.map(esc).join(', ')}` : ''}</p>
      <h1>${esc(p.title)}</h1>
      <div class="prose">${markdown(p.body || '')}</div>
      <p class="sig">— ${esc(site.name)}</p>
    </div></article>`;
}

// A small Markdown renderer: headings, paragraphs, lists, quotes, code, images, links, bold, italic.
function markdown(src) {
  const out = [], lines = src.replace(/\r/g, '').split('\n');
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    if (/^```/.test(l)) { const b = []; i++; while (i < lines.length && !/^```/.test(lines[i])) b.push(lines[i++]); i++; out.push(`<pre><code>${esc(b.join('\n'))}</code></pre>`); continue; }
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) { const n = Math.min(m[1].length + 1, 5); out.push(`<h${n}>${inline(m[2])}</h${n}>`); i++; continue; }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const ordered = /^\s*\d+\./.test(l), items = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''));
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.map(x => `<li>${inline(x)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`); continue;
    }
    if (/^>\s?/.test(l)) { const b = []; while (i < lines.length && /^>\s?/.test(lines[i])) b.push(lines[i++].replace(/^>\s?/, '')); out.push(`<blockquote><p>${inline(b.join(' '))}</p></blockquote>`); continue; }
    if (/^---+$/.test(l.trim())) { out.push('<hr>'); i++; continue; }
    if (!l.trim()) { i++; continue; }
    const b = []; while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|>|\s*([-*]|\d+\.)\s+)/.test(lines[i])) b.push(lines[i++]);
    out.push(`<p>${inline(b.join(' '))}</p>`);
  }
  return out.join('\n');
}

function showError(text) {
  $('main').innerHTML = `<section class="sec top"><div class="wrap narrow"><p class="label">Not found</p><h1>Nothing here yet.</h1><p class="lead">${esc(text)}</p><p><a href="index.html">← Back to the home page</a></p></div></section>`;
}
