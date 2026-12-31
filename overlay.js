/* Overlay สำหรับไลฟ์: อ่านคิวจากลิงก์ลับ (?t=...) ทุก 2 วินาที · ?demo=1&tpl=navy = ตัวอย่าง · &screen=1 = จอวางหน้ากล้อง
   เขียนให้ทำงานกับเบราว์เซอร์เก่าใน TikTok LIVE Studio */
(function () {
'use strict';
var TPL = { navy: ['stack', 640], pastel: ['stack', 640], tarot: ['stack', 640], clear: ['stack', 640], bar: ['bar', 1080], mini: ['mini', 620] };
// ชุดใหม่เข้ากับธีมเว็บ: c-<ธีม> = การ์ด, r-<ธีม> = แถบวิ่ง (แบบเดิม 6 แบบด้านบนไม่เปลี่ยน)
var THEMES = ['silk', 'sky', 'water', 'petal', 'star', 'candle', 'pearl', 'ink']; THEMES.forEach(function (t) { TPL['c-' + t] = ['th', 640]; TPL['r-' + t] = ['run', 1080]; });
var names0 = {}, thxId = null, thxT = null, thx = null;
var DEF = { tpl: 'navy', now: true, next: true, menu: true, how: true, nextCount: 4, align: 'top', call: 'ถึงคิวแล้ว', howText: 'ส่งของขวัญ แล้วพิมพ์คำถามในแชทได้เลย' };
var DEMO = { now: { id: 'd0', name: 'มิ้นท์ ชาเขียว', pkg: 'คำถามปกติ', color: '#ffc25c' },
  next: [{ name: 'บอส', pkg: 'ลัดคิว', color: '#b79bff' }, { name: 'ฟ้าใส', pkg: 'โอน LINE', color: '#5fd98a' }, { name: 'นุ่น', pkg: 'Yes / No', color: '#f58ad8' }, { name: 'ต้นกล้า', pkg: 'Yes / No', color: '#f58ad8' }, { name: 'จ๋า', pkg: 'คำถามปกติ', color: '#ffc25c' }],
  menu: [{ gift: 'Heart Me', label: 'Yes / No' }, { gift: 'Doughnut', label: 'คำถามปกติ ตอบสั้น' }, { gift: 'Hand Heart', label: 'ลัดคิว เจาะลึก' }] };
var qs = {}; location.search.replace(/^\?/, '').split('&').forEach(function (p) { var a = p.split('='); if (a[0]) qs[a[0]] = decodeURIComponent(a[1] || ''); });
var cfg = null, st = null, lastNow, page = 0, calling = null, ov = document.getElementById('ov'), fit = document.getElementById('fit'), html0 = '';
if (qs.screen) document.body.className = 'screen';

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function col(c) { return /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : '#8fa8ff'; }
function src(u) { return /^https:\/\//.test(u || '') ? u : ''; }
function av(p) { var c = esc(Array.from(String(p.name || '?').trim().replace(/^[เแโใไ]+(?=.)/, ''))[0] || '?'); return src(p.avatar) ? '<img class="av" src="' + esc(p.avatar) + '" referrerpolicy="no-referrer" data-c="' + c + '">' : '<div class="av">' + c + '</div>'; }
document.addEventListener('error', function (e) { var el = e.target; if (el && el.tagName === 'IMG') { if (el.getAttribute('data-c')) { var d = document.createElement('div'); d.className = 'av'; d.textContent = el.getAttribute('data-c'); el.parentNode.replaceChild(d, el); } else el.style.display = 'none'; } }, true);
function clock(ms) { ms = Math.max(0, ms); var s = Math.floor(ms / 1000), m = Math.floor(s / 60); s = s % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
function cd() { return st.buy ? '<div class="cd" data-end="' + (+st.buy.end || 0) + '">' + clock(st.buy.end - Date.now()) + '</div>' : ''; }
function who() { return st.now || (st.buy ? { id: 'buy', name: st.buy.name, avatar: st.buy.avatar, pkg: 'เหมาไลฟ์' } : null); }
function ART() {
  var rays = ''; for (var i = 0; i < 16; i++) rays += '<path d="M150 92 L146 14 L154 14 Z" fill="#d9ac4e" opacity="' + (i % 2 ? '.5' : '.95') + '" transform="rotate(' + (i * 22.5) + ' 150 92)"/>';
  return '<svg class="art" viewBox="0 0 300 190"><rect width="300" height="190" fill="#3a2054"/>' + rays + '<circle cx="150" cy="92" r="42" fill="#f8ecd2"/><circle cx="166" cy="84" r="35" fill="#3a2054"/><g fill="#f8ecd2"><circle cx="38" cy="96" r="3"/><circle cx="262" cy="104" r="3"/><circle cx="62" cy="142" r="2.4"/><circle cx="236" cy="146" r="2.4"/></g><path d="M0 190 V166 Q42 146 84 164 T168 162 T300 160 V190 Z" fill="#d9ac4e"/></svg>';
}
function menuRow(m) { var im = src(m.image) ? '<img src="' + esc(m.image) + '" referrerpolicy="no-referrer">' : '<i>' + (m.text ? esc(m.text) : '♥') + '</i>'; return '<div class="m">' + im + '<div class="grow"><div class="cut">' + esc(m.label) + '</div><small class="cut">' + (m.text ? 'โอนทาง LINE แล้วพิมพ์ ' + esc(m.text) : 'ส่ง ' + esc(m.gift)) + '</small></div></div>'; }

function part(n) { var h = ''; for (var i = 0; i < n; i++) h += '<i class="p' + i + '"></i>'; return '<div class="pt">' + h + '</div>'; }
function flip() {
  var sp = ''; for (var i = 0; i < 16; i++) sp += '<i style="transform:rotate(' + (i * 22.5) + 'deg)"><b class="d' + (i % 3) + '"></b></i>';
  return '<div class="fl"><div class="sp">' + sp + '</div><div class="fc"><div class="bk"><svg viewBox="0 0 100 100"><path d="M50 4 L56 44 L96 50 L56 56 L50 96 L44 56 L4 50 L44 44 Z"/><circle cx="50" cy="50" r="30"/><circle cx="50" cy="50" r="42"/></svg></div><div class="fr"><div class="hd">' + (window.SCENE ? SCENE.scene(cfg.tpl.slice(2)) : '') + '</div><div class="a">' + esc(cfg.call || DEF.call) + '</div><div class="b cut">' + esc(calling) + '</div>' + (cfg.next && upNext ? '<div class="af cut">คิวต่อไป <b>' + esc(upNext) + '</b></div>' : '') + '</div></div></div>';
}
var upNext = '', moveT, moved = false;
// การ์ด "คิวต่อไป": ปักอยู่กับที่ตลอด ไม่วิ่งหาย
function nextCard(q, isNew, brief) { var np = q && (wait(0) || (brief ? '' : esc(q.pkg))); return '<div class="nq' + (isNew ? ' new' : '') + '">' + (q ? av(q) : '') + '<div class="grow"><div class="nl cut">' + (q ? 'คิวต่อไป เตรียมตัวเลย' : 'ยังไม่มีคิวรอ') + '</div><div class="nn cut">' + esc(q ? q.name : 'ถามได้เลย') + '</div></div>' + (np ? '<span class="np cut">' + np + '</span>' : '') + '</div>'; }
function wait(i) { return +st.eta > 0 ? '~' + Math.max(1, Math.round((i + 1) * st.eta)) + ' นาที' : ''; }
var CN = '<path d="M4 4V46Q4 60 18 60H62"/><path d="M4 20C16 20 24 28 19 36 15 42 8 38 11 33M42 60C42 47 34 40 27 45 21 49 25 56 30 53"/><path d="M22 42C30 34 38 32 46 36M4 10l0 0M56 60l0 0"/><circle cx="49" cy="37" r="2.4" fill="currentColor"/>';
function icon(m) { return src(m.image) ? '<img src="' + esc(m.image) + '" referrerpolicy="no-referrer">' : m.text ? '<em>' + esc(m.text) + '</em>' : window.SCENE ? SCENE.gift(m.gift, 'var(--a)', 'var(--p2)') : '<em>♥</em>'; }
function tile(m) { return '<div class="tl"><div class="ic">' + icon(m) + '</div><b class="cut">' + esc(m.label) + '</b><small class="cut">' + (m.text ? 'โอน LINE' : esc(m.gift)) + '</small></div>'; }
/* ชุดใหม่: โครงกับพื้นหลังอยู่คงที่ เปลี่ยนเฉพาะส่วนที่ข้อมูลเปลี่ยน ภาพจึงไม่กระตุกตอนคิวขยับ */
var shell = null, secs = {}, callN = 0, shown = 0, thxShown = null;
function sec(id, html) { var el = document.getElementById(id), key = html.replace(/ new"/g, '"'); if (!el || secs[id] === key) return false; secs[id] = key; el.innerHTML = html; el.style.display = html ? '' : 'none'; return true; }
function fresh(k, kind, n, next, menu) {
  var t = k.slice(2), seen = {}, h = '', i;
  if (shell !== k) {
    shell = k; secs = {}; shown = 0; thxShown = null; html0 = ''; ov.className = kind + ' t-' + k + ' thm-' + t;
    ov.innerHTML = '<div class="box"><div class="tx" style="background-image:url(tex/' + t + '.jpg)"></div>' + part(kind === 'th' ? 9 : 6) + (kind === 'th' ? '<div class="pp"><div class="hd">' + (window.SCENE ? SCENE.scene(t) : '') + '</div><div id="s1"></div></div><div class="nx" id="s2"></div><div class="mn" id="s3"></div><div class="how" id="s4"></div><div id="s5"></div>' : '<div class="top"><div class="pp"><div class="hd">' + (window.SCENE ? SCENE.scene(t) : '') + '</div><div id="s1"></div></div><div class="ar"><i></i><i></i></div><div id="s3"></div></div><div class="ql" id="s4"></div><div class="mq" id="s2"></div>') + '</div><div id="s6"></div>';
  }
  upNext = next.length ? next[0].name : '';
  if (kind === 'th') {
    sec('s1', cfg.now ? '<svg class="cn l" viewBox="0 0 66 66">' + CN + '</svg><svg class="cn r" viewBox="0 0 66 66">' + CN + '</svg>' + (n ? '<div class="ring">' + av(n) + '</div>' : '') + '<div class="lbl">' + (n ? 'กำลังดูให้' : 'พร้อมรับคำถาม') + '</div><div class="nm cut">' + esc(n ? n.name : 'ว่างอยู่') + '</div><div class="orn"><i></i></div><div class="pk cut">' + esc(n ? n.pkg || '' : 'ส่งคำถามเข้ามาได้เลย') + '</div>' + (st.buy ? '<div class="cd" data-end="' + (+st.buy.end || 0) + '"></div>' : '') : '');
    ov.className = kind + ' t-' + k + ' thm-' + t + (cfg.now && !n ? ' idle' : '') + (moved ? ' moved' : '');
    if (cfg.next && next.length) h = next.map(function (q, i) { if (!i) { seen[q.name] = 1; return nextCard(q, names0.first !== q.name); } var isNew = !names0[q.name]; seen[q.name] = 1; return '<div class="q' + (isNew ? ' new' : '') + '"><b>' + (i + 1) + '</b><span class="grow cut">' + esc(q.name) + '</span><span class="p cut">' + (wait(i) || esc(q.pkg)) + '</span></div>'; }).join('') + (st.total > next.length ? '<div class="lbl more">รออีก ' + (st.total - next.length) + ' คน</div>' : '');
    sec('s2', h); sec('s3', cfg.menu && menu.length ? '<div class="lbl">อยากถาม ส่งของขวัญ</div><div class="gr n' + Math.min(6, menu.length) + '">' + menu.slice(0, 6).map(tile).join('') + '</div>' : ''); sec('s4', cfg.how && cfg.howText ? esc(cfg.howText) : '');
    if (thx && thx.id !== thxShown) { thxShown = thx.id; secs.s5 = null; sec('s5', '<div class="thx">' + icon(thx) + '<div class="grow"><div class="cut">' + esc(thx.name) + '</div><small class="cut">ขอบคุณสำหรับ ' + esc(thx.gift) + '</small></div></div>'); } else if (!thx) sec('s5', '');
  } else {
    var it = [];
    sec('s1', cfg.now ? (n ? '<div class="ring">' + av(n) + '</div>' : '') + '<div class="grow"><div class="lbl">' + (n ? 'กำลังดูให้' : 'พร้อมรับคำถาม') + '</div><div class="nm cut">' + esc(n ? n.name : 'ถามได้เลย') + '</div></div>' + (st.buy ? '<div class="cd" data-end="' + (+st.buy.end || 0) + '"></div>' : '') : '');
    if (thx) it.push('<span class="hot">ขอบคุณ ' + esc(thx.name) + ' สำหรับ ' + esc(thx.gift) + '</span>');
    ov.className = kind + ' t-' + k + ' thm-' + t + (cfg.now ? '' : ' nonow') + (cfg.next && (n || next.length || !cfg.now) ? '' : ' nonext') + (cfg.now && !n ? ' idle' : '') + (moved ? ' moved' : '');
    sec('s3', cfg.next && (n || next.length || !cfg.now) ? nextCard(next[0], names0.first !== upNext, true) : '');
    sec('s4', cfg.next && next.length > 1 ? next.slice(1).map(function (q, i) { var isNew = !names0[q.name]; seen[q.name] = 1; return '<div class="qi' + (isNew ? ' new' : '') + '"><b>' + (i + 2) + '</b><span class="cut">' + esc(q.name) + '</span></div>'; }).join('') + (st.total > next.length ? '<div class="qm">รออีก ' + (st.total - next.length) + ' คน</div>' : '') : '');
    if (cfg.menu) menu.slice(0, 6).forEach(function (m) { it.push('<span>' + (m.text ? '' : icon(m)) + (m.text ? 'โอน LINE พิมพ์ ' + esc(m.text) : 'ส่ง ' + esc(m.gift)) + ' <small>' + esc(m.label) + '</small></span>'); });
    if (cfg.how && cfg.howText) it.push('<span>' + esc(cfg.howText) + '</span>');
    var one = it.join(''), len = 0; it.forEach(function (x) { len += x.replace(/<[^>]*>/g, '').length * 17 + 90; }); var rep = Math.max(1, Math.ceil(900 / Math.max(1, len))), du = Math.max(12, len * rep / 90), o1 = one; for (i = 1; i < rep; i++) one += o1;
    if (sec('s2', it.length ? '<div class="tr">' + one + one + '</div>' : '') && it.length) { var tr = ov.querySelector('.tr'); tr.style.animationDuration = du + 's'; tr.style.animationDelay = -(Date.now() / 1000 % du) + 's'; }
  }
  if (calling) { if (shown !== callN) { shown = callN; secs.s6 = null; sec('s6', flip()); } } else if (sec('s6', '') && shown) { moved = true; ov.classList.add('moved'); clearTimeout(moveT); moveT = setTimeout(function () { moved = false; ov.classList.remove('moved'); }, 2600); }
  seen.first = upNext; names0 = seen; ticks();
}
function draw() {
  if (!cfg || !st) return;
  var k = TPL[cfg.tpl] ? cfg.tpl : 'navy', kind = TPL[k][0], n = who(), next = (st.next || []).slice(0, Math.max(1, Math.min(5, +cfg.nextCount || 4))), menu = st.menu || [], h = '';
  if (qs.screen) document.body.className = 'screen s-' + k;
  if (kind === 'th' || kind === 'run') { fresh(k, kind, n, next, menu); place(); return; }
  shell = null;
  if (kind === 'stack') {
    if (cfg.now) {
      var nm = n ? '<div class="nm cut">' + esc(n.name) + '</div><div class="pk cut">' + esc(n.pkg || '') + '</div>' : '<div class="nm cut">ว่างอยู่</div><div class="pk">ส่งคำถามเข้ามาได้เลย</div>';
      h += k === 'tarot' ? '<div class="now"><div class="face"><div class="lbl">' + (n ? 'กำลังดูให้' : 'พร้อมเปิดไพ่') + '</div>' + ART() + nm + cd() + '</div></div>'
        : '<div class="now"><div class="lbl">' + (n ? 'กำลังดูให้' : 'พร้อมรับคำถาม') + '</div><div class="row" style="margin-top:10px">' + (n ? av(n) : '') + '<div class="grow">' + nm + '</div></div>' + cd() + '</div>';
    }
    if (cfg.next && next.length) h += '<div class="next"><div class="lbl">คิวถัดไป' + (st.total > next.length ? ' · รอทั้งหมด ' + (+st.total) + ' คน' : '') + '</div>' + next.map(function (q, i) { return '<div class="q"><b>' + (i + 1) + '</b><span class="tag" style="background:' + col(q.color) + '"></span><span class="grow cut">' + esc(q.name) + '</span><span class="p cut">' + esc(q.pkg) + '</span></div>'; }).join('') + '</div>';
    if (cfg.menu && menu.length) h += '<div class="menu"><div class="lbl">อยากถาม เลือกแบบไหนดี</div>' + menu.slice(0, 6).map(menuRow).join('') + '</div>';
    if (cfg.how && cfg.howText) h += '<div class="how">' + esc(cfg.howText) + '</div>';
    h = '<div class="box">' + h + '</div>';
  } else {
    var pages = [];
    if (kind === 'bar') {
      if (cfg.next && next.length) pages.push('<div class="lbl">คิวถัดไป' + (st.total > 2 ? ' · รอ ' + (+st.total) + ' คน' : '') + '</div><div class="ln">' + next.map(function (q, i) { return '<span class="cut"><b>' + (i + 1) + '</b>' + esc(q.name) + '</span>'; }).join('') + '</div>');
      if (cfg.menu) menu.forEach(function (m) { pages.push(menuRow(m).replace(/<i>[^<]*<\/i>/, '')); });
      if (cfg.how && cfg.howText) pages.push('<div class="lbl">อยากถามบ้าง</div><div style="font-size:29px;line-height:1.4">' + esc(cfg.howText) + '</div>');
      h = '<div class="in">' + (cfg.now ? '<div class="now">' + (n ? av(n) : '') + '<div class="grow"><div class="lbl">' + (n ? 'กำลังดูให้' : 'พร้อมรับคำถาม') + '</div><div class="nm cut">' + esc(n ? n.name : 'ถามได้เลย') + '</div>' + cd() + '</div></div>' : '') + '<div class="side" data-page>' + (pages.length ? pages[page % pages.length] : '<div class="lbl">ยังไม่มีคิวรอ</div>') + '</div></div>';
    } else {
      if (cfg.now) pages.push((n ? av(n) : '') + '<div class="grow"><div class="lbl">' + (n ? 'กำลังดูให้' : 'พร้อมรับคำถาม') + (st.buy ? ' <span class="cd" data-end="' + (+st.buy.end || 0) + '">' + clock(st.buy.end - Date.now()) + '</span>' : '') + '</div><div class="nm cut">' + esc(n ? n.name : 'ถามได้เลย') + '</div></div>');
      if (cfg.next && next.length) pages.push(av(next[0]) + '<div class="grow"><div class="lbl">คิวถัดไป' + (st.total > 1 ? ' · รอ ' + (+st.total) + ' คน' : '') + '</div><div class="nm cut">' + esc(next[0].name) + '</div></div>');
      if (cfg.menu) menu.forEach(function (m) { pages.push('<div class="row m grow">' + (src(m.image) ? '<img src="' + esc(m.image) + '" referrerpolicy="no-referrer">' : '') + '<div class="grow"><div class="lbl cut">' + (m.text ? 'โอน LINE แล้วพิมพ์ ' + esc(m.text) : 'ส่ง ' + esc(m.gift)) + '</div><div class="nm cut" style="font-size:33px">' + esc(m.label) + '</div></div></div>'); });
      h = '<div class="in" data-page>' + (pages.length ? pages[page % pages.length] : '') + '</div>';
    }
  }
  if (calling) h += '<div class="call"><div class="a">' + esc(cfg.call || DEF.call) + '</div><div class="b cut">' + esc(calling) + '</div><div class="c">พร้อมแล้ว เริ่มดูกันเลย</div></div>';
  ov.className = kind + ' t-' + k;
  if (h !== html0) { var turned = ov.getAttribute('data-p') !== String(page); ov.innerHTML = h; html0 = h; ov.setAttribute('data-p', page); var pg = ov.querySelector('[data-page]'); if (pg && turned) pg.classList.add('swap'); }
  place();
}
function place() {
  if (!cfg) return;
  var k = TPL[cfg.tpl] ? cfg.tpl : 'navy', w = TPL[k][1], W = window.innerWidth || w, H = window.innerHeight || 0, h = ov.offsetHeight, s = W / w, x = 0, y = 0;   // LIVE Studio บางรุ่นแจ้งขนาด 0x0
  fit.style.width = w + 'px';
  if (qs.screen || qs.fit) { s = Math.min(W / w, H / h) * (qs.screen ? .96 : 1); x = (W - w * s) / 2; y = (H - h * s) / 2; }
  else { if (H && h * s > H) s = H / h; if (cfg.align === 'bottom' && H) y = H - h * s; }
  fit.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
}
var callT;
function call(name) { calling = name; callN++; draw(); clearTimeout(callT); callT = setTimeout(function () { calling = null; draw(); }, 6000); }
function feed(c, s) {
  var first = !st; cfg = {}; var k; for (k in DEF) cfg[k] = DEF[k]; for (k in c || {}) cfg[k] = c[k];
  if (qs.tpl) cfg.tpl = qs.tpl;
  st = s || {}; if (st.thx && st.thx.id !== thxId) { var f1 = thxId === null && first; thxId = st.thx.id; if (!f1) { thx = st.thx; clearTimeout(thxT); thxT = setTimeout(function () { thx = null; draw(); }, 6000); } }
  var id = st.now ? st.now.id : null;
  var test = st.test && st.test !== feed.test ? st.test : null; feed.test = st.test;
  if (!first && id && id !== lastNow) call(st.now.name); else if (!first && test) call((who() || { name: 'ทดสอบ' }).name); else draw();
  lastNow = id;
}
function ticks() { var a = document.querySelectorAll('.cd[data-end]'); for (var i = 0; i < a.length; i++) a[i].textContent = clock(+a[i].getAttribute('data-end') - Date.now()); }
setInterval(ticks, 500);
setInterval(function () { page++; draw(); }, 7000);
window.addEventListener('resize', place);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

window.addEventListener('message', function (e) { if (e.origin === location.origin && e.data && e.data.ov) feed(e.data.ov.config, e.data.ov.state); });
if (qs.demo) feed({}, DEMO);
else if (qs.t) {
  var poll = function () {
    var wait = 2000;
    fetch(window.SUPABASE_URL + '/rest/v1/rpc/overlay_get', { method: 'POST', headers: { apikey: window.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_token: qs.t }) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { if (d) feed(d.config, d.state); else { ov.innerHTML = '<div style="font-size:28px;padding:24px;background:#111b41;color:#fff;border-radius:16px">ลิงก์นี้ใช้ไม่ได้แล้ว คัดลอกใหม่จากแอป</div>'; wait = 15000; } })
      .catch(function () { wait = 5000; })
      .then(function () { setTimeout(poll, wait); });
  };
  poll();
}
})();
