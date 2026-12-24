/* nk-deco.js — タイトル画面などの飾り（2026-12）
   ・ねこといぬ（通年）：タイトル画面だけで小さく遊ぶ。対戦・プレイ中は出さない。pointer-events:none
   ・クリスマス（12/1〜12/26 JST のみ自動ON）：雪・ガーランド・サンタ帽・タイトルの飾り・ランキングの飾り。メリークリスマスの帯だけ 12/24〜12/26
   ・サンタがメニューの枠を登り、24〜26日はてっぺんで猫といぬへプレゼント（よろこぶ5＋おこる15。?xmasday=24 で確認）
   設定は <script data-*>：data-hide=対戦中を示すセレクタ / data-show=この画面が見えている時だけ季節の飾りを出す /
   data-hat=サンタ帽を載せる見出し / data-pets=ねこといぬを出す画面 / data-anchor=ねこといぬを歩かせる基準 / data-rank=ランキング画面
   ?xmas=1 / ?xmas=0 で強制ON/OFF（確認用）。localStorage は使わない。 */
(function () {
  'use strict';
  if (window.__nkDeco) return; window.__nkDeco = { pets: function () { return pets; }, top: function () { return petTop; }, parts: function () { return PARTS; }, acts: function () { return Object.keys(ACTS); }, start: function (k, n) { startAct(pets[k], n); }, greet: function () { return GREET_ON; }, season: function () { return XM; }, day: function () { return DAY; }, gift: function () { return GIFT; }, celeb: function () { return CELEB; }, climb: function () { return climbAnim; }, santaAt: function (clock) { window.__nkDecoHold = true; santaClock = clock; wallAt = -1e9; drawSantaLayer(0); return { cur: santaCur, box: santaBox() }; }, santaBox: function () { return santaBox(); }, santa: function () { return santaCur; }, story: function () { return pets ? { t: pets.storyT, ready: pets.ready, len: 24, dog: { x: pets.dog.x, dir: pets.dog.dir, vx: pets.dog.vx, act: pets.dog.act, j: pets.dog.j, rot: pets.dog.rot }, cat: { x: pets.cat.x, dir: pets.cat.dir, vx: pets.cat.vx, act: pets.cat.act, j: pets.cat.j, rot: pets.cat.rot } } : null; }, replay: function (T) {
    window.__nkDecoHold = true;
    if (!pets) return null;
    T = Math.max(0, T || 0);
    var dt = 1 / 60;
    if (pets._simT == null || T + 1e-9 < pets._simT) { placeStoryStart(); pets._simT = 0; }
    while (pets._simT + dt <= T + 1e-9) { stepStory(dt); pets._simT += dt; }
    if (T - pets._simT > 0.0005) { stepStory(T - pets._simT); pets._simT = T; }
    drawPets();
    return this.story();
  }, lane: function () { return lane(); }, gap: function () { return measureGap(); }, gapFix: function () { return gapFix; },
  gapScan: function (o) {
    o = o || {}; window.__nkDecoHold = true; var dt = 1 / 60, min = 1e9, at = null, n = 0, i;
    if (!o.act) { placeStoryStart(); pets._simT = 0; }
    var total = o.secs || 48;
    if (o.act) {
      placeStoryStart(); pets._simT = 0;
      var T0 = o.at || 0; while (pets.storyT < T0) { stepStory(dt); }
      startAct(pets[o.who || 'dog'], o.act); total = (ACTS[o.act].d > 20 ? 6 : ACTS[o.act].d) + 3;
    }
    gapFix = 0;
    for (i = 0; i * dt < total; i++) {
      stepPets(dt);
      if (i % 3 === 0) { var g = measureGap(); n++; if (g < min) { min = g; at = { i: i, t: +(i * dt).toFixed(2), story: +pets.storyT.toFixed(2), d: Math.round(pets.dog.x), c: Math.round(pets.cat.x) }; } }
    }
    return { min: +min.toFixed(1), at: at, samples: n, fixes: gapFix };
  }, boxes: function () {
      var hatsB = hats.filter(function (h) { return h.style.display !== 'none'; }).map(function (h) { return h.getBoundingClientRect(); });
      var badge = null;
      var santa = santaBox() || null;
      var pb = [];
      if (petOn && pets) pb = [petBoxVP(pets.dog), petBoxVP(pets.cat)];
      return { hats: hatsB, badge: badge, santa: santa, pets: pb, controls: ctlBoxes() };
    } };
  var SC = document.currentScript, DS = (SC && SC.dataset) || {};
  var SRC = (SC && SC.src) || '';
  var RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var doc = document.documentElement;

  /* ---- 期間（JST）：飾りは 12/1〜12/26、メリークリスマスの帯だけ 12/24〜12/26。?xmas=1 は全部強制ON ---- */
  function xmasForce() { var m = /[?&]xmas=([01])/.exec(location.search); return m ? m[1] === '1' : null; }
  function jstMD() {
    try {
      var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', month: '2-digit', day: '2-digit' }).formatToParts(new Date()), mo = 0, d = 0;
      p.forEach(function (x) { if (x.type === 'month') mo = +x.value; if (x.type === 'day') d = +x.value; });
      return [mo, d];
    } catch (e) { return [0, 0]; }
  }
  var dayParam = (function () { var m = /[?&]xmasday=(\d{1,2})/.exec(location.search); return m ? Math.max(1, Math.min(26, +m[1])) : 0; })();
    function inSeason() { var f = xmasForce(); if (f !== null) return f; if (dayParam) return true; var md = jstMD(); return md[0] === 12 && md[1] >= 1 && md[1] <= 26; }
  function inGreet() {
    var f = xmasForce(); if (f === false) return false;
    if (dayParam) return dayParam >= 24 && dayParam <= 26;
    if (f === true) return true;
    var md = jstMD(); return md[0] === 12 && md[1] >= 24 && md[1] <= 26;
  }
  function xmasDay() {
    if (dayParam) return dayParam;
    var md = jstMD();
    if (md[0] === 12 && md[1] >= 1 && md[1] <= 26) return md[1];
    return 0;
  }
  var XM = inSeason(), GREET_ON = inGreet(), DAY = xmasDay(), GIFT = XM && DAY >= 24, CELEB = XM && DAY >= 24;  /* 24–26: climb to the pets and celebrate, no fall */

  var GREET = { ja: 'メリークリスマス！', en: 'Merry Christmas!', 'zh-Hans': '圣诞快乐！', 'zh-Hant': '聖誕快樂！', ko: '메리 크리스마스!', es: '¡Feliz Navidad!', pt: 'Feliz Natal!', fr: 'Joyeux Noël !', de: 'Frohe Weihnachten!', it: 'Buon Natale!', ru: 'С Рождеством!', id: 'Selamat Natal!', th: 'สุขสันต์วันคริสต์มาส!', vi: 'Giáng sinh vui vẻ!', tr: 'Mutlu Noeller!', ar: 'عيد ميلاد مجيد!', hi: 'क्रिसमस की शुभकामनाएँ!', pl: 'Wesołych Świąt!' };
  function lang() {
    var c = '';
    try { c = localStorage.getItem('pitagora.lang') || localStorage.getItem('nkUiLang') || localStorage.getItem('beta_nkUiLang') || ''; } catch (e) {}
    if (!c) c = doc.lang || navigator.language || 'ja';
    if (c === 'zh') c = 'zh-Hans'; else if (c === 'zh-TW') c = 'zh-Hant';
    if (GREET[c]) return c;
    var l = c.slice(0, 2).toLowerCase();
    if (l === 'zh') return /hant|tw|hk|mo/i.test(c) ? 'zh-Hant' : 'zh-Hans';
    return GREET[l] ? l : 'ja';
  }

  function vis(sel) {
    if (!sel) return false;
    var L; try { L = document.querySelectorAll(sel); } catch (e) { return false; }
    for (var i = 0; i < L.length; i++) {
      var e = L[i];
      if (e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden') return true;
    }
    return false;
  }
  function visList(sel, max) {
    var out = [], L; try { L = document.querySelectorAll(sel); } catch (e) { return out; }
    for (var i = 0; i < L.length && out.length < max; i++) {
      var e = L[i], r = e.getClientRects();
      if (r.length && getComputedStyle(e).visibility !== 'hidden') out.push(e);
    }
    return out;
  }
  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; e.setAttribute('aria-hidden', 'true'); return e; }
  function fixedStyle(e, z) { var s = e.style; s.position = 'fixed'; s.left = '0'; s.top = '0'; s.pointerEvents = 'none'; s.zIndex = String(z); }

  var W = 0, H = 0, DPR = 1;
  function measure() { W = innerWidth; H = innerHeight; DPR = Math.min(2, window.devicePixelRatio || 1); }
  measure();

  /* ================= 雪 ================= */
  var snowCv = null, snowCtx = null, flakes = [], snowOn = false, bokehs = [], twinkles = [], logoR = null, titleOn = false;
  function initSnow() {
    snowCv = el('canvas', 'nk-snow'); fixedStyle(snowCv, 10000); snowCv.style.display = 'none';
    document.body.appendChild(snowCv); snowCtx = snowCv.getContext('2d');
    sizeSnow();
  }
  function sizeSnow() {
    if (!snowCv) return;
    snowCv.width = Math.round(W * DPR); snowCv.height = Math.round(H * DPR);
    snowCv.style.width = W + 'px'; snowCv.style.height = H + 'px';
    var n = Math.max(26, Math.min(80, Math.round(W * H / 24000)));
    flakes = [];
    for (var i = 0; i < n; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 0.9 + Math.random() * 2.3, v: 14 + Math.random() * 30, p: Math.random() * 6.28, s: 0.4 + Math.random() * 0.9, a: 0.5 + Math.random() * 0.4 });
    var bn = Math.max(8, Math.min(16, Math.round(W * H / 42000)));
    var cols = ['#ff6b6b', '#3ddc84', '#ffd166', '#ffffff', '#6cbcff'];
    bokehs = [];
    for (i = 0; i < bn; i++) bokehs.push({ x: Math.random() * W, y: Math.random() * H * 0.72, r: 10 + Math.random() * 26, p: Math.random() * 6.28, s: 0.15 + Math.random() * 0.25, a: 0.1 + Math.random() * 0.16, col: cols[i % cols.length], vx: 4 + Math.random() * 8 });
    twinkles = [];
    for (i = 0; i < 14; i++) twinkles.push({ ox: (Math.random() - 0.5) * 1.35, oy: (Math.random() - 0.6) * 1.15, ph: Math.random() * 6.28, sp: 1.6 + Math.random() * 2.2, sz: 1.2 + Math.random() * 1.8 });
  }
  function drawSnow(dt) {
    var c = snowCtx; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H);
    if (titleOn) {
      c.save(); try { c.filter = 'blur(7px)'; } catch (e) {}
      for (var i = 0; i < bokehs.length; i++) {
        var b = bokehs[i];
        if (dt && !RM) { b.p += b.s * dt; b.x += Math.sin(b.p) * b.vx * dt; b.y += Math.cos(b.p * 0.7) * 6 * dt; if (b.x < -40) b.x = W + 40; if (b.x > W + 40) b.x = -40; if (b.y < -40) b.y = H * 0.7; if (b.y > H * 0.8) b.y = -20; }
        c.globalAlpha = b.a * 1.35; c.fillStyle = b.col; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 6.2832); c.fill();
      }
      c.restore();
    }
    c.fillStyle = '#fff';
    for (i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      if (dt) { f.y += f.v * f.r / 2 * dt; f.p += f.s * dt; f.x += Math.sin(f.p) * 14 * dt; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } if (f.x < -4) f.x = W + 4; else if (f.x > W + 4) f.x = -4; }
      c.globalAlpha = f.a; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 6.2832); c.fill();
    }
    if (titleOn && logoR) {
      var lx = logoR.left + logoR.width / 2, ly = logoR.top + logoR.height * 0.35, lw = Math.max(80, logoR.width), lh = Math.max(28, logoR.height);
      for (i = 0; i < twinkles.length; i++) {
        var k = twinkles[i], tw = RM ? 0.7 : (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(performance.now() / 280 * k.sp + k.ph)));
        var sx = lx + k.ox * lw, sy = ly + k.oy * lh * 1.6;
        c.globalAlpha = tw; c.fillStyle = i % 3 === 1 ? '#ffe566' : '#fff';
        c.beginPath(); c.moveTo(sx, sy - k.sz * 2.1); c.lineTo(sx + k.sz * 0.55, sy); c.lineTo(sx, sy + k.sz * 2.1); c.lineTo(sx - k.sz * 0.55, sy); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(sx - k.sz * 2.1, sy); c.lineTo(sx, sy + k.sz * 0.55); c.lineTo(sx + k.sz * 2.1, sy); c.lineTo(sx, sy - k.sz * 0.55); c.closePath(); c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  /* ================= 飾り（ガーランド・光・桟） ================= */
  var garland, glow, cane, banner, hats = [];
  function svgUri(s) { return 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")'; }
  function initXmasDom() {
    var link = document.createElement('link'); link.rel = 'stylesheet';
    link.href = SRC.replace(/nk-deco\.js/, 'nk-deco.css'); document.head.appendChild(link);
    glow = el('div', 'xm-glow'); garland = el('div', 'xm-garland'); cane = el('div', 'xm-cane');
    garland.appendChild(el('i', 'xm-g-glow')); garland.appendChild(el('i', 'xm-g-a')); garland.appendChild(el('i', 'xm-g-b'));
    document.body.appendChild(glow); document.body.appendChild(cane); document.body.appendChild(garland);
    var cornerL = el('div', 'xm-corner xm-corner-l'), cornerR = el('div', 'xm-corner xm-corner-r');
    cornerL.innerHTML = TREE_L; cornerR.innerHTML = TREE_R;
    document.body.appendChild(cornerL); document.body.appendChild(cornerR);
    var bulb = function (x, col, y) {
      y = y || 14;
      return '<line x1="' + x + '" y1="' + (y - 6) + '" x2="' + x + '" y2="' + (y - 2.2) + '" stroke="#1a4a24" stroke-width="1.3"/>' +
        '<circle cx="' + x + '" cy="' + y + '" r="7" fill="' + col + '" opacity=".28"/>' +
        '<ellipse cx="' + x + '" cy="' + y + '" rx="3.1" ry="4.1" fill="' + col + '"/>' +
        '<ellipse cx="' + (x - 1) + '" cy="' + (y - 1.4) + '" rx="1" ry="1.5" fill="#fff" opacity=".85"/>';
    };
    var holly = function (x) {
      return '<path d="M' + (x-5) + ' 3C' + (x-3) + ' 0 ' + (x+1) + ' 1 ' + x + ' 5C' + (x+1) + ' 1 ' + (x+5) + ' 0 ' + (x+4) + ' 4C' + (x+6) + ' 6 ' + (x+2) + ' 8 ' + x + ' 6C' + (x-2) + ' 8 ' + (x-6) + ' 6 ' + (x-5) + ' 3Z" fill="#1f8a3a"/>' +
        '<circle cx="' + (x-1.2) + '" cy="6.2" r="1.1" fill="#d92b2b"/><circle cx="' + (x+1.4) + '" cy="6.6" r="1.1" fill="#d92b2b"/>';
    };
    var wire = '<path d="M0 2.2Q12 11 24 2.2Q36 11 48 2.2Q60 11 72 2.2Q84 11 96 2.2" fill="none" stroke="#c9a227" stroke-width="2.2"/>' +
      '<path d="M0 2.2Q12 11 24 2.2Q36 11 48 2.2Q60 11 72 2.2Q84 11 96 2.2" fill="none" stroke="#1a4a24" stroke-width="1.15"/>';
    var A = '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="24" viewBox="0 0 96 24">' + wire + holly(24) + bulb(12, '#ff3a3a') + bulb(60, '#2ee36a') + '</svg>';
    var B = '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="24" viewBox="0 0 96 24">' + holly(72) + bulb(36, '#ffd23a') + bulb(84, '#5ab0ff') + '</svg>';
    var G = '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="24" viewBox="0 0 96 24">' + bulb(12, '#ff3a3a') + bulb(36, '#ffd23a') + bulb(60, '#2ee36a') + bulb(84, '#5ab0ff') + '</svg>';
    garland.children[0].style.backgroundImage = svgUri(G);
    garland.children[1].style.backgroundImage = svgUri(A);
    garland.children[2].style.backgroundImage = svgUri(B);
  }
  var TREE_L = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 70" width="72" height="70">' +
    '<ellipse cx="28" cy="64" rx="26" ry="7" fill="#fff" opacity=".92"/>' +
    '<ellipse cx="48" cy="66" rx="18" ry="5" fill="#fff"/>' +
    '<rect x="25" y="54" width="7" height="10" rx="1" fill="#7a4a22"/>' +
    '<path d="M28.5 14 L42 40 L15 40 Z" fill="#1b7a38"/><path d="M28.5 24 L45 50 L12 50 Z" fill="#196c32"/><path d="M28.5 34 L47 58 L10 58 Z" fill="#165c2c"/>' +
    '<path d="M28.5 14 L38 36 L19 36 Z" fill="#2e9a4c" opacity=".55"/>' +
    '<polygon points="28.5,6 30.2,11.2 35.6,11.4 31.3,14.6 32.7,19.8 28.5,16.8 24.3,19.8 25.7,14.6 21.4,11.4 26.8,11.2" fill="#ffd447" stroke="#e8b000" stroke-width=".4"/>' +
    '<circle cx="22" cy="38" r="2" fill="#e63946"/><circle cx="34" cy="34" r="1.8" fill="#ffd23a"/><circle cx="26" cy="48" r="2" fill="#5ab0ff"/><circle cx="37" cy="50" r="1.7" fill="#e63946"/><circle cx="20" cy="54" r="1.6" fill="#ffd23a"/>' +
    '<rect x="42" y="52" width="14" height="11" rx="1" fill="#c1272d"/><rect x="42" y="56" width="14" height="3" fill="#ffd23a"/><rect x="47.5" y="52" width="3" height="11" fill="#ffd23a"/>' +
    '<rect x="54" y="57" width="11" height="8" rx="1" fill="#1f6f3a"/><rect x="54" y="60" width="11" height="2.2" fill="#ffd23a"/><rect x="58" y="57" width="2.4" height="8" fill="#ffd23a"/>' +
    '</svg>';
  var TREE_R = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 48" width="56" height="48">' +
    '<ellipse cx="30" cy="43" rx="24" ry="6" fill="#fff" opacity=".92"/>' +
    '<rect x="10" y="31" width="13" height="10" rx="1" fill="#2a4d8f"/><rect x="10" y="35" width="13" height="2.4" fill="#ffd23a"/><rect x="15" y="31" width="2.6" height="10" fill="#ffd23a"/>' +
    '<rect x="22" y="35" width="11" height="8" rx="1" fill="#c1272d"/><rect x="22" y="38" width="11" height="2" fill="#ffd23a"/><rect x="26" y="35" width="2.2" height="8" fill="#ffd23a"/>' +
    '<path d="M46 14 L54 32 L38 32 Z" fill="#1b7a38"/><path d="M46 22 L56 40 L36 40 Z" fill="#165c2c"/><rect x="44" y="39" width="5" height="6" fill="#7a4a22"/>' +
    '<polygon points="46,8 47.2,12 51.4,12.1 48,14.6 49.1,18.6 46,16.3 42.9,18.6 44,14.6 40.6,12.1 44.8,12" fill="#ffd447"/>' +
    '</svg>';
  var HAT = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 56"><defs><linearGradient id="h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4d4d"/><stop offset="1" stop-color="#c01020"/></linearGradient></defs>' +
    '<path d="M8 40C10 16 30 2 50 8C58 11 61 18 61 26C56 23 50 26 51 34L54 41Z" fill="url(#h)"/>' +
    '<path d="M16 37C18 20 32 8 48 10C36 16 26 26 24 38Z" fill="#ff8a7a" opacity=".45"/>' +
    '<rect x="3" y="37" width="56" height="13" rx="6.5" fill="#fff"/><rect x="6" y="39" width="50" height="5" rx="2.5" fill="#fff6f6" opacity=".7"/>' +
    '<circle cx="59" cy="24" r="7.2" fill="#fff"/><circle cx="57.5" cy="22.2" r="2.4" fill="#fff" opacity=".9"/>' +
    '<circle cx="20" cy="43.5" r="1.1" fill="#e8e8e8"/><circle cx="32" cy="44" r="1.1" fill="#e8e8e8"/><circle cx="44" cy="43.5" r="1.1" fill="#e8e8e8"/></svg>';
  var HAT_URI = svgUri(HAT);

  var CTL_SEL = '.nk-lang-wrap,.nk-lang-btn,.nk-lang-lbl,.nk-lang-list,.langwrap,#lang,#lang2,label.langwrap,.sub-back,.backbtn,[data-back],#btnHome,#rpBack,#btn-ranking-back,.sumaho-corner,#menu-pt';
  function unionBox(e) {
    var r = e.getBoundingClientRect(), box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom }, k, i, cr, st;
    k = e.querySelectorAll('*');
    for (i = 0; i < k.length; i++) {
      st = getComputedStyle(k[i]);
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      cr = k[i].getBoundingClientRect();
      if (cr.width < 1 || cr.height < 1) continue;
      if (cr.left < box.left) box.left = cr.left;
      if (cr.top < box.top) box.top = cr.top;
      if (cr.right > box.right) box.right = cr.right;
      if (cr.bottom > box.bottom) box.bottom = cr.bottom;
    }
    return box;
  }
  function ctlBoxes() {
    var out = [], L, seen = []; try { L = document.querySelectorAll(CTL_SEL); } catch (e) { return out; }
    for (var i = 0; i < L.length; i++) {
      var e = L[i];
      if (e.classList && e.classList.contains('nk-lang-list') && !e.classList.contains('open') && getComputedStyle(e).display === 'none') continue;
      if (getComputedStyle(e).visibility === 'hidden') continue;
      var r = unionBox(e);
      if (r.right - r.left > 2 && r.bottom - r.top > 2 && r.bottom > 0 && r.top < H) {
        var key = [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)].join(',');
        if (seen.indexOf(key) >= 0) continue;
        seen.push(key);
        out.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, sel: e.className || e.id || e.tagName });
      }
    }
    return out;
  }
  function hitsCtl(box, pad) {
    pad = pad == null ? 4 : pad;
    var C = ctlBoxes(), i, b;
    for (i = 0; i < C.length; i++) {
      b = C[i];
      if (box.left < b.right + pad && box.right > b.left - pad && box.top < b.bottom + pad && box.bottom > b.top - pad) return b;
    }
    return null;
  }
  function petScale(p) { return p && p.k === 'cat' ? 0.7 : 1; }
  function petBoxVP(p) {
    var sc = petScale(p), j = (p.j || 0) * sc, w = 24 * sc, h = 40 * sc;
    return { left: p.x + (p.shx || 0) - w, right: p.x + (p.shx || 0) + w * 1.15, top: petTop + GY - j - h, bottom: petTop + GY + 4 };
  }
  function xBlocked(x, sc) {
    var w = 24 * sc;
    return !!hitsCtl({ left: x - w, right: x + w, top: petTop + 8, bottom: petTop + PH - 4 }, 6);
  }

  function firstTextRect(e) {
    var w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, null), n, skip = '.nk-lang-wrap,.nk-lang-list,.nk-lang-lbl,.langwrap,#lang,#lang2';
    var best = null, ba = 0;
    while ((n = w.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      if (n.parentElement && n.parentElement.closest(skip)) continue;
      var r = document.createRange(); r.selectNodeContents(n);
      var rs = r.getClientRects();
      for (var i = 0; i < rs.length; i++) {
        var a = rs[i].width * rs[i].height;
        if (rs[i].width > 0 && a > ba) { ba = a; best = rs[i]; }
      }
    }
    return best;
  }
  function placeHats() {
    var sels = (DS.hat || 'h1').split('|'), targets = [];
    sels.forEach(function (s) { visList(s, 3).forEach(function (t) { if (targets.length < 3 && targets.indexOf(t) < 0) targets.push(t); }); });
    for (var i = 0; i < targets.length; i++) {
      var h = hats[i]; if (!h) { h = hats[i] = el('div', 'xm-hat'); fixedStyle(h, 10001); var inn = el('i', 'xm-hat-in'); inn.style.backgroundImage = HAT_URI; inn.style.backgroundSize = 'contain'; inn.style.backgroundRepeat = 'no-repeat'; h.appendChild(inn); document.body.appendChild(h); }
      var t = targets[i], r = firstTextRect(t) || t.getBoundingClientRect();
      if (i === 0) logoR = r;
      var top = document.elementFromPoint(Math.min(W - 1, Math.max(0, r.left + r.width / 2)), Math.min(H - 1, Math.max(0, r.top + r.height / 2)));
      if (top && getComputedStyle(t).pointerEvents !== 'none' && !(t === top || t.contains(top) || top.contains(t))) { h.style.display = 'none'; continue; }
      var rtl = getComputedStyle(t).direction === 'rtl';
      var sz = Math.max(16, Math.min(34, r.height * 0.62));
      var y = Math.max(0, r.top - sz * 0.48);
      var hatBox = function (x, y, sz) { return { left: x - 2, top: y - 2, right: x + sz + 2, bottom: y + sz * 50 / 60 + 2 }; };
      function startX(sz, y) {
        var x = rtl ? r.right - sz * 0.62 : r.left + Math.min(8, Math.max(2, r.width * 0.04));
        var C = ctlBoxes(), i, b;
        for (i = 0; i < C.length; i++) {
          b = C[i];
          if (y < b.bottom + 10 && y + sz * 50 / 60 > b.top - 10) {
            if (!rtl && b.right + 10 > x) x = b.right + 10;
            if (rtl && b.left - 10 < x + sz) x = b.left - 10 - sz;
          }
        }
        return x;
      }
      var x = startX(sz, y), tries = 0;
      while (hitsCtl(hatBox(x, y, sz), 10) && tries < 24) {
        tries++;
        if (rtl) x -= 8; else x += 8;
        if ((!rtl && x + sz > r.right + 4) || (rtl && x < r.left - 4)) {
          if (sz <= 14) break;
          sz = Math.max(14, sz * 0.82);
          y = Math.max(0, r.top - sz * 0.4);
          x = startX(sz, y);
        }
      }
      if (y > H || x < -sz || x > W || x + sz < r.left - 8 || x > r.right + 8 || hitsCtl(hatBox(x, y, sz), 10)) { h.style.display = 'none'; continue; }
      h.style.display = ''; h.style.width = sz + 'px'; h.style.height = sz * 50 / 60 + 'px';
      h.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) rotate(' + (rtl ? 10 : -10) + 'deg)';
    }
    for (var j = targets.length; j < hats.length; j++) hats[j].style.display = 'none';
  }
  var bannerT = 0, bannerShown = 0, rankSeen = false;
  function showBanner() {
    if (!banner) { banner = el('div', 'xm-banner'); document.body.appendChild(banner); }
    banner.textContent = '★ ' + GREET[lang()] + ' ★';
    banner.classList.remove('xm-show'); void banner.offsetWidth; banner.classList.add('xm-show');
    clearTimeout(bannerT); bannerT = setTimeout(function () { banner.classList.remove('xm-show'); }, RM ? 3500 : 5200);
  }

  /* ================= ねこといぬ ================= */
  var petCv = null, petCtx = null, pets = null, petOn = false, PH = 100, GY = PH - 6, petTop = 0, DT = 0.03, PARTS = [];
  var PI = Math.PI, ACTS = {};
  function initPets() {
    petCv = el('canvas', 'nk-pets'); fixedStyle(petCv, 9998); petCv.style.display = 'none';
    document.body.appendChild(petCv); petCtx = petCv.getContext('2d'); sizePets();
    pets = { dog: mk('dog', 0), cat: mk('cat', 0), storyT: 0, ready: 0 }; reset(pets.dog); reset(pets.cat);
  }
  function sizePets() {
    if (!petCv) return;
    petCv.width = Math.round(W * DPR); petCv.height = Math.round(PH * DPR);
    petCv.style.width = W + 'px'; petCv.style.height = PH + 'px';
  }
  function mk(k, x) { return { k: k, x: x, dir: 1, act: null, last: '', t: 0, d: 1, f: 0, ph: k === 'cat' ? 0.4 : 0, blink: 0, x0: x, ph2: 0, vx: 0, turnT: 0 }; }
  function reset(p) { p.j = 0; p.rot = 0; p.sx = 1; p.sy = 1; p.shx = 0; p.tilt = 0; p.paws = 0; p.paw1 = 0; p.wagK = 1; p.eyes = 0; p.open = 0; p.rpx = 0; p.rpy = -12; p.behind = false; p.mv = false; p.leg = false; p.sit = 0; }
  function startAct(p, name) { var a = ACTS[name]; if (!a) return; p.act = name; p.t = 0; p.d = a.d; p.f = 0; p.ph2 = 0; p.x0 = p.x; p.last = name; if (a.init) a.init(p); }
  var EP = { heart: 1, star: 1, z: 1, note: 1, drop: 1, puff: 1, bubble: 1 };
  function emit(type, x, y, o) { o = o || {}; PARTS.push({ type: type, x: x, y: y, vx: o.vx || 0, vy: o.vy == null ? -18 : o.vy, g: o.g || 0, t: 0, life: o.life || 1.1, size: o.size || 6, icon: o.icon, follow: o.follow, ox: o.ox || 0, oy: o.oy || 0, col: o.col }); if (PARTS.length > 60) PARTS.shift(); }
  function hearts(p, n) { for (var i = 0; i < n; i++) emit('heart', p.x + (Math.random() - 0.5) * 22, PH - 6 - 34 - (p.j || 0), { vx: (Math.random() - 0.5) * 30, vy: -22 - Math.random() * 14, size: 4 + Math.random() * 3, life: 1.2 }); }
  function sparks(p, n, h) { for (var i = 0; i < n; i++) emit('star', p.x + (Math.random() - 0.5) * 34, PH - 6 - (h == null ? 22 : h) + (Math.random() - 0.5) * 20, { vx: (Math.random() - 0.5) * 10, vy: -8, size: 3 + Math.random() * 2.5, life: 0.9 }); }
  function once(p, k) { var b = 1 << k; if (p.f & b) return false; p.f |= b; return true; }
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function A(name, d, upd, init) { ACTS[name] = { d: d, upd: upd, init: init }; }
  A('jump', 0.75, function (p, u, dt) { p.j = 24 * 4 * u * (1 - u); p.x += p.dir * 40 * dt; p.mv = true; if (u > 0.5 && once(p, 0)) sparks(p, 2, 38); });
  A('doubleJump', 1.1, function (p, u) { p.j = 16 * Math.abs(Math.sin(u * 2 * PI)); });
  A('spin', 0.9, function (p, u) { p.sx = Math.cos(u * 4 * PI); p.j = 7 * Math.sin(PI * u); });
  A('roll', 1.0, function (p, u, dt) { p.rot = u * 2 * PI; p.x += p.dir * 34 * dt; });
  A('wag', 2.0, function (p, u) { p.wagK = 3.2; p.rot = -0.18; p.rpx = -9; p.rpy = 0; p.open = 1; if (u > 0.3 && once(p, 0)) hearts(p, 2); });
  A('beg', 2.0, function (p, u) { p.rot = -0.62 * ease(u * 8); p.rpx = -9; p.rpy = 0; p.paws = 1; p.wagK = 2; p.open = 1; if (u > 0.5 && once(p, 0)) hearts(p, 2); });
  A('heartPop', 1.0, function (p, u) { p.j = 7 * Math.sin(PI * Math.min(1, u * 2.4)); p.eyes = 1; if (u > 0.15 && once(p, 0)) hearts(p, 5); });
  A('sneeze', 1.2, function (p, u) {
    if (u < 0.5) { p.tilt = -0.55 * ease(u * 2.4); p.eyes = u > 0.3 ? 1 : 0; }
    else { p.tilt = 0.5 * (1 - ease((u - 0.5) * 3)); p.sy = 0.88 + 0.12 * ease((u - 0.5) * 3); p.shx = -p.dir * 3 * (1 - ease((u - 0.5) * 3)); p.eyes = 1; p.open = 1;
      if (once(p, 0)) { for (var i = 0; i < 5; i++) emit('puff', p.x + p.dir * 24, PH - 6 - 26 + (Math.random() - 0.5) * 8, { vx: p.dir * (20 + Math.random() * 30), vy: -6, size: 2 + Math.random() * 1.6, life: 0.5 }); } }
  });
  A('stretch', 1.8, function (p, u) { var e = Math.sin(PI * Math.min(1, u * 1.15)); p.rot = 0.32 * e; p.rpx = 10; p.rpy = 0; p.sx = 1 + 0.1 * e; p.eyes = e > 0.5 ? 1 : 0; p.open = e > 0.6 ? 1 : 0; });
  A('sleep', 3.2, function (p, u) { p.sy = u < 0.88 ? 0.62 : 0.62 + 0.38 * ease((u - 0.88) / 0.12); p.eyes = 1; p.wagK = 0.2; if (Math.floor(p.t / 0.8) > p.ph2) { p.ph2 = Math.floor(p.t / 0.8); emit('z', p.x + p.dir * 16, PH - 6 - 22, { vx: p.dir * 6, vy: -12, size: 7 + p.ph2, life: 1.5 }); } });
  A('flip', 0.9, function (p, u, dt) { p.j = 26 * 4 * u * (1 - u); p.rot = -u * 2 * PI; p.x += p.dir * 20 * dt; });
  A('hide', 2.4, function (p, u, o) {
    p.behind = true; var side = p.x0 < o.x ? -1 : 1, tx = o.x + side * (MINC + 6);
    if (u < 0.3) p.x = p.x0 + (tx - p.x0) * ease(u / 0.3); else if (u < 0.75) { p.x = tx; p.sy = 0.62; p.eyes = 1; } else p.x = tx + (p.x0 - tx) * ease((u - 0.75) / 0.25);
    p.mv = (u < 0.3 || u > 0.75); p.dir = (p.x < o.x ? 1 : -1);
  });
  A('chaseTail', 1.8, function (p, u) { p.sx = Math.cos(u * 10 * PI); p.j = 4 * Math.abs(Math.sin(u * 10 * PI)); p.wagK = 4; p.mv = true; });
  A('bubble', 1.8, function (p, u) { p.open = u < 0.7 ? 1 : 0; p.j = u < 0.2 ? 5 * Math.sin(u * 5 * PI) : 0; p.tilt = u < 0.7 ? -0.25 : 0; },
    function (p) { emit('bubble', 0, 0, { follow: p, ox: p.dir * 14, oy: -50, life: 1.7, icon: p.k === 'dog' ? ['note', 'bone', 'excl'][Math.floor(Math.random() * 3)] : ['fish', 'heart', 'note'][Math.floor(Math.random() * 3)] }); });
  A('highFive', 1.0, function (p, u, o) {
    p.j = 14 * 4 * u * (1 - u); p.paws = (u > 0.3 && u < 0.75) ? 1 : 0; p.dir = (o.x >= p.x ? 1 : -1);
    if (u > 0.45 && p.x <= o.x && once(p, 0)) { var mx = (p.x + o.x) / 2; for (var i = 0; i < 4; i++) emit('star', mx + (Math.random() - 0.5) * 8, PH - 6 - 36, { vx: (Math.random() - 0.5) * 50, vy: -20 - Math.random() * 15, size: 3 + Math.random() * 2, life: 0.7 }); }
  }, function (p) { var o = p.k === 'dog' ? pets.cat : pets.dog; p.dir = (o.x >= p.x ? 1 : -1); if (o.act !== 'highFive') { startAct(o, 'highFive'); o.dir = (p.x >= o.x ? 1 : -1); } });
  A('bellyUp', 2.4, function (p, u) { var r = PI * Math.min(1, u * 6); if (u > 0.86) r = PI * (1 - ease((u - 0.86) / 0.14)); p.rot = r; p.eyes = 1; p.open = 1; p.leg = r > 1; p.shx = 0; if (u > 0.4 && once(p, 0)) hearts(p, 3); });
  A('shake', 1.0, function (p, u) { p.shx = Math.sin(u * 62) * 3; p.rot = Math.sin(u * 46) * 0.1; p.rpx = 0; p.rpy = 0; p.eyes = 1; if (Math.floor(u * 7) > p.ph2) { p.ph2 = Math.floor(u * 7); emit('drop', p.x + (Math.random() - 0.5) * 36, PH - 6 - 24, { vx: (Math.random() - 0.5) * 80, vy: -20, g: 120, size: 1.8, life: 0.6 }); } });
  A('purr', 2.2, function (p, u) { p.rot = -0.12; p.rpx = -9; p.rpy = 0; p.eyes = 1; p.sy = 1 + 0.03 * Math.sin(u * 45); if (Math.floor(p.t / 0.35) > p.ph2) { p.ph2 = Math.floor(p.t / 0.35); sparks(p, 1, 26); } });
  A('dance', 2.2, function (p, u) { p.rot = Math.sin(u * 6 * PI * 1.5) * 0.22; p.rpx = 0; p.rpy = 0; p.j = 6 * Math.abs(Math.sin(u * 9 * PI * 0.5 * 2)); p.paws = 0.6; p.leg = true; p.open = 1;
    if (Math.floor(p.t / 0.5) > p.ph2) { p.ph2 = Math.floor(p.t / 0.5); emit('note', p.x + (Math.random() - 0.5) * 24, PH - 6 - 40, { vx: (Math.random() - 0.5) * 20, vy: -16, size: 9, life: 1.1 }); } });
  A('bounce', 1.3, function (p, u) { var s = Math.abs(Math.sin(u * 3 * PI)); p.j = 15 * s; p.sy = 1 - 0.2 * (1 - s) * (1 - s); p.sx = 1 + 0.12 * (1 - s) * (1 - s); });
  A('runOff', 99, function (p, u, o) {
    var lo = 18, hi = W - 18; p.mv = true;
    if (!p.ph2) { if (!p.aux) { p.aux = (o && o.x > p.x) ? -1 : 1; } p.dir = p.aux; p.x += p.dir * 230 * DT; if (p.x <= lo || p.x >= hi) { p.ph2 = 1; p.dir = -p.dir; } }
    else { p.x += p.dir * 200 * DT; if ((p.dir > 0 && p.x >= p.x0) || (p.dir < 0 && p.x <= p.x0)) { p.x = p.x0; p.aux = 0; p.t = p.d; } }
    if (p.t > 6) { p.aux = 0; p.t = p.d; }
  }, function (p) { p.aux = 0; });
  A('pounce', 1.0, function (p, u, dt) { if (u < 0.3) { p.sy = 0.82; p.rot = 0.12; p.rpx = 10; p.rpy = 0; p.wagK = 4; } else { var v = (u - 0.3) / 0.7; p.j = 20 * 4 * v * (1 - v); p.x += p.dir * 90 * dt; p.mv = true; } });
  A('paw', 1.6, function (p) { p.paw1 = 1; p.open = 0; });
  A('sit', 2.0, function (p) { p.rot = -0.15; p.rpx = -9; p.rpy = 0; p.wagK = 1.6; });
  var AUTO = ['jump', 'roll', 'paw', 'sit', 'wag', 'stretch', 'bounce', 'dance', 'doubleJump', 'spin', 'beg', 'pounce'];
  var TAP = ['jump', 'doubleJump', 'spin', 'roll', 'wag', 'beg', 'heartPop', 'sneeze', 'stretch', 'sleep', 'flip', 'hide', 'chaseTail', 'bubble', 'highFive', 'bellyUp', 'shake', 'purr', 'dance', 'bounce', 'runOff', 'pounce'];
  /* Choreographed play loop (~24s). No random roam / turn / act selection. */
  var STORY_LEN = 24;
  function lane() {
    var lo = 26, hi = W - 26, C = ctlBoxes(), i, b, bandT = petTop + 4, bandB = petTop + PH;
    for (i = 0; i < C.length; i++) {
      b = C[i];
      if (b.bottom < bandT - 8 || b.top > bandB + 8) continue;
      if (b.right < W * 0.5) lo = Math.max(lo, b.right + 32);
      else hi = Math.min(hi, b.left - 32);
    }
    if (hi - lo < 120) { lo = 26; hi = W - 26; }
    if (hi - lo > 340) { var ex = (hi - lo - 340) / 2; lo += ex; hi -= ex; }  /* same stage size on every screen */
    return { lo: lo, hi: hi, mid: (lo + hi) * 0.5, span: hi - lo };
  }
  function atX(k) { var L = lane(); return L.lo + L.span * k; }
  /* Pets never overlap: centres stay at least MINC px apart (sprite half-widths ≈ 26 + 18, plus a clear gap). */
  var MINC = 72, gapFix = 0;
  function sepPets(mover, other) {
    var dx = mover.x - other.x;
    if (Math.abs(dx) >= MINC) return;
    var sgn = dx === 0 ? (mover.x < W / 2 ? -1 : 1) : (dx > 0 ? 1 : -1);
    var nx = other.x + sgn * MINC, L = lane();
    if (nx < 18 || nx > W - 18) { sgn = -sgn; nx = other.x + sgn * MINC; }
    mover.x = Math.max(18, Math.min(W - 18, nx));
    if ((sgn > 0 && mover.vx < 0) || (sgn < 0 && mover.vx > 0)) mover.vx = 0;
    gapFix++;
  }
  function easeOut(u) { u = Math.max(0, Math.min(1, u)); return 1 - (1 - u) * (1 - u); }
  function hop(h, peak) { if (h <= 0 || h >= 1) return 0; return (peak || 16) * 4 * h * (1 - h); }
  function blinkTick(p, dt, period) {
    p.blink -= dt;
    if (p.blink < -(period || 3.2)) p.blink = 0.12;
  }
  function faceAndGo(p, tx, dt, maxSp, acc) {
    acc = acc || 220;
    maxSp = maxSp || 72;
    if (p.turnT > 0) { p.turnT -= dt; p.vx = 0; p.mv = false; p.leg = false; return Math.abs(tx - p.x) < 3; }
    var dx = tx - p.x, dist = Math.abs(dx);
    var want = dist < 2.2 ? p.dir : (dx > 0 ? 1 : -1);
    if (dist < 10 && want !== p.dir) {
      /* too small a gap to bother turning around */
      p.vx = 0; p.mv = false; p.leg = false;
      return dist < 2;
    }
    if (want !== p.dir && Math.abs(p.vx) > 7) {
      if (p.vx > 0) p.vx = Math.max(0, p.vx - acc * 1.6 * dt);
      else p.vx = Math.min(0, p.vx + acc * 1.6 * dt);
      p.x += p.vx * dt;
      p.mv = Math.abs(p.vx) > 5;
      p.leg = p.mv;
      return false;
    }
    if (want !== p.dir) {
      p.dir = want;
      p.vx = 0;
      p.turnT = 0.22;
      p.mv = false;
      p.leg = false;
      return false;
    }
    if (dist < 1.6) {
      p.x = tx; p.vx = 0; p.mv = false; p.leg = false;
      return true;
    }
    var vmax = maxSp;
    var stopD = Math.max(36, (maxSp * maxSp) / (1.2 * acc));
    if (dist < stopD) vmax = Math.max(10, maxSp * Math.sqrt(Math.max(0.04, dist / stopD)));
    var des = want * vmax;
    if (p.vx < des) p.vx = Math.min(des, p.vx + acc * dt);
    else p.vx = Math.max(des, p.vx - acc * dt);
    p.x += p.vx * dt;
    if ((want > 0 && p.x > tx) || (want < 0 && p.x < tx)) { p.x = tx; p.vx = 0; }
    if (p.dir > 0 && p.vx < 0) p.vx = 0;
    if (p.dir < 0 && p.vx > 0) p.vx = 0;
    p.mv = Math.abs(p.vx) > 5;
    p.leg = p.mv;
    return Math.abs(tx - p.x) < 2;
  }
  /* Keep a non-zero cruise speed when tracking a moving target (no per-frame stop). */
  function follow(p, tx, dt, maxSp, acc) {
    acc = acc || 240;
    maxSp = maxSp || 80;
    if (p.turnT > 0) { p.turnT -= dt; p.vx = 0; p.mv = false; p.leg = false; return Math.abs(tx - p.x) < 3; }
    var dx = tx - p.x, dist = Math.abs(dx);
    var want = dist < 1.5 ? p.dir : (dx > 0 ? 1 : -1);
    if (dist < 10 && want !== p.dir) {
      p.vx = 0; p.mv = false; p.leg = false;
      return dist < 4;
    }
    if (want !== p.dir && Math.abs(p.vx) > 7) {
      if (p.vx > 0) p.vx = Math.max(0, p.vx - acc * 1.6 * dt);
      else p.vx = Math.min(0, p.vx + acc * 1.6 * dt);
      p.x += p.vx * dt;
      p.mv = Math.abs(p.vx) > 5;
      p.leg = p.mv;
      return false;
    }
    if (want !== p.dir) {
      p.dir = want; p.vx = 0; p.turnT = 0.22; p.mv = false; p.leg = false;
      return false;
    }
    var des = Math.max(-maxSp, Math.min(maxSp, dx / 0.16));
    if (des * p.dir < 0) des = 0;
    if (p.vx < des) p.vx = Math.min(des, p.vx + acc * dt);
    else p.vx = Math.max(des, p.vx - acc * dt);
    if (p.dir > 0 && p.vx < 0) p.vx = 0;
    if (p.dir < 0 && p.vx > 0) p.vx = 0;
    p.x += p.vx * dt;
    p.mv = Math.abs(p.vx) > 6;
    p.leg = p.mv;
    return dist < 4;
  }
  function standStill(p, dt) {
    if (p.turnT > 0) p.turnT -= dt;
    if (Math.abs(p.vx) > 1) {
      var acc = 240;
      if (p.vx > 0) p.vx = Math.max(0, p.vx - acc * dt);
      else p.vx = Math.min(0, p.vx + acc * dt);
      p.x += p.vx * dt;
      p.mv = Math.abs(p.vx) > 5;
      p.leg = p.mv;
    } else { p.vx = 0; p.mv = false; p.leg = false; }
  }
  function faceTo(p, dir, dt) {
    if (p.dir === dir) { standStill(p, dt); return true; }
    standStill(p, dt);
    if (Math.abs(p.vx) <= 7 && p.turnT <= 0) { p.dir = dir; p.turnT = 0.2; p.vx = 0; }
    return false;
  }
  function clampLane(p) {
    var L = lane(), sc = petScale(p), lo = L.lo, hi = L.hi;
    if (p.x < lo) { p.x = lo; if (p.vx < 0) p.vx = 0; }
    if (p.x > hi) { p.x = hi; if (p.vx > 0) p.vx = 0; }
    if (xBlocked(p.x, sc)) {
      var g = 0;
      while (xBlocked(p.x, sc) && g < 20) {
        p.x += (p.x < L.mid ? 1 : -1) * 8;
        g++;
      }
      p.vx = 0;
    }
  }
  function homeX() { var L = lane(), d = L.lo + Math.min(40, L.span * 0.1); return { d: d, c: d + 104 }; }
  function placeStoryStart() {
    var d = pets.dog, c = pets.cat, h = homeX();
    d.x = h.d; c.x = h.c;
    d.dir = 1; c.dir = 1;
    d.vx = 0; c.vx = 0; d.turnT = 0; c.turnT = 0; d.ph = 0; c.ph = 0.4;
    reset(d); reset(c);
    pets.storyT = 0; pets.ready = 1;
  }
  function sitPose(p) { p.sit = 1; p.rot = -0.28; p.rpx = -7; p.rpy = 3; p.sy = 0.90; p.j = 0; p.mv = false; p.leg = false; }
  function stepStory(dt) {
    var P = pets, d = P.dog, c = P.cat, t, u, L = lane(), h = homeX();
    if (!P.ready || !W) placeStoryStart();
    P.storyT += dt;
    if (P.storyT >= STORY_LEN) P.storyT -= STORY_LEN;
    t = P.storyT;
    reset(d); reset(c);
    blinkTick(d, dt, 3.4); blinkTick(c, dt, 2.7);
    var far = L.hi - 6;                       /* cat's stage-right spot */
    var dPlay = far - 80;                     /* dog stays 80px from the cat while playing */
    var cRest = Math.max(L.lo + 100, L.lo + L.span * 0.62), dRest = cRest - 84;

    /* 0–1.8  notice */
    if (t < 1.8) {
      u = t / 1.8;
      faceAndGo(d, h.d, dt, 40, 180); faceAndGo(c, h.c, dt, 40, 180);
      faceTo(d, 1, dt);
      if (t < 0.7) faceTo(c, 1, dt); else faceTo(c, -1, dt);
      d.wagK = 0.7 + 0.5 * u; c.wagK = 0.5; c.tilt = t > 0.7 ? 0.12 : 0;
    }
    /* 1.8–2.5  dog play-bows; cat crouches and turns to flee */
    else if (t < 2.5) {
      u = (t - 1.8) / 0.7;
      standStill(d, dt); standStill(c, dt);
      faceTo(d, 1, dt);
      if (u < 0.45) faceTo(c, -1, dt); else faceTo(c, 1, dt);
      d.sy = 1 - 0.14 * easeOut(Math.min(1, u * 1.4)); d.rot = 0.22 * easeOut(Math.min(1, u * 1.4));
      d.wagK = 1.8; d.paws = 1;
      c.sy = 1 - 0.08 * u; c.tilt = 0.16; c.wagK = 0.3;
    }
    /* 2.5–5.0  chase: cat runs right, dog follows a respectful 84px behind */
    else if (t < 5.0) {
      u = (t - 2.5) / 2.5;
      faceAndGo(c, far, dt, 100, 260);
      if (u < 0.12) standStill(d, dt); else follow(d, Math.min(c.x - 90, dPlay), dt, 94, 260);
      d.wagK = 1.5; c.wagK = 0.8;
      if (u > 0.48 && u < 0.72) { c.tilt = 0.28; c.wagK = 1.1; }
    }
    /* 5.0–6.4  cat stops, turns to look back */
    else if (t < 6.4) {
      u = (t - 5.0) / 1.4;
      faceAndGo(c, far, dt, 30, 200);
      follow(d, Math.min(c.x - 90, dPlay), dt, 40, 200);
      faceTo(d, 1, dt);
      if (u > 0.12) faceTo(c, -1, dt);
      d.wagK = 1.3; c.tilt = 0.2 * Math.min(1, u * 2); c.wagK = 1.0;
    }
    /* 6.4–7.8  dog trots up to play distance; they face each other */
    else if (t < 7.8) {
      u = (t - 6.4) / 1.4;
      faceAndGo(c, far, dt, 30, 180);
      var dogIn = faceAndGo(d, dPlay, dt, 42, 180);
      faceTo(c, -1, dt);
      if (dogIn || u > 0.85) faceTo(d, 1, dt);
      d.wagK = 1.4; c.wagK = 1.1; c.tilt = 0.1;
    }
    /* 7.8–11.2  play: paw swats, bows, hops — at a fixed 74px distance */
    else if (t < 11.2) {
      u = (t - 7.8) / 3.4;
      follow(c, far, dt, 22, 150); follow(d, dPlay, dt, 22, 150);
      faceTo(c, -1, dt); faceTo(d, 1, dt);
      c.paw1 = 0.45 + 0.55 * Math.sin(t * 8); c.paws = 0;
      c.tilt = 0.12 + 0.08 * Math.sin(t * 5); c.wagK = 1.3;
      d.wagK = 2.0;
      d.sy = 1 - 0.10 * (0.5 + 0.5 * Math.sin(t * 6)); d.rot = 0.16 * (0.5 + 0.5 * Math.sin(t * 6)); d.paws = 1;
      if (u > 0.32 && u < 0.52) { d.j = hop((u - 0.32) / 0.20, 12); d.sy = 1; d.rot = 0; d.paws = 0; }
      if (u > 0.58 && u < 0.78) { c.j = hop((u - 0.58) / 0.20, 11); }
    }
    /* 11.2–13.0  together: jump + one smooth twirl each, in place */
    else if (t < 13.0) {
      u = (t - 11.2) / 1.8;
      standStill(d, dt); standStill(c, dt);
      if (u < 0.72) {
        var hh = u / 0.72;
        d.j = hop(hh, 22); c.j = hop(hh, 20);
        var spin = (hh > 0.12 && hh < 0.88) ? (hh - 0.12) / 0.76 : 0;
        d.rot = spin * Math.PI * 2; c.rot = spin * Math.PI * 2;
        d.wagK = 1.6; c.wagK = 1.4;
      } else {
        faceTo(d, -1, dt); faceTo(c, -1, dt);
        d.wagK = 1.1; c.wagK = 1.0;
      }
    }
    /* 13.0–15.4  walk left together (dog leads, cat 80px behind) */
    else if (t < 15.4) {
      u = (t - 13.0) / 2.4;
      faceAndGo(d, dRest, dt, 62, 210); faceAndGo(c, cRest, dt, 62, 210);
      d.wagK = 1.0; c.wagK = 0.9;
    }
    /* 15.4–19.6  rest: sit facing each other; cat grooms, dog yawns */
    else if (t < 19.6) {
      u = (t - 15.4) / 4.2;
      faceAndGo(d, dRest, dt, 30, 180); faceAndGo(c, cRest, dt, 30, 180);
      var settled = Math.abs(d.x - dRest) < 10 && Math.abs(c.x - cRest) < 10;
      if (u > 0.04 && settled) {
        sitPose(d); sitPose(c);
        faceTo(d, 1, dt); faceTo(c, -1, dt);
        c.paw1 = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin((t - 15.4) * 5.5));
        c.tilt = 0.28; c.eyes = (Math.sin((t - 15.4) * 2.2) > 0.4) ? 1 : 0; c.wagK = 0.25;
        if (u > 0.16 && u < 0.48) { var y = (u - 0.16) / 0.32; d.open = 1; d.sy = 0.90 + 0.08 * Math.sin(y * Math.PI); d.tilt = -0.16; }
        else { d.open = 0; d.wagK = 0.5; d.tilt = 0.04; }
        d.paws = 0; c.paws = 0;
      }
    }
    /* 19.6–21.2  stretch, stand up, look at each other */
    else if (t < 21.2) {
      u = (t - 19.6) / 1.6;
      standStill(d, dt); standStill(c, dt);
      if (u < 0.45) {
        sitPose(d); sitPose(c);
        faceTo(d, 1, dt); faceTo(c, -1, dt);
        d.sy = 0.90 + 0.16 * Math.sin(u / 0.45 * Math.PI); c.sy = 0.90 + 0.14 * Math.sin(u / 0.45 * Math.PI);
        d.tilt = -0.1; c.tilt = 0.1;
      } else {
        faceTo(d, 1, dt); faceTo(c, -1, dt);
        d.wagK = 1.3; c.wagK = 1.0; c.tilt = 0.08;
      }
    }
    /* 21.2–24.0  trot back (cat follows 100px behind) */
    else {
      u = (t - 21.2) / 2.8;
      faceAndGo(d, h.d, dt, 64, 210); faceAndGo(c, h.c, dt, 64, 210);
      if (u > 0.82) { faceTo(d, 1, dt); faceTo(c, 1, dt); }
      d.wagK = 1.0; c.wagK = 0.9;
    }

    clampLane(d); clampLane(c);
    sepPets(c, d);
    if (d.mv || d.leg) d.ph += dt * (5.5 + Math.abs(d.vx) / 6);
    if (c.mv || c.leg) c.ph += dt * (5.5 + Math.abs(c.vx) / 6);
  }

  function react(p) {
    var pool = TAP.filter(function (n) { return n !== p.last; }), n = pool[Math.floor(Math.random() * pool.length)];
    startAct(p, n);
  }
  function stepPetAct(p, o, dt) {
    reset(p); DT = dt; p.blink -= dt; if (p.blink < -2.5) p.blink = 0.14;
    if (p.act) {
      p.t += dt; var u = Math.min(1, p.t / p.d); ACTS[p.act].upd(p, u, p.act === 'hide' || p.act === 'highFive' || p.act === 'runOff' ? o : dt, p.act === 'runOff' ? o : undefined);
      if (p.t >= p.d) { p.act = null; p.rot = 0; p.vx = 0; p.turnT = 0; }
    }
    var lo = 18, hi = W - 18, sc = petScale(p);
    if (p.x < lo) p.x = lo; else if (p.x > hi) p.x = hi;
    sepPets(p, o);
    if (xBlocked(p.x, sc)) {
      var g = 0, L = lane(), tx = p.x;
      while (xBlocked(tx, sc) && g < 24) {
        tx += (tx < L.mid ? 1 : -1) * 10;
        g++;
        if (tx < lo || tx > hi) { tx = Math.max(lo, Math.min(hi, tx)); break; }
      }
      p.x += Math.max(-3, Math.min(3, tx - p.x));   /* slide out gently, never teleport */
    }
    sepPets(p, o);   /* the gap between the two pets always wins */
    if (p.mv || p.leg) p.ph += dt * ((p.j && p.act !== 'dance') ? 7 : 14);
  }
  function watchOther(p, o, dt) {
    reset(p);
    standStill(p, dt);
    if (Math.abs(o.x - p.x) > 6) faceTo(p, o.x >= p.x ? 1 : -1, dt);
    p.wagK = 1.2;
    p.tilt = 0.1;
    blinkTick(p, dt, 3);
    clampLane(p); sepPets(p, o);
    if (p.mv || p.leg) p.ph += dt * (5.5 + Math.abs(p.vx) / 6);
  }
  /* a hop never lifts a pet into a button or the language picker above it */
  function jCap(p) {
    if (!p.j) return;
    var sc = petScale(p), bx = petBoxVP(p), C = ctlBoxes(), i, b, cap = p.j, floor = petTop + GY - 40 * sc;
    for (i = 0; i < C.length; i++) {
      b = C[i];
      if (b.bottom > floor || bx.left > b.right + 4 || bx.right < b.left - 4) continue;
      cap = Math.min(cap, Math.max(0, (floor - b.bottom - 4) / sc));
    }
    p.j = cap;
  }
  function stepPets(dt) {
    var P = pets, d = P.dog, c = P.cat;
    if (CELEB && petOn) {
      if (d.act) stepPetAct(d, c, dt);
      if (c.act) stepPetAct(c, d, dt);
      if (!stepScene(dt) && !d.act && !c.act) stepCheerPets(dt);
      jCap(d); jCap(c);
      d.blink -= dt; c.blink -= dt;
      if (d.blink < -2) d.blink = 0.14; if (c.blink < -2.2) c.blink = 0.14;
      for (var i = PARTS.length - 1; i >= 0; i--) {
        var q = PARTS[i]; q.t += dt; if (q.t > q.life) { PARTS.splice(i, 1); continue; }
        q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      }
      return;
    }
    if (d.act || c.act) {
      if (d.act) stepPetAct(d, c, dt); else watchOther(d, c, dt);
      if (c.act) stepPetAct(c, d, dt); else watchOther(c, d, dt);
    } else {
      stepStory(dt);
    }
    for (var i = PARTS.length - 1; i >= 0; i--) {
      var q = PARTS[i]; q.t += dt; if (q.t > q.life) { PARTS.splice(i, 1); continue; }
      q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    }
  }
  var SP = { dog: { body: '#e8b57a', belly: '#ffe9c6', dark: '#8d5528', ear: '#c47a3e', earIn: '#f3b8a4', patch: '#c48a4e', eye: '#3b2214', furD: '#c48948', furL: '#f4d2a0' }, cat: { body: '#c8cbd6', belly: '#f6f7fa', dark: '#6f7486', ear: '#9aa0b0', earIn: '#f4b4be', patch: '#9aa0b2', eye: '#2faf6e', furD: '#8b90a0', furL: '#e8eaf1' } };
  function ell(c, x, y, rx, ry, col, rot) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); c.fill(); }
  function drawPet(c, p) {
    var s = SP[p.k], dog = p.k === 'dog', sc = petScale(p);
    var run = p.mv || p.leg, ph = p.ph, air = (p.j || 0) > 3;
    c.save();
    c.translate(p.x + (p.shx || 0), GY - (p.j || 0) * sc);
    c.scale((p.dir || 1) * (p.sx == null ? 1 : p.sx) * sc, (p.sy == null ? 1 : p.sy) * sc);
    // shadow
    c.fillStyle = 'rgba(0,0,0,.2)';
    c.beginPath(); c.ellipse(0, 1.2, Math.max(3.5, 13 - (p.j || 0) * 0.3), 2.3, 0, 0, 6.2832); c.fill();
    if (p.rot) { c.translate(p.rpx || 0, p.rpy || 0); c.rotate(p.rot); c.translate(-(p.rpx || 0), -(p.rpy || 0)); }
    c.lineCap = 'round'; c.lineJoin = 'round';
    var wag = RM ? 0 : Math.sin(performance.now() / (run ? 65 : 150) * (p.wagK || 1) + (dog ? 0 : 1.7));
    // ---- tail ----
    if (dog) {
      c.strokeStyle = s.dark; c.lineWidth = 4.2;
      c.beginPath(); c.moveTo(-13, -15); c.quadraticCurveTo(-18 + wag, -20, -20 + wag * 1.8, -24 - wag * 2.6); c.stroke();
      c.strokeStyle = s.furL; c.lineWidth = 2.1;
      c.beginPath(); c.moveTo(-13, -15.5); c.quadraticCurveTo(-17 + wag, -19.5, -19 + wag * 1.6, -23 - wag * 2.2); c.stroke();
    } else {
      c.strokeStyle = s.dark; c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(-12, -14); c.quadraticCurveTo(-24, -15 + wag * 2.4, -20 + wag * 2, -31 - wag); c.stroke();
      c.strokeStyle = s.furL; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(-12, -14.5); c.quadraticCurveTo(-22, -15 + wag * 2, -19 + wag * 1.6, -28); c.stroke();
      // tabby rings on tail
      c.strokeStyle = s.furD; c.lineWidth = 1.1;
      for (var ti = 0; ti < 3; ti++) { c.beginPath(); c.arc(-18 - ti * 1.2, -20 - ti * 3.2 + wag, 1.4, 0.2, 2.4); c.stroke(); }
    }
    // ---- legs (smooth trot: diagonal pairs) ----
    var legs = [
      { x: -9, ph: ph },
      { x: -4.5, ph: ph + PI },
      { x: 4.5, ph: ph + PI },
      { x: 9, ph: ph }
    ];
    for (var i = 0; i < 4; i++) {
      var L = legs[i], fwd = 0, lift = 0;
      if (p.sit) {
        if (i < 2) { fwd = 5; lift = -1; } else { fwd = 1; lift = 0; }
      } else if (run && !air) { fwd = Math.cos(L.ph) * 4.4; lift = Math.max(0, Math.sin(L.ph)) * 5.4; }
      else if (air) lift = 3;
      var x1 = L.x + fwd, y1 = -1 - lift;
      if (i >= 2 && p.paws) { x1 = L.x + 5; y1 = -13 - Math.min(1, p.paws) * 6; }
      else if (i === 3 && p.paw1) { x1 = L.x + 6; y1 = -12 - Math.min(1, Math.abs(p.paw1)) * 8; }
      c.strokeStyle = s.dark; c.lineWidth = dog ? 3.5 : 2.8;
      c.beginPath(); c.moveTo(L.x, -9); c.quadraticCurveTo(L.x + fwd * 0.4, -5 - lift * 0.4, x1, y1); c.stroke();
      // paw
      c.fillStyle = dog ? s.dark : '#5a5e6c';
      c.beginPath(); c.ellipse(x1, y1 + 0.6, dog ? 2.1 : 1.7, 1.3, 0, 0, 6.2832); c.fill();
    }
    // ---- body ----
    var bob = run ? Math.sin(ph * 2) * 0.9 : 0;
    c.save(); c.translate(0, bob);
    // under shade
    ell(c, -1, -12.2, dog ? 14.2 : 12.2, dog ? 8.2 : 7.1, s.furD);
    ell(c, -1, -13.4, dog ? 13.6 : 11.8, dog ? 7.6 : 6.6, s.body);
    // highlight
    ell(c, -2, -16.4, dog ? 8 : 7, 3.2, s.furL);
    // chest / belly
    ell(c, 1.5, -10.2, dog ? 10.2 : 8.6, 4.2, s.belly);
    if (dog) {
      ell(c, -5, -16.6, 6.8, 3.4, s.patch, -0.12);
      // back fur tufts
      c.strokeStyle = s.furD; c.lineWidth = 1.1;
      for (var ft = -8; ft <= 4; ft += 4) { c.beginPath(); c.moveTo(ft, -20.2); c.quadraticCurveTo(ft + 1.5, -22.4, ft + 3, -19.6); c.stroke(); }
    } else {
      c.strokeStyle = s.furD; c.lineWidth = 1.25;
      for (var k = -7; k <= 3; k += 4.5) { c.beginPath(); c.moveTo(k, -19.6); c.quadraticCurveTo(k + 1.2, -16.5, k + 2.2, -14.8); c.stroke(); }
    }
    c.restore();
    // ---- head ----
    var hy = -20.2, hbob = run ? Math.sin(ph * 2 + 0.4) * 0.7 : 0;
    c.save(); c.translate(0, hbob);
    if (p.tilt) { c.translate(4, -15); c.rotate(p.tilt); c.translate(-4, 15); }
    if (dog) {
      // cheeks + head
      ell(c, 11, hy, 7.8, 7.2, s.body);
      ell(c, 10.2, hy - 1.6, 5.2, 3.4, s.furL);
      ell(c, 17.2, hy + 2.1, 5.1, 3.6, s.belly);
      // floppy ear
      c.save(); c.translate(6.2, hy + 1.6); c.rotate(0.4 + (run ? Math.sin(ph * 2) * 0.22 : 0.08));
      ell(c, 0, 0, 3.4, 6.4, s.ear); ell(c, 0.3, 0.6, 2, 4.2, s.earIn);
      c.restore();
      // nose
      ell(c, 21, hy + 0.6, 2.1, 1.6, '#2a1a12');
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(20.4, hy + 0.15, 0.55, 0, 6.2832); c.fill();
      if (run || p.open || air) ell(c, 19.2, hy + 5.3, 1.7, 2.3, '#ff7b8c');
    } else {
      ell(c, 10.2, hy, 7.1, 6.6, s.body);
      ell(c, 9.6, hy - 1.2, 4.6, 3, s.furL);
      // ears
      c.fillStyle = s.body;
      c.beginPath(); c.moveTo(4.4, hy - 2.6); c.lineTo(5.2, hy - 12.2); c.lineTo(9.8, hy - 5.2); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(10.2, hy - 5.2); c.lineTo(15.2, hy - 12.4); c.lineTo(16, hy - 2.4); c.closePath(); c.fill();
      c.fillStyle = s.earIn;
      c.beginPath(); c.moveTo(6.0, hy - 4.8); c.lineTo(6.2, hy - 9.4); c.lineTo(8.8, hy - 5.4); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(11.4, hy - 5.4); c.lineTo(14.2, hy - 9.6); c.lineTo(14.8, hy - 4.6); c.closePath(); c.fill();
      // muzzle
      ell(c, 15.6, hy + 1.9, 3.8, 2.7, s.belly);
      ell(c, 18.0, hy + 0.55, 1.15, 0.85, '#e66f8a');
      if (p.open) ell(c, 16.6, hy + 3.6, 1.6, 1.4, '#b33a55');
      c.strokeStyle = 'rgba(50,50,70,.6)'; c.lineWidth = 0.7;
      for (var w = -1; w <= 1; w += 1) {
        if (!w) continue;
        c.beginPath(); c.moveTo(16.4, hy + 2.1); c.lineTo(23, hy + 2.1 + w * 2.0); c.stroke();
      }
    }
    // blush
    ell(c, dog ? 15.4 : 13.4, hy + 2.8, 2.6, 1.6, 'rgba(255,120,140,.42)');
    // ---- eyes (big and shiny) ----
    var ex = dog ? 12.6 : 12.0, ey = hy - 1.6;
    if (p.blink > 0 || p.eyes) {
      c.strokeStyle = '#2a1a12'; c.lineWidth = 1.4; c.beginPath();
      if (p.eyes) c.arc(ex, ey, 2.0, 0.12 * PI, 0.88 * PI);
      else { c.moveTo(ex - 2.0, ey); c.quadraticCurveTo(ex, ey + 0.4, ex + 2.0, ey); }
      c.stroke();
    } else {
      ell(c, ex, ey, 2.55, 2.85, '#fff');
      ell(c, ex + 0.15, ey + 0.2, 1.7, 1.95, dog ? s.eye : s.eye);
      ell(c, ex + 0.2, ey + 0.35, 0.95, 1.25, '#141014');
      ell(c, ex + 0.75, ey - 0.85, 0.95, 0.95, '#fff');
      ell(c, ex - 0.55, ey + 0.7, 0.4, 0.35, 'rgba(255,255,255,.85)');
      if (!dog) { c.strokeStyle = 'rgba(20,60,40,.35)'; c.lineWidth = 0.6; c.beginPath(); c.arc(ex, ey + 0.15, 1.85, 0.15 * PI, 0.85 * PI); c.stroke(); }
    }
    if (XM) {
      var bx = dog ? 10.2 : 9.2, by = hy - 6.6;
      c.save(); c.translate(bx, by); c.rotate(-0.28);
      c.fillStyle = '#d92b2b'; c.beginPath(); c.moveTo(-6.2, 1.2); c.quadraticCurveTo(-2.5, -9.5, 5.6, -10.5); c.quadraticCurveTo(9.5, -9.2, 9.6, -3.6); c.quadraticCurveTo(6, -6, 5.2, 1.2); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 1.6, 7.2, 2.2, 0, 0, 6.2832); c.fill();
      c.beginPath(); c.arc(9.6, -3.6, 2.35, 0, 6.2832); c.fill();
      c.restore();
    }
    c.restore();
    c.restore();
  }

  function heart(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * 0.9); c.bezierCurveTo(x - s * 1.7, y - s * 0.2, x - s * 0.8, y - s * 1.3, x, y - s * 0.4); c.bezierCurveTo(x + s * 0.8, y - s * 1.3, x + s * 1.7, y - s * 0.2, x, y + s * 0.9); c.fill(); }
  function star(c, x, y, s) { c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill(); }
  function drawIcon(c, ic, x, y) {
    if (ic === 'note') { c.fillStyle = '#334'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('\u266A', x, y + 1); }
    else if (ic === 'heart') { c.fillStyle = '#ff4f7b'; heart(c, x, y, 4.2); }
    else if (ic === 'excl') { c.fillStyle = '#e63946'; c.fillRect(x - 1.1, y - 5.5, 2.2, 7); c.beginPath(); c.arc(x, y + 4.2, 1.4, 0, 6.2832); c.fill(); }
    else if (ic === 'fish') { c.fillStyle = '#3d8fd6'; c.beginPath(); c.ellipse(x - 1, y, 5, 3, 0, 0, 6.2832); c.fill(); c.beginPath(); c.moveTo(x + 3, y); c.lineTo(x + 7, y - 3.2); c.lineTo(x + 7, y + 3.2); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 3.5, y - 0.6, 0.8, 0, 6.2832); c.fill(); }
    else if (ic === 'bone') { c.fillStyle = '#7a5a35'; c.fillRect(x - 5, y - 1.4, 10, 2.8); [[-5, -2], [-5, 2], [5, -2], [5, 2]].forEach(function (q) { c.beginPath(); c.arc(x + q[0], y + q[1], 1.9, 0, 6.2832); c.fill(); }); }
    else if (ic === 'ball') { c.fillStyle = '#e63946'; c.beginPath(); c.arc(x, y, 5, 0, 6.2832); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 5, 0, 6.2832); c.stroke(); c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x + 5, y); c.moveTo(x, y - 5); c.lineTo(x, y + 5); c.stroke(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(x - 1.6, y - 1.8, 1.4, 0, 6.2832); c.fill(); }
    else if (ic === 'yarn') { c.fillStyle = '#f2a3c7'; c.beginPath(); c.arc(x, y, 5, 0, 6.2832); c.fill(); c.strokeStyle = '#d46a96'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 3.2, 0.2, 2.8); c.stroke(); c.beginPath(); c.arc(x, y, 1.4, 2, 5); c.stroke(); c.beginPath(); c.moveTo(x + 4, y + 2); c.quadraticCurveTo(x + 10, y + 6, x + 8, y + 10); c.stroke(); }
  }
  function drawParts(c) {
    for (var i = 0; i < PARTS.length; i++) {
      var q = PARTS[i], a = Math.max(0, 1 - Math.pow(q.t / q.life, 2.2)), x = q.x, y = q.y;
      if (q.follow) { x = q.follow.x + q.ox; y = PH - 6 + q.oy - (q.follow.j || 0); }
      c.globalAlpha = a;
      if (q.type === 'heart') { c.fillStyle = '#ff5c8a'; heart(c, x, y, q.size); }
      else if (q.type === 'star') { c.fillStyle = '#ffe066'; star(c, x, y, q.size); }
      else if (q.type === 'puff') { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, q.size * (1 + q.t * 2.5), 0, 6.2832); c.fill(); }
      else if (q.type === 'drop') { c.fillStyle = '#9fd8ff'; c.beginPath(); c.arc(x, y, q.size, 0, 6.2832); c.fill(); }
      else if (q.type === 'z') { c.fillStyle = '#cfe3ff'; c.font = 'bold ' + q.size + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('z', x, y); }
      else if (q.type === 'note') { c.fillStyle = '#fff'; c.font = 'bold ' + q.size + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('\u266A', x, y); }
      else if (q.type === 'excl') { /* hide の「!」は隠れ先の頭上に */ }
      else if (q.type === 'bubble') {
        var bw = 24, bh = 18; c.globalAlpha = Math.min(1, a * 1.6);
        c.fillStyle = '#fff'; c.strokeStyle = '#99a'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(x - bw / 2 + 5, y - bh / 2); c.arcTo(x + bw / 2, y - bh / 2, x + bw / 2, y + bh / 2, 6); c.arcTo(x + bw / 2, y + bh / 2, x - bw / 2, y + bh / 2, 6);
        c.lineTo(x - 4, y + bh / 2); c.lineTo(x - 8, y + bh / 2 + 5); c.lineTo(x - 9, y + bh / 2); c.arcTo(x - bw / 2, y + bh / 2, x - bw / 2, y - bh / 2, 6); c.arcTo(x - bw / 2, y - bh / 2, x + bw / 2, y - bh / 2, 6); c.closePath(); c.fill(); c.stroke();
        drawIcon(c, q.icon, x, y);
      }
    }
    c.globalAlpha = 1;
  }
  var _gc = null;
  function extentOf(p) {
    if (!_gc) { _gc = document.createElement('canvas'); }
    var w = Math.round(W * DPR), h = Math.round(PH * DPR);
    if (_gc.width !== w || _gc.height !== h) { _gc.width = w; _gc.height = h; }
    var c = _gc.getContext('2d', { willReadFrequently: true }); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, PH);
    drawPet(c, p);
    var d = c.getImageData(0, 0, w, h).data, lo = 1e9, hi = -1, x, y;
    for (x = 0; x < w; x++) { for (y = 0; y < h; y++) { if (d[(y * w + x) * 4 + 3] >= 90) { if (x < lo) lo = x; if (x > hi) hi = x; break; } } }
    return hi < 0 ? null : [lo / DPR, (hi + 1) / DPR];
  }
  function measureGap() {
    var a = extentOf(pets.dog), b = extentOf(pets.cat);
    if (!a || !b) return 999;
    return a[0] < b[0] ? b[0] - a[1] : a[0] - b[1];
  }
  function drawPets() {
    var c = petCtx; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, PH);
    var order = [pets.dog, pets.cat].sort(function (a, b) { return (b.behind ? 1 : 0) - (a.behind ? 1 : 0) || a.x - b.x; });
    // behind を先に描く（他方の後ろに隠れる）
    if (pets.dog.behind) order = [pets.dog, pets.cat]; else if (pets.cat.behind) order = [pets.cat, pets.dog];
    /* Santa stays on the frame (even on 24–25); only the gifts are drawn here */
    drawSceneBack(c); drawPet(c, order[0]); drawPet(c, order[1]); drawGifts(c); drawParts(c);
  }
  function petGround() {
    var a = DS.anchor || DS.hat || '', t = a ? visList(a.split('|').join(','), 1)[0] : null, g = 92;
    if (t) g = t.getBoundingClientRect().bottom + 3;
    g = Math.max(GY, Math.min(H - 10, g));
    petTop = Math.round(g - GY);
    petCv.style.top = petTop + 'px';
    petCv.style.display = '';
  }
  /* タップ：ねこ・いぬだけが反応。ボタン・リンク・入力欄の上なら必ずそっち（ペットは反応しない） */
  var BTN = 'button,a,input,select,textarea,label,summary,[role=button],[onclick],.nk-lang-wrap,.nk-lang-list,.menu-btn,.btn,.uibtn,.mini,.hub-link';
  function onTap(e) {
    if (!petOn || RM || !pets || e.isTrusted === false) return;
    var busy = CELEB && SC && SC.ph !== 'idle' && !SC.done;   /* the present scene is not interrupted by pet taps */
    if (busy && !window.__nkSantaHook) return;
    var x = e.clientX, y = e.clientY - petTop;
    if (y < -10 || y > PH + 10) return;
    var hit = null, best = 1e9;
    [pets.dog, pets.cat].forEach(function (p) {
      var sc = petScale(p), cx = p.x + (p.shx || 0), dx = Math.abs(x - cx), top = GY - 48 * sc - (p.j || 0) * sc, bot = GY + 8;
      if (dx <= 30 * sc && y >= top && y <= bot && dx < best) { best = dx; hit = p; }
    });
    if (!hit) return;
    var u = document.elementFromPoint(e.clientX, e.clientY);
    if (u && u.closest && u.closest(BTN)) return;
    if (!busy) react(hit);
    hookFire('pet', { k: hit.k, x: hit.x + (hit.shx || 0), y: petTop + GY, top: petTop, sc: petScale(hit), day: DAY, celeb: CELEB });
  }

  /* ================= 主ループ ================= */
  var raf = 0, last = 0, acc = 0, sceneOn = false;
  function loop(ts) {
    raf = requestAnimationFrame(loop);
    var dt = Math.min(0.1, (ts - last) / 1000); last = ts; acc += dt;
    if (acc < 0.033) return; dt = acc; acc = 0;
    if (snowOn) drawSnow(dt);
    if (petOn) { if (!window.__nkDecoHold) stepPets(dt); drawPets(); }
    if (santaOn) drawSantaLayer(dt);
  }
  function startLoop() { if (RM || raf || document.hidden) return; last = performance.now(); acc = 0; raf = requestAnimationFrame(loop); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  var tickN = 0;
  /* ================= サンタ（12/1〜24は枠を登る、25〜26はいぬと猫にプレゼント） ================= */
  var santaCv = null, santaCtx = null, santaOn = false, santaPos = { x: 24, y: 0 };
  var climbAnim = { y: null, mode: 'climb', t: 0, S: 0, top: 0, P: 0 }, santaClock = 0, santaCur = null;
  var santaTapN = 0, tapReact = null, santaHitEl = null;
  /* Optional hooks for games that opt in (nk-santa-pt.js sets window.__nkSantaHook). Without it nothing changes. */
  var santaPose = null;
  function hookFire(name, a) { var H = window.__nkSantaHook; if (!H || typeof H[name] !== 'function') return; try { return H[name](a); } catch (e) {} }
  /* Deterministic loop: climb from the date's start height to the TOP of the frame, wobble, slide down to the
     start height, catch his breath, climb again.  Nothing here is random. */
  var CL = { vUp: 42, ramp: 0.7, wob: 1.7, lie: 1.8, wait: 0.6, shake: 1.6, stand: 0.7, stride: 26, arrive: 1.2, cheer: 6, tapWob: 0.95, tapAngry: 1.5, tapFallWob: 0.85 };
  CL.rec = CL.lie + CL.wait + CL.shake + CL.stand;   /* after the fall: lies dazed → waits a beat → shakes his head → stands up → climbs again */
  function santaState(tg, clock) {
    var R = Math.max(40, tg.S - tg.y1), tUp = R / CL.vUp + CL.ramp / 2;
    var tS = Math.max(1.0, Math.min(1.7, 0.8 + R / 800));
    var P = CELEB ? (tUp + CL.arrive + CL.cheer) : (tUp + CL.wob + tS + CL.rec);
    var c = (CELEB && petOn) ? clock : clock % P, y, mode, ph = 0.6, d;   /* 12/24–26 with the pets on screen: he stays up there for the whole present scene (it restarts when the menu re-shows) */
    if (c < tUp) {
      d = c < CL.ramp ? CL.vUp * c * c / (2 * CL.ramp) : CL.vUp * (c - CL.ramp / 2);
      d = Math.min(R, d); y = tg.S - d; mode = 'climb'; ph = d * 6.2832 / CL.stride;
    } else if (CELEB) {
      /* 12/24–26: reach the top and celebrate; do not fall */
      y = tg.y1;
      if (c < tUp + CL.arrive) { mode = 'arrive'; ph = (c - tUp) / CL.arrive; }
      else { mode = 'cheer'; ph = c - tUp - CL.arrive; }
      P = tUp + CL.arrive + CL.cheer;
    } else if (c < tUp + CL.wob) {
      var u = (c - tUp) / CL.wob; y = tg.y1 + 2.5 * Math.sin(u * 6.2832 * 2.5) * (1 - u); mode = 'wobble';
    } else if (c < tUp + CL.wob + tS) {
      var v = (c - tUp - CL.wob) / tS; y = tg.y1 + (tg.S - tg.y1) * (v * v * (1.12 - 0.12 * v)); mode = 'slip';
    } else {
      var s = c - (tUp + CL.wob + tS); y = tg.S;
      if (s < CL.lie) { mode = 'lie'; ph = s; }
      else if (s < CL.lie + CL.wait) { mode = 'wait'; ph = s - CL.lie; }
      else if (s < CL.lie + CL.wait + CL.shake) { mode = 'shake'; ph = s - CL.lie - CL.wait; }
      else { mode = 'stand'; ph = Math.min(1, (s - CL.lie - CL.wait - CL.shake) / CL.stand); }
    }
    return { y: Math.min(tg.S, Math.max(tg.y1, y)), mode: mode, ph: ph, P: P, c: c };
  }
  function clockAtY(tg, y) {
    var R = Math.max(40, tg.S - tg.y1), d = Math.max(0, Math.min(R, tg.S - y)), half = CL.vUp * CL.ramp / 2;
    if (d <= 0) return 0;
    if (d < half) return Math.sqrt(d * 2 * CL.ramp / CL.vUp);
    return d / CL.vUp + CL.ramp / 2;
  }
  function startSantaTap() {
    if (!santaOn || !santaCur || RM) return false;
    var m = santaCur.mode;
    if (m === 'slip' || m === 'lie' || m === 'wait' || m === 'shake' || m === 'stand') return false;
    if (tapReact && tapReact.kind === 'fall') return false;
    if (tapReact && tapReact.kind === 'hold' && tapReact.t < 0.28) return false;
    if (!tapReact && hookFire('tap', { x: santaCur.x, y: santaCur.y, side: santaCur.side, sc: santaCur.sc, mode: m, day: DAY, celeb: CELEB, box: santaBox() }) === true) return true;
    if (santaPose) return false;
    var y0 = santaCur.y, resume = (CELEB && (m === 'cheer' || m === 'arrive' || y0 <= (santaCur.y1 || 0) + 8)) ? 'cheer' : 'climb';
    if (santaTapN === 0 && !(tapReact && tapReact.kind === 'hold')) tapReact = { kind: 'hold', t: 0, y0: y0, resume: resume };
    else tapReact = { kind: 'fall', t: 0, y0: y0 };
    return true;
  }
  function finishHold(tg, y0, resume) {
    tapReact = null;
    santaTapN = 1;
    var R = Math.max(40, tg.S - tg.y1), tUp = R / CL.vUp + CL.ramp / 2;
    if (resume === 'cheer' || (CELEB && y0 <= tg.y1 + 8)) santaClock = tUp + CL.arrive;
    else santaClock = Math.min(tUp - 0.35, clockAtY(tg, y0));
  }
  function stepTap(tg, tr) {
    var t = tr.t, y0 = tr.y0, y, mode, ph = 0.6, u, v, tS, tFall, s;
    if (tr.kind === 'hold') {
      if (t < CL.tapWob) {
        u = t / CL.tapWob;
        y = Math.min(tg.S, y0 + 12 * Math.sin(Math.PI * u) * 0.85);
        return { y: y, mode: 'wobble', ph: u, P: 0 };
      }
      if (t < CL.tapWob + CL.tapAngry) return { y: y0, mode: 'angry', ph: t - CL.tapWob, P: 0 };
      finishHold(tg, y0, tr.resume);
      return santaState(tg, santaClock);
    }
    if (t < CL.tapFallWob) {
      u = t / CL.tapFallWob;
      y = y0 + 8 * Math.sin(Math.PI * u * 2) * (1 - u) * 0.5;
      return { y: Math.min(tg.S, Math.max(tg.y1, y)), mode: 'wobble', ph: u, P: 0 };
    }
    tS = Math.max(0.7, Math.min(1.7, 0.5 + Math.max(20, tg.S - y0) / 800));
    tFall = t - CL.tapFallWob;
    if (tFall < tS) {
      v = tFall / tS;
      y = y0 + (tg.S - y0) * (v * v * (1.12 - 0.12 * v));
      return { y: y, mode: 'slip', ph: v, P: 0 };
    }
    s = tFall - tS; y = tg.S;
    if (!tr.landed) { tr.landed = 1; var lp = pathAt(tg, tg.S); hookFire('fall', { x: lp.x, y: tg.S, side: tg.side, sc: lp.sc, day: DAY }); }
    if (s < CL.lie) { mode = 'lie'; ph = s; }
    else if (s < CL.lie + CL.wait) { mode = 'wait'; ph = s - CL.lie; }
    else if (s < CL.lie + CL.wait + CL.shake) { mode = 'shake'; ph = s - CL.lie - CL.wait; }
    else if (s < CL.lie + CL.wait + CL.shake + CL.tapAngry) { mode = 'angry'; ph = s - CL.lie - CL.wait - CL.shake; }
    else if (s < CL.lie + CL.wait + CL.shake + CL.tapAngry + CL.stand) { mode = 'stand'; ph = Math.min(1, (s - CL.lie - CL.wait - CL.shake - CL.tapAngry) / CL.stand); }
    else {
      santaTapN = 0; tapReact = null; santaClock = 0;
      return santaState(tg, 0);
    }
    return { y: y, mode: mode, ph: ph, P: 0 };
  }
  function drawAngerMark(c, x, y) {
    var i, a, r;
    c.save(); c.translate(x, y); c.rotate(-0.2);
    c.fillStyle = '#e02424'; c.strokeStyle = '#8a0000'; c.lineWidth = 0.55;
    c.beginPath();
    for (i = 0; i < 8; i++) { a = i * 0.785398 - 1.5708; r = i % 2 === 0 ? 4.8 : 2.0; if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  function drawAngrySanta(c, t, side, scl) {
    c.save();
    if (scl && scl !== 1) c.scale(scl, scl);
    var wall = side < 0 ? 1 : -1, fistY = -29 + Math.sin(t * 14) * 5, sh = Math.sin(t * 18) * 1.15;
    c.translate(sh, Math.sin(t * 12) * 0.6);
    c.save(); c.translate(-11, -16); c.rotate(-0.3);
    c.fillStyle = '#7a1826'; c.beginPath(); c.ellipse(0, 1, 8, 10, 0.15, 0, 6.2832); c.fill();
    c.fillStyle = '#e8b82a'; c.fillRect(-2.4, -10, 5, 2.6); c.beginPath(); c.arc(0, -11.2, 1.9, 0, 6.2832); c.fill();
    c.fillStyle = '#2ee36a'; c.beginPath(); c.arc(3.2, -1.2, 1.8, 0, 6.2832); c.fill();
    c.restore();
    c.strokeStyle = '#c01020'; c.lineWidth = 3.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-3, -10); c.lineTo(-5, 0); c.stroke();
    c.beginPath(); c.moveTo(3, -10); c.lineTo(6, -2); c.stroke();
    c.fillStyle = '#1b1b1b';
    c.beginPath(); c.ellipse(-5, 1, 3.1, 1.6, -0.2, 0, 6.2832); c.fill();
    c.beginPath(); c.ellipse(6, -1, 3.1, 1.6, 0.2, 0, 6.2832); c.fill();
    c.fillStyle = '#d92b2b'; c.beginPath(); c.ellipse(0, -16, 9.0, 11, 0, 0, 6.2832); c.fill();
    c.fillStyle = '#fff'; c.fillRect(-9, -9, 18, 2.4);
    c.fillStyle = '#222'; c.fillRect(-9, -12.2, 18, 3.2);
    c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(0, -10.6, 1.55, 0, 6.2832); c.fill();
    c.strokeStyle = '#c01020'; c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(wall * 6, -20); c.lineTo(wall * 8, -42); c.stroke();
    c.fillStyle = '#f3d2b1'; c.beginPath(); c.arc(wall * 8, -42, 2.2, 0, 6.2832); c.fill();
    c.strokeStyle = '#c01020'; c.lineWidth = 3.3;
    c.beginPath(); c.moveTo(-wall * 5, -20); c.lineTo(-wall * 9.5, fistY); c.stroke();
    c.fillStyle = '#f3d2b1'; c.beginPath(); c.ellipse(-wall * 9.5, fistY, 3.0, 2.5, 0, 0, 6.2832); c.fill();
    c.fillStyle = '#f3d2b1'; c.beginPath(); c.arc(0, -29, 6.3, 0, 6.2832); c.fill();
    c.fillStyle = '#f05a5a';
    c.beginPath(); c.ellipse(-4.3, -27.1, 2.25, 1.55, 0, 0, 6.2832); c.fill();
    c.beginPath(); c.ellipse(4.3, -27.1, 2.25, 1.55, 0, 0, 6.2832); c.fill();
    c.fillStyle = '#fff';
    c.beginPath(); c.moveTo(-5.3, -27); c.quadraticCurveTo(0, -16.5, 5.3, -27); c.quadraticCurveTo(0, -22, -5.3, -27); c.fill();
    c.beginPath(); c.ellipse(0, -25.2, 5.1, 3.1, 0, 0, 6.2832); c.fill();
    c.strokeStyle = '#3a2a22'; c.lineWidth = 1.35; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-3.6, -32.6); c.lineTo(-1.15, -31.15); c.stroke();
    c.beginPath(); c.moveTo(3.6, -32.6); c.lineTo(1.15, -31.15); c.stroke();
    c.fillStyle = '#222';
    c.beginPath(); c.ellipse(-2.0, -30.0, 1.15, 0.65, 0.28, 0, 6.2832); c.fill();
    c.beginPath(); c.ellipse(2.0, -30.0, 1.15, 0.65, -0.28, 0, 6.2832); c.fill();
    c.strokeStyle = '#6a2030'; c.lineWidth = 1.25;
    c.beginPath(); c.moveTo(-1.7, -26.15); c.quadraticCurveTo(0, -24.7, 1.7, -26.15); c.stroke();
    drawAngerMark(c, -wall * 10.5, -45 + Math.sin(t * 10) * 0.5);
    c.fillStyle = '#d92b2b';
    c.beginPath(); c.moveTo(-6.4, -33); c.quadraticCurveTo(-2, -46, 8, -42); c.quadraticCurveTo(4, -36, 5.4, -33); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -33, 7.0, 2.2, 0, 0, 6.2832); c.fill();
    c.beginPath(); c.arc(8.4, -42, 2.4, 0, 6.2832); c.fill();
    c.restore();
  }
  /* Facing-the-viewer poses used by games that opt in (ask / high / mid / low). One hand keeps hold of the rope. */
  function drawPoseSanta(c, t, side, scl, kind) {
    c.save();
    if (scl && scl !== 1) c.scale(scl, scl);
    var wall = side < 0 ? 1 : -1, hi = kind === 'high', lo = kind === 'low', mid = kind === 'mid';
    var bounce = hi ? -Math.abs(Math.sin(t * 9)) * 3.2 : (mid ? -Math.abs(Math.sin(t * 5)) * 1.2 : 0);
    c.translate(lo ? Math.sin(t * 3) * 0.5 : 0, bounce);
    c.save(); c.translate(-wall * 11, -16); c.rotate(-wall * 0.3);
    c.fillStyle = '#7a1826'; c.beginPath(); c.ellipse(0, 1, 8, 10, 0.15, 0, 6.2832); c.fill();
    c.fillStyle = '#e8b82a'; c.fillRect(-2.4, -10, 5, 2.6); c.beginPath(); c.arc(0, -11.2, 1.9, 0, 6.2832); c.fill();
    c.fillStyle = '#2ee36a'; c.beginPath(); c.arc(3.2, -1.2, 1.8, 0, 6.2832); c.fill();
    c.restore();
    c.strokeStyle = '#c01020'; c.lineWidth = 3.2; c.lineCap = 'round';
    var kick = hi ? Math.sin(t * 9) * 2.5 : 0;
    c.beginPath(); c.moveTo(-3, -10); c.lineTo(-5 - kick, 0); c.stroke();
    c.beginPath(); c.moveTo(3, -10); c.lineTo(5 + kick, 0); c.stroke();
    c.fillStyle = '#1b1b1b';
    c.beginPath(); c.ellipse(-5 - kick, 1, 3.1, 1.6, -0.2, 0, 6.2832); c.fill();
    c.beginPath(); c.ellipse(5 + kick, 1, 3.1, 1.6, 0.2, 0, 6.2832); c.fill();
    c.fillStyle = '#d92b2b'; c.beginPath(); c.ellipse(0, -16, 9.0, 11, 0, 0, 6.2832); c.fill();
    c.fillStyle = '#fff'; c.fillRect(-9, -9, 18, 2.4);
    c.fillStyle = '#222'; c.fillRect(-9, -12.2, 18, 3.2);
    c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(0, -10.6, 1.55, 0, 6.2832); c.fill();
    /* rope hand */
    c.strokeStyle = '#c01020'; c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(wall * 6, -20); c.lineTo(wall * 8, -42); c.stroke();
    c.fillStyle = '#f3d2b1'; c.beginPath(); c.arc(wall * 8, -42, 2.2, 0, 6.2832); c.fill();
    /* free hand: gesture */
    var hx, hy, f = -wall;
    if (hi) { hx = f * (11 + Math.sin(t * 12) * 2.5); hy = -46 + Math.cos(t * 12) * 2; }
    else if (mid) { hx = f * 12; hy = -30 + Math.sin(t * 6) * 0.8; }
    else if (lo) { hx = f * 6.5; hy = -37 + Math.sin(t * 10) * 0.9; }
    else { hx = f * 13; hy = -23 + Math.sin(t * 3) * 0.8; }
    c.strokeStyle = '#c01020'; c.lineWidth = 3.3;
    c.beginPath(); c.moveTo(f * 5, -20); c.quadraticCurveTo(f * (lo ? 11 : 10), (hy - 20) / 2 - (lo ? 6 : 0), hx, hy); c.stroke();
    c.fillStyle = '#f3d2b1';
    if (mid) {
      c.beginPath(); c.ellipse(hx, hy, 2.9, 2.6, 0, 0, 6.2832); c.fill();
      c.strokeStyle = '#f3d2b1'; c.lineWidth = 2.1; c.beginPath(); c.moveTo(hx, hy - 1.5); c.lineTo(hx, hy - 6); c.stroke();
      c.strokeStyle = '#b98b6a'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(hx - 2.6, hy); c.lineTo(hx + 2.6, hy); c.stroke();
    } else if (kind === 'ask') {
      c.beginPath(); c.ellipse(hx, hy, 3.2, 2.4, 0, 0, 6.2832); c.fill();
    } else { c.beginPath(); c.arc(hx, hy, 2.6, 0, 6.2832); c.fill(); }
    /* face */
    c.fillStyle = '#f3d2b1'; c.beginPath(); c.arc(0, -29, 6.3, 0, 6.2832); c.fill();
    c.fillStyle = lo ? 'rgba(240,90,90,.35)' : '#f58a8a';
    c.beginPath(); c.ellipse(-4.3, -27.1, 2.0, 1.3, 0, 0, 6.2832); c.fill();
    c.beginPath(); c.ellipse(4.3, -27.1, 2.0, 1.3, 0, 0, 6.2832); c.fill();
    c.fillStyle = '#fff';
    c.beginPath(); c.moveTo(-5.3, -27); c.quadraticCurveTo(0, -16.5, 5.3, -27); c.quadraticCurveTo(0, -22, -5.3, -27); c.fill();
    c.beginPath(); c.ellipse(0, -25.2, 5.1, 3.1, 0, 0, 6.2832); c.fill();
    c.strokeStyle = '#3a2a22'; c.lineWidth = 1.2; c.lineCap = 'round';
    if (hi) {
      c.beginPath(); c.arc(-2.1, -29.6, 1.3, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      c.beginPath(); c.arc(2.1, -29.6, 1.3, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
    } else if (lo) {
      c.beginPath(); c.moveTo(-3.2, -30.2); c.lineTo(-1.0, -29.8); c.stroke();
      c.beginPath(); c.moveTo(3.2, -30.2); c.lineTo(1.0, -29.8); c.stroke();
      c.beginPath(); c.moveTo(-3.4, -32.4); c.lineTo(-1.2, -33.2); c.stroke();
      c.beginPath(); c.moveTo(3.4, -32.4); c.lineTo(1.2, -33.2); c.stroke();
    } else {
      c.fillStyle = '#222';
      c.beginPath(); c.ellipse(-2.0, -30.0, 0.95, 1.15, 0, 0, 6.2832); c.fill();
      c.beginPath(); c.ellipse(2.0, -30.0, 0.95, 1.15, 0, 0, 6.2832); c.fill();
    }
    c.strokeStyle = '#6a2030'; c.lineWidth = 1.2;
    if (hi) { c.fillStyle = '#8a2030'; c.beginPath(); c.ellipse(0, -25.4, 2.2, 1.6, 0, 0, Math.PI); c.fill(); }
    else if (lo) { c.beginPath(); c.moveTo(-1.8, -25.4); c.quadraticCurveTo(-0.9, -26.2, 0, -25.4); c.quadraticCurveTo(0.9, -24.6, 1.8, -25.4); c.stroke(); }
    else { c.beginPath(); c.moveTo(-1.8, -26.0); c.quadraticCurveTo(0, -24.2, 1.8, -26.0); c.stroke(); }
    if (lo) {   /* sweat drop */
      var dy = (t * 6) % 6;
      c.fillStyle = '#7ec8ff'; c.beginPath(); c.moveTo(f * -7.5, -35 + dy); c.quadraticCurveTo(f * -9.6, -31.5 + dy, f * -7.5, -30.6 + dy); c.quadraticCurveTo(f * -5.4, -31.5 + dy, f * -7.5, -35 + dy); c.fill();
    }
    c.fillStyle = '#d92b2b';
    c.beginPath(); c.moveTo(-6.4, -33); c.quadraticCurveTo(-2, -46, 8, -42); c.quadraticCurveTo(4, -36, 5.4, -33); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -33, 7.0, 2.2, 0, 0, 6.2832); c.fill();
    c.beginPath(); c.arc(8.4, -42, 2.4, 0, 6.2832); c.fill();
    c.restore();
  }
  window.__nkDeco.santaPose = function (kind, secs) { santaPose = kind ? { kind: kind, t: 0, d: secs || 0 } : null; if (santaOn) drawSantaLayer(0); return !!santaPose; };
  window.__nkDeco.santaPoseNow = function () { return santaPose; };
  window.__nkDeco.santaOn = function () { return santaOn; };
  function syncSantaHit() {
    if (!santaHitEl) return;
    var b = santaOn && santaCur && !RM ? santaBox() : null, m, l, t, r, bot;
    m = santaCur && santaCur.mode;
    if (!b || (tapReact && tapReact.kind === 'fall') || m === 'slip' || m === 'lie' || m === 'wait' || m === 'shake' || m === 'stand') { santaHitEl.style.display = 'none'; return; }
    l = b.left + 3; t = b.top + 6; r = b.right - 3; bot = b.bottom - 2;
    if (r - l < 10 || bot - t < 10) { santaHitEl.style.display = 'none'; return; }
    santaHitEl.style.display = '';
    santaHitEl.style.left = l + 'px'; santaHitEl.style.top = t + 'px';
    santaHitEl.style.width = (r - l) + 'px'; santaHitEl.style.height = (bot - t) + 'px';
  }
  function onSantaPointer(e) {
    e.preventDefault(); e.stopPropagation();
    startSantaTap();
  }

  function initSanta() {
    if (santaCv || !XM || !DAY) return;
    santaCv = el('canvas', 'xm-santa'); fixedStyle(santaCv, 9999); santaCv.style.display = 'none';
    document.body.appendChild(santaCv); santaCtx = santaCv.getContext('2d'); sizeSanta();
    santaHitEl = el('div', 'xm-santa xm-santa-hit');
    fixedStyle(santaHitEl, 10000);
    santaHitEl.style.pointerEvents = 'auto';
    santaHitEl.style.width = '0'; santaHitEl.style.height = '0';
    santaHitEl.style.display = 'none';
    document.body.appendChild(santaHitEl);
    santaHitEl.addEventListener('pointerdown', onSantaPointer);
  }
  function sizeSanta() {
    if (!santaCv) return;
    santaCv.width = Math.round(W * DPR); santaCv.height = Math.round(H * DPR);
    santaCv.style.width = W + 'px'; santaCv.style.height = H + 'px';
  }
  function menuFrame() {
    var sels = ['.menu-panel', '.start-card', '.menu-center', '.start-overlay', '#screen-menu.active', '#screen-title.active', '#scr-title.active', '#frame', 'header', '#app'];
    var best = null, bestA = 0;
    for (var i = 0; i < sels.length; i++) {
      var L; try { L = document.querySelectorAll(sels[i]); } catch (e) { continue; }
      for (var j = 0; j < L.length; j++) {
        var e = L[j], r = e.getBoundingClientRect();
        if (r.width < 80 || r.height < 80 || r.bottom < 40 || r.top > H - 20) continue;
        if (getComputedStyle(e).visibility === 'hidden' || !e.getClientRects().length) continue;
        var a = Math.min(r.width, W) * Math.min(r.height, H);
        var inset = (r.left > 10 || r.right < W - 10 || r.top > 8);
        var score = a * (inset ? 1.35 : 0.7);
        if (score > bestA) { bestA = score; best = r; }
      }
    }
    return best || { left: 16, top: 40, right: W - 16, bottom: H - 16, width: W - 32, height: H - 56 };
  }
  var wallCache = null, wallAt = -1e9;
  function menuWall() {
    var now = performance.now();
    if (wallCache && now - wallAt < 250 && !window.__nkDecoHold) return wallCache;
    var L = document.querySelectorAll('button,a[href],.btn,[role=button],input:not([type=hidden]),select,summary'), i, t = 1e9, b = -1, n = 0, LB = {}, RB = {}, cand = [];
    function vote(B, x, wgt) { var k = Math.round(x / 4), o = B[k] || (B[k] = { w: 0, s: 0 }); o.w += wgt; o.s += x * wgt; }
    function pick(B) { var best = null, k; for (k in B) if (!best || B[k].w > best.w) best = B[k]; return best ? best.s / best.w : 0; }
    for (i = 0; i < L.length; i++) {
      var e = L[i];
      if (e.closest('.xm-hat,.xm-santa,.xm-banner,.nk-pets,' + CTL_SEL)) continue;
      var q = e.getBoundingClientRect();
      if (q.width < 80 || q.height < 18 || q.width > W * 0.94 || q.bottom < 20 || q.top > H - 10 || q.left < 2) continue;
      if (!e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') continue;
      var wg = q.width * q.height; vote(LB, q.left, wg); vote(RB, q.right, wg);
      cand.push(q); n++;
    }
    var l = pick(LB), r = pick(RB);
    for (i = 0; i < cand.length; i++) { var cq = cand[i]; if (Math.abs(cq.left - l) <= 8 || Math.abs(cq.right - r) <= 8) { if (cq.top < t) t = cq.top; if (cq.bottom > b) b = cq.bottom; } }
    if (n < 2) { var f = menuFrame(); l = f.left; r = f.right; t = f.top; b = f.bottom; }
    var texts = [], tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), nd;
    while ((nd = tw.nextNode())) {
      if (!nd.nodeValue.trim()) continue;
      var pe = nd.parentElement; if (!pe || pe.closest('.xm-hat,.xm-santa,.xm-banner,.nk-pets,script,style,noscript,.nk-lang-list')) continue;
      var cs = getComputedStyle(pe); if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
      var rg = document.createRange(); rg.selectNodeContents(nd);
      var rr = rg.getClientRects();
      for (var ri = 0; ri < rr.length; ri++) { var z = rr[ri]; if (z.width < 2 || z.height < 2 || z.bottom < 0 || z.top > H || z.right < 0 || z.left > W) continue; var hv = document.elementFromPoint(Math.min(W - 1, Math.max(0, (z.left + z.right) / 2)), Math.min(H - 1, Math.max(0, (z.top + z.bottom) / 2))); if (hv && hv !== pe && !pe.contains(hv) && !hv.contains(pe)) continue; texts.push({ left: z.left, right: z.right, top: z.top, bottom: z.bottom }); }
    }
    var bs = document.querySelectorAll('button,a,input,select,textarea,[role=button],summary'), bi, be, br2;
    for (bi = 0; bi < bs.length; bi++) {
      be = bs[bi]; if (be.closest('.xm-hat,.xm-santa,.nk-pets,.nk-lang-list') || !be.getClientRects().length) continue;
      br2 = be.getBoundingClientRect(); if (br2.height < 14 || br2.width < 36 || br2.bottom < 0 || br2.top > H || br2.width > W * 1.5) continue;
      var bcs = getComputedStyle(be); if (bcs.visibility === 'hidden' || bcs.opacity === '0') continue;
      var bhv = document.elementFromPoint(Math.min(W - 1, Math.max(0, (br2.left + br2.right) / 2)), Math.min(H - 1, Math.max(0, (br2.top + br2.bottom) / 2)));
      if (bhv && bhv !== be && !be.contains(bhv) && !bhv.contains(be)) continue;
      texts.push({ left: br2.left + 8, right: br2.right - 8, top: br2.top, bottom: br2.bottom });
    }
    wallCache = { left: l, right: r, top: Math.max(0, t), bottom: Math.min(H, b), texts: texts }; wallAt = now;
    return wallCache;
  }
  function footerTop() {
    var e = document.querySelector('#app-version,#meta-version,#site-version,#site-meta,.build'), ft = H;
    if (e && e.getClientRects().length) { var q = e.getBoundingClientRect(); if (q.top > H * 0.5) ft = q.top; }
    return ft;
  }
  function freeRun(blk, l, r, sc, yLo, yHi) {
    var best = null, cur = null, y, i, q, ok;
    for (y = yHi; y >= yLo; y -= 3) {
      var t = y - 50 * sc - 2, bt = y + 4 * sc + 2; ok = true;
      for (i = 0; i < blk.length; i++) { q = blk[i]; if (q.right > l && q.left < r && q.top < bt && q.bottom > t) { ok = false; break; } }
      if (ok) { if (!cur) cur = { b: y, t: y }; else cur.t = y; }
      else { if (cur && (!best || cur.b - cur.t > best.b - best.t)) best = cur; cur = null; }
    }
    if (cur && (!best || cur.b - cur.t > best.b - best.t)) best = cur;
    return best;
  }

  function panelFrames() {
    var out = [], L, i, e, q, seen = {}, k;
    try { L = document.querySelectorAll('button,a[href],.btn,[role=button],.menu-panel,.menu-center,.start-card,.com-rank-panel,.menu-medals,.title-lv,.btn-col,.cpu-diff-block,.mode-block,header,.menu-brand,h1,.title-logo,.start-overlay,.start-nav'); } catch (err) { return out; }
    for (i = 0; i < L.length; i++) {
      e = L[i];
      if (e.closest('.xm-hat,.xm-santa,.xm-banner,.nk-pets,' + CTL_SEL)) continue;
      q = e.getBoundingClientRect();
      if (q.width < 80 || q.height < 24 || q.left < 6 || q.left > W * 0.55 || q.bottom < 8 || q.top > H - 8) continue;
      if (q.left < 8 && q.width > W * 0.92) continue;  /* skip full-bleed backgrounds, keep inset wide panels */
      if (!e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') continue;
      k = [Math.round(q.left / 2) * 2, Math.round(q.top / 2) * 2, Math.round(q.width / 2) * 2, Math.round(q.height / 2) * 2].join(',');
      if (seen[k]) continue; seen[k] = 1;
      out.push({ left: q.left, right: q.right, top: q.top, bottom: q.bottom });
    }
    return out;
  }
  function wallAtY(frames, y, prefer, sd) {
    var best = null, i, f, edge, g, dist;
    for (i = 0; i < frames.length; i++) {
      f = frames[i];
      if (y < f.top - 8 || y > f.bottom + 8) continue;
      /* if a panel sits too close to the screen edge, cling a little further in so Santa stays on-screen */
      var minE = 25;
      edge = sd < 0 ? Math.max(f.left, minE) : Math.min(f.right, W - minE);
      g = sd < 0 ? edge : W - edge;
      if (g < 16) continue;
      if (prefer == null) {
        if (!best || (sd < 0 ? edge > best.edge : edge < best.edge)) best = { edge: edge, g: g };
      } else {
        dist = Math.abs(edge - prefer);
        if (!best || dist < best.dist) best = { edge: edge, g: g, dist: dist };
      }
    }
    return best;
  }
  function pathAt(tg, y) {
    var pts = tg.path, i, u, a, b;
    if (!pts || !pts.length) return { x: tg.x, rope: tg.rope, sc: tg.sc };
    if (y >= pts[0].y) return pts[0];
    if (y <= pts[pts.length - 1].y) return pts[pts.length - 1];
    for (i = 0; i < pts.length - 1; i++) if (y <= pts[i].y && y >= pts[i + 1].y) {
      a = pts[i]; b = pts[i + 1]; u = (a.y - y) / Math.max(1e-3, a.y - b.y);
      return { x: a.x + (b.x - a.x) * u, rope: a.rope + (b.rope - a.rope) * u, sc: a.sc + (b.sc - a.sc) * u };
    }
    return pts[0];
  }
  var tgCache = null, tgKey = '';
  function climbTarget() {
    var U = menuWall(), key = wallAt + '|' + W + 'x' + H + '|' + DAY + '|' + (petOn ? petTop : -1);
    if (tgCache && key === tgKey) return tgCache;
    var C = ctlBoxes(), best = null, sd, k, blk = U.texts.concat(C), frames = panelFrames();
    var ts = document.querySelectorAll('button,a,input,select,textarea,[role=button],summary'), ti, te, tr;
    for (ti = 0; ti < ts.length; ti++) {
      te = ts[ti]; if (te.closest('.xm-hat,.xm-santa,.nk-pets,.nk-lang-list') || !te.getClientRects().length) continue;
      tr = te.getBoundingClientRect();
      if (tr.height < 14 || tr.width < 36 || tr.bottom < 0 || tr.top > H) continue;
      blk.push({ left: tr.left + 2, right: tr.right - 2, top: tr.top, bottom: tr.bottom });
    }
    var tw2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), nd2, pe2, cs2, rg2, rr2, ri2, z2;
    while ((nd2 = tw2.nextNode())) {
      if (!nd2.nodeValue.trim()) continue;
      pe2 = nd2.parentElement; if (!pe2 || pe2.closest('.xm-hat,.xm-santa,.xm-banner,.nk-pets,script,style,noscript,.nk-lang-list')) continue;
      cs2 = getComputedStyle(pe2); if (cs2.display === 'none' || cs2.visibility === 'hidden' || cs2.opacity === '0') continue;
      rg2 = document.createRange(); rg2.selectNodeContents(nd2); rr2 = rg2.getClientRects();
      for (ri2 = 0; ri2 < rr2.length; ri2++) {
        z2 = rr2[ri2]; if (z2.width < 2 || z2.height < 2 || z2.bottom < 0 || z2.top > H || z2.right < 0 || z2.left > W) continue;
        blk.push({ left: z2.left, right: z2.right, top: z2.top, bottom: z2.bottom });
      }
    }
    var ve = document.querySelector('#app-version,#meta-version,#site-version,#site-meta,.build');
    if (ve && ve.getClientRects().length) { var vq = ve.getBoundingClientRect(); blk.push({ left: vq.left, right: vq.right, top: vq.top, bottom: vq.bottom }); }
    if (petOn && pets) {
      var pd = petBoxVP(pets.dog), pcc = petBoxVP(pets.cat);
      blk.push({ left: pd.left - 8, right: pd.right + 8, top: pd.top - 8, bottom: pd.bottom + 8 });
      blk.push({ left: pcc.left - 8, right: pcc.right + 8, top: pcc.top - 8, bottom: pcc.bottom + 8 });
    }
    var floorY = Math.min(U.bottom + 2, footerTop() - 6, H - 8);
    var isHubHome = /(?:^|\/)(?:index\.html)?$/.test(location.pathname) && !document.querySelector('#screen-menu,#screen-title,#scr-title,.start-overlay,.start-card,.menu-panel') && document.querySelectorAll('a[href*="shooting-online"],a[href*="househouse"],a[href*="nekotsuri"]').length >= 2;
    if (isHubHome && W < 800) { best = { none: true }; tgCache = best; tgKey = key; return best; }
    for (k = 0; k < 2; k++) {
      sd = k ? 1 : -1;
      var edge0 = sd < 0 ? U.left : U.right, gutter0 = sd < 0 ? edge0 : W - edge0;
      if (gutter0 < 16) continue;
      /* keep previously hidden title screens hidden: only extend the path if the button-column itself already had a climb */
      var scC = Math.max(0.6, Math.min(1.3, (gutter0 - 10) / 38)); scC = Math.min(scC, Math.max(0.28, ((sd < 0 ? edge0 - 4 : W - edge0 - 4) - 2) / 34.2));
      var xC = sd < 0 ? edge0 - 4 - 7.2 * scC : edge0 + 4 + 7.2 * scC;
      var blC = sd < 0 ? xC - 27 * scC - 2 : xC - 13 * scC - 2, brC = sd < 0 ? xC + 13 * scC + 2 : xC + 27 * scC + 2;
      var yLoC = Math.max(U.top + 52 * scC + 2, petOn ? petTop + PH + 50 * scC : 0);
      var runC = freeRun(U.texts.concat(C), blC, brC, scC, yLoC, floorY);
      if (!runC || runC.b - runC.t < 80) continue;
      if (!petOn) {
        var cand0 = { x: xC, rope: sd < 0 ? edge0 - 4 : edge0 + 4, side: sd, sc: scC, y0: runC.b, y1: runC.t, gutter: gutter0, path: null, score: (runC.b - runC.t) + Math.min(gutter0, 80) * 0.5 };
        if (sd < 0) { best = cand0; break; }
        if (!best || cand0.score > best.score) best = cand0;
        continue;
      }
      var pts = [], y, edge = edge0, winfo, sc, rope, x, bl, br, hit, i, q, t, bt, ok, runB = null, runT = null, bestRun = null, lastClear = null;
      var yTopGoal = 8;
      function pose(ed) {
        var g = sd < 0 ? ed : W - ed;
        var rp = sd < 0 ? ed - 4 : ed + 4;
        var sc0 = Math.min(Math.max(0.5, Math.min(1.3, (g - 8) / 38)), Math.max(0.28, ((sd < 0 ? rp : W - rp) - 2) / 34.2));
        var xx = sd < 0 ? rp - 7.2 * sc0 : rp + 7.2 * sc0;
        return { edge: ed, x: xx, rope: rp, sc: sc0, g: g };
      }
      function blocked(po, yy) {
        if (po.g < 12 || po.x < 0 || po.x > W) return true;
        var b1 = sd < 0 ? po.x - 27 * po.sc - 2 : po.x - 13 * po.sc - 5;
        var b2 = sd < 0 ? po.x + 13 * po.sc + 5 : po.x + 27 * po.sc + 2;
        var tt = yy - 50 * po.sc - 2, bb = yy + 4 * po.sc + 2, jj, qq;
        if (b1 < -1 || b2 > W + 1) return true;
        for (jj = 0; jj < blk.length; jj++) { qq = blk[jj]; if (qq.right > b1 && qq.left < b2 && qq.top < bb && qq.bottom > tt) return true; }
        return false;
      }
      for (y = floorY; y >= 4; y -= 4) {
        winfo = wallAtY(frames, y, edge, sd) || wallAtY(frames, y, null, sd);
        if (winfo) {
          var nextE = winfo.edge;
          /* don't snap back onto a panel when that pose would cover text */
          if (sd < 0 && nextE > edge && blocked(pose(nextE), y)) { /* keep gutter edge */ }
          else if (sd > 0 && nextE < edge && blocked(pose(nextE), y)) { /* keep gutter edge */ }
          else edge = nextE;
        }
        var po = pose(edge);
        if (blocked(po, y)) {
          /* sidestep toward the gutter until the box is clear of text */
          var e2, found = null, step = sd < 0 ? -2 : 2, lim = sd < 0 ? 12 : W - 12;
          for (e2 = edge; sd < 0 ? e2 >= lim : e2 <= lim; e2 += step) {
            po = pose(e2);
            if (!blocked(po, y)) { found = po; break; }
          }
          if (found) { po = found; edge = found.edge; }
          else {
            var forced = pose(lim);
            if (forced.g >= 12 && forced.x >= 0 && forced.x <= W) { po = forced; edge = forced.edge; }
            else if (lastClear) { po = lastClear; edge = lastClear.edge; }
          }
        }
        if (!blocked(po, y)) lastClear = { edge: po.edge, x: po.x, rope: po.rope, sc: po.sc, g: po.g };
        pts.push({ y: y, edge: po.edge, x: po.x, rope: po.rope, sc: po.sc, g: po.g });
        if (pts.length >= 2) {
          var pv = pts[pts.length - 2], cu = pts[pts.length - 1];
          if (Math.abs(cu.x - pv.x) > 3) {
            pts.splice(pts.length - 1, 0, { y: pv.y, edge: cu.edge, x: cu.x, rope: cu.rope, sc: cu.sc, g: cu.g });
          }
        }
      }
      /* highest feet: beside / just under the pets. Language picker, back and title are in blk, so the path sidesteps or stops if it would cover them — they are not a full-width ceiling. */
      sc = pts.length ? pts[pts.length - 1].sc : 0.8;
      yTopGoal = petOn ? Math.max(8, petTop + PH + 8) : 8;
      function betterRun(a, b) {
        if (!b) return true;
        var aTop = a.t <= yTopGoal + 24, bTop = b.t <= yTopGoal + 24;
        if (aTop !== bTop) return aTop;
        if ((a.b - a.t) !== (b.b - b.t)) return (a.b - a.t) > (b.b - b.t);
        return a.t < b.t;
      }
      /* prefer a free run that reaches the pets; otherwise the longest */
      for (i = 0; i < pts.length; i++) {
        x = pts[i].x; sc = pts[i].sc; y = pts[i].y;
        bl = sd < 0 ? x - 27 * sc - 2 : x - 13 * sc - 2;
        br = sd < 0 ? x + 13 * sc + 2 : x + 27 * sc + 2;
        t = y - 50 * sc - 2; bt = y + 4 * sc + 2; ok = (pts[i].g >= 16) && (y >= yTopGoal);
        if (ok) {
          for (var j = 0; j < blk.length; j++) { q = blk[j]; if (q.right > bl && q.left < br && q.top < bt && q.bottom > t) { ok = false; break; } }
        }
        if (ok) { if (runB == null) runB = y; runT = y; }
        else { if (runB != null && betterRun({ b: runB, t: runT }, bestRun)) bestRun = { b: runB, t: runT }; runB = runT = null; }
      }
      if (runB != null && betterRun({ b: runB, t: runT }, bestRun)) bestRun = { b: runB, t: runT };
      if (!bestRun || (bestRun.t > yTopGoal + 24 && bestRun.b - bestRun.t < 80)) {
        var cand0 = { x: xC, rope: sd < 0 ? edge0 - 4 : edge0 + 4, side: sd, sc: scC, y0: runC.b, y1: runC.t, gutter: gutter0, path: null, score: (runC.b - runC.t) + Math.min(gutter0, 80) * 0.5 };
        if (sd < 0) { best = cand0; break; }
        if (!best || cand0.score > best.score) best = cand0;
        continue;
      }
      /* trim path from the top of the free run down to the column floor (date-based start height needs the full height) */
      var botY = Math.max(bestRun.b, runC.b);
      var path = pts.filter(function (p) { return p.y <= botY + 0.5 && p.y >= bestRun.t - 0.5; });
      if (path.length < 2) continue;
      var topP = path[path.length - 1], botP = path[0];
      var cand = { x: botP.x, rope: botP.rope, side: sd, sc: botP.sc, y0: botY, y1: bestRun.t, gutter: Math.max(gutter0, botP.g), path: path, score: (botY - bestRun.t) + Math.min(Math.max(gutter0, botP.g), 80) * 0.5 };
      if (sd < 0 && gutter0 >= 16) { best = cand; break; }
      if (!best || cand.score > best.score) best = cand;
    }
    if (!best || best.gutter < 16) best = { none: true };
    if (best.none) { tgCache = best; tgKey = key; return best; }
    var f = DAY >= 24 ? 1 : Math.max(0, Math.min(1, (DAY - 1) / 23));
    best.S = Math.max(best.y1, Math.min(best.y0, best.y0 - (best.y0 - best.y1 - 70) * f));
    best.f = f;
    var atS = pathAt(best, best.S); best.x = atS.x; best.rope = atS.rope; best.sc = atS.sc;
    tgCache = best; tgKey = key;
    return best;
  }
  function drawSantaFig(c, climb, t, side, mood, phIn, scl) {
    c.save();
    if (climb && mood === 'angry') { drawAngrySanta(c, t, side, scl); c.restore(); return; }
    if (climb) {
      // local +x is toward the wall; flip when hanging on the right edge
      if (side >= 0) c.scale(-1, 1);
      if (scl && scl !== 1) c.scale(scl, scl);
      var wob = mood === 'wobble', slip = mood === 'slip' || wob, rec = mood === 'stand';
      var cheer = mood === 'cheer' || mood === 'arrive' || mood === 'give';
      var lie = mood === 'lie' || mood === 'wait', shk = mood === 'shake', lim = lie || shk;   /* lim: limp, dazed limbs */
      var ease2 = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
      var gr = mood === 'stand' ? 0.3 + 0.7 * ease2(phIn * 1.3) : 1;   /* arms reach up to grab the frame again */
      var ph = RM ? 0.6 : ((rec || lim) ? 0.6 : (mood === 'climb' ? phIn : (mood === 'give' ? t * 7 : t * 17)));
      var upA = Math.sin(ph), upB = Math.sin(ph + Math.PI);
      var bob = (RM || lim) ? 0 : (slip ? Math.sin(t * 22) * 1.8 : -Math.abs(Math.cos(ph)) * (rec ? 3.2 : 2.4));
      c.translate(-1, bob - 2);
      if (lim || rec) {
        var ang = 0, sp = phIn;
        if (mood === 'lie') ang = -0.55 + (-1.5708 + 0.55) * ease2(sp / 0.3);
        else if (mood === 'wait') ang = -1.5708;
        else if (shk) ang = -1.5708 + (1.5708 - 0.3) * ease2(sp / 0.4);
        else ang = -0.3 * (1 - ease2(sp));
        if (lie) { c.translate(0, -8 + (RM ? 0 : Math.sin(t * 2.4) * 0.5)); }
        else if (shk) { c.translate(0, -8 * (1 - ease2(sp / 0.4))); }
        c.rotate(ang);
      }
      if (slip) c.rotate(wob ? (-0.22 + Math.sin(t * 9) * 0.2) : (-0.55 + Math.sin(t * 16) * 0.18));
      // sack on the BACK (away from the wall)
      c.save();
      c.translate(slip ? -15 : (lie ? -12 : -13), slip ? -2 : (lie ? -10 : -17));
      c.rotate(slip ? (-1.45 + Math.sin(t * 16) * 0.35) : (lie ? -0.2 : -0.55 + (RM ? 0 : Math.sin(ph) * 0.06)));
      c.fillStyle = '#7a1826';
      c.beginPath(); c.ellipse(0, 1, 8.2, 10.5, 0.15, 0, 6.2832); c.fill();
      c.fillStyle = '#5a101c';
      c.beginPath(); c.ellipse(-1.2, 3, 5.4, 6.5, 0.15, 0, 6.2832); c.fill();
      c.fillStyle = '#e8b82a';
      c.fillRect(-2.6, -10.5, 5.4, 2.8);
      c.beginPath(); c.arc(0, -11.6, 2, 0, 6.2832); c.fill();
      c.fillStyle = '#2ee36a'; c.beginPath(); c.arc(3.4, -1.5, 2, 0, 6.2832); c.fill();
      c.fillStyle = '#5ab0ff'; c.beginPath(); c.arc(-3.2, 3.2, 1.8, 0, 6.2832); c.fill();
      c.fillStyle = '#ff6b4a'; c.beginPath(); c.arc(1.6, 5.4, 1.6, 0, 6.2832); c.fill();
      c.restore();
      // far (lower) limbs first, then body, then near limbs — cling to the wall at +x
      function limb(far, isArm, u) {
        var sx = isArm ? -2 : -3, sy = isArm ? -20 : -10;
        if (slip || lim) {
          var K = lim ? 0.25 : 1;
          var w = lim ? (t * 1.6 + (far ? 2.1 : 0) + (isArm ? 0 : 1.2)) : (t * (isArm ? 20 : 17) + (far ? 2.1 : 0) + (isArm ? 0 : 1.2));
          var hx, hy;
          if (lim) {   /* limp: arms flop out to the sides, legs sprawl */
            if (isArm) { hx = (far ? 3 : -4) + Math.sin(w) * 1.2; hy = (far ? -4 : -3) + Math.cos(w) * 1.2; }
            else { hx = (far ? -9 : 7) + Math.sin(w) * 0.8; hy = (far ? 6 : 8) + Math.cos(w) * 0.8; }
          } else
          if (isArm && !far) { hx = -8 + Math.sin(w) * 7; hy = -28 + Math.cos(w) * 8; } // near arm flails up
          else if (isArm) { hx = 2 + Math.sin(w) * 6; hy = -14 + Math.cos(w) * 7; } // far arm grabs at the bag
          else if (!far) { hx = 4 + Math.sin(w) * 7; hy = 4 + Math.cos(w) * 5; }
          else { hx = -6 + Math.sin(w) * 6; hy = 2 + Math.cos(w) * 5; }
          c.strokeStyle = '#c01020'; c.lineWidth = far ? 2.6 : 3.3; c.lineCap = 'round';
          c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + Math.sin(w) * 5, (sy + hy) / 2, hx, hy); c.stroke();
          if (isArm) {
            c.fillStyle = '#f3d2b1';
            c.beginPath(); c.arc(hx, hy, far ? 2.0 : 2.5, 0, 6.2832); c.fill();
          } else {
            c.fillStyle = '#1a1a1a';
            c.beginPath(); c.ellipse(hx, hy + 0.5, 3.3, 1.7, Math.sin(w) * 0.7, 0, 6.2832); c.fill();
          }
          return;
        }
        if (cheer) {
          var wv = RM ? 0.3 : Math.sin((phIn || 0) * 4.5 + (isArm ? 0 : 1.2));
          if (mood === 'give' && isArm && !far) {   /* hold the present out toward the pets, wind up and throw */
            var gh = (SC && SC.hand) || [12, -24];
            c.strokeStyle = '#c01020'; c.lineWidth = 3.3; c.lineCap = 'round';
            c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo((sx + gh[0]) / 2, (sy + gh[1]) / 2 + 2, gh[0], gh[1]); c.stroke();
            c.fillStyle = '#f3d2b1'; c.beginPath(); c.arc(gh[0], gh[1], 2.5, 0, 6.2832); c.fill();
            return;
          }
          if (isArm && !far) { hx = -12 + wv * 2; hy = -38 - wv * 10; }  /* wave toward the pets */
          else if (isArm) { hx = 7.2; hy = -44; }
          else if (!far) { hx = 6; hy = -4; }
          else { hx = 7; hy = -8; }
          c.strokeStyle = '#c01020'; c.lineWidth = far ? 2.6 : 3.3; c.lineCap = 'round';
          c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + (isArm ? -4 : 3), (sy + hy) / 2, hx, hy); c.stroke();
          if (isArm) { c.fillStyle = '#f3d2b1'; c.beginPath(); c.arc(hx, hy, far ? 2.0 : 2.5, 0, 6.2832); c.fill(); }
          else { c.fillStyle = '#1a1a1a'; c.beginPath(); c.ellipse(hx, hy + 0.5, 3.3, 1.7, 0.15, 0, 6.2832); c.fill(); }
          return;
        }
        var reach = isArm ? (-44 - u * 8) : (-6 - u * 7);
        var midX = isArm ? (3 + (far ? -1.2 : 0.4)) : (6 + (far ? -1 : 0.6));
        var midY = isArm ? (sy + reach) / 2 : ((-10 + reach) / 2 - 2);
        var hx = 7.2, hy = gr < 1 ? sy + (reach - sy) * gr : reach;
        c.strokeStyle = isArm ? '#c01020' : '#c01020';
        c.lineWidth = far ? 2.6 : 3.3;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(sx, sy);
        c.quadraticCurveTo(midX + 3.5, midY, hx, hy);
        c.stroke();
        if (isArm) {
          c.fillStyle = '#f3d2b1';
          c.beginPath(); c.arc(hx, hy, far ? 2.0 : 2.35, 0, 6.2832); c.fill();
          // fingers hooking the wall
          c.strokeStyle = '#e8c4a0'; c.lineWidth = 1.1;
          c.beginPath(); c.moveTo(hx + 0.6, hy - 1.4); c.lineTo(hx + 2.6, hy - 2.2); c.stroke();
        } else {
          c.fillStyle = '#1a1a1a';
          c.beginPath(); c.ellipse(hx + 0.4, hy + 0.6, 3.4, 1.7, 0.15, 0, 6.2832); c.fill();
        }
      }
      limb(true, true, upB);
      limb(true, false, upA);
      // body — profile, belly toward the wall
      c.fillStyle = '#d92b2b';
      c.beginPath(); c.ellipse(-1.5, -16, 7.2, 11.2, 0.18, 0, 6.2832); c.fill();
      c.fillStyle = '#fff'; c.fillRect(-8, -9.2, 13.5, 2.3);
      c.fillStyle = '#222'; c.fillRect(-8, -12.2, 13.5, 3.1);
      c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(0.6, -10.6, 1.55, 0, 6.2832); c.fill();
      // near limbs (on top)
      limb(false, true, upA);
      limb(false, false, upB);
      // head in profile, facing the wall
      c.save();
      if (shk) {   /* shake the head side to side (3 swings), then settle */
        var sk = Math.max(0, phIn - 0.4), dk = Math.max(0, 1 - Math.max(0, phIn - 1.35) / 0.25), sa = Math.sin(sk * 6.2832 * 2.5) * dk;
        c.translate(0, -24); c.scale(Math.cos(sa * 0.95), 1); c.rotate(sa * 0.35); c.translate(0, 24);
      }
      c.fillStyle = '#f3d2b1';
      c.beginPath(); c.ellipse(1.2, -29.2, 5.6, 6.0, 0.1, 0, 6.2832); c.fill();
      // nose toward wall
      c.beginPath(); c.ellipse(6.2, -28.2, 1.7, 1.25, 0.2, 0, 6.2832); c.fill();
      c.fillStyle = '#e07a7a'; c.beginPath(); c.arc(6.6, -28.0, 0.7, 0, 6.2832); c.fill();
      // beard flowing down the chest, still leaving the profile
      c.fillStyle = '#fff';
      c.beginPath();
      c.moveTo(-2.4, -26.5);
      c.quadraticCurveTo(-3.2, -18, 3.2, -17.5);
      c.quadraticCurveTo(7.2, -20.5, 5.6, -26);
      c.quadraticCurveTo(1, -23.5, -2.4, -26.5);
      c.fill();
      if (lim) {
        // dazed face: X eyes + orbiting stars while lying, half-lidded after, eyes squeezed shut while shaking
        c.strokeStyle = '#3a2a22'; c.lineWidth = 1.1; c.lineCap = 'round';
        c.beginPath();
        if (mood === 'lie') { c.moveTo(2.2, -31.6); c.lineTo(4.8, -29); c.moveTo(4.8, -31.6); c.lineTo(2.2, -29); }
        else if (mood === 'wait') { c.moveTo(2.2, -30.2); c.lineTo(4.8, -30.2); }
        else { c.moveTo(2.2, -31); c.lineTo(4.6, -30); c.moveTo(2.2, -29); c.lineTo(4.6, -30); }
        c.stroke();
        c.fillStyle = '#e07a7a'; c.beginPath(); c.arc(5.8, -26.2, mood === 'lie' ? 0.9 : 0.7, 0, 6.2832); c.fill();
        if (mood === 'lie') {
          c.fillStyle = '#ffe36a';
          for (var si = 0; si < 3; si++) { var sa2 = t * 4.5 + si * 2.0944; star(c, 1 + Math.cos(sa2) * 9, -41 + Math.sin(sa2) * 2.6, 1.9); }
        }
      } else if (slip) {
        // motion dashes (falling only)
        if (!wob) {
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; c.lineCap = 'round';
        for (var mi = 0; mi < 3; mi++) { c.beginPath(); c.moveTo(-7 - mi * 2.2, -36 - mi * 3); c.lineTo(-7 - mi * 2.2, -28 - mi * 3); c.stroke(); }
        }
        c.fillStyle = '#fff';
        c.beginPath(); c.ellipse(3.8, -30.4, 2.7, 2.9, 0.05, 0, 6.2832); c.fill();
        c.strokeStyle = '#3a2a22'; c.lineWidth = 0.85; c.stroke();
        c.fillStyle = '#222';
        c.beginPath(); c.arc(4.15, -29.8, 0.62, 0, 6.2832); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(4.6, -30.6, 0.45, 0, 6.2832); c.fill();
        c.fillStyle = '#6a2030';
        c.beginPath(); c.ellipse(5.6, -24.8, 1.8, 2.05, 0.2, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(200,235,255,.95)';
        c.beginPath(); c.ellipse(-6.2, -29.2 + Math.sin(t * 11) * 0.7, 1.35, 2.1, -0.4, 0, 6.2832); c.fill();
        c.beginPath(); c.ellipse(-3.2, -34.5, 1.0, 1.5, -0.2, 0, 6.2832); c.fill();
      } else {
        c.fillStyle = '#222';
        c.beginPath(); c.arc(3.4, -30.2, 0.95, 0, 6.2832); c.fill();
        c.fillStyle = '#fff';
        c.beginPath(); c.arc(3.7, -30.5, 0.35, 0, 6.2832); c.fill();
      }
      // hat
      c.fillStyle = '#d92b2b';
      c.beginPath();
      c.moveTo(-5.4, -33.2);
      c.quadraticCurveTo(-1.5, -47, 9.5, -41.5);
      c.quadraticCurveTo(5, -36, 5.6, -32.6);
      c.closePath(); c.fill();
      c.fillStyle = '#fff';
      c.beginPath(); c.ellipse(0.4, -33.0, 7.0, 2.2, 0.1, 0, 6.2832); c.fill();
      c.beginPath(); c.arc(10.0, -41.6, 2.45, 0, 6.2832); c.fill();
      c.restore();
    } else {
      var bob = RM ? 0 : Math.sin(t * 3) * 0.8;
      c.translate(0, -bob);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 2, 11, 2.4, 0, 0, 6.2832); c.fill();
      // sack on the back
      c.save(); c.translate(-13, -16); c.rotate(-0.35);
      c.fillStyle = '#8b1e2d'; c.beginPath(); c.ellipse(0, 0, 9, 11, 0.2, 0, 6.2832); c.fill();
      c.fillStyle = '#5a121c'; c.beginPath(); c.ellipse(-1, 2, 6, 7, 0.2, 0, 6.2832); c.fill();
      c.fillStyle = '#ffd23a'; c.fillRect(-3, -12, 6, 3); c.beginPath(); c.arc(0, -13, 2.2, 0, 6.2832); c.fill();
      c.fillStyle = '#2ee36a'; c.beginPath(); c.arc(4, -2, 2.2, 0, 6.2832); c.fill();
      c.fillStyle = '#5ab0ff'; c.beginPath(); c.arc(-4, 3, 2, 0, 6.2832); c.fill();
      c.restore();
      c.strokeStyle = '#c01020'; c.lineWidth = 3.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-3, -10); c.lineTo(-6, -1); c.stroke();
      c.beginPath(); c.moveTo(3, -10); c.lineTo(5, -1); c.stroke();
      c.fillStyle = '#1b1b1b';
      c.beginPath(); c.ellipse(-6, 0, 3.3, 1.8, -0.2, 0, 6.2832); c.fill();
      c.beginPath(); c.ellipse(5, 0, 3.3, 1.8, 0.2, 0, 6.2832); c.fill();
      c.fillStyle = '#d92b2b'; c.beginPath(); c.ellipse(0, -16, 9.5, 11, 0, 0, 6.2832); c.fill();
      c.fillStyle = '#fff'; c.fillRect(-9.5, -9, 19, 2.4);
      c.fillStyle = '#222'; c.fillRect(-9.5, -12.2, 19, 3.2);
      c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(0, -10.6, 1.6, 0, 6.2832); c.fill();
      var wv = RM ? 0 : Math.sin(t * 4) * 5;
      c.strokeStyle = '#d92b2b'; c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(7, -20); c.lineTo(14, -24 - wv); c.stroke();
      c.beginPath(); c.moveTo(-7, -19); c.lineTo(-13, -12); c.stroke();
      c.fillStyle = '#f3d2b1'; c.beginPath(); c.arc(14, -24 - wv, 2.3, 0, 6.2832); c.fill();
      c.beginPath(); c.arc(-13, -12, 2.3, 0, 6.2832); c.fill();
      c.fillStyle = '#f3d2b1'; c.beginPath(); c.arc(0, -29, 6.4, 0, 6.2832); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-5.4, -27); c.quadraticCurveTo(0, -16, 5.4, -27); c.quadraticCurveTo(0, -22, -5.4, -27); c.fill();
      c.beginPath(); c.ellipse(0, -25.2, 5.2, 3.2, 0, 0, 6.2832); c.fill();
      c.fillStyle = '#222'; c.beginPath(); c.arc(-1.8, -30, 0.85, 0, 6.2832); c.fill(); c.beginPath(); c.arc(1.6, -30, 0.85, 0, 6.2832); c.fill();
      c.fillStyle = '#e07a7a'; c.beginPath(); c.arc(0, -27.6, 1, 0, 3.14); c.fill();
      c.fillStyle = '#d92b2b'; c.beginPath(); c.moveTo(-6.5, -33); c.quadraticCurveTo(-2, -46, 8, -42); c.quadraticCurveTo(4, -36, 5.5, -33); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -33, 7.2, 2.3, 0, 0, 6.2832); c.fill();
      c.beginPath(); c.arc(8.5, -42, 2.5, 0, 6.2832); c.fill();
    }
    c.restore();
  }
  function burstJoy(x, y) {
    var i;
    for (i = 0; i < 10; i++) emit('heart', x + (Math.random() - 0.5) * 50, y - 20 - Math.random() * 24, { vx: (Math.random() - 0.5) * 50, vy: -28 - Math.random() * 24, size: 4 + Math.random() * 4, life: 1.4 });
    for (i = 0; i < 12; i++) emit('star', x + (Math.random() - 0.5) * 60, y - 16 - Math.random() * 28, { vx: (Math.random() - 0.5) * 40, vy: -18 - Math.random() * 20, size: 3 + Math.random() * 3, life: 1.2 });
  }
  function stepCheerPets(dt) {
    var d = pets.dog, c = pets.cat, t = santaClock, sx = santaPos.x || 0;
    if (!pets.ready) {
      placeStoryStart();
      d.x = atX(0.40); c.x = atX(0.56);  /* mid-title, clear of the language picker */
      d.dir = -1; c.dir = -1;
    }
    reset(d); reset(c);
    standStill(d, dt); standStill(c, dt);
    if (Math.abs(sx - d.x) > 6) faceTo(d, sx >= d.x ? 1 : -1, dt);
    if (Math.abs(sx - c.x) > 6) faceTo(c, sx >= c.x ? 1 : -1, dt);
    d.wagK = 3; c.wagK = 2.4; d.open = 1; c.open = 1;
    var u = (t % 4);
    d.j = hop((u * 0.8) % 1, 10); c.j = hop(((u + 0.5) * 0.8) % 1, 8);
    if (Math.floor(t * 1.2) !== Math.floor((t - dt) * 1.2)) {
      emit('heart', d.x + (Math.random() - 0.5) * 14, GY - 28, { vx: (Math.random() - 0.5) * 14, vy: -18, size: 4, life: 1 });
      emit('star', c.x + (Math.random() - 0.5) * 14, GY - 26, { vx: (Math.random() - 0.5) * 14, vy: -16, size: 3.5, life: 1 });
    }
    if (d.mv || d.leg) d.ph += dt * 6;
    if (c.mv || c.leg) c.ph += dt * 6;
  }
  /* ================= サンタのプレゼント（12/24〜26）=================
     てっぺんに着いたサンタが、ねこといぬへ順にプレゼントを渡す。それぞれ「よろこぶ5つ＋おこる15こ」から1つずつランダム（重ならない）。
     渡す → 約3秒フリーズ（…）→ よろこぶ（ハート・ジャンプ）か おこる（💢・押し返す・そっぽ）。おこったら別のプレゼント、よろこぶまで続ける。
     おもちゃはずっと遊び、食べものは食べる。対戦などから戻る（タイトルが出なおす）と、サンタが下から登ってまた最初から。文字は使わない。 */
  var SC = null, GCOL = ['#e8453c', '#2f9e5b', '#3b82d9', '#e7a92b', '#a55bd6'];
  var PRES = {
    cat: { like: [['fish', 'food'], ['yarn', 'toy'], ['catnip', 'herb'], ['teaser', 'toy'], ['cushion', 'rest']],
           bad: ['bath', 'vacuum', 'cucumber', 'spray', 'lemon', 'dryer', 'clipper', 'umbrella', 'chili', 'onion', 'firecracker', 'garlic', 'balloon', 'syringe', 'alarm'] },
    dog: { like: [['bone', 'chew'], ['ball', 'toy'], ['frisbee', 'toy'], ['rope', 'toy'], ['sausage', 'food']],
           bad: ['chocolate', 'grapes', 'shampoo', 'thunder', 'cone', 'pill', 'onion', 'firecracker', 'vacuum', 'dryer', 'clipper', 'syringe', 'alarm', 'lemon', 'chili'] }
  };
  var T_THINK = 3.0, T_HAPPY = 1.4, T_ANGRY = 2.5, T_OFFER = 0.8, T_REL = 0.3, T_FLY = 0.95;
  function sceneNew() {
    function an(k) { return { k: k, st: 'idle', t: 0, bag: null, it: null, n: 0, like: false, kind: '', key: '', home: 0, tdir: 1, ex: 8, joy: 0 }; }
    return { ph: 'idle', pt: 0, i: 0, give: false, hand: [12, -24], fl: null, A: { cat: an('cat'), dog: an('dog') }, order: ['cat', 'dog'], done: false };
  }
  function sceneReset() {
    SC = sceneNew(); santaClock = 0; tapReact = null; santaTapN = 0; santaCur = null; PARTS.length = 0; DLV.p = 0; DLV.lastClock = null; DLV.spot = null;
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function nextPresent(A) {
    if (!A.bag) {
      var L = PRES[A.k], b = [], i;
      for (i = 0; i < L.like.length; i++) b.push({ key: L.like[i][0], kind: L.like[i][1], like: true });
      for (i = 0; i < L.bad.length; i++) b.push({ key: L.bad[i], kind: 'bad', like: false });
      A.bag = shuffle(b);
      var f = window.__nkDecoSeq && window.__nkDecoSeq[A.k];
      if (f && f.length) { var front = [], rest = A.bag.slice(); f.forEach(function (key) { for (var j = 0; j < rest.length; j++) if (rest[j].key === key) { front.push(rest.splice(j, 1)[0]); break; } }); A.bag = front.concat(rest); }
    }
    return A.bag.shift();   /* each animal's 20 come out in random order, so a liked one always shows up by the 16th at the latest */
  }
  function clampN(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function handScreen() {
    var q = santaCur, sg = q.side < 0 ? 1 : -1;
    if (q.stage) return { x: q.x + sg * 12 * q.sc, y: q.y + (-30 - 2) * q.sc };
    return { x: q.x + sg * (SC.hand[0] - 1) * q.sc, y: q.y + (SC.hand[1] - 2) * q.sc };
  }
  function itemReach(k) { return k === 'cat' ? 23 : 30; }
  function startOffer() {
    var A = SC.A[SC.order[SC.i]], p = nextPresent(A);
    A.key = p.key; A.kind = p.kind; A.like = p.like; A.n++;
    A.it = { key: p.key, x: 0, y: 0, r: 0, s: 1, a: 1, vis: false, box: true, col: GCOL[Math.floor(Math.random() * GCOL.length)], eat: 0, age: 0, ang: 0 };
    A.st = 'wait'; A.t = 0;
    SC.ph = 'offer'; SC.pt = 0; SC.give = true;
  }
  function joyPuff(P, A, dt, per) {
    A.joy += dt;
    if (A.joy >= per) { A.joy -= per; var sc = petScale(P); emit(Math.random() < 0.7 ? 'heart' : 'star', P.x + P.dir * 8 * sc + (Math.random() - 0.5) * 14, GY - 38 * sc - (P.j || 0), { vx: (Math.random() - 0.5) * 16, vy: -20, size: 4 + Math.random() * 2, life: 1.1 }); }
  }
  function turnAnim(P, u, from, to) {
    P.dir = u < 0.5 ? from : to; P.sx = Math.max(0.12, Math.abs(Math.cos(Math.PI * u)));
  }
  function moveToX(P, tx, dt) { var d = tx - P.x; P.x += clampN(d, -150 * dt, 150 * dt); }
  function playStep(P, A, dt) {
    var t = A.t, it = A.it, td = A.tdir, H = A.home, E = A.ex, X = H + td * itemReach(A.k), gy = GY - 7, w, u, off = 0;
    P.dir = td; P.wagK = 3; P.open = 1;
    switch (A.key) {
      case 'fish': case 'sausage':
        if (t < 6) { it.x = X; it.y = gy; it.eat = t / 6; P.tilt = 0.32 + 0.1 * Math.sin(t * 10); P.open = Math.sin(t * 10) > 0 ? 1 : 0; joyPuff(P, A, dt, 0.9); }
        else { it.vis = false; P.eyes = 1; P.paw1 = 0.5 + 0.5 * Math.sin(t * 7); P.rot = -0.1; joyPuff(P, A, dt, 0.8); }
        break;
      case 'bone':
        it.x = X + Math.sin(t * 9) * 1.2; it.y = gy - 1 - Math.abs(Math.sin(t * 5)) * 1.5; P.tilt = 0.3 + 0.1 * Math.sin(t * 9); P.open = Math.sin(t * 9) > 0 ? 1 : 0; joyPuff(P, A, dt, 0.9);
        break;
      case 'ball':
        w = t * 3.2; it.x = H + td * 20 + 14 * Math.sin(w); it.y = gy - Math.abs(Math.sin(w * 2)) * 10; it.r = it.x / 5;
        off = (it.x - (H + td * 20)) * 0.5; P.dir = Math.cos(w) >= 0 ? 1 : -1; P.j = 4 * Math.abs(Math.sin(w * 2)); P.mv = true; joyPuff(P, A, dt, 1.0);
        break;
      case 'frisbee':
        w = t * 2.2; it.x = H + td * 14 + 16 * Math.sin(w); it.y = GY - 31 - 9 * Math.cos(w * 2); it.r = 0.25 * Math.sin(w * 3);
        off = (it.x - (H + td * 14)) * 0.5; P.dir = Math.cos(w) >= 0 ? 1 : -1; P.j = 11 * Math.abs(Math.sin(w)); P.mv = P.j < 3; joyPuff(P, A, dt, 1.0);
        break;
      case 'rope':
        w = t * 13; off = -td * 3 + Math.sin(t * 3.4) * 3.5; P.tilt = Math.sin(w) * 0.16; P.rot = Math.sin(w * 0.5) * 0.05; P.wagK = 4;
        it.x = P.x + td * 33; it.y = GY - 14 + Math.sin(w) * 1.6; it.r = Math.sin(w) * 0.22; joyPuff(P, A, dt, 1.1);
        break;
      case 'yarn':
        w = t * 3; it.x = H + td * 20 + 12 * Math.sin(w); it.y = gy - Math.abs(Math.sin(w * 1.5)) * 4; it.r = it.x / 4;
        off = (it.x - (H + td * 20)) * 0.45; P.dir = Math.cos(w) >= 0 ? 1 : -1; P.paw1 = 0.5 + 0.5 * Math.sin(w * 3); P.j = 5 * Math.abs(Math.sin(w * 1.5)); joyPuff(P, A, dt, 1.0);
        break;
      case 'teaser':
        it.x = X; it.y = gy; it.ang = Math.sin(t * 6.5) * 0.55; P.paw1 = Math.max(0, Math.sin(t * 6.5 + 1.2)); P.j = hop((t * 1.9) % 1, 10); P.wagK = 4; joyPuff(P, A, dt, 1.0);
        break;
      case 'catnip':
        it.x = X; it.y = gy; P.rot = Math.sin(t * 2.4) * 0.95; P.rpy = -8; P.eyes = 1; off = Math.sin(t * 1.2) * 3; P.open = 0; joyPuff(P, A, dt, 0.6);
        break;
      case 'cushion':
        u = Math.min(1, t / 0.5); u = u * u * (3 - 2 * u); it.x = X + (H - X) * u; it.y = GY - 4;
        if (u >= 1) { sitPose(P); P.j = 4; P.eyes = 1; P.paw1 = Math.sin(t * 5) > 0 ? 0.7 : 0; P.wagK = 0.8; P.open = 0; if (Math.floor(t * 0.9) !== Math.floor((t - dt) * 0.9)) emit('z', P.x + 6, GY - 34, { vx: 4, vy: -12, size: 7, life: 1.6 }); }
        joyPuff(P, A, dt, 1.0);
        break;
    }
    return off;
  }
  /* how far a refused present may be kicked back toward Santa without sliding over a button */
  function kickDist(A) {
    var x0 = A.home + A.tdir * itemReach(A.k), CB = ctlBoxes(), i, b, room = 44, top = petTop + GY - 7 - 9 - 12, bot = petTop + GY + 4;
    for (i = 0; i < CB.length; i++) {
      b = CB[i]; if (b.bottom < top || b.top > bot) continue;
      if (A.tdir < 0 && b.right <= x0) room = Math.min(room, x0 - (b.right + 14));
      if (A.tdir > 0 && b.left >= x0) room = Math.min(room, (b.left - 14) - x0);
    }
    return clampN(room, 6, 44);
  }
  function poseAnimal(P, A, dt) {
    var t = A.t, sc = petScale(P), off = 0, u, T;
    if (P.act) return;
    reset(P);
    P.dir = P.dir || 1;
    if (A.st === 'idle' || A.st === 'wait') {
      faceTo(P, A.tdir, dt); P.wagK = SC.give ? 3 : 1.4; P.open = SC.give ? 1 : 0;
    } else if (A.st === 'think') {
      P.dir = A.tdir; P.wagK = 0.001; P.blink = -0.5; P.tilt = 0.06; P.vx = 0; P.turnT = 0;   /* frozen: no wag, no blink, no breathing */
    } else if (A.st === 'happy') {
      P.dir = A.tdir; P.wagK = 3.6; P.open = 1; P.eyes = 1;
      P.j = hop((t * 2.2) % 1, 14);
      u = (t - 0.15) / 0.9; if (u > 0 && u < 1) P.rot = 6.2832 * u * u * (3 - 2 * u);
      joyPuff(P, A, dt, 0.14);
      if (A.it && A.it.vis) { A.it.y = GY - 7 - hop((t * 2.2 + 0.15) % 1, 8); }
    } else if (A.st === 'angry') {
      T = A.tdir; var it = A.it;
      P.wagK = 0.001; P.open = 1; P.dir = T;
      if (t < 0.8) { P.shx = Math.sin(t * 46) * 1.4; P.tilt = -0.1; P.sy = 1 - 0.03 * Math.sin(t * 46); if (it) it.x += Math.sin(t * 40) * 0.25; }
      else if (t < 1.25) { u = (t - 0.8) / 0.45; P.paw1 = Math.sin(Math.PI * Math.min(1, u * 1.1)); P.tilt = -0.08; P.rot = 0.06 * u; }
      else if (t < 1.5) { turnAnim(P, (t - 1.25) / 0.25, T, -T); P.open = 0; }
      else if (t < 2.05) { P.dir = -T; P.open = 0; P.tilt = -0.06; P.shx = Math.sin(t * 30) * 0.7; if (Math.floor(t * 8) !== Math.floor((t - dt) * 8)) emit('puff', P.x - T * 14 * sc, GY - 20 * sc, { vx: -T * 14, vy: -10, size: 2.4, life: 0.5 }); }
      else if (t < 2.3) { turnAnim(P, (t - 2.05) / 0.25, -T, T); P.open = 0; }
      else { P.dir = T; }
      if (it) {   /* kicked back toward Santa, spinning, then gone */
        if (t >= 0.95) { u = clampN((t - 0.95) / 0.7, 0, 1); it.x = A.home + T * itemReach(A.k) + T * kickDist(A) * u; it.y = GY - 7 - 9 * 4 * u * (1 - u) + 3 * u; it.r = T * u * 7; it.a = 1 - clampN((u - 0.3) / 0.7, 0, 1); }
      }
    } else if (A.st === 'play') {
      off = playStep(P, A, dt);
    }
    if (A.st !== 'play' && A.st !== 'angry' && A.it && A.it.vis) { A.it.x = A.home + A.tdir * itemReach(A.k); if (A.st !== 'happy') A.it.y = GY - 7; }
    if (A.it) A.it.age += dt;
    if (P.mv || P.leg) P.ph += dt * 10;
    moveToX(P, A.home + off, dt);
  }
  /* サンタが上の段の中央らへんにいるあいだ、ねこ・いぬはサンタの左右に並んで待つ（プレゼントはサンタ側の前に置く）。
     サンタが段から下りると、もとの位置（枠のそば）へ戻る。?dlvpets=0 で従来の配置 */
  var DLV_PETS = !/[?&]dlvpets=0/.test(location.search);
  /* 立ち位置 x に ねこ／いぬ（種類 k）が立ったとき、同じ高さにあるボタン・言語ボタンと重なるか。
     以前は言語ボタンがねこ・いぬより上にある前提で見落としていたが、スマホでは言語ボタンが同じ高さに来る */
  function dlvPetHits(k, x) {
    var s = k === 'cat' ? 0.7 : 1, L = x - 24 * s - 4, R = x + 27.6 * s + 4, CB = ctlBoxes();
    for (var i = 0; i < CB.length; i++) {
      var b = CB[i];
      if (b.bottom < petTop + GY - 56 * s - 2 || b.top > petTop + GY + 4) continue;   /* 判定の高さはチェックと同じ（耳・帽子まで含む 56×倍率） */
      if (b.right > L && b.left < R) return b;
    }
    return null;
  }
  function dlvPetClear(k, x) { return x >= 26 && x <= W - 28 && !dlvPetHits(k, x); }
  /* ねこ・いぬは互いを追い越せない（近づくと押し離される）ので、もともと左にいる方がサンタの左側、右にいる方が右側に並ぶ。
     立ち位置がボタン・言語ボタンに重なるときは、サンタから遠い側→近い側の順に近い空きを探す */
  var dsc = 1;
  function dlvPetSpot(k, side, sx, sep) {
    var x0 = sx + side * sep, step, x;
    if (dlvPetClear(k, x0)) return x0;
    for (step = 3; step <= W; step += 3) {
      x = x0 + side * step; if (dlvPetClear(k, x)) return x;
      x = x0 - side * step;
      if ((side < 0 ? x <= sx - 22 * dsc - 20 : x >= sx + 22 * dsc + 22) && dlvPetClear(k, x)) return x;
    }
    return clampN(x0, 26, W - 28);
  }
  function dlvPets(C, fLo, fHi) {
    var sx = DLV.spot ? DLV.spot.x : W / 2, sc = DLV.spot ? DLV.spot.sc : 1;
    var sep = 22 * sc + 30; dsc = sc;
    var dogLeft = pets.dog.x <= pets.cat.x;
    var lk = dogLeft ? 'dog' : 'cat', rk = dogLeft ? 'cat' : 'dog';
    var lx = dlvPetSpot(lk, -1, sx, sep), rx = dlvPetSpot(rk, 1, sx, sep + 4);
    C.A[lk].home = lx; C.A[rk].home = rx;
    C.A.cat.tdir = C.A.cat.home <= sx ? 1 : -1; C.A.dog.tdir = C.A.dog.home <= sx ? 1 : -1;
  }
  function stepScene(dt) {
    var m = santaCur ? santaCur.mode : '', run = (m === 'arrive' || m === 'cheer' || m === 'give');
    if (!SC) SC = sceneNew();
    if (SC.ph === 'idle' && !run) return false;
    if (!run) {
      if (m === 'wobble' || m === 'angry' || m === 'pose') dt = 0;   /* tapped: hold the scene as it is until Santa recovers */
      else { SC = sceneNew(); return false; }
    }
    var C = SC, d = pets.dog, c = pets.cat, L = lane(), sx = santaPos.x || 0, left = sx < L.mid;
    /* the stage for the scene: clear of the language picker / buttons that sit beside the pets (the wrapped present lands in front of the near animal, its '…' bubble sits above it) */
    var fLo = L.lo, fHi = L.hi, CB0 = ctlBoxes(), jj, bb;
    for (jj = 0; jj < CB0.length; jj++) {   /* only what is actually level with the animals / the presents / the '…' bubble matters */
      bb = CB0[jj]; if (bb.top > petTop + GY + 4 || bb.bottom < petTop + 26) continue;
      if (bb.right <= W * 0.5) { if (bb.bottom > petTop + 36) fLo = Math.max(fLo, bb.right + (bb.bottom > petTop + GY - 19 ? 40 : 28)); }
      else if (bb.left >= W * 0.5) fHi = Math.min(fHi, bb.left - 36);
    }
    if (fHi - fLo < MINC + 8) { fLo = L.lo; fHi = L.hi; }
    var gap = clampN((fHi - fLo) * 0.62, MINC + 8, 150), near, far;
    if (left) { near = fLo; far = Math.min(Math.max(fHi, near + MINC + 8), near + gap); }
    else { near = fHi; far = Math.max(Math.min(fLo, near - MINC - 8), near - gap); }
    var ex = clampN((Math.abs(far - near) - MINC - 8) / 2, 2, 12);
    C.A.cat.home = near; C.A.dog.home = far;
    C.A.cat.tdir = C.A.dog.tdir = left ? -1 : 1; C.A.cat.ex = C.A.dog.ex = ex;
    if (DLV.p > 0 && DLV_PETS) dlvPets(C, fLo, fHi);
    var cur = C.A[C.order[Math.min(1, C.i)]], j;
    if (!pets.ready) { pets.ready = 1; d.x = d.x || far; c.x = c.x || near; }
    C.pt += dt;
    if (C.ph === 'idle') { C.ph = 'walk'; C.pt = 0; }
    if (C.ph === 'walk') {
      var okc = faceAndGo(c, near, dt, 90, 260), okd = faceAndGo(d, far, dt, 90, 260);
      if (c.mv || c.leg) c.ph += dt * (5.5 + Math.abs(c.vx) / 6);
      if (d.mv || d.leg) d.ph += dt * (5.5 + Math.abs(d.vx) / 6);
      if ((okc && okd && m !== 'arrive') || C.pt > 3.2) { C.ph = 'ready'; C.pt = 0; }
      [c, d].forEach(function (P) { if (P.act) return; var mv = Math.abs(P.vx) > 5; reset(P); P.mv = P.leg = mv; P.wagK = 1.6; });
      return true;
    }
    if (C.ph === 'ready') { if (C.pt > 0.6 && !(DLV.active && DLV.p < DLV_UP + DLV_SIDE) && !(CELEB && petOn && DLV.p < DLV_UP + DLV_SIDE)) startOffer(); }
    else if (C.ph === 'offer') {
      C.hand = [12, -24 + Math.sin(C.pt * 6) * 0.8];
      if (C.pt >= T_OFFER) { C.ph = 'fly'; C.pt = 0; }
    } else if (C.ph === 'fly') {
      if (C.pt < T_REL) { var k = C.pt / T_REL; C.hand = [12 - 9 * k, -24 - 9 * k]; }
      else if (C.pt < T_REL + 0.15) { var k2 = (C.pt - T_REL) / 0.15; C.hand = [3 + 14 * k2, -33 + 13 * k2]; }
      else C.hand = [17, -20];
      if (C.pt >= T_REL && !C.fl) {
        var hs = handScreen(), sy0 = hs.y, ex0 = cur.home + cur.tdir * itemReach(cur.k), ey0 = petTop + GY - 7;
        var CB = ctlBoxes(), lo = Math.min(hs.x, ex0) - 8, hi = Math.max(hs.x, ex0) + 8, minY = 8, b, mid = (sy0 + ey0) / 2;
        for (j = 0; j < CB.length; j++) { b = CB[j]; if (b.right < lo || b.left > hi || b.bottom > mid) continue; minY = Math.max(minY, b.bottom + 12); }
        C.fl = { x0: hs.x, y0: sy0, x1: ex0, y1: ey0, pk: Math.max(2, Math.min(24, mid - minY)), drop: false };
        var q, fp, bk = false;   /* if the arc would sweep over a button / the QR corner, he poofs it away and it drops in from above the animal instead */
        for (q = 0; q <= 1.0001 && !bk; q += 0.04) { fp = flightPos(C, T_REL + q * (T_FLY - T_REL)); for (j = 0; j < CB.length; j++) { b = CB[j]; if (fp.x + 10 > b.left - 2 && fp.x - 10 < b.right + 2 && fp.y + 10 > b.top - 2 && fp.y - 10 < b.bottom + 2) { bk = true; break; } } }
        C.fl.drop = bk;
      }
      if (C.pt >= T_FLY) {
        C.ph = 'wait'; C.pt = 0; C.give = false; C.fl = null; C.hand = [12, -24];
        cur.it.box = false; cur.it.vis = true; cur.it.age = 0; cur.st = 'think'; cur.t = 0;
        cur.it.x = cur.home + cur.tdir * itemReach(cur.k); cur.it.y = GY - 7;
        for (j = 0; j < 6; j++) emit('puff', cur.it.x + (Math.random() - 0.5) * 10, GY - 8 + (Math.random() - 0.5) * 6, { vx: (Math.random() - 0.5) * 30, vy: -14, size: 2 + Math.random() * 1.5, life: 0.5 });
        for (j = 0; j < 5; j++) emit('star', cur.it.x + (Math.random() - 0.5) * 18, GY - 14, { vx: (Math.random() - 0.5) * 36, vy: -22 - Math.random() * 14, size: 2.5, life: 0.8 });
      }
    } else if (C.ph === 'wait') {
      cur.t += 0;   /* the animal's own timers drive the rest (below) */
    } else if (C.ph === 'gap') {
      if (C.pt >= 0.5) startOffer();
    }
    /* each animal's own clock */
    [c, d].forEach(function (P) {
      var A = C.A[P.k];
      if (P.act) return;
      A.t += dt;
      if (A.st === 'think' && A.t >= T_THINK) {
        A.st = A.like ? 'happy' : 'angry'; A.t = 0; A.joy = 0;
        if (A.like) burstJoy(P.x, GY - 16);
      } else if (A.st === 'happy' && A.t >= T_HAPPY) {
        A.st = 'play'; A.t = 0; A.joy = 0;
        if (C.ph === 'wait' && A === cur) { if (C.i === 0) { C.i = 1; C.ph = 'gap'; C.pt = 0; } else { C.ph = 'final'; C.pt = 0; C.done = true; } }
      } else if (A.st === 'angry' && A.t >= T_ANGRY) {
        A.st = 'idle'; A.t = 0; A.it = null;
        if (C.ph === 'wait' && A === cur) { C.ph = 'gap'; C.pt = 0; }
      }
    });
    poseAnimal(c, C.A.cat, dt); poseAnimal(d, C.A.dog, dt);
    [c, d].forEach(function (P) { if (P.act) { /* tapped while idle/playing: the tap action owns the pose */ } });
    sepPets(d, c);
    jCap(d); jCap(c);
    return true;
  }
  function stepGift() {}
  /* ---------- presents: small canvas art, ±10 units around (0,0) ---------- */
  function lnS(c, x1, y1, x2, y2, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function dotC(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); }
  function rectC(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function polyC(c, pts, col, stroke) { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); } }
  function giftBox(c, col) {
    rectC(c, -7, -5, 14, 11, col); rectC(c, -7, 3, 14, 3, 'rgba(0,0,0,.2)'); rectC(c, -1.3, -5, 2.6, 11, '#fff');
    rectC(c, -8, -8.5, 16, 4, col); rectC(c, -8, -6, 16, 1.2, 'rgba(0,0,0,.18)'); rectC(c, -1.3, -8.5, 2.6, 4, '#fff');
    c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(-3.2, -11, 3, 2.2, -0.5, 0, 6.2832); c.stroke(); c.beginPath(); c.ellipse(3.2, -11, 3, 2.2, 0.5, 0, 6.2832); c.stroke();
  }
  var ICON = {
    fish: function (c, o) { var f = 1 - (o.eat || 0); c.save(); if (f < 1) { c.beginPath(); c.rect(-12 + 24 * (1 - f) * 0.55, -12, 30, 24); c.clip(); } ell(c, -1, 0, 8, 4.8, '#4aa3e8'); ell(c, -1, 1.6, 6.5, 2.2, '#bfe3ff'); polyC(c, [6, 0, 12, -5, 12, 5], '#3d8fd6'); polyC(c, [-2, -4, 2, -8, 3, -3.5], '#2f7ac0'); dotC(c, -5, -1, 1.3, '#fff'); dotC(c, -5.3, -1, 0.6, '#123'); lnS(c, 1, -3, 1, 3, 'rgba(255,255,255,.5)', 0.9); lnS(c, 3.5, -2.5, 3.5, 2.5, 'rgba(255,255,255,.5)', 0.9); c.restore(); if (f < 0.95) { lnS(c, -6 + 12 * (1 - f) * 0.55, 0, 7, 0, '#eee', 1); } },
    yarn: function (c) { dotC(c, 0, 0, 7.5, '#f07aa8'); c.strokeStyle = '#c94d82'; c.lineWidth = 1; [[5.5, 0.3, 2.9], [3.7, 3.6, 6.2], [4.8, 1.2, 4.2]].forEach(function (a) { c.beginPath(); c.arc(0, 0, a[0], a[1], a[2]); c.stroke(); }); c.beginPath(); c.moveTo(-5, 5); c.bezierCurveTo(-8, 8, -11, 5, -12, 8); c.stroke(); dotC(c, -3, -3, 1.6, 'rgba(255,255,255,.45)'); },
    catnip: function (c) { lnS(c, 0, 9, 0, -7, '#2c8a3a', 1.8); [[-1, 5], [1, 2], [-1, -1], [1, -4]].forEach(function (p, i) { c.save(); c.translate(p[0], p[1]); c.rotate(i % 2 ? 0.7 : -0.7); ell(c, i % 2 ? 4.5 : -4.5, 0, 4.6, 2.2, i % 2 ? '#52c45e' : '#3fae4e'); c.restore(); }); dotC(c, 0, -8, 2, '#b58cf0'); dotC(c, -1.8, -6.2, 1.5, '#c9a8f6'); dotC(c, 1.8, -6.2, 1.5, '#a67be8'); },
    teaser: function (c, o) { lnS(c, -9, 9, 0, 0, '#9a6b3c', 2.2); c.save(); c.translate(0, 0); c.rotate(o.ang || 0); lnS(c, 0, 0, 1, -6, '#c9c9d4', 0.9); c.translate(1, -6); c.rotate(0.3); ell(c, 0, -4, 2.6, 6, '#ff8a5c'); ell(c, 0.6, -4.5, 1.1, 5, '#ffd0a8'); lnS(c, 0, 1, 0, -9, '#a8431f', 0.7); c.restore(); dotC(c, -9, 9, 1.6, '#e24b4b'); },
    cushion: function (c) { ell(c, 0, 1.5, 11, 5.6, '#a56bd8'); ell(c, 0, 0, 10.5, 5, '#c79af0'); ell(c, -2.5, -1.4, 5, 1.8, 'rgba(255,255,255,.35)'); dotC(c, 0, 0.3, 1.1, '#6d3fa0'); [[-10, 0], [10, 0]].forEach(function (p) { dotC(c, p[0], p[1] + 2, 1.7, '#ffd23a'); }); },
    bone: function (c) { rectC(c, -6, -2, 12, 4, '#f4ead2'); [[-6.5, -2.4], [-6.5, 2.4], [6.5, -2.4], [6.5, 2.4]].forEach(function (p) { dotC(c, p[0], p[1], 2.6, '#f4ead2'); }); c.strokeStyle = '#b79b6a'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-6, 2); c.lineTo(6, 2); c.stroke(); },
    ball: function (c) { dotC(c, 0, 0, 7, '#d4ec2a'); c.strokeStyle = '#fff'; c.lineWidth = 1.3; c.beginPath(); c.arc(-6.3, 0, 6.2, -0.9, 0.9); c.stroke(); c.beginPath(); c.arc(6.3, 0, 6.2, 2.24, 4.04); c.stroke(); dotC(c, -2.5, -2.8, 1.6, 'rgba(255,255,255,.5)'); },
    frisbee: function (c) { ell(c, 0, 1, 10.5, 3.6, '#c42f2f'); ell(c, 0, -0.4, 10.5, 3.6, '#ff5a4d'); ell(c, 0, -0.9, 6.2, 1.8, '#ff9e92'); ell(c, 0, -0.8, 3, 0.9, '#ff5a4d'); },
    rope: function (c) { lnS(c, -9, 0, 9, 0, '#c99a52', 4.6); c.strokeStyle = '#8a6430'; c.lineWidth = 0.9; for (var x = -7; x < 8; x += 3) { c.beginPath(); c.moveTo(x, -2.2); c.lineTo(x + 2, 2.2); c.stroke(); } dotC(c, -9.5, 0, 3, '#e24b4b'); dotC(c, 9.5, 0, 3, '#e24b4b'); },
    sausage: function (c, o) { var f = 1 - (o.eat || 0); c.save(); if (f < 1) { c.beginPath(); c.rect(-12 + 24 * (1 - f) * 0.55, -12, 30, 24); c.clip(); } lnS(c, -6, 1, 6, -1, '#9d3b25', 7.4); lnS(c, -6, 1, 6, -1, '#d4623f', 6); lnS(c, -5, -0.4, 5, -2, 'rgba(255,255,255,.35)', 1.4); c.restore(); },
    bath: function (c) { polyC(c, [-10, -1, 10, -1, 8, 6, -8, 6], '#dff0ff', '#7aa6cc'); rectC(c, -10, -2, 20, 2, '#fff'); ell(c, 0, -1, 9, 1.4, '#7fc4ff'); dotC(c, -5, -5, 2.6, '#fff'); dotC(c, -1, -7, 2, '#e8f6ff'); dotC(c, 3, -4.5, 2.6, '#fff'); dotC(c, 6, -7.5, 1.6, '#e8f6ff'); rectC(c, -8, 6, 2.4, 2.4, '#7aa6cc'); rectC(c, 5.6, 6, 2.4, 2.4, '#7aa6cc'); },
    vacuum: function (c) { ell(c, -3, 3, 7, 5, '#e24b4b'); ell(c, -3, 1.6, 5, 2.6, '#f27a7a'); dotC(c, -7, 7, 2, '#444'); dotC(c, 1, 7, 2, '#444'); c.strokeStyle = '#8a8f9a'; c.lineWidth = 2; c.beginPath(); c.moveTo(2, 0); c.quadraticCurveTo(8, -2, 7, -8); c.stroke(); rectC(c, 4, -10, 7, 2.4, '#5a5f6a'); },
    cucumber: function (c) { c.save(); c.rotate(-0.45); ell(c, 0, 0, 10.5, 3.8, '#2f8f3f'); ell(c, 0, -1, 9.5, 1.6, '#5ec36b'); [[-5, 0.5], [-1, 1.4], [4, 0.6], [7, -0.6]].forEach(function (p) { dotC(c, p[0], p[1], 0.7, '#1d6a2b'); }); c.restore(); },
    spray: function (c) { rectC(c, -4, -1, 8, 10, '#6ab8f0'); rectC(c, -4, 2, 8, 3, '#e8f6ff'); rectC(c, -2.5, -4, 5, 3, '#aab4c2'); polyC(c, [-3, -7, 5, -7, 7, -4, -3, -4], '#555c68'); rectC(c, 5, -6, 3, 1.6, '#555c68'); dotC(c, 10, -6, 0.9, '#8fd0ff'); dotC(c, 11, -3.5, 0.8, '#8fd0ff'); dotC(c, 12, -8, 0.8, '#8fd0ff'); },
    lemon: function (c) { ell(c, 0, 1, 8.6, 6, '#f2d12e', -0.25); dotC(c, -8.4, 3, 1.3, '#f2d12e'); dotC(c, 8.4, -1.2, 1.3, '#f2d12e'); ell(c, -2.5, -1.2, 3.4, 1.5, 'rgba(255,255,255,.4)', -0.4); ell(c, 4, -5.5, 3.6, 1.8, '#4caf50', -0.5); },
    dryer: function (c) { ell(c, -1, -2, 8, 5, '#f26aa0'); rectC(c, 4, -5.5, 4, 7, '#b9bdc8'); rectC(c, -3.5, 1, 4, 8, '#c94d82'); lnS(c, 10, -4, 13, -4.6, '#aee', 1); lnS(c, 10, -1.6, 13.5, -1.6, '#aee', 1); },
    clipper: function (c) { polyC(c, [-8, -1, 6, -3, 8, 1, -8, 3], '#b9c0cc', '#6b7280'); lnS(c, -8, 4, 8, 3, '#8a93a3', 2); dotC(c, 1, -1, 1, '#6b7280'); },
    umbrella: function (c) { c.fillStyle = '#e4423f'; c.beginPath(); c.arc(0, 0, 10, Math.PI, 0); for (var i = 0; i < 4; i++) c.arc(7.5 - i * 5, 0, 2.5, 0, Math.PI, false); c.fill(); lnS(c, 0, -10, 0, -12, '#555', 1.2); c.strokeStyle = '#7a4b25'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 8); c.arc(-2, 8, 2, 0, Math.PI); c.stroke(); lnS(c, -3, -9, -3, 0, 'rgba(255,255,255,.35)', 1.2); },
    chili: function (c) { c.strokeStyle = '#d82a1a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(5, -5); c.quadraticCurveTo(7, 6, -7, 7); c.stroke(); c.strokeStyle = '#ff6a50'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(5.8, -3); c.quadraticCurveTo(7.6, 4.4, -3, 6); c.stroke(); lnS(c, 5, -6, 4, -9, '#2c8a3a', 2.2); },
    onion: function (c) { ell(c, 0, 2, 8, 7, '#e8c06a'); ell(c, 0, 2, 5, 6.6, '#d9a2c2'); lnS(c, 0, -4.5, 0, 9, 'rgba(120,70,60,.4)', 0.8); polyC(c, [-1.5, -3, 1.5, -3, 0, -9], '#cfa65a'); lnS(c, -1, 9, -2, 11, '#a8895a', 0.8); lnS(c, 1, 9, 2, 11, '#a8895a', 0.8); },
    firecracker: function (c) { c.save(); c.rotate(0.5); rectC(c, -3.2, -7, 6.4, 14, '#d8262b'); rectC(c, -3.2, -3.2, 6.4, 2.2, '#ffd23a'); rectC(c, -3.2, 2, 6.4, 2.2, '#ffd23a'); lnS(c, 0, -7, 1, -10, '#333', 1); c.restore(); star(c, 4.4, -10.4, 2.8); },
    garlic: function (c) { ell(c, 0, 2.5, 7.5, 6.5, '#f6f1e6'); c.strokeStyle = '#cfc6b0'; c.lineWidth = 0.9; [-3.5, 0, 3.5].forEach(function (x) { c.beginPath(); c.moveTo(x * 0.5, -3.5); c.quadraticCurveTo(x * 1.6, 3, x * 0.8, 9); c.stroke(); }); polyC(c, [-1.5, -3, 1.5, -3, 0.5, -9], '#f6f1e6', '#cfc6b0'); },
    balloon: function (c) { ell(c, 0, -2, 6.6, 8, '#ff5c93'); ell(c, -2.4, -5, 1.8, 2.8, 'rgba(255,255,255,.45)', 0.3); polyC(c, [-1.4, 6, 1.4, 6, 0, 4.4], '#d93a76'); c.strokeStyle = '#777'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, 6); c.quadraticCurveTo(-3, 9, 0, 11); c.stroke(); },
    syringe: function (c) { c.save(); c.rotate(-0.4); rectC(c, -7, -2.6, 11, 5.2, '#e8f3ff'); c.strokeStyle = '#4a7fb0'; c.lineWidth = 0.8; c.strokeRect(-7, -2.6, 11, 5.2); rectC(c, -5, -1.2, 5, 2.4, '#5ab0ff'); rectC(c, -10, -3.6, 3, 7.2, '#8a93a3'); lnS(c, -7, 0, -10.5, 0, '#8a93a3', 1.4); lnS(c, 4, 0, 11, 0, '#b9bdc8', 1.1); c.restore(); },
    alarm: function (c) { dotC(c, -5.4, -7.2, 2.4, '#e24b4b'); dotC(c, 5.4, -7.2, 2.4, '#e24b4b'); dotC(c, 0, 1, 8, '#e24b4b'); dotC(c, 0, 1, 6.2, '#fff8e8'); lnS(c, 0, 1, 0, -3.4, '#333', 1.2); lnS(c, 0, 1, 3.2, 2.4, '#333', 1.2); lnS(c, -5, 9, -7, 11, '#555', 1.4); lnS(c, 5, 9, 7, 11, '#555', 1.4); },
    chocolate: function (c) { rectC(c, -7, -5, 14, 10, '#5a3017'); c.strokeStyle = '#8a5a35'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-2.3, -5); c.lineTo(-2.3, 5); c.moveTo(2.3, -5); c.lineTo(2.3, 5); c.moveTo(-7, 0); c.lineTo(7, 0); c.stroke(); rectC(c, -7, 2, 14, 3, '#d9a53a'); rectC(c, -7, 3, 14, 0.8, '#fff3b0'); },
    grapes: function (c) { [[-4, -2], [0, -3], [4, -2], [-2, 1.4], [2, 1.4], [0, 5]].forEach(function (p) { dotC(c, p[0], p[1], 3.1, '#7a45b8'); dotC(c, p[0] - 0.8, p[1] - 0.9, 0.9, 'rgba(255,255,255,.5)'); }); lnS(c, 0, -5, 1, -9, '#6b4a2a', 1.2); ell(c, 4.5, -8, 3.4, 1.8, '#4caf50', -0.4); },
    shampoo: function (c) { rectC(c, -4, -3, 8, 12, '#ff9ccc'); rectC(c, -4, 0.5, 8, 4.5, '#fff'); rectC(c, -2, -6, 4, 3, '#7a7f8c'); rectC(c, -1.2, -9, 5, 2, '#7a7f8c'); dotC(c, 8, -5, 2, 'rgba(255,255,255,.9)'); dotC(c, -7.5, -6, 1.5, 'rgba(255,255,255,.9)'); dotC(c, 9.5, -1, 1.2, 'rgba(255,255,255,.9)'); },
    thunder: function (c) { dotC(c, -4, -3, 4.8, '#8f98ab'); dotC(c, 2, -5, 5.8, '#9aa3b6'); dotC(c, 7, -2, 4, '#8f98ab'); rectC(c, -4, -3, 11, 4.5, '#8f98ab'); polyC(c, [1, 1, 6, 1, 3, 5.4, 6.6, 5.4, -2, 12, 0, 6.6, -3, 6.6], '#ffd93a', '#c99a00'); },
    cone: function (c) { polyC(c, [-3.5, -2, 3.5, -2, 10, 7, -10, 7], '#f1e6c4', '#b8a574'); ell(c, 0, 7, 10, 2.4, '#e1d4a8'); ell(c, 0, 7, 8.5, 1.5, '#8a7a50'); ell(c, 0, -2, 3.5, 1.2, '#d9c995'); lnS(c, -2.5, 0, -6.5, 5.5, 'rgba(255,255,255,.5)', 1); },
    pill: function (c) { c.save(); c.rotate(-0.6); c.fillStyle = '#e24b4b'; c.beginPath(); c.arc(-4, 0, 3.8, Math.PI / 2, Math.PI * 1.5); c.lineTo(0, -3.8); c.lineTo(0, 3.8); c.closePath(); c.fill(); c.fillStyle = '#f4f4f4'; c.beginPath(); c.arc(4, 0, 3.8, -Math.PI / 2, Math.PI / 2); c.lineTo(0, 3.8); c.lineTo(0, -3.8); c.closePath(); c.fill(); lnS(c, -4, -2, 3, -2, 'rgba(255,255,255,.45)', 1); c.restore(); }
  };
  function drawPresent(c, key, o) { var f = ICON[key]; if (f) f(c, o || {}); }
  function drawItemAt(c, A, it, sIt) {
    var pop = it.age < 0.3 ? 1 + 0.45 * Math.sin(Math.PI * Math.min(1, it.age / 0.3)) : 1, s = sIt * pop * (it.s || 1);
    c.save(); c.globalAlpha = Math.max(0, it.a); c.translate(it.x, it.y); if (it.r) c.rotate(it.r); c.scale(s, s);
    if (it.key === 'cushion') c.translate(0, -1);
    if (it.key === 'teaser') c.translate(-2, 1);
    drawPresent(c, it.key, it);
    c.restore();
  }
  function drawSceneBack(c) {
    if (!SC || RM) return;
    var A = SC.A.cat, it = A.it;
    if (it && it.vis && it.key === 'cushion' && A.st === 'play') drawItemAt(c, A, it, 0.8);
  }
  function drawThink(c, x, y, t) {
    var i;
    c.save(); c.globalAlpha = Math.min(1, t * 8);
    c.fillStyle = '#fff'; c.strokeStyle = '#8a90a8'; c.lineWidth = 1;
    c.beginPath(); c.ellipse(x, y, 15, 8.6, 0, 0, 6.2832); c.fill(); c.stroke();
    c.beginPath(); c.arc(x - 8, y + 11.5, 2.4, 0, 6.2832); c.fill(); c.stroke();
    c.beginPath(); c.arc(x - 11.5, y + 16, 1.5, 0, 6.2832); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(x, y, 14, 7.6, 0, 0, 6.2832); c.fill();
    for (i = 0; i < 3; i++) { if (t > 0.15 + i * 0.85) dotC(c, x - 7 + i * 7, y + 0.4, 1.9, '#4a4f66'); }
    c.restore();
  }
  function drawAnger(c, P, t, fade) {
    var sc = petScale(P), hx = P.x + (P.shx || 0) + P.dir * 9 * sc, hy = GY - 40 * sc - (P.j || 0), k = (1.5 + 0.35 * Math.sin(t * 14)) * (sc < 1 ? 0.9 : 1);
    c.save(); c.globalAlpha = fade;
    c.save(); c.translate(hx - 6, hy - 1); c.scale(k, k); drawAngerMark(c, 0, 0); c.restore();
    c.save(); c.translate(hx + 5, hy - 7); c.scale(k * 0.8, k * 0.8); drawAngerMark(c, 0, 0); c.restore();
    c.restore();
  }
  function drawGifts(c) {
    if (!SC || RM) return;
    var C = SC, sIt, k, A, it, P, u;
    ['cat', 'dog'].forEach(function (key) {
      A = C.A[key]; it = A.it; P = pets[key]; sIt = key === 'cat' ? 0.8 : 1;
      if (it && it.vis && !(it.key === 'cushion' && A.st === 'play')) drawItemAt(c, A, it, sIt);
      if (A.st === 'think') drawThink(c, P.x + P.dir * 13 * petScale(P) + (key === 'cat' ? 4 : 5), GY - (key === 'cat' ? 48 : 58), A.t);
      if (A.st === 'angry' && A.t < 2.2) drawAnger(c, P, A.t, A.t > 1.9 ? Math.max(0, (2.2 - A.t) / 0.3) : 1);
    });
  }
  function flightPos(C, pt) {
    var F = C.fl, u = clampN((pt - T_REL) / (T_FLY - T_REL), 0, 1), x, y, k, sc = 1, rot = 0, a = 1;
    if (!F.drop) { x = F.x0 + (F.x1 - F.x0) * u; y = F.y0 + (F.y1 - F.y0) * u - F.pk * 4 * u * (1 - u); rot = u * 6.2832 * 1.3 * (C.A[C.order[Math.min(1, C.i)]].tdir); return { x: x, y: y, u: u, sc: 1, rot: rot, a: 1, poof: false }; }
    if (u < 0.3) { k = u / 0.3; return { x: F.x0, y: F.y0, u: u, sc: 1 - k, rot: k * 6.2832, a: 1, poof: true, k: k }; }
    k = (u - 0.3) / 0.7; y = (petTop + 8) + (F.y1 - (petTop + 8)) * (k * k);
    return { x: F.x1, y: y, u: u, sc: 0.5 + 0.5 * k, rot: (1 - k) * 2.2 * (C.A[C.order[Math.min(1, C.i)]].tdir), a: 1, poof: false, drop: true };
  }
  /* the wrapped box in Santa's hand, then in the air — drawn on Santa's own full-screen layer so it starts exactly at his hand */
  function drawSceneBox(c) {
    var C = SC;
    if (!C || RM || !santaCur || !(C.ph === 'offer' || C.ph === 'fly')) return;
    var A2 = C.A[C.order[Math.min(1, C.i)]], bx, by, rot = 0, s2 = (A2.k === 'cat' ? 0.85 : 1) * Math.max(0.6, santaCur.sc), cur = A2.it, u;
    if (!cur || !cur.box) return;
    if (C.ph === 'fly' && C.fl && C.pt >= T_REL) {
      var fp = flightPos(C, C.pt); bx = fp.x; by = fp.y; rot = fp.rot; s2 = s2 + (((A2.k === 'cat' ? 0.8 : 1) - s2) * fp.u) ; s2 *= fp.sc;
      if (fp.poof) { c.save(); c.fillStyle = '#ffe36a'; for (u = 0; u < 4; u++) star(c, bx + Math.cos(u * 1.6 + fp.k * 3) * (8 + fp.k * 10) * santaCur.sc, by + Math.sin(u * 1.6 + fp.k * 3) * (8 + fp.k * 10) * santaCur.sc, 2 * (1 - fp.k) + 0.6); c.restore(); }
      if (s2 < 0.05) return;
    } else {
      var hs = handScreen(); bx = hs.x; by = hs.y - 4 * santaCur.sc;
      if (C.ph === 'offer') s2 *= Math.min(1, 0.4 + C.pt * 3.5);
    }
    c.save(); c.translate(bx, by); c.rotate(rot); c.scale(s2, s2); giftBox(c, cur.col); c.restore();
  }
  /* ================= 12/24〜26：プレゼントを渡すとき、サンタは上の段（ねこ・いぬと同じ高さ）へ上がり、中央らへんへ移動して渡す =================
     てっぺん（枠の上）に着いたあと、まず上の段まで上がり、それから横に中央付近の空きへ移動する。段の上では立った姿で、ねこ・いぬの方を向く。
     タップで落ちるときは、いったん元の枠の位置へ戻ってから落ちる。 */
  var DLV = { active: false, p: 0, lastClock: null, spot: null, spotKey: '', face: -1 };
  var DLV_UP = 0.9, DLV_SIDE = 1.3;
  function dlvEase(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
  function dlvBox(x, y, sc, face) {
    /* 左右どちらを向いても、袋・差し出すプレゼント・帽子まで含めた見た目の幅（判定の santaBox と同じ 22*sc+2 以上）で、言語ボタンなどとの重なりを避ける */
    var half = 24 * sc + 4;
    return { left: x - half, right: x + half, top: y - 50 * sc - 2, bottom: y + 4 * sc + 2 };
  }
  function dlvSpot(tg) {
    var key = W + 'x' + H + '|' + petTop + '|' + tg.side + '|' + Math.round(tg.x) + '|' + Math.round(tg.y1);
    if (DLV.spot && DLV.spotKey === key) return DLV.spot;
    var feet = petTop + GY, sc = Math.min(1.3, Math.max(0.85, tg.sc || 1)), C = ctlBoxes(), i, x, best = null;
    if (feet - 50 * sc - 2 < 1) sc = Math.max(0.6, (feet - 3) / 50);
    var homeC = pets ? (pets.cat.x + pets.dog.x) / 2 : W / 2;
    function evalAt(x, face) {
      var b = dlvBox(x, feet, sc, face), pen = 0, q;
      if (b.left < 2 || b.right > W - 2) return null;
      for (i = 0; i < C.length; i++) { q = C[i]; if (q.right > b.left - 3 && q.left < b.right + 3 && q.bottom > b.top - 2 && q.top < b.bottom + 2) return null; }
      return b;
    }
    for (x = 14; x <= W - 14; x += 3) {
      var faces = [x <= W / 2 ? -1 : 1, x <= W / 2 ? 1 : -1], f;
      for (f = 0; f < 2; f++) {
        var face = faces[f];
        if (!evalAt(x, face)) continue;
        var score = Math.abs(x - W / 2) + (f ? 6 : 0);
        /* keep a little room from the screen centre so the animals can stand beside him */
        if (!best || score < best.score) best = { x: x, face: face, score: score };
        break;
      }
    }
    if (!best) { var fx = Math.max(30, Math.min(W - 30, W / 2)); best = { x: fx, face: fx <= homeC ? -1 : 1 }; sc = Math.min(sc, 0.85); }
    DLV.spot = { x: best.x, y: feet, sc: sc, face: best.face }; DLV.spotKey = key;
    return DLV.spot;
  }
  function dlvApply(tg, st, y, at) {
    var on = CELEB && petOn && !!pets && !tg.none;
    var m = st.mode, falling = !!(tapReact && tapReact.kind === 'fall');
    var arrived = m === 'arrive' || m === 'cheer' || m === 'give' || (santaPose && (m === 'pose')) || (tapReact && tapReact.kind === 'hold' && tapReact.resume === 'cheer');
    var dclk = santaClock;
    if (RM) { DLV.p = on && CELEB ? DLV_UP + DLV_SIDE : 0; }
    else {
      var dc = DLV.lastClock == null ? 0 : Math.max(0, Math.min(0.1, dclk - DLV.lastClock));
      DLV.lastClock = dclk;
      if (!on) DLV.p = 0;
      else if (falling) DLV.p = Math.max(0, DLV.p - dc * 2.2);
      else if (arrived || (DLV.p > 0 && (m === 'wobble' || m === 'angry' || santaPose))) DLV.p = Math.min(DLV_UP + DLV_SIDE, DLV.p + dc);
      else if (m === 'climb' && dclk < 0.5) DLV.p = 0;
    }
    DLV.active = false;
    if (!on || DLV.p <= 0) return { x: at.x, y: y, sc: at.sc, side: tg.side, stage: false };
    var sp = dlvSpot(tg), uUp = dlvEase(DLV.p / DLV_UP), uSide = dlvEase((DLV.p - DLV_UP) / DLV_SIDE);
    var yy = y + (sp.y - y) * uUp;
    var xx = at.x + (sp.x - at.x) * uSide;
    var ss = at.sc + (sp.sc - at.sc) * Math.max(uUp, uSide);
    var stage = DLV.p >= DLV_UP * 0.6;
    var side = uSide > 0.35 ? sp.face : tg.side;
    DLV.active = true;
    return { x: xx, y: yy, sc: ss, side: side, stage: stage, done: DLV.p >= DLV_UP + DLV_SIDE };
  }
  function drawSantaLayer(dt) {
    if (!santaCv || !santaOn) return;
    var c = santaCtx; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H);
    var tg = climbTarget();
    if (tg.none) { santaCur = null; climbAnim.P = 0; santaPos.y = -999; return; }
    if (santaPose && !RM) {
      if (!window.__nkDecoHold) santaPose.t += dt || 0;
      if (santaPose.d > 0 && santaPose.t >= santaPose.d) santaPose = null;
    }
    if (!RM && !window.__nkDecoHold && !santaPose) {
      santaClock += dt || 0;
      if (tapReact) tapReact.t += dt || 0;
    }
    var st = (tapReact && !RM) ? stepTap(tg, tapReact) : santaState(tg, RM ? 0 : santaClock);
    var y = RM ? (CELEB ? tg.y1 : tg.S) : st.y;
    var at = pathAt(tg, y);
    var dv = dlvApply(tg, santaPose && !RM ? { mode: 'pose' } : st, y, at);
    at = { x: dv.x, rope: at.rope, sc: dv.sc }; y = dv.y;
    santaPos.x = at.x; santaPos.y = y;
    santaCur = { x: at.x, y: y, side: dv.side, sc: at.sc, stage: dv.stage, mode: RM ? (CELEB ? 'cheer' : 'climb') : ((st.mode === 'cheer' && SC && SC.give && petOn) ? 'give' : st.mode), S: tg.S, y1: tg.y1, y0: tg.y0, f: tg.f, rope: at.rope, path: tg.path, gutter: tg.gutter };
    climbAnim.y = y; climbAnim.mode = santaCur.mode; climbAnim.S = tg.S; climbAnim.top = tg.y1; climbAnim.P = st.P;
    if (santaPose && !RM) santaCur.mode = 'pose';
    /* 上の段にいるサンタは「メリークリスマス！」の帯（z-index 10003）より手前に描いて、スマホでも全身が見えるようにする */
    var wantZ = dv.stage ? '10004' : '9999';
    if (santaCv.style.zIndex !== wantZ) santaCv.style.zIndex = wantZ;
    drawRope(c, tg);
    if (santaCur.mode === 'pose') {
      if (santaPose.kind === 'high') { drawCheerFX(c, at.x, y, santaPose.t * 2); drawCheerFX(c, at.x, y - 8, santaPose.t * 2 + 1.7); }
      if (dv.stage) { c.save(); c.translate(at.x, y); drawPoseSanta(c, santaPose.t, dv.side, at.sc, santaPose.kind); c.restore(); syncSantaHit(); return; }
      c.save(); c.translate(at.x, y); drawPoseSanta(c, santaPose.t, tg.side, at.sc, santaPose.kind); c.restore();
      syncSantaHit(); return;
    }
    if ((st.mode === 'cheer' || st.mode === 'arrive') && !RM) drawCheerFX(c, at.x, y, santaClock);
    c.save(); c.translate(at.x, y);
    if (dv.stage && !(tapReact && tapReact.kind === 'fall' && (st.mode === 'slip' || st.mode === 'lie' || st.mode === 'wait' || st.mode === 'shake' || st.mode === 'stand'))) {
      if (santaCur.mode === 'angry') drawAngrySanta(c, tapReact ? tapReact.t : santaClock, dv.side, at.sc);
      else if (tapReact && tapReact.kind !== 'fall') drawSantaFig(c, true, tapReact.t, dv.side, santaCur.mode, st.ph, at.sc);
      else drawSantaStage(c, (tapReact && !RM) ? tapReact.t : santaClock, dv.side, santaCur.mode, at.sc);
    } else drawSantaFig(c, true, (tapReact && !RM) ? tapReact.t : santaClock, tg.side, santaCur.mode, st.ph, at.sc * ((santaCur.mode === 'lie' || santaCur.mode === 'wait') ? lieFit(santaCur) : 1));
    c.restore();
    drawSceneBox(c);
    syncSantaHit();
  }
  function drawCheerFX(c, x, y, t) {
    var i, a, cols = ['#ffe36a', '#fff', '#ff8ad8', '#7ae0ff'];
    c.save();
    for (i = 0; i < 7; i++) {
      a = t * 1.6 + i * 0.9;
      c.globalAlpha = 0.55 + 0.45 * Math.sin(t * 4 + i);
      c.fillStyle = cols[i % 4];
      star(c, x + Math.cos(a) * 22, y - 36 + Math.sin(a * 1.3) * 10, 2.2 + (i % 3) * 0.4);
    }
    c.globalAlpha = 1; c.restore();
  }
  /* A candy-stripe rope with little lights hangs along the menu's side edge — the thing Santa climbs. */
  function drawRope(c, tg) {
    var pts = tg.path, x = tg.rope, top = tg.y1 - 52 * (pts && pts.length ? pts[pts.length - 1].sc : tg.sc), bot = tg.y0 + 3, i, cols = ['#ff5a5a', '#ffd23a', '#5ad87a', '#6ab8ff'];
    function strokePath(width, color, dash) {
      var j, p;
      c.strokeStyle = color; c.lineWidth = width; if (dash) c.setLineDash(dash); else c.setLineDash([]);
      c.beginPath();
      if (pts && pts.length) {
        p = pathAt(tg, bot); c.moveTo(p.rope, bot);
        for (j = 0; j < pts.length; j++) c.lineTo(pts[j].rope, pts[j].y);
        c.lineTo(pathAt(tg, tg.y1).rope, top);
      } else { c.moveTo(x, top); c.lineTo(x, bot); }
      c.stroke(); c.setLineDash([]);
    }
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    strokePath(7, 'rgba(255,214,150,.28)');
    strokePath(3.2, '#f6f1ea');
    strokePath(3.2, '#d92b2b', [5, 5]);
    for (i = 0; top + 18 + i * 44 < bot - 6; i++) {
      var yy = top + 18 + i * 44, pp = pathAt(tg, yy), k = RM ? 0.85 : 0.65 + 0.35 * Math.sin(santaClock * 3 + i * 1.7);
      c.globalAlpha = 0.25 * k; c.fillStyle = cols[i % 4]; c.beginPath(); c.arc(pp.rope, yy, 6, 0, 6.2832); c.fill();
      c.globalAlpha = 1; c.beginPath(); c.arc(pp.rope, yy, 2.4, 0, 6.2832); c.fill();
    }
    x = pathAt(tg, tg.S).rope;
    // a little ledge at the start height: where he lies down after a fall and where he starts climbing again
    var sd = tg.side < 0 ? -1 : 1, L = Math.max(10, Math.min(46 * tg.sc, (sd < 0 ? tg.rope : W - tg.rope) - 3)), ly = tg.S + 3;
    c.fillStyle = '#8a5a2b'; c.fillRect(Math.min(x, x + sd * L), ly, L, 3.2);
    c.fillStyle = '#d92b2b'; for (i = 0; i < L; i += 8) c.fillRect(Math.min(x, x + sd * L) + i, ly, Math.min(4, L - i), 3.2);
    c.fillStyle = '#5a3a1b'; c.fillRect(Math.min(x, x + sd * L), ly + 3.2, L, 1.4);
    // golden hook at the top
    c.fillStyle = '#ffd23a'; c.strokeStyle = '#b8860b'; c.lineWidth = 1;
    c.beginPath(); c.arc(x, top - 2, 3.4, 0, 6.2832); c.fill(); c.stroke();
    c.restore();
  }
  /* lying down he is longer than he is wide: shrink him a little when the margin beside the frame is narrow */
  function lieFit(q) { var avail = q.side < 0 ? q.x - 3 : W - 3 - q.x, need = 42 * q.sc + 2; return Math.max(0.2, Math.min(1, avail / need)); }
  function santaBox() {
    if (!santaCur) return null;
    var q = santaCur, sc = q.sc, back = 27 * sc + 2, front = 13 * sc + 2;
    if (q.mode === 'angry' || q.mode === 'pose') { var aw = 13 * sc + 2; return { left: q.x - aw, right: q.x + aw, top: q.y - 52 * sc - 2, bottom: q.y + 6 * sc + 2 }; }
    if (q.stage && q.mode !== 'lie' && q.mode !== 'wait' && q.mode !== 'slip') { var sw = 22 * sc + 2; return { left: q.x - sw, right: q.x + sw, top: q.y - 50 * sc - 2, bottom: q.y + 4 * sc + 2 }; }
    if (q.mode === 'lie' || q.mode === 'wait') { sc = sc * lieFit(q); back = 42 * sc + 2; var l0 = q.side < 0 ? q.x - back : q.x - front, r0 = q.side < 0 ? q.x + front : q.x + back; return { left: l0, right: r0, top: q.y - 24 * sc - 2, bottom: q.y + 8 * sc + 2 }; }
    var l = q.side < 0 ? q.x - back : q.x - front, r = q.side < 0 ? q.x + front : q.x + back;
    return { left: l, right: r, top: q.y - 50 * sc - 2, bottom: q.y + 4 * sc + 2 };
  }
  /* Santa standing on the pets' row (front view), holding out / throwing the present while giving */
  function drawSantaStage(c, t, face, mode, scl) {
    c.save();
    var give = mode === 'give' && SC;
    drawPoseSanta(c, t, face, scl, give ? 'mid' : 'ask');
    c.restore();
  }
  function drawSantaOnPets(c) {
    if (!(GIFT && petOn)) return;
    c.save();
    var sx = W * 0.5;
    c.translate(sx, GY);
    drawSantaFig(c, false, performance.now() / 1000, -1);
    c.restore();
  }


  function tick() {
    var battle = DS.hide && vis(DS.hide);
    var scene = !battle && (!DS.show || vis(DS.show));
    var wantSnow = XM && scene, wantPets = !battle && DS.pets && vis(DS.pets) && !(DS.rank && vis(DS.rank));
    if (XM) {
      doc.classList.toggle('xm-on', scene);
      if (snowCv && wantSnow !== snowOn) { snowOn = wantSnow; snowCv.style.display = wantSnow ? '' : 'none'; if (wantSnow) { drawSnow(0); } else { snowCtx.clearRect(0, 0, W, H); } }
      var rk = scene && DS.rank && vis(DS.rank);
      var title = scene && !rk && (!DS.pets || vis(DS.pets) || !DS.show);
      // 説明ページ（pets指定なし）もタイトル扱い。ゲームのランキング中はツリーを出さない（下のボタンを隠さない）
      if (!DS.pets && !DS.show) title = scene && !rk;
      if (DS.pets) title = scene && !rk && vis(DS.pets);
      doc.classList.toggle('xm-rank', !!rk);
      doc.classList.toggle('xm-title', !!title);
      titleOn = !!title;
      if (scene) {
        if (GREET_ON) {
          if (!bannerShown && document.readyState !== 'loading') { bannerShown = 1; showBanner(); }
          else if (rk && !rankSeen) { rankSeen = true; showBanner(); }
        }
        placeHats();
      } else for (var i = 0; i < hats.length; i++) hats[i].style.display = 'none';
      var wasSanta = santaOn;
      santaOn = !!title && !!DAY;
      if (CELEB && santaOn && !wasSanta) sceneReset();   /* the menu is back (battle ended, page revisited…): Santa climbs again from the bottom and the whole scene restarts */
      if (santaCv) {
        santaCv.style.display = santaOn ? '' : 'none';
        if (!santaOn && santaHitEl) santaHitEl.style.display = 'none';
      }
    } else {
      santaOn = false;
      if (santaCv) santaCv.style.display = 'none';
      if (santaHitEl) santaHitEl.style.display = 'none';
    }
    if (petCv) {
      if (wantPets !== petOn) { petOn = wantPets; if (!wantPets) petCv.style.display = 'none'; else if (CELEB) sceneReset(); }
      if (petOn) { petGround(); if (RM) { if (pets && !pets.ready) { pets.dog.x = atX(0.40); pets.cat.x = atX(0.56); pets.dog.dir = 1; pets.cat.dir = -1; reset(pets.dog); reset(pets.cat); sitPose(pets.dog); sitPose(pets.cat); pets.ready = 1; } drawPets(); } }
    }
    if (snowOn || petOn || santaOn) startLoop(); else stopLoop();
    if (RM && snowOn) drawSnow(0);
    if (RM && santaOn) drawSantaLayer(0);
  }
  window.__nkDeco.tapSanta = function () {
    window.__nkDecoHold = true;
    var ok = startSantaTap();
    drawSantaLayer(0);
    return { ok: ok, cur: santaCur, tap: tapReact, n: santaTapN, box: santaBox() };
  };
  window.__nkDeco.santaTapAt = function (t) {
    window.__nkDecoHold = true;
    if (tapReact) tapReact.t = Math.max(0, t);
    drawSantaLayer(0);
    return { cur: santaCur, tap: tapReact, n: santaTapN, box: santaBox() };
  };
  window.__nkDeco.scene = function () { return SC; };
  window.__nkDeco.sceneReset = function () { sceneReset(); };
  window.__nkDeco.sceneRects = function () {   /* screen rects of everything the present scene draws (for overlap checks) */
    var out = [], C = SC; if (!C) return out;
    ['cat', 'dog'].forEach(function (k) {
      var A = C.A[k], it = A.it, P = pets[k], sc = petScale(P), r;
      out.push({ n: k, b: petBoxVP(P) });
      if (it && it.vis && it.a > 0.05) { r = 11 * (k === 'cat' ? 0.8 : 1); out.push({ n: k + '-item', b: { left: it.x - r, right: it.x + r, top: petTop + it.y - r, bottom: petTop + it.y + r } }); }
      if (A.st === 'think') { var bx = P.x + P.dir * 13 * sc + (k === 'cat' ? 4 : 5), by = GY - (k === 'cat' ? 48 : 58); out.push({ n: k + '-bubble', b: { left: bx - 16, right: bx + 16, top: petTop + by - 9.5, bottom: petTop + by + 17 } }); }
      if (A.st === 'angry' && A.t < 2.2) { var hx = P.x + P.dir * 9 * sc, hy = GY - 40 * sc; out.push({ n: k + '-anger', b: { left: hx - 16, right: hx + 14, top: petTop + hy - 20, bottom: petTop + hy + 6 } }); }
    });
    if (santaCur && (C.ph === 'offer' || C.ph === 'fly')) {
      var cur = C.A[C.order[Math.min(1, C.i)]], bx2, by2, u, hs = handScreen();
      if (C.ph === 'fly' && C.fl && C.pt >= T_REL) { u = flightPos(C, C.pt); bx2 = u.x; by2 = u.y; } else { bx2 = hs.x; by2 = hs.y; }
      out.push({ n: 'box', b: { left: bx2 - 8, right: bx2 + 8, top: by2 - 9, bottom: by2 + 7 } });
    }
    return out;
  };
  window.__nkDeco.sim = function (secs) {
    window.__nkDecoHold = true; var dt = 1 / 30, n = Math.round(secs / dt), i;
    if (!SC) SC = sceneNew();
    for (i = 0; i < n; i++) { santaClock += dt; drawSantaLayer(0); if (petOn) stepPets(dt); }
    drawSantaLayer(0); if (petOn) drawPets();
    return SC ? { ph: SC.ph, pt: +SC.pt.toFixed(2), i: SC.i, done: SC.done, cat: { st: SC.A.cat.st, key: SC.A.cat.key, n: SC.A.cat.n, t: +SC.A.cat.t.toFixed(2) }, dog: { st: SC.A.dog.st, key: SC.A.dog.key, n: SC.A.dog.n, t: +SC.A.dog.t.toFixed(2) }, santa: santaCur && santaCur.mode } : null;
  };
  var _santaAt = window.__nkDeco.santaAt;
  window.__nkDeco.santaAt = function (clock) {
    tapReact = null;
    return _santaAt(clock);
  };
  function start() {
    if (!document.body) return;
    if (XM) { initSnow(); initXmasDom(); initSanta(); }
    initPets();
    tick(); setInterval(function () { tick(); }, 400);
    var rz; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { measure(); sizeSnow(); sizePets(); sizeSanta(); tick(); }, 120); });
    addEventListener('pointerdown', onTap, { capture: true, passive: true });
    addEventListener('scroll', function () { if (petOn) petGround(); if (XM) placeHats(); if (santaOn) drawSantaLayer(0); }, { capture: true, passive: true });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stopLoop(); else tick(); });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
