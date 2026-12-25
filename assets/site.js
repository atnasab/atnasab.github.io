// Renders every page from the JSON files at the site root. Each page calls one render function.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getJSON = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
const getText = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.text(); });
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const statusOf = c => c.status || 'current';            // current | past | hidden
const live = l => l && l.href;                          // links with an empty href are hidden
const linkList = (ls, cls = 'links') => ls.filter(live).length
  ? `<ul class="${cls}">${ls.filter(live).map(l => `<li><a href="${esc(l.href)}"${/^https?:/.test(l.href) ? ' target="_blank" rel="noopener"' : ''}>${esc(l.label)}</a></li>`).join('')}</ul>` : '';
const fmtDate = d => { const t = new Date(d + 'T00:00:00'); return isNaN(t) ? esc(d) : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const section = (id, label, title, body, cls = '') =>
  `<section class="sec ${cls}"${id ? ` id="${id}"` : ''} aria-labelledby="${id || label}-h"><div class="wrap">
    <p class="label">${esc(label)}</p><h2 id="${id || label}-h">${title}</h2>${body}</div></section>`;
let site;

async function renderChrome(current) {
  site = await getJSON('site.json');
  document.title = current ? `${current} | ${site.name}` : `${site.name}`;
  const nav = site.nav.map(n => `<a href="${esc(n.href)}"${n.label === current ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`).join('');
  $('head').innerHTML = `<div class="wrap bar"><a class="brand" href="index.html">${esc(site.name)}</a>
    <button class="menu" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav id="nav" aria-label="Main">${nav}</nav></div>`;
  const btn = $('head').querySelector('.menu');
  btn.addEventListener('click', () => btn.setAttribute('aria-expanded', btn.getAttribute('aria-expanded') !== 'true'));
  $('foot').innerHTML = `<div class="wrap"><p>© ${new Date().getFullYear()} ${esc(site.name)}${site.footer ? ` · ${esc(site.footer)}` : ''}</p></div>`;
}

// ---------- publications ----------
const bibtex = p => {
  const kind = p.type === 'conference' ? 'inproceedings' : 'misc';
  const authors = p.authors.replace(/,? and /, ', ').match(/[^,]+,\s*[^,]+/g).map(a => a.trim()).join(' and ');
  const f = [['title', p.title], ['author', authors], [p.type === 'conference' ? 'booktitle' : 'howpublished', p.venue], ['year', p.year], ['doi', p.doi]].filter(([, v]) => v);
  return `@${kind}{${p.id},\n${f.map(([k, v]) => `  ${k} = {${v}}`).join(',\n')}\n}`;
};
const pubItem = (p, abstract = false) => `<li class="pub">
    <h3>${esc(p.title)}</h3>
    <p class="au">${esc(p.authors).replace(/Singh, B\./, '<b>Singh, B.</b>')}</p>
    <p class="ve">${esc(p.venue)}${p.year ? `, ${p.year}` : ''}</p>
    ${abstract && p.abstract ? `<p class="ab">${esc(p.abstract)}</p>` : ''}
    <div class="pl">${(p.links || []).filter(live).map(l => `<a href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')}
      ${p.type !== 'progress' ? `<details><summary>bibtex</summary><pre>${esc(bibtex(p))}</pre></details>` : ''}</div>
  </li>`;

// ---------- home ----------
async function renderHome() {
  await renderChrome('');
  const [pubs, posts, courses] = await Promise.all([
    getJSON('publications.json'), getJSON('posts.json').catch(() => []), getJSON('courses.json').catch(() => [])]);
  const initials = site.name.split(' ').map(w => w[0]).join('');
  const photo = site.photo ? `<img src="${esc(site.photo)}" alt="Portrait of ${esc(site.name)}">` : `<div class="mono" aria-hidden="true">${esc(initials)}</div>`;
  const published = posts.filter(p => !p.draft);
  const shown = courses.filter(c => statusOf(c) !== 'hidden');
  $('main').innerHTML = `
    <section class="hero"><div class="wrap">
      <div>
        <h1>${esc(site.name)}</h1>
        <p class="sub">${esc(site.title)}</p>
        ${site.bio.map(p => `<p>${p}</p>`).join('')}
        ${linkList(site.links)}
      </div>
      <aside class="side">${photo}
        <dl>${site.roles.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
      </aside>
    </div></section>
    ${site.seeking ? `<div class="seek"><div class="wrap"><p><b>Seeking a PhD position.</b> ${esc(site.seeking)} <a href="#contact">Get in touch →</a></p></div></div>` : ''}
    ${section('research', 'Research', 'Three questions I keep coming back to.', `<div class="themes">${site.themes.map((t, i) => `<article>
        <p class="num">0${i + 1} · ${esc(t.title)}</p><h3>${esc(t.q)}</h3><p>${esc(t.text)}</p><ul class="chips">${t.tags.map(x => `<li>${esc(x)}</li>`).join('')}</ul></article>`).join('')}</div>`, 'alt')}
    ${section('papers', 'Papers in brief', `What I have found so far. <small>Full citations and BibTeX on the <a href="publications.html">publications page</a>.</small>`,
      `<ul class="brief">${pubs.filter(p => p.selected).map(p => `<li><span class="yr">${esc(p.year)} · ${p.type === 'conference' ? 'Peer-reviewed' : 'Preprint'}</span>
        <p>${esc(p.takeaway || p.title)}</p>${p.links?.[0]?.href ? `<a href="${esc(p.links[0].href)}" target="_blank" rel="noopener">Read the paper ↗</a>` : ''}</li>`).join('')}</ul>`)}
    ${published.length ? section('writing', 'Writing', `From the blog. <small>See <a href="blog.html">all posts</a>.</small>`,
      `<ul class="posts">${published.slice(0, 3).map(postItem).join('')}</ul>`, 'alt') : ''}
    ${section('teaching', 'Teaching', 'Learning by building.', `<div class="tsplit"><p class="lead">${esc(site.teaching_blurb)}</p>
      <div class="stat"><b>${shown.length}</b><span>courses taught, from discrete maths to NLP</span><a href="teaching.html">Slides, tutorials and workshops →</a></div></div>`, published.length ? '' : 'alt')}
    ${section('contact', 'Contact', 'Say hello.', `<p class="lead">${esc(site.contact_blurb)}</p>
      <p class="mail"><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>`)}`;
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
}

// ---------- publications page ----------
async function renderPublications() {
  await renderChrome('Publications');
  const pubs = await getJSON('publications.json');
  const groups = [['conference', 'Peer-reviewed papers'], ['preprint', 'Preprints'], ['progress', 'Work in progress']];
  $('main').innerHTML = `<section class="sec top"><div class="wrap">
      <p class="label">Publications</p><h1>Papers and preprints.</h1>
      <p class="lead">Author names in bold are mine.${site.links.find(l => l.label === 'Google Scholar' && l.href) ? ` An up-to-date list is on <a href="${esc(site.links.find(l => l.label === 'Google Scholar').href)}">Google Scholar</a>.` : ''}</p>
      ${groups.map(([t, h]) => { const g = pubs.filter(p => p.type === t).sort((a, b) => b.year - a.year);
        return g.length ? `<h2 class="gh">${h}</h2><ol class="pubs">${g.map(p => pubItem(p, true)).join('')}</ol>` : ''; }).join('')}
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
  const rows = (arr) => `<ul class="cvl">${arr.map(r => `<li><time>${esc(r.when)}</time><div><h3>${esc(r.what)}</h3>${r.where ? `<p class="where">${esc(r.where)}</p>` : ''}
      ${r.points ? `<ul>${r.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div></li>`).join('')}</ul>`;
  $('main').innerHTML = `<section class="sec top"><div class="wrap narrow">
      <p class="label">Curriculum vitae</p><h1>${esc(site.name)}</h1>
      <p class="lead">${esc(site.title)} · <a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>
      ${cv.pdf ? `<p><a class="btn" href="${esc(cv.pdf)}" target="_blank" rel="noopener">Download PDF</a></p>` : ''}
      <h2 class="gh">Education</h2>${rows(cv.education)}
      <h2 class="gh">Publications</h2><p>${pubs.filter(p => p.type !== 'progress').length} papers and preprints, ${pubs.filter(p => p.type === 'progress').length} in preparation. Full list on the <a href="publications.html">publications page</a>.</p>
      <h2 class="gh">Experience</h2>${rows(cv.experience)}
      <h2 class="gh">Awards</h2>${rows(cv.awards)}
      <h2 class="gh">Skills</h2><dl class="skills">${cv.skills.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
      <h2 class="gh">References</h2><p>Available on request.</p>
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
      <p class="lead">I teach at PUSAT, Purbanchal University, and have taught University of Wolverhampton partner programmes in Nepal. Each course page follows its official syllabus, with slides, tutorials and hands-on Python workshops posted as each week is taught.</p>
      ${group('current', 'Current courses')}${group('past', 'Courses taught')}
      <h2 class="gh">Supervision</h2>
      <p>I supervise undergraduate and postgraduate projects and theses, from research question to written results, and previously supervised final-year projects in applied machine learning on the BSc (Hons) Computer Science programme at Biratnagar International College.</p>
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
    ? `<a class="f" href="${base}${esc(f)}" target="_blank" rel="noopener" aria-label="${esc(label)}: ${esc(what)} (PDF, opens in a new tab)">${label}</a>`
    : `<span class="f off" title="Not posted yet">${label} · soon</span>`;
  const list = (h, arr) => arr && arr.length ? `<h3>${h}</h3><ul>${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  const week = (w, n) => `<li class="wk"><div class="wn">Week ${pad(n + 1)}</div>
      <div><h3>${esc(w.topic)}</h3><ul class="items">${w.items.map(i => `<li><span>${esc(i.title)}</span>${file(i.slides, 'Slides', i.title)}</li>`).join('')}</ul></div>
      <div class="ex">${file(w.tutorial, 'Tutorial', w.topic)}${file(w.workshop, 'Workshop', w.topic)}</div></li>`;
  $('main').innerHTML = `<section class="sec top"><div class="wrap">
      <p><a class="back" href="teaching.html">← All courses</a></p>
      <p class="label">${esc(c.code)} · ${esc(c.term)}</p><h1>${esc(c.title)}</h1>
      <div class="csplit"><div>${c.description ? `<p class="lead">${esc(c.description)}</p>` : ''}</div>
        <aside class="box">${list('Prerequisites', c.prerequisites)}${list('Textbooks and readings', c.textbooks)}</aside></div>
      <h2 class="gh" id="schedule">Weekly schedule</h2>
      <ol class="weeks">${c.weeks.map(week).join('')}</ol>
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
