/* Site behaviour: nav, reveal, count-up, filters, project dialog, command palette. Content itself is static HTML. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const setHash = h => { try { history.replaceState(null, '', h); } catch (e) { /* not allowed in some embedded previews */ } };
  const P = window.PORTFOLIO || { person: { links: {} }, projects: [] };

  // ── toast ────────────────────────────────────────────────
  const toastEl = $('#toast');
  let toastT = 0;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('Email copied: ' + text); }
    catch (e) { toast(text); }
  }
  $$('[data-copy]').forEach(b => b.addEventListener('click', () => copy(b.dataset.copy)));

  // ── nav: mobile menu, active section, progress ──────────
  const nav = $('#nav'), menu = $('#menu');
  menu.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
  });
  $$('#nav-links a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }));
  document.addEventListener('click', e => { if (nav.classList.contains('open') && !nav.contains(e.target)) nav.classList.remove('open'); });

  const links = $$('#nav-links a[href^="#"]');
  const secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const bar = $('#progress');
  let ticking = false;
  function onScroll() {
    ticking = false;
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`;
    let cur = null;
    for (const s of secs) if (s.getBoundingClientRect().top < innerHeight * 0.4) cur = s;
    links.forEach(a => a.classList.toggle('on', cur && a.getAttribute('href') === '#' + cur.id));
    const id = cur ? cur.id : '';
    if (id !== lastSec) { lastSec = id; if (window.SBCBg) window.SBCBg.fireRandom(6); }
  }
  let lastSec = null;
  links.forEach(a => a.addEventListener('pointerenter', () => window.SBCBg && window.SBCBg.fireRandom(3)));
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // timeline current-pulse travel distance
  const tl = $('.timeline');
  const setTl = () => tl && tl.style.setProperty('--tl-h', tl.offsetHeight + 'px');
  setTl(); addEventListener('resize', setTl);

  // ── reveal on scroll ────────────────────────────────────
  // Sections only start hidden once this line runs, so a script error never blanks the page.
  if (!window.SBC_PREVIEW) document.documentElement.classList.add('reveal-on');
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    io.unobserve(e.target);
  }), { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 3) * 70 + 'ms'; io.observe(el); });

  // cursor sheen on cards
  document.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.card');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  // ── project filters ─────────────────────────────────────
  const fbtns = $$('.filters button');
  const pcards = $$('.proj, .mini');
  fbtns.forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.f;
    fbtns.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    let shown = 0;
    pcards.forEach(c => {
      const ok = f === 'all' || (c.dataset.cats || '').split('|').filter(Boolean).indexOf(f) >= 0;
      c.classList.toggle('is-hidden', !ok);
      if (ok) { shown++; c.classList.add('in'); }
    });
    $('#proj-empty').hidden = shown > 0;
  }));

  // ── project dialog ──────────────────────────────────────
  const dlg = $('#dlg'), dlgBody = $('#dlg-body');
  const canDialog = dlg && typeof dlg.showModal === 'function';
  function openProject(card) {
    if (!canDialog) { const d = $('.more', card); if (d) d.open = true; return; }
    const txt = sel => { const el = $(sel, card); return el ? esc(el.textContent) : ''; };
    const html = sel => { const el = $(sel, card); return el ? el.innerHTML : ''; };   // already-escaped markup from the page
    dlgBody.className = 'dlg-body';
    dlgBody.innerHTML = `
      <div class="proj-top"><span class="ref">${txt('.ref')}</span><span class="yr">${txt('.yr')}</span></div>
      <h3 id="dlg-title">${txt('h3')}</h3>
      <p class="sum">${txt('.sum')}</p>
      ${html('.metrics') ? `<ul class="metrics">${html('.metrics')}</ul>` : ''}
      ${html('.more dl') ? `<dl>${html('.more dl')}</dl>` : ''}
      ${html('.tags') ? `<ul class="tags">${html('.tags')}</ul>` : ''}
      ${html('.lnks') ? `<p class="lnks">${html('.lnks')}</p>` : ''}`;
    dlg.showModal();
    setHash('#p-' + card.dataset.id);
  }
  $$('.proj .more summary').forEach(s => s.addEventListener('click', e => {
    if (!canDialog) return;
    e.preventDefault();
    openProject(s.closest('.proj'));
  }));
  if (canDialog) {
    $('.dlg-x').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => setHash(location.pathname + location.search));
  }
  // deep link: #p-thrust-bench opens that project
  const deep = location.hash.match(/^#p-(.+)$/);
  if (deep) {
    const c = document.getElementById('p-' + deep[1]);
    if (c && c.classList.contains('proj')) setTimeout(() => openProject(c), 300);
  }

  function flash(el) {
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }

  // ── command palette ─────────────────────────────────────
  const pal = $('#pal'), q = $('#pal-q'), list = $('#pal-list');
  const L = P.person.links || {};
  const secItems = $$('#nav-links a[href^="#"]').map(a => {
    const tag = $('i', a), label = a.textContent.replace(tag ? tag.textContent : '', '').trim();
    return [label, 'Section', () => go(a.getAttribute('href')), tag ? tag.textContent : '§'];
  });
  const eduHead = $('#education h2');
  if (eduHead) secItems.splice(Math.max(0, secItems.length - 1), 0, [eduHead.textContent.trim(), 'Section', () => go('#education'), 'Y1']);
  const projItems = $$('.proj, .mini').map(c => {
    const name = ($('h3, h4', c) || {}).textContent || '';
    const tags = $$('.tags li', c).map(li => li.textContent).join(' ');
    return [name, 'Project', () => {
      if (c.classList.contains('is-hidden')) $('.filters button[data-f="all"]').click();
      if (c.classList.contains('proj')) openProject(c); else flash(c);
    }, ($('.ref', c) || {}).textContent || '', tags + ' ' + (c.dataset.cats || '').split('|').join(' ')];
  });
  const ITEMS = secItems.concat(projItems).concat([
    ['Resume', 'Action', () => { location.href = 'resume.html'; }, '▤', 'cv resume print'],
  ]).concat(L.resumePdf ? [['Download resume (PDF)', 'Action', () => open(L.resumePdf, '_blank', 'noopener'), '↓', 'cv resume pdf']] : [])
    .concat(P.person.email ? [['Send an email', 'Action', () => { location.href = 'mailto:' + P.person.email; }, '@', 'mail contact hire'],
      ['Copy email address', 'Action', () => copy(P.person.email), '⧉', 'mail contact']] : [])
    .concat(L.linkedin ? [['Open LinkedIn', 'Action', () => open(L.linkedin, '_blank', 'noopener'), 'in', 'profile social']] : [])
    .concat(L.github ? [['Open GitHub', 'Action', () => open(L.github, '_blank', 'noopener'), 'gh', 'code repos']] : [])
    .concat(['black', 'green', 'blue', 'purple'].map(m => [`Solder mask: ${m}`, 'Theme', () => window.SBCBg && window.SBCBg.setMask(m), '◐', 'colour color theme']));

  function go(sel) { const el = $(sel); if (el) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); }
  let results = [], sel = 0, lastFocus = null;
  function render() {
    const s = q.value.trim().toLowerCase();
    const terms = s.split(/\s+/).filter(Boolean);
    results = ITEMS.filter(it => { const hay = (it[0] + ' ' + it[1] + ' ' + (it[4] || '')).toLowerCase(); return terms.every(t => hay.indexOf(t) >= 0); });
    sel = Math.min(sel, Math.max(0, results.length - 1));
    list.innerHTML = results.length
      ? results.map((it, i) => `<li role="option" id="pal-o${i}" aria-selected="${i === sel}" data-i="${i}"><span class="r">${esc(it[3])}</span><span>${esc(it[0])}</span><span class="k">${esc(it[1])}</span></li>`).join('')
      : '<li class="none">No matches</li>';
    q.setAttribute('aria-activedescendant', results.length ? 'pal-o' + sel : '');
    const on = list.querySelector('[aria-selected="true"]');
    if (on) on.scrollIntoView({ block: 'nearest' });
  }
  function openPal() { lastFocus = document.activeElement; pal.hidden = false; q.value = ''; sel = 0; render(); q.focus(); document.body.style.overflow = 'hidden'; }
  function closePal() { pal.hidden = true; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
  function run(i) { const it = results[i]; if (!it) return; closePal(); setTimeout(it[2], 30); }
  $('#open-pal').addEventListener('click', openPal);
  q.addEventListener('input', () => { sel = 0; render(); });
  q.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { sel = (sel + 1) % Math.max(1, results.length); render(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { sel = (sel - 1 + results.length) % Math.max(1, results.length); render(); e.preventDefault(); }
    else if (e.key === 'Enter') { run(sel); e.preventDefault(); }
    else if (e.key === 'Escape') { closePal(); }
  });
  list.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) run(+li.dataset.i); });
  list.addEventListener('pointermove', e => { const li = e.target.closest('li[data-i]'); if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; render(); } });
  pal.addEventListener('click', e => { if (e.target === pal) closePal(); });
  document.addEventListener('keydown', e => {
    const typing = /input|textarea|select/i.test((e.target.tagName || '')) || e.target.isContentEditable;
    if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); pal.hidden ? openPal() : closePal(); }
    else if (e.key === '/' && !typing && pal.hidden) { e.preventDefault(); openPal(); }
    else if (e.key === 'Escape' && !pal.hidden) closePal();
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform)) { const k = $('#open-pal kbd'); if (k) k.textContent = '⌘ K'; }
})();
