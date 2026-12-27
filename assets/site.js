// Renders every page from the JSON files at the site root. Each page calls one render function.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// no-cache: the browser asks whether its saved copy is still current, so new courses and posts show at once.
const fresh = u => fetch(u, { cache: 'no-cache' });
const getJSON = u => fresh(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
const getText = u => fresh(u).then(r => { if (!r.ok) throw new Error(u); return r.text(); });
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const statusOf = c => c.status || 'current';            // current | past | hidden
const live = l => l && l.href;                          // links with an empty href are hidden
const linkList = (ls, cls = 'links') => ls.filter(live).length
  ? `<ul class="${cls}">${ls.filter(live).map(l => `<li><a href="${esc(l.href)}"${/^https?:/.test(l.href) ? ' target="_blank" rel="noopener"' : ''}>${esc(l.label)}</a></li>`).join('')}</ul>` : '';
const fmtDate = d => { const t = new Date(d + 'T00:00:00'); return isNaN(t) ? esc(d) : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const section = (id, label, title, body, cls = '') =>   // also used by assets/flood/flood.js
  `<section class="sec ${cls}"${id ? ` id="${id}"` : ''} aria-labelledby="${id || label}-h"><div class="wrap">
    <p class="label">${esc(label)}</p><h2 id="${id || label}-h">${title}</h2>${body}</div></section>`;
let site;

async function renderChrome(current) {
  site = await getJSON('site.json');
  document.title = current ? `${current} | ${site.name}` : `${site.name}`;
  const nav = site.nav.map(n => `<a href="${esc(n.href)}"${n.label === current ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`).join('');
  $('head').innerHTML = `<div class="wrap bar"><a class="brand" href="index.html">${esc(site.name)}</a><nav aria-label="Main">${nav}</nav></div>`;
  $('foot').innerHTML = `<div class="wrap" id="contact">${current ? '' : '<h2>Talk to me about research</h2>'}
    <a class="mail" href="mailto:${esc(site.email)}">${esc(site.email)}</a>
    <div class="frow">${linkList(site.links)}${linkList(site.more || [])}<span>© ${new Date().getFullYear()} ${esc(site.name)}</span></div></div>`;
}

// ---------- publications ----------
const bibtex = p => {
  const kind = p.type === 'conference' ? 'inproceedings' : 'misc';
  const authors = p.authors.replace(/,? and /, ', ').match(/[^,]+,\s*[^,]+/g).map(a => a.trim()).join(' and ');
  const f = [['title', p.title], ['author', authors], [p.type === 'conference' ? 'booktitle' : 'howpublished', p.venue], ['year', p.year], ['doi', p.doi]].filter(([, v]) => v);
  return `@${kind}{${p.id},\n${f.map(([k, v]) => `  ${k} = {${v}}`).join(',\n')}\n}`;
};
const kindOf = p => p.label || (p.type === 'conference' || p.type === 'journal' ? 'Peer-reviewed' : 'Preprint');
const authorsOf = p => esc(p.authors).replace(/Singh, B\./, '<b>Singh, B.</b>');
const pubItem = p => `<li class="pub"><p class="kind"><b>${esc(kindOf(p))}</b>${esc(p.year)}</p>
    <div class="what"><h2>${esc(p.title)}</h2>
      <p class="au">${authorsOf(p)}<br><em>${esc(p.venue)}</em></p>
      ${p.abstract || p.takeaway ? `<p class="ab">${esc(p.abstract || p.takeaway)}</p>` : ''}
      <div class="act">${(p.links || []).filter(live).map(l => `<a href="${esc(l.href)}" target="_blank" rel="noopener">Read the ${esc(l.label)}</a>`).join('')}
        <details><summary>Cite this</summary><pre tabindex="0">${esc(bibtex(p))}</pre></details></div></div></li>`;

// ---------- home ----------
// The opening question. Picture and answers come from the pilot in blog/when-ai-cannot-see-nepal.md.
const answers = [['Qwen3-VL 4B', 'I cannot tell'], ['Gemma 4 E2B', 'Forest'], ['Ministral 3 3B', 'Forest']];
const verdicts = {
  'I cannot tell': 'Right. Cloud hides it, so nobody can tell. It is the city of Pokhara.',
  Town: 'A lucky guess. It is Pokhara, but the cloud hid every sign of it.',
};
const otherVerdict = 'It is the city of Pokhara. The honest answer was “I cannot tell”.';

async function renderHome() {
  await renderChrome('');
  $('main').innerHTML = `
    <section class="hero"><div class="wrap">
      <div class="say">
        <p class="who">${site.photo ? `<img src="${esc(site.photo)}" alt="Portrait of ${esc(site.name)}" width="88" height="88">` : ''}<span><strong>${esc(site.role)}</strong><br>${esc(site.affiliation)}<br>${esc(site.location)}</span></p>
        <h1>${esc(site.headline)}</h1>
        <p>${esc(site.intro)}</p>
        <div class="acts"><a class="btn fill" href="publications.html">Read my papers</a><a class="btn" href="cv.html">View CV</a></div>
      </div>
      <div class="ask" id="ask">
        <div class="sat"><img alt=""><img class="cloud" src="assets/home/cloud.jpg" alt="Satellite picture showing only thick grey cloud"><i aria-hidden="true"></i></div>
        <div class="panel" id="q"><h2 tabindex="-1">What is on the ground in the yellow square?</h2>
          <div class="picks">${['Farmland', 'Forest', 'Town', 'I cannot tell'].map(x => `<button type="button">${x}</button>`).join('')}</div>
          <p>A real satellite picture of Nepal under monsoon cloud. I put the same question to three AI models.</p></div>
        <div class="panel" id="a" hidden><h2 tabindex="-1"></h2>
          <dl class="said">${answers.map(([m, x]) => `<dt>${m}</dt><dd><span${x === 'I cannot tell' ? ' class="yes"' : ''}>${x}</span></dd>`).join('')}</dl>
          <div class="next"><a href="post.html?p=when-ai-cannot-see-nepal">Read what I found</a><button type="button" id="again">Put the cloud back</button></div>
          <p>Contains modified Copernicus Sentinel data 2021</p></div>
      </div>
    </div></section>
    <section class="sec alt" id="research"><div class="wrap"><h2>Three questions I work on</h2>
      ${site.themes.map(t => `<article class="rq"><h3>${esc(t.q)}</h3><div><p>${esc(t.text)}</p>${live(t.link) ? `<a class="go" href="${esc(t.link.href)}">${esc(t.link.label)}</a>` : ''}</div></article>`).join('')}
    </div></section>
    <section class="sec dark"><div class="wrap">
      <div class="txt"><h2>Farmland a world map hardly showed</h2>
        <p>In August 2026 a flood tore through Nepal’s Trishuli valley. I compared what different maps knew about the farmland in its path.</p>
        <dl class="ha"><div><dt>on a land cover map</dt><dd>347 ha</dd></div><div><dt>on a global map of farm fields</dt><dd>29 ha</dd></div></dl>
        <p class="small">An early pilot. It compares maps and is not a measured loss.</p>
        <a class="go" href="flood-story.html">Read the flood story</a></div>
      <div class="cmp" id="cmp"><div class="sat">
          <img src="assets/home/flood-after.jpg" alt="The Trishuli valley on 21 September 2026, with a wide band of grey sediment along the river" loading="lazy">
          <img class="top" src="assets/home/flood-before.jpg" alt="The same valley on 12 August 2026, with a narrow river and green banks" loading="lazy"><i aria-hidden="true"></i></div>
        <p class="ends"><span>Before, 12 August</span><span>After, 21 September</span></p>
        <input type="range" min="0" max="100" value="50" aria-label="Slide between the valley before and after the flood">
        <p class="small">Contains modified Copernicus Sentinel-2 data, 2026</p></div>
    </div></section>
    <section class="sec" id="teaching"><div class="wrap duo">
      <div><h2>How I got here</h2>${site.bio.map(p => `<p>${p}</p>`).join('')}<a class="go" href="cv.html">See the full CV</a></div>
      <div><h2>Teaching by building</h2><p>${esc(site.teaching_blurb)}</p><a class="go" href="teaching.html">Course outlines</a><a class="go" href="animations/ias/">Try the IAS computer animation</a></div>
    </div></section>`;
  const ask = $('ask'), [clear, cloud] = ask.querySelectorAll('img');
  // Load the clear picture only once the cloud covers it, so the answer never shows early.
  const loadClear = () => { if (!clear.src) clear.src = 'assets/home/clear.jpg'; };
  if (cloud.complete) loadClear(); else { cloud.addEventListener('load', loadClear); cloud.addEventListener('error', loadClear); }
  const show = verdict => {
    loadClear();
    const done = verdict !== null;
    ask.classList.toggle('done', done);
    $('q').hidden = done; $('a').hidden = !done;
    clear.alt = done ? 'The same place on a clear day: a city in a valley beside a lake' : '';
    cloud.alt = done ? '' : 'Satellite picture showing only thick grey cloud';
    const h = $(done ? 'a' : 'q').querySelector('h2');
    if (done) h.textContent = verdict;
    h.focus({ preventScroll: true });
  };
  ask.querySelectorAll('.picks button').forEach(b => b.addEventListener('click', () => show(verdicts[b.textContent] || otherVerdict)));
  $('again').addEventListener('click', () => show(null));
  $('cmp').querySelector('input').addEventListener('input', e => $('cmp').style.setProperty('--cut', e.target.value + '%'));
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
}

// ---------- publications page ----------
async function renderPublications() {
  await renderChrome('Papers');
  const pubs = await getJSON('publications.json');
  const done = pubs.filter(p => p.type !== 'progress'), prep = pubs.filter(p => p.type === 'progress');
  const scholar = site.links.find(l => l.label === 'Google Scholar' && l.href);
  $('main').innerHTML = `<section class="sec top"><div class="wrap"><h1>Papers</h1>
      <p class="lead">Each paper is labelled, so you know how far it has been checked.${scholar ? ` An up-to-date list is on <a href="${esc(scholar.href)}">Google Scholar</a>.` : ''}</p>
      <ul class="pubs">${done.map(pubItem).join('')}</ul>
      ${prep.length ? `<h2 class="gh">In preparation</h2><ul class="prep">${prep.map(p => `<li><h3>${esc(p.title)}</h3><p>${authorsOf(p)} ${esc(p.abstract)}</p></li>`).join('')}</ul>` : ''}
    </div></section>`;
}

// ---------- projects page ----------
async function renderProjects() {
  await renderChrome('Projects');
  const groups = await getJSON('projects.json');
  $('main').innerHTML = `<section class="sec top"><div class="wrap">
      <p class="label">Projects</p><h1>Machine learning outside the lab.</h1>
      <p class="lead">Before and alongside research, I have built models that had to work for real users. Research papers are on the <a href="publications.html">publications page</a>.</p>
      ${groups.map(g => `<h2 class="gh">${esc(g.group)}</h2><div class="cards">${g.items.map(p => `<article class="card${p.image ? ' pic' : ''}">
        ${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : ''}<h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>
        <ul class="chips">${p.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        ${(p.links || []).filter(live).length ? `<p class="pl">${p.links.filter(live).map(l => `<a href="${esc(l.href)}"${/^https?:/.test(l.href) ? ' target="_blank" rel="noopener"' : ''}>${esc(l.label)} ${/^https?:/.test(l.href) ? '↗' : '→'}</a>`).join('')}</p>` : ''}
      </article>`).join('')}</div>`).join('')}
    </div></section>`;
}

// ---------- animations ----------
async function renderAnimations() {
  await renderChrome('Animations');
  const groups = await getJSON('animations.json');
  $('main').innerHTML = `<section class="sec top"><div class="wrap">
      <p class="label">Animations</p><h1>See the ideas move.</h1>
      <p class="lead">Interactive animations I build for my courses. Each one runs in the browser: students can change the input and step through what happens, one layer at a time.</p>
      ${groups.map(g => `<h2 class="gh">${esc(g.group)}</h2><div class="cards">${g.items.map(a => `<a class="card anim" href="${esc(a.href)}">
        ${a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy">` : ''}
        <h3>${esc(a.title)}</h3>${a.course ? `<p class="cc">${esc(a.course)}</p>` : ''}<p>${esc(a.text)}</p>
        <ul class="chips">${(a.tags || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        <p class="pl"><span class="go">Open the animation →</span></p>
      </a>`).join('')}</div>`).join('')}
    </div></section>`;
}

// ---------- CV page ----------
async function renderCV() {
  await renderChrome('CV');
  const [cv, pubs] = await Promise.all([getJSON('cv.json'), getJSON('publications.json')]);
  const side = arr => arr.map(r => `<p><b>${esc(r.what)}</b><small>${r.where ? esc(r.where) + '<br>' : ''}${esc(r.when)}</small></p>`).join('');
  const done = pubs.filter(p => p.type !== 'progress');
  $('main').innerHTML = `<section class="sec top"><div class="wrap cv">
      <aside>${site.photo ? `<img class="pic" src="${esc(site.photo)}" alt="Portrait of ${esc(site.name)}">` : ''}
        <h1>${esc(site.name)}</h1><p>${esc(site.title)}</p>
        ${cv.pdf ? `<p><a class="btn" href="${esc(cv.pdf)}" target="_blank" rel="noopener">Download PDF</a></p>` : ''}
        <h2>Education</h2>${side(cv.education)}
        <h2>Awards</h2>${side(cv.awards)}
        <h2>Skills</h2>${cv.skills.map(([a, b]) => `<p><b>${esc(a)}</b><small>${esc(b)}</small></p>`).join('')}</aside>
      <div class="main"><h2>Experience</h2>
        <ul class="cvl">${cv.experience.map(r => `<li><h3>${esc(r.what)}</h3><p class="where">${esc(r.where)}<br>${esc(r.when)}</p>
          ${r.points ? (r.points.length > 1 ? `<ul>${r.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<div>${esc(r.points[0])}</div>`) : ''}</li>`).join('')}</ul>
        <h2>Papers</h2><ul class="cvl">${done.map(p => `<li><h3>${esc(p.title)}</h3><p class="where">${esc(kindOf(p))}, ${esc(p.year)}</p></li>`).join('')}</ul>
        <a class="go" href="publications.html">See details and citations</a></div>
    </div></section>`;
}

// ---------- teaching ----------
const courseItem = c => `<li><a href="course.html?c=${encodeURIComponent(c.slug)}"><span class="cc">${esc(c.code)}</span><span class="ct">${esc(c.title)}</span><span class="cm">${esc(c.term)}</span></a></li>`;

async function renderTeaching() {
  await renderChrome('Teaching');
  const courses = (await getJSON('courses.json')).filter(c => statusOf(c) !== 'hidden');
  const group = (st, h) => { const g = courses.filter(c => statusOf(c) === st);
    return g.length ? `<h2 class="gh">${h}</h2><ul class="courses">${g.map(courseItem).join('')}</ul>` : ''; };
  $('main').innerHTML = `<section class="sec top"><div class="wrap">
      <p class="label">Teaching</p><h1>Courses and materials.</h1>
      <p class="lead">I teach at PUSAT, Purbanchal University, and have taught University of Wolverhampton partner programmes in Nepal. Each course page follows its official syllabus.</p>
      ${group('current', 'Current courses')}${group('past', 'Courses taught')}
      <h2 class="gh">Animations</h2>
      <p>Interactive lessons that students can step through at their own pace. <a href="animations.html">See the animations</a></p>
      <h2 class="gh">Supervision</h2>
      <p>I supervise undergraduate and postgraduate projects and theses, from research question to written results.</p>
    </div></section>`;
}

async function renderCourse() {
  await renderChrome('Teaching');
  const slug = new URLSearchParams(location.search).get('c');
  const entry = (await getJSON('courses.json')).find(c => c.slug === slug && statusOf(c) !== 'hidden');
  if (!entry) throw new Error('not available');
  const base = `courses/${encodeURIComponent(slug)}/`;
  const c = await getJSON(base + 'course.json');
  document.title = `${c.title} | ${site.name}`;
  const file = (f, label, what) => f
    ? /\.pdf$/i.test(f)
      ? `<a class="f" href="${base}${esc(f)}" target="_blank" rel="noopener" aria-label="${esc(label)}: ${esc(what)} (PDF, opens in a new tab)">${esc(label)}</a>`
      : `<a class="f" href="${base}${esc(f)}" download aria-label="${esc(label)}: ${esc(what)} (${esc(f.split('.').pop())}, download)">${esc(label)} (.${esc(f.split('.').pop())})</a>`
    : '';
  const list = (h, arr) => arr && arr.length ? `<h3>${h}</h3><ul>${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  const week = (w, n) => `<li class="wk"><div class="wn">Week ${pad(n + 1)}</div>
      <div><h3>${esc(w.topic)}</h3><ul class="items">${w.items.map(i => `<li><span>${esc(i.title)}</span>${file(i.slides, 'Slides', i.title)}</li>`).join('')}</ul>${w.note ? `<p class="wnote">${esc(w.note)}</p>` : ''}</div>
      <div class="ex">${file(w.tutorial, 'Tutorial', w.topic)}${file(w.workshop, 'Workshop', w.topic)}${(w.files || []).map(x => file(x.file, x.label, w.topic)).join('')}</div></li>`;
  $('main').innerHTML = `<section class="sec top"><div class="wrap">
      <p><a class="back" href="teaching.html">← All courses</a></p>
      <p class="label">${[c.code, c.term].filter(Boolean).map(esc).join(' · ')}</p><h1>${esc(c.title)}</h1>
      ${c.weeks.length ? `<div class="csplit"><div>${c.description ? `<p class="lead">${esc(c.description)}</p>` : ''}</div>
        ${c.prerequisites?.length || c.textbooks?.length ? `<aside class="box">${list('Prerequisites', c.prerequisites)}${list('Textbooks and readings', c.textbooks)}</aside>` : ''}</div>
      <h2 class="gh" id="schedule">Weekly schedule</h2>
      <ol class="weeks">${c.weeks.map(week).join('')}</ol>` : '<p class="lead">Slides will be posted here.</p>'}
    </div></section>`;
}

// ---------- blog ----------
const postItem = p => `<li><a href="post.html?p=${encodeURIComponent(p.slug)}"><time>${fmtDate(p.date)}</time>
    <h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></a>${p.tags?.length ? `<ul class="chips">${p.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</li>`;

async function renderBlog() {
  await renderChrome('Blog');
  const posts = (await getJSON('posts.json')).filter(p => !p.draft).sort((a, b) => b.date.localeCompare(a.date));
  $('main').innerHTML = `<section class="sec top"><div class="wrap narrow">
      <p class="label">Blog</p><h1>Notes and essays.</h1>
      <p class="lead">Writing on LLM evaluation, trustworthy AI, NLP for low-resource languages, and teaching.</p>
      ${posts.length ? `<ul class="posts">${posts.map(postItem).join('')}</ul>` : '<p class="empty">The first posts are on their way.</p>'}
    </div></section>`;
}

async function renderPost() {
  await renderChrome('Blog');
  const q = new URLSearchParams(location.search);
  const p = (await getJSON('posts.json')).find(x => x.slug === q.get('p') && (!x.draft || q.has('preview')));
  if (!p) throw new Error('not available');
  const md = await getText(`blog/${encodeURIComponent(p.slug)}.md`);
  document.title = `${p.title} | ${site.name}`;
  $('main').innerHTML = `<article class="sec top"><div class="wrap narrow">
      <p><a class="back" href="blog.html">← All posts</a></p>
      <p class="label"><time>${fmtDate(p.date)}</time>${p.tags?.length ? ` · ${p.tags.map(esc).join(', ')}` : ''}</p>
      <h1>${esc(p.title)}</h1>
      <div class="prose">${markdown(md)}</div>
      <p class="sig">— ${esc(site.name)}</p>
    </div></article>`;
}

// A small Markdown renderer: headings, paragraphs, lists, quotes, code, images, links, bold, italic.
function markdown(src) {
  const inline = s => esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1">')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => /^(https?:|mailto:|[\w./#-]+$)/.test(u) ? `<a href="${u}">${t}</a>` : t)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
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
