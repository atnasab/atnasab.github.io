const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const getJSON = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
const statusOf = c => c.status || 'current';   // current | past | hidden

async function renderHeader() {
  const s = await getJSON('site.json');
  document.getElementById('head').innerHTML =
    `<div class="wrap"><header class="top"><div class="av" aria-hidden="true">${esc(s.name.trim()[0] || '')}</div><div><h1>${esc(s.name)}</h1>${s.lines.map(l => `<p>${esc(l)}</p>`).join('')}</div></header></div>
     <nav><div class="wrap">${s.nav.map(n => `<a href="${esc(n.href)}">${esc(n.label)}</a>`).join('')}</div></nav>`;
  markActiveNav();
  window.addEventListener('hashchange', markActiveNav);
}

// Home is index.html; Teaching is index.html#teaching and every course page.
function markActiveNav() {
  const page = location.pathname.split('/').pop() || 'index.html';
  const cur = page === 'course.html' || (page === 'index.html' && location.hash === '#teaching')
    ? 'index.html#teaching' : page;
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === cur));
}

async function renderHome() {
  await renderHeader();
  const list = await getJSON('courses.json');
  const card = c => `<a href="course.html?c=${encodeURIComponent(c.slug)}"><small>${esc(c.code)}</small><b>${esc(c.title)}</b><span>${esc(c.term)}</span></a>`;
  const group = (st, label) => {
    const g = list.filter(c => statusOf(c) === st);
    return g.length ? `<h3>${label}</h3><div class="grid">${g.map(card).join('')}</div>` : '';
  };
  document.getElementById('main').innerHTML =
    `<h2 id="teaching">Teaching</h2><p>Course materials, slides, tutorials and workshops.</p>
     ${group('current', 'Current courses')}${group('past', 'Past courses')}`;
  if (location.hash === '#teaching') document.getElementById('teaching').scrollIntoView();
}

async function renderCourse() {
  await renderHeader();
  const slug = new URLSearchParams(location.search).get('c');
  const entry = (await getJSON('courses.json')).find(c => c.slug === slug);
  if (!entry || statusOf(entry) === 'hidden') throw new Error('not available');
  const base = `courses/${encodeURIComponent(slug)}/`;
  const c = await getJSON(base + 'course.json');
  document.title = `${c.title} | Basanta Singh`;
  const link = (f, label) => f ? `<a href="${base}${esc(f)}" target="_blank" rel="noopener">${label}</a>` : `<span class="off">Soon</span>`;
  const sec = (h, arr) => arr && arr.length ? `<h3>${h}</h3><ul class="plain">${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  document.getElementById('main').innerHTML = `
    <h2>${esc(c.title)}</h2><span class="meta">${esc(c.code)} · ${esc(c.term)}</span>
    ${c.description ? `<p>${esc(c.description)}</p>` : ''}
    ${sec('Prerequisites', c.prerequisites)}${sec('Textbooks / Readings', c.textbooks)}
    <h3>Lectures</h3>
    <table><thead><tr><th>Topic</th><th>Slides</th><th>Tutorial</th><th>Workshop</th></tr></thead><tbody>
    ${c.weeks.map((w, n) => `<tr>
      <td class="t"><b><span class="wn">${String(n + 1).padStart(2, '0')}</span>${esc(w.topic)}</b>${w.items.map(i => `<div>${esc(i.title)}</div>`).join('')}</td>
      <td class="s" data-l="Slides"><div class="sp"></div>${w.items.map(i => `<div>${link(i.slides, 'Slides')}</div>`).join('')}</td>
      <td data-l="Tutorial">${link(w.tutorial, 'Tutorial')}</td>
      <td data-l="Workshop">${link(w.workshop, 'Workshop')}</td></tr>`).join('')}
    </tbody></table>`;
}
