/*
 * Page renderer shared by build.js (Node) and the visual editor (browser).
 * renderIndex(P, opts) / renderResume(P, opts) turn a PORTFOLIO content object into complete HTML.
 * opts (editor only):
 *   inline    { 'assets/css/site.css': '…', 'content.js': '…', … }  inline these files instead of linking them
 *   photoSrc  image URL to use for the portrait (e.g. a data: URL)
 *   editable  add data-ed="…" hooks so the editor can map clicks back to form fields
 *   extraHead / extraBody  raw HTML appended to <head> / before </body>
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SBCRender = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');   // **bold** only
  const arr = v => (Array.isArray(v) ? v : []);
  // Only web, mail, phone, in-page and relative links; anything else (javascript:, data:…) becomes '#'.
  const safeUrl = u => {
    const s = String(u == null ? '' : u).trim();
    if (!s) return '';
    if (/^(https?:|mailto:|tel:|#|\.{0,2}\/)/i.test(s)) return s;
    if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return '#';
    return s;
  };
  const LS = new RegExp(String.fromCharCode(0x2028), 'g'), PS = new RegExp(String.fromCharCode(0x2029), 'g');
  const jsonForScript = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(LS, '\\u2028').replace(PS, '\\u2029');
  const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'project';
  const shortUrl = u => {
    const s = String(u || '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
    return s.length > 32 ? s.slice(0, 30) + '…' : s;
  };

  const I = {
    download: '<path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
    linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>',
    github: '<path d="M9 19c-4 1.3-4-2-6-2.5M15 21v-3.5a3 3 0 0 0-.9-2.4c3-.3 6-1.5 6-6.6a5 5 0 0 0-1.4-3.6 4.7 4.7 0 0 0-.1-3.6s-1.1-.3-3.7 1.4a12.7 12.7 0 0 0-6.6 0C5.7 1 4.6 1.3 4.6 1.3a4.7 4.7 0 0 0-.1 3.6A5 5 0 0 0 3 8.5c0 5.1 3 6.3 6 6.6a3 3 0 0 0-.9 2.3V21"/>',
    link: '<path d="M7 17 17 7M9 7h8v8"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  };
  const icon = (n, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

  const DEFAULT_LABELS = {
    about: 'About', aboutNote: 'Who I am',
    experience: 'Experience', experienceNote: 'Where I’ve worked',
    projects: 'Projects', projectsNote: '{n} builds', moreProjects: 'More builds',
    skills: 'Skills', skillsNote: 'What I work with',
    education: 'Education', educationNote: 'Foundations',
    contact: 'Contact', contactNote: 'Get in touch', contactHeading: 'Let’s build something that flies.',
    downloadResume: 'Download resume', emailMe: 'Email me', statusPrefix: 'Open to',
  };

  const isCurrent = x => /^(present|now|current|today)$/i.test(String((x && x.end) || '').trim());
  // Normalise a content object so every template can rely on arrays/objects existing.
  function norm(P) {
    P = P || {};
    const p = Object.assign({ links: {} }, P.person || {});
    p.links = Object.assign({ other: [] }, p.links || {});
    const used = {};
    const projects = arr(P.projects).map(x => {
      let id = x.id || slug(x.name);
      while (used[id]) id += '-2';
      used[id] = 1;
      return Object.assign({}, x, { id, cats: arr(x.cats), metrics: arr(x.metrics), tags: arr(x.tags), links: arr(x.links) });
    });
    return Object.assign({}, P, {
      person: p,
      labels: Object.assign({}, DEFAULT_LABELS, P.labels || {}),
      about: arr(P.about), strengths: arr(P.strengths), interests: arr(P.interests),
      experience: arr(P.experience).map(x => Object.assign({}, x, { points: arr(x.points), links: arr(x.links) })),
      categories: arr(P.categories), projects,
      skills: arr(P.skills).map(g => Object.assign({}, g, { items: arr(g.items) })),
      education: arr(P.education), glance: arr(P.glance), seo: P.seo || {},
    });
  }

  function renderHead(P, { title, description, url }) {
    const p = P.person;
    const abs = u => (P.siteUrl ? P.siteUrl.replace(/\/$/, '') + '/' + u : u);
    const a = p.address || {};
    const ld = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: p.name,
      alternateName: p.fullName,
      jobTitle: p.title,
      worksFor: { '@type': 'Organization', name: (P.experience.find(isCurrent) || {}).org },
      address: { '@type': 'PostalAddress', addressLocality: a.locality, addressRegion: a.region, addressCountry: a.country },
      alumniOf: P.education.map(e => ({ '@type': 'EducationalOrganization', name: e.school })),
      email: 'mailto:' + p.email,
      sameAs: [p.links.linkedin, p.links.github].concat(arr(p.links.other).map(o => o.url)).filter(Boolean),
      knowsAbout: P.skills.reduce((acc, g) => acc.concat(g.items), []).slice(0, 30),
    };
    if (P.siteUrl) ld.url = abs(url || '');
    return `<meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="author" content="${esc(p.name)}">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#0c0d0f">
  ${P.siteUrl ? `<link rel="canonical" href="${esc(abs(url || ''))}">` : ''}
  <link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="6" y="6" width="20" height="20" rx="3" fill="#16171a"/><g fill="#d9b45a"><rect x="9" y="2" width="2" height="4"/><rect x="15" y="2" width="2" height="4"/><rect x="21" y="2" width="2" height="4"/><rect x="9" y="26" width="2" height="4"/><rect x="15" y="26" width="2" height="4"/><rect x="21" y="26" width="2" height="4"/><rect x="2" y="9" width="4" height="2"/><rect x="2" y="15" width="4" height="2"/><rect x="2" y="21" width="4" height="2"/><rect x="26" y="9" width="4" height="2"/><rect x="26" y="15" width="4" height="2"/><rect x="26" y="21" width="4" height="2"/></g><circle cx="11" cy="11" r="1.6" fill="#d9b45a"/></svg>')}">
  <meta property="og:type" content="profile">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${esc(abs('assets/img/og.png'))}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  ${P.siteUrl ? `<meta property="og:url" content="${esc(abs(url || ''))}">` : ''}
  <meta property="profile:first_name" content="${esc(p.firstName)}">
  <meta property="profile:last_name" content="${esc(p.lastName)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${esc(abs('assets/img/og.png'))}">
  <script type="application/ld+json">${jsonForScript(ld)}</script>`;
  }

  const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`;
  const dates = x => [x.start, x.end].filter(Boolean).map(esc).join(' – ');
  const ext = (url, label, cls = 'lnk') => `<a class="${cls}" href="${esc(safeUrl(url))}" target="_blank" rel="noopener">${esc(label)}${icon('link', 'ico sm')}</a>`;
  const secHead = (ref, title, note) => `
      <header class="sec-head reveal">
        <span class="ref">${ref}</span>
        <h2>${esc(title)}</h2>
        <span class="net" aria-hidden="true"></span>
        ${note ? `<span class="note">${esc(note)}</span>` : ''}
      </header>`;
  // editor hooks
  const asset = (opts, path, kind) => {
    const src = opts.inline && opts.inline[path];
    if (src == null) return kind === 'css' ? `<link rel="stylesheet" href="${path}">` : `<script src="${path}"></script>`;
    return kind === 'css' ? `<style>${src}</style>` : `<script>${String(src).replace(/<\/script/gi, '<\\/script')}</script>`;
  };

  // ─────────────────────────────────────────────────────────────
  function renderIndex(P0, opts) {
    opts = opts || {};
    const P = norm(P0);
    const ed = k => (opts.editable ? ` data-ed="${k}"` : '');
    const p = P.person, L = p.links, T = P.labels;
    const pdf = safeUrl(L.resumePdf);
    const featured = P.projects.filter(x => x.featured);
    const others = P.projects.filter(x => !x.featured);
    const cur = P.experience.find(isCurrent) || {};
    const title = P.seo.title || `${p.name} · ${p.title}`;
    const description = P.seo.description || [p.name, p.title, p.tagline].filter(Boolean).join(' · ');
    const socials = [
      L.linkedin ? { url: L.linkedin, label: 'LinkedIn', ic: 'linkedin' } : null,
      L.github ? { url: L.github, label: 'GitHub', ic: 'github' } : null,
    ].concat(arr(L.other).filter(o => o && o.url).map(o => ({ url: o.url, label: o.label || shortUrl(o.url), ic: 'link' }))).filter(Boolean);
    const pid = i => 'PRJ-' + String(i + 1).padStart(2, '0');
    const idx = id => P.projects.findIndex(x => x.id === id);
    const photo = opts.photoSrc || p.photo;
    const year = new Date().getFullYear();
    const pIndex = x => P.projects.indexOf(x);

    return `<!DOCTYPE html>
<html lang="en" data-mask="black">
<head>
  ${renderHead(P, { title, description, url: '' })}
  ${FONTS}
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
  ${asset(opts, 'assets/css/site.css', 'css')}
  <script>(function(d){d.classList.add('js');try{var m=localStorage.getItem('sbc-mask');if(m)d.dataset.mask=m}catch(e){}})(document.documentElement)</script>${opts.extraHead || ''}
</head>
<body>
<div class="bg-pcb" id="bg-pcb" aria-hidden="true"></div>
<a class="skip" href="#main">Skip to content</a>

<header class="nav" id="nav">
  <div class="wrap nav-in">
    <a class="brand" href="#top" aria-label="${esc(p.name)}, back to top">
      <span class="chip-ico" aria-hidden="true"></span>
      <span class="brand-t"><b>${esc(p.name)}</b><small>${esc(p.title)}</small></span>
    </a>
    <nav class="links" id="nav-links" aria-label="Sections">
      <a href="#about"><i>U1</i>${esc(T.about)}</a><a href="#experience"><i>U4</i>${esc(T.experience)}</a><a href="#projects"><i>U3</i>${esc(T.projects)}</a><a href="#skills"><i>U2</i>${esc(T.skills)}</a><a href="#contact"><i>J1</i>${esc(T.contact)}</a>
      <a class="only-sm" href="resume.html"><i>J2</i>Resume</a>
    </nav>
    <div class="nav-act">
      <button class="kbtn js-only" id="open-pal" type="button" aria-label="Search the portfolio (Ctrl K)">${icon('search')}<kbd>Ctrl K</kbd></button>
      <a class="btn gold sm" href="resume.html">${icon('file')}Resume</a>
      <button class="menu js-only" id="menu" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="nav-links">${icon('menu')}</button>
    </div>
  </div>
  <div class="progress" aria-hidden="true"><i id="progress"></i></div>
</header>

<main id="main">
  <!-- ═══ HERO ═══ -->
  <section class="hero" id="top">
    <div class="wrap hero-grid">
      <div class="hero-copy halo"${ed('profile')}>
        <p class="status"><i class="led" aria-hidden="true"></i>${T.statusPrefix ? esc(T.statusPrefix) + ' ' : ''}${esc(p.openTo)}</p>
        <h1>${esc(p.name)}</h1>
        <p class="role">${esc(p.title)}${p.focus ? ' · ' + esc(p.focus) : ''}${cur.org ? ` <span>at ${esc(cur.org)}</span>` : ''}</p>
        <p class="pitch">${esc(p.pitch)}</p>
        <div class="cta">
          <a class="btn gold lg" href="${esc(pdf || 'resume.html')}"${pdf ? ' target="_blank" rel="noopener"' : ''}>${icon('download')}${esc(T.downloadResume)}</a>
          ${p.email ? `<a class="btn lg" href="mailto:${esc(p.email)}">${icon('mail')}${esc(T.emailMe)}</a>` : ''}
          ${socials.filter(s => s.label !== 'GitHub').map(s => `<a class="btn lg icon" href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener" aria-label="${esc(s.label)}" title="${esc(s.label)}">${icon(s.ic)}</a>`).join('')}
        </div>
        <ul class="glance">
          ${P.glance.map(g => `<li><span>${esc(g.label)}</span>${esc(g.value)}</li>`).join('\n          ')}
        </ul>
      </div>
      <figure class="idcard"${ed('photo')}>
        <div class="photo"><span class="mono" aria-hidden="true">${esc(p.initials)}</span>${photo ? `<img src="${esc(photo)}" alt="Portrait of ${esc(p.name)}" width="480" height="480" onerror="this.remove()">` : ''}</div>
        <figcaption>
          <b>${esc(p.name)}</b>
          <span>${esc(p.title)}${p.focus ? ' · ' + esc(p.focus) : ''}</span>
          <span class="loc">${icon('pin', 'ico sm')}${esc(p.city)}</span>
        </figcaption>
        <span class="id-ref" aria-hidden="true">U0 · ${esc(p.initials)}</span>
      </figure>
    </div>

  </section>

  <!-- ═══ ABOUT ═══ -->
  <section class="sec" id="about"${ed('about')}>
    <div class="wrap">
      ${secHead('U1', T.about, T.aboutNote)}
      <div class="about-grid">
        <div class="about-copy">
          <div class="about-text halo">
            ${P.about.map((t, i) => `<p class="${i ? '' : 'lead '}reveal">${md(t)}</p>`).join('\n            ')}
          </div>
          <div class="strengths">
            ${P.strengths.map(s => `<article class="card str reveal"><span class="ref">${esc(s.ref)}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></article>`).join('\n            ')}
          </div>
          ${P.interests.length ? `<ul class="chips interests reveal" aria-label="Areas of interest">${P.interests.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}
        </div>
      </div>
    </div>
  </section>

  <!-- ═══ EXPERIENCE ═══ -->
  <section class="sec" id="experience">
    <div class="wrap">
      ${secHead('U4', T.experience, T.experienceNote)}
      <ol class="timeline">
        ${P.experience.map((x, i) => `
        <li class="tl-item reveal"${ed('experience.' + i)}>
          <span class="via" aria-hidden="true"></span>
          <article class="card tl-card">
            <div class="tl-head">
              <div>
                <h3>${esc(x.role)}</h3>
                <p class="org">${[x.org, x.location].filter(Boolean).map(esc).join(' · ')}</p>
              </div>
              <p class="when">${isCurrent(x) ? '<i class="led" aria-hidden="true"></i>' : ''}${dates(x)}</p>
            </div>
            <ul class="pts">${x.points.filter(Boolean).map(pt => `<li>${md(pt)}</li>`).join('')}</ul>
            ${x.links.length ? `<p class="lnks">${x.links.map(l => ext(l.url, l.label)).join('')}</p>` : ''}
          </article>
        </li>`).join('')}
      </ol>
    </div>
  </section>

  <!-- ═══ PROJECTS ═══ -->
  <section class="sec" id="projects">
    <div class="wrap">
      ${secHead('U3', T.projects, String(T.projectsNote || '').replace('{n}', P.projects.length))}
      <div class="filters js-only reveal" role="toolbar" aria-label="Filter projects"${ed('categories')}>
        <button type="button" class="on" data-f="all" aria-pressed="true">All</button>
        ${P.categories.map(c => `<button type="button" data-f="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('')}
      </div>
      <div class="proj-grid">
        ${featured.map(x => {
          const details = x.built || x.result;
          return `
        <article class="card proj reveal" id="p-${esc(x.id)}" data-id="${esc(x.id)}" data-cats="${esc(x.cats.join('|'))}"${ed('projects.' + pIndex(x))}>
          <div class="proj-top"><span class="ref">${pid(idx(x.id))}</span><span class="yr">${esc(x.year || '')}</span><i class="led sm" aria-hidden="true"></i></div>
          <h3>${esc(x.name)}</h3>
          <p class="sum">${esc(x.summary)}</p>
          ${x.metrics.length ? `<ul class="metrics">${x.metrics.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}
          ${x.tags.length ? `<ul class="tags">${x.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
          ${details || x.links.length ? `<div class="proj-foot">
            ${details ? `<details class="more">
              <summary>How I built it ${icon('arrow', 'ico sm')}</summary>
              <dl>
${x.built ? `                <dt>What I built</dt><dd>${md(x.built)}</dd>\n` : ''}${x.result ? `                <dt>Result</dt><dd>${md(x.result)}</dd>\n` : ''}              </dl>
            </details>` : ''}
            ${x.links.length ? `<p class="lnks">${x.links.map(l => ext(l.url, l.label)).join('')}</p>` : ''}
          </div>` : ''}
        </article>`;
        }).join('')}
      </div>
      ${others.length ? `<h3 class="sub reveal">${esc(T.moreProjects)}</h3>` : ''}
      <div class="mini-grid">
        ${others.map(x => `
        <article class="card mini reveal" id="p-${esc(x.id)}" data-id="${esc(x.id)}" data-cats="${esc(x.cats.join('|'))}"${ed('projects.' + pIndex(x))}>
          <div class="proj-top"><span class="ref">${pid(idx(x.id))}</span><span class="yr">${esc(x.year || '')}</span></div>
          <h4>${esc(x.name)}</h4>
          <p>${esc(x.summary)}</p>
          <ul class="tags">${x.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        </article>`).join('')}
      </div>
      <p class="empty" id="proj-empty" hidden>No projects in this category yet.</p>
    </div>
  </section>

  <!-- ═══ SKILLS ═══ -->
  <section class="sec" id="skills">
    <div class="wrap">
      ${secHead('U2', T.skills, T.skillsNote)}
      <div class="skills-grid">
        ${P.skills.map((g, i) => `
        <article class="card skill reveal"${ed('skills.' + i)}>
          <div class="skill-top"><span class="ref">${esc(g.ref)}</span><h3>${esc(g.group)}</h3><span class="qty">×${g.items.length}</span></div>
          <ul class="chips">${g.items.map(it => `<li>${esc(it)}</li>`).join('')}</ul>
        </article>`).join('')}
      </div>
    </div>
  </section>

  <!-- ═══ EDUCATION ═══ -->
  <section class="sec" id="education">
    <div class="wrap">
      ${secHead('Y1', T.education, T.educationNote)}
      <div class="edu-grid">
        ${P.education.map((e, i) => `
        <article class="card edu reveal"${ed('education.' + i)}>
          <p class="when">${dates(e)}</p>
          <h3>${esc(e.degree)}</h3>
          <p class="org">${[e.school, e.location].filter(Boolean).map(esc).join(' · ')}</p>
          ${e.score ? `<p class="score">${esc(e.score)}</p>` : ''}
        </article>`).join('')}
      </div>
    </div>
  </section>

  <!-- ═══ CONTACT ═══ -->
  <section class="sec" id="contact"${ed('contact')}>
    <div class="wrap">
      ${secHead('J1', T.contact, T.contactNote)}
      <div class="card contact reveal">
        <div class="contact-main">
          <h3>${esc(T.contactHeading)}</h3>
          <div class="cta">
            ${p.email ? `<a class="btn gold lg" href="mailto:${esc(p.email)}">${icon('mail')}${esc(T.emailMe)}</a>
            <button class="btn lg js-only" type="button" data-copy="${esc(p.email)}">${icon('copy')}Copy email</button>` : ''}
            <a class="btn lg" href="resume.html">${icon('file')}Resume</a>
          </div>
        </div>
        <ul class="contact-list">
          ${p.email ? `<li><span>Email</span><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></li>` : ''}
          ${socials.map(s => `<li><span>${esc(s.label)}</span>${ext(s.url, shortUrl(s.url))}</li>`).join('\n          ')}
          ${p.location ? `<li><span>Location</span>${esc(p.location)}</li>` : ''}
          <li><span>Resume</span><span class="two"><a href="resume.html">View online</a>${pdf ? `<a href="${esc(pdf)}" target="_blank" rel="noopener">Download PDF</a>` : ''}</span></li>
        </ul>
      </div>
    </div>
  </section>
</main>

<footer class="foot">
  <div class="wrap foot-in">
    <span>© ${year} ${esc(p.name)}</span>
    <div class="masks js-only" role="radiogroup" aria-label="Solder-mask colour">
      <span>Mask</span>
      <button type="button" role="radio" data-m="black" aria-label="Black" style="--c:#17181a"></button>
      <button type="button" role="radio" data-m="green" aria-label="Green" style="--c:#16603a"></button>
      <button type="button" role="radio" data-m="blue" aria-label="Blue" style="--c:#123f7a"></button>
      <button type="button" role="radio" data-m="purple" aria-label="Purple" style="--c:#40215f"></button>
    </div>
    <a href="#top">Back to top ↑</a>
  </div>
</footer>

<dialog class="dlg" id="dlg" aria-labelledby="dlg-title">
  <button class="dlg-x" type="button" aria-label="Close">${icon('close')}</button>
  <div id="dlg-body"></div>
</dialog>

<div class="pal" id="pal" hidden>
  <div class="pal-box" role="dialog" aria-modal="true" aria-label="Search the portfolio">
    <div class="pal-in">${icon('search')}<input id="pal-q" type="text" placeholder="Jump to a section, project or action…" autocomplete="off" spellcheck="false" aria-controls="pal-list" aria-autocomplete="list"></div>
    <ul id="pal-list" role="listbox" aria-label="Results"></ul>
    <div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
  </div>
</div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>

${asset(opts, 'content.js', 'js')}
${asset(opts, 'assets/js/bg.js', 'js')}
${asset(opts, 'assets/js/site.js', 'js')}${opts.extraBody || ''}
</body>
</html>
`;
  }

  // ─────────────────────────────────────────────────────────────
  function renderResume(P0, opts) {
    opts = opts || {};
    const P = norm(P0);
    const p = P.person, L = p.links;
    const pdf = safeUrl(L.resumePdf);
    const featured = P.projects.filter(x => x.featured);
    const others = P.projects.filter(x => !x.featured);
    const description = P.seo.resumeDescription || [p.name, p.title, p.tagline].filter(Boolean).join(' · ');
    const socials = [['LinkedIn', L.linkedin], ['GitHub', L.github]].concat(arr(L.other).map(o => [o.label || shortUrl(o.url), o.url])).filter(s => s[1]);
    const links = ls => ls.length ? `<p class="links">${ls.map(l => `<a href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</p>` : '';

    return `<!DOCTYPE html>
<html lang="en">
<head>
  ${renderHead(P, { title: `${p.name} · ${p.title} · Resume`, description, url: 'resume.html' })}
  ${FONTS}
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">
  ${asset(opts, 'assets/css/resume.css', 'css')}${opts.extraHead || ''}
</head>
<body>
  <nav class="back"><a href="index.html">← Interactive portfolio</a></nav>
  <main class="sheet">
    <header class="head">
      <div>
        <h1>${esc(p.name)}</h1>
        <p class="role">${esc(p.title)}${p.focus ? ' · ' + esc(p.focus) : ''}</p>
        <p class="tagline">${esc(p.tagline)}</p>
      </div>
      <ul class="contact">
        ${p.location ? `<li>${esc(p.location)}</li>` : ''}
        ${p.email ? `<li><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></li>` : ''}
        ${socials.map(([l, u]) => `<li><a href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${esc(l)} ↗</a></li>`).join('')}
      </ul>
      <div class="actions">
        ${pdf ? `<a class="btn primary" href="${esc(pdf)}" target="_blank" rel="noopener">Download PDF</a>` : ''}
        <button class="btn js-only" type="button" onclick="window.print()">Print</button>
      </div>
    </header>


    <section>
      <h2>Summary</h2>
      <p>${esc(P.summary)}</p>
      <p class="chips">${P.interests.map(i => `<span>${esc(i)}</span>`).join('')}</p>
    </section>

    <section>
      <h2>Experience</h2>
      ${P.experience.map(x => `
      <article class="item">
        <div class="item-head"><h3>${esc(x.role)} <span>· ${esc(x.org)}</span></h3><p class="meta">${[dates(x), esc(x.location)].filter(Boolean).join(' · ')}</p></div>
        <ul>${x.points.filter(Boolean).map(pt => `<li>${md(pt)}</li>`).join('')}</ul>
        ${links(x.links)}
      </article>`).join('')}
    </section>

    <section>
      <h2>Selected projects</h2>
      ${featured.map(x => `
      <article class="item proj">
        <div class="item-head"><h3>${esc(x.name)}</h3><p class="meta">${esc(x.year || '')}</p></div>
        <p class="sum">${esc(x.summary)}${x.metrics.length ? ` <b class="metric">${x.metrics.map(esc).join(' · ')}</b>` : ''}</p>
        ${x.built || x.result ? `<ul>${x.built ? `<li>${md(x.built)}</li>` : ''}${x.result ? `<li>${md(x.result)}</li>` : ''}</ul>` : ''}
        <p class="tags">${x.tags.map(t => `<span>${esc(t)}</span>`).join('')}</p>
        ${links(x.links)}
      </article>`).join('')}
      ${others.length ? `<h3 class="sub">More projects</h3>` : ''}
      <ul class="compact">
        ${others.map(x => `<li><b>${esc(x.name)}</b>${x.year ? ` <span class="meta">(${esc(x.year)})</span>` : ''}: ${esc(x.summary)}</li>`).join('')}
      </ul>
    </section>

    <section>
      <h2>Skills</h2>
      <dl class="skills">
        ${P.skills.map(g => `<div><dt>${esc(g.group)}</dt><dd>${g.items.map(esc).join(' · ')}</dd></div>`).join('')}
      </dl>
    </section>

    <section>
      <h2>Education</h2>
      ${P.education.map(e => `
      <article class="item">
        <div class="item-head"><h3>${esc(e.degree)}</h3><p class="meta">${dates(e)}</p></div>
        <p>${[e.school, e.location].filter(Boolean).map(esc).join(', ')}${e.score ? ` · <b>${esc(e.score)}</b>` : ''}</p>
      </article>`).join('')}
    </section>

    ${p.openTo ? `<footer class="foot">${T(P).statusPrefix ? esc(T(P).statusPrefix) + ' ' : ''}${esc(p.openTo)}.</footer>` : ''}
  </main>
  <script>document.documentElement.classList.add('js');</script>${opts.extraBody || ''}
</body>
</html>
`;
  }
  const T = P => P.labels;

  // content.js source for a content object (what build.js and the editor export write)
  function contentJs(P) {
    return `/*
 * Portfolio content: the single source of truth for every page.
 * Edit it in the visual editor, or by hand and then run:  node build.js
 */
const PORTFOLIO = ${JSON.stringify(P, null, 2)};

if (typeof module !== 'undefined') module.exports = PORTFOLIO;
else window.PORTFOLIO = PORTFOLIO;
`;
  }

  return { renderIndex, renderResume, renderHead, contentJs, esc, slug, safeUrl, DEFAULT_LABELS };
});
