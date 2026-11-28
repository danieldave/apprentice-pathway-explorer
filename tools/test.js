#!/usr/bin/env node
/* Apprentice Pathways Explorer — checks the AI Trainer, the languages and the SEO pages.
   Run:  npm test   (no API key needed: we pretend to be OpenAI, so no money is spent) */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const D = require('../js/data.js');
let passed = 0;
const ok = (name, fn) => Promise.resolve().then(fn).then(() => { passed++; console.log('  ✓', name); });

function call(handler, { method = 'POST', body = {}, origin = 'https://apprentice-pathway-explorer.vercel.app', ip = '1.1.1.1' } = {}) {
  return new Promise((resolve) => {
    const res = { headers: {}, code: 200, setHeader(k, v) { this.headers[k] = v; },
      status(c) { this.code = c; return this; }, json(d) { resolve({ code: this.code, data: d }); }, end() { resolve({ code: this.code }); } };
    handler({ method, body, headers: { origin, host: 'apprentice-pathway-explorer.vercel.app', 'x-forwarded-for': ip } }, res);
  });
}

let aiCalls = 0, lastSystem = '';
global.fetch = async (url, opts) => {
  if (!String(url).includes('openai.com')) throw new Error('unexpected fetch ' + url);
  aiCalls++;
  const b = JSON.parse(opts.body);
  lastSystem = b.messages[0].content;
  const reply = /translate/i.test(lastSystem)
    ? Object.fromEntries(Object.keys(JSON.parse(b.messages[1].content)).map((k) => [k, 'T:' + k]))
    : { answer: 'Watch a welder for a week, then buy a mask and gloves.', trades: ['welding', 'made-up-trade'], followups: ['What tools first?'] };
  return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(reply) } }] }) };
};

