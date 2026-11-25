#!/usr/bin/env node
/* Apprentice Pathways Explorer — static page generator
   Usage:
     node tools/build.js                          builds the site into the project folder
     SITE_URL=https://yourdomain.com node tools/build.js   adds canonical links and a correct sitemap
     node tools/build.js --preview <folder>       builds a copy for a single-page preview host

   Edit trades in js/data.js, then run this again to refresh every page. */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT_DIR = path.resolve(__dirname, '..');
const D = require(path.join(ROOT_DIR, 'js/data.js'));
const Rn = require(path.join(ROOT_DIR, 'js/render.js'));
global.TRADES = D.TRADES;
require(path.join(ROOT_DIR, 'js/scenes.js'));
const Scenes = globalThis.Scenes;

const args = process.argv.slice(2);
const previewIdx = args.indexOf('--preview');
const PREVIEW = previewIdx !== -1;
const OUT = PREVIEW ? path.resolve(args[previewIdx + 1]) : ROOT_DIR;
const SITE_JSON = path.join(__dirname, 'site.json');
const SITE_URL = (process.env.SITE_URL || (fs.existsSync(SITE_JSON) ? JSON.parse(fs.readFileSync(SITE_JSON, 'utf8')).url : '')).replace(/\/+$/, '');
const TODAY = new Date().toISOString().slice(0, 10);
const SITE_NAME = 'Apprentice Pathways Explorer';
const { esc, icon } = Rn;
// lower-case for sentences, but keep acronyms like ICT, CCTV, POS, UI/UX, DJ
const lc = (x) => String(x).split(' ').map((w) => /[A-Z]{2}/.test(w) ? w : w.toLowerCase()).join(' ');


const NAV = [
  ['index.html', 'Home', 'home', 'nav.home'], ['trades.html', 'Trades', 'trades', 'nav.trades'], ['careers.html', 'Careers', 'careers', 'nav.careers'], ['skills.html', 'Talents / Skills', 'skills', 'nav.skills'],
  ['planner.html', 'Pathway Planner', 'planner', 'nav.planner'], ['opportunities.html', 'Opportunities', 'opportunities', 'nav.opps'], ['tools.html', 'Apprentice Tools', 'tools', 'nav.tools'], ['dashboard.html', 'My Dashboard', 'dashboard', 'nav.dash']
];

function link(root, href) {
  if (PREVIEW && href === 'index.html') return root ? root : './';
  if (PREVIEW && href.indexOf('index.html#') === 0) return (root || './') + href.slice('index.html'.length);
  return root + href;
}

// Google shows about 60 letters of a title and 155 of a description, so keep to those
function shortTitle(t) {
  if (t.length > 60) t = t.replace(/ \| Apprentice Pathways( Explorer)?$/, '');
  if (t.length > 60 && t.lastIndexOf(':') >= 30) t = t.slice(0, t.lastIndexOf(':'));
  if (t.length > 60) t = t.replace(/\s*\([^)]*\)/g, '');
  if (t.length > 60) t = t.replace(/^How to learn /, 'Learn ');
  for (let n = 58; t.length > 60 && n > 30; n -= 4) t = t.replace(/…$/, '').slice(0, n).replace(/\s\S*$/, '') + '…';
  return t;
}
function shortDesc(d) {
  return d.length > 155 ? d.slice(0, 152).replace(/\s\S*$/, '').replace(/[,;:.]$/, '') + '…' : d;
}
const CREATOR = { '@type': 'Organization', name: 'ByteBusters — Yewa College, Ilaro', address: { '@type': 'PostalAddress', addressLocality: 'Ilaro', addressRegion: 'Ogun State', addressCountry: 'NG' }, parentOrganization: { '@type': 'Organization', name: "Odu'a Investment Foundation" } };

function head({ title, description, root, pathName, jsonld, noindex }) {
  title = shortTitle(title); description = shortDesc(description);
  const canonical = SITE_URL && pathName !== null ? SITE_URL + '/' + (pathName === 'index.html' ? '' : pathName) : '';
  const ogImg = SITE_URL ? SITE_URL + '/icons/og-image.png' : root + 'icons/og-image.png';
  return `<!DOCTYPE html>
<html lang="en-NG">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="claude:viewport-fit-sides" content="cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}${canonical ? `<link rel="canonical" href="${canonical}">\n<meta property="og:url" content="${canonical}">\n` : ''}<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${ogImg}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${ogImg}">
<meta name="theme-color" content="#154536">
<link rel="manifest" href="${root}manifest.webmanifest">
<link rel="icon" href="${root}icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${root}icons/icon-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;800&family=JetBrains+Mono:wght@500&family=Public+Sans:wght@400;600;700&display=swap">
<link rel="stylesheet" href="${root}css/style.css">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>\n` : ''}</head>
`;
}

function header(root, page) {
  const items = NAV.map(([href, label, key, i18n]) => `<li><a href="${link(root, href)}"${key === page ? ' aria-current="page"' : ''} data-i18n="${i18n}">${label}</a></li>`).join('');
  return `<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap header-row">
    <a class="brand" href="${link(root, 'index.html')}" aria-label="${SITE_NAME} home">
      <span class="brand-mark">${icon('hammer')}</span>
      <span>Apprentice Pathways<small>Explorer · Nigeria</small></span>
    </a>
    <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">${icon('menu')}</button>
    <nav class="site-nav" id="site-nav" aria-label="Main">
      <ul class="nav-list">${items}</ul>
    </nav>
    <label class="lang-pick" title="Language"><span class="visually-hidden" data-i18n="ui.language">Language</span>
      <select id="langSelect" aria-label="Language"><option value="en">English</option></select><small id="langStatus" aria-live="polite"></small></label>
  </div>
</header>
<p class="ai-beta" id="aiBeta" hidden role="note"></p>
`;
}

function footer(root) {
  const g = (key) => D.TRADES.filter((t) => D.groupOf(t) === key).length;
  return `<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <a class="brand" href="${link(root, 'index.html')}"><span>Apprentice Pathways<small>Explorer · Nigeria</small></span></a>
      <p>Free guides to ${D.TRADES.length} trades, careers and skills in Nigeria, with personal learning plans. Your profile and plans stay on your own device.</p>
    </div>
    <div>
      <h2 data-i18n="foot.explore">Explore</h2>
      <ul>
        <li><a href="${root}trades.html">Trades (${g('trades')})</a></li>
        <li><a href="${root}careers.html">Careers (${g('careers')})</a></li>
        <li><a href="${root}skills.html">Talents / Skills (${g('skills')})</a></li>
        <li><a href="${root}category/">All ${Object.keys(D.CATEGORIES).length} categories</a></li>
      </ul>
    </div>
    <div>
      <h2 data-i18n="foot.plan">Plan</h2>
      <ul>
        <li><a href="${root}planner.html">Pathway Finder</a></li>
        <li><a href="${root}planner.html#plan">Learning plan builder</a></li>
        <li><a href="${root}dashboard.html">My Dashboard</a></li>
      </ul>
    </div>
    <div>
      <h2 data-i18n="foot.start">Get started</h2>
      <ul>
        <li><a href="${root}opportunities.html">Programmes &amp; trade tests</a></li>
        <li><a href="${root}opportunities.html#states">Help in your state</a></li>
        <li><a href="${root}agreement.html">Apprenticeship agreement</a></li>
        <li><a href="${root}passport.html">Skill Passport</a></li>
        <li><a href="${root}card.html">Artisan profile card</a></li>
        <li><a href="${root}faq.html">Questions &amp; answers (FAQ)</a></li>
        <li><a href="${root}about.html">About / who built this</a></li>
      </ul>
    </div>
  </div>
  <div class="footer-base"><div class="wrap">© <span id="year">2026</span> ${SITE_NAME}. Training times are typical ranges; masters and centres vary. Check programme details on official websites before you apply.</div></div>
</footer>
`;
}

function scripts(root, page, extra) {
  if (page === 'tools' || page === 'dashboard') extra = `<script src="${root}js/vendor/qrcode.js"></script>\n<script src="${root}js/tools.js"></script>\n` + (extra || '');
  const pre = PREVIEW && page === 'home' ? `<script>document.body.setAttribute('data-page','home');document.body.setAttribute('data-root','');</script>\n` : '';
  return `${pre}<script src="${root}js/data.js"></script>
