/* Apprentice Pathways Explorer — "Which trade fits me?" quick quiz
   10 one-tap questions -> the 3 trades that fit you best, each with the reasons.
   How the scoring works (easy to explain):
     - Every answer gives points to "tags" (fix, create, tech, food, people...).
       Each trade in js/data.js has tags, so a trade earns the points of its tags.
     - Where you want to work, how long you can train and how much you can spend
       on tools add or take away points.
     - The 3 trades with the most points win; we try to pick 3 different kinds of work.
   Nothing is sent anywhere. Works in the browser and in Node (tools/test.js). */
(function (root) {
  'use strict';

  var QUESTIONS = [
    { q: 'What would you rather do on a free Saturday?', a: [
      { label: 'Fix something that is broken', icon: '🔧', tags: { fix: 3, electric: 1 }, why: 'You like fixing things' },
      { label: 'Draw, design or decorate', icon: '🎨', tags: { create: 3, fashion: 1, media: 1 }, why: 'You are creative' },
      { label: 'Cook or sell something', icon: '🍲', tags: { food: 2, people: 2 }, why: 'You enjoy cooking and selling' },
      { label: 'Play with a phone or computer', icon: '💻', tags: { tech: 3, media: 1 }, why: 'You love phones and computers' }] },
    { q: 'Which sounds more fun?', a: [
      { label: 'Building walls, roofs or furniture', icon: '🧱', tags: { build: 3, hands: 1 }, why: 'You want to build things' },
      { label: 'Making clothes, hair or nails look great', icon: '💇', tags: { fashion: 2, beauty: 2, create: 1 }, why: 'You care about style and looks' },
      { label: 'Growing crops or raising animals', icon: '🌱', tags: { farm: 3, outdoor: 1 }, why: 'You like farming and animals' }] },
    { q: 'Do you like electricity, wires and gadgets?', a: [
      { label: 'Yes, a lot', icon: '⚡', tags: { electric: 3, tech: 1 }, why: 'You like electricity and gadgets' },
      { label: 'A little', icon: '🙂', tags: { electric: 1 } },
      { label: 'Not really', icon: '🙅', tags: { electric: -2 } }] },
    { q: 'Do engines and machines (cars, generators, motorbikes) interest you?', a: [
      { label: 'Yes!', icon: '🚗', tags: { fix: 2, hands: 1 }, why: 'Machines and engines interest you' },
      { label: 'Maybe', icon: '🤔', tags: {} },
      { label: 'No', icon: '🙅', tags: { fix: -1 } }] },
    { q: 'Do you enjoy talking to people and serving customers?', a: [
      { label: 'Yes, I love it', icon: '🗣️', tags: { people: 3 }, why: 'You are good with people' },
      { label: 'Sometimes', icon: '🙂', tags: { people: 1 } },
      { label: 'I prefer quiet work', icon: '🤫', tags: { people: -1, detail: 1 }, why: 'You like calm, focused work' }] },
    { q: 'Which school subject do you like most?', a: [
      { label: 'Maths and numbers', icon: '🔢', tags: { numbers: 3, detail: 1 }, why: 'You are good with numbers' },
      { label: 'Art and creative subjects', icon: '🖌️', tags: { create: 2, detail: 1 }, why: 'You enjoy art' },
      { label: 'Science and computers', icon: '🔬', tags: { tech: 2, electric: 1 }, why: 'You like science and computers' },
      { label: 'Agric or home economics', icon: '🌾', tags: { farm: 2, food: 2 }, why: 'You like agric or home economics' }] },
    { q: 'Do you like strong, physical work?', a: [
      { label: 'Yes, I am strong and active', icon: '💪', tags: { physical: 2 }, why: 'You enjoy active, physical work' },
      { label: 'Sometimes', icon: '🙂', tags: {} },
      { label: 'No, I prefer lighter work', icon: '🪑', tags: { physical: -3 } }] },
    { q: 'Where would you rather work?', key: 'setting', a: [
      { label: 'Indoors', icon: '🏠', value: 'indoor' },
      { label: 'Outdoors or on site', icon: '☀️', value: 'outdoor' },
      { label: 'Either is fine', icon: '👍', value: 'any' }] },
    { q: 'How long can you train before you need to earn money?', key: 'months', a: [
      { label: 'Less than 6 months', icon: '⏱️', value: 6 },
      { label: 'About 1 year', icon: '📅', value: 12 },
      { label: '2 years or more', icon: '🗓️', value: 48 }] },
    { q: 'How much can your family spend on tools and materials to start?', key: 'budget', a: [
      { label: 'Very little', icon: '🪙', value: 1 },
      { label: 'Some savings', icon: '💵', value: 2 },
      { label: 'We can invest more', icon: '💰', value: 3 }] }
  ];
  var COST = ['', 'low', 'medium', 'high'];

  function durationText(m) { return root.durationLabel ? root.durationLabel(m) : m[0] + '–' + m[1] + ' months'; }

  /* answers = array of 10 answer numbers (0, 1, 2...) -> top 3 [{ t, score, reasons }] */
  function rank(answers, trades) {
    var tagPts = {}, whyFor = {}, prefs = { setting: 'any', months: 48, budget: 3 };
    answers.forEach(function (ai, qi) {
      var q = QUESTIONS[qi], a = q && q.a[ai];
      if (!a) return;
      if (q.key) { prefs[q.key] = a.value; return; }
      Object.keys(a.tags).forEach(function (tag) {
        tagPts[tag] = (tagPts[tag] || 0) + a.tags[tag];
        if (a.why && a.tags[tag] > 0) (whyFor[tag] = whyFor[tag] || []).push(a.why);
      });
    });
    var scored = trades.map(function (t) {
      var s = 0, reasons = [];
      t.tags.forEach(function (tag) {
        s += tagPts[tag] || 0;
        (whyFor[tag] || []).forEach(function (w) { if (reasons.indexOf(w) === -1) reasons.push(w); });
      });
      if (prefs.setting === 'any' || t.setting === prefs.setting) { s += 2; if (prefs.setting !== 'any') reasons.push(prefs.setting === 'indoor' ? 'It is mostly indoor work, as you chose' : 'It is outdoor or on-site work, as you chose'); }
      else if (t.setting === 'mixed') s += 1; else s -= 1;
      if (t.months[0] <= prefs.months) { s += 2; reasons.push('Training (about ' + durationText(t.months) + ') fits the time you have'); }
      else if (t.months[0] > prefs.months * 2) s -= 3;
      if (t.cost <= prefs.budget) { s += 1; reasons.push('Start-up cost is ' + COST[t.cost] + ', within your budget'); }
      else s -= (t.cost - prefs.budget) * 2;
      return { t: t, score: s, reasons: reasons };
    }).sort(function (a, b) { return b.score - a.score || a.t.months[0] - b.t.months[0] || a.t.title.localeCompare(b.t.title); });
    // Pick 3. If a trade from a NEW kind of work scores almost as well (1 point less at most), prefer it, so you see variety
    var pool = scored.slice(), top = [];
    while (top.length < 3 && pool.length) {
      var r = pool[0];
      if (top.some(function (x) { return x.t.cat === r.t.cat; })) {
        var alt = pool.filter(function (x) { return !top.some(function (y) { return y.t.cat === x.t.cat; }); })[0];
        if (alt && alt.score >= r.score - 1) r = alt;
      }
      top.push(r); pool.splice(pool.indexOf(r), 1);
    }
    return top.slice(0, 3);
  }

  var API = { QUESTIONS: QUESTIONS, rank: rank };
  root.FitQuiz = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

  /* ---------- the page (which-trade.html) ---------- */
  if (typeof document === 'undefined') return;
  var box = document.getElementById('fit');
  if (!box || !root.TRADES || !root.Render) return;
  var Rn = root.Render, esc = Rn.esc, ROOT = document.body.getAttribute('data-root') || '';
  var step = 0, answers = [];

  function focusTitle() { var h = document.getElementById('fit-q'); if (h) h.focus(); }
  function ask() {
    var q = QUESTIONS[step], pct = Math.round(step / QUESTIONS.length * 100);
    box.innerHTML = '<div class="quiz-progress"><span>Question ' + (step + 1) + ' of ' + QUESTIONS.length + '</span><div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="' + QUESTIONS.length + '" aria-valuenow="' + step + '" aria-label="Progress"><span style="width:' + pct + '%"></span></div></div>' +
      '<fieldset class="fit-q"><legend><h2 id="fit-q" tabindex="-1">' + esc(q.q) + '</h2></legend><div class="fit-opts">' +
      q.a.map(function (a, i) { return '<button type="button" class="fit-opt" data-a="' + i + '" aria-pressed="' + (answers[step] === i) + '"><span class="fit-ico" aria-hidden="true">' + a.icon + '</span><span>' + esc(a.label) + '</span></button>'; }).join('') +
      '</div></fieldset><div class="quiz-nav"><button type="button" class="btn btn-ghost" id="fit-back"' + (step === 0 ? ' disabled' : '') + '>' + Rn.icon('back') + ' Back</button><span class="note">Tap an answer to go on</span></div>';
  }
  function results() {
    var top = rank(answers, root.TRADES);
    var share = 'My top trades from the Apprentice Pathways quiz: ' + top.map(function (r, i) { return (i + 1) + '. ' + r.t.title; }).join(', ') + '. Find yours: ' + location.href.split('#')[0];
    box.innerHTML = '<div class="fit-done"><p class="eyebrow">Your top 3</p><h2 id="fit-q" tabindex="-1">These trades could fit you</h2><p class="note">A starting point, not a final answer. Visit a workshop and talk to people who do the work before you decide.</p></div>' +
      '<div class="results">' + top.map(function (r, i) {
        var t = r.t, url = Rn.tradeUrl(t, ROOT);
        return '<article class="result"><a class="media" href="' + url + '" tabindex="-1" aria-hidden="true" data-scene-for="' + t.id + '"></a><div class="result-body">' +
          '<div class="result-top"><h3><a href="' + url + '">' + (i + 1) + '. ' + esc(t.title) + '</a></h3><span class="score">' + esc(Rn.COST_SHORT[t.cost]) + ' start-up cost</span></div>' +
          '<p class="note">' + esc(t.summary) + '</p><p class="fit-why-title"><strong>Why it fits you</strong></p><ul class="fit-why">' + r.reasons.slice(0, 4).map(function (w) { return '<li>' + Rn.icon('check') + '<span>' + esc(w) + '</span></li>'; }).join('') + '</ul>' +
          '<div class="row-actions"><a class="btn btn-primary btn-sm" href="' + url + '">See this trade</a><a class="btn btn-ghost btn-sm" href="' + ROOT + 'cost.html?trade=' + t.id + '">Cost &amp; time to learn</a></div></div></article>';
      }).join('') + '</div>' +
      '<div class="row-actions fit-end"><button type="button" class="btn btn-dark" id="fit-again">Take the quiz again</button><button type="button" class="btn btn-ghost" id="fit-share">📣 Share my results</button><a class="btn btn-ghost" href="' + ROOT + 'planner.html">Try the longer Pathway Finder</a><a class="btn btn-ghost" href="' + ROOT + 'ask-a-master.html">Questions to ask a master</a></div><p class="note" id="fit-note" aria-live="polite"></p>';
    document.getElementById('fit-again').onclick = function () { step = 0; answers = []; ask(); focusTitle(); };
    document.getElementById('fit-share').onclick = function () {
      if (navigator.share) navigator.share({ text: share }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(share).then(function () { document.getElementById('fit-note').textContent = 'Copied. Paste it in WhatsApp.'; });
      else window.open('https://wa.me/?text=' + encodeURIComponent(share), '_blank', 'noopener');
    };
    if (root.Scenes && root.Scenes.mountAll) root.Scenes.mountAll(box);   // the animated picture of each trade
    focusTitle();
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-a')) {
      answers[step] = Number(b.getAttribute('data-a'));
      if (step < QUESTIONS.length - 1) { step++; ask(); } else results();
      focusTitle();
    } else if (b.id === 'fit-back' && step > 0) { step--; ask(); focusTitle(); }
  });
  ask();
})(typeof window !== 'undefined' ? window : globalThis);
