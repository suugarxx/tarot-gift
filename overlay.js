/* Overlay สำหรับไลฟ์: อ่านคิวจากลิงก์ลับ (?t=...) ทุก 2 วินาที · ?demo=1&tpl=navy = ตัวอย่าง · &screen=1 = จอวางหน้ากล้อง
   เขียนให้ทำงานกับเบราว์เซอร์เก่าใน TikTok LIVE Studio */
(function () {
'use strict';
var TPL = { navy: ['stack', 640], pastel: ['stack', 640], tarot: ['stack', 640], clear: ['stack', 640], bar: ['bar', 1080], mini: ['mini', 620] };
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

function draw() {
  if (!cfg || !st) return;
  var k = TPL[cfg.tpl] ? cfg.tpl : 'navy', kind = TPL[k][0], n = who(), next = (st.next || []).slice(0, Math.max(1, Math.min(5, +cfg.nextCount || 4))), menu = st.menu || [], h = '';
  if (qs.screen) document.body.className = 'screen s-' + k;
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
function call(name) { calling = name; draw(); clearTimeout(callT); callT = setTimeout(function () { calling = null; draw(); }, 6000); }
function feed(c, s) {
  var first = !st; cfg = {}; var k; for (k in DEF) cfg[k] = DEF[k]; for (k in c || {}) cfg[k] = c[k];
  if (qs.tpl) cfg.tpl = qs.tpl;
  st = s || {}; var id = st.now ? st.now.id : null;
  var test = st.test && st.test !== feed.test ? st.test : null; feed.test = st.test;
  if (!first && id && id !== lastNow) call(st.now.name); else if (!first && test) call((who() || { name: 'ทดสอบ' }).name); else draw();
  lastNow = id;
}
setInterval(function () { var a = document.querySelectorAll('.cd[data-end]'); for (var i = 0; i < a.length; i++) a[i].textContent = clock(+a[i].getAttribute('data-end') - Date.now()); }, 500);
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