<script src="${root}js/render.js"></script>
<script src="${root}js/scenes.js"></script>
<script src="${root}js/config.js"></script>
<script src="${root}js/i18n.js"></script>
<script src="${root}js/app.js"></script>
${extra || ''}</body>
</html>
`;
}

function page({ file, title, description, page, root = '', main, jsonld, bodyAttrs = '', noindex }) {
  if (!jsonld && !noindex && SITE_URL) {
    const url = SITE_URL + '/' + (file === 'index.html' ? '' : file);
    const name = (main.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, title])[1].replace(/<[^>]+>/g, '').trim();
    jsonld = [{ '@context': 'https://schema.org', '@type': 'WebPage', name, url, description, inLanguage: 'en-NG', isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL + '/' }, publisher: CREATOR },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL + '/' }, { '@type': 'ListItem', position: 2, name, item: url }] }];
  }
  let html = head({ title, description, root, pathName: noindex ? null : file, jsonld, noindex }) +
    `<body data-page="${page}" data-root="${root}"${bodyAttrs}>\n` + header(root, page) + `<main id="main">\n${main}\n</main>\n` + footer(root) + scripts(root, page);
  if (PREVIEW && file === 'index.html') {
    // single-page preview hosts wrap the main file themselves: keep only the head bits and the body content
    html = html.replace(/<!DOCTYPE html>\n<html lang="en-NG">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport"[^>]*>\n/, '')
      .replace('</head>\n', '').replace(/<body[^>]*>\n/, '').replace('</body>\n</html>\n', '');
  }
  const out = path.join(OUT, file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  return file;
}

const written = [];
const byGroup = (g) => D.TRADES.filter((t) => D.groupOf(t) === g);
const sample = (id) => D.TRADES.find((t) => t.id === id);

/* ---------------- HOME ---------------- */
const shortOnes = D.TRADES.filter((t) => t.months[0] <= 1).sort((a, b) => a.title.localeCompare(b.title));
written.push(page({
  file: 'index.html', page: 'home',
  title: `${SITE_NAME}: Learn a Trade in Nigeria`,
  description: `Explore ${D.TRADES.length} trades, careers and skills in Nigeria. See training paths, years required, skills and the first step to take, then build a free personal learning plan.`,
  jsonld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: SITE_URL + '/', description: 'Apprenticeship and trade pathways in Nigeria', inLanguage: 'en-NG', publisher: CREATOR },
    { '@context': 'https://schema.org', '@type': 'WebApplication', '@id': SITE_URL + '/#app', name: SITE_NAME, url: SITE_URL + '/', description: `Free guide to ${D.TRADES.length} trades, careers and skills in Nigeria: training time, skills, certificates and the first step, with a career quiz, learning-plan builder and apprentice tools.`, applicationCategory: 'EducationalApplication', operatingSystem: 'Any', isAccessibleForFree: true, inLanguage: 'en-NG', offers: { '@type': 'Offer', price: '0', priceCurrency: 'NGN' }, creator: CREATOR }],
  main: `
  <section class="mat hero">
    <div class="wrap hero-grid">
      <div>
        <p class="eyebrow" data-i18n="hero.eyebrow">Learn it · Master it · Earn your freedom</p>
        <h1 data-i18n-html="hero.title">Find your trade. <em>Plan</em> your path.</h1>
        <p class="lead" data-i18n="hero.lead">Explore ${D.TRADES.length} trades, careers and creative skills across Nigeria. See how long training takes, the skills you will learn, and the very first step to take, then get a learning plan made for you.</p>
        <div class="search">
          <label class="search-field" for="site-search">${icon('search')}<span class="visually-hidden">Search trades</span>
            <input id="site-search" type="search" placeholder="Search: tailoring, solar, welding, baking…" data-i18n-placeholder="hero.search" autocomplete="off" aria-controls="site-search-results" aria-expanded="false">
          </label>
          <ul class="search-results" id="site-search-results" hidden></ul>
        </div>
        <div class="hero-actions">
          <a class="btn btn-primary" href="planner.html"><span data-i18n="hero.finder">Take the Pathway Finder</span> ${icon('arrow')}</a>
          <a class="btn btn-ghost" href="planner.html#plan" data-i18n="hero.plan">Build a learning plan</a>
        </div>
        <p class="hero-stats"><span><strong>${D.TRADES.length}</strong> pathways</span><span><strong>${Object.keys(D.CATEGORIES).length}</strong> categories</span><span><strong>36</strong> states + FCT</span><span><strong>Free</strong>, no sign-up</span></p>
      </div>
      <div class="stage" aria-roledescription="carousel" aria-label="Trades in action">
        <div class="stage-view" id="stage-view"></div>
        <div class="stage-progress" id="stage-progress"><span></span></div>
        <div class="stage-caption">
          <div><h2 id="stage-title">Trades in action</h2><p id="stage-meta">A new trade every 5 seconds</p></div>
          <div class="stage-controls">
            <button type="button" class="icon-btn" id="stage-prev" aria-label="Previous trade">${icon('prev')}</button>
            <button type="button" class="icon-btn" id="stage-toggle" aria-label="Pause slideshow">${icon('pause')}</button>
            <button type="button" class="icon-btn" id="stage-next" aria-label="Next trade">${icon('next')}</button>
            <a class="btn btn-primary btn-sm" id="stage-link" href="trades.html">See pathway</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="groups-title">
    <div class="wrap">
      <div class="section-head"><div><p class="eyebrow">Explore</p><h2 id="groups-title">Choose where to start</h2></div></div>
      <div class="group-grid">
        ${[['careers', 'software-dev'], ['skills', 'fashion-design'], ['trades', 'auto-mechanic']].map(([g, s]) => `
        <a class="group-card" href="${D.GROUPS[g].page}">
          <div class="media" data-scene-for="${s}"></div>
          <div class="group-body"><h3>${D.GROUPS[g].label}</h3><p>${esc(D.GROUPS[g].blurb)}</p><span class="go">See ${byGroup(g).length} pathways ${icon('arrow')}</span></div>
        </a>`).join('')}
      </div>
    </div>
  </section>

  <section class="section band" aria-labelledby="cats-title">
    <div class="wrap">
      <div class="section-head"><div><p class="eyebrow">Browse</p><h2 id="cats-title">All ${Object.keys(D.CATEGORIES).length} categories</h2></div></div>
      <div class="cat-grid">
        ${Object.keys(D.CATEGORIES).map((c) => `<a class="cat-link" href="category/${c}.html"><span>${esc(D.CATEGORIES[c].label)}</span><span class="count">${D.TRADES.filter((t) => t.cat === c).length}</span></a>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="how-title">
    <div class="wrap">
      <div class="section-head"><div><p class="eyebrow">The journey</p><h2 id="how-title">How an apprenticeship works</h2><p>Every pathway on this site follows the same five stages, from your first choice to the day your master gives you your freedom.</p></div></div>
      <ol class="steps">${D.JOURNEY.map((s) => `<li><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ol>
    </div>
  </section>

  <section class="section band" aria-labelledby="short-title">
    <div class="wrap">
      <div class="section-head"><div><p class="eyebrow">Start fast</p><h2 id="short-title">Skills you can start in about a month</h2><p>Short courses that can start bringing income quickly. Build a 1-month plan for any of them.</p></div></div>
      <div class="card-grid">${shortOnes.slice(0, 8).map((t) => Rn.cardHTML(t, '')).join('')}</div>
    </div>
  </section>

  <section class="section" aria-labelledby="plan-title">
    <div class="wrap two-col" style="align-items:center">
      <div>
        <p class="eyebrow" style="color:var(--good)">Pathway Planner</p>
        <h2 id="plan-title" class="display" style="font-size:clamp(1.9rem,4.5vw,2.8rem)">Your own learning plan, step by step</h2>
        <p class="lead" style="color:var(--muted)">Answer six quick questions and get your best-matched trades with the numbered steps to follow. Then choose how long you can train, from 1 month to 3 years, and get dated steps you can tick off as you go.</p>
        <div class="hero-actions"><a class="btn btn-dark" href="planner.html">Start the Pathway Finder</a><a class="btn btn-ghost" href="dashboard.html">Open my dashboard</a></div>
      </div>
      <ul class="tick-list panel">
        <li>${icon('check')}<span><strong>No sign-up needed.</strong> Save a profile without giving your name, phone number or email.</span></li>
        <li>${icon('check')}<span><strong>Works offline.</strong> Plans and pages you have opened stay available without data.</span></li>
        <li>${icon('check')}<span><strong>Track progress.</strong> Tick off each step and see what comes next.</span></li>
        <li>${icon('check')}<span><strong>Move devices.</strong> Copy a backup code and restore your plans on another phone.</span></li>
      </ul>
    </div>
  </section>

  <section class="section band" aria-labelledby="opp-title">
    <div class="wrap">
      <div class="section-head"><div><p class="eyebrow">Opportunities</p><h2 id="opp-title">Programmes &amp; certification</h2><p>National training programmes, trade tests and certificates that help apprentices get recognised.</p></div><a class="btn btn-ghost" href="opportunities.html">See all opportunities ${icon('arrow')}</a></div>
      <div class="opp-grid">${D.OPPORTUNITIES.slice(0, 3).map(oppCard).join('')}</div>
    </div>
  </section>`
}));

function oppCard(o) {
  return `<article class="opp"><p class="by">${esc(o.by)}</p><h3>${esc(o.name)}</h3><dl><div><dt>What it is</dt><dd>${esc(o.what)}</dd></div><div><dt>What you get</dt><dd>${esc(o.gets)}</dd></div><div><dt>Who can apply</dt><dd>${esc(o.who)}</dd></div></dl><a class="btn-text" href="${o.url}" target="_blank" rel="noopener">Official website ${icon('arrow')}</a></article>`;
}

/* ---------------- GROUP DIRECTORIES ---------------- */
for (const g of ['trades', 'careers', 'skills']) {
  const list = byGroup(g).sort((a, b) => a.title.localeCompare(b.title));
  const cats = Object.keys(D.CATEGORIES).filter((c) => D.CATEGORIES[c].group === g);
  const label = D.GROUPS[g].label;
  written.push(page({
    file: D.GROUPS[g].page, page: g,
    title: `${label} in Nigeria: ${list.length} apprenticeship pathways | ${SITE_NAME}`,
    description: `${D.GROUPS[g].blurb} Compare ${list.length} ${lc(label)} pathways in Nigeria by training time, start-up cost and skills.`,
    jsonld: { '@context': 'https://schema.org', '@type': 'ItemList', name: `${label} pathways in Nigeria`, numberOfItems: list.length, itemListElement: list.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.title, url: SITE_URL ? `${SITE_URL}/trade/${t.id}.html` : `trade/${t.id}.html` })) },
    main: `
  <section class="mat page-head">
    <div class="wrap">
      <p class="crumbs"><a href="${link('', 'index.html')}">Home</a><span>/</span><span>${label}</span></p>
      <h1>${label}</h1>
      <p class="lead">${esc(D.GROUPS[g].blurb)} ${list.length} pathways, each with its training path, skills, years required and first step.</p>
    </div>
  </section>
  <section class="section">
    <div class="wrap">
      <div class="toolbar">
        <div class="toolbar-row">
          <label class="search-field" for="dir-search">${icon('search')}<span class="visually-hidden">Search ${label}</span><input id="dir-search" type="search" placeholder="Search ${lc(label)}" autocomplete="off"></label>
          <label class="visually-hidden" for="f-length">Training length</label>
          <select class="select" id="f-length"><option value="0">Any training length</option><option value="1">Start in 1 month</option><option value="3">Up to 3 months</option><option value="12">Up to 1 year</option><option value="24">Up to 2 years</option></select>
          <label class="visually-hidden" for="f-cost">Start-up cost</label>
          <select class="select" id="f-cost"><option value="0">Any start-up cost</option><option value="1">Low cost only</option><option value="2">Low or medium</option></select>
          <label class="visually-hidden" for="f-sort">Sort</label>
          <select class="select" id="f-sort"><option value="az">Sort: A–Z</option><option value="short">Sort: shortest training</option><option value="cost">Sort: lowest cost</option></select>
        </div>
        <div class="chips" role="group" aria-label="Filter by category">
          <button type="button" class="chip" data-filter-cat="all" aria-pressed="true">All</button>
          ${cats.map((c) => `<button type="button" class="chip" data-filter-cat="${c}" aria-pressed="false">${esc(D.CATEGORIES[c].label)}</button>`).join('\n          ')}
        </div>
        <div class="toolbar-row" style="justify-content:space-between"><p class="result-count" id="result-count" aria-live="polite">Showing ${list.length} of ${list.length} pathways</p><button type="button" class="btn-text" id="dir-reset">Clear filters</button></div>
      </div>
      <div class="card-grid" id="card-grid">${list.map((t) => Rn.cardHTML(t, '')).join('\n')}</div>
      <p class="empty-state" id="dir-empty" hidden>No pathways match those filters. Try “Clear filters”.</p>
    </div>
  </section>`
  }));
}

/* ---------------- AEO helpers: quick answers and FAQs ---------------- */
function whereToLearn(t) {
  const prog = t.cat === 'digital' || t.cat === 'creative' ? '3MTT (for selected tech skills)' : 'the ITF Skill-Up Artisans (SUPA) programme and the federal TVET initiative';
  return `Most people learn under a master (oga) in a workshop, at a state or church/mosque skills acquisition centre, or at a government technical college.${t.hubs ? ' Known clusters: ' + t.hubs + '.' : ''} National programmes such as ${prog} also train and certify people; confirm details on the official .gov.ng website.`;
}
function tradeFAQ(t) {
  const cat = D.CATEGORIES[t.cat], yrs = D.durationLabel(t.months), name = lc(t.title);
  return [
    [`How long does it take to learn ${name} in Nigeria?`, `Training usually takes ${yrs}. The path: ${t.path.join(', then ')}.`],
    [`How do I start learning ${name}?`, t.first],
    [`What skills will I learn in ${name}?`, `${t.skills.join(', ')}.`],
    [`What certificate do I need for ${name}?`, cat.route],
    [`How much does it cost to start ${name}?`, `${D.costLabel(t.cost)} compared with other trades. We do not list exact prices because they change often: ask two or three masters, compare, and agree the training fee in writing before you start.`],
    [`Where can I learn ${name} in Nigeria?`, whereToLearn(t)]
  ];
}
const faqHTML = (faq) => `<div class="faq">${faq.map(([q, a]) => `<details class="faq-item"><summary><h3>${esc(q)}</h3></summary><p>${esc(a)}</p></details>`).join('')}</div>`;
const faqLD = (faq) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const PUBLISHER = { '@type': 'EducationalOrganization', name: 'ByteBusters Coding Club, Yewa College, Ilaro', parentOrganization: { '@type': 'Organization', name: "Odu'a Investment Foundation" } };

/* ---------------- TRADE PAGES ---------------- */
for (const t of D.TRADES) {
  const cat = D.CATEGORIES[t.cat], grp = D.GROUPS[cat.group];
  const related = D.TRADES.filter((x) => x.cat === t.cat && x.id !== t.id).slice(0, 4);
  const yrs = D.durationLabel(t.months);
  written.push(page({
    file: `trade/${t.id}.html`, page: cat.group, root: '../', bodyAttrs: ` data-trade="${t.id}"`,
    title: (`How to learn ${t.title} in Nigeria: years, skills & first step | Apprentice Pathways`).length <= 90 ? `How to learn ${t.title} in Nigeria: years, skills & first step | Apprentice Pathways` : `How to learn ${t.title} in Nigeria | Apprentice Pathways`,
    description: (`Learn ${lc(t.title)} in Nigeria in ${yrs}. ${t.summary}`).length <= 160 ? `Learn ${lc(t.title)} in Nigeria in ${yrs}. ${t.summary}` : `Learn ${lc(t.title)} in Nigeria in ${yrs}: skills, steps, certificates and your first step.`,
    jsonld: [
      faqLD(tradeFAQ(t)),
      { '@context': 'https://schema.org', '@type': 'Article', headline: `How to learn ${t.title} in Nigeria`, inLanguage: 'en-NG', dateModified: TODAY, author: PUBLISHER, publisher: PUBLISHER, ...(SITE_URL ? { mainEntityOfPage: `${SITE_URL}/trade/${t.id}.html`, image: `${SITE_URL}/icons/og-image.png` } : {}) },
      { '@context': 'https://schema.org', '@type': 'Occupation', name: t.title, description: t.summary, skills: t.skills.join(', '), occupationalCategory: cat.label, occupationLocation: { '@type': 'Country', name: 'Nigeria' }, educationRequirements: `Apprenticeship or vocational training, typically ${yrs}. ${cat.route}` },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL ? SITE_URL + '/' : undefined }, { '@type': 'ListItem', position: 2, name: grp.label, item: SITE_URL ? `${SITE_URL}/${grp.page}` : undefined }, { '@type': 'ListItem', position: 3, name: t.title }] }
    ],
    main: `
  <section class="mat page-head">
    <div class="wrap">
      <p class="crumbs"><a href="${link('../', 'index.html')}">Home</a><span>/</span><a href="../${grp.page}">${grp.label}</a><span>/</span><a href="../${grp.page}#cat-${t.cat}">${esc(cat.label)}</a></p>
      <h1>${esc(t.title)}</h1>
      <p class="lead">${esc(t.summary)}</p>
      <p class="answer-box"><b data-i18n="trade.quick">Quick answer</b>: to learn <strong>${esc(lc(t.title))}</strong> in Nigeria, train for about <strong>${esc(yrs)}</strong> under a master or at a skills centre. ${esc(t.first)}</p>
    </div>
  </section>
  <section class="section">
    <div class="wrap trade-grid">
      <figure class="trade-figure" style="margin:0">
        <div class="media">${Scenes.render(t)}</div>
        <div class="facts">
          <div class="fact"><span>${icon('clock')} <span data-i18n="trade.years">Years required</span></span><strong>${esc(yrs)}</strong></div>
          <div class="fact"><span>Category</span><strong>${esc(cat.label)}</strong></div>
          <div class="fact"><span>${icon('wallet')} Start-up cost</span><strong>${Rn.COST_SHORT[t.cost]}</strong></div>
          <div class="fact"><span>Work setting</span><strong>${{ indoor: 'Indoors', outdoor: 'Outdoors / on site', mixed: 'Indoors and on site' }[t.setting]}</strong></div>
        </div>
      </figure>
      <div class="trade-body">
        <div class="first-step"><p class="eyebrow">${icon('flag')} <span data-i18n="trade.first">Your first step</span></p><p>${esc(t.first)}</p></div>
        <div><h2 data-i18n="trade.summary">Summary of the work</h2><p class="summary">${esc(t.summary)}</p>${t.hubs ? `<p class="note" style="margin-top:8px">${icon('map')} Known clusters: ${esc(t.hubs)}.</p>` : ''}</div>
        <div><h2 data-i18n="trade.skills">Skills training</h2><ul class="skill-list">${t.skills.map((s) => `<li>${icon('check')}<span>${esc(s)}</span></li>`).join('')}</ul></div>
        <div><h2 data-i18n="trade.path">Training path, step by step</h2>${Rn.pathHTML(t)}</div>
        <div><h2>${icon('award')} <span data-i18n="trade.cert">Certification</span></h2><p>${esc(cat.route)}</p></div>
        <div><h2 data-i18n="trade.faq">Questions people ask</h2>${faqHTML(tradeFAQ(t))}</div>
        <div class="row-actions">
          <a class="btn btn-primary" href="../planner.html#t-${t.id}"><span data-i18n="trade.buildPlan">Build my learning plan</span> ${icon('arrow')}</a>
          <a class="btn btn-ghost" href="../agreement.html?trade=${t.id}">Make a fair agreement with a master</a>
          <a class="btn btn-ghost" href="../passport.html?trade=${t.id}">Start my Skill Passport</a>
          <button type="button" class="btn btn-ghost" data-ask-trade="${t.id}">${icon('chat')} <span data-i18n="trade.ask">Ask the AI Trainer about this trade</span></button>
          <button type="button" class="btn btn-ghost" data-save="${t.id}">${icon('bookmark')} Save this trade</button>
          <button type="button" class="btn btn-ghost" id="share-link">${icon('copy')} Copy link</button>
        </div>
        <label class="visually-hidden" for="share-box">Link to this page</label><input class="select" id="share-box" hidden readonly>
      </div>
    </div>
  </section>
  ${related.length ? `<section class="section band" aria-labelledby="rel-title">
    <div class="wrap">
      <div class="section-head"><div><p class="eyebrow">Related</p><h2 id="rel-title">More in ${esc(cat.label)}</h2></div></div>
      <div class="card-grid">${related.map((r) => Rn.cardHTML(r, '../')).join('')}</div>
    </div>
  </section>` : ''}`
  }));
}

/* ---------------- CATEGORY PAGES (SEO + AEO) ---------------- */
for (const c of Object.keys(D.CATEGORIES)) {
  const cat = D.CATEGORIES[c], grp = D.GROUPS[cat.group];
  const list = D.TRADES.filter((t) => t.cat === c).sort((a, b) => a.months[0] - b.months[0] || a.title.localeCompare(b.title));
  if (!list.length) continue;
  const shortest = list[0], cheapest = list.slice().sort((a, b) => a.cost - b.cost || a.months[0] - b.months[0])[0];
  const minM = Math.min(...list.map((t) => t.months[0])), maxM = Math.max(...list.map((t) => t.months[1]));
  const label = cat.label;
  const faq = [
    [`Which ${lc(label)} skill is quickest to learn?`, `${shortest.title}: about ${D.durationLabel(shortest.months)}.`],
    [`Which ${lc(label)} skill is cheapest to start?`, `${cheapest.title} (${D.costLabel(cheapest.cost).toLowerCase()}).`],
    [`How long does ${lc(label)} training take in Nigeria?`, `Between ${D.durationLabel([minM, minM])} and ${D.durationLabel([maxM, maxM])}, depending on the trade.`],
    [`What certificates are there for ${lc(label)}?`, cat.route]
  ];
  written.push(page({
    file: `category/${c}.html`, page: cat.group, root: '../',
    title: `${label} skills in Nigeria: ${list.length} pathways compared | Apprentice Pathways`,
    description: `Compare ${list.length} ${lc(label)} pathways in Nigeria by training time, start-up cost and certificates, from ${lc(shortest.title)} to ${lc(list[list.length - 1].title)}.`.slice(0, 160),
    jsonld: [faqLD(faq), { '@context': 'https://schema.org', '@type': 'ItemList', name: `${label} pathways in Nigeria`, numberOfItems: list.length, itemListElement: list.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.title, url: SITE_URL ? `${SITE_URL}/trade/${t.id}.html` : `../trade/${t.id}.html` })) }],
    main: `
  <section class="mat page-head">
    <div class="wrap">
      <p class="crumbs"><a href="${link('../', 'index.html')}">Home</a><span>/</span><a href="../category/">Categories</a><span>/</span><span>${esc(label)}</span></p>
      <h1>${esc(label)}</h1>
      <p class="answer-box"><b data-i18n="trade.quick">Quick answer</b>: there are <strong>${list.length}</strong> ${esc(lc(label))} pathways here. The quickest is <strong>${esc(shortest.title)}</strong> (${esc(D.durationLabel(shortest.months))}); the cheapest to start is <strong>${esc(cheapest.title)}</strong>. ${esc(cat.route)}</p>
    </div>
  </section>
  <section class="section">
    <div class="wrap">
      <div class="card-grid">${list.map((t) => Rn.cardHTML(t, '../')).join('')}</div>
      <div style="margin-top:32px;max-width:820px"><h2 data-i18n="trade.faq">Questions people ask</h2>${faqHTML(faq)}</div>
      <p class="note" style="margin-top:20px">Part of <a href="../${grp.page}">${grp.label}</a>. Written by the ByteBusters Coding Club, Yewa College, Ilaro. Updated ${TODAY}.</p>
    </div>
  </section>`
  }));
}
written.push(page({
  file: 'category/index.html', page: 'trades', root: '../',
  title: `All ${Object.keys(D.CATEGORIES).length} trade and skill categories in Nigeria | Apprentice Pathways`,
  description: `Browse ${D.TRADES.length} apprenticeship pathways in Nigeria by category: building, electrical, auto, fashion, beauty, digital, food, agriculture and more.`,
  main: `
  <section class="mat page-head"><div class="wrap">
    <p class="crumbs"><a href="${link('../', 'index.html')}">Home</a><span>/</span><span>Categories</span></p>
    <h1>All categories</h1>
    <p class="answer-box"><b data-i18n="trade.quick">Quick answer</b>: Nigeria has trades for every interest. Pick a category to compare its pathways by training time and start-up cost.</p>
  </div></section>
  <section class="section"><div class="wrap"><div class="cat-grid">${Object.keys(D.CATEGORIES).map((c) => `<a class="cat-link" href="${c}.html"><span>${esc(D.CATEGORIES[c].label)}</span><span class="count">${D.TRADES.filter((t) => t.cat === c).length}</span></a>`).join('')}</div></div></section>`
}));

/* ---------------- PLANNER ---------------- */
written.push(page({
  file: 'planner.html', page: 'planner',
  title: `Pathway Planner: career quiz & personal learning plan | ${SITE_NAME}`,
  description: 'Take a free career quiz to find the trades that suit you in Nigeria, then build a personal step-by-step learning plan from 1 month to 3 years.',
  main: `
  <section class="mat page-head">
    <div class="wrap">
      <p class="crumbs"><a href="${link('', 'index.html')}">Home</a><span>/</span><span>Pathway Planner</span></p>
      <h1>Plan your path</h1>
      <p class="lead">Find the trades that suit you, then turn your choice into a dated plan with numbered steps you can tick off.</p>
    </div>
  </section>
  <section class="section">
    <div class="wrap">
      <div class="tabs" role="tablist" aria-label="Planner tools">
        <button type="button" class="tab" role="tab" id="tab-quiz" data-tab="quiz" aria-controls="panel-quiz" aria-selected="true">1. Pathway Finder quiz</button>
        <button type="button" class="tab" role="tab" id="tab-plan" data-tab="plan" aria-controls="panel-plan" aria-selected="false" tabindex="-1">2. Learning plan builder</button>
      </div>
      <div id="panel-quiz" role="tabpanel" aria-labelledby="tab-quiz">
        <div class="quiz panel" id="quiz-body"><p class="note">Loading the quiz…</p></div>
        <div id="quiz-results" hidden></div>
      </div>
      <div id="panel-plan" role="tabpanel" aria-labelledby="tab-plan" hidden>
        <form class="panel" id="plan-form" novalidate>
          <h2>Build a learning plan</h2>
          <div class="form-grid">
            <div class="field full"><label for="p-trade">Trade or course</label><select id="p-trade"><option value="">Choose a trade or course</option></select><span class="hint" id="p-trade-hint"></span></div>
            <div class="field"><label for="p-months">How long can you train?</label>
              <select id="p-months"><option value="typical">The typical time for this trade</option><option value="1">1 month</option><option value="3">3 months</option><option value="6">6 months</option><option value="12">1 year</option><option value="24">2 years</option><option value="36">3 years</option></select></div>
            <div class="field"><label for="p-hours">Hours of practice per training day</label>
              <select id="p-hours"><option value="2">About 2 hours (part-time)</option><option value="4">About 4 hours</option><option value="6" selected>About 6 hours</option><option value="8">About 8 hours (full-time)</option></select></div>
            <div class="field"><label for="p-start">Start date</label><input type="date" id="p-start"></div>
          </div>
          <p class="err" id="plan-err" role="alert"></p>
          <div class="row-actions"><button type="submit" class="btn btn-dark">Create my plan</button><span class="note">Nothing is sent anywhere. Plans are saved on this device.</span></div>
        </form>
        <div id="plan-out" style="margin-top:24px" hidden></div>
      </div>
    </div>
  </section>`
}));

/* ---------------- OPPORTUNITIES ---------------- */
written.push(page({
  file: 'opportunities.html', page: 'opportunities',
  title: `Apprenticeship programmes & trade tests in Nigeria`,
  description: 'National apprenticeship and skills programmes in Nigeria (SUPA, TVET, 3MTT, NDE), trade tests, NABTEB and NSQ certificates, and where to get help in every state and the FCT.',
  main: `
  <section class="mat page-head">
    <div class="wrap">
      <p class="crumbs"><a href="${link('', 'index.html')}">Home</a><span>/</span><span>Opportunities</span></p>
      <h1>Opportunities</h1>
      <p class="lead">Programmes, certificates and local help for apprentices in all 36 states and the FCT.</p>
    </div>
  </section>
  <section class="section">
    <div class="wrap">
      <div class="section-head"><div><p class="eyebrow">National</p><h2>Programmes &amp; certificates</h2></div></div>
      <p class="callout" style="margin-bottom:20px"><strong>Check before you apply.</strong> Intakes, stipends and rules change often. Confirm details on the official website (addresses end in .gov.ng). Government programmes do not ask you to pay agents to apply. Information last checked: October 2026.</p>
      <div class="opp-grid">${D.OPPORTUNITIES.map(oppCard).join('')}</div>
    </div>
  </section>
  <section class="section band" id="states" aria-labelledby="states-title">
    <div class="wrap two-col">
      <div>
        <p class="eyebrow" style="color:var(--good)">Local help</p>
        <h2 id="states-title" class="display" style="font-size:clamp(1.9rem,4.5vw,2.6rem)">Find help in your state</h2>
        <p class="note" style="margin-top:8px">Choose your state to see where to ask about apprenticeships, and any trade clusters near you.</p>
        <div class="field" style="margin-top:16px;max-width:360px"><label for="state-select">Your state</label><select id="state-select"><option value="">Choose a state</option></select></div>
      </div>
      <div id="state-result" class="state-result" aria-live="polite"></div>
    </div>
  </section>
  <section class="section" aria-labelledby="routes-title">
    <div class="wrap two-col">
      <div>
        <p class="eyebrow" style="color:var(--good)">Traditional routes</p>
        <h2 id="routes-title" class="display" style="font-size:clamp(1.9rem,4.5vw,2.6rem)">Learning under a master</h2>
        <ul class="tick-list" style="margin-top:16px">
          <li>${icon('check')}<span><strong>Master apprenticeship.</strong> Most Nigerian artisans learn under a master (oga) in a workshop, then receive their “freedom” when they are ready to work alone.</span></li>
          <li>${icon('check')}<span><strong>Igba Boi (Igbo apprenticeship system).</strong> An apprentice serves a business owner for an agreed period and is then set up with capital or stock to start their own business.</span></li>
          <li>${icon('check')}<span><strong>Skills acquisition centres.</strong> State and local governments, churches, mosques and NGOs run centres with short practical courses.</span></li>
          <li>${icon('check')}<span><strong>Technical colleges.</strong> Government technical colleges teach trades and prepare students for NABTEB exams.</span></li>
        </ul>
      </div>
      <div class="panel" id="agreement">
        <h2>Apprenticeship agreement checklist</h2>
        <p class="note" style="margin-bottom:12px">Agree these in writing before you start, with a parent or guarantor present.</p>
        <ul class="tick-list">
          <li>${icon('check')}<span>Names of the master, the apprentice and a guarantor</span></li>
          <li>${icon('check')}<span>Start date and length of training</span></li>
          <li>${icon('check')}<span>Training fee, how it is paid, and what happens if training ends early</span></li>
          <li>${icon('check')}<span>Working days and hours, and any feeding or transport support</span></li>
          <li>${icon('check')}<span>When you will sit a trade test or certificate exam</span></li>
          <li>${icon('check')}<span>What the freedom ceremony includes, and whether tools are given</span></li>
          <li>${icon('check')}<span>Signatures of everyone, with a copy for each person</span></li>
        </ul>
      </div>
    </div>
  </section>`
}));

/* ---------------- APPRENTICE TOOLS: agreement, passport, profile card ---------------- */
const tradeOptions = D.TRADES.slice().sort((a, b) => a.title.localeCompare(b.title)).map((t) => `<option value="${t.id}">${esc(t.title)}</option>`).join('');
const stateOptions = D.STATES.map((s) => `<option>${esc(s)}</option>`).join('');
const toolHead = (crumb, h1, answer) => `
  <section class="mat page-head">
    <div class="wrap">
      <p class="crumbs"><a href="${link('', 'index.html')}">Home</a><span>/</span><a href="tools.html" data-i18n="nav.tools">Apprentice Tools</a><span>/</span><span>${crumb}</span></p>
      <h1>${h1}</h1>
      <p class="answer-box"><b data-i18n="trade.quick">Quick answer</b>: ${answer}</p>
    </div>
  </section>`;

const AG_FAQ = [
  ['Do I need a written apprenticeship agreement in Nigeria?', 'Many apprenticeships are agreed by word of mouth, which causes problems about the length of training, fees and the freedom ceremony. A simple written agreement, signed by the master, the apprentice and a guardian or witness, protects everyone.'],
  ['What should an apprenticeship agreement include?', 'Names of the master, apprentice and guardian; the trade; start date and length; days and hours; the fee and what happens if training ends early; feeding or transport support; the trade test plan; what the freedom ceremony costs and who pays; what the apprentice receives at freedom; and how disagreements will be settled.'],
  ['How long should an apprenticeship last?', 'It depends on the trade. Each trade page shows the typical time, for example welding about 2 to 3 years. Our fairness check warns you if an agreement is much longer than usual.'],
  ['Is this agreement a legal document?', 'It is a clear written record that people sign in front of witnesses. It is not legal advice. For large sums of money or disputes, talk to a lawyer, the trade association or a community leader.']
];
written.push(page({
  file: 'ask-a-master.html', page: 'tools',
  title: `10 questions to ask a master before an apprenticeship`,
  description: 'A free printable card: the 10 questions every young person in Nigeria should ask a master before joining a workshop, with what a good answer sounds like.',
  jsonld: [{ '@type': 'HowTo', name: 'How to choose a master for an apprenticeship in Nigeria', step: [{"@type": "HowToStep", "name": "How long will my training last?", "text": "Ask for the number of months or years. Compare it with the usual time on the trade page. If it is much longer, ask why."}, {"@type": "HowToStep", "name": "What will I pay, and when?", "text": "Ask for the full fee, what it covers, and whether you can pay in parts. Ask what happens to the money if training stops early."}, {"@type": "HowToStep", "name": "What days and hours will I work?", "text": "A fair workshop gives you rest days and time for church, mosque or school. Write the hours down."}, {"@type": "HowToStep", "name": "What exactly will I learn, and in what order?", "text": "Ask the master to list the skills. Tick them off in your Skill Passport as you learn each one."}, {"@type": "HowToStep", "name": "Who will teach me: you or a senior apprentice?", "text": "Both are normal. You should still get time with the master on the hard skills."}, {"@type": "HowToStep", "name": "Which safety gear will I use, and who provides it?", "text": "Goggles, gloves, boots or a mask, depending on the trade. No gear means real danger. Do not start without it."}, {"@type": "HowToStep", "name": "Will you help me take a trade test or NSQ certificate?", "text": "A certificate lets you prove your skill anywhere in Nigeria. Ask when you can sit for it."}, {"@type": "HowToStep", "name": "What does the freedom ceremony cost?", "text": "Ask now, not at the end. Agree the amount and put it in the written agreement."}, {"@type": "HowToStep", "name": "Can I speak to someone you trained before?", "text": "A good master is proud of past apprentices. Talk to one and ask how they were treated."}, {"@type": "HowToStep", "name": "Will we sign a written agreement with a witness?", "text": "Use the free Apprenticeship Agreement tool. Your parent or guardian should sign too."}] }],
  main: toolHead('Ask a Master', 'Ask a Master: 10 questions before you join', 'before you agree to learn a trade, ask the master these 10 questions and write down the answers. A good master answers them gladly. Print the card or save it on your phone and take it with you.') + `
  <section class="section"><div class="wrap" style="max-width:820px">
    <p class="aq-actions"><button class="btn" type="button" onclick="window.print()">🖨️ Print the card</button> <button class="btn btn-ghost" type="button" id="aq-share">📣 Send to a friend</button> <a class="btn btn-ghost" href="agreement.html">📝 Write the agreement</a></p>
    <div class="aq-card" id="aq-card"><div class="aq-top"><b>ASK A MASTER</b><span>10 questions before I join a workshop</span></div>
      <ol class="aq-list"><li><b>How long will my training last?</b><span>Ask for the number of months or years. Compare it with the usual time on the trade page. If it is much longer, ask why.</span><i class="aq-box" aria-hidden="true"></i></li><li><b>What will I pay, and when?</b><span>Ask for the full fee, what it covers, and whether you can pay in parts. Ask what happens to the money if training stops early.</span><i class="aq-box" aria-hidden="true"></i></li><li><b>What days and hours will I work?</b><span>A fair workshop gives you rest days and time for church, mosque or school. Write the hours down.</span><i class="aq-box" aria-hidden="true"></i></li><li><b>What exactly will I learn, and in what order?</b><span>Ask the master to list the skills. Tick them off in your Skill Passport as you learn each one.</span><i class="aq-box" aria-hidden="true"></i></li><li><b>Who will teach me: you or a senior apprentice?</b><span>Both are normal. You should still get time with the master on the hard skills.</span><i class="aq-box" aria-hidden="true"></i></li><li><b>Which safety gear will I use, and who provides it?</b><span>Goggles, gloves, boots or a mask, depending on the trade. No gear means real danger. Do not start without it.</span><i class="aq-box" aria-hidden="true"></i></li><li><b>Will you help me take a trade test or NSQ certificate?</b><span>A certificate lets you prove your skill anywhere in Nigeria. Ask when you can sit for it.</span><i class="aq-box" aria-hidden="true"></i></li><li><b>What does the freedom ceremony cost?</b><span>Ask now, not at the end. Agree the amount and put it in the written agreement.</span><i class="aq-box" aria-hidden="true"></i></li><li><b>Can I speak to someone you trained before?</b><span>A good master is proud of past apprentices. Talk to one and ask how they were treated.</span><i class="aq-box" aria-hidden="true"></i></li><li><b>Will we sign a written agreement with a witness?</b><span>Use the free Apprenticeship Agreement tool. Your parent or guardian should sign too.</span><i class="aq-box" aria-hidden="true"></i></li></ol>
      <p class="aq-foot">Tick each box when you have a clear answer. Fewer than 7 ticks? Visit another workshop before you decide. · Apprentice Pathways, Yewa College ByteBusters</p></div>
    <p class="note" style="margin-top:14px">Take a parent, guardian or older relative with you. This card is a guide, not legal advice.</p>
  </div></section>
  <style>.aq-actions{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:16px}.aq-card{background:#fff;color:#1c1917;border:3px solid #1c1917;border-radius:18px;overflow:hidden}.aq-top{background:#1c1917;color:#fff;padding:14px 18px;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline}.aq-top b{font-size:1.4rem;letter-spacing:.06em}
  .aq-list{margin:0;padding:6px 18px 6px 44px}.aq-list li{position:relative;padding:11px 44px 11px 0;border-bottom:1px dashed #cfc8bd}.aq-list li:last-child{border:0}.aq-list b{display:block;font-size:1.05rem}.aq-list span{display:block;color:#57534e;font-size:.93rem}
  .aq-box{position:absolute;right:0;top:14px;width:26px;height:26px;border:2.5px solid #1c1917;border-radius:6px;cursor:pointer}.aq-box.on{background:#16a34a;border-color:#16a34a}.aq-box.on::after{content:"✓";color:#fff;font-weight:900;position:absolute;inset:0;display:grid;place-items:center;font-style:normal}
  .aq-foot{margin:0;padding:10px 18px;background:#f5f1ea;font-size:.85rem;color:#44403c}
  @media print{header,footer,.page-head,.aq-actions,.note,nav{display:none!important}.aq-card{border-width:2px}.section{padding:0!important}}</style>
  <script>(function(){var k="ape-askmaster",on=[];try{on=JSON.parse(localStorage.getItem(k)||"[]")}catch(e){}
  document.querySelectorAll(".aq-box").forEach(function(b,i){if(on.indexOf(i)>-1)b.classList.add("on");b.addEventListener("click",function(){b.classList.toggle("on");on=[];document.querySelectorAll(".aq-box").forEach(function(x,j){if(x.classList.contains("on"))on.push(j)});try{localStorage.setItem(k,JSON.stringify(on))}catch(e){}})});
  document.getElementById("aq-share").onclick=function(){var t="10 questions to ask a master before you start an apprenticeship: "+location.href;if(navigator.share)navigator.share({text:t}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){document.getElementById("aq-share").textContent="Copied ✓"})};})();</script>`
}));

written.push(page({
  file: 'tools.html', page: 'tools',
  title: `Apprentice tools: agreement, skill passport & profile card | Apprentice Pathways`,
  description: 'Free tools for Nigerian apprentices: a fair apprenticeship agreement, a Skill Passport confirmed by your master, and a WhatsApp profile card.',
  main: toolHead('Overview', 'Apprentice Tools', 'four free tools that protect apprentices and help artisans find customers. Everything is saved on your own phone.') + `
  <section class="section"><div class="wrap tool-grid">
    <a class="tool-card" href="agreement.html"><span class="tool-num">A</span><h2 data-i18n="tools.agTitle">Apprenticeship Agreement</h2><p data-i18n="tools.agLead">Write a fair agreement with your master before you start: length, fee, hours and freedom terms. Our fairness check warns you about unfair terms.</p><span class="go"><span data-i18n="tools.open">Open</span> ${icon('arrow')}</span></a>
    <a class="tool-card" href="passport.html"><span class="tool-num">B</span><h2 data-i18n="tools.ppTitle">Skill Passport</h2><p data-i18n="tools.ppLead">Tick off every skill as you learn it. Your master confirms with a PIN. Share a signed link as proof for customers, SUPA screening or a trade test.</p><span class="go"><span data-i18n="tools.open">Open</span> ${icon('arrow')}</span></a>
    <a class="tool-card" href="card.html"><span class="tool-num">C</span><h2 data-i18n="tools.cdTitle">Artisan Profile Card</h2><p data-i18n="tools.cdLead">Make a WhatsApp-ready business card and a mini web page with your skills, area and a QR code.</p><span class="go"><span data-i18n="tools.open">Open</span> ${icon('arrow')}</span></a>
    <a class="tool-card" href="ask-a-master.html"><span class="tool-num">D</span><h2>Ask a Master</h2><p>The 10 questions to ask before you join a workshop, on a card you can print or keep on your phone.</p><span class="tool-go">Open the card →</span></a>
  </div></section>`
}));

written.push(page({
  file: 'agreement.html', page: 'tools',
  title: `Free apprenticeship agreement template for Nigeria`,
  description: 'Write a fair apprenticeship agreement in Nigeria: length, fees, hours, trade test and freedom terms, with a fairness check. Free and printable.',
  jsonld: [faqLD(AG_FAQ), { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Apprenticeship Agreement Builder', applicationCategory: 'EducationalApplication', operatingSystem: 'Any', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'NGN' }, inLanguage: 'en-NG' }],
  main: toolHead('Agreement', 'Apprenticeship Agreement Builder', 'agree the length, fee, hours and freedom terms <strong>in writing</strong> before training starts, with a guardian or witness present. Fill the form, read the fairness check, then print and sign.') + `
  <section class="section"><div class="wrap ag-layout">
    <form class="panel ag-form" id="ag-form" novalidate>
      <fieldset><legend>1. The people</legend><div class="form-grid">
        <div class="field"><label for="ag-apprentice">Apprentice's name</label><input id="ag-apprentice" maxlength="60" autocomplete="off"></div>
        <div class="field"><label class="check"><input type="checkbox" id="ag-under18"> The apprentice is under 18</label></div>
        <div class="field"><label for="ag-guardian">Parent, guardian or witness</label><input id="ag-guardian" maxlength="60" autocomplete="off"></div>
        <div class="field"><label for="ag-relation">Relationship to apprentice</label><input id="ag-relation" maxlength="30" placeholder="e.g. Mother, Uncle"></div>
        <div class="field"><label for="ag-master">Master's name</label><input id="ag-master" maxlength="60" autocomplete="off"></div>
        <div class="field"><label for="ag-business">Workshop or business name</label><input id="ag-business" maxlength="60"></div>
        <div class="field"><label for="ag-address">Town or area</label><input id="ag-address" maxlength="80" placeholder="e.g. Ilaro"></div>
        <div class="field"><label for="ag-state">State</label><select id="ag-state"><option value="">Choose</option>${stateOptions}</select></div>
      </div></fieldset>
      <fieldset><legend>2. The training</legend><div class="form-grid">
        <div class="field full"><label for="ag-trade">Trade</label><select id="ag-trade"><option value="">Choose a trade</option>${tradeOptions}</select><span class="hint" id="ag-trade-hint"></span></div>
        <div class="field"><label for="ag-start">Start date</label><input type="date" id="ag-start"></div>
        <div class="field"><label for="ag-months">Length of training (months)</label><input type="number" id="ag-months" min="1" max="96" inputmode="numeric"></div>
        <div class="field"><label for="ag-days">Training days per week</label><select id="ag-days"><option>5</option><option selected>6</option><option>7</option></select></div>
        <div class="field"><label for="ag-hours">Hours per training day</label><input type="number" id="ag-hours" min="1" max="16" value="8" inputmode="numeric"></div>
        <div class="field"><label for="ag-test">Certificate plan</label><select id="ag-test"><option value="trade">Trade test (Grade III) before freedom</option><option value="nabteb">NABTEB Modular Trade Certificate</option><option value="programme">Through a programme (SUPA, TVET, 3MTT…)</option><option value="none">No certificate planned</option></select></div>
        <div class="field"><label for="ag-leave">Days of holiday per year</label><input type="number" id="ag-leave" min="0" max="60" value="14" inputmode="numeric"></div>
      </div></fieldset>
      <fieldset><legend>3. Money and support</legend><div class="form-grid">
        <div class="field"><label for="ag-fee">Training fee (₦, 0 if none)</label><input type="number" id="ag-fee" min="0" step="500" value="0" inputmode="numeric"></div>
        <div class="field"><label for="ag-pay">How the fee is paid</label><select id="ag-pay"><option value="once">Once, at the start</option><option value="parts">In parts during training</option><option value="none">No fee</option></select></div>
        <div class="field full"><label for="ag-early">If training ends early</label><select id="ag-early"><option value="part">Unused part of the fee is refunded, and the master writes down what was learnt</option><option value="letter">No refund, but the master writes a letter of what was learnt</option><option value="none">Nothing agreed</option></select></div>
        <div class="field full"><span class="label">Support the master gives</span><div class="checks">
          <label class="check"><input type="checkbox" name="ag-support" value="feeding"> Feeding</label><label class="check"><input type="checkbox" name="ag-support" value="transport"> Transport</label>
          <label class="check"><input type="checkbox" name="ag-support" value="accommodation"> Accommodation</label><label class="check"><input type="checkbox" name="ag-support" value="allowance"> Small allowance</label></div></div>
      </div></fieldset>
      <fieldset><legend>4. Freedom (settlement) and rules</legend><div class="form-grid">
        <div class="field"><label for="ag-freedom">Who pays for the freedom ceremony?</label><select id="ag-freedom"><option value="none">No ceremony costs</option><option value="master">The master</option><option value="shared">Shared between both</option><option value="apprentice">The apprentice's family</option><option value="unclear">Not agreed yet</option></select></div>
        <div class="field"><label for="ag-dispute">If there is a disagreement</label><select id="ag-dispute"><option value="family">Family meeting with the guardian</option><option value="association">The local trade association</option><option value="community">A community or religious leader</option></select></div>
        <div class="field full"><span class="label">At freedom, the apprentice receives</span><div class="checks">
          <label class="check"><input type="checkbox" name="ag-settle" value="letter" checked> A letter of completion</label><label class="check"><input type="checkbox" name="ag-settle" value="tools"> Starter tools</label>
          <label class="check"><input type="checkbox" name="ag-settle" value="capital"> Capital or stock (Igba Boi style)</label><label class="check"><input type="checkbox" name="ag-settle" value="passport"> A confirmed Skill Passport</label></div></div>
        <div class="field full"><label class="check"><input type="checkbox" id="ag-errands" checked> No house chores or personal errands unrelated to the trade during training hours</label></div>
        <div class="field full"><label class="check"><input type="checkbox" id="ag-safety" checked> The master provides safety gear and never leaves the apprentice alone with dangerous machines</label></div>
      </div></fieldset>
      <div class="row-actions"><button type="button" class="btn btn-ghost" id="ag-save">${icon('bookmark')} Save draft</button><span class="note">Saved on this phone only.</span></div>
    </form>
    <div class="ag-side">
      <div class="panel ag-check" id="ag-check" aria-live="polite"></div>
      <div class="ag-actions">
        <button type="button" class="btn btn-primary" id="ag-print">Print or save as PDF</button>
        <button type="button" class="btn btn-ghost" id="ag-copy">${icon('copy')} Copy text</button>
        <button type="button" class="btn btn-ghost" id="ag-translate"><span data-i18n="tools.agTranslate">Translate to my language</span></button>
      </div>
      <p class="note" id="ag-trmsg" aria-live="polite"></p>
      <article class="ag-doc" id="ag-doc"></article>
    </div>
  </div></section>
  <section class="section band"><div class="wrap" style="max-width:860px"><h2 data-i18n="trade.faq">Questions people ask</h2>${faqHTML(AG_FAQ)}
    <p class="note" style="margin-top:16px">This builder writes a clear record for people to sign in front of witnesses. It is not legal advice. Names stay on your phone: when you translate, only the template text is sent, never the names.</p></div></section>`
}));

const PP_FAQ = [
  ['What is a Skill Passport?', 'A digital logbook of the skills you have learnt in your trade. You tick a skill when you can do it alone, and your master confirms it with a PIN. You can share a signed link or QR code.'],
  ['Is a Skill Passport a certificate?', 'No. It is a record of practice confirmed by your master. Official certificates come from the trade test (Grade III, II, I), NABTEB or national programmes. A passport helps you prepare and shows customers and screeners what you can do.'],
  ['How do people know my passport is real?', 'When you share it, our server signs the link. If anyone changes it, the page shows "changed after signing". Only skills your master confirmed with the PIN show as confirmed.']
];
written.push(page({
  file: 'passport.html', page: 'tools',
  title: `Skill Passport: apprentice logbook confirmed by your master`,
  description: 'Track every skill you learn as an apprentice. Your master confirms each one with a PIN; share a signed link or QR code with customers or examiners.',
  jsonld: [faqLD(PP_FAQ)],
  main: toolHead('Skill Passport', 'Skill Passport', 'a logbook of your trade skills. Tick a skill when you can do it alone; your master confirms it with a PIN. Share a signed link as proof of practice.') + `
  <section class="section"><div class="wrap" id="pp-app"><p class="note">Loading your passport…</p></div></section>
  <section class="section band"><div class="wrap" style="max-width:860px"><h2 data-i18n="trade.faq">Questions people ask</h2>${faqHTML(PP_FAQ)}</div></section>
  <template id="pp-start-tpl">
    <form class="panel pp-start" id="pp-start" novalidate>
      <h2>Start a passport</h2>
      <div class="form-grid">
        <div class="field full"><label for="pp-trade">Your trade</label><select id="pp-trade"><option value="">Choose a trade</option>${tradeOptions}</select></div>
        <div class="field"><label for="pp-name">Your name or nickname</label><input id="pp-name" maxlength="40"></div>
        <div class="field"><label for="pp-master">Master or workshop</label><input id="pp-master" maxlength="60"></div>
        <div class="field"><label for="pp-place">Town</label><input id="pp-place" maxlength="60"></div>
        <div class="field"><label for="pp-since">Training since</label><input type="month" id="pp-since"></div>
      </div>
      <p class="err" id="pp-err" role="alert"></p>
      <button type="submit" class="btn btn-dark">Create my passport</button>
    </form>
  </template>`
}));

const CD_FAQ = [
  ['How do I advertise my skills as an artisan in Nigeria?', 'Make a clear card with your trade, skills, area and WhatsApp number; post it on your WhatsApp status and in community groups; ask happy customers to share it. A Skill Passport link builds extra trust.'],
  ['Is my phone number safe?', 'Your card is made on your phone. Your number is only in the card image and link that you choose to share. Do not add a number you do not want customers to call.']
];
written.push(page({
  file: 'card.html', page: 'tools',
  title: `Free artisan business card & profile page maker (WhatsApp) | Apprentice Pathways`,
  description: 'Make a free WhatsApp business card and mini profile page for your trade in Nigeria: skills, area, contact and a QR code, with your Skill Passport badge.',
  jsonld: [faqLD(CD_FAQ)],
  main: toolHead('Profile Card', 'Artisan Profile Card', 'make a picture card for your WhatsApp status and a mini web page with your skills, area and a QR code. Customers tap to chat with you.') + `
  <section class="section"><div class="wrap cd-layout" id="cd-app">
    <form class="panel cd-form" id="cd-form" novalidate>
      <div class="form-grid">
        <div class="field"><label for="cd-business">Business name</label><input id="cd-business" maxlength="40" placeholder="e.g. Tunde Welding Works"></div>
        <div class="field"><label for="cd-name">Your name</label><input id="cd-name" maxlength="40"></div>
        <div class="field full"><label for="cd-trade">Trade</label><select id="cd-trade"><option value="">Choose a trade</option>${tradeOptions}</select></div>
        <div class="field full"><span class="label">Skills to show (pick up to 4)</span><div class="chips" id="cd-skills"></div></div>
        <div class="field"><label for="cd-years">Years of experience</label><input type="number" id="cd-years" min="0" max="60" inputmode="numeric"></div>
        <div class="field"><label for="cd-area">Area / town</label><input id="cd-area" maxlength="40" placeholder="e.g. Ilaro"></div>
        <div class="field"><label for="cd-state">State</label><select id="cd-state"><option value="">Choose</option>${stateOptions}</select></div>
        <div class="field"><label for="cd-phone">WhatsApp number <span class="note">(optional)</span></label><input id="cd-phone" type="tel" maxlength="16" placeholder="e.g. 0803 000 0000" inputmode="tel"></div>
        <div class="field full"><label for="cd-tagline">Short promise to customers</label><input id="cd-tagline" maxlength="70" placeholder="e.g. Strong gates, fair prices, on time"></div>
        <div class="field full"><label class="check"><input type="checkbox" id="cd-passport"> Show my Skill Passport badge</label></div>
        <div class="field full"><label class="photo-lock" aria-disabled="true">${icon('award')} Add photos of your work <em class="soon">Coming soon</em><input type="file" id="cd-photos" accept="image/*" multiple disabled></label></div>
      </div>
      <div class="row-actions"><button type="button" class="btn btn-primary" id="cd-download">Download card for WhatsApp</button><button type="button" class="btn btn-ghost" id="cd-link">${icon('copy')} Copy my page link</button></div>
      <p class="note" id="cd-msg" aria-live="polite"></p>
    </form>
    <div class="cd-preview-wrap"><div class="cd-preview" id="cd-preview" aria-live="polite"></div></div>
  </div>
  <div class="wrap" id="cd-public" hidden></div></section>
  <section class="section band"><div class="wrap" style="max-width:860px"><h2 data-i18n="trade.faq">Questions people ask</h2>${faqHTML(CD_FAQ)}</div></section>`
}));

/* ---------------- DASHBOARD ---------------- */
written.push(page({
  file: 'dashboard.html', page: 'dashboard',
  title: `My Dashboard | ${SITE_NAME}`,
  description: 'Your saved trades, learning plans and progress. Stored privately on your own device.',
  noindex: true,
  main: `
  <section class="mat page-head">
    <div class="wrap">
      <p class="crumbs"><a href="${link('', 'index.html')}">Home</a><span>/</span><span>My Dashboard</span></p>
      <h1>My Dashboard</h1>
      <p class="lead">Your profile, plans and progress. Everything is stored on this device only. No name, phone number or email needed.</p>
    </div>
  </section>
  <section class="section" id="dash">
    <div class="wrap dash-grid">
      <div class="dash-side">
        <div class="panel">
          <div class="profile-top"><div class="avatar" id="pf-avatar">A</div><div><strong id="pf-name">Guest apprentice</strong><span class="profile-id" id="pf-id"></span></div></div>
          <form id="profile-form" novalidate>
            <div class="form-grid" style="grid-template-columns:minmax(0,1fr)">
              <div class="field"><label for="pf-nick">Nickname <span class="note">(optional)</span></label><input id="pf-nick" type="text" maxlength="30" autocomplete="nickname" placeholder="Any name you like"><span class="err" id="pf-err"></span></div>
              <div class="field"><span class="label">Avatar colour</span><div class="swatches" id="pf-swatches"></div></div>
              <div class="field"><label for="pf-state">State <span class="note">(optional)</span></label><select id="pf-state"><option value="">Prefer not to say</option></select></div>
              <div class="field"><label for="pf-goal">Main goal <span class="note">(optional)</span></label><select id="pf-goal"><option value="">Not sure yet</option><option value="business">Own my shop or business</option><option value="job">Get a paid job</option><option value="freelance">Freelance or remote work</option></select></div>
              <div class="field"><span class="label">Interests <span class="note">(optional)</span></span><div class="chips" id="pf-ints"></div></div>
            </div>
            <div class="row-actions" style="margin-top:16px"><button type="submit" class="btn btn-dark">Save profile</button></div>
          </form>
        </div>
        <div class="panel">
          <h2>Move to another device</h2>
          <p class="note">Make a backup code, then paste it on your new phone or computer to restore your profile and plans.</p>
          <div class="row-actions" style="margin-top:12px"><button type="button" class="btn btn-ghost" id="bk-make">${icon('copy')} Copy backup code</button></div>
          <label class="visually-hidden" for="bk-code">Your backup code</label><textarea class="select" id="bk-code" rows="3" readonly hidden style="width:100%;margin-top:10px;padding:10px"></textarea>
          <div class="field" style="margin-top:14px"><label for="bk-input">Restore from a backup code</label><textarea id="bk-input" rows="3" placeholder="Paste your backup code here"></textarea><span class="err" id="bk-err" role="alert"></span></div>
          <button type="button" class="btn btn-ghost" id="bk-restore">Restore</button>
        </div>
        <div class="panel">
          <h2>Your data</h2>
          <p class="note">Clear your profile, saved trades and plans from this device.</p>
          <div class="confirm"><button type="button" class="btn btn-danger" id="clear-all">${icon('trash')} Clear my data</button></div>
          <div class="confirm" id="clear-confirm" hidden><span>Delete everything on this device?</span><button type="button" class="btn btn-danger btn-sm" id="clear-yes">Yes, delete</button><button type="button" class="btn btn-ghost btn-sm" id="clear-no">Cancel</button></div>
        </div>
      </div>
      <div class="dash-main">
        <div class="stats">
          <div class="stat"><strong id="st-saved">0</strong><span>Saved trades</span></div>
          <div class="stat"><strong id="st-plans">0</strong><span>Learning plans</span></div>
          <div class="stat"><strong id="st-steps">0/0</strong><span>Steps done</span></div>
        </div>
        <div class="panel" id="plans"><div class="section-head" style="margin-bottom:12px"><h2 style="margin:0">My learning plans</h2><a class="btn btn-ghost btn-sm" href="planner.html#plan">New plan</a></div><div id="dash-plans" style="display:grid;gap:12px"></div></div>
        <div class="panel"><div class="section-head" style="margin-bottom:12px"><h2 style="margin:0">My apprentice tools</h2><a class="btn btn-ghost btn-sm" href="tools.html">Open tools</a></div><div id="dash-tools"></div></div>
        <div class="panel"><h2>Saved trades</h2><div id="dash-saved"></div></div>
        <div class="two-col">
          <div class="panel"><h2>Pathway Finder</h2><div id="dash-quiz"></div></div>
          <div class="panel"><h2>Recently viewed</h2><div id="dash-recent"></div></div>
        </div>
      </div>
    </div>
  </section>`
}));

/* ---------------- FAQ (AEO) ---------------- */
const quick = D.TRADES.filter((t) => t.months[0] <= 1).map((t) => t.title).slice(0, 6);
const SITE_FAQ = [
  ['How do I choose a trade to learn in Nigeria?', 'Start with what you enjoy (working with your hands, people, machines, food, design or computers), how long you can train and how much you can spend to start. Take the free Pathway Finder quiz: it suggests trades that match your answers, then you can open each one to see the training time, skills and first step.', 'planner.html'],
  ['How long does an apprenticeship take in Nigeria?', 'It depends on the trade and the master. Short skills can take about a month, while trades such as welding, electrical installation or auto mechanics often take one to three years or more. Every trade page shows a typical range.', 'trades.html'],
  ['Which skills can I learn in about a month?', `Some short skills can start bringing in money quickly, for example ${quick.join(', ')}. You still need practice after the course to get good.`, 'index.html'],
  ['How much does it cost to learn a trade?', 'Costs differ from town to town and master to master. Some masters charge a training fee, some ask for tools or a freedom ceremony, and some government programmes are free. Ask about every cost at the start and write it down in an agreement.', 'ask-a-master.html'],
  ['What does "freedom" mean in an apprenticeship?', 'Freedom (sometimes called settlement) is when your master says you are ready to work on your own, often with a small ceremony. Agree before you start what you will receive at freedom, such as a letter of completion or starter tools.', 'agreement.html'],
  ['What is the Igba Boi apprenticeship system?', 'Igba Boi (or Igba Odibo) is a traditional Igbo business apprenticeship. A young person serves and learns from a trader or business owner for some years, and at the end the master helps set them up in their own business.', 'trades.html'],
  ['Can I get a certificate for my trade in Nigeria?', 'Yes. Trade tests are graded III, II and I, NABTEB offers Modular Trade Certificates, and the Nigerian Skills Qualification (NSQ) is overseen by the NBTE. A certificate can help you get jobs, contracts and loans.', 'opportunities.html'],
  ['Are there free government skills programmes?', `There are national programmes such as ${D.OPPORTUNITIES.slice(0, 4).map((o) => o.name + ' (' + o.by + ')').join(', ')}. Always check details on the official website. Real government programmes never ask you to pay an agent.`, 'opportunities.html'],
  ['What should I ask a master before I start?', 'Ask how long training takes, what it costs, the working hours, what you will learn each stage, whether you will take a trade test and what happens at freedom. Our "Ask a Master" card lists 10 questions you can print or keep on your phone.', 'ask-a-master.html'],
  ['Should I sign an agreement with my master?', 'Yes. A simple written agreement, signed in front of a parent, guardian or witness, protects both you and your master. Our free agreement builder helps you write one and checks that it is fair. It is not legal advice.', 'agreement.html'],
  ['Is Apprentice Pathways Explorer free? Does it save my details?', 'Yes, it is free and you do not need to sign up. Your profile, plans and progress are saved on your own phone or computer, not on our server.', 'dashboard.html'],
  ['Who built Apprentice Pathways Explorer?', "Students of the ByteBusters coding club at Yewa College, Ilaro, Ogun State, built it. ByteBusters is a programme of Odu'a Investment Foundation.", 'about.html']
];
written.push(page({
  file: 'faq.html', page: 'faq',
  title: `Apprenticeship and trade questions in Nigeria | ${SITE_NAME}`,
  description: 'Simple answers about learning a trade in Nigeria: how long it takes, costs, freedom, Igba Boi, trade tests, NABTEB and free programmes.',
  jsonld: [faqLD(SITE_FAQ), { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL + '/' }, { '@type': 'ListItem', position: 2, name: 'Questions & answers', item: SITE_URL + '/faq.html' }] }],
  main: `
  <section class="mat page-head"><div class="wrap">
    <p class="crumbs"><a href="${link('', 'index.html')}">Home</a><span>/</span><span>Questions &amp; answers</span></p>
    <h1>Questions about trades and apprenticeships</h1>
    <p class="answer-box"><b data-i18n="trade.quick">Quick answer</b>: pick a trade that fits what you enjoy, agree the length, fee and freedom terms in writing before you start, and aim for a trade test or NABTEB certificate at the end.</p>
  </div></section>
  <section class="section"><div class="wrap" style="max-width:860px">
    <div class="faq">${SITE_FAQ.map(([q, a, href]) => `<details class="faq-item" open><summary><h2 style="font-size:1.1rem;display:inline">${esc(q)}</h2></summary><p>${esc(a)} <a href="${href}">Read more</a></p></details>`).join('')}</div>
  </div></section>`
}));

/* ---------------- ABOUT ---------------- */
written.push(page({
  file: 'about.html', page: 'about',
  title: `About ${SITE_NAME} and who built it`,
  description: "Apprentice Pathways Explorer was built by students of the ByteBusters coding club at Yewa College, Ilaro, Ogun State, a programme of Odu'a Investment Foundation.",
  jsonld: [{ '@context': 'https://schema.org', '@type': 'AboutPage', name: `About ${SITE_NAME}`, url: SITE_URL + '/about.html', publisher: CREATOR },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL + '/' }, { '@type': 'ListItem', position: 2, name: 'About', item: SITE_URL + '/about.html' }] }],
  main: `
  <section class="mat page-head"><div class="wrap">
    <p class="crumbs"><a href="${link('', 'index.html')}">Home</a><span>/</span><span>About</span></p>
    <h1>About this site: who built it</h1>
    <p class="answer-box"><b>In short</b>: a free guide to trades and apprenticeships in Nigeria, made by secondary school students in the ByteBusters coding club at Yewa College, Ilaro, Ogun State. ByteBusters is run by Odu'a Investment Foundation.</p>
  </div></section>
  <section class="section"><div class="wrap" style="max-width:860px">
    <h2>Why we built it</h2>
    <p>Many young people around us want to learn a trade but do not know how long it takes, what it costs, or what to ask before joining a workshop. We wanted one free place, on any phone, that explains ${D.TRADES.length} trades, careers and skills in simple words and helps you plan your first step.</p>
    <h2>Who built it</h2>
    <p>A team of students at the Yewa College ByteBusters centre researched the trades, wrote the guides and coded the website and its tools, with guidance from the ByteBusters Centre Lead. Along the way we learned HTML, CSS, JavaScript, how to put a website online with Vercel, and how search engines read pages.</p>
    <h2>What it is, and is not</h2>
    <ul>
      <li>It is a free learning guide. Training times are typical ranges; masters, towns and centres differ.</li>
      <li>It is <b>not</b> a government agency or a training centre. Always check programme details on official websites before you apply, and never pay an agent for a government programme.</li>
      <li>Your profile and plans stay on your own device.</li>
    </ul>
    <p>Read the <a href="faq.html">questions and answers</a>, or go back to the <a href="${link('', 'index.html')}">home page</a>.</p>
  </div></section>`
}));

/* ---------------- OFFLINE & 404 ---------------- */
written.push(page({
  file: 'offline.html', page: 'offline', noindex: true,
  title: `You are offline | ${SITE_NAME}`, description: 'This page is not saved for offline use yet.',
  main: `<section class="section"><div class="wrap" style="max-width:640px"><h1 class="display" style="font-size:2.6rem">You are offline</h1><p class="lead" style="color:var(--muted)">This page has not been saved on your device yet. Pages you opened before, and your dashboard, still work.</p><div class="hero-actions"><a class="btn btn-dark" href="dashboard.html">Open my dashboard</a><a class="btn btn-ghost" href="${link('', 'index.html')}">Home</a></div></div></section>`
}));
if (!PREVIEW) {
  written.push(page({
    file: '404.html', page: 'notfound', root: '/', noindex: true,
    title: `Page not found | ${SITE_NAME}`, description: 'This page does not exist.',
    main: `<section class="section"><div class="wrap" style="max-width:640px"><h1 class="display" style="font-size:2.6rem">Page not found</h1><p class="lead" style="color:var(--muted)">The page you asked for is not here. It may have moved.</p><div class="hero-actions"><a class="btn btn-dark" href="/">Go to the home page</a><a class="btn btn-ghost" href="/trades.html">Browse trades</a></div></div></section>`
  }));
}

/* ---------------- SEO files, manifest, service worker ---------------- */
const base = SITE_URL || 'https://www.example.com';
const indexable = written.filter((f) => !['dashboard.html', 'offline.html', '404.html'].includes(f));
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<!-- ${SITE_URL ? '' : 'Replace https://www.example.com with your real domain, or rebuild with SITE_URL=https://yourdomain node tools/build.js'} -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexable.map((f) => `  <url><loc>${base}/${f === 'index.html' ? '' : f}</loc><changefreq>monthly</changefreq><lastmod>${TODAY}</lastmod><priority>${f === 'index.html' ? '1.0' : f.startsWith('trade/') ? '0.7' : '0.8'}</priority></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `# Search engines AND AI search tools are welcome: the goal is to help every young Nigerian find a trade.
User-agent: *
Allow: /
Disallow: /dashboard.html
Disallow: /api/

${['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended'].map((b) => `User-agent: ${b}\nAllow: /\nDisallow: /dashboard.html`).join('\n')}

Sitemap: ${base}/sitemap.xml
`);
fs.writeFileSync(path.join(OUT, 'llms.txt'), `# ${SITE_NAME}

> ${SITE_NAME} is a free guide to ${D.TRADES.length} trades, careers and creative skills in Nigeria, built by students of the ByteBusters Coding Club, Yewa College, Ilaro (Odu'a Investment Foundation). For each pathway it gives the training time, skills, step-by-step path, certification and the first step to take, plus a career quiz, a personal learning-plan builder and an AI Trainer in 17 Nigerian languages.

Key facts:
- Most Nigerian artisans learn under a master (oga) and receive their "freedom" when ready; the Igba Boi system sets apprentices up in business after service.
- Trade tests are graded III, II and I; NABTEB issues Modular Trade Certificates.
- National programmes (checked October 2026): ${D.OPPORTUNITIES.map((o) => o.name + ' (' + o.by + ')').join('; ')}. Government programmes never ask you to pay agents.
- Agree an apprenticeship in writing (length, fee, hours, freedom terms) with a guardian present.

## Tools
- [Pathway Finder quiz and learning plan](${base}/planner.html)
- [Programmes, trade tests and help in every state](${base}/opportunities.html)
- [Apprenticeship Agreement Builder](${base}/agreement.html): a fair written agreement between master and apprentice, with a fairness check
- [Skill Passport](${base}/passport.html): a logbook of trade skills confirmed by the master with a PIN, shareable as a signed link
- [Artisan Profile Card](${base}/card.html): a WhatsApp business card and mini profile page with a QR code

## Help and about
- [Questions and answers](${base}/faq.html): ${SITE_FAQ.length} short answers about trades and apprenticeships in Nigeria
- [About / who built this](${base}/about.html): made by ByteBusters students at Yewa College, Ilaro (Odu'a Investment Foundation)
- [Full text for AI assistants](${base}/llms-full.txt)

## Categories
${Object.keys(D.CATEGORIES).map((c) => `- [${D.CATEGORIES[c].label}](${base}/category/${c}.html)`).join('\n')}

## Pathways
${D.TRADES.map((t) => `- [How to learn ${t.title} in Nigeria](${base}/trade/${t.id}.html): ${D.durationLabel(t.months)}; ${t.summary}`).join('\n')}
`);
fs.writeFileSync(path.join(OUT, 'llms-full.txt'), fs.readFileSync(path.join(OUT, 'llms.txt'), 'utf8') + `
## About
${SITE_NAME} was built by students of the ByteBusters coding club at Yewa College, Ilaro, Ogun State, Nigeria, with guidance from the ByteBusters Centre Lead. ByteBusters is a programme of Odu'a Investment Foundation. Free to use, no sign-up; profiles and plans stay on the user's device.

## Questions and answers (also at ${base}/faq.html)
${SITE_FAQ.map(([q, a]) => `### ${q}\n${a}\n`).join('\n')}
## Every pathway in full
${D.TRADES.map((t) => `### ${t.title}\nCategory: ${D.CATEGORIES[t.cat].label}. Typical training: ${D.durationLabel(t.months)}. Start-up cost: ${D.costLabel(t.cost)}. ${t.summary}\nSkills: ${t.skills.join(', ')}.\nFirst step: ${t.first}\nGuide: ${base}/trade/${t.id}.html\n`).join('\n')}`);
fs.writeFileSync(path.join(OUT, 'manifest.webmanifest'), JSON.stringify({
  name: SITE_NAME, short_name: 'Pathways', description: 'Trades, careers and apprenticeship pathways in Nigeria, with personal learning plans.',
  start_url: './index.html', scope: './', display: 'standalone', background_color: '#f2f5f1', theme_color: '#154536', lang: 'en-NG',
  icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }, { src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }]
}, null, 2));

const assets = ['css/style.css', 'js/data.js', 'js/render.js', 'js/scenes.js', 'js/config.js', 'js/i18n.js', 'js/app.js', 'js/tools.js', 'js/vendor/qrcode.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png'];
// Core pages are saved for offline use straight away; each trade page is saved the first time it is opened.
const precache = ['./'].concat(written.filter((f) => f !== '404.html' && !f.startsWith('trade/') && !f.startsWith('category/')), assets);
const hash = crypto.createHash('sha1');
for (const f of written.concat(assets)) { const p = path.join(fs.existsSync(path.join(OUT, f)) ? OUT : ROOT_DIR, f); if (fs.existsSync(p)) hash.update(fs.readFileSync(p)); }
const version = hash.digest('hex').slice(0, 10);
fs.writeFileSync(path.join(OUT, 'sw.js'), `/* Apprentice Pathways Explorer — offline support (generated by tools/build.js) */
const CACHE = 'ape-${version}';
const PRECACHE = ${JSON.stringify(precache, null, 0)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Never cache the AI endpoint
  if (url.pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') {
    // Pages: try the network first so content stays fresh, fall back to the saved copy
    event.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('offline.html'))));
    return;
  }
  // Files and fonts: use the saved copy, refresh it in the background
  event.respondWith(caches.match(req).then((hit) => {
    const net = fetch(req).then((res) => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
`);

/* copy static assets when building a preview copy */
if (PREVIEW) {
  for (const dir of ['css', 'js', 'icons']) {
    fs.mkdirSync(path.join(OUT, dir), { recursive: true });
    for (const f of fs.readdirSync(path.join(ROOT_DIR, dir))) fs.copyFileSync(path.join(ROOT_DIR, dir, f), path.join(OUT, dir, f));
  }
}

console.log(`Built ${written.length} pages into ${OUT}${SITE_URL ? ' for ' + SITE_URL : ''} (cache ${version})`);


/* ---------- SEARCH CONSOLE CODES: put "googleVerify" / "bingVerify" in tools/site.json ---------- */
/* Added to every page that has a canonical link. Safe to run again and again. */
(function () {
  const site = JSON.parse(fs.readFileSync(path.join(__dirname, 'site.json'), 'utf8'));
  const tags = (site.googleVerify ? '\n<meta name="google-site-verification" content="' + site.googleVerify + '">' : '') +
    (site.bingVerify ? '\n<meta name="msvalidate.01" content="' + site.bingVerify + '">' : '');
  const root = path.join(__dirname, '..');
  (function walk(dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
      if (e.name.startsWith('.') || ['node_modules', 'tools', 'api'].includes(e.name)) return;
      const f = path.join(dir, e.name);
      if (e.isDirectory()) return walk(f);
      if (!e.name.endsWith('.html')) return;
      const h = fs.readFileSync(f, 'utf8');
      if (!/<link rel="canonical"/.test(h)) return;
      const next = h.replace(/\n<meta name="(google-site-verification|msvalidate\.01)"[^>]*>/g, '').replace(/(<link rel="canonical"[^>]*>)/, (m) => m + tags);
      if (next !== h) fs.writeFileSync(f, next);
    });
  })(root);
})();
