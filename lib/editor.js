/*
 * Portfolio editor: form-based editing of the PORTFOLIO content with a live preview rendered by the
 * same render.js the published site uses, plus export (ZIP or folder) of a complete updated site.
 */
(function () {
  'use strict';
  const R = window.SBCRender, B = window.SBC_BUNDLE;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clone = o => JSON.parse(JSON.stringify(o));
  const arr = v => (Array.isArray(v) ? v : []);
  const KEY = 'sbc-editor-v1';
  const PUB_KEY = 'sbc-editor-publish-v1';
  // where "Publish" sends the site (GitHub Pages serves it); can be changed in the Publish dialog
  const PUB_DEFAULTS = { owner: 'sbchandra20020-droid', repo: 'Portfolio_V_F', branch: 'main' };
  const Pub = window.SBCPublish;
  if (!R || !B || !Pub || !window.PORTFOLIO) { document.body.innerHTML = '<p style="padding:24px">The editor files are incomplete. Keep editor.html next to the lib/ and site/ folders.</p>'; return; }
  const ORIGINAL = clone(window.PORTFOLIO);

  // ── content shape ─────────────────────────────────────────
  function ensureShape(c) {
    c = c && typeof c === 'object' ? c : {};
    c.person = c.person || {};
    c.person.links = c.person.links || {};
    c.person.links.other = arr(c.person.links.other);
    c.person.address = c.person.address || {};
    c.labels = Object.assign({}, R.DEFAULT_LABELS, c.labels || {});
    c.seo = c.seo || {};
    ['glance', 'about', 'strengths', 'interests', 'experience', 'categories', 'projects', 'skills', 'education'].forEach(k => { c[k] = arr(c[k]); });
    c.experience.forEach(x => { x.points = arr(x.points); x.links = arr(x.links); });
    c.projects.forEach(p => { p.cats = arr(p.cats); p.metrics = arr(p.metrics); p.tags = arr(p.tags); p.links = arr(p.links); });
    c.skills.forEach(g => { g.items = arr(g.items); });
    return c;
  }

  let state = ensureShape(clone(ORIGINAL));
  let photo = null;                                   // square JPEG data URL, or null
  let baseAt = null;                                  // when the live version this draft started from was published
  let unpublished;                                    // true: edits here that are not live; undefined: not known yet
  let hadDraft = false;
  let livePub = null;                                 // the live version ({ content, photo, exportedAt }), once read
  let tokenMem = '';                                  // GitHub token for this visit only, when not remembered
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (d && d.content && d.content.person) {
      state = ensureShape(d.content); photo = d.photo || null;
      baseAt = d.baseAt || null; unpublished = d.unpublished; hadDraft = true;
    }
  } catch (e) { /* no draft */ }

  const getP = path => path.reduce((o, k) => (o == null ? undefined : o[k]), state);
  function setP(path, v) {
    let o = state;
    for (let i = 0; i < path.length - 1; i++) {
      if (o[path[i]] == null) o[path[i]] = typeof path[i + 1] === 'number' ? [] : {};
      o = o[path[i]];
    }
    o[path[path.length - 1]] = v;
  }

  // ── UI helpers ────────────────────────────────────────────
  function h(tag, props) {
    const el = document.createElement(tag);
    if (props) Object.keys(props).forEach(k => {
      const v = props[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'value') el.value = v;
      else if (k === 'checked') el.checked = !!v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (let i = 2; i < arguments.length; i++) {
      [].concat(arguments[i]).forEach(c => { if (c != null && c !== false) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    }
    return el;
  }
  const grow = ta => { ta.style.height = 'auto'; ta.style.height = Math.max(40, ta.scrollHeight + 2) + 'px'; };
  let toastT = 0;
  function toast(msg, err) {
    const t = $('#toast');
    t.textContent = msg; t.classList.toggle('err', !!err); t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), err ? 5200 : 3200);
  }
  function ask(title, msg, yes) {
    const d = $('#confirm');
    $('#confirm-t').textContent = title; $('#confirm-m').textContent = msg; $('#confirm-yes').textContent = yes || 'OK';
    return new Promise(res => {
      const done = v => { d.close(); $('#confirm-yes').onclick = $('#confirm-no').onclick = null; res(v); };
      $('#confirm-yes').onclick = () => done(true); $('#confirm-no').onclick = () => done(false);
      d.oncancel = () => done(false);
      d.showModal();
    });
  }

  // ── change pipeline: preview + autosave + undo snapshots ──
  let saveT = 0, snapT = 0;
  function changed(structural) {
    unpublished = true; setPubState();
    setSaveState('dirty');
    schedulePreview(structural ? 60 : 320);
    clearTimeout(saveT); saveT = setTimeout(save, 500);
    clearTimeout(snapT); snapT = setTimeout(snapshot, structural ? 0 : 700);
  }
  function setSaveState(s, text) {
    const el = $('#save-state');
    el.classList.toggle('dirty', s === 'dirty'); el.classList.toggle('err', s === 'err');
    $('span', el).textContent = text || (s === 'dirty' ? 'Saving…' : 'Saved in this browser');
  }
  function save() {
    if (livePub && unpublished !== false) { unpublished = !sameAsLive(livePub); setPubState(); }   // e.g. edits undone by hand
    try { localStorage.setItem(KEY, JSON.stringify({ content: state, photo, t: Date.now(), baseAt, unpublished })); setSaveState('ok'); }
    catch (e) { setSaveState('err', 'Not saved: browser storage is full'); toast('Could not save in this browser (storage full). Export your portfolio to keep your changes.', true); }
  }

  // undo / redo
  let hist = [], hi = -1;
  function snapshot() {
    const s = JSON.stringify(state);
    if (hist[hi] === s) return;
    hist = hist.slice(0, hi + 1); hist.push(s);
    if (hist.length > 120) hist.shift();
    hi = hist.length - 1; syncUndo();
  }
  function travel(d) {
    const n = hi + d;
    if (n < 0 || n >= hist.length) return;
    hi = n; state = ensureShape(JSON.parse(hist[hi]));
    unpublished = true; setPubState();
    syncUndo(); renderPanel(); schedulePreview(40); clearTimeout(saveT); saveT = setTimeout(save, 200);
  }
  function syncUndo() { $('#undo').disabled = hi <= 0; $('#redo').disabled = hi >= hist.length - 1; }

  // ── field builders ────────────────────────────────────────
  // single inputs sit in a <label>; compound controls (chips, lists, checkboxes) use a plain container
  function field(label, control, hint, compound) {
    return h(compound ? 'div' : 'label', { class: 'f', role: compound ? 'group' : null, 'aria-label': compound ? label : null },
      h('span', { text: label }), control, hint ? h('small', { text: hint }) : null);
  }
  function text(path, label, o) {
    o = o || {};
    const inp = h('input', { class: 'in', type: o.type || 'text', value: getP(path) == null ? '' : getP(path), placeholder: o.ph || '', spellcheck: o.type === 'url' ? 'false' : null,
      oninput: e => { setP(path, e.target.value); changed(); } });
    return field(label, inp, o.hint);
  }
  function area(path, label, o) {
    o = o || {};
    const ta = h('textarea', { class: 'ta', rows: o.rows || 3, placeholder: o.ph || '', oninput: e => { setP(path, e.target.value); grow(e.target); changed(); } });
    ta.value = getP(path) || '';
    requestAnimationFrame(() => grow(ta));
    return field(label, ta, o.hint);
  }
  function check(path, label, o) {
    o = o || {};
    return h('label', { class: 'check' },
      h('input', { type: 'checkbox', checked: !!getP(path), onchange: e => { setP(path, e.target.checked); changed(true); if (o.after) o.after(); } }),
      h('span', null, label, o.hint ? h('small', { text: ' — ' + o.hint }) : null));
  }
  function chips(path, label, o) {
    o = o || {};
    const box = h('div', { class: 'chips' });
    const list = () => arr(getP(path));
    const inp = h('input', { type: 'text', placeholder: o.ph || 'Type and press Enter', 'aria-label': label });
    function add(v) {
      const parts = String(v).split(',').map(s => s.trim()).filter(Boolean);
      if (!parts.length) return;
      const cur = list().slice();
      parts.forEach(p => { if (cur.indexOf(p) < 0) cur.push(p); });
      setP(path, cur); inp.value = ''; draw(); changed(true); if (o.after) o.after();
      inp.focus();
    }
    function draw() {
      $$('.c', box).forEach(c => c.remove());
      list().forEach((v, i) => {
        box.insertBefore(h('span', { class: 'c' }, v, h('button', { type: 'button', 'aria-label': 'Remove ' + v, text: '×', onclick: () => {
          const cur = list().slice(); const gone = cur.splice(i, 1)[0];
          setP(path, cur); draw(); changed(true); if (o.onRemove) o.onRemove(gone); if (o.after) o.after();
        } })), inp);
      });
    }
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(inp.value); }
      else if (e.key === 'Backspace' && !inp.value && list().length) { const cur = list().slice(); cur.pop(); setP(path, cur); draw(); changed(true); }
    });
    inp.addEventListener('blur', () => { if (inp.value.trim()) add(inp.value); });
    inp.addEventListener('paste', e => { const t = (e.clipboardData || {}).getData ? e.clipboardData.getData('text') : ''; if (t.indexOf(',') >= 0) { e.preventDefault(); add(t); } });
    box.appendChild(inp);
    draw();
    box.addEventListener('click', e => { if (e.target === box) inp.focus(); });
    return field(label, box, o.hint, true);
  }
  function tools(path, i, len, rerender, noun) {
    const move = d => { const a = arr(getP(path)).slice(); const t = a[i]; a[i] = a[i + d]; a[i + d] = t; setP(path, a); rerender(); changed(true); };
    return h('div', { class: 'tools' },
      h('button', { type: 'button', title: 'Move up', 'aria-label': 'Move up', text: '↑', disabled: i === 0, onclick: e => { e.stopPropagation(); move(-1); } }),
      h('button', { type: 'button', title: 'Move down', 'aria-label': 'Move down', text: '↓', disabled: i === len - 1, onclick: e => { e.stopPropagation(); move(1); } }),
      h('button', { type: 'button', class: 'del', title: 'Remove ' + (noun || ''), 'aria-label': 'Remove', text: '✕', onclick: e => {
        e.stopPropagation(); const a = arr(getP(path)).slice(); a.splice(i, 1); setP(path, a); rerender(); changed(true);
        if (noun) toast(`Removed ${noun}. Press Undo (↶) to bring it back.`);
      } }));
  }
  // list of strings (paragraphs, bullet points)
  function rows(path, label, o) {
    o = o || {};
    const wrap = h('div', { class: 'rows' });
    function draw(focusLast) {
      wrap.innerHTML = '';
      const a = arr(getP(path));
      a.forEach((v, i) => {
        const ta = h('textarea', { class: 'ta', rows: 2, placeholder: o.ph || '', 'aria-label': `${label} ${i + 1}`, oninput: e => { setP(path.concat(i), e.target.value); grow(e.target); changed(); } });
        ta.value = v || '';
        wrap.appendChild(h('div', { class: 'rowi' }, ta, tools(path, i, a.length, draw, o.noun)));
        requestAnimationFrame(() => grow(ta));
        if (focusLast && i === a.length - 1) setTimeout(() => ta.focus(), 0);
      });
    }
    draw();
    const add = h('button', { type: 'button', class: 'add', text: '+ ' + (o.add || 'Add'), onclick: () => { setP(path, arr(getP(path)).concat([''])); draw(true); changed(true); } });
    return field(label, h('div', null, wrap, add), o.hint, true);
  }
  // list of {a,b} pairs (links, quick facts)
  function pairs(path, label, o) {
    const wrap = h('div', { class: 'rows' });
    function draw(focusLast) {
      wrap.innerHTML = '';
      const a = arr(getP(path));
      a.forEach((v, i) => {
        const i1 = h('input', { class: 'in', value: (v || {})[o.a] || '', placeholder: o.aPh, 'aria-label': o.aPh, oninput: e => { setP(path.concat(i, o.a), e.target.value); changed(); } });
        const i2 = h('input', { class: 'in', value: (v || {})[o.b] || '', placeholder: o.bPh, 'aria-label': o.bPh, spellcheck: 'false', oninput: e => { setP(path.concat(i, o.b), e.target.value); changed(); } });
        wrap.appendChild(h('div', { class: 'rowi pair' }, i1, i2, tools(path, i, a.length, draw, o.noun)));
        if (focusLast && i === a.length - 1) setTimeout(() => i1.focus(), 0);
      });
    }
    draw();
    const blank = {}; blank[o.a] = ''; blank[o.b] = '';
    const add = h('button', { type: 'button', class: 'add', text: '+ ' + (o.add || 'Add'), onclick: () => { setP(path, arr(getP(path)).concat([Object.assign({}, blank)])); draw(true); changed(true); } });
    return field(label, h('div', null, wrap, add), o.hint, true);
  }
  function cats(path, label) {
    const box = h('div', { class: 'cats' });
    const all = state.categories;
    if (!all.length) box.appendChild(h('span', { class: 'none', text: 'No categories yet. Add some under "Filter categories" at the top.' }));
    all.forEach(c => {
      const on = arr(getP(path)).indexOf(c) >= 0;
      const lab = h('label', { class: on ? 'on' : '' }, h('input', { type: 'checkbox', checked: on, onchange: e => {
        const cur = arr(getP(path)).filter(x => x !== c);
        if (e.target.checked) cur.push(c);
        setP(path, all.filter(x => cur.indexOf(x) >= 0).concat(cur.filter(x => all.indexOf(x) < 0)));
        lab.classList.toggle('on', e.target.checked); changed(true);
      } }), c);
      box.appendChild(lab);
    });
    return field(label, box, 'Visitors can filter projects by these.', true);
  }
  function group(title, note) {
    const g = h('div', { class: 'group' }, h('h3', { text: title }), note ? h('p', { text: note }) : null);
    for (let i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(c => c && g.appendChild(c));
    return g;
  }

  // collapsible list of objects (jobs, projects, skill groups…)
  const openSet = new WeakSet();
  function list(path, cfg) {
    const wrap = h('div', { class: 'items' });
    function draw() {
      wrap.innerHTML = '';
      const a = arr(getP(path));
      a.forEach((item, i) => {
        const el = h('div', { class: 'item' + (openSet.has(item) ? ' open' : ''), 'data-i': i });
        const head = h('div', { class: 'item-h', role: 'button', tabindex: '0', 'aria-expanded': String(openSet.has(item)) });
        const titleEl = h('div', { class: 't' }, h('b'), h('small'));
        const badge = h('span', { class: 'badge' });
        const refreshHead = () => {
          $('b', titleEl).textContent = cfg.title(item) || cfg.untitled || 'Untitled';
          $('small', titleEl).textContent = cfg.sub ? cfg.sub(item) || '' : '';
          const bd = cfg.badge ? cfg.badge(item) : null;
          badge.style.display = bd ? '' : 'none';
          if (bd) { badge.textContent = bd[0]; badge.className = 'badge' + (bd[1] ? ' dim' : ''); }
        };
        refreshHead();
        const body = h('div', { class: 'item-b' });
        const fill = () => { body.innerHTML = ''; cfg.fields(path.concat(i), item, () => { fill(); refreshHead(); }).forEach(f => f && body.appendChild(f)); };
        const dup = h('button', { type: 'button', title: 'Duplicate', 'aria-label': 'Duplicate', text: '⧉', onclick: e => {
          e.stopPropagation(); const c = clone(item); if ('id' in c) c.id = '';
          const b2 = arr(getP(path)).slice(); b2.splice(i + 1, 0, c); setP(path, b2); openSet.add(c); draw(); changed(true);
        } });
        const t = tools(path, i, a.length, draw, cfg.noun);
        t.insertBefore(dup, t.lastChild);
        head.append(h('span', { class: 'caret', text: '▸' }), titleEl, badge, t);
        const toggle = () => {
          const open = !el.classList.contains('open');
          el.classList.toggle('open', open); head.setAttribute('aria-expanded', String(open));
          if (open) { openSet.add(item); if (!body.childNodes.length) fill(); } else openSet.delete(item);
        };
        head.addEventListener('click', toggle);
        head.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
        body.addEventListener('input', refreshHead);
        body.addEventListener('change', refreshHead);
        if (openSet.has(item)) fill();
        el.append(head, body);
        wrap.appendChild(el);
      });
    }
    draw();
    const addBtn = h('button', { type: 'button', class: 'add' + (cfg.addTop ? ' top' : ''), text: '+ ' + cfg.add, onclick: () => {
      const item = cfg.make();
      const a = arr(getP(path)).slice();
      if (cfg.addTop) a.unshift(item); else a.push(item);
      setP(path, a); openSet.add(item); draw(); changed(true);
      const el = wrap.children[cfg.addTop ? 0 : a.length - 1];
      if (el) { el.scrollIntoView({ block: 'nearest' }); const f = $('input, textarea', el); if (f) setTimeout(() => { f.focus(); f.select && f.select(); }, 30); }
    } });
    const out = h('div', null, cfg.addTop ? addBtn : null, wrap, cfg.addTop ? null : addBtn);
    out.redraw = draw;
    return out;
  }

  // photo
  function photoField() {
    const boxEl = h('div', { class: 'photo-box' });
    const file = h('input', { type: 'file', id: 'photo-input', accept: 'image/*', hidden: true, onchange: e => { if (e.target.files[0]) loadPhoto(e.target.files[0]); e.target.value = ''; } });
    const rm = h('button', { type: 'button', class: 'btn sm ghost danger', text: 'Remove', onclick: () => { photo = null; draw(); changed(true); } });
    function draw() {
      boxEl.innerHTML = '';
      if (photo) boxEl.appendChild(h('img', { src: photo, alt: 'Your photo' }));
      else boxEl.textContent = state.person.initials || 'SBC';
      rm.style.display = photo ? '' : 'none';
    }
    draw();
    photoField.draw = draw;
    return h('div', { class: 'photo-f', id: 'photo-field' }, boxEl, h('div', null,
      h('div', { class: 'acts' }, h('button', { type: 'button', class: 'btn sm gold', text: photo ? 'Change photo' : 'Upload photo', onclick: () => file.click() }), rm),
      h('small', { text: 'A clear, well-lit headshot works best. It is cropped to a square automatically.' }), file));
  }
  async function loadPhoto(f) {
    if (!/^image\//.test(f.type)) { toast('Please choose an image file (JPG or PNG).', true); return; }
    try {
      const url = URL.createObjectURL(f);
      const img = new Image(); img.src = url; await img.decode();
      const w = img.naturalWidth, hgt = img.naturalHeight, s = Math.min(w, hgt);
      const cv = document.createElement('canvas'); cv.width = cv.height = 640;
      cv.getContext('2d').drawImage(img, (w - s) / 2, (hgt - s) * 0.3, s, s, 0, 0, 640, 640);   // bias toward the top: faces
      URL.revokeObjectURL(url);
      photo = cv.toDataURL('image/jpeg', 0.86);
      renderPanel(); changed(true); toast('Photo added.');
    } catch (e) { toast('That image could not be read. Try a JPG or PNG.', true); }
  }

  // ── panels ────────────────────────────────────────────────
  const year = String(new Date().getFullYear());
  const dateHint = 'Write "Present" for your current job.';
  const PANELS = {
    profile: () => [
      h('h2', { text: 'Profile' }), h('p', { class: 'intro', text: 'Your photo, name and the introduction at the top of the page.' }),
      photoField(),
      text(['person', 'name'], 'Name'),
      h('div', { class: 'row2' }, text(['person', 'title'], 'Job title'), text(['person', 'focus'], 'Speciality', { hint: 'Shown after the job title.' })),
      text(['person', 'openTo'], 'Status line', { hint: 'Shown in the green pill at the top, after "' + (state.labels.statusPrefix || '') + '".' }),
      area(['person', 'pitch'], 'Introduction', { rows: 4 }),
      text(['person', 'tagline'], 'One-line summary', { hint: 'Used on the resume page.' }),
      text(['person', 'initials'], 'Initials', { hint: 'Shown on the photo card until you add a photo.' }),
      group('Quick facts', 'The small facts under the buttons (for example "Based in: Hyderabad, IN"). Update "Currently" and "Since" when your job changes.',
        pairs(['glance'], 'Facts', { a: 'label', b: 'value', aPh: 'Label', bPh: 'Value', add: 'Add a fact', noun: 'the fact' })),
      group('Contact details', null,
        text(['person', 'email'], 'Email', { type: 'email' }),
        h('div', { class: 'row2' }, text(['person', 'city'], 'City (short)', { ph: 'Hyderabad, IN' }), text(['person', 'location'], 'Full location'))),
    ],
    about: () => [
      h('h2', { text: 'About' }), h('p', { class: 'intro', text: 'The text and cards in the About section. The first paragraph is shown larger.' }),
      rows(['about'], 'Paragraphs', { add: 'Add a paragraph', noun: 'the paragraph', hint: 'Wrap words in **double stars** to make them bold.' }),
      group('Strength cards', 'The four small cards under the paragraphs.',
        list(['strengths'], {
          add: 'Add a card', noun: 'the card', title: x => x.title, sub: x => x.text,
          make: () => ({ ref: 'NEW', title: 'New strength', text: '' }),
          fields: p => [h('div', { class: 'row2' }, text(p.concat('title'), 'Title'), text(p.concat('ref'), 'Tag', { hint: 'Short code, e.g. FW' })), area(p.concat('text'), 'Text')],
        })),
      group('Interests', null, chips(['interests'], 'Areas of interest')),
      group('Resume page', null, area(['summary'], 'Summary paragraph', { rows: 5, hint: 'Shown at the top of the resume page.' })),
    ],
    experience: () => [
      h('h2', { text: 'Experience' }), h('p', { class: 'intro', text: 'Your jobs, newest first. Jobs whose end date is "Present" get a green light, and the hero names that company.' }),
      list(['experience'], {
        add: 'Add a job', addTop: true, noun: 'the job', untitled: 'New job',
        title: x => x.role, sub: x => [x.org, [x.start, x.end].filter(Boolean).join(' – ')].filter(Boolean).join(' · '),
        make: () => ({ role: '', org: '', start: '', end: 'Present', location: '', points: [''], links: [] }),
        fields: p => [
          h('div', { class: 'row2' }, text(p.concat('role'), 'Job title'), text(p.concat('org'), 'Company')),
          h('div', { class: 'row3' }, text(p.concat('start'), 'Start', { ph: 'Nov 2024' }), text(p.concat('end'), 'End', { ph: 'Present' }), text(p.concat('location'), 'Location')),
          h('small', { style: 'display:block;margin:-6px 0 12px;color:var(--dim);font-size:11.5px', text: dateHint }),
          rows(p.concat('points'), 'What you did', { add: 'Add a bullet point', noun: 'the bullet', hint: 'Wrap words in **double stars** to make them bold.' }),
          pairs(p.concat('links'), 'Links', { a: 'label', b: 'url', aPh: 'Label (e.g. Docs)', bPh: 'https://…', add: 'Add a link', noun: 'the link' }),
        ],
      }),
    ],
    projects: () => {
      let projList = null;
      const catField = chips(['categories'], 'Filter categories', {
        ph: 'e.g. UAV, then Enter', hint: 'The filter buttons above your projects.',
        onRemove: gone => { state.projects.forEach(p => { p.cats = arr(p.cats).filter(c => c !== gone); }); },
        after: () => projList && projList.redraw(),
      });
      projList = list(['projects'], {
        add: 'Add a project', addTop: true, noun: 'the project', untitled: 'New project',
        title: x => x.name, sub: x => [x.year, x.summary].filter(Boolean).join(' · '),
        badge: x => (x.featured ? ['MAIN'] : ['SMALL', true]),
        make: () => ({ id: '', name: '', year, featured: true, cats: [], summary: '', metrics: [], built: '', result: '', tags: [], links: [] }),
        fields: (p, item, refill) => [
          h('div', { class: 'row2' }, text(p.concat('name'), 'Project name'), text(p.concat('year'), 'Year', { ph: year })),
          check(p.concat('featured'), 'Main card', { hint: 'shows numbers, "How I built it" and links', after: refill }),
          cats(p.concat('cats'), 'Categories'),
          area(p.concat('summary'), 'Short summary', { rows: 2 }),
          item.featured ? chips(p.concat('metrics'), 'Numbers & highlights', { ph: 'e.g. Up to 20 kg', hint: 'Short results shown in gold on the card.' }) : null,
          item.featured ? area(p.concat('built'), 'What I built', { rows: 4, hint: 'Wrap words in **double stars** to make them bold.' }) : null,
          item.featured ? area(p.concat('result'), 'Result', { rows: 2 }) : null,
          chips(p.concat('tags'), 'Tags', { ph: 'e.g. ESP32' }),
          item.featured ? pairs(p.concat('links'), 'Links', { a: 'label', b: 'url', aPh: 'Label (e.g. Photos / docs)', bPh: 'https://…', add: 'Add a link', noun: 'the link' }) : null,
        ],
      });
      return [
        h('h2', { text: 'Projects' }), h('p', { class: 'intro', text: 'Main cards appear in the big grid; small cards appear under "' + state.labels.moreProjects + '". Use ↑ ↓ to change the order.' }),
        catField, h('div', { class: 'group', id: 'proj-list' }, h('h3', { text: 'Projects' }), projList),
      ];
    },
    skills: () => [
      h('h2', { text: 'Skills' }), h('p', { class: 'intro', text: 'Each group becomes a card in the Skills section.' }),
      list(['skills'], {
        add: 'Add a skill group', noun: 'the skill group', untitled: 'New group',
        title: x => x.group, sub: x => arr(x.items).join(', '),
        make: () => ({ group: '', ref: 'NEW', items: [] }),
        fields: p => [h('div', { class: 'row2' }, text(p.concat('group'), 'Group name'), text(p.concat('ref'), 'Tag', { hint: 'Short code, e.g. MCU' })), chips(p.concat('items'), 'Skills')],
      }),
    ],
    education: () => [
      h('h2', { text: 'Education' }), h('p', { class: 'intro', text: 'Degrees and schools, newest first.' }),
      list(['education'], {
        add: 'Add education', addTop: true, noun: 'the entry', untitled: 'New entry',
        title: x => x.degree, sub: x => x.school,
        make: () => ({ degree: '', school: '', location: '', start: '', end: '', score: '' }),
        fields: p => [text(p.concat('degree'), 'Degree / course'), h('div', { class: 'row2' }, text(p.concat('school'), 'School / college'), text(p.concat('location'), 'Location')),
          h('div', { class: 'row3' }, text(p.concat('start'), 'Start'), text(p.concat('end'), 'End'), text(p.concat('score'), 'Score', { ph: 'CGPA 7.2 / 10' }))],
      }),
    ],
    links: () => [
      h('h2', { text: 'Links & resume' }), h('p', { class: 'intro', text: 'Profiles shown in the hero and the Contact section, and your resume file.' }),
      text(['person', 'links', 'linkedin'], 'LinkedIn', { type: 'url', ph: 'https://www.linkedin.com/in/…' }),
      text(['person', 'links', 'github'], 'GitHub', { type: 'url', ph: 'https://github.com/…', hint: 'Shown in the Contact list. Leave empty to hide it.' }),
      pairs(['person', 'links', 'other'], 'Other links', { a: 'label', b: 'url', aPh: 'Label (e.g. YouTube)', bPh: 'https://…', add: 'Add a link', noun: 'the link' }),
      group('Resume', null, text(['person', 'links', 'resumePdf'], 'Resume PDF link', { type: 'url', hint: 'The "Download resume" buttons open this, e.g. a Google Drive link.' })),
    ],
    headings: () => {
      const L = (k, label, hint) => text(['labels', k], label, { hint });
      return [
        h('h2', { text: 'Headings & labels' }), h('p', { class: 'intro', text: 'Section names (also used in the menu), their small tags, and button texts.' }),
        group('Sections', null,
          h('div', { class: 'row2' }, L('about', 'About title'), L('aboutNote', 'About tag')),
          h('div', { class: 'row2' }, L('experience', 'Experience title'), L('experienceNote', 'Experience tag')),
          h('div', { class: 'row2' }, L('projects', 'Projects title'), L('projectsNote', 'Projects tag', '{n} becomes the number of projects.')),
          L('moreProjects', 'Heading above the small project cards'),
          h('div', { class: 'row2' }, L('skills', 'Skills title'), L('skillsNote', 'Skills tag')),
          h('div', { class: 'row2' }, L('education', 'Education title'), L('educationNote', 'Education tag')),
          h('div', { class: 'row2' }, L('contact', 'Contact title'), L('contactNote', 'Contact tag'))),
        group('Buttons & lines', null,
          L('statusPrefix', 'Status pill starts with', 'For example "Open to".'),
          h('div', { class: 'row2' }, L('downloadResume', 'Resume button'), L('emailMe', 'Email button')),
          L('contactHeading', 'Contact heading')),
      ];
    },
    settings: () => [
      h('h2', { text: 'Settings' }), h('p', { class: 'intro', text: 'Website address and what search engines and link previews show.' }),
      text(['siteUrl'], 'Website address', { type: 'url', ph: 'https://yourname.github.io/portfolio', hint: 'Where the site is published. Link previews on LinkedIn and WhatsApp need it.' }),
      text(['seo', 'title'], 'Page title', { hint: 'Shown in the browser tab and in search results.' }),
      area(['seo', 'description'], 'Description', { rows: 3, hint: 'Shown in search results and link previews.' }),
      area(['seo', 'resumeDescription'], 'Resume page description', { rows: 2 }),
      group('Name details for search engines', null,
        text(['person', 'fullName'], 'Full legal name'),
        h('div', { class: 'row2' }, text(['person', 'firstName'], 'First name(s)'), text(['person', 'lastName'], 'Last name'))),
      group('Address for search engines', null,
        h('div', { class: 'row3' }, text(['person', 'address', 'locality'], 'City'), text(['person', 'address', 'region'], 'State'), text(['person', 'address', 'country'], 'Country code', { ph: 'IN' }))),
    ],
  };
  const TABS = [['profile', 'Profile'], ['about', 'About'], ['experience', 'Experience'], ['projects', 'Projects'], ['skills', 'Skills'], ['education', 'Education'], ['links', 'Links & resume'], ['headings', 'Headings'], ['settings', 'Settings']];
  let tab = 'profile';
  const panel = $('#panel');
  function renderTabs() {
    const nav = $('#tabs'); nav.innerHTML = '';
    TABS.forEach(([k, label]) => nav.appendChild(h('button', { type: 'button', class: k === tab ? 'on' : '', text: label, onclick: () => { tab = k; renderTabs(); renderPanel(true); } })));
  }
  function renderPanel(top) {
    const y = panel.scrollTop;
    panel.innerHTML = '';
    PANELS[tab]().forEach(el => el && panel.appendChild(el));
    panel.scrollTop = top ? 0 : y;
  }

  // jump from a preview ✎ badge to the matching form
  function openEdit(key) {
    const [k, n] = String(key).split('.');
    const map = { profile: 'profile', photo: 'profile', about: 'about', contact: 'links', categories: 'projects', experience: 'experience', projects: 'projects', skills: 'skills', education: 'education' };
    tab = map[k] || 'profile';
    const i = n != null ? +n : -1;
    const listKey = { experience: 'experience', projects: 'projects', skills: 'skills', education: 'education' }[k];
    if (listKey && state[listKey][i]) openSet.add(state[listKey][i]);
    renderTabs(); renderPanel(true);
    let target = null;
    if (listKey && i >= 0) target = $$('.item.open', panel).find(el => +el.dataset.i === i);
    if (k === 'photo') target = $('#photo-field', panel);
    if (k === 'categories') target = $('.chips', panel);
    if (target) {
      target.scrollIntoView({ block: 'center' });
      target.classList.remove('flash'); void target.offsetWidth; target.classList.add('flash');
      const f = $('input, textarea', target); if (f && k !== 'photo') setTimeout(() => f.focus({ preventScroll: true }), 50);
    }
  }

  // ── content for preview/export ────────────────────────────
  const exportContent = () => normalize(state, photo);
  function normalize(src, ph) {
    const c = ensureShape(clone(src));
    const used = {};
    c.projects.forEach(p => { if (p.id) used[p.id] = 1; });
    c.projects.forEach(p => {
      if (!p.id) { let id = R.slug(p.name); while (used[id]) id += '-2'; used[id] = 1; p.id = id; }
      p.metrics = p.metrics.filter(Boolean); p.tags = p.tags.filter(Boolean);
      p.links = p.links.filter(l => l && l.url);
      if (typeof p.year === 'string' && /^\d{4}$/.test(p.year.trim())) p.year = +p.year.trim();
      if (p.year === '') p.year = null;
    });
    c.about = c.about.filter(s => String(s).trim());
    c.experience.forEach(x => { x.points = x.points.filter(s => String(s).trim()); x.links = x.links.filter(l => l && l.url); });
    c.glance = c.glance.filter(g => g && (g.label || g.value));
    c.person.links.other = c.person.links.other.filter(l => l && l.url);
    c.person.photo = ph ? 'assets/img/photo.jpg' : '';
    return c;
  }

  // ── live preview (two iframes, swapped when the new one has loaded) ──
  const frames = [$('#fa'), $('#fb')];
  let live = -1, page = 'portfolio', view = 'desktop';
  const scrollY = { portfolio: 0, resume: 0 };
  let pvT = 0, rendering = false, pending = false;
  const BRIDGE_HEAD = '<script>window.SBC_PREVIEW=true<\/script><style>[data-ed].sbc-hot{outline:2px dashed rgba(241,213,143,.75);outline-offset:6px;border-radius:12px}.sbc-edit{position:fixed;z-index:9999;display:none;height:30px;padding:0 12px;border-radius:8px;border:1px solid #a8842f;background:linear-gradient(180deg,#f3db93,#d9b45a);color:#1d1506;font:700 12.5px Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.55)}</style>';
  const BRIDGE_BODY = `<script>(function(){
  function send(m){try{m.sbc=1;parent.postMessage(m,'*')}catch(e){}}
  addEventListener('message',function(e){var d=e.data||{};if(!d.sbc)return;if(d.type==='scroll'){scrollTo(0,d.y);setTimeout(function(){scrollTo(0,d.y)},150)}});
  var st=0;addEventListener('scroll',function(){clearTimeout(st);st=setTimeout(function(){send({type:'scrolled',y:scrollY})},90)},{passive:true});
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href')||'';
    if(h.charAt(0)==='#')return;e.preventDefault();
    if(/(^|\\/)resume\\.html$/.test(h))return send({type:'page',page:'resume'});
    if(/(^|\\/)index\\.html$/.test(h))return send({type:'page',page:'portfolio'});
    if(/^https?:/i.test(h)){window.open(h,'_blank','noopener');return}
    send({type:'toast',text:'That link works in the exported website.'});},true);
  var b=document.createElement('button');b.type='button';b.className='sbc-edit';b.textContent='\\u270E Edit';document.body.appendChild(b);var cur=null;
  function place(){if(!cur){b.style.display='none';return}var r=cur.getBoundingClientRect();if(r.bottom<60||r.top>innerHeight){b.style.display='none';return}b.style.display='block';b.style.top=Math.max(70,r.top+10)+'px';b.style.left=Math.max(8,Math.min(innerWidth-96,r.right-92))+'px'}
  document.addEventListener('mouseover',function(e){if(e.target===b)return;var el=e.target.closest&&e.target.closest('[data-ed]');if(el===cur)return;if(cur)cur.classList.remove('sbc-hot');cur=el;if(el)el.classList.add('sbc-hot');place()});
  addEventListener('scroll',place,{passive:true});
  b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();if(cur)send({type:'edit',key:cur.getAttribute('data-ed')})});
})();<\/script>`;
  function previewHtml() {
    const c = exportContent();
    const inline = {
      'assets/css/site.css': B.files['assets/css/site.css'], 'assets/css/resume.css': B.files['assets/css/resume.css'],
      'assets/js/bg.js': B.files['assets/js/bg.js'], 'assets/js/site.js': B.files['assets/js/site.js'],
      'content.js': 'window.PORTFOLIO = ' + JSON.stringify(c).replace(/</g, '\\u003c') + ';',
    };
    const opts = { inline, photoSrc: photo || '', editable: page === 'portfolio', extraHead: BRIDGE_HEAD, extraBody: BRIDGE_BODY };
    return page === 'resume' ? R.renderResume(c, opts) : R.renderIndex(c, opts);
  }
  function schedulePreview(ms) { clearTimeout(pvT); pvT = setTimeout(renderPreview, ms == null ? 300 : ms); }
  let gen = 0, stuckT = 0;
  function renderPreview() {
    if (rendering) { pending = true; return; }
    rendering = true;
    const nextI = live === 0 ? 1 : 0, next = frames[nextI];
    let html;
    try { html = previewHtml(); } catch (e) { rendering = false; toast('Preview error: ' + e.message, true); return; }
    const g = ++gen;
    next._gen = g;                                   // a frame reused for a newer render must never be blanked by an old timer
    const finish = () => { clearTimeout(stuckT); rendering = false; if (pending) { pending = false; renderPreview(); } };
    clearTimeout(stuckT);
    stuckT = setTimeout(() => { if (next._gen === g && rendering) { next.onload = null; finish(); } }, 6000);   // never stay stuck
    next.onload = () => {
      next.onload = null;
      if (next._gen !== g) return;
      try { next.contentWindow.postMessage({ sbc: 1, type: 'scroll', y: scrollY[page] }, '*'); } catch (e) { /* ignore */ }
      const swapNow = live < 0;                      // very first preview: show it right away
      (swapNow ? f => f() : f => setTimeout(f, 90))(() => {
        if (next._gen !== g) { finish(); return; }
        const old = live >= 0 ? frames[live] : null;
        if (!old) { next.style.transition = 'none'; next.classList.add('live'); void next.offsetWidth; next.style.transition = ''; }
        next.classList.add('live');
        if (old && old !== next) {
          old.classList.remove('live');
          const og = old._gen;
          setTimeout(() => { if (old._gen === og && !old.classList.contains('live')) { old.onload = null; old.srcdoc = '<!doctype html><title>idle</title>'; } }, 350);
        }
        live = nextI;
        finish();
      });
    };
    next.srcdoc = html;
  }
  addEventListener('message', e => {
    const d = e.data || {};
    if (!d.sbc) return;
    if (d.type === 'scrolled' && frames[live] && e.source === frames[live].contentWindow) scrollY[page] = d.y;
    else if (d.type === 'edit') openEdit(d.key);
    else if (d.type === 'page') setPage(d.page);
    else if (d.type === 'toast') toast(d.text);
  });
  function setPage(p) {
    page = p;
    $$('#page-seg button').forEach(b => b.classList.toggle('on', b.dataset.page === p));
    schedulePreview(0);
  }
  $$('#page-seg button').forEach(b => b.addEventListener('click', () => setPage(b.dataset.page)));
  $$('#view-seg button').forEach(b => b.addEventListener('click', () => {
    view = b.dataset.view;
    $$('#view-seg button').forEach(x => x.classList.toggle('on', x === b));
    $('#frame-wrap').classList.toggle('phone', view === 'phone');
    schedulePreview(0);
  }));

  // ── export ────────────────────────────────────────────────
  function dataUrlBytes(u) { const b = atob(u.split(',')[1]); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  async function exportFiles() {
    const c = exportContent();
    if (!String(c.person.name || '').trim()) throw new Error('Add your name first (Profile tab).');
    const og = await window.SBCOG.render(c);
    const files = {
      'index.html': R.renderIndex(c),
      'resume.html': R.renderResume(c),
      'content.js': R.contentJs(c),
      'render.js': B.files['render.js'],
      'build.js': B.files['build.js'],
      'README.md': B.files['README.md'],
      'assets/css/site.css': B.files['assets/css/site.css'],
      'assets/css/resume.css': B.files['assets/css/resume.css'],
      'assets/js/bg.js': B.files['assets/js/bg.js'],
      'assets/js/site.js': B.files['assets/js/site.js'],
      'assets/img/og.png': og.bytes,
      'portfolio-data.json': JSON.stringify({ format: 'sbc-portfolio', version: 1, exportedAt: new Date().toISOString(), content: c, photo }, null, 2),
    };
    if (photo) files['assets/img/photo.jpg'] = dataUrlBytes(photo);
    return files;
  }
  const busy = on => $('#busy').classList.toggle('on', on);
  $('#export-zip').addEventListener('click', async () => {
    busy(true);
    try {
      const files = await exportFiles();
      const zipped = {};
      Object.keys(files).forEach(k => { zipped['portfolio-site/' + k] = files[k]; });
      const blob = window.SBCZip.make(zipped);
      const a = h('a', { href: URL.createObjectURL(blob), download: `portfolio-site-${new Date().toISOString().slice(0, 10)}.zip` });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast(`Exported ${Object.keys(files).length} files. Unzip it and publish the "portfolio-site" folder.`);
    } catch (e) { toast(e.message || String(e), true); }
    busy(false);
  });
  if ('showDirectoryPicker' in window) {
    $('#export-folder').hidden = false;
    $('#export-folder').addEventListener('click', async () => {
      let dir;
      try { dir = await window.showDirectoryPicker({ mode: 'readwrite' }); }
      catch (e) {
        if (e && e.name === 'AbortError') return;   // the user closed the picker
        toast('This browser does not allow saving into a folder from here. Use "Export portfolio" (ZIP) instead.', true);
        return;
      }
      busy(true);
      try {
        const files = await exportFiles();
        for (const path of Object.keys(files)) {
          const parts = path.split('/'); let d = dir;
          for (let i = 0; i < parts.length - 1; i++) d = await d.getDirectoryHandle(parts[i], { create: true });
          const fh = await d.getFileHandle(parts[parts.length - 1], { create: true });
          const w = await fh.createWritable(); await w.write(files[path]); await w.close();
        }
        toast(`Saved ${Object.keys(files).length} files into "${dir.name}".`);
      } catch (e) { toast('Could not write to that folder: ' + (e.message || e) + '. Use "Export portfolio" instead.', true); }
      busy(false);
    });
  }

  // ── publish to GitHub ─────────────────────────────────────
  // "Publish" commits the exported site to the portfolio repository; GitHub Pages then updates the live site.
  // On start the editor reads the live version back, so every device continues from what is published.
  function pubCfg() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(PUB_KEY) || '{}') || {}; } catch (e) { /* defaults */ }
    return { owner: s.owner || PUB_DEFAULTS.owner, repo: s.repo || PUB_DEFAULTS.repo, branch: s.branch || PUB_DEFAULTS.branch,
      token: s.token || tokenMem || '', remember: s.token ? true : !tokenMem };
  }
  function savePubCfg(c) {
    const keep = { owner: c.owner, repo: c.repo, branch: c.branch };
    if (c.remember && c.token) keep.token = c.token;
    tokenMem = c.remember ? '' : c.token;
    try { localStorage.setItem(PUB_KEY, JSON.stringify(keep)); } catch (e) { tokenMem = c.token; }
  }
  // compare content regardless of key order
  const stable = o => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v)
    ? Object.keys(v).sort().reduce((a, x) => { a[x] = v[x]; return a; }, {}) : v));
  const sameAsLive = pub => (pub.photo || null) === (photo || null) && stable(normalize(pub.content, pub.photo || null)) === stable(exportContent());

  function setPubState() {
    const el = $('#pub-state'), c = pubCfg();
    el.href = Pub.pagesUrl(c.owner, c.repo);
    el.hidden = !livePub && !baseAt;                    // nothing known about the live site yet
    const live = unpublished === false;
    el.className = 'pub-state ' + (live ? 'live' : 'changes');
    $('span', el).textContent = live ? 'Live' : 'Unpublished changes';
    el.title = live ? 'Your website shows exactly this version. Click to open it.' : 'These changes are not on your website yet. Click Publish.';
  }
  function adopt(pub, msg, fresh) {
    state = ensureShape(clone(pub.content)); photo = pub.photo || null;
    baseAt = pub.exportedAt || null; unpublished = false;
    if (fresh) { hist = []; hi = -1; }
    renderPanel(true); schedulePreview(0); snapshot(); save(); setPubState();
    if (msg) toast(msg);
  }
  async function syncFromLive() {
    let pub = null;
    try { const txt = await Pub.readFile(pubCfg(), 'portfolio-data.json'); pub = txt ? JSON.parse(txt) : null; }
    catch (e) { return; }                               // offline, or nothing published yet: keep working here
    if (!pub || !pub.content || !pub.content.person) return;
    const at = pub.exportedAt || '';
    if (baseAt && at < baseAt) { setPubState(); return; }            // an older copy from GitHub's cache: ignore it
    livePub = pub;
    if (sameAsLive(pub)) { baseAt = at; unpublished = false; save(); setPubState(); return; }
    if (!hadDraft) return adopt(pub, null, true);                     // first visit on this device
    if (baseAt === at) { unpublished = true; save(); setPubState(); return; }   // edits on top of the live version
    if (unpublished === false) return adopt(pub, 'Loaded the latest version of your live portfolio.', true);
    const yes = await ask('Your live portfolio is newer',
      'It was published from another browser or device after your last changes here. Load the live version? The edits in this browser will be replaced (you can Undo).', 'Load live version');
    if (yes) adopt(pub, 'Loaded your live portfolio.');
    else { baseAt = at; unpublished = true; save(); setPubState(); }  // keep the draft; publishing it replaces the live version
  }

  const formCfg = () => ({ owner: $('#pub-owner').value.trim(), repo: $('#pub-repo').value.trim(), branch: $('#pub-branch').value.trim() || 'main',
    token: $('#pub-token').value.trim(), remember: $('#pub-remember').checked });
  function pubLinks() {
    const c = formCfg(), site = Pub.pagesUrl(c.owner, c.repo);
    const a = $('#pub-repo-link'); a.href = `https://github.com/${c.owner}/${c.repo}`; a.textContent = `github.com/${c.owner}/${c.repo}`;
    const s = $('#pub-site-link'); s.href = site; s.textContent = site.replace(/^https:\/\//, '').replace(/\/$/, '');
    // link previews use the Settings address, so it should be where the site really is
    const note = $('#pub-note'), want = site.replace(/\/$/, ''), have = String(state.siteUrl || '').trim().replace(/\/$/, '');
    note.innerHTML = ''; note.hidden = have.toLowerCase() === want.toLowerCase();
    if (!note.hidden) note.append(`The website address in Settings is ${have ? '"' + have + '"' : 'empty'}, but this repository is published at "${want}". Link previews on LinkedIn and WhatsApp use the Settings address.`,
      h('br'), h('button', { type: 'button', class: 'btn sm', text: 'Use ' + want, onclick: () => { state.siteUrl = want; changed(true); if (tab === 'settings') renderPanel(); pubLinks(); } }));
  }
  function setStatus(t, kind, link) {
    const el = $('#pub-status');
    el.className = 'pub-status' + (kind ? ' ' + kind : ''); el.textContent = t;
    if (link) el.append(' ', h('a', { href: link, target: '_blank', rel: 'noopener', text: link.replace(/^https:\/\//, '').replace(/\/$/, '') }));
  }
  function openPublish() {
    const c = pubCfg();
    $('#pub-token').value = c.token; $('#pub-remember').checked = c.remember;
    $('#pub-owner').value = c.owner; $('#pub-repo').value = c.repo; $('#pub-branch').value = c.branch;
    pubLinks(); setStatus(c.token ? '' : 'Paste your access token to publish.');
    $('#publish').showModal();
    (c.token ? $('#pub-go') : $('#pub-token')).focus();
  }
  let publishing = false;
  async function doPublish() {
    if (publishing) return;
    const c = formCfg();
    if (!c.owner || !c.repo) { setStatus('Fill in the GitHub account and repository under "Repository settings".', 'err'); return; }
    if (!c.token) { setStatus('Paste your GitHub access token first.', 'err'); $('#pub-token').focus(); return; }
    savePubCfg(c); setPubState();
    publishing = true; $('#pub-go').disabled = true;
    setStatus('Building your portfolio…');
    try {
      const files = await exportFiles();
      const data = JSON.parse(files['portfolio-data.json']);
      const res = await Pub.publish(Object.assign({}, c, {
        files,
        managed: Object.keys(files).concat(['assets/img/photo.jpg']),
        minor: ['portfolio-data.json', 'assets/img/og.png'],      // these alone change on every export
        message: 'Update portfolio from the editor',
        onStep: s => setStatus(s),
      }));
      const site = Pub.pagesUrl(c.owner, c.repo);
      if (!livePub || !res.upToDate) livePub = data;
      if (!res.upToDate) baseAt = data.exportedAt;
      unpublished = false; save(); setPubState();
      if (res.upToDate) setStatus('Your live site already shows this version.', 'ok', site);
      else {
        setStatus('Published. Your site shows the changes in about a minute:', 'ok', site);
        toast('Published. Your live site updates in about a minute.');
      }
    } catch (e) { setStatus(e.message || String(e), 'err'); }
    publishing = false; $('#pub-go').disabled = false;
  }
  $('#publish-btn').addEventListener('click', openPublish);
  $('#pub-go').addEventListener('click', doPublish);
  $('#pub-close').addEventListener('click', () => $('#publish').close());
  $('#pub-token').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doPublish(); } });
  ['#pub-owner', '#pub-repo'].forEach(s => $(s).addEventListener('input', pubLinks));
  $('#pub-forget').addEventListener('click', () => {
    const c = formCfg(); c.token = ''; savePubCfg(c);
    $('#pub-token').value = ''; setStatus('The token was removed from this device.', 'ok');
  });

  // ── import / reset ────────────────────────────────────────
  $('#import').addEventListener('click', () => $('#import-file').click());
  $('#import-file').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const src = await f.text();
      let content = null, newPhoto;
      if (/\.json$/i.test(f.name) || /^\s*\{/.test(src)) {
        const o = JSON.parse(src);
        if (o.content) { content = o.content; newPhoto = o.photo || null; } else content = o;
      } else {
        const w = {}, m = { exports: null };
        new Function('window', 'module', src)(w, m);            // content.js assigns module.exports / window.PORTFOLIO
        content = m.exports || w.PORTFOLIO;
      }
      if (!content || !content.person) throw new Error('not a portfolio file');
      if (!(await ask('Replace the current content?', `Load "${f.name}" into the editor. Your current edits will be replaced (you can Undo).`, 'Import'))) return;
      state = ensureShape(content);
      if (newPhoto !== undefined) photo = newPhoto;
      renderPanel(true); changed(true);
      toast(newPhoto === undefined ? 'Imported. Your current photo was kept.' : 'Imported.');
    } catch (err) { toast('That file is not a portfolio export (portfolio-data.json or content.js).', true); }
  });
  $('#reset').addEventListener('click', async () => {
    if (livePub) {
      if (!(await ask('Discard your changes?', 'Go back to the version that is live on your website now. Your edits in this browser will be replaced (you can Undo).', 'Reset'))) return;
      adopt(livePub, 'Back to your live version.');
      return;
    }
    if (!(await ask('Start over?', 'Go back to the original portfolio. All edits in this browser will be replaced (you can Undo).', 'Reset'))) return;
    state = ensureShape(clone(ORIGINAL)); photo = null;
    renderPanel(true); changed(true); toast('Back to the original portfolio.');
  });

  // ── keyboard ──────────────────────────────────────────────
  $('#undo').addEventListener('click', () => travel(-1));
  $('#redo').addEventListener('click', () => travel(1));
  document.addEventListener('keydown', e => {
    const typing = /^(input|textarea)$/i.test(e.target.tagName);
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); save(); toast('Saved in this browser. Click "Publish" to put your changes on your website.'); }
    else if (mod && !typing && e.key.toLowerCase() === 'z') { e.preventDefault(); travel(e.shiftKey ? 1 : -1); }
    else if (mod && !typing && e.key.toLowerCase() === 'y') { e.preventDefault(); travel(1); }
  });

  // ── start ─────────────────────────────────────────────────
  renderTabs(); renderPanel(true); snapshot(); renderPreview(); setPubState();
  const ready = syncFromLive();
  window.SBCEditor = { get state() { return state; }, get unpublished() { return unpublished; }, get livePub() { return livePub; },   // for automated checks
    exportFiles, exportContent, openEdit, ready, syncFromLive, doPublish, openPublish };
})();
