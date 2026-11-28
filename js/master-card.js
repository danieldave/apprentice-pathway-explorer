/* Apprentice Pathways Explorer — "Ask a Master" checklist + share card
   - Tick each question when the master gives a clear answer (remembered on this phone).
   - Count of ticks, with advice.
   - "Make a picture card": draws the 10 questions on a picture (PNG) to keep or send.
   - "Send on WhatsApp": the 10 questions as a text message.
   Nothing is sent anywhere unless you choose to share. */
(function () {
  'use strict';
  var KEY = 'ape-askmaster';            // same key as before, so old ticks are kept
  var boxes = Array.prototype.slice.call(document.querySelectorAll('.aq-box'));
  if (!boxes.length) return;
  var $ = function (id) { return document.getElementById(id); };
  var on = []; try { on = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { on = []; }
  var questions = Array.prototype.slice.call(document.querySelectorAll('.aq-list li b')).map(function (b) { return b.textContent; });

  function save() { try { localStorage.setItem(KEY, JSON.stringify(on)); } catch (e) { /* storage blocked */ } }
  function count() {
    var n = on.length, msg = $('aq-count');
    if (!msg) return;
    msg.textContent = n + ' of 10 ticked. ' + (n === 10 ? 'Great: every question has a clear answer.' : n >= 7 ? 'Good. Ask again about the ones without a tick.' : 'Fewer than 7? Visit another workshop before you decide.');
  }
  boxes.forEach(function (b, i) {
    var set = function (v) { b.classList.toggle('on', v); b.setAttribute('aria-pressed', v ? 'true' : 'false'); };
    set(on.indexOf(i) > -1);
    b.addEventListener('click', function () {
      var v = on.indexOf(i) === -1;
      on = on.filter(function (x) { return x !== i; }); if (v) on.push(i);
      set(v); save(); count(); draw();
    });
  });
  count();

  /* ---------- the picture card ---------- */
  function wrap(ctx, text, maxW) {
    var words = text.split(' '), lines = [], line = '';
    words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    if (line) lines.push(line); return lines;
  }
  function draw() {
    var c = $('aq-canvas'); if (!c || !c.getContext) return;
    var ctx = c.getContext('2d'), W = 1080, H = 1350, P = 64, y;
    var F = "'Public Sans', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
    var mine = $('aq-mine') && $('aq-mine').checked;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1c1917'; ctx.fillRect(0, 0, W, 200);
    ctx.fillStyle = '#f2c94c'; ctx.font = '800 76px ' + F; ctx.textBaseline = 'top'; ctx.fillText('ASK A MASTER', P, 36);
    ctx.fillStyle = '#ffffff'; ctx.font = '600 36px ' + F; ctx.fillText('10 questions before I join a workshop', P, 128);
    y = 236;
    questions.forEach(function (q, i) {
      var ticked = mine && on.indexOf(i) > -1;
      ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 5; ctx.strokeRect(W - P - 52, y + 2, 48, 48);
      if (ticked) { ctx.fillStyle = '#16a34a'; ctx.fillRect(W - P - 50, y + 4, 44, 44); ctx.fillStyle = '#fff'; ctx.font = '900 40px ' + F; ctx.fillText('✓', W - P - 42, y + 6); }
      ctx.fillStyle = '#1c1917'; ctx.font = '800 38px ' + F; ctx.fillText((i + 1) + '.', P, y + 4);
      ctx.font = '600 36px ' + F;
      var lines = wrap(ctx, q, W - P * 2 - 150).slice(0, 2);
      lines.forEach(function (l, k) { ctx.fillText(l, P + 64, y + 6 + k * 44); });
      y += Math.max(64, lines.length * 44 + 22);
      ctx.strokeStyle = '#cfc8bd'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(P, y - 10); ctx.lineTo(W - P, y - 10); ctx.stroke(); ctx.setLineDash([]);
    });
    ctx.fillStyle = '#f5f1ea'; ctx.fillRect(0, H - 190, W, 190);
    ctx.fillStyle = '#1c1917'; ctx.font = '700 32px ' + F;
    wrap(ctx, 'Tick each box when you get a clear answer. Fewer than 7 ticks? Visit another workshop first.', W - P * 2).forEach(function (l, k) { ctx.fillText(l, P, H - 170 + k * 40); });
    ctx.font = '700 30px ' + F; ctx.fillText(location.host + '/ask-a-master.html', P, H - 86);
    ctx.fillStyle = '#57534e'; ctx.font = '500 26px ' + F; ctx.fillText('Made by the ByteBusters team at Yewa College, Ilaro', P, H - 46);
  }
  function note(t) { var n = $('aq-note'); if (n) n.textContent = t; }
  function text() { return 'ASK A MASTER: 10 questions before you join a workshop\n' + questions.map(function (q, i) { return (i + 1) + '. ' + q; }).join('\n') + '\nFewer than 7 clear answers? Visit another workshop first.\n' + location.origin + '/ask-a-master.html'; }

  draw();
  if ($('aq-mine')) $('aq-mine').addEventListener('change', draw);
  if ($('aq-pic')) $('aq-pic').addEventListener('click', function () {
    $('aq-canvas').toBlob(function (blob) {
      var file = typeof File === 'function' ? new File([blob], 'ask-a-master.png', { type: 'image/png' }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], text: '10 questions to ask a master' }).catch(function () {}); return; }
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ask-a-master.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      note('Picture saved. Send it on WhatsApp or keep it in your gallery.');
    }, 'image/png');
  });
  if ($('aq-wa')) $('aq-wa').addEventListener('click', function () { window.open('https://wa.me/?text=' + encodeURIComponent(text()), '_blank', 'noopener'); });
  if ($('aq-share')) $('aq-share').addEventListener('click', function () {
    var t = text();
    if (navigator.share) navigator.share({ text: t }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { note('Copied. Paste it in WhatsApp.'); });
  });
  if ($('aq-clear')) $('aq-clear').addEventListener('click', function () { on = []; save(); boxes.forEach(function (b) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); count(); draw(); });
})();
