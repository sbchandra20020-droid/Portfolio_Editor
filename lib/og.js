/* Link-preview image (1200×630) drawn on a canvas in the portfolio's PCB style, from the current content. */
(function () {
  const W = 1200, H = 630;
  const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function fit(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }

  async function render(P) {
    const p = (P && P.person) || {}, L = Object.assign({}, (P && P.labels) || {});
    try {
      await Promise.all(['700 100px "Space Grotesk"', '600 30px Inter', '500 16px "JetBrains Mono"'].map(f => document.fonts.load(f)));
    } catch (e) { /* fall back to system fonts */ }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0b0c0e'; ctx.fillRect(0, 0, W, H);

    // routed copper, vias and a few current pulses
    let seed = 20260925;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const G = 26, cols = Math.ceil(W / G), rows = Math.ceil(H / G);
    const vias = [], pulses = [];
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < 46; i++) {
      let x = Math.floor(rnd() * cols), y = Math.floor(rnd() * rows), d = Math.floor(rnd() * 4) * 2;
      const pts = [[x * G, y * G]];
      for (let k = 0, n = 2 + Math.floor(rnd() * 4); k < n; k++) {
        const l = d % 2 ? 1 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * 8);
        x += DIRS[d][0] * l; y += DIRS[d][1] * l; pts.push([x * G, y * G]);
        d = (d + (rnd() < 0.5 ? 1 : 7)) % 8;
      }
      const lanes = rnd() < 0.3 ? 3 : 1;
      for (let j = 0; j < lanes; j++) {
        const o = (j - (lanes - 1) / 2) * 8;
        ctx.strokeStyle = '#1f2125'; ctx.lineWidth = 2.6;
        ctx.beginPath(); pts.forEach((q, k) => (k ? ctx.lineTo(q[0] + o, q[1] + o) : ctx.moveTo(q[0] + o, q[1] + o))); ctx.stroke();
        vias.push([pts[pts.length - 1][0] + o, pts[pts.length - 1][1] + o]);
      }
      if (i % 9 === 0) pulses.push(pts);
    }
    vias.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fillStyle = '#0b0c0e'; ctx.fill(); ctx.strokeStyle = 'rgba(217,180,90,.42)'; ctx.lineWidth = 1.8; ctx.stroke(); });
    ctx.save(); ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 10; ctx.strokeStyle = 'rgba(255,215,130,.8)'; ctx.lineWidth = 2.6;
    pulses.forEach(pts => { const a = pts[0], b = pts[1]; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + (b[0] - a[0]) * 0.35, a[1] + (b[1] - a[1]) * 0.35); ctx.stroke(); });
    ctx.restore();

    // reading shade + mounting holes
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(11,12,14,.9)'); g.addColorStop(0.62, 'rgba(11,12,14,.72)'); g.addColorStop(1, 'rgba(11,12,14,.25)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    [[28, 28], [W - 28, 28], [28, H - 28], [W - 28, H - 28]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fillStyle = '#d9b45a'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, 8.5, 0, Math.PI * 2); ctx.fillStyle = '#050505'; ctx.fill();
    });

    const X = 72;
    // status pill
    const status = [L.statusPrefix || 'Open to', p.openTo].filter(Boolean).join(' ');
    let y = 70;
    if (p.openTo) {
      ctx.font = '500 16px "JetBrains Mono", monospace';
      const s = fit(ctx, status, 760), sw = ctx.measureText(s).width;
      rr(ctx, X, y, sw + 52, 36, 18); ctx.fillStyle = 'rgba(20,21,24,.92)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(X + 20, y + 18, 5, 0, Math.PI * 2); ctx.fillStyle = '#46e07a'; ctx.shadowColor = '#46e07a'; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#e4e5e0'; ctx.textBaseline = 'middle'; ctx.fillText(s, X + 36, y + 19);
      y += 64;
    }
    // name: one or two lines, shrink to fit
    const name = String(p.name || 'Your Name');
    const words = name.split(/\s+/);
    let size = 108, lines;
    for (; size >= 56; size -= 4) {
      ctx.font = `700 ${size}px "Space Grotesk", Inter, sans-serif`;
      if (ctx.measureText(name).width <= 1000) { lines = [name]; break; }
      let best = null;
      for (let k = 1; k < words.length; k++) {
        const a = words.slice(0, k).join(' '), b = words.slice(k).join(' ');
        const w = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
        if (w <= 1000 && (!best || w < best.w)) best = { w, l: [a, b] };
      }
      if (best) { lines = best.l; break; }
    }
    lines = lines || [name];
    ctx.fillStyle = '#f4f2ec'; ctx.textBaseline = 'alphabetic';
    lines.forEach((l, i) => { ctx.fillText(fit(ctx, l, 1060), X - 4, y + size * 0.86 + i * size * 0.94); });
    y += size * 0.94 * lines.length + 34;
    // role
    const cur = ((P && P.experience) || [])[0] || {};
    ctx.font = '600 30px Inter, sans-serif';
    const role = [p.title, p.focus].filter(Boolean).join(' · ');
    ctx.fillStyle = '#f1d58f'; ctx.fillText(fit(ctx, role, 1000), X, y);
    if (cur.org) {
      const rw = ctx.measureText(role + ' ').width;
      ctx.fillStyle = '#c9cbd0'; ctx.fillText(fit(ctx, 'at ' + cur.org, Math.max(0, 1050 - rw)), X + rw, y);
    }
    // url
    if (P && P.siteUrl) {
      ctx.font = '500 17px "JetBrains Mono", monospace'; ctx.fillStyle = '#d9b45a';
      ctx.fillText(fit(ctx, P.siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, ''), 900), X, H - 46);
    }
    const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
    return { bytes: new Uint8Array(await blob.arrayBuffer()), dataUrl: cv.toDataURL('image/png') };
  }
  window.SBCOG = { render };
})();