(async () => {
  console.log('AI Trainer (api/ask.js)');
  delete process.env.OPENAI_API_KEY;
  const ask = require('../api/ask');
  const translate = require('../api/translate');
  await ok('without a key the trainer is switched off (503)', async () => assert.strictEqual((await call(ask, { body: { question: 'How do I learn welding?' } })).code, 503));
  process.env.OPENAI_API_KEY = 'test-key';
  await ok('finds the right trades for a question', () => {
    assert.strictEqual(ask.findTrades('How long does it take to learn welding?', '')[0].id, 'welding');
    assert.strictEqual(ask.findTrades('I want to fix phones', '')[0].id, 'phone-repair');
    assert.ok(ask.findTrades('I want to become a mechanic', '').some((t) => t.id === 'auto-mechanic'));
    assert.deepStrictEqual(ask.findTrades('How do I find a good master?', ''), [], '"master" must not match "mast"');
  });
  await ok('"what can I learn in 3 months" returns short courses', () => {
    ask.findTrades('which trade can I learn in 3 months', '').forEach((t) => assert.ok(t.months[0] <= 3, t.id));
  });
  await ok('the trade page you are reading is always included', () => assert.ok(ask.findTrades('how do I start', 'tailoring').some((t) => t.id === 'tailoring')));
  await ok('a strange website is blocked (403)', async () => assert.strictEqual((await call(ask, { origin: 'https://evil.example', body: { question: 'hi there' } })).code, 403));
  await ok('answers from OUR facts, in the chosen language, and only links real trades', async () => {
    const r = await call(ask, { body: { question: 'How long does it take to learn welding?', lang: 'ha', context: { trade: 'welding', state: 'Ogun' } } });
    assert.strictEqual(r.code, 200);
    assert.deepStrictEqual(r.data.trades, ['welding'], 'made-up trade ids are removed');
    assert.ok(lastSystem.includes('Buy a welding mask'), 'our first step is in the prompt');
    assert.ok(lastSystem.includes('Answer in Hausa'));
    assert.ok(lastSystem.includes('Ogun State'));
  });
  await ok('same question again comes from the cache', async () => {
    const before = aiCalls;
    const r = await call(ask, { body: { question: 'How long does it take to learn welding?', lang: 'ha', context: { trade: 'welding', state: 'Ogun' } } });
    assert.ok(r.data.cached); assert.strictEqual(aiCalls, before);
  });
  await ok('fair-use limit: 40 questions per hour', async () => {
    let last;
    for (let i = 0; i < 41; i++) last = await call(ask, { ip: '9.9.9.9', body: { question: 'question number ' + i } });
    assert.strictEqual(last.code, 429);
  });
  await ok('translate: built-in languages are refused, Tiv is translated', async () => {
    assert.strictEqual((await call(translate, { body: { lang: 'yo', strings: { 'nav.home': 'Home' } } })).code, 400);
    const r = await call(translate, { body: { lang: 'tiv', strings: { 'nav.home': 'Home' } } });
    assert.strictEqual(r.data.strings['nav.home'], 'T:nav.home');
  });

  await ok('translate: the agreement (doc mode) can be translated into Yoruba too', async () => {
    const r = await call(translate, { body: { lang: 'yo', doc: true, strings: { intro: 'This agreement is made on {today}.' } } });
    assert.strictEqual(r.code, 200);
  });

  console.log('Skill Passport signing (api/passport.js)');
  const passport = require('../api/passport');
  const pp = { trade: 'welding', name: 'Kunle', master: 'Mr Bayo', place: 'Ilaro', since: '2026-01', items: [{ i: 0, by: 'master', d: '2026-11-12' }, { i: 3, by: 'self', d: '2026-11-12' }] };
  await ok('without PASSPORT_SECRET signing is switched off (503)', async () => assert.strictEqual((await call(passport, { body: { action: 'sign', passport: pp } })).code, 503));
  process.env.PASSPORT_SECRET = 'test-secret-long-random';
  let sig;
  await ok('signs a passport', async () => { const r = await call(passport, { body: { action: 'sign', passport: pp } }); assert.strictEqual(r.code, 200); sig = r.data.sig; assert.ok(sig && sig.length === 22); });
  await ok('an untouched passport verifies', async () => assert.strictEqual((await call(passport, { body: { action: 'verify', passport: pp, sig } })).data.valid, true));
  await ok('adding a fake "master" skill breaks the signature', async () => {
    const fake = JSON.parse(JSON.stringify(pp)); fake.items.push({ i: 5, by: 'master', d: '2026-11-12' });
    assert.strictEqual((await call(passport, { body: { action: 'verify', passport: fake, sig } })).data.valid, false);
  });
  await ok('changing a self skill into "master" breaks the signature', async () => {
    const fake = JSON.parse(JSON.stringify(pp)); fake.items[1].by = 'master';
    assert.strictEqual((await call(passport, { body: { action: 'verify', passport: fake, sig } })).data.valid, false);
  });
  await ok('unknown trades and impossible skill numbers are rejected or dropped', () => {
    assert.strictEqual(passport.canonical({ trade: 'flying', items: [] }), null);
    assert.ok(!passport.canonical({ trade: 'welding', items: [{ i: 99, by: 'master', d: '2026-11-12' }] }).includes('"i":99'));
  });

  console.log('Languages (js/i18n.js)');
  require('../js/i18n.js');
  const I = globalThis.I18N;
  await ok('17 languages, 5 built in', () => { assert.strictEqual(I.LANGS.length, 17); assert.strictEqual(I.LANGS.filter((l) => l.how === 'hand').length, 5); });
  await ok('Hausa, Yoruba, Igbo and Pidgin have every visible word', () => {
    const keys = Object.keys(I.STRINGS.en).filter((k) => k !== 'ui.aiBeta');
    ['ha', 'yo', 'ig', 'pcm'].forEach((l) => keys.forEach((k) => assert.ok(k in I.STRINGS[l], l + ' missing ' + k)));
  });
  await ok('every data-i18n key used on the pages exists in English', () => {
    const used = new Set();
    ['index.html', 'trade/welding.html', 'category/digital.html', 'tools.html', 'agreement.html', 'js/app.js'].forEach((f) => {
      const h = fs.readFileSync(path.join(ROOT, f), 'utf8');
      [...h.matchAll(/data-i18n(?:-html|-placeholder|-label)?="([\w.]+)"/g)].forEach((m) => used.add(m[1]));
    });
    used.forEach((k) => assert.ok(I.STRINGS.en[k], 'missing ' + k));
  });

  console.log('SEO / AEO / GEO');
  const pages = ['index.html', 'trades.html', 'careers.html', 'skills.html', 'planner.html', 'opportunities.html', 'category/index.html', 'tools.html', 'agreement.html', 'passport.html', 'card.html', 'faq.html', 'about.html', 'which-trade.html', 'cost.html', 'ask-a-master.html', 'whats-new.html']
    .concat(Object.keys(D.CATEGORIES).map((c) => `category/${c}.html`), D.TRADES.map((t) => `trade/${t.id}.html`));
  await ok(`${pages.length} pages: title, description, canonical, one h1, valid JSON-LD`, () => {
    pages.forEach((f) => {
      const h = fs.readFileSync(path.join(ROOT, f), 'utf8');
      const title = ((h.match(/<title>([^<]*)<\/title>/) || [])[1] || '').replace(/&amp;/g, '&');
      assert.ok(title.replace(/&#39;|&quot;/g, 'x').length >= 10 && title.replace(/&#39;|&quot;/g, 'x').length <= 60, f + ' title ' + title.length);
      const desc = ((h.match(/<meta name="description" content="([^"]*)">/) || [])[1] || '').replace(/&amp;|&#39;|&quot;/g, 'x');
      assert.ok(desc.length >= 50 && desc.length <= 155, f + ' description ' + desc.length);
      assert.ok(/<link rel="canonical" href="https:\/\/apprentice-pathway-explorer\.vercel\.app\//.test(h), f + ' canonical');
      assert.strictEqual((h.match(/<h1[\s>]/g) || []).length, 1, f + ' one h1');
      [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].forEach((m) => JSON.parse(m[1]));
    });
  });
  await ok('the three tools have their pages, FAQ labels and the locked photo upload', () => {
    ['agreement.html', 'passport.html', 'card.html'].forEach((f) => assert.ok(fs.readFileSync(path.join(ROOT, f), 'utf8').includes('"FAQPage"'), f));
    const card = fs.readFileSync(path.join(ROOT, 'card.html'), 'utf8');
    assert.ok(/id="cd-photos"[^>]*disabled/.test(card) && card.includes('Coming soon'));
  });
  await ok('every trade and category page has a Quick answer and FAQ labels (AEO)', () => {
    pages.filter((f) => /^(trade|category)\/(?!index)/.test(f)).forEach((f) => {
      const h = fs.readFileSync(path.join(ROOT, f), 'utf8');
      assert.ok(h.includes('class="answer-box"'), f); assert.ok(h.includes('"FAQPage"'), f);
    });
  });
  await ok('sitemap, robots.txt and llms.txt are ready (GEO)', () => {
    const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
    assert.ok(!sm.includes('example.com'));
    pages.forEach((f) => assert.ok(sm.includes('/' + (f === 'index.html' ? '' : f) + '<'), 'sitemap missing ' + f));
    const rb = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
    assert.ok(rb.includes('GPTBot') && rb.includes('Disallow: /api/'));
    assert.ok(fs.readFileSync(path.join(ROOT, 'llms.txt'), 'utf8').includes(`${D.TRADES.length} trades`));
  });
  console.log('New tools: Which trade fits me?, Cost & time, Ask a Master card');
  global.durationLabel = D.durationLabel;
  const F = require('../js/fit.js');
  const C = require('../js/cost.js');
  await ok('the quiz has 10 questions and always gives 3 different, real trades with reasons', () => {
    assert.strictEqual(F.QUESTIONS.length, 10);
    for (let n = 0; n < 200; n++) {
      const ans = F.QUESTIONS.map((q) => Math.floor(Math.random() * q.a.length));
      const top = F.rank(ans, D.TRADES);
      assert.strictEqual(top.length, 3); assert.strictEqual(new Set(top.map((r) => r.t.id)).size, 3);
      top.forEach((r) => { assert.ok(fs.existsSync(path.join(ROOT, 'trade', r.t.id + '.html')), r.t.id); assert.ok(r.reasons.length, 'reasons for ' + r.t.id); });
    }
  });
  await ok('quiz answers lead to sensible trades (farming -> agric, fashion -> fashion or beauty)', () => {
    const farm = F.rank([2, 2, 2, 1, 1, 3, 0, 1, 1, 1], D.TRADES); assert.strictEqual(farm[0].t.cat, 'agric');
    const style = F.rank([1, 1, 2, 2, 0, 1, 1, 0, 0, 1], D.TRADES); assert.ok(['fashion', 'beauty', 'crafts'].includes(style[0].t.cat), style[0].t.cat);
    const quick = F.rank([0, 0, 0, 0, 1, 2, 1, 2, 0, 0], D.TRADES); quick.forEach((r) => assert.ok(r.t.months[0] <= 12, r.t.id + ' is too long for "less than 6 months"'));
  });
  await ok('the cost calculator adds up correctly and refuses nonsense', () => {
    const r = C.calc({ months: 12, fee: 5000, tools: 25000, start: 10000, monthly: 2000, freedom: 20000, test: 8000, saveMonths: 3 });
    assert.strictEqual(r.atStart, 35000); assert.strictEqual(r.everyMonth, 7000); assert.strictEqual(r.atEnd, 28000);
    assert.strictEqual(r.total, 35000 + 28000 + 7000 * 12); assert.strictEqual(r.saveEach, Math.ceil(35000 / 3)); assert.strictEqual(r.perWeek, Math.ceil(7000 * 12 / 52));
    const bad = C.calc({ months: -4, fee: 'abc', tools: '-500', start: '1e99' });
    assert.strictEqual(bad.months, 1); assert.strictEqual(bad.everyMonth, 0); assert.ok(bad.total <= 100000000);
    const st = C.stages(['a', 'b', 'c'], 12); assert.deepStrictEqual(st.map((x) => [x.from, x.to]), [[1, 4], [5, 8], [9, 12]]);
    assert.strictEqual(C.stages(['a', 'b', 'c', 'd', 'e', 'f'], 2).length, 6);
  });
  await ok('example prices are clearly labelled as examples on the cost page', () => {
    const h = fs.readFileSync(path.join(ROOT, 'cost.html'), 'utf8');
    assert.ok(h.includes('Example numbers, not facts')); assert.ok((h.match(/Example: change me/g) || []).length >= 6);
    assert.ok(fs.readFileSync(path.join(ROOT, 'trade/welding.html'), 'utf8').includes('cost.html?trade=welding'));
  });
  await ok('Ask a Master: 10 real tick buttons, a picture card and WhatsApp sharing', () => {
    const h = fs.readFileSync(path.join(ROOT, 'ask-a-master.html'), 'utf8');
    assert.strictEqual((h.match(/<button type="button" class="aq-box" aria-pressed="false" aria-label=/g) || []).length, 10);
    assert.ok(h.includes('id="aq-canvas"') && h.includes('id="aq-wa"') && h.includes('js/master-card.js'));
    assert.strictEqual((h.match(/"HowToStep"/g) || []).length, 10);
  });
  await ok("new pages are in the sitemap and the offline cache; What's new credits the team", () => {
    const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
    ['which-trade.html', 'cost.html', 'whats-new.html'].forEach((f) => assert.ok(sm.includes('/' + f + '<'), f));
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    ['which-trade.html', 'cost.html', 'whats-new.html', 'js/fit.js', 'js/cost.js', 'js/master-card.js'].forEach((f) => assert.ok(sw.includes('"' + f + '"'), 'sw ' + f));
    assert.ok(fs.readFileSync(path.join(ROOT, 'whats-new.html'), 'utf8').includes('the ByteBusters team at Yewa College'));
  });
  await ok('no API key in any website file', () => {
    ['js/app.js', 'js/config.js', 'js/i18n.js', 'js/tools.js', 'index.html'].forEach((f) => assert.ok(!/sk-[A-Za-z0-9_-]{20,}/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')), f));
  });

  console.log(`\nAll ${passed} checks passed.`);
})().catch((e) => { console.error('\n  ✗ FAILED:', e.message); process.exit(1); });
