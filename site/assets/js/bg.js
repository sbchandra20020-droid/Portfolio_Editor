/*
 * The page itself is the circuit board: a procedurally routed PCB behind all content.
 * Interaction: the cursor is a probe (copper lights up under it and current flows along nearby traces),
 * hovering a component in open space lights its nets, clicking/tapping empty space injects a burst,
 * and section changes fire bus activity. Exposes window.SBCBg for site.js.
 */
(function () {
  const host = document.getElementById('bg-pcb');
  if (!host) return;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const G = 26;                                   // routing grid (px)
  const f1 = v => v.toFixed(1);

  // ── geometry ──────────────────────────────────────────────
  const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
  function offset(pts, dd) {
    return pts.map((p, i) => {
      const n1 = i > 0 ? nrm(pts[i - 1], p) : null, n2 = i < pts.length - 1 ? nrm(p, pts[i + 1]) : null;
      let n;
      if (!n1) n = n2; else if (!n2) n = n1;
      else { const bx = n1[0] + n2[0], by = n1[1] + n2[1], l = Math.hypot(bx, by) || 1, c = (n1[0] * bx + n1[1] * by) / l || 1; n = [bx / l / c, by / l / c]; }
      return [p[0] + n[0] * dd, p[1] + n[1] * dd];
    });
  }
  const pathD = pts => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join(' L');
  const plen = pts => pts.reduce((a, p, i) => i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);
  function distTo(pts, x, y) {
    let best = 1e9;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L));
      best = Math.min(best, Math.hypot(ax + t * dx - x, ay + t * dy - y));
    }
    return best;
  }

  const DEFS = `<defs>
    <linearGradient id="bg-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3db93"/><stop offset=".45" stop-color="#cfa74c"/><stop offset="1" stop-color="#e8c46c"/></linearGradient>
    <linearGradient id="bg-tin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2e5e8"/><stop offset="1" stop-color="#9aa0a6"/></linearGradient>
    <linearGradient id="bg-silver" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="#d9dde1"/><stop offset=".3" stop-color="#b2b8be"/><stop offset=".55" stop-color="#cfd3d7"/><stop offset="1" stop-color="#a9afb5"/></linearGradient>
    <linearGradient id="bg-ic" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2b2f"/><stop offset="1" stop-color="#141518"/></linearGradient>
    <radialGradient id="bg-hole"><stop offset=".55" stop-color="#040404"/><stop offset="1" stop-color="#262626"/></radialGradient>
    <radialGradient id="bg-spot"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="bg-sheen"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="bg-ledg"><stop offset="0" stop-color="#9dffb8" stop-opacity=".95"/><stop offset=".35" stop-color="#39e26b" stop-opacity=".4"/><stop offset="1" stop-color="#39e26b" stop-opacity="0"/></radialGradient>
    <radialGradient id="bg-ledb"><stop offset="0" stop-color="#bfe6ff" stop-opacity=".95"/><stop offset=".35" stop-color="#3aa0ff" stop-opacity=".4"/><stop offset="1" stop-color="#3aa0ff" stop-opacity="0"/></radialGradient>
    <filter id="bg-tex" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .05 0"/></filter>
    <filter id="bg-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <mask id="bg-spotmask" maskUnits="userSpaceOnUse"><circle id="bg-spot-c" cx="-999" cy="-999" r="230" fill="url(#bg-spot)"/></mask>
  </defs>`;

  let S = null;                                   // current build
  function build() {
    const W = Math.max(innerWidth, 360);
    const H = Math.max(innerHeight, (screen && screen.height) || 0, 720);
    let seed = 20260925 + W;                      // same layout for the same width
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const cols = Math.ceil(W / G), rows = Math.ceil(H / G);
    const occ = new Uint8Array(cols * rows);
    const free = (c, r, w, h) => { if (c < 1 || r < 1 || c + w >= cols || r + h >= rows) return false; for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (occ[y * cols + x]) return false; return true; };
    const take = (c, r, w, h) => { for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) occ[y * cols + x] = 1; };

    const traces = [], comps = [], art = [], vias = [], pads = [];
    function route(start, dir, segs, lanes, compIdx) {
      let [x, y] = start;
      const pts = [[x * G, y * G]];
      for (let k = 0; k < segs; k++) {
        const l = dir % 2 ? 1 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * 8);
        x += DIRS[dir][0] * l; y += DIRS[dir][1] * l;
        pts.push([x * G, y * G]);
        dir = (dir + (rnd() < 0.5 ? 1 : 7)) % 8;
      }
      for (let j = 0; j < lanes; j++) {
        const lp = lanes === 1 ? pts : offset(pts, (j - (lanes - 1) / 2) * 8);
        traces.push({ pts: lp, len: plen(lp), bus: lanes > 1, comp: compIdx, busy: 0 });
        const e = lp[lp.length - 1];
        vias.push(e);
        if (compIdx == null) { const s = lp[0]; rnd() < 0.35 ? pads.push(s) : vias.push(s); }
      }
    }

    // keep big parts out from behind the headline text on first view
    if (scrollY < 40) document.querySelectorAll('.hero h1, .hero .pitch, .hero .role').forEach(el => {
      const r = el.getBoundingClientRect();
      const c0 = Math.max(0, Math.floor(r.left / G) - 1), c1 = Math.min(cols - 1, Math.ceil(r.right / G) + 1);
      const r0 = Math.max(0, Math.floor(r.top / G) - 1), r1 = Math.min(rows - 1, Math.ceil(r.bottom / G) + 1);
      for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) occ[y * cols + x] = 1;
    });

    // components: realistic parts at a subdued brightness, each with its own nets
    const kinds = ['qfp', 'module', 'soic', 'qfp', 'crystal', 'soic', 'module', 'qfp'];
    const nComp = Math.max(3, Math.round((W * H) / 170000));
    for (let i = 0; i < nComp; i++) {
      const kind = kinds[i % kinds.length];
      const [cw, ch] = kind === 'qfp' ? [5, 5] : kind === 'module' ? [6, 8] : kind === 'soic' ? [3, 5] : [3, 1];
      let placed = false;
      for (let tries = 0; tries < 40 && !placed; tries++) {
        const c = 1 + Math.floor(rnd() * (cols - cw - 2)), r = 1 + Math.floor(rnd() * (rows - ch - 2));
        if (!free(c - 2, r - 2, cw + 4, ch + 4)) continue;
        take(c - 2, r - 2, cw + 4, ch + 4); placed = true;
        const x = c * G, y = r * G, w = cw * G, h = ch * G, idx = comps.length;
        comps.push({ kind, x, y, w, h, nets: [] });
        art.push(drawComp(kind, x, y, w, h, rnd, idx));
        // nets leaving from two sides
        const sides = kind === 'crystal' ? [4, 0] : kind === 'soic' ? [4, 0] : [0, 2, 4, 6].filter(() => rnd() < 0.6).slice(0, 3);
        if (!sides.length) sides.push(0);
        sides.forEach(dir => {
          const cx = c + cw / 2, cy = r + ch / 2;
          const sx = dir === 0 ? c + cw : dir === 4 ? c : Math.round(cx), sy = dir === 2 ? r + ch : dir === 6 ? r : Math.round(cy);
          const before = traces.length;
          route([sx, sy], dir, 2 + Math.floor(rnd() * 3), kind === 'crystal' ? 1 : 2 + Math.floor(rnd() * 3), idx);
          for (let t = before; t < traces.length; t++) comps[idx].nets.push(t);
        });
      }
    }
    // free routing
    const nFree = Math.round((W * H) / 26000);
    for (let i = 0; i < nFree; i++) {
      route([Math.floor(rnd() * cols), Math.floor(rnd() * rows)], Math.floor(rnd() * 4) * 2, 2 + Math.floor(rnd() * 4), rnd() < 0.28 ? 2 + Math.floor(rnd() * 3) : 1, null);
    }
    // scattered passives + a couple of LEDs
    const passives = [];
    for (let i = 0; i < Math.round((W * H) / 30000); i++) {
      const c = 1 + Math.floor(rnd() * (cols - 3)), r = 1 + Math.floor(rnd() * (rows - 2));
      if (!free(c, r, 1, 1)) continue;
      take(c, r, 1, 1);
      passives.push(passive(c * G + 5, r * G + 9, rnd() < 0.5, rnd() < 0.55 ? 'r' : 'c'));
    }
    const leds = [];
    for (let i = 0; i < 2; i++) {
      const c = 2 + Math.floor(rnd() * (cols - 4)), r = 2 + Math.floor(rnd() * (rows - 4));
      if (!free(c, r, 1, 1)) continue;
      take(c, r, 1, 1);
      const x = c * G + 13, y = r * G + 13;
      leds.push(`<rect x="${x - 8}" y="${y - 4.5}" width="16" height="9" fill="url(#bg-gold)"/><rect x="${x - 5}" y="${y - 3.5}" width="10" height="7" fill="#e9f0ea"/><circle class="${i ? 'led-hb' : 'led-on'}" cx="${x}" cy="${y}" r="22" fill="url(#${i ? 'bg-ledb' : 'bg-ledg'})"/>`);
    }

    // mounting holes in the viewport corners
    const hole = (x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="url(#bg-gold)"/><circle cx="${x}" cy="${y}" r="8.5" fill="url(#bg-hole)"/>`;
    const vh = innerHeight;
    const frame = hole(28, 28) + hole(W - 28, 28) + hole(28, vh - 28) + hole(W - 28, vh - 28);

    const tr = traces.map((t, i) => `<path class="t${t.bus ? ' bus' : ''}" data-i="${i}" d="${pathD(t.pts)}"/>`).join('');
    host.innerHTML = `<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${DEFS}
      <rect width="${W}" height="${H}" filter="url(#bg-tex)"/>
      <g class="base">${tr}${art.join('')}${passives.join('')}
        ${vias.map(v => `<circle class="v" cx="${f1(v[0])}" cy="${f1(v[1])}" r="3.4"/>`).join('')}
        ${pads.map(p => `<rect class="p" x="${f1(p[0] - 4)}" y="${f1(p[1] - 3)}" width="8" height="6" rx="1"/>`).join('')}
        ${leds.join('')}</g>
      <g class="hi" mask="url(#bg-spotmask)">${tr}</g>
      <circle class="sheen" id="bg-sheen" cx="-999" cy="-999" r="320" fill="url(#bg-sheen)"/>
      <g class="pulses" filter="url(#bg-glow)"></g>
      <g class="rings"></g>
      <g class="frame">${frame}</g>
    </svg>`;
    S = { W, H, traces, comps, pulses: host.querySelector('.pulses'), rings: host.querySelector('.rings'),
      spot: host.querySelector('#bg-spot-c'), sheen: host.querySelector('#bg-sheen'), compEls: host.querySelectorAll('.cmp') };
  }

  // ── component artwork ─────────────────────────────────────
  function passive(x, y, vert, kind) {
    const body = kind === 'r' ? '#121212' : '#a98d63';
    const [w, h] = vert ? [7, 14] : [14, 7];
    return `<g class="pas"><rect x="${x - 1}" y="${y - 1}" width="${w + 2}" height="${h + 2}" fill="url(#bg-gold)" rx="1"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${body}" rx="1"/>` +
      (vert ? `<rect x="${x}" y="${y}" width="${w}" height="3.5" fill="url(#bg-tin)"/><rect x="${x}" y="${y + h - 3.5}" width="${w}" height="3.5" fill="url(#bg-tin)"/>`
            : `<rect x="${x}" y="${y}" width="3.5" height="${h}" fill="url(#bg-tin)"/><rect x="${x + w - 3.5}" y="${y}" width="3.5" height="${h}" fill="url(#bg-tin)"/>`) + '</g>';
  }
  function drawComp(kind, x, y, w, h, rnd, idx) {
    let s = `<g class="cmp" data-c="${idx}">`;
    if (kind === 'qfp') {
      const n = 10, pitch = (w - 24) / (n - 1);
      for (let i = 0; i < n; i++) {
        const o = 12 + i * pitch;
        s += `<rect x="${f1(x - 9)}" y="${f1(y + o - 1.6)}" width="11" height="3.2" fill="url(#bg-tin)"/><rect x="${f1(x + w - 2)}" y="${f1(y + o - 1.6)}" width="11" height="3.2" fill="url(#bg-tin)"/>`;
        s += `<rect x="${f1(x + o - 1.6)}" y="${f1(y - 9)}" width="3.2" height="11" fill="url(#bg-tin)"/><rect x="${f1(x + o - 1.6)}" y="${f1(y + h - 2)}" width="3.2" height="11" fill="url(#bg-tin)"/>`;
      }
      s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="url(#bg-ic)"/><circle cx="${x + 11}" cy="${y + 11}" r="3.5" fill="#0d0d0f" stroke="#2a2b2f"/>`;
      const label = ['STM32F405', 'ESP32-S3', 'ATMEGA328', 'RP2040', 'SX1278'][Math.floor(rnd() * 5)];
      s += `<text x="${x + w / 2}" y="${y + h / 2 + 3}" class="mark" text-anchor="middle">${label}</text>`;
    } else if (kind === 'soic') {
      const n = 4, pitch = (h - 20) / (n - 1);
      for (let i = 0; i < n; i++) {
        const o = 10 + i * pitch;
        s += `<rect x="${f1(x - 10)}" y="${f1(y + o - 2)}" width="12" height="4" fill="url(#bg-tin)"/><rect x="${f1(x + w - 2)}" y="${f1(y + o - 2)}" width="12" height="4" fill="url(#bg-tin)"/>`;
      }
      s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="url(#bg-ic)"/><circle cx="${x + 8}" cy="${y + 8}" r="2.5" fill="#0d0d0f"/>`;
    } else if (kind === 'module') {
      for (let i = 0; i < 9; i++) s += `<rect x="${x - 5}" y="${f1(y + 40 + i * ((h - 52) / 8))}" width="8" height="5" fill="url(#bg-gold)"/><rect x="${x + w - 3}" y="${f1(y + 40 + i * ((h - 52) / 8))}" width="8" height="5" fill="url(#bg-gold)"/>`;
      s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#1a222b"/>`;
      let m = `M${x + 10} ${y + 30}`;
      for (let k = 0; k < 6; k++) m += ` v-18 h${((w - 20) / 12).toFixed(1)} v18 h${((w - 20) / 12).toFixed(1)}`;
      s += `<path d="${m}" fill="none" stroke="url(#bg-gold)" stroke-width="2.4"/>`;
      s += `<rect x="${x + 5}" y="${y + 36}" width="${w - 10}" height="${h - 42}" rx="3" fill="url(#bg-silver)"/>`;
    } else {
      s += `<rect x="${x - 3}" y="${y - 2}" width="14" height="${h + 4}" fill="url(#bg-gold)"/><rect x="${x + w - 11}" y="${y - 2}" width="14" height="${h + 4}" fill="url(#bg-gold)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="url(#bg-silver)"/>`;
    }
    const pad = kind === 'qfp' ? 14 : 12;
    s += `<rect class="sel" x="${x - pad}" y="${y - pad}" width="${w + pad * 2}" height="${h + pad * 2}" rx="6"/>`;
    return s + '</g>';
  }

  // ── pulses ────────────────────────────────────────────────
  function fire(i, strong) {
    const t = S.traces[i];
    if (!t || t.busy || reduced) return;
    t.busy = 1;
    const el = document.createElementNS(NS, 'path');
    const D = strong ? 44 : 26;
    el.setAttribute('d', pathD(t.pts));
    el.setAttribute('class', strong ? 'pl strong' : 'pl');
    el.setAttribute('stroke-dasharray', `${D} ${t.len + D}`);
    el.setAttribute('stroke-dashoffset', D);
    S.pulses.appendChild(el);
    const done = () => { el.remove(); t.busy = 0; };
    if (!el.animate) { setTimeout(done, 50); return; }
    const a = el.animate([{ strokeDashoffset: D }, { strokeDashoffset: -t.len }], { duration: Math.max(500, t.len * (strong ? 2.6 : 5)), easing: 'linear' });
    a.onfinish = done;
  }
  function near(x, y, r) {
    const out = [];
    S.traces.forEach((t, i) => { const d = distTo(t.pts, x, y); if (d < r) out.push([d, i]); });
    return out.sort((a, b) => a[0] - b[0]).map(p => p[1]);
  }
  function burst(x, y) {
    if (!S || reduced) return;
    near(x, y, 190).slice(0, 10).forEach((i, k) => setTimeout(() => fire(i, true), k * 40));
    const ring = document.createElementNS(NS, 'circle');
    ring.setAttribute('cx', x); ring.setAttribute('cy', y); ring.setAttribute('r', 6); ring.setAttribute('class', 'ring');
    S.rings.appendChild(ring);
    if (ring.animate) ring.animate([{ r: 6, opacity: 0.9 }, { r: 70, opacity: 0 }], { duration: 700, easing: 'ease-out' }).onfinish = () => ring.remove();
    else setTimeout(() => ring.remove(), 700);
  }
  function fireRandom(n) {
    if (!S || reduced) return;
    for (let k = 0; k < n; k++) setTimeout(() => fire((Math.random() * S.traces.length) | 0, true), k * 90);
  }

  // ── pointer probe ─────────────────────────────────────────
  const CONTENT = 'a, button, input, dialog, .card, .idcard, .pal, h1, h2, h3, p, li, dt, dd, .nav, .filters';
  let px = -999, py = -999, dirty = false, lastProbe = 0, hoverComp = -1;
  function onMove(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    px = e.clientX; py = e.clientY;
    if (!dirty) { dirty = true; requestAnimationFrame(probe); }
  }
  function probe(now) {
    dirty = false;
    if (!S) return;
    S.spot.setAttribute('cx', px); S.spot.setAttribute('cy', py);
    S.sheen.setAttribute('cx', px); S.sheen.setAttribute('cy', py);
    if (now - lastProbe > 110) {
      lastProbe = now;
      near(px, py, 70).slice(0, 2).forEach(i => fire(i, true));
      // component hover, only where no content sits on top
      const el = document.elementFromPoint(px, py);
      const open = el && !el.closest(CONTENT);
      let hit = -1;
      if (open) S.comps.forEach((c, i) => { if (px > c.x - 12 && px < c.x + c.w + 12 && py > c.y - 12 && py < c.y + c.h + 12) hit = i; });
      if (hit !== hoverComp) {
        if (hoverComp >= 0 && S.compEls[hoverComp]) S.compEls[hoverComp].classList.remove('on');
        hoverComp = hit;
        if (hit >= 0) { S.compEls[hit].classList.add('on'); S.comps[hit].nets.forEach(i => fire(i, true)); }
      } else if (hit >= 0 && Math.random() < 0.25) S.comps[hit].nets.forEach(i => fire(i, true));
    }
  }
  addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerleave', () => { px = py = -999; if (S) { S.spot.setAttribute('cx', -999); S.sheen.setAttribute('cx', -999); } });
  addEventListener('pointerdown', e => {
    if (e.target.closest && e.target.closest(CONTENT)) return;
    burst(e.clientX, e.clientY);
  }, { passive: true });

  // ── ambient activity (only while the tab is visible) ──────
  let amb = 0;
  function ambient() {
    clearTimeout(amb);
    if (document.hidden || reduced) return;
    if (S) fire((Math.random() * S.traces.length) | 0, Math.random() < 0.3);
    amb = setTimeout(ambient, 260 + Math.random() * 420);
  }
  document.addEventListener('visibilitychange', ambient);

  // ── solder-mask colour ────────────────────────────────────
  function setMask(m) {
    root.dataset.mask = m;
    try { localStorage.setItem('sbc-mask', m); } catch (e) { /* storage unavailable */ }
    document.querySelectorAll('.masks button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.m === m)));
    fireRandom(8);
  }
  document.querySelectorAll('.masks button').forEach(b => {
    b.setAttribute('aria-checked', String(b.dataset.m === (root.dataset.mask || 'black')));
    b.addEventListener('click', () => setMask(b.dataset.m));
  });

  build();
  ambient();
  let rt = 0, builtW = innerWidth, builtH = innerHeight;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (Math.abs(innerWidth - builtW) > 60 || innerHeight - builtH > 120) { builtW = innerWidth; builtH = innerHeight; build(); }
    }, 250);
  });
  window.SBCBg = { burst, fireRandom, setMask };
})();
