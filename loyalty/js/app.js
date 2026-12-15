/* Rozka Repeat: try-it demo. Vanilla JS, no network, no libraries. State lives in localStorage under "rozka-try:".
   Motion: CSS + WAAPI for UI, one <canvas> for the dot field and one for particles. Transform/opacity only. */
(function () {
  'use strict';

  /* ---------------------------------------------------------------- contact (edit here) */
  var CONTACT = { wa: '918595984485', waShown: '+91 85959 84485', email: 'connect@lakshaykumar.com' };

  var KEY = 'rozka-try:state', LOGO_KEY = 'rozka-try:logo';
  var reduceMQ = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var calm = function () { return reduceMQ.matches; };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad2 = function (n) { return String(n).padStart(2, '0'); };
  var buzz = function (p) { try { var ua = navigator.userActivation; if (navigator.vibrate && !calm() && (!ua || ua.hasBeenActive)) navigator.vibrate(p); } catch (e) { /* not supported */ } };
  var timers = [];
  var later = function (fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; };
  var clearLater = function () { timers.forEach(clearTimeout); timers = []; };

  /* ---------------------------------------------------------------- colour */
  function rgb(h) { h = String(h).trim().replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join(''); return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16) || 0; }); }
  function hex(a) { return '#' + a.map(function (v) { return Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0'); }).join(''); }
  function mix(a, b, t) { var A = rgb(a), B = rgb(b); return hex(A.map(function (v, i) { return v + (B[i] - v) * t; })); }
  function lum(c) { var x = rgb(c).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * x[0] + 0.7152 * x[1] + 0.0722 * x[2]; }
  function contrast(a, b) { var la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
  function alpha(c, a) { var x = rgb(c); return 'rgba(' + x[0] + ',' + x[1] + ',' + x[2] + ',' + a + ')'; }

  /* ---------------------------------------------------------------- café looks (the café's brand, not Rozka's) */
  var FOIL = {
    gold: 'linear-gradient(118deg,#7C5E22 0%,#B8913A 26%,#EBD7A0 44%,#C29C48 56%,#8E6D2A 78%,#C7A457 100%)',
    silver: 'linear-gradient(118deg,#7E8388 0%,#B9BEC2 26%,#F3F4F5 44%,#B2B7BB 58%,#7A7F84 80%,#C2C6C9 100%)',
    copper: 'linear-gradient(118deg,#7A3E22 0%,#B86A42 26%,#F1C6A4 44%,#B5683F 58%,#7C4022 80%,#C27A50 100%)'
  };
  var FOIL_INK = { gold: 'rgba(45,32,10,.88)', silver: 'rgba(30,32,36,.86)', copper: 'rgba(60,24,8,.88)' };
  var FOIL_SPARK = { gold: ['#EBD7A0', '#C29C48'], silver: ['#F3F4F5', '#B9BEC2'], copper: ['#F1C6A4', '#B86A42'] };
  var FONTS = {
    serif: { f: "'Instrument Serif', Georgia, serif", w: 400, s: '100%', c: 'none', ls: '-0.01em', k: 1 },
    serifCaps: { f: "'Instrument Serif', Georgia, serif", w: 400, s: '100%', c: 'uppercase', ls: '0.07em', k: 0.8 },
    sansLower: { f: "'Instrument Sans', system-ui, sans-serif", w: 500, s: '100%', c: 'lowercase', ls: '-0.035em', k: 0.96 },
    sansWide: { f: "'Instrument Sans', system-ui, sans-serif", w: 500, s: '100%', c: 'uppercase', ls: '0.2em', k: 0.56 },
    condensed: { f: "'Anek Latin', system-ui, sans-serif", w: 700, s: '75%', c: 'uppercase', ls: '0.01em', k: 1.04 },
    wide: { f: "'Anek Latin', system-ui, sans-serif", w: 800, s: '125%', c: 'lowercase', ls: '-0.045em', k: 0.8 }
  };
  var THEMES = {
    espresso: { label: 'Espresso & Crema', page: '#15100D', card: '#241A14', ink: '#F1E4CC', accent: '#C49A5A', on: '#241A14', btn: '#D9B57A', btnInk: '#1A120D', pageAccent: '#D9B57A', foil: 'gold', font: 'serif',
      tex: 'repeating-radial-gradient(circle at 112% -14%, rgba(241,228,204,.055) 0 1px, transparent 1px 6px), repeating-radial-gradient(circle at -12% 118%, rgba(241,228,204,.035) 0 1px, transparent 1px 6px)', frame: 'rgba(217,181,122,.32)' },
    matcha: { label: 'Sage & Matcha', page: '#DDE4D4', card: '#B7C6A3', ink: '#1C3023', accent: '#3C5C2B', on: '#E3EBD7', btn: '#2E4A30', btnInk: '#EEF2E6', pageAccent: '#3A5A2A', foil: 'silver', font: 'sansLower',
      tex: 'radial-gradient(rgba(28,48,35,.13) 0.9px, transparent 1.25px) 0 0/8px 8px' },
    clay: { label: 'Terracotta & Clay', page: '#F0E3D4', card: '#B0502D', ink: '#FCEFE2', accent: '#3A190D', on: '#F2D3BD', btn: '#A8492A', btnInk: '#FFF5EC', pageAccent: '#97401F', foil: 'copper', font: 'condensed', subT: 0.1,
      tex: 'radial-gradient(circle at 50% 100%, transparent 8px, rgba(252,239,226,.14) 8.5px 9.6px, transparent 10px) 0 0/20px 12px' },
    oat: { label: 'Nordic Oat', page: '#E6DFD1', card: '#F7F3EB', ink: '#25241F', accent: '#3A5463', on: '#F7F3EB', btn: '#25241F', btnInk: '#F7F3EB', pageAccent: '#3A5463', foil: 'silver', font: 'sansWide',
      tex: 'repeating-linear-gradient(0deg, rgba(37,36,31,.03) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(37,36,31,.025) 0 1px, transparent 1px 4px)' },
    club: { label: 'Club Green & Brass', page: '#0D1E17', card: '#163529', ink: '#EEE4CD', accent: '#B8955A', on: '#163529', btn: '#CDAE72', btnInk: '#0D1E17', pageAccent: '#D4B97F', foil: 'gold', font: 'serifCaps',
      tex: 'repeating-linear-gradient(90deg, rgba(238,228,205,.06) 0 1px, transparent 1px 9px)', frame: 'rgba(205,174,114,.42)' },
    pop: { label: 'Tomato & Ink', page: '#F4EEE4', card: '#E2462B', ink: '#16120F', accent: '#16120F', on: '#E2462B', btn: '#16120F', btnInk: '#F4EEE4', pageAccent: '#B9361C', foil: 'silver', font: 'wide', subT: 0,
      tex: 'radial-gradient(circle, rgba(22,18,15,.14) 1.3px, transparent 1.75px) 0 0/9px 9px' }
  };
  var THEME_ORDER = ['espresso', 'matcha', 'clay', 'oat', 'club', 'pop'];

  function customTheme(c) {
    var card = /^#[0-9a-f]{6}$/i.test(c.card) ? c.card : '#2B2440', acc = /^#[0-9a-f]{6}$/i.test(c.accent) ? c.accent : '#E0B66A';
    var darkCard = lum(card) < 0.28;
    var ink = darkCard ? '#F4EFE6' : '#16130F';
    var page = darkCard ? mix(card, '#000000', 0.38) : mix(card, '#FFFFFF', 0.6);
    var pageInk = lum(page) < 0.3 ? '#F4EFE6' : '#16130F';
    var stampInk = contrast(acc, card) >= 1.6 ? acc : ink;
    return {
      label: 'Your colours', page: page, card: card, ink: ink, accent: stampInk, on: lum(stampInk) > 0.4 ? '#16130F' : '#FFFFFF',
      btn: contrast(acc, page) >= 2.2 ? acc : pageInk, btnInk: contrast(acc, page) >= 2.2 ? (lum(acc) > 0.4 ? '#16130F' : '#FFFFFF') : page,
      pageAccent: contrast(acc, page) >= 4.5 ? acc : pageInk, foil: 'gold', font: 'serif', tex: 'linear-gradient(transparent, transparent)'
    };
  }
  function resolveTheme(id, custom) {
    var t = id === 'custom' ? customTheme(custom || {}) : (THEMES[id] || THEMES.espresso);
    var F = FONTS[t.font];
    var darkCard = lum(t.card) < 0.3, pageInk = lum(t.page) < 0.3 ? '#F4EFE6' : '#16130F';
    if (id !== 'custom' && lum(t.page) < 0.3) pageInk = t.ink;
    var sub = mix(t.ink, t.card, t.subT != null ? t.subT : 0.3);
    var vars = {
      '--t-page': t.page, '--t-card': t.card, '--t-ink': t.ink, '--t-sub': sub, '--t-line': alpha(t.ink, 0.22),
      '--t-accent': t.accent, '--t-on': t.on, '--t-btn': t.btn, '--t-btn-ink': t.btnInk,
      '--t-page-ink': pageInk, '--t-page-sub': mix(pageInk, t.page, 0.28), '--t-page-line': alpha(pageInk, 0.18), '--t-page-accent': t.pageAccent,
      '--t-well': darkCard ? mix(t.card, '#000000', 0.22) : mix(t.card, '#000000', 0.07),
      '--t-foil': FOIL[t.foil], '--t-foil-ink': FOIL_INK[t.foil], '--t-tex': t.tex, '--t-grain': darkCard ? 'var(--grain)' : 'var(--grain-dark)',
      '--t-font': F.f, '--t-weight': F.w, '--t-stretch': F.s, '--t-case': F.c, '--t-ls': F.ls, '--t-scale': F.k,
      '--t-frame': t.frame ? '0.22cqw' : '0', '--t-frame-c': t.frame || 'transparent'
    };
    var style = Object.keys(vars).map(function (k) { return k + ':' + vars[k]; }).join(';') + ';';
    return { id: id, t: t, F: F, style: style, label: t.label, sparks: [t.accent, t.pageAccent, t.ink].concat(FOIL_SPARK[t.foil]) };
  }

  /* ---------------------------------------------------------------- state (works with storage blocked: plays on, just doesn't remember) */
  /* every number the guest sees changes only through a staff action at the counter (scan, mark as given) */
  var DEFAULTS = { v: 2, name: '', theme: 'espresso', custom: { card: '#2B2440', accent: '#E0B66A' }, reward: { kind: 'coffee', text: '' }, need: 8, stamps: 0, visits: 0, points: 0, bills: 0, lastBill: 0, bday: null, bdayDemo: false, bdayGiven: null, redeemed: 0, lastReward: null, scanned: false };
  var BILLS = [360, 420, 520, 640, 880];
  function pointsFor(k) { var p = 0, last = 0; for (var i = 0; i < k; i++) { last = BILLS[(i + 3) % BILLS.length]; p += Math.floor(last / 10); } return { p: p, last: last }; }
  var S, logo = null, flags = {};
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function store() { try { return window.localStorage; } catch (e) { return null; } }
  function load() {
    var ls = store();
    try { S = Object.assign(clone(DEFAULTS), JSON.parse((ls && ls.getItem(KEY)) || '{}')); } catch (e) { S = clone(DEFAULTS); }
    if (!S.reward || typeof S.reward !== 'object') S.reward = clone(DEFAULTS.reward);
    if (!S.custom || typeof S.custom !== 'object') S.custom = clone(DEFAULTS.custom);
    if (typeof S.name !== 'string') S.name = '';
    try { logo = ls && ls.getItem(LOGO_KEY); } catch (e) { logo = null; }
    S.need = Math.max(4, Math.min(12, S.need | 0 || 8));
    S.stamps = Math.max(0, Math.min(S.need, S.stamps | 0));
  }
  function save() { try { store().setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode: play on without saving */ } syncContact(); }
  function saveLogo(d) { logo = d; try { if (d) store().setItem(LOGO_KEY, d); else store().removeItem(LOGO_KEY); } catch (e) { /* too large or blocked; still shown this session */ } }
  function clearAll() {
    try { var ls = store(); Object.keys(ls).forEach(function (k) { if (k.indexOf('rozka-try:') === 0) ls.removeItem(k); }); } catch (e) { /* ignore */ }
    S = clone(DEFAULTS); logo = null; syncContact();
  }

  /* demo seeding for screenshots / sales demos: ?demo=1 | full | redeem | fresh, optional &theme=clay&name=... */
  (function seed() {
    load();
    var q = new URLSearchParams(location.search), d = q.get('demo');
    if (!d) return;
    S = clone(DEFAULTS); logo = null;
    try { store().removeItem(LOGO_KEY); } catch (e) { /* ignore */ }
    S.name = (q.get('name') || 'Juniper & Oak').slice(0, 32);
    S.theme = THEMES[q.get('theme')] || q.get('theme') === 'custom' ? q.get('theme') : 'espresso';
    var k = d === 'fresh' ? 0 : (d === 'full' || d === 'redeem' || d === 'bday') ? S.need : (+q.get('visits') || 5);
    if (k) { var pf = pointsFor(k); S.scanned = true; S.stamps = Math.min(k, S.need); S.visits = k; S.bills = k; S.points = pf.p; S.lastBill = pf.last; S.bday = { m: 2, d: 14 }; }
    if (d === 'bday') { S.stamps = 3; S.visits = 3; S.bills = 3; var pb = pointsFor(3); S.points = pb.p; S.lastBill = pb.last; S.bdayDemo = true; }
    if (q.get('reward') === 'dessert') S.reward.kind = 'dessert';
    if (q.get('intro') === '0') flags.noIntro = true;
    save();
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* ignore */ }
  })();

  /* ---------------------------------------------------------------- derived copy */
  function cafeName() { return S.name.trim() || 'Your Café'; }
  function hasName() { return !!S.name.trim(); }
  function slug() { return (S.name.trim() || 'your-cafe').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'your-cafe'; }
  function monogram(name) {
    var skip = { '&': 1, and: 1, the: 1, cafe: 1, 'café': 1, co: 1, 'co.': 1, coffee: 1, of: 1 };
    var w = name.trim().split(/\s+/).filter(function (x) { return x && !skip[x.toLowerCase()] && /[\p{L}\p{N}]/u.test(x); });
    if (!w.length) w = name.trim().split(/\s+/).filter(Boolean);
    var letters = w.slice(0, 2).map(function (x) { return Array.from(x.replace(/[^\p{L}\p{N}]/gu, ''))[0] || ''; }).join('');
    return (letters || 'R').toUpperCase();
  }
  function reward() {
    var k = S.reward.kind, txt = (S.reward.text || '').trim();
    if (k === 'dessert') return { short: 'Free dessert', goal: 'a free dessert', win: 'Dessert is on us.', sub: 'Your free dessert is ready.', item: 'dessert' };
    if (k === 'own') { var t = txt || 'Your reward'; return { short: t, goal: txt ? t.charAt(0).toLowerCase() + t.slice(1) : 'your reward', win: t + '.', sub: 'Your reward is ready.', item: 'visit' }; }
    return { short: 'Free coffee', goal: 'a free coffee', win: 'On the house.', sub: 'Your free coffee is ready.', item: 'coffee' };
  }
  function cardLine(n, N) {
    var r = reward();
    if (n >= N) return '<em>' + esc(r.short) + '</em>, unlocked.';
    if (n === N - 1) return 'One more visit to <em>' + esc(r.goal) + '</em>.';
    if (n === 0) return N + ' visits to <em>' + esc(r.goal) + '</em>.';
    return (N - n) + ' more visits to <em>' + esc(r.goal) + '</em>.';
  }
  function message() {
    var n = S.name.trim();
    return n ? 'Hi, I’m from ' + n + '. I tried Rozka Repeat and I’d like to start the no-cost trial.' : 'Hi, I tried Rozka Repeat and I’d like to start the no-cost trial.';
  }
  function waHref() { return 'https://wa.me/' + CONTACT.wa + '?text=' + encodeURIComponent(message()); }
  function mailHref() {
    var n = S.name.trim();
    return 'mailto:' + CONTACT.email + '?subject=' + encodeURIComponent('Rozka Repeat no-cost trial' + (n ? ' (' + n + ')' : '')) + '&body=' + encodeURIComponent(message());
  }
  function syncContact() {
    var w = $('#waLink'), m = $('#mailLink');
    if (w) { w.href = waHref(); w.setAttribute('aria-label', 'WhatsApp us, ' + CONTACT.waShown + ' (opens WhatsApp)'); }
    if (m) { m.href = mailHref(); m.setAttribute('aria-label', 'Email us at ' + CONTACT.email); }
    $$('[data-wa]').forEach(function (a) { a.href = waHref(); });
    $$('[data-mail]').forEach(function (a) { a.href = mailHref(); });
  }

  /* ---------------------------------------------------------------- icons (line work, no emoji) */
  var I = {
    arrow: '<svg class="arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lock: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="7" width="9" height="7" rx="1.6" fill="currentColor"/><path d="M5.5 7V5.2a2.5 2.5 0 015 0V7" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    reload: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 11-2.1-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M18 3.5v4h-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    minus: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V5M7 10l5-5 5 5M5 19h14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  /* ================================================================ MOTION ENGINE */

  /* ---- the cobalt field: rozka.work dot grid on a canvas, with a ripple of light for the opening */
  var Field = (function () {
    var cv = $('#dots'), ctx = cv && cv.getContext('2d'), W = 0, H = 0, dpr = 1, GAP = 16, R = 1.1, BASE = 0.1, raf = 0;
    function size() { if (!ctx) return; dpr = Math.min(2, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function frame(front) {
      ctx.clearRect(0, 0, W, H);
      var cx = W / 2, cy = H * 0.42, ox = cx % GAP, oy = cy % GAP, crest = [];
      ctx.fillStyle = '#fff'; ctx.globalAlpha = BASE; ctx.beginPath();
      for (var y = oy; y < H + GAP; y += GAP) for (var x = ox; x < W + GAP; x += GAP) {
        var d = front == null ? 0 : Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
        if (d > front) continue;
        var age = front == null ? 999 : front - d;
        if (age < 140) crest.push(x, y, age); else { ctx.moveTo(x + R, y); ctx.arc(x, y, R, 0, 6.2832); }
      }
      ctx.fill();
      for (var i = 0; i < crest.length; i += 3) {
        var a = crest[i + 2], k = Math.exp(-((a - 30) * (a - 30)) / 1800);
        ctx.globalAlpha = Math.min(1, BASE + k * 0.6); ctx.beginPath(); ctx.arc(crest[i], crest[i + 1], R * (1 + k * 1.2), 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    function still() { cancelAnimationFrame(raf); raf = 0; if (ctx) frame(null); }
    function ripple(speed) {
      if (!ctx || calm()) { still(); return; }
      var t0 = performance.now(), max = Math.hypot(W, H) + 160;
      cancelAnimationFrame(raf);
      (function f(t) { var front = (t - t0) * (speed || 0.75); if (front > max) { still(); return; } frame(front); raf = requestAnimationFrame(f); })(t0);
    }
    size(); still();
    var rz = 0; window.addEventListener('resize', function () { cancelAnimationFrame(rz); rz = requestAnimationFrame(function () { size(); if (!raf) still(); }); });
    return { ripple: ripple, still: still };
  })();

  /* ---- particles: one canvas, runs only while something is alive */
  var FX = (function () {
    var cv = $('#fx'), ctx = cv && cv.getContext('2d'), P = [], raf = 0, last = 0, W = 0, H = 0;
    function size() { if (!ctx) return; var d = Math.min(2, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); }
    function tick(t) {
      var dt = Math.min(0.033, (t - last) / 1000 || 0.016); last = t;
      ctx.clearRect(0, 0, W, H);
      for (var i = P.length - 1; i >= 0; i--) {
        var p = P[i]; p.age += dt;
        if (p.age >= p.life) { P.splice(i, 1); continue; }
        var k = p.age / p.life, fade = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
        if (p.kind === 'ring') {
          var rr = p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - k, 3));
          ctx.globalAlpha = (1 - k) * p.a; ctx.strokeStyle = p.c; ctx.lineWidth = p.w * (1 - k * 0.6);
          ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, 6.2832); ctx.stroke(); continue;
        }
        p.vx *= Math.pow(p.drag, dt * 60); p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.g * dt;
        if (p.wob) p.vx += Math.sin((p.age + p.ph) * 7) * p.wob * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = fade * p.a;
        if (p.kind === 'spark') {
          ctx.strokeStyle = p.c; ctx.lineWidth = p.s; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); ctx.stroke();
        } else { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1 - k * 0.4), 0, 6.2832); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      if (P.length && !document.hidden) raf = requestAnimationFrame(tick); else { raf = 0; ctx.clearRect(0, 0, W, H); P.length = 0; }
    }
    function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    function pick(a) { return a[(Math.random() * a.length) | 0]; }
    function burst(x, y, o) {
      if (!ctx || calm()) return;
      o = o || {}; var n = o.n || 14, cols = o.colors || ['#FFC02E'];
      if (o.ring !== false) P.push({ kind: 'ring', x: x, y: y, r0: o.r0 || 6, r1: o.r1 || 46, w: o.rw || 2, c: o.ringColor || cols[0], a: 0.9, age: 0, life: 0.6 });
      for (var i = 0; i < n; i++) {
        var ang = (i / n) * 6.2832 + Math.random() * 0.5, sp = (o.speed || 260) * (0.55 + Math.random() * 0.6);
        P.push({ kind: Math.random() < (o.sparkRatio == null ? 0.6 : o.sparkRatio) ? 'spark' : 'dot', x: x + Math.cos(ang) * (o.r0 || 6), y: y + Math.sin(ang) * (o.r0 || 6), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - (o.lift || 40),
          g: o.g == null ? 380 : o.g, drag: 0.9, s: (o.size || 2.2) * (0.6 + Math.random() * 0.7), c: pick(cols), a: 1, age: 0, life: (o.life || 0.75) * (0.7 + Math.random() * 0.5) });
      }
      run();
    }
    function confetti(rect, cols, n) {
      if (!ctx || calm()) return;
      for (var i = 0; i < (n || 46); i++) {
        P.push({ kind: 'dot', x: rect.left + Math.random() * rect.width, y: rect.top + rect.height * 0.3, vx: (Math.random() - 0.5) * 260, vy: -260 - Math.random() * 300,
          g: 620, drag: 0.94, wob: 120, ph: Math.random() * 6, s: 2.4 + Math.random() * 2.8, c: pick(cols), a: 0.95, age: 0, life: 1.5 + Math.random() * 0.7 });
      }
      run();
    }
    size(); window.addEventListener('resize', size);
    return { burst: burst, confetti: confetti };
  })();
  function centre(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r }; }
  function cssVar(el, name, fb) { var v = el ? getComputedStyle(el).getPropertyValue(name).trim() : ''; return v || fb; }

  /* ---- sound: off by default, tiny synthesised clicks (no audio files) */
  var Snd = (function () {
    var on = false, ac = null;
    function ctx() { if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); } if (ac.state === 'suspended') ac.resume(); return ac; }
    function tone(f, t0, dur, vol, type) {
      var a = ctx(); if (!a) return; var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (t0 || 0);
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
    }
    function thud() {
      var a = ctx(); if (!a) return; var len = Math.floor(a.sampleRate * 0.06), b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0.5;
      s.buffer = b; s.connect(f); f.connect(g); g.connect(a.destination); s.start();
    }
    var KIND = {
      stamp: function () { thud(); tone(180, 0, 0.12, 0.18, 'sine'); },
      beep: function () { tone(1568, 0, 0.09, 0.08, 'sine'); tone(2093, 0.1, 0.12, 0.07, 'sine'); },
      tick: function () { tone(1200, 0, 0.05, 0.05, 'triangle'); },
      chime: function () { tone(784, 0, 0.5, 0.09); tone(1175, 0.09, 0.6, 0.08); tone(1568, 0.18, 0.8, 0.07); },
      soft: function () { tone(660, 0, 0.2, 0.05); }
    };
    return {
      get on() { return on; },
      set: function (v) { on = !!v; if (on) ctx(); },
      play: function (k) { if (on && KIND[k]) { try { KIND[k](); } catch (e) { /* audio not available */ } } }
    };
  })();

  /* ---- numbers that count up */
  function countUp(el, from, to, dur, suffix) {
    suffix = suffix || '';
    if (calm()) { el.textContent = to + suffix; return; }
    var t0 = performance.now(); dur = dur || 900;
    (function f(t) { var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4); el.textContent = Math.round(from + (to - from) * e) + suffix; if (k < 1 && document.body.contains(el)) requestAnimationFrame(f); })(t0);
  }

  /* ---- masked word reveal for headlines */
  function splitWords(el, base) {
    if (!el || el.classList.contains('sr')) return;
    var words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(function (w, i) { return '<span class="w"><span style="--i:' + i + '">' + esc(w) + '</span></span>'; }).join(' ');
    if (base != null) el.style.setProperty('--wd', base + 'ms');
  }

  /* ---------------------------------------------------------------- the card */
  function cardHTML(o) {
    var th = o.th, N = o.N, n = Math.min(o.n, N), name = o.name, mono = monogram(name);
    var rows = N <= 6 ? 1 : 2, cols = Math.ceil(N / rows), gap = 2.4;
    var size = Math.min(rows === 1 ? 11.5 : 10.4, (86 - (cols - 1) * gap) / cols);
    var st = '';
    for (var i = 0; i < N; i++) {
      var on = i < n, last = i === N - 1, rot = ((i * 47) % 23) - 11;
      st += '<span class="st' + (on ? ' on' : '') + (last ? ' last' : '') + (i === n && !on ? ' next' : '') + (o.fresh === i ? ' fresh' : '') + '" style="--k:' + i + ';--r:' + rot + 'deg;--mp:' + ((i * 37) % 100) + '% ' + ((i * 53) % 100) + '%">' +
        (on ? '<span class="st-ink"><span class="st-m">' + esc(mono) + '</span></span>' : '') + '</span>';
    }
    var mark = o.logo && logoFits() ? '<span class="gc-mark logo"><img src="' + o.logo + '" alt=""></span>' : '<span class="gc-mark mono"><span>' + esc(mono) + '</span></span>';
    return '<div class="gcard" style="' + th.style + '"><div class="gc" role="img" aria-label="' + esc(name) + ' loyalty card, ' + n + ' of ' + N + ' stamps">' +
      '<span class="gc-tx"></span><span class="gc-frame"></span>' +
      '<div class="gc-top"><span class="gc-name"><span class="fit">' + esc(name) + '</span><span class="gc-sub">Loyalty card</span></span>' + mark + '</div>' +
      '<div class="gc-stamps" style="--cols:' + cols + ';--size:' + size.toFixed(2) + 'cqw;--gap:' + gap + 'cqw">' + st + '</div>' +
      '<div class="gc-foot"><span>' + pad2(n) + ' / ' + pad2(N) + ' visits</span><span>' + esc(o.short) + '</span></div>' +
      '<span class="gc-sheen"></span></div></div>';
  }
  /* a very wide or very tall logo would look cramped in the round seal: use the initials instead */
  function logoFits() { var a = +S.logoAR || 1; return a >= 0.55 && a <= 1.9; }
  function myTheme() { return resolveTheme(S.theme, S.custom); }
  function myCard(extra) {
    return cardHTML(Object.assign({ th: myTheme(), N: S.need, n: S.stamps, name: cafeName(), logo: logo, short: reward().short }, extra || {}));
  }
  /* shrink a one-line name until it fits its box */
  function fitAll(root) {
    $$('.fit', root).forEach(function (el) {
      var box = el.parentElement; box.style.setProperty('--fit', 1);
      var f = 1, guard = 0;
      while (el.offsetWidth > box.clientWidth && f > 0.42 && guard++ < 30) { f -= 0.04; box.style.setProperty('--fit', f.toFixed(2)); }
    });
  }

  /* ---------------------------------------------------------------- tilt: pointer + gyro, gentle parallax */
  var tilts = [];
  function bindTilt(root) {
    tilts = $$('.tilt', root);
    if (calm()) return;
    tilts.forEach(function (el) {
      var raf = 0;
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () { setTilt(el, x, y); el.classList.add('live'); });
      });
      el.addEventListener('pointerleave', function () { el.classList.remove('live'); setTilt(el, 0, 0); });
    });
  }
  function setTilt(el, x, y) {
    el.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg');
    el.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg');
    el.style.setProperty('--mx', (50 - x * 90).toFixed(1) + '%');
  }
  if (!calm() && 'DeviceOrientationEvent' in window && typeof DeviceOrientationEvent.requestPermission !== 'function') {
    var base = null, graf = 0;
    window.addEventListener('deviceorientation', function (e) {
      if (e.beta == null || !tilts.length) return;
      if (!base) base = { b: e.beta, g: e.gamma };
      var x = Math.max(-0.5, Math.min(0.5, (e.gamma - base.g) / 40)), y = Math.max(-0.5, Math.min(0.5, (e.beta - base.b) / 40));
      cancelAnimationFrame(graf);
      graf = requestAnimationFrame(function () { tilts.forEach(function (el) { setTilt(el, x, y); }); });
    });
  }

  /* ---------------------------------------------------------------- routes: a journey toward more customers */
  var ROUTES = ['welcome', 'make', 'look', 'reward', 'scan', 'guest', 'owner', 'next', 'start'];
  var STEP = { welcome: 0, make: 1, look: 1, reward: 1, scan: 2, guest: 2, owner: 3, next: 4, start: 5 };
  var STEP_NAME = ['', 'A reason to return', 'They come back', 'See who came back', 'Win back the rest', 'More guests'];
  var PREV = { make: 'welcome', look: 'make', reward: 'look', scan: 'reward', guest: 'scan', owner: 'guest', next: 'owner', start: 'next' };
  var NEXT = { welcome: ['make', 'Show me how'], make: ['look', 'Next: your look'], look: ['reward', 'Next: the reward'], reward: ['scan', 'Now, be the guest'], scan: [null, 'Scan the table QR'], guest: ['owner', 'See who came back'], owner: ['next', 'Win back the rest'], next: ['start', 'Start your no-cost trial'] };
  var current = null, lastStep = 0, observers = [], loops = [];

  function routeFromHash() {
    var h = location.hash.replace('#', '');
    if (ROUTES.indexOf(h) < 0) h = 'welcome';
    if (h === 'guest' && !S.scanned) { h = 'scan'; try { history.replaceState(null, '', '#scan'); } catch (e) { /* ignore */ } }
    return h;
  }
  function navigate() {
    if (current === null || calm() || !document.startViewTransition || document.hidden) { render(); return; }
    try { document.startViewTransition(function () { render(); }); } catch (e) { render(); }
  }
  function render() {
    var r = routeFromHash(), prev = current;
    current = r;
    clearLater(); endIntro(true);
    observers.forEach(function (o) { o.disconnect(); }); observers = [];
    loops.forEach(function (stop) { stop(); }); loops = [];
    var step = STEP[r];
    var back = $('#back');
    back.hidden = r === 'welcome';
    back.href = '#' + (PREV[r] || 'welcome');
    $('#steps').hidden = step === 0;
    $$('#steps a').forEach(function (a) {
      var s = +a.dataset.step;
      a.classList.toggle('done', s < step);
      a.querySelector('i').style.setProperty('--d', (s > lastStep && s <= step ? (s - lastStep - 1) * 260 + 200 : 0) + 'ms');
      if (s === step) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
    });
    lastStep = step;
    $('#folioNum').textContent = pad2(step) + ' / 05';
    $('#folioName').textContent = STEP_NAME[step];
    document.title = (step ? STEP_NAME[step] + ' · ' : '') + 'Try Rozka Repeat';
    document.body.classList.toggle('no-dock', r === 'start');
    document.body.dataset.route = r;

    var main = $('#main');
    main.innerHTML = VIEWS[r]();
    var view = main.firstElementChild;
    if (view) Array.prototype.forEach.call(view.children, function (c, i) { c.style.setProperty('--n', i); });
    splitWords($('h1', main), r === 'welcome' ? 140 : 80);
    dock(r);
    syncContact();
    if (BIND[r]) BIND[r](main, prev);
    fitAll(main);
    bindTilt(main);
    if (prev !== null) {
      window.scrollTo(0, 0);
      var h1 = $('h1', main); if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    }
  }
  function dock(r) {
    var d = $('#dockStep'), n = NEXT[r];
    if (!n) { d.innerHTML = ''; return; }
    if (r === 'scan') d.innerHTML = '<button class="cta" type="button" id="scanBtn"><span>' + n[1] + '</span>' + I.arrow + '</button>';
    else d.innerHTML = '<a class="cta" href="#' + n[0] + '"><span>' + n[1] + '</span>' + I.arrow + '</a>';
  }
  /* run a loop only while its element is on screen and the page is visible */
  function whileVisible(el, start, stop) {
    var on = false, vis = true;
    var sync = function () { var want = vis && !document.hidden && document.body.contains(el); if (want && !on) { on = true; start(); } else if (!want && on) { on = false; stop(); } };
    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (e) { vis = e[0].isIntersecting; sync(); }) : null;
    if (io) { io.observe(el); observers.push(io); }
    document.addEventListener('visibilitychange', sync);
    loops.push(function () { document.removeEventListener('visibilitychange', sync); if (on) { on = false; stop(); } });
    sync();
  }

  /* ---------------------------------------------------------------- opening sequence (#welcome, first load; tap anywhere to skip) */
  var introOn = false, introDone = null;
  function startIntro() {
    if (calm() || flags.noIntro) return;
    introOn = true;
    document.body.classList.add('is-intro');
    Field.ripple(0.8);
    var skip = document.createElement('button');
    skip.className = 'skip-intro'; skip.type = 'button'; skip.textContent = 'Skip';
    skip.addEventListener('click', function () { endIntro(); });
    document.body.appendChild(skip);
    var done = setTimeout(function () { endIntro(true); }, 3600);
    var onAny = function (e) { if (e.type === 'keydown' && (e.key === 'Tab' || e.key === 'Shift')) return; endIntro(); };
    document.addEventListener('pointerdown', onAny, true);
    document.addEventListener('keydown', onAny, true);
    introDone = function () { clearTimeout(done); skip.remove(); document.removeEventListener('pointerdown', onAny, true); document.removeEventListener('keydown', onAny, true); };
  }
  function endIntro(natural) {
    if (!introOn) return;
    introOn = false;
    if (!natural) {
      try { document.getAnimations().forEach(function (a) { var t = a.effect && a.effect.getComputedTiming(); if (t && t.endTime !== Infinity) a.finish(); }); } catch (e) { /* older browsers */ }
      Field.still();
      if (Leak.now) Leak.now();
    }
    document.body.classList.remove('is-intro');
    if (introDone) { introDone(); introDone = null; }
  }

  /* ---------------------------------------------------------------- the leak: guests walk in once, most drift away; then they start coming back */
  var Leak = { now: null };
  function leakScene(box, backAt) {
    var cv = $('canvas', box), ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, P = [], raf = 0, t0 = 0, last = 0, spawn = 0, back = false;
    function size() { dpr = Math.min(2, window.devicePixelRatio || 1); W = box.clientWidth; H = box.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    var cx = function () { return W * 0.44; }, cy = function () { return H * 0.56; };
    function add(x0) {
      var ret = back && Math.random() < 0.42;
      P.push({ x: x0 == null ? -8 : x0, y: cy() + (Math.random() - 0.5) * 34, v: 54 + Math.random() * 26, st: 'in', ret: ret, a: 0, t: 0, dy: (Math.random() - 0.5) * 70, sz: 3.2 + Math.random() * 0.9, ring: 0 });
    }
    function draw(dt) {
      ctx.clearRect(0, 0, W, H);
      var X = cx(), Y = cy();
      /* the café: a doorway of light */
      var g = ctx.createRadialGradient(X, Y, 4, X, Y, 70); g.addColorStop(0, 'rgba(247,245,240,0.20)'); g.addColorStop(1, 'rgba(247,245,240,0)');
      ctx.fillStyle = g; ctx.fillRect(X - 80, Y - 80, 160, 160);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(X - 22, Y - 34, 44, 68, [22, 22, 4, 4]); else ctx.rect(X - 22, Y - 34, 44, 68);
      ctx.stroke();
      /* the return path */
      if (back) { ctx.save(); ctx.globalAlpha = 0.22; ctx.strokeStyle = '#FFC02E'; ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.ellipse(X + 20, Y - 6, W * 0.34, H * 0.42, 0, Math.PI * 1.02, Math.PI * 1.98, false); ctx.stroke(); ctx.restore(); }
      for (var i = P.length - 1; i >= 0; i--) {
        var p = P[i]; p.t += dt;
        if (p.st === 'in') { p.x += p.v * dt; p.a = Math.min(1, p.a + dt * 3); if (p.x >= X - 8) { p.st = 'visit'; p.t = 0; } }
        else if (p.st === 'visit') { p.x += p.v * 0.35 * dt; p.a = 0.55; if (p.t > 0.5) { p.st = p.ret ? 'loop' : 'out'; p.t = 0; } }
        else if (p.st === 'out') { p.x += p.v * 1.1 * dt; p.y += p.dy * dt; p.a = Math.max(0, 1 - p.t / 1.6); if (p.a <= 0) { P.splice(i, 1); continue; } }
        else if (p.st === 'loop') {
          var k = Math.min(1, p.t / 1.9), ang = Math.PI * 2 - Math.PI * k * 0.97, rx = W * 0.34, ry = H * 0.42;
          p.x = X + 20 + Math.cos(ang) * rx; p.y = Y - 6 + Math.sin(ang) * ry; p.a = 1;
          if (k >= 1) { p.st = 'home'; p.t = 0; p.ring = 0.001; }
        } else if (p.st === 'home') { p.x += (X - p.x) * Math.min(1, dt * 4); p.y += (Y - p.y) * Math.min(1, dt * 4); p.a = Math.max(0, 1 - p.t / 0.9); p.ring += dt; if (p.t > 0.9) { P.splice(i, 1); continue; } }
        var gold = p.ret && (p.st === 'loop' || p.st === 'home');
        ctx.globalAlpha = p.a; ctx.fillStyle = gold ? '#FFC02E' : '#FFFFFF';
        ctx.beginPath(); ctx.arc(p.x, p.y, gold ? p.sz + 0.8 : p.sz, 0, 6.2832); ctx.fill();
        if (p.ring) { ctx.globalAlpha = Math.max(0, 0.8 - p.ring * 1.2); ctx.strokeStyle = '#FFC02E'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X, Y, 10 + p.ring * 40, 0, 6.2832); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
    }
    function loop(t) {
      var dt = Math.min(0.033, (t - last) / 1000 || 0.016); last = t;
      if (!back && t - t0 > backAt) { back = true; box.classList.add('returning'); }
      spawn -= dt; if (spawn <= 0) { add(); spawn = 0.26 + Math.random() * 0.22; }
      draw(dt); raf = requestAnimationFrame(loop);
    }
    function still() { /* reduced motion: one honest frame */
      size(); back = true; box.classList.add('returning'); P = [];
      for (var i = 0; i < 6; i++) P.push({ x: 12 + i * (cx() - 40) / 6, y: cy() + ((i * 13) % 20) - 10, st: 'x', a: 1, sz: 3.6, ret: false });
      for (var j = 0; j < 7; j++) P.push({ x: cx() + 40 + j * (W - cx() - 50) / 7, y: cy() + ((j * 17) % 50) - 25 + j * 2, st: 'x', a: Math.max(0.12, 0.8 - j * 0.11), sz: 3.4, ret: false });
      for (var m = 0; m < 3; m++) { var an = Math.PI * 2 - Math.PI * (0.25 + m * 0.25); P.push({ x: cx() + 20 + Math.cos(an) * W * 0.34, y: cy() - 6 + Math.sin(an) * H * 0.42, st: 'loop2', a: 1, sz: 4.2, ret: true }); }
      ctx.clearRect(0, 0, W, H); var X = cx(), Y = cy();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(X - 22, Y - 34, 44, 68, [22, 22, 4, 4]); else ctx.rect(X - 22, Y - 34, 44, 68); ctx.stroke();
      ctx.save(); ctx.globalAlpha = 0.3; ctx.strokeStyle = '#FFC02E'; ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.ellipse(X + 20, Y - 6, W * 0.34, H * 0.42, 0, Math.PI * 1.02, Math.PI * 1.98, false); ctx.stroke(); ctx.restore();
      P.forEach(function (p) { ctx.globalAlpha = p.a; ctx.fillStyle = p.ret ? '#FFC02E' : '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.sz, 0, 6.2832); ctx.fill(); });
      ctx.globalAlpha = 1;
    }
    if (calm()) { still(); return; }
    size();
    /* pre-fill the stream so the first frame is never empty */
    for (var i = 0; i < 5; i++) add(-8 - i * 22);
    whileVisible(box, function () { size(); last = performance.now(); if (!t0) t0 = last; raf = requestAnimationFrame(loop); }, function () { cancelAnimationFrame(raf); });
    Leak.now = function () { if (!back) { back = true; box.classList.add('returning'); } };
  }

  /* ---------------------------------------------------------------- views */
  var VIEWS = {};
  var BIND = {};

  VIEWS.welcome = function () {
    return '<section class="view v-welcome">' +
      '<p class="label kicker">For café owners · A 30-second try</p>' +
      '<h1>Most new guests never come back.</h1>' +
      '<div class="leak" id="leak" aria-hidden="true"><canvas></canvas>' +
        '<span class="lk lk-in">New guests</span><span class="lk lk-cafe">Your café</span><span class="lk lk-out">Never back</span><span class="lk lk-back">Coming back</span></div>' +
      '<p class="turn">Let’s bring them back.</p>' +
      '<p class="lede">With a loyalty card on their phone. No app, no paper card.</p>' +
      '<p class="stat"><b>63%</b> of café-goers visited more than one café brand in the last 30 days.<small>Ken Research, “Beyond the Brew”, 2026 · India</small></p>' +
      '</section>';
  };
  BIND.welcome = function (main, prev) {
    var intro = prev === null && !calm() && !flags.noIntro;
    leakScene($('#leak', main), intro ? 2300 : 1400);
    if (intro) startIntro();
  };

  VIEWS.make = function () {
    return '<section class="view">' +
      '<p class="label kicker">Give them a reason to come back</p>' +
      '<h1>What’s your café called?</h1>' +
      '<label class="field-in" for="name"><span class="label">Café name</span>' +
      '<input class="input" id="name" type="text" maxlength="32" autocomplete="organization" autocapitalize="words" enterkeyhint="done" spellcheck="false" placeholder="Juniper &amp; Oak" value="' + esc(S.name) + '"></label>' +
      '<p class="hint">Stays on this phone</p>' +
      '<div class="preview"><p class="label"><span>Your guests’ card</span><span class="live-tag">Live</span></p><div class="tilt vt-card" id="pv">' + myCard() + '</div></div>' +
      '</section>';
  };
  BIND.make = function (main) {
    var input = $('#name', main), pv = $('#pv', main);
    input.addEventListener('input', function () {
      S.name = input.value.replace(/\s+/g, ' ').replace(/^\s/, '');
      save();
      pv.innerHTML = myCard(); fitAll(pv);
    });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });
    input.addEventListener('focus', function () { setTimeout(function () { input.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); }, 250); });
  };

  VIEWS.look = function () {
    var tiles = THEME_ORDER.map(function (id) {
      var th = resolveTheme(id);
      return '<div class="theme"><input type="radio" name="theme" id="t-' + id + '" value="' + id + '"' + (S.theme === id ? ' checked' : '') + '>' +
        '<label for="t-' + id + '"><span class="sw" style="' + th.style + '"><span class="tx"></span><span class="sw-name">' + esc(cafeName()) + '</span>' +
        '<span class="sw-dots"><i class="on"></i><i class="on"></i><i class="on"></i><i></i><i></i></span></span>' +
        '<span class="sw-cap">' + esc(th.label) + '</span></label></div>';
    }).join('');
    tiles += '<div class="theme"><input type="radio" name="theme" id="t-custom" value="custom"' + (S.theme === 'custom' ? ' checked' : '') + '>' +
      '<label for="t-custom"><span class="sw sw-custom"><span class="sw-name">Your colours</span></span><span class="sw-cap">Custom</span></label></div>';
    return '<section class="view">' +
      '<h1>Make it look like you.</h1>' +
      '<div class="preview preview-sticky"><div class="tilt vt-card" id="pv">' + myCard() + '</div></div>' +
      '<p class="lede lede-s">A card your guests are glad to keep.</p>' +
      '<fieldset class="sec"><legend class="label">Café looks</legend><div class="themes">' + tiles + '</div></fieldset>' +
      '<div class="custom" id="custom"' + (S.theme === 'custom' ? '' : ' hidden') + '>' +
        '<label class="colour" style="--c:' + esc(S.custom.card) + '"><input type="color" id="cCard" value="' + esc(S.custom.card) + '" aria-label="Card colour"><i></i><span><b>Card</b>colour</span></label>' +
        '<label class="colour" style="--c:' + esc(S.custom.accent) + '"><input type="color" id="cAcc" value="' + esc(S.custom.accent) + '" aria-label="Stamp colour"><i></i><span><b>Stamp</b>colour</span></label>' +
      '</div>' +
      '<div class="sec"><span class="label">Your logo · optional</span>' +
        '<label class="upload" id="up"><input type="file" id="logo" accept="image/*" aria-describedby="upHint">' +
        '<span class="thumb" id="thumb">' + (logo ? '<img src="' + logo + '" alt="">' : I.up) + '</span>' +
        '<span class="upload-t">' + (logo ? 'Change logo' : 'Add your logo') + '<small id="upHint">' + (logo && !logoFits() ? 'Very wide, so the seal shows your initials. A square logo works best.' : 'Square works best · stays on this phone') + '</small></span></label>' +
        (logo ? '<button class="linkbtn" type="button" id="rmLogo">Remove logo</button>' : '') +
      '</div>' +
      '</section>';
  };
  function swapCard(pv) {
    pv.innerHTML = myCard(); fitAll(pv);
    if (!calm() && pv.firstElementChild.animate) pv.firstElementChild.animate([{ opacity: 0.4, transform: 'scale(0.97)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(0.16,1,0.3,1)' });
  }
  BIND.look = function (main) {
    var pv = $('#pv', main);
    $$('input[name=theme]', main).forEach(function (r) {
      r.addEventListener('change', function () { S.theme = r.value; save(); swapCard(pv); $('#custom', main).hidden = S.theme !== 'custom'; buzz(8); Snd.play('tick'); });
    });
    [['#cCard', 'card'], ['#cAcc', 'accent']].forEach(function (p) {
      var el = $(p[0], main);
      el.addEventListener('input', function () { S.custom[p[1]] = el.value; el.parentElement.style.setProperty('--c', el.value); if (S.theme !== 'custom') { S.theme = 'custom'; $('#t-custom', main).checked = true; } save(); pv.innerHTML = myCard(); fitAll(pv); });
    });
    $('#logo', main).addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f || !/^image\//.test(f.type)) return;
      var rd = new FileReader();
      rd.onload = function () {
        var img = new Image();
        img.onload = function () {
          var s = Math.min(1, 256 / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          var d = c.toDataURL('image/png');
          if (d.length > 180000) d = c.toDataURL('image/webp', 0.86);
          S.logoAR = img.width / img.height; save();
          saveLogo(d); render(); say(logoFits() ? 'Logo added to your card.' : 'Logo saved. It is very wide, so the card seal shows your initials.');
        };
        img.onerror = function () { say('That file could not be read as an image.'); };
        img.src = rd.result;
      };
      rd.readAsDataURL(f);
    });
    var rm = $('#rmLogo', main);
    if (rm) rm.addEventListener('click', function () { saveLogo(null); render(); say('Logo removed.'); });
  };

  VIEWS.reward = function () {
    var k = S.reward.kind;
    var opt = function (v, t, s) { return '<div class="choice"><input type="radio" name="rw" id="rw-' + v + '" value="' + v + '"' + (k === v ? ' checked' : '') + '><label for="rw-' + v + '"><b>' + t + '</b><span>' + s + '</span></label></div>'; };
    return '<section class="view">' +
      '<h1>What brings them back?</h1>' +
      '<div class="preview preview-sticky"><div class="tilt vt-card" id="pv">' + myCard() + '</div></div>' +
      '<p class="lede lede-s">Pick the reward. Guests see it every time they open their card.</p>' +
      '<fieldset class="sec"><legend class="label">The reward</legend><div class="choices">' + opt('coffee', 'Coffee', 'Free') + opt('dessert', 'Dessert', 'Free') + opt('own', 'Your own', 'Any rule') + '</div>' +
      '<label class="field-in inner" for="rwText"' + (k === 'own' ? '' : ' hidden') + ' id="rwField"><span class="label">Your reward</span><input class="input sm" id="rwText" type="text" maxlength="28" enterkeyhint="done" placeholder="10% off your bill" value="' + esc(S.reward.text) + '"></label></fieldset>' +
      '<div class="sec"><span class="label" id="needL">After how many visits</span><div class="stepper" role="group" aria-labelledby="needL">' +
        '<button type="button" id="dec" aria-label="Fewer visits">' + I.minus + '</button>' +
        '<output id="need" aria-live="polite"><span class="num">' + S.need + '</span><small>visits</small></output>' +
        '<button type="button" id="inc" aria-label="More visits">' + I.plus + '</button></div></div>' +
      '</section>';
  };
  BIND.reward = function (main) {
    var pv = $('#pv', main), refresh = function () { pv.innerHTML = myCard(); fitAll(pv); };
    $$('input[name=rw]', main).forEach(function (r) {
      r.addEventListener('change', function () { S.reward.kind = r.value; $('#rwField', main).hidden = r.value !== 'own'; save(); swapCard(pv); buzz(8); if (r.value === 'own') $('#rwText', main).focus(); });
    });
    var t = $('#rwText', main);
    t.addEventListener('input', function () { S.reward.text = t.value; save(); refresh(); });
    t.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); t.blur(); } });
    var upd = function (d) {
      S.need = Math.max(4, Math.min(12, S.need + d)); S.stamps = Math.min(S.stamps, S.need); save();
      var num = $('#need .num', main); num.textContent = S.need;
      if (d) { num.style.setProperty('--from', d > 0 ? '30%' : '-30%'); num.classList.remove('bump'); void num.offsetWidth; num.classList.add('bump'); buzz(6); Snd.play('tick'); }
      $('#dec', main).disabled = S.need <= 4; $('#inc', main).disabled = S.need >= 12; if (d) refresh();
    };
    $('#dec', main).addEventListener('click', function () { upd(-1); });
    $('#inc', main).addEventListener('click', function () { upd(1); });
    upd(0);
  };

  /* decorative codes (not real QR codes): the table tent, and the guest's personal card code */
  function seeded(seedStr) {
    var h = 2166136261; for (var i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h += 0x6D2B79F5; var t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function qrSVG(seedStr) {
    var rnd = seeded(seedStr), N = 25, d = '';
    var finder = function (r, c) { return (r < 8 && c < 8) || (r < 8 && c > N - 9) || (r > N - 9 && c < 8); };
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!finder(r, c) && rnd() > 0.52) d += 'M' + c + ' ' + r + 'h1v1h-1z';
    [[0, 0], [0, N - 7], [N - 7, 0]].forEach(function (p) { var y = p[0], x = p[1]; d += 'M' + x + ' ' + y + 'h7v7h-7zM' + (x + 1) + ' ' + (y + 1) + 'v5h5v-5zM' + (x + 2) + ' ' + (y + 2) + 'h3v3h-3z'; });
    return '<svg viewBox="0 0 25 25" shape-rendering="crispEdges" aria-hidden="true"><path fill="#141414" fill-rule="evenodd" d="' + d + '"/></svg>';
  }
  function codeSVG(seedStr, ink) {
    var rnd = seeded(seedStr + ':card'), N = 19, dots = '';
    var finder = function (r, c) { return (r < 6 && c < 6) || (r < 6 && c > N - 7) || (r > N - 7 && c < 6); };
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!finder(r, c) && rnd() > 0.5) dots += '<circle cx="' + (c + 0.5) + '" cy="' + (r + 0.5) + '" r="0.42"/>';
    var f = function (x, y) { return '<rect x="' + (x + 0.5) + '" y="' + (y + 0.5) + '" width="4" height="4" rx="1.3" fill="none" stroke-width="1"/><rect x="' + (x + 1.6) + '" y="' + (y + 1.6) + '" width="1.8" height="1.8" rx="0.6"/>'; };
    return '<svg viewBox="0 0 19 19" aria-hidden="true" fill="' + (ink || '#141414') + '" stroke="' + (ink || '#141414') + '"><g stroke="none">' + dots + '</g>' + f(0, 0) + f(N - 5, 0) + f(0, N - 5) + '</svg>';
  }

  VIEWS.scan = function () {
    var th = myTheme();
    return '<section class="view v-scan">' +
      '<p class="label kicker">Meet Priya. She’s new here.</p>' +
      '<h1>Now, be the guest.</h1>' +
      '<p class="lede">You’re Priya, at a table. Scan the QR to open your card.</p>' +
      '<button class="vf" type="button" id="vf" aria-label="Scan the table QR">' +
        '<span class="scene"></span><span class="cup"></span><span class="shadow"></span>' +
        '<span class="tent" style="' + th.style + '"><span class="tent-face"><span class="gc-tx"></span>' +
          '<span class="tent-in"><span class="tent-name"><span class="fit">' + esc(cafeName()) + '</span></span><span class="qr vt">' + qrSVG(slug()) + '</span>' +
          '<span class="tent-cap">Scan for your<br>loyalty card</span></span></span></span>' +
        '<span class="brk" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="scanline" aria-hidden="true"></span><span class="flash"></span>' +
        '<span class="vf-tag">Priya’s camera</span><span class="vf-tap">Tap to scan</span>' +
        '<span class="pill">' + I.link + '<span>loyalty.rozka.work/c/' + esc(slug()) + '</span></span>' +
      '</button>' +
      '</section>';
  };
  BIND.scan = function (main) {
    var vf = $('#vf', main);
    vf.style.setProperty('--vf-h', vf.offsetHeight + 'px');
    var go = function () {
      if (vf.classList.contains('locked')) return;
      vf.classList.add('locked'); buzz([10, 50, 14]); Snd.play('beep'); say('QR found. Opening your card in the browser.');
      later(function () { var q = centre($('.qr', vf)); FX.burst(q.x, q.y, { n: 0, ring: true, r0: q.r.width * 0.5, r1: q.r.width * 1.1, rw: 2.5, ringColor: '#FFC02E' }); }, 260);
      later(function () { S.scanned = true; save(); flags.opening = true; location.hash = 'guest'; }, calm() ? 400 : 1500);
    };
    vf.addEventListener('click', go);
    var b = $('#scanBtn'); if (b) b.addEventListener('click', go);
  };

  /* ---------------------------------------------------------------- the guest's phone + the staff's phone (guests never stamp themselves) */
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var GUEST = 'Priya';
  function ord(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function today() { var d = new Date(); return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3); }
  function bdayDate(y) { return new Date(y, S.bday.m, Math.min(S.bday.d, new Date(y, S.bday.m + 1, 0).getDate())); }
  function bdayWeek() {
    var d = bdayDate(new Date().getFullYear()), a = new Date(d), b = new Date(d); a.setDate(d.getDate() - 3); b.setDate(d.getDate() + 3);
    var f = function (x) { return x.getDate() + ' ' + MONTHS[x.getMonth()].slice(0, 3); };
    return a.getMonth() === b.getMonth() ? a.getDate() + '–' + f(b) : f(a) + '–' + f(b);
  }
  function inBdayWeek() {
    if (!S.bday) return false;
    var now = new Date(), y = now.getFullYear();
    return [y - 1, y, y + 1].some(function (yy) { return Math.abs((bdayDate(yy) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5) <= 3; });
  }
  function bdayReady() { return !!S.bday && !S.bdayGiven && (S.bdayDemo || inBdayWeek()); }
  function full() { return S.stamps >= S.need; }
  function nextBill() { return BILLS[(S.bills + 3) % BILLS.length]; }
  function guestLine() {
    var r = reward();
    if (full()) return '<em>' + esc(r.short) + '</em> is ready. Show this at the counter.';
    if (flags.enjoyed) return 'Enjoyed on ' + flags.enjoyed + '. Your card starts again.';
    return cardLine(S.stamps, S.need);
  }
  function rewardFace() {
    var r = reward();
    return '<div class="gcard" style="' + myTheme().style + '"><div class="v-face v-reward"><span class="v-foil"></span><span class="v-ring"></span>' +
      '<div class="v-t"><span class="k">' + esc(cafeName()) + ' · reward ready</span><span class="big">' + esc(r.short) + '</span><span class="who"><span>Show at the counter</span><span>' + pad2(S.need) + ' visits</span></span></div>' +
      '<span class="v-sweep"></span><span class="enjoyed" id="enjoyed">Enjoyed<b id="enjoyedOn">' + today() + '</b></span></div></div>';
  }
  function bdayCell() {
    if (!S.bday) return '<span class="gs-k">Birthday treat</span><button class="gs-link" type="button" id="bdAdd">Add your birthday</button>';
    if (S.bdayGiven) return '<span class="gs-k">Birthday treat</span><span class="gs-v sm">Enjoyed ' + esc(S.bdayGiven) + '</span>';
    if (bdayReady()) return '<span class="gs-k">Birthday treat</span><span class="gs-v sm ready">Ready now</span><span class="gs-s">Show your card at the counter</span>';
    return '<span class="gs-k">Birthday treat</span><span class="gs-v sm">Ready ' + bdayWeek() + '</span><button class="gs-link" type="button" id="bdEditBtn">Change date</button>';
  }
  function bdayPicker() {
    var mo = '<option value="">Month</option>' + MONTHS.map(function (m, i) { return '<option value="' + i + '"' + (S.bday && S.bday.m === i ? ' selected' : '') + '>' + m + '</option>'; }).join('');
    var dy = '<option value="">Day</option>'; for (var d = 1; d <= 31; d++) dy += '<option value="' + d + '"' + (S.bday && S.bday.d === d ? ' selected' : '') + '>' + d + '</option>';
    return '<p class="bday-q">When’s your birthday?</p><div class="bday-row"><select class="gselect" id="bdM" aria-label="Birthday month">' + mo + '</select><select class="gselect" id="bdD" aria-label="Birthday day">' + dy + '</select></div>' +
      '<button class="gbtn" type="button" id="bdSave">Save my birthday</button>';
  }
  function counterNote() { return full() ? 'Staff scan your card to give your reward.' : 'Staff scan your card to add your stamp.'; }

  /* Priya's phone only: her card, the next reward, her points. Staff do the stamping, in a brief counter moment. */
  VIEWS.guest = function () {
    var th = myTheme();
    return '<section class="view v-guest">' +
      '<h1>Bring Priya back next week.</h1>' +
      '<div class="browser' + (flags.opening && !calm() ? ' opening' : '') + '" style="' + th.style + '">' +
        '<div class="bbar"><span class="aa" aria-hidden="true">aA</span><span class="url">' + I.lock + '<span>loyalty.rozka.work/c/' + esc(slug()) + '</span></span>' + I.reload + '</div>' +
        '<div class="gpage">' +
          '<div class="gp-head"><span class="gp-name">' + esc(cafeName()) + '</span><span class="gp-hi">Hi, Priya</span></div>' +
          '<div class="tilt vt-card" id="card"><div class="flip' + (full() ? ' flipped' : '') + '" id="flip"><div class="f-front" id="front">' + myCard() + '</div><div class="f-back" id="backFace">' + rewardFace() + '</div></div></div>' +
          '<p class="gp-line" id="line">' + guestLine() + '</p>' +
          '<button class="counter" type="button" id="counter"><span class="c-code" aria-hidden="true">' + codeSVG(slug()) + '</span><span class="c-t"><b>Visit the counter</b><small id="cNote">' + counterNote() + '</small></span>' + I.arrow + '</button>' +
          '<div class="gstats"><div class="gs"><span class="gs-k">Points</span><span class="gs-v"><span id="pts">' + S.points + '</span><span class="gain" id="gain" aria-hidden="true"></span></span></div>' +
            '<div class="gs" id="bdCell">' + bdayCell() + '</div></div>' +
          '<div id="bdEdit" hidden></div>' +
        '</div>' +
      '</div>' +
      '</section>';
  };

  /* the counter moment: ~1.3 s, staff scan the guest's card code; tap to skip */
  function counterMoment(o, done) {
    var ov = document.createElement('div');
    ov.className = 'moment'; ov.setAttribute('role', 'status');
    ov.innerHTML = '<div class="mo-in"><p class="label">At the counter</p><p class="mo-h">Staff scan Priya’s card.</p>' +
      '<div class="mo-dev"><div class="mo-bar"><span class="wm wm-xs"><span class="wm-a">Rozka</span></span><span>' + esc(cafeName()) + ' · Counter</span></div>' +
        '<div class="mo-vf"><span class="mo-code">' + codeSVG(slug(), '#F7F5F0') + '</span><span class="brk"><i></i><i></i><i></i><i></i></span><span class="scanline"></span></div>' +
        '<div class="mo-out">' + o.lines.map(function (l) { return '<p>' + l + '</p>'; }).join('') + '</div></div></div>';
    document.body.appendChild(ov);
    var fin = false, finish = function () { if (fin) return; fin = true; ov.classList.add('out'); setTimeout(function () { ov.remove(); }, calm() ? 10 : 320); done(); };
    ov.addEventListener('click', finish);
    requestAnimationFrame(function () { ov.classList.add('in'); });
    setTimeout(function () { if (!fin) { ov.classList.add('locked'); buzz([10, 50, 14]); Snd.play('beep'); } }, calm() ? 0 : 560);
    setTimeout(finish, calm() ? 1100 : 1500);
  }

  BIND.guest = function (main) {
    flags.opening = false;
    var th = myTheme(), busy = false;
    var el = function (id) { return $('#' + id, main); };
    var flipEl = el('flip'), front = el('front');
    var setLine = function () { el('line').innerHTML = guestLine(); el('cNote').textContent = counterNote(); };
    var showPoints = function (from, gain) {
      var g = el('gain'); g.textContent = '+' + gain; g.classList.remove('show'); void g.offsetWidth; g.classList.add('show');
      countUp(el('pts'), from, S.points, 1000);
    };
    var landStamp = function () {
      front.innerHTML = myCard({ fresh: S.stamps - 1 }); fitAll(front);
      var gc = $('.gc', front); if (gc && !calm()) gc.classList.add('press');
      var st = $('.st.fresh', front);
      later(function () { if (st && document.body.contains(st)) { var c = centre(st); FX.burst(c.x, c.y, { n: full() ? 24 : 14, colors: full() ? ['#FFC02E', '#FFE29A'].concat(th.sparks.slice(3)) : th.sparks, speed: full() ? 320 : 220, r0: c.r.width * 0.5, r1: c.r.width * (full() ? 2.2 : 1.4), rw: 2, ringColor: th.t.accent, size: 2.1 }); } }, 180);
      buzz(full() ? [20, 60, 30, 60, 50] : 16); Snd.play('stamp');
      setLine();
      if (full()) later(function () {
        flipEl.classList.add('flipped'); Snd.play('chime');
        later(function () {
          var v = $('.v-reward', flipEl); if (v) { v.classList.remove('sweep'); void v.offsetWidth; v.classList.add('sweep'); }
          var c = centre(el('card')); FX.burst(c.x, c.y, { n: 30, colors: ['#FFC02E', '#FFE29A', '#FFFFFF'].concat(th.sparks.slice(3)), speed: 380, r0: c.r.width * 0.3, r1: c.r.width * 0.7, ringColor: '#FFC02E', g: 260, life: 0.95 });
          buzz([12, 40, 18]);
        }, 700);
      }, 750);
    };
    var enjoyReward = function () {
      var en = el('enjoyed'); if (en) { el('enjoyedOn').textContent = today(); en.classList.add('show'); }
      buzz([16, 50, 16]); Snd.play('stamp');
      flags.enjoyed = today(); setLine();
      later(function () {
        front.innerHTML = myCard(); fitAll(front);
        flipEl.classList.remove('flipped'); setLine();
        later(function () { var en2 = el('enjoyed'); if (en2) en2.classList.remove('show'); }, 900);
      }, calm() ? 50 : 1500);
    };
    var visit = function () {
      if (busy) return; busy = true;
      var bill = nextBill(), gain = Math.floor(bill / 10), from = S.points, wasFull = full(), treat = bdayReady(), r = reward();
      /* everything below is the staff's action at the counter */
      flags.enjoyed = null;
      S.visits++; S.bills++; S.points += gain; S.lastBill = bill;
      if (wasFull) { S.redeemed++; S.stamps = 0; S.lastReward = today(); } else S.stamps++;
      if (treat) S.bdayGiven = today();
      save();
      var lines = [wasFull ? '<b>' + esc(r.short) + '</b> given' : '<b>Stamp ' + S.stamps + ' of ' + S.need + '</b> added'];
      if (treat) lines.push('<b>Birthday treat</b> given');
      lines.push('Bill ₹' + bill + ' → <b>+' + gain + ' points</b>');
      counterMoment({ lines: lines }, function () {
        var card = el('card'); if (!card) { busy = false; return; }
        var r0 = card.getBoundingClientRect();
        if (r0.top < ($('#top').offsetHeight || 100) || r0.bottom > window.innerHeight - 120) card.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
        later(function () {
          if (wasFull) enjoyReward(); else landStamp();
          showPoints(from, gain);
          if (treat) { el('bdCell').innerHTML = bdayCell(); bindBday(); later(function () { FX.confetti(el('bdCell').getBoundingClientRect(), [th.t.card, th.t.accent, th.t.btn, th.t.ink].concat(th.sparks.slice(3)), 44); }, 200); }
          say((wasFull ? r.short + ' given.' : 'Stamp ' + S.stamps + ' of ' + S.need + ' added by staff.') + ' Plus ' + gain + ' points.');
          later(function () { busy = false; }, 600);
        }, 260);
      });
    };
    var bindBday = function () {
      var cell = el('bdCell'), edit = el('bdEdit');
      var openEdit = function () {
        edit.hidden = false; edit.innerHTML = bdayPicker();
        $('#bdSave', edit).addEventListener('click', function () {
          var m = $('#bdM', edit).value, d = $('#bdD', edit).value;
          if (m === '' || d === '') { say('Pick a month and a day.'); (m === '' ? $('#bdM', edit) : $('#bdD', edit)).focus(); return; }
          S.bday = { m: +m, d: Math.min(+d, new Date(2024, +m + 1, 0).getDate()) }; S.bdayDemo = false; S.bdayGiven = null; save();
          edit.hidden = true; edit.innerHTML = ''; cell.innerHTML = bdayCell(); bindBday(); buzz(10);
          if (!calm() && cell.animate) cell.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(0.16,1,0.3,1)' });
          say('Birthday saved. Staff give the treat in your birthday week.');
        });
        $('#bdM', edit).focus();
      };
      var add = $('#bdAdd', cell), ch = $('#bdEditBtn', cell);
      if (add) add.addEventListener('click', openEdit);
      if (ch) ch.addEventListener('click', openEdit);
    };
    el('counter').addEventListener('click', visit);
    bindBday();
  };

  /* ---------------------------------------------------------------- owner: the climax (sample data, labelled) */
  var SAMPLE = { members: 248, back: 95, regulars: 40 };
  function playedState() { var v = S.visits; return v >= 3 ? 'reg' : v === 2 ? 'back' : v === 1 ? 'one' : null; }
  VIEWS.owner = function () {
    var you = playedState(), N = 48;
    var cells = ''; var rnd = seeded('month');
    for (var i = 0; i < N; i++) {
      var isYou = you && i === N - 1, r = rnd(), kind = isYou ? 'you' : r < 0.17 ? 'reg' : r < 0.4 ? 'back' : 'one';
      cells += '<i class="m-d" data-k="' + kind + '" style="--t:' + (isYou ? 1 : (0.15 + rnd() * 0.75)).toFixed(2) + '"></i>';
    }
    var back = SAMPLE.back + (you === 'back' || you === 'reg' ? 1 : 0), regs = SAMPLE.regulars + (you === 'reg' ? 1 : 0), members = SAMPLE.members + (you ? 1 : 0);
    var youTag = you === 'reg' ? 'New regular' : you === 'back' ? 'Came back' : 'One visit so far';
    var rows = [['Meera', 5, 'Regular'], ['Rohan', 4, 'Regular'], ['Kabir', 3, 'New regular']];
    var list = (you ? '<li class="reg you"><div><p class="nm">Priya <span class="tagyou">That’s you</span></p><p class="meta">' + youTag + '</p></div><p class="v">' + S.visits + '<small>' + (S.visits === 1 ? 'visit' : 'visits') + '</small></p></li>' : '') +
      rows.map(function (r, i) { return '<li class="reg" style="--i:' + i + '"><div><p class="nm">' + r[0] + '</p><p class="meta">' + r[2] + '</p></div><p class="v">' + r[1] + '<small>visits</small></p></li>'; }).join('');
    return '<section class="view v-owner">' +
      '<p class="label kicker">Your side · See who came back</p>' +
      '<h1>More of your guests, coming back.</h1>' +
      '<div class="panel">' +
        '<div class="o-head"><p class="label">' + esc(cafeName()) + '</p><span class="badge sample">Sample data</span></div>' +
        '<div class="month" id="month"><div class="m-head"><span>Guests this month</span><span class="m-week" id="mWeek">Week 4</span></div>' +
          '<div class="m-grid" id="mGrid" aria-hidden="true">' + cells + '</div>' +
          '<div class="m-bar" aria-hidden="true"><i id="mBar"></i></div>' +
          '<ul class="m-key"><li><i class="m-d" data-k="one"></i>One visit</li><li><i class="m-d on" data-k="back"></i>Came back</li><li><i class="m-d on" data-k="reg"></i>Regular, 3+ visits</li>' + (you ? '<li class="k-you"><i class="m-d" data-k="you"></i>That’s you, Priya</li>' : '') + '</ul>' +
        '</div>' +
        '<div class="kpis2">' +
          '<div class="kpi2"><span class="n" data-count="' + back + '">' + back + '</span><span class="l">Came back this month</span></div>' +
          '<div class="kpi2"><span class="n" data-count="' + regs + '">' + regs + '</span><span class="l">Regulars, 3+ visits</span></div>' +
        '</div>' +
        '<p class="o-members">Of ' + members + ' members' + (you ? ', including you' : '') + ' · ' + (19 + S.redeemed + (S.bdayGiven ? 1 : 0)) + ' rewards given this month</p>' +
        '<div class="o-sec"><p class="label"><span>Coming back</span><span>Visits</span></p><ol class="regs">' + list + '</ol></div>' +
        '<p class="foot-note">Sample data, plus the visits you just played. Your real numbers appear once guests scan.</p>' +
      '</div>' +
      '</section>';
  };
  BIND.owner = function (main) {
    var grid = $('#mGrid', main), cells = $$('.m-d', grid), week = $('#mWeek', main), bar = $('#mBar', main);
    var nums = $$('[data-count]', main);
    var finalState = function () { cells.forEach(function (c) { c.classList.add('on'); }); bar.style.transform = 'none'; week.textContent = 'Week 4'; };
    if (calm()) { finalState(); return; }
    nums.forEach(function (n) { n.textContent = '0'; });
    var T = 3200, t0 = 0, started = false;
    var run = function () {
      if (started) return; started = true; t0 = performance.now();
      nums.forEach(function (n, i) { countUp(n, 0, +n.dataset.count, T - 300 + i * 200); });
      (function f(t) {
        if (!document.body.contains(grid)) return;
        var k = Math.min(1, (t - t0) / T);
        bar.style.transform = 'scaleX(' + k.toFixed(3) + ')';
        week.textContent = 'Week ' + Math.min(4, 1 + Math.floor(k * 4));
        cells.forEach(function (c) { if (!c.classList.contains('on') && k >= +c.style.getPropertyValue('--t')) { c.classList.add('on'); } });
        if (k < 1) requestAnimationFrame(f);
        else { var y = $('.m-d[data-k=you]', grid); if (y) { var c = centre(y); FX.burst(c.x, c.y, { n: 12, colors: ['#FFC02E', '#0B4EA2'], speed: 180, r0: 6, r1: 24, rw: 1.6, g: 200 }); } buzz(12); }
      })(t0);
    };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { later(run, 350); io.disconnect(); } }, { threshold: 0.3 });
      io.observe(grid); observers.push(io);
    } else run();
  };

  /* ---------------------------------------------------------------- coming next: a looping story */
  VIEWS.next = function () {
    var th = myTheme(), r = reward();
    var weeks = ''; for (var i = 0; i < 8; i++) weeks += '<li class="' + (i < 5 ? 'v' : i === 7 ? 'ret' : '') + '" style="--i:' + i + '"><i></i><span>W' + (i + 1) + '</span></li>';
    return '<section class="view">' +
      '<span class="badge next">Coming next</span>' +
      '<h1 style="margin-top:20px">Win back the ones who drifted.</h1>' +
      '<p class="lede">See which regulars stopped coming. Send them a reason to return.</p>' +
      '<div class="panel" role="group" aria-label="Preview of a feature that is not live yet">' +
        '<p class="label" style="display:flex;justify-content:space-between"><span>Quiet regulars</span><span>Preview</span></p>' +
        '<p class="sr">Example: Aarav came every week, then stopped for 21 days. You send a we-miss-you offer and he comes back.</p>' +
        '<div class="story" id="story" data-s="' + (calm() ? 5 : 0) + '" aria-hidden="true">' +
          '<div class="s-who"><span class="av">A</span><div><b>Aarav</b><span class="s-stat"><span class="s-a">Came in every week</span><span class="s-b">No visit in 21 days</span><span class="s-c">Back this week</span></span></div></div>' +
          '<div style="position:relative"><ol class="weeks">' + weeks + '</ol><span class="gap"></span></div>' +
          '<div class="phone-msg"><span class="waiting">Aarav’s phone</span><div class="bubble" style="' + th.style + '"><span class="gc-tx"></span><span class="k">Offer from ' + esc(cafeName()) + '</span><p>We miss you. Your next ' + r.item + ' is on us this week.</p></div></div>' +
        '</div>' +
        '<button class="fake-btn" type="button" disabled>Send ‘we miss you’ offer</button>' +
        '<p class="wb-note">Not live yet. Shown so you know what’s next.</p>' +
      '</div>' +
      '<ol class="list-plain"><li><b>Live</b><span>Stamps and points from your staff, birthday treats, your look, your reward, who came back.</span></li>' +
      '<li><b>Next</b><span>Spot regulars who drifted. Send a ‘we miss you’ offer.</span></li></ol>' +
      '</section>';
  };
  BIND.next = function (main) {
    var story = $('#story', main); if (!story || calm()) return;
    var step = 0, t = 0, PLAN = [[1, 300], [2, 2300], [3, 1700], [4, 1700], [5, 2600]];
    var next = function () {
      var p = PLAN[step % PLAN.length]; step++;
      story.dataset.s = p[0];
      if (p[0] === 5) later(function () { var b = $('.weeks li.ret i', story); if (b) { var c = centre(b); FX.burst(c.x, c.y, { n: 10, colors: ['#FFC02E', '#0B4EA2'], speed: 160, r0: 10, r1: 26, rw: 1.5, size: 1.8, g: 200 }); } }, 120);
      t = setTimeout(next, p[1]);
    };
    whileVisible(story, next, function () { clearTimeout(t); });
  };

  /* ---------------------------------------------------------------- start */
  VIEWS.start = function () {
    var n = hasName() ? esc(cafeName()) : 'your café';
    var P = [[52, 'Barista House'], [28, 'Brew Times'], [22, 'Cafe Crew Brew']];
    return '<section class="view">' +
      '<p class="label kicker">No-cost trial</p>' +
      '<h1>Get more guests coming back.</h1>' +
      '<p class="lede">We set up ' + n + ' with your card, your look and your reward. Your staff stamp at the counter.</p>' +
      '<div class="big-actions">' +
        '<a class="bigbtn wa" data-wa target="_blank" rel="noopener" href="' + esc(waHref()) + '"><span><b>Start your no-cost trial</b><small>On WhatsApp · <span class="nw">' + CONTACT.waShown + '</span></small></span>' + I.arrow + '</a>' +
        '<a class="bigbtn em" data-mail href="' + esc(mailHref()) + '"><span><b>Or email us</b><small>' + CONTACT.email + '</small></span>' + I.arrow + '</a>' +
      '</div>' +
      '<section class="panel proof" id="proof" aria-labelledby="pf"><p class="label">Already working in Delhi NCR</p><h2 id="pf">Customers who came back within 30 days</h2>' +
        '<ol>' + P.map(function (p) { return '<li><span class="n" data-count="' + p[0] + '">' + p[0] + '%</span><span class="who">' + p[1] + '<small>Café · Delhi NCR</small></span><span class="bar" aria-hidden="true"><i style="--v:' + (p[0] / 100) + '"></i></span></li>'; }).join('') + '</ol>' +
        '<p class="foot-note">Results reported by each café.</p></section>' +
      '<div class="again"><a class="pillbtn" href="#guest">Play the guest again</a><a class="pillbtn" href="#make">Change your card</a></div>' +
      '</section>';
  };
  BIND.start = function (main) {
    var proof = $('#proof', main);
    var play = function () {
      if (proof.classList.contains('in')) return;
      proof.classList.add('in');
      if (calm()) return;
      $$('[data-count]', proof).forEach(function (el, i) { el.textContent = '0%'; later(function () { countUp(el, 0, +el.dataset.count, 1400, '%'); }, i * 160); });
    };
    if ('IntersectionObserver' in window && !calm()) {
      var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { play(); io.disconnect(); } }, { threshold: 0.35 });
      io.observe(proof); observers.push(io);
    } else play();
  };

  /* ---------------------------------------------------------------- chrome */
  function say(msg) { var l = $('#live'); l.textContent = ''; setTimeout(function () { l.textContent = msg; }, 30); }

  (function resetBtn() {
    var b = $('#reset'), t = 0;
    b.addEventListener('click', function () {
      if (!b.classList.contains('armed')) {
        b.classList.add('armed'); b.textContent = 'Tap again to clear';
        t = setTimeout(function () { b.classList.remove('armed'); b.textContent = 'Start over'; }, 3200);
        return;
      }
      clearTimeout(t); b.classList.remove('armed'); b.textContent = 'Start over';
      clearAll(); flags = {}; say('Cleared. Starting over.');
      if (location.hash === '#welcome' || !location.hash) render(); else location.hash = 'welcome';
    });
  })();

  (function soundBtn() {
    var b = $('#sound');
    var label = function () { b.setAttribute('aria-pressed', String(Snd.on)); b.setAttribute('aria-label', Snd.on ? 'Sound on. Turn off' : 'Sound off. Turn on'); };
    label();
    b.addEventListener('click', function () { Snd.set(!Snd.on); label(); Snd.play('tick'); });
  })();

  document.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches('input[type=text]')) document.body.classList.add('typing'); });
  document.addEventListener('focusout', function (e) { if (e.target.matches && e.target.matches('input[type=text]')) document.body.classList.remove('typing'); });

  var dockEl = $('#dock');
  var setDock = function () { document.documentElement.style.setProperty('--dock-h', dockEl.offsetHeight + 'px'); document.documentElement.style.setProperty('--top-h', $('#top').offsetHeight + 'px'); };
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(setDock); ro.observe(dockEl); ro.observe($('#top')); } else window.addEventListener('resize', setDock);

  var onScroll = function () { document.body.classList.toggle('scrolled', window.scrollY > 6); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('hashchange', function () { navigate(); onScroll(); });
  render();
  setDock();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitAll(document); });
})();
