/* nk-deco.js — タイトル画面などの飾り（2026-12）
   ・ねこといぬ（通年）：タイトル画面だけで小さく遊ぶ。対戦・プレイ中は出さない。pointer-events:none
   ・クリスマス（12/1〜12/26 JST のみ自動ON）：雪・ガーランド・サンタ帽・タイトルの飾り・ランキングの飾り。メリークリスマスの帯だけ 12/24〜12/26
   ・サンタがメニューの枠を1日ずつ登り、25〜26日にいぬと猫へプレゼント（?xmasday=1..26 で確認）
   設定は <script data-*>：data-hide=対戦中を示すセレクタ / data-show=この画面が見えている時だけ季節の飾りを出す /
   data-hat=サンタ帽を載せる見出し / data-pets=ねこといぬを出す画面 / data-anchor=ねこといぬを歩かせる基準 / data-rank=ランキング画面
   ?xmas=1 / ?xmas=0 で強制ON/OFF（確認用）。localStorage は使わない。 */
(function () {
  'use strict';
  if (window.__nkDeco) return; window.__nkDeco = { pets: function () { return pets; }, top: function () { return petTop; }, parts: function () { return PARTS; }, acts: function () { return Object.keys(ACTS); }, start: function (k, n) { startAct(pets[k], n); }, greet: function () { return GREET_ON; }, season: function () { return XM; }, day: function () { return DAY; }, gift: function () { return GIFT; } };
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
  var XM = inSeason(), GREET_ON = inGreet(), DAY = xmasDay(), GIFT = XM && DAY >= 25;

  var LEFT = {
    ja: function (n) { return n <= 0 ? '今日！' : 'あと' + n + '日'; },
    en: function (n) { return n <= 0 ? 'Today!' : (n === 1 ? '1 day left' : n + ' days left'); },
    'zh-Hans': function (n) { return n <= 0 ? '就是今天！' : '还有' + n + '天'; },
    'zh-Hant': function (n) { return n <= 0 ? '就是今天！' : '還有' + n + '天'; },
    ko: function (n) { return n <= 0 ? '오늘!' : n + '일 남음'; },
    es: function (n) { return n <= 0 ? '¡Hoy!' : (n === 1 ? 'Falta 1 día' : 'Faltan ' + n + ' días'); },
    pt: function (n) { return n <= 0 ? 'Hoje!' : (n === 1 ? 'Falta 1 dia' : 'Faltam ' + n + ' dias'); },
    fr: function (n) { return n <= 0 ? "C'est aujourd'hui !" : (n === 1 ? 'Plus que 1 j' : 'Plus que ' + n + ' j'); },
    de: function (n) { return n <= 0 ? 'Heute!' : (n === 1 ? 'Noch 1 Tag' : 'Noch ' + n + ' Tage'); },
    it: function (n) { return n <= 0 ? 'Oggi!' : (n === 1 ? 'Manca 1 giorno' : 'Mancano ' + n + ' giorni'); },
    ru: function (n) { return n <= 0 ? 'Сегодня!' : 'Осталось ' + n + ' дн.'; },
    id: function (n) { return n <= 0 ? 'Hari ini!' : n + ' hari lagi'; },
    th: function (n) { return n <= 0 ? 'วันนี้!' : 'อีก ' + n + ' วัน'; },
    vi: function (n) { return n <= 0 ? 'Hôm nay!' : 'Còn ' + n + ' ngày'; },
    tr: function (n) { return n <= 0 ? 'Bugün!' : n + ' gün kaldı'; },
    ar: function (n) { return n <= 0 ? 'اليوم!' : 'باقي ' + n + ' يوم'; },
    hi: function (n) { return n <= 0 ? 'आज!' : n + ' दिन बाकी'; },
    pl: function (n) { return n <= 0 ? 'Dzisiaj!' : 'Zostało ' + n + ' dni'; }
  };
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
  function firstTextRect(e) {
    var w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, null), n, skip = '.nk-lang-wrap,.nk-lang-list';
    while ((n = w.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      if (n.parentElement && n.parentElement.closest(skip)) continue;
      var r = document.createRange(); r.selectNodeContents(n);
      var rs = r.getClientRects(); if (rs.length && rs[0].width > 0) return rs[0];
    }
    return null;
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
      var sz = Math.max(18, Math.min(52, r.height * 1.05)), rtl = getComputedStyle(t).direction === 'rtl';
      var x = rtl ? r.right - sz * 0.8 : r.left - sz * 0.28, y = r.top - sz * 0.62;
      if (y < 0) y = 0;
      if (y > H || x < -sz || x > W) { h.style.display = 'none'; continue; }
      h.style.display = ''; h.style.width = sz + 'px'; h.style.height = sz * 50 / 60 + 'px';
      h.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) rotate(' + (rtl ? 12 : -12) + 'deg)';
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
    pets = { dog: mk('dog', W * 0.35), cat: mk('cat', W * 0.62), lead: 'cat', swapT: 7, actT: 2.5 }; reset(pets.dog); reset(pets.cat);
  }
  function sizePets() {
    if (!petCv) return;
    petCv.width = Math.round(W * DPR); petCv.height = Math.round(PH * DPR);
    petCv.style.width = W + 'px'; petCv.style.height = PH + 'px';
  }
  function mk(k, x) { return { k: k, x: x, dir: 1, act: null, last: '', t: 0, d: 1, f: 0, ph: Math.random() * 6, blink: 0, x0: x, ph2: 0 }; }
  function reset(p) { p.j = 0; p.rot = 0; p.sx = 1; p.sy = 1; p.shx = 0; p.tilt = 0; p.paws = 0; p.paw1 = 0; p.wagK = 1; p.eyes = 0; p.open = 0; p.rpx = 0; p.rpy = -12; p.behind = false; p.mv = false; p.leg = false; }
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
    p.behind = true; var tx = o.x - o.dir * 9;
    if (u < 0.3) p.x = p.x0 + (tx - p.x0) * ease(u / 0.3); else if (u < 0.75) { p.x = tx; } else p.x = tx + (p.x0 - tx) * ease((u - 0.75) / 0.25);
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
    if (!p.ph2) { if (!p.aux) { p.aux = (p.x > W / 2) ? -1 : 1; } p.dir = p.aux; p.x += p.dir * 230 * DT; if (p.x <= lo || p.x >= hi) { p.ph2 = 1; p.dir = -p.dir; } }
    else { p.x += p.dir * 200 * DT; if ((p.dir > 0 && p.x >= p.x0) || (p.dir < 0 && p.x <= p.x0)) { p.x = p.x0; p.aux = 0; p.t = p.d; } }
    if (p.t > 6) { p.aux = 0; p.t = p.d; }
  }, function (p) { p.aux = 0; });
  A('pounce', 1.0, function (p, u, dt) { if (u < 0.3) { p.sy = 0.82; p.rot = 0.12; p.rpx = 10; p.rpy = 0; p.wagK = 4; } else { var v = (u - 0.3) / 0.7; p.j = 20 * 4 * v * (1 - v); p.x += p.dir * 90 * dt; p.mv = true; } });
  A('paw', 1.6, function (p) { p.paw1 = 1; p.open = 0; });
  A('sit', 2.0, function (p) { p.rot = -0.15; p.rpx = -9; p.rpy = 0; p.wagK = 1.6; });
  var AUTO = ['jump', 'roll', 'paw', 'sit', 'wag', 'stretch', 'bounce', 'dance', 'doubleJump', 'spin', 'beg', 'pounce'];
  var TAP = ['jump', 'doubleJump', 'spin', 'roll', 'wag', 'beg', 'heartPop', 'sneeze', 'stretch', 'sleep', 'flip', 'hide', 'chaseTail', 'bubble', 'highFive', 'bellyUp', 'shake', 'purr', 'dance', 'bounce', 'runOff', 'pounce'];
  function react(p) {
    var pool = TAP.filter(function (n) { return n !== p.last; }), n = pool[Math.floor(Math.random() * pool.length)];
    startAct(p, n);
  }
  function stepPet(p, o, lead, dt) {
    reset(p); DT = dt; p.blink -= dt; if (p.blink < -2.5 - Math.random() * 2) p.blink = 0.14;
    var sp = (lead ? 60 : 66) * (p.k === 'cat' ? 1.08 : 1), lo = 18, hi = W - 18;
    if (p.act) {
      p.t += dt; var u = Math.min(1, p.t / p.d); ACTS[p.act].upd(p, u, p.act === 'hide' || p.act === 'highFive' || p.act === 'runOff' ? o : dt, p.act === 'runOff' ? o : undefined);
      if (p.t >= p.d) { p.act = null; p.rot = 0; }
    } else {
      if (lead) { p.x += p.dir * sp * dt; p.mv = true; if (p.x < lo) { p.x = lo; p.dir = 1; } else if (p.x > hi) { p.x = hi; p.dir = -1; } }
      else {
        var gap = o.x - o.dir * 38, dx = gap - p.x, mv = Math.max(-sp * dt, Math.min(sp * dt, dx));
        if (Math.abs(dx) > 3) { p.x += mv; p.mv = true; p.dir = dx > 0 ? 1 : -1; } else p.dir = o.x >= p.x ? 1 : -1;
      }
    }
    if (p.x < lo) p.x = lo; else if (p.x > hi) p.x = hi;
    if (p.mv || p.leg) p.ph += dt * ((p.j && p.act !== 'dance') ? 5 : 12);
  }
  function stepPets(dt) {
    var P = pets, d = P.dog, c = P.cat;
    if (GIFT && petOn) {
      reset(d); reset(c);
      if (d.act) stepPet(d, c, false, dt);
      if (c.act) stepPet(c, d, false, dt);
      stepGift(dt);
      d.blink -= dt; c.blink -= dt;
      if (d.blink < -2) d.blink = 0.14; if (c.blink < -2.2) c.blink = 0.14;
      for (var i = PARTS.length - 1; i >= 0; i--) {
        var q = PARTS[i]; q.t += dt; if (q.t > q.life) { PARTS.splice(i, 1); continue; }
        q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      }
      return;
    }
    P.swapT -= dt; P.actT -= dt;
    if (P.swapT <= 0) { P.lead = P.lead === 'cat' ? 'dog' : 'cat'; P.swapT = 6 + Math.random() * 4; P[P.lead].dir = Math.random() < 0.5 ? -1 : 1; }
    if (P.actT <= 0) {
      P.actT = 2.2 + Math.random() * 2.6;
      if (!d.act && !c.act) {
        if (Math.random() < 0.2) { startAct(d, 'sit'); startAct(c, 'sit'); d.d = c.d = 1.6 + Math.random(); }
        else { var who = Math.random() < 0.5 ? d : c, pool = AUTO.filter(function (n) { return n !== who.last; }); startAct(who, pool[Math.floor(Math.random() * pool.length)]); }
      }
    }
    var ld = P.lead === 'dog';
    stepPet(d, c, ld, dt); stepPet(c, d, !ld, dt);
    for (var i = PARTS.length - 1; i >= 0; i--) {
      var q = PARTS[i]; q.t += dt; if (q.t > q.life) { PARTS.splice(i, 1); continue; }
      q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    }
  }
  var SP = { dog: { body: '#e3ad72', belly: '#f6dcb4', dark: '#a8703a', ear: '#8a5424', patch: '#c78c4e' }, cat: { body: '#aeb3c4', belly: '#e6e8f0', dark: '#7d8296', ear: '#e8a0b0', patch: '#8f94a8' } };
  function ell(c, x, y, rx, ry, col, rot) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); c.fill(); }
  function drawPet(c, p) {
    var s = SP[p.k], dog = p.k === 'dog', run = p.mv || p.leg, ph = p.ph, sw = Math.sin(ph), sw2 = Math.sin(ph + 3.14);
    c.save(); c.translate(p.x + p.shx, GY - p.j); c.scale(p.dir * p.sx, 1);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 1, Math.max(4, 15 - p.j * 0.25), 2.6, 0, 0, 6.2832); c.fill();
    c.scale(1, p.sy);
    if (p.rot) { c.translate(p.rpx, p.rpy); c.rotate(p.rot); c.translate(-p.rpx, -p.rpy); }
    c.lineCap = 'round';
    var wag = RM ? 0 : Math.sin(performance.now() / (run ? 70 : 160) * p.wagK + (dog ? 0 : 1.7));
    c.strokeStyle = s.dark; c.lineWidth = 3.6; c.beginPath();
    if (dog) { c.moveTo(-13, -15); c.lineTo(-20 + wag * 1.5, -22 - wag * 2.5 + (run ? 0 : 1)); }
    else { c.moveTo(-12, -13); c.quadraticCurveTo(-24, -14 + wag * 2, -21 + wag * 2, -30); }
    c.stroke();
    c.strokeStyle = s.dark; c.lineWidth = 3.4;
    var legs = [[-9, sw], [-5, sw2], [5, sw2], [9, sw]], air = p.j > 3;
    for (var i = 0; i < 4; i++) {
      var lx = legs[i][0], o = run ? legs[i][1] * 5 : 0, up = air ? -3 : 0;
      c.beginPath(); c.moveTo(lx, -9);
      if (i >= 2 && p.paws) c.lineTo(lx + 5, -13 - p.paws * 6 * (0.75 + 0.25 * Math.sin(p.t * 12)));
      else if (i === 3 && p.paw1) c.lineTo(lx + 6, -12 - Math.abs(Math.sin(p.t * 9)) * 6);
      else c.lineTo(lx + o, -1 + up - (run && Math.cos(ph + i * 1.6) > 0.5 ? 2 : 0));
      c.stroke();
    }
    ell(c, -1, -13, dog ? 14 : 12.5, dog ? 8 : 7, s.body); ell(c, 0, -10, dog ? 10 : 9, 4, s.belly);
    if (dog) ell(c, -4, -17, 6.5, 3.3, s.patch, -0.1);
    else { c.strokeStyle = s.dark; c.lineWidth = 1.4; for (var k = -7; k <= 3; k += 5) { c.beginPath(); c.moveTo(k, -19.5); c.lineTo(k + 1, -15); c.stroke(); } }
    var hy = -20, bob = run ? Math.sin(ph * 2) * 0.8 : 0;
    c.save(); c.translate(0, bob); if (p.tilt) { c.translate(4, -15); c.rotate(p.tilt); c.translate(-4, 15); }
    if (dog) {
      ell(c, 11, hy, 7.5, 7, s.body); ell(c, 17, hy + 2, 4.8, 3.4, s.belly); ell(c, 20.5, hy + 0.8, 1.9, 1.5, '#222');
      ell(c, 6.5, hy + 2, 3.2, 5.6, s.ear, 0.35 + (run ? Math.sin(ph * 2) * 0.25 : 0));
      if (run || p.open || air) ell(c, 19, hy + 5.2, 1.5, 2.2, '#ff7b8c');
    } else {
      ell(c, 10, hy, 7, 6.6, s.body);
      c.fillStyle = s.body; c.beginPath(); c.moveTo(4.6, hy - 3); c.lineTo(5.6, hy - 11.5); c.lineTo(10, hy - 5.5); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(10, hy - 5.5); c.lineTo(14.8, hy - 11.5); c.lineTo(15.6, hy - 2.8); c.closePath(); c.fill();
      c.fillStyle = s.ear; c.beginPath(); c.moveTo(6.2, hy - 5); c.lineTo(6.5, hy - 9); c.lineTo(9, hy - 5.8); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(11.2, hy - 5.8); c.lineTo(14, hy - 9); c.lineTo(14.4, hy - 4.8); c.closePath(); c.fill();
      ell(c, 15.5, hy + 1.8, 3.6, 2.6, s.belly); ell(c, 17.8, hy + 0.6, 1.1, 0.8, '#e66f8a');
      if (p.open) ell(c, 16.5, hy + 3.6, 1.7, 1.5, '#b33a55');
      c.strokeStyle = 'rgba(60,60,80,.55)'; c.lineWidth = 0.7;
      for (var w = -1; w <= 1; w += 2) { c.beginPath(); c.moveTo(16, hy + 2); c.lineTo(22, hy + 2 + w * 1.8); c.stroke(); }
    }
    ell(c, dog ? 15.2 : 13.6, hy + 2.6, 2.4, 1.5, 'rgba(255,130,150,.45)');
    var ex = dog ? 12.5 : 12, ey = hy - 1.5;
    if (p.blink > 0 || p.eyes) { c.strokeStyle = '#222'; c.lineWidth = 1.3; c.beginPath(); if (p.eyes) { c.arc(ex, ey, 1.8, 0.15 * PI, 0.85 * PI); } else { c.moveTo(ex - 1.7, ey); c.lineTo(ex + 1.7, ey); } c.stroke(); }
    else {
      ell(c, ex, ey, 2.05, 2.25, '#fff');
      ell(c, ex + 0.15, ey + 0.15, 1.45, 1.65, dog ? '#3a2414' : '#2a8f4a');
      if (!dog) ell(c, ex + 0.25, ey + 0.2, 0.7, 1.35, '#111');
      ell(c, ex + 0.55, ey - 0.7, 0.7, 0.7, '#fff');
      ell(c, ex - 0.55, ey + 0.5, 0.35, 0.3, '#fff');
    }
    if (XM) { // サンタ帽（12/1〜12/26 のみ）
      var bx = dog ? 10 : 9, by = hy - 6.2;
      c.save(); c.translate(bx, by); c.rotate(-0.25);
      c.fillStyle = '#d92b2b'; c.beginPath(); c.moveTo(-6, 1); c.quadraticCurveTo(-3, -9, 5, -10); c.quadraticCurveTo(9, -9, 9, -4); c.quadraticCurveTo(6, -6, 5, 1); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 1.4, 7, 2.1, 0, 0, 6.2832); c.fill();
      c.beginPath(); c.arc(9, -4, 2.2, 0, 6.2832); c.fill();
      c.restore();
    }
    c.restore(); c.restore();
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
  function drawPets() {
    var c = petCtx; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, PH);
    var order = [pets.dog, pets.cat].sort(function (a, b) { return (b.behind ? 1 : 0) - (a.behind ? 1 : 0) || a.x - b.x; });
    // behind を先に描く（他方の後ろに隠れる）
    if (pets.dog.behind) order = [pets.dog, pets.cat]; else if (pets.cat.behind) order = [pets.cat, pets.dog];
    if (GIFT) drawSantaOnPets(c);
    drawPet(c, order[0]); drawPet(c, order[1]); drawGifts(c); drawParts(c);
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
    var x = e.clientX, y = e.clientY - petTop;
    if (y < -10 || y > PH + 10) return;
    var hit = null, best = 1e9;
    [pets.dog, pets.cat].forEach(function (p) {
      var cx = p.x + (p.shx || 0), dx = Math.abs(x - cx), top = GY - 48 - (p.j || 0), bot = GY + 8;
      if (dx <= 30 && y >= top && y <= bot && dx < best) { best = dx; hit = p; }
    });
    if (!hit) return;
    var u = document.elementFromPoint(e.clientX, e.clientY);
    if (u && u.closest && u.closest(BTN)) return;
    react(hit);
  }

  /* ================= 主ループ ================= */
  var raf = 0, last = 0, acc = 0, sceneOn = false;
  function loop(ts) {
    raf = requestAnimationFrame(loop);
    var dt = Math.min(0.1, (ts - last) / 1000); last = ts; acc += dt;
    if (acc < 0.033) return; dt = acc; acc = 0;
    if (snowOn) drawSnow(dt);
    if (petOn) { stepPets(dt); drawPets(); }
    if (santaOn) drawSantaLayer(dt);
  }
  function startLoop() { if (RM || raf || document.hidden) return; last = performance.now(); acc = 0; raf = requestAnimationFrame(loop); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  var tickN = 0;
  /* ================= サンタ（12/1〜24は枠を登る、25〜26はいぬと猫にプレゼント） ================= */
  var santaCv = null, santaCtx = null, santaOn = false, santaPos = { x: 24, y: 0 }, giftT = 0, giftOnce = 0, gifts = [], dayBadge = null;
  function initSanta() {
    if (santaCv || !XM || !DAY) return;
    santaCv = el('canvas', 'xm-santa'); fixedStyle(santaCv, 9999); santaCv.style.display = 'none';
    document.body.appendChild(santaCv); santaCtx = santaCv.getContext('2d'); sizeSanta();
    dayBadge = el('div', 'xm-days'); fixedStyle(dayBadge, 10000);
    var leftFn = LEFT[lang()] || LEFT.en;
    dayBadge.textContent = leftFn(Math.max(0, 25 - DAY));
    document.body.appendChild(dayBadge);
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
  function climbTarget() {
    var fr = menuFrame(), wallL = fr.left, wallR = fr.right;
    var leftRoom = wallL, rightRoom = W - wallR;
    var useR = rightRoom > leftRoom && rightRoom > 18;
    var x = useR ? Math.min(W - 18, wallR + 4) : Math.max(18, wallL - 4);
    if (!useR && wallL < 28) x = Math.min(36, Math.max(18, wallL + 8));
    var y0 = Math.min(H - 26, Math.max(fr.bottom - 4, H - 36));
    var y1;
    if (petOn) y1 = petTop + GY - 2;
    else y1 = Math.max(52, (logoR ? logoR.bottom + 18 : fr.top + 28));
    if (y0 - y1 < 50) y1 = Math.max(48, y0 - 90);
    var prog = Math.min(1, Math.max(0, (DAY - 1) / 24));
    return { x: x, y: y0 + (y1 - y0) * prog, y0: y0, y1: y1, prog: prog, side: useR ? 1 : -1 };
  }
  function drawSantaFig(c, climb, t, side) {
    var bob = (!RM && climb) ? Math.sin(t * 9) * 2.2 : (!RM ? Math.sin(t * 3) * 0.8 : 0);
    var cl = (!RM && climb) ? Math.sin(t * 9) : 0;
    c.save(); c.translate(0, -bob);
    if (climb) c.scale(side < 0 ? 1 : -1, 1);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 2, 11, 2.4, 0, 0, 6.2832); c.fill();
    c.save(); c.translate(climb ? -11 : -13, climb ? -18 + cl : -16); c.rotate(climb ? -0.5 : -0.35);
    c.fillStyle = '#8b1e2d'; c.beginPath(); c.ellipse(0, 0, 9, 11, 0.2, 0, 6.2832); c.fill();
    c.fillStyle = '#5a121c'; c.beginPath(); c.ellipse(-1, 2, 6, 7, 0.2, 0, 6.2832); c.fill();
    c.fillStyle = '#ffd23a'; c.fillRect(-3, -12, 6, 3); c.beginPath(); c.arc(0, -13, 2.2, 0, 6.2832); c.fill();
    c.fillStyle = '#2ee36a'; c.beginPath(); c.arc(4, -2, 2.2, 0, 6.2832); c.fill();
    c.fillStyle = '#5ab0ff'; c.beginPath(); c.arc(-4, 3, 2, 0, 6.2832); c.fill();
    c.restore();
    c.strokeStyle = '#c01020'; c.lineWidth = 3.4; c.lineCap = 'round';
    var u1 = climb ? cl * 4 : 0, u2 = climb ? -cl * 4 : 0;
    c.beginPath(); c.moveTo(-3, -10); c.lineTo(-6 - u1 * 0.2, -1 + (climb ? u1 * 0.15 : 0)); c.stroke();
    c.beginPath(); c.moveTo(3, -10); c.lineTo(5 - u2 * 0.2, -1 + (climb ? u2 * 0.15 : 0)); c.stroke();
    c.fillStyle = '#1b1b1b';
    c.beginPath(); c.ellipse(-6, (climb ? u1 * 0.15 : 0), 3.3, 1.8, -0.2, 0, 6.2832); c.fill();
    c.beginPath(); c.ellipse(5, (climb ? u2 * 0.15 : 0), 3.3, 1.8, 0.2, 0, 6.2832); c.fill();
    c.fillStyle = '#d92b2b'; c.beginPath(); c.ellipse(0, -16, 9.5, 11, 0, 0, 6.2832); c.fill();
    c.fillStyle = '#fff'; c.fillRect(-9.5, -9, 19, 2.4);
    c.fillStyle = '#222'; c.fillRect(-9.5, -12.2, 19, 3.2);
    c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(0, -10.6, 1.6, 0, 6.2832); c.fill();
    c.strokeStyle = '#d92b2b'; c.lineWidth = 3.2;
    if (climb) {
      c.beginPath(); c.moveTo(6, -20); c.lineTo(8, -32 - cl * 2); c.stroke();
      c.beginPath(); c.moveTo(-5, -18); c.lineTo(-3, -30 + cl * 2); c.stroke();
      c.fillStyle = '#f3d2b1'; c.beginPath(); c.arc(8, -33 - cl * 2, 2.3, 0, 6.2832); c.fill();
      c.beginPath(); c.arc(-3, -31 + cl * 2, 2.3, 0, 6.2832); c.fill();
    } else {
      var wv = !RM ? Math.sin(t * 4) * 5 : 0;
      c.beginPath(); c.moveTo(7, -20); c.lineTo(14, -24 - wv); c.stroke();
      c.beginPath(); c.moveTo(-7, -19); c.lineTo(-13, -12); c.stroke();
      c.fillStyle = '#f3d2b1'; c.beginPath(); c.arc(14, -24 - wv, 2.3, 0, 6.2832); c.fill();
      c.beginPath(); c.arc(-13, -12, 2.3, 0, 6.2832); c.fill();
    }
    c.fillStyle = '#f3d2b1'; c.beginPath(); c.arc(0, -29, 6.4, 0, 6.2832); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-5.4, -27); c.quadraticCurveTo(0, -16, 5.4, -27); c.quadraticCurveTo(0, -22, -5.4, -27); c.fill();
    c.beginPath(); c.ellipse(0, -25.2, 5.2, 3.2, 0, 0, 6.2832); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.arc(-1.8, -30, 0.85, 0, 6.2832); c.fill(); c.beginPath(); c.arc(1.6, -30, 0.85, 0, 6.2832); c.fill();
    c.fillStyle = '#e07a7a'; c.beginPath(); c.arc(0, -27.6, 1, 0, 3.14); c.fill();
    c.fillStyle = '#d92b2b'; c.beginPath(); c.moveTo(-6.5, -33); c.quadraticCurveTo(-2, -46, 8, -42); c.quadraticCurveTo(4, -36, 5.5, -33); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -33, 7.2, 2.3, 0, 0, 6.2832); c.fill();
    c.beginPath(); c.arc(8.5, -42, 2.5, 0, 6.2832); c.fill();
    c.restore();
  }
  function burstJoy(x, y) {
    var i;
    for (i = 0; i < 10; i++) emit('heart', x + (Math.random() - 0.5) * 50, y - 20 - Math.random() * 24, { vx: (Math.random() - 0.5) * 50, vy: -28 - Math.random() * 24, size: 4 + Math.random() * 4, life: 1.4 });
    for (i = 0; i < 12; i++) emit('star', x + (Math.random() - 0.5) * 60, y - 16 - Math.random() * 28, { vx: (Math.random() - 0.5) * 40, vy: -18 - Math.random() * 20, size: 3 + Math.random() * 3, life: 1.2 });
  }
  function stepGift(dt) {
    giftT += dt;
    var d = pets.dog, c = pets.cat, t = giftT, mid = W * 0.5, sx = mid;
    santaPos.x = sx; santaPos.y = petTop + GY;
    var dGoal = mid - 36, cGoal = mid + 38;
    if (t < 1.4) {
      d.dir = d.x < dGoal ? 1 : -1; c.dir = c.x < cGoal ? 1 : -1;
      d.x += Math.max(-70 * dt, Math.min(70 * dt, dGoal - d.x));
      c.x += Math.max(-70 * dt, Math.min(70 * dt, cGoal - c.x));
      d.mv = Math.abs(d.x - dGoal) > 3; c.mv = Math.abs(c.x - cGoal) > 3;
    }
    if (t >= 1.5 && t < 3.1) {
      d.dir = 1; c.dir = -1; d.open = 1; c.open = 1; d.wagK = 3; c.wagK = 2;
      if (!(giftOnce & 1)) {
        giftOnce |= 1;
        gifts = [
          { k: 'bone', x: sx, y: GY - 28, tx: dGoal + 10, ty: GY - 8, t: 0 },
          { k: 'ball', x: sx, y: GY - 28, tx: dGoal - 8, ty: GY - 4, t: 0 },
          { k: 'fish', x: sx, y: GY - 28, tx: cGoal - 8, ty: GY - 8, t: 0 },
          { k: 'yarn', x: sx, y: GY - 28, tx: cGoal + 10, ty: GY - 4, t: 0 }
        ];
      }
    }
    if (t >= 3.1 && t < 6.6) {
      var u = (t - 3.1) / 3.5;
      if (!(giftOnce & 2)) { giftOnce |= 2; burstJoy(mid, GY - 20); burstJoy(d.x, GY - 16); burstJoy(c.x, GY - 16); }
      if (Math.floor(t * 4) !== Math.floor((t - dt) * 4) && t < 5.5) {
        emit('heart', d.x + (Math.random() - 0.5) * 16, GY - 30, { vx: (Math.random() - 0.5) * 20, vy: -24, size: 5, life: 1 });
        emit('star', c.x + (Math.random() - 0.5) * 16, GY - 30, { vx: (Math.random() - 0.5) * 20, vy: -22, size: 4, life: 1 });
      }
      d.j = 18 * Math.abs(Math.sin(u * 3 * Math.PI));
      c.j = 16 * Math.abs(Math.sin(u * 3 * Math.PI + 0.5));
      d.sx = (u < 0.55) ? Math.cos(u * 8 * Math.PI) : 1;
      c.sx = (u > 0.15 && u < 0.7) ? Math.cos((u - 0.15) * 8 * Math.PI) : 1;
      d.wagK = 6; d.open = 1; d.leg = true;
      c.wagK = 3; c.open = 1; c.eyes = 1;
      if (u > 0.45) {
        c.x += Math.max(-50 * dt, Math.min(50 * dt, (sx + 16) - c.x));
        c.dir = (sx >= c.x) ? 1 : -1;
        c.tilt = -0.2; c.rot = -0.12; c.rpx = -6; c.rpy = 0;
      }
      d.dir = 1; d.x += Math.max(-40 * dt, Math.min(40 * dt, (sx - 28) - d.x));
    }
    if (t >= 6.6) {
      var lp = (t - 6.6) % 7;
      d.wagK = 4.5; d.open = 1; c.eyes = 1; c.wagK = 2.2;
      d.dir = 1; c.dir = -1;
      d.x += Math.max(-40 * dt, Math.min(40 * dt, (mid - 40) - d.x));
      c.x += Math.max(-40 * dt, Math.min(40 * dt, (mid + 40) - c.x));
      if (lp < 2.4) { d.j = 12 * Math.abs(Math.sin(lp * 4)); d.leg = true; d.mv = true; }
      else if (lp < 4.2) { d.j = 0; d.rot = -0.2; d.rpx = -8; d.rpy = 0; d.open = 1; }
      else { d.j = 8 * Math.abs(Math.sin(lp * 5)); d.open = 1; }
      if (lp < 2) { c.paw1 = 1; c.j = 4 * Math.abs(Math.sin(lp * 8)); }
      else if (lp < 4) { c.j = 10 * Math.abs(Math.sin((lp - 2) * 3)); c.open = 1; }
      else {
        c.x += Math.max(-45 * dt, Math.min(45 * dt, (sx + 14) - c.x));
        c.dir = (sx >= c.x) ? 1 : -1; c.tilt = -0.18; c.rot = -0.1; c.rpx = -5; c.rpy = 0; c.eyes = 1;
        if (Math.random() < 0.08) sparks(c, 1, 24);
      }
      if (Math.floor(t * 1.4) !== Math.floor((t - dt) * 1.4)) {
        emit('heart', (Math.random() < 0.5 ? d.x : c.x), GY - 28, { vx: (Math.random() - 0.5) * 16, vy: -18, size: 4, life: 1.1 });
      }
    }
    for (var i = 0; i < gifts.length; i++) {
      var g = gifts[i], u = Math.min(1, (t - 1.5) / 1.2);
      if (t < 1.5) { g.x = sx; g.y = GY - 28; }
      else if (u < 1) {
        var e = u * u * (3 - 2 * u);
        g.x = sx + (g.tx - sx) * e; g.y = GY - 28 + (g.ty - (GY - 28)) * e - Math.sin(u * Math.PI) * 22;
      } else {
        var own = (g.k === 'bone' || g.k === 'ball') ? d : c;
        if (g.k === 'ball') {
          var bp = (t - 3) * 2.2;
          g.x = own.x + Math.sin(bp) * 22; g.y = GY - 6 - Math.abs(Math.sin(bp * 1.6)) * 16;
        } else if (g.k === 'yarn') {
          var yp = (t - 3) * 2.6;
          g.x = own.x + Math.cos(yp) * 18; g.y = GY - 5 - Math.abs(Math.sin(yp * 1.4)) * 8; g.ang = yp;
        } else if (g.k === 'bone') {
          g.x = own.x + own.dir * 16; g.y = GY - 10 - (own.j || 0) * 0.3;
        } else if (g.k === 'fish') {
          g.x = own.x - own.dir * 14; g.y = GY - 8 - Math.sin(t * 3) * 2;
        }
      }
    }
  }
  function drawGifts(c) {
    for (var i = 0; i < gifts.length; i++) {
      var g = gifts[i];
      c.save(); c.translate(g.x, g.y); if (g.ang) c.rotate(g.ang * 0.3);
      drawIcon(c, g.k, 0, 0); c.restore();
    }
  }
  function drawSantaLayer(dt) {
    if (!santaCv || !santaOn) return;
    var c = santaCtx; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H);
    var t = performance.now() / 1000;
    if (GIFT && petOn) {
      if (dayBadge) dayBadge.style.display = 'none';
      return;
    }
    var tg = climbTarget();
    santaPos.x = tg.x; santaPos.y = tg.y;
    c.save(); c.translate(tg.x, tg.y);
    drawSantaFig(c, true, t, tg.side);
    c.restore();
    if (dayBadge) {
      var fn = LEFT[lang()] || LEFT.en, txt = fn(Math.max(0, 25 - DAY));
      dayBadge.textContent = txt;
      var bw = Math.min(130, 12 + txt.length * 8);
      var bx = tg.x + (tg.side > 0 ? -bw - 6 : 14);
      if (bx < 2) bx = tg.x + 14;
      if (bx + bw > W - 2) bx = Math.max(2, tg.x - bw - 6);
      var by = tg.y - 62;
      if (by < 22) by = tg.y + 8;
      dayBadge.style.display = '';
      dayBadge.style.left = Math.round(bx) + 'px';
      dayBadge.style.top = Math.round(by) + 'px';
      dayBadge.style.transform = 'none';
    }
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
      santaOn = !!title && !!DAY;
      if (santaCv) {
        santaCv.style.display = santaOn && !GIFT ? '' : 'none';
        if (!santaOn && dayBadge) dayBadge.style.display = 'none';
      }
    } else {
      santaOn = false;
      if (santaCv) santaCv.style.display = 'none';
      if (dayBadge) dayBadge.style.display = 'none';
    }
    if (petCv) {
      if (wantPets !== petOn) { petOn = wantPets; if (!wantPets) petCv.style.display = 'none'; }
      if (petOn) { petGround(); if (RM) { drawPets(); } }
    }
    if (snowOn || petOn || santaOn) startLoop(); else stopLoop();
    if (RM && snowOn) drawSnow(0);
    if (RM && santaOn) drawSantaLayer(0);
  }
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
