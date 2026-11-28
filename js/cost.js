/* Apprentice Pathways Explorer — "Cost & time to learn" calculator
   You type: months of training, the monthly fee, tools and other costs.
   You get: the total, what to pay and when, a dated plan built from the
   trade's own training steps, and how much to save each week.
   The starting numbers are EXAMPLES only (marked "Example: change me"):
   prices differ from town to town and master to master. Nothing is sent
   anywhere; your numbers can be saved on this phone only.
   Works in the browser and in Node (tools/test.js uses calc()). */
(function (root) {
  'use strict';
  // Example tool money for each start-up cost level in js/data.js (1 low, 2 medium, 3 high). NOT real prices.
  var EXAMPLE_TOOLS = [0, 25000, 100000, 300000];
  var EXAMPLE_FEE = 5000;
  var MAX_MONTHS = 96, MAX_NAIRA = 100000000;

  // Whole naira only; commas and ₦ are allowed; negative or silly values become 0
  var num = function (v, max) { var n = Math.round(Number(String(v == null ? '' : v).replace(/[,\s₦]/g, ''))); return isFinite(n) && n > 0 ? Math.min(n, max) : 0; };
  var naira = function (n) { return '₦' + Math.round(n).toLocaleString('en-NG'); };
  function addMonths(d, m) { var x = new Date(d.getFullYear(), d.getMonth() + m, d.getDate()); if (x.getDate() !== d.getDate()) x.setDate(0); return x; }

  /* i = { months, fee, monthly, start: one-time at start (form/registration), tools, freedom, test, saveMonths }
     -> { months, everyMonth, atStart, atEnd, total, perWeek, saveEach } */
  function calc(i) {
    var months = Math.max(1, num(i.months, MAX_MONTHS) || 1);
    var fee = num(i.fee, MAX_NAIRA), monthly = num(i.monthly, MAX_NAIRA);
    var atStart = num(i.start, MAX_NAIRA) + num(i.tools, MAX_NAIRA);
    var atEnd = num(i.freedom, MAX_NAIRA) + num(i.test, MAX_NAIRA);
    var everyMonth = fee + monthly;
    var total = atStart + atEnd + everyMonth * months;
    var saveMonths = Math.max(1, num(i.saveMonths, 36) || 1);
    return { months: months, everyMonth: everyMonth, atStart: atStart, atEnd: atEnd, total: total,
      perWeek: Math.ceil(everyMonth * 12 / 52), saveEach: Math.ceil(atStart / saveMonths), saveMonths: saveMonths };
  }

  // Spread the trade's training steps over the months: [{ from, to, step }]
  function stages(path, months) {
    var n = path.length, out = [];
    path.forEach(function (step, k) {
      var from = Math.floor(k * months / n) + 1, to = Math.max(from, Math.floor((k + 1) * months / n));
      out.push({ from: from, to: to, step: step });
    });
    return out;
  }

  var API = { calc: calc, stages: stages, naira: naira, addMonths: addMonths, EXAMPLE_TOOLS: EXAMPLE_TOOLS, EXAMPLE_FEE: EXAMPLE_FEE };
  root.CostCalc = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

  /* ---------- the page (cost.html) ---------- */
  if (typeof document === 'undefined') return;
  var form = document.getElementById('cc-form');
  if (!form || !root.TRADES || !root.Render) return;
  var Rn = root.Render, esc = Rn.esc, ROOT = document.body.getAttribute('data-root') || '';
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'ape2:cost';
  var MONEY = ['cc-fee', 'cc-tools', 'cc-start', 'cc-monthly', 'cc-freedom', 'cc-test'];
  var byId = function (id) { return root.TRADES.filter(function (t) { return t.id === id; })[0] || null; };
  var touched = {};                    // fields the person has typed in (no longer examples)

  $('cc-trade').innerHTML = '<option value="">Choose a trade</option>' + root.TRADES.slice().sort(function (a, b) { return a.title.localeCompare(b.title); })
    .map(function (t) { return '<option value="' + t.id + '">' + esc(t.title) + '</option>'; }).join('');
  var today = new Date();
  $('cc-date').value = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');

  function badge(id) {
    var b = document.querySelector('[data-badge="' + id + '"]'); if (!b) return;
    var ex = !touched[id] && Number($(id).value) > 0;
    b.hidden = !ex;
  }
  function examplesFor(t, keepTyped) {
    if (!t) return;
    if (!keepTyped || !touched['cc-months']) $('cc-months').value = t.months[0];
    if (!keepTyped || !touched['cc-fee']) $('cc-fee').value = EXAMPLE_FEE;
    if (!keepTyped || !touched['cc-tools']) $('cc-tools').value = EXAMPLE_TOOLS[t.cost];
    $('cc-trade-hint').textContent = 'Typical training: ' + root.durationLabel(t.months) + '. Start-up cost level: ' + Rn.COST_SHORT[t.cost].toLowerCase() + '.';
    MONEY.forEach(badge);
  }
  function values() {
    return { months: $('cc-months').value, fee: $('cc-fee').value, tools: $('cc-tools').value, start: $('cc-start').value, monthly: $('cc-monthly').value,
      freedom: $('cc-freedom').value, test: $('cc-test').value, saveMonths: $('cc-save').value };
  }
  function draw() {
    var t = byId($('cc-trade').value), out = $('cc-out');
    if (!t) { out.innerHTML = '<p class="note">Choose a trade to see your plan.</p>'; return; }
    var r = calc(values());
    var start = $('cc-date').value ? new Date($('cc-date').value + 'T12:00:00') : today;
    var end = addMonths(start, r.months);
    var fmt = function (d) { return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
    var anyExample = MONEY.some(function (id) { return !touched[id] && Number($(id).value) > 0; });
    var st = stages(t.path, r.months);
    out.innerHTML =
      (anyExample ? '<p class="callout cc-warn"><strong>Some numbers are still examples.</strong> Ask the master and tool sellers near you, then type the real prices.</p>' : '') +
      '<div class="cc-total"><span>Total to learn ' + esc(t.title) + '</span><b id="cc-total">' + naira(r.total) + '</b><small>over ' + r.months + ' month' + (r.months > 1 ? 's' : '') + ' (' + fmt(start) + ' to about ' + fmt(end) + ')</small></div>' +
      '<div class="cc-split"><div><small>At the start</small><b>' + naira(r.atStart) + '</b></div><div><small>Every month</small><b>' + naira(r.everyMonth) + '</b></div><div><small>At the end</small><b>' + naira(r.atEnd) + '</b></div></div>' +
      '<h3>Your money plan</h3><ol class="cc-steps">' +
      (r.atStart ? '<li><b>Before you start:</b> ' + naira(r.atStart) + ' for tools and any registration. Saving for ' + r.saveMonths + ' month' + (r.saveMonths > 1 ? 's' : '') + '? Put aside about <b>' + naira(r.saveEach) + '</b> each month.</li>' : '') +
      (r.everyMonth ? '<li><b>Every month of training:</b> ' + naira(r.everyMonth) + '. That is about <b>' + naira(r.perWeek) + ' a week</b>.</li>' : '<li><b>Every month:</b> nothing to pay. Great!</li>') +
      (r.atEnd ? '<li><b>Near the end:</b> ' + naira(r.atEnd) + ' for freedom and the trade test. Start saving early.</li>' : '') +
      '<li><b>Ask the master</b> to write every cost in your <a href="' + ROOT + 'agreement.html?trade=' + t.id + '">apprenticeship agreement</a>.</li></ol>' +
      '<h3>Your time plan</h3><ol class="path cc-path">' + st.map(function (s) {
        return '<li><span class="cc-when">' + (s.from === s.to ? 'Month ' + s.from : 'Months ' + s.from + '–' + s.to) + '</span> ' + esc(s.step) + '</li>';
      }).join('') + '</ol>' +
      '<p class="note">Training times in our guide are typical ranges: ' + esc(root.durationLabel(t.months)) + ' for ' + esc(t.title.toLowerCase()) + '. Your master may need more or less time.</p>';
    MONEY.forEach(badge);
  }
  function shareText() {
    var t = byId($('cc-trade').value); if (!t) return '';
    var r = calc(values());
    return 'My plan to learn ' + t.title + ': ' + r.months + ' months, about ' + naira(r.total) + ' in total (' + naira(r.atStart) + ' at the start, ' + naira(r.everyMonth) + ' a month, ' + naira(r.atEnd) + ' at the end). Plan yours: ' + location.origin + location.pathname;
  }

  form.addEventListener('input', function (e) { if (e.target.id) touched[e.target.id] = true; draw(); });
  form.addEventListener('change', function (e) {
    if (e.target.id === 'cc-trade') { examplesFor(byId(e.target.value), true); }
    draw();
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); draw(); });
  $('cc-reset').addEventListener('click', function () { touched = {}; ['cc-start', 'cc-monthly', 'cc-freedom', 'cc-test'].forEach(function (id) { $(id).value = 0; }); examplesFor(byId($('cc-trade').value), false); draw(); $('cc-msg').textContent = 'Back to the example numbers.'; });
  $('cc-print').addEventListener('click', function () { window.print(); });
  $('cc-share').addEventListener('click', function () {
    var t = shareText(); if (!t) return;
    if (navigator.share) navigator.share({ text: t }).catch(function () {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
  });
  $('cc-keep').addEventListener('click', function () {
    var v = values(); v.trade = $('cc-trade').value; v.date = $('cc-date').value; v.touched = touched;
    try { localStorage.setItem(KEY, JSON.stringify(v)); $('cc-msg').textContent = 'Saved on this phone only.'; } catch (e) { $('cc-msg').textContent = 'This browser cannot save. Print the plan instead.'; }
  });

  // Start: a trade from the link (cost.html?trade=welding), else the last saved plan
  var saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
  var fromLink = new URLSearchParams(location.search).get('trade');
  if (fromLink && byId(fromLink)) { $('cc-trade').value = fromLink; examplesFor(byId(fromLink), false); }
  else if (saved && byId(saved.trade)) {
    $('cc-trade').value = saved.trade; touched = saved.touched || {};
    ['months', 'fee', 'tools', 'start', 'monthly', 'freedom', 'test'].forEach(function (k) { if (saved[k] !== undefined) $('cc-' + k).value = num(saved[k], k === 'months' ? MAX_MONTHS : MAX_NAIRA); });
    if (saved.saveMonths) $('cc-save').value = saved.saveMonths;
    if (/^\d{4}-\d{2}-\d{2}$/.test(saved.date || '')) $('cc-date').value = saved.date;
    examplesFor(byId(saved.trade), true);
  }
  draw();
})(typeof window !== 'undefined' ? window : globalThis);
