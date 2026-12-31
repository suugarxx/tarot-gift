/* ฟีเจอร์เสริม — อ่านข้อมูลคิวอย่างเดียว ไม่แก้ลำดับคิว ทุกจุดที่แอปเรียกมีตัวกันพัง เปิดปิดได้ทีละอย่างในตั้งค่า */
window.makeExtras = function (c) {
'use strict';
const { store, esc, E } = c, K = 'tarot.v2.extra', PK = 'tarot.v2.people';
const LIST = [['timer', 'จับเวลาที่ตอบแต่ละคน', 'โชว์บนการ์ดว่าคนนี้ใช้ไปกี่นาทีแล้ว'], ['regular', 'จำลูกค้าประจำ + โน้ต', 'บอกว่าเคยดูกี่ครั้ง และจดคำทำนายไว้ได้ เก็บในเครื่องนี้เท่านั้น'], ['eta', 'บอกเวลารอโดยประมาณ', 'คิดจากเวลาที่ตอบจริงของไลฟ์นี้ โชว์ในคิวและบน overlay ชุดใหม่'], ['thx', 'ขอบคุณคนส่งของขวัญบน overlay', 'เด้งบน overlay ชุดใหม่ เฉพาะของขวัญที่นับคิว'], ['tts', 'อ่านคำถามออกเสียง', 'อ่านทุกครั้งที่ขึ้นคนใหม่ ใช้เสียงไทยของเครื่องนี้'], ['swipe', 'ปัดการ์ดแทนกดปุ่ม', 'ปัดขวา = ตอบแล้ว ปัดซ้าย = พักไว้']];
const on = Object.assign({ timer: true, regular: true, eta: false, thx: false, tts: false, swipe: false }, store.get(K, {}));
let ppl = store.get(PK, {}), cur = null, since = Date.now(), thx = null, spoke = null;
const safe = (fn, d) => function () { try { return fn.apply(null, arguments); } catch (e) { return d; } };
const day = t => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
const mm = ms => { const s = Math.max(0, ms / 1000 | 0); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };
const savePpl = () => { const k = Object.keys(ppl); if (k.length > 3000) k.sort((a, b) => (ppl[a].t || 0) - (ppl[b].t || 0)).slice(0, 500).forEach(x => { if (!ppl[x].note) delete ppl[x]; }); store.set(PK, ppl); };
/* เวลาตอบเฉลี่ย (ค่ากลางของ 8 คนล่าสุด) ยังไม่มีข้อมูลใช้ 3 นาที */
function avg() { const L = E.live.log.slice(-9), d = []; for (let i = 1; i < L.length; i++) { const x = L[i].t - L[i - 1].t; if (x > 15e3 && x < 15 * 60e3) d.push(x); } d.sort((a, b) => a - b); return d.length > 1 ? Math.max(.5, d[d.length >> 1] / 60e3) : 3; }
const etaTxt = i => 'รออีกราว ' + Math.max(1, Math.round(i * avg())) + ' นาที';
const X = {
  on, LIST,
  set(k, v) { on[k] = v; store.set(K, on); document.body.classList.toggle('swipe', !!on.swipe); if (k === 'tts') { spoke = null; if (v) X.say('เปิดเสียงอ่านแล้ว'); else if (window.speechSynthesis) speechSynthesis.cancel(); } },
  say: safe(t => { const S = window.speechSynthesis; if (!S) return; S.cancel(); const u = new SpeechSynthesisUtterance(String(t).replace(/[\p{Extended_Pictographic}\ufe0f\u200d]/gu, '').replace(/[\/|]/g, ' ')); u.lang = 'th-TH'; const v = S.getVoices().find(x => /^th/i.test(x.lang)); if (v) u.voice = v; u.rate = .95; S.speak(u); }),
  /* เรียกทุกครั้งที่หน้าจอวาด: รู้ว่าเปลี่ยนคนหรือยัง */
  seen: safe((id, name, q) => { if (id !== cur) { cur = id; since = Date.now(); } const k = id && q ? id + q : null; if (on.tts && k && k !== spoke) X.say(name + ' ถามว่า ' + q); if (k) spoke = k; }),
  row: safe(t => { let h = ''; if (on.timer) h += '<span class="tmw">คนนี้ใช้ไป <b class="tm"></b></span>'; const p = on.regular && ppl[t.uid]; if (p && p.n) h += '<span>เคยดู ' + p.n + ' ครั้ง ล่าสุด ' + day(p.t) + '</span>'; return (h ? '<div class="xt">' + h + '</div>' : '') + (p && p.note ? '<span class="notex">' + esc(p.note) + '</span>' : ''); }, ''),
  tag: safe((t, i) => { const p = on.regular && ppl[t.uid]; return (p && p.n ? '<span class="vis">ครั้งที่ ' + (p.n + 1) + '</span>' : '') + (on.eta && i ? '<span>' + etaTxt(i) + '</span>' : ''); }, ''),
  tick: safe(() => { document.querySelectorAll('.tm').forEach(e => { const d = Date.now() - since; e.textContent = mm(d); e.parentNode.classList.toggle('long', d > 5 * 60e3); }); }),
  done: safe(uid => { if (c.demo()) return; const p = ppl[uid] || (ppl[uid] = { n: 0 }); p.p = p.t; p.n++; p.t = Date.now(); savePpl(); }),
  undo: safe(uid => { const p = ppl[uid]; if (c.demo() || !p || !p.n) return; p.n--; if (p.p) p.t = p.p; if (!p.n && !p.note) delete ppl[uid]; savePpl(); }),
  gift: safe(d => { if (on.thx && d.pkg) thx = { id: Date.now(), name: d.user.name, gift: d.gift, image: c.gurl ? c.gurl(d.gift) : (E.live.gifts[d.gift] || {}).image || '' }; }),
  ov: safe(s => { if (on.eta) s.eta = Math.round(avg() * 10) / 10; if (on.thx && thx && Date.now() - thx.id < 20e3) s.thx = thx; return s; }),
  note: uid => (ppl[uid] && ppl[uid].note) || '',
  setNote: safe((uid, v) => { const p = ppl[uid] || (ppl[uid] = { n: 0, t: Date.now() }); p.note = String(v).slice(0, 600); if (!p.note && !p.n) delete ppl[uid]; savePpl(); }),
  sum: safe(() => { const L = E.live, by = {}, top = Object.values(L.users).filter(u => u.coins > 0).sort((a, b) => b.coins - a.coins).slice(0, 5); L.log.forEach(r => { by[r.pkg] = (by[r.pkg] || 0) + 1; }); return { n: L.log.length, coins: L.coins, avg: avg(), known: L.log.length > 2, by: c.cfg.pkgs.map(p => [p.label, p.color, by[p.id] || 0]), top: top.map(u => [u.name, u.coins]), left: L.line.length + (L.now ? 1 : 0) }; }, null),
  sumHtml() { const s = X.sum(); if (!s) return ''; const m = Math.max(1, ...s.by.map(x => x[2])), t = Math.max(1, ...s.top.map(x => x[1]));
    return '<div class="bigs"><div><b>' + s.n + '</b><span>คำถามที่ตอบ</span></div><div><b>' + s.coins.toLocaleString() + '</b><span>เหรียญ</span></div><div><b>' + (s.known ? Math.round(s.avg * 10) / 10 : '–') + '</b><span>นาทีต่อคน</span></div></div>'
      + '<small>ตอบแยกตามแพ็กเกจ</small>' + s.by.map(x => '<div class="sumb"><span class="cut">' + esc(x[0]) + '</span><b>' + x[2] + '</b><i style="--c:' + esc(x[1]) + ';width:' + x[2] / m * 100 + '%"></i></div>').join('')
      + (s.top.length ? '<small>ส่งของขวัญมากสุด (เหรียญ)</small>' + s.top.map(x => '<div class="sumb"><span class="cut">' + esc(x[0]) + '</span><b>' + x[1] + '</b><i style="--c:var(--gold);width:' + Math.max(1.5, x[1] / t * 100) + '%"></i></div>').join('') : ''); },
  sumText() { const s = X.sum(); return s ? 'สรุปไลฟ์ ' + new Date().toLocaleDateString('th-TH') + '\nตอบ ' + s.n + ' คำถาม ได้ ' + s.coins.toLocaleString() + ' เหรียญ' + (s.left ? '\nค้างในคิว ' + s.left + ' คน' : '') + '\n' + s.by.filter(x => x[2]).map(x => x[0] + ': ' + x[2]).join('\n') : ''; }
};
/* ปัดการ์ด: กดปุ่มเดิมให้แทน จึงใช้กติกาเดิมทุกอย่าง */
let d = null; const card = () => document.querySelector('#p-queue .now[data-k]');
document.addEventListener('pointerdown', e => { if (!on.swipe || e.button) return; const n = card(); if (n && n.contains(e.target)) d = { x: e.clientX, y: e.clientY, n, go: false }; });
document.addEventListener('pointermove', e => { if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (!d.n.isConnected) { d = null; return; } if (!d.go) { if (Math.abs(y) > 14 && Math.abs(y) > Math.abs(x)) { d = null; return; } if (Math.abs(x) < 12) return; d.go = true; } d.n.style.transform = 'translateX(' + x + 'px) rotate(' + x / 26 + 'deg)'; });
const end = e => { if (!d) return; const g = d; d = null; if (!g.go) return; const x = e.clientX - g.x, stop = v => { v.stopPropagation(); v.preventDefault(); }; document.addEventListener('click', stop, true); setTimeout(() => { document.removeEventListener('click', stop, true);
  const b = e.type === 'pointerup' && Math.abs(x) > 96 && g.n.isConnected ? g.n.querySelector(x > 0 ? '[data-a=done],[data-a=bnext]' : '[data-a=hold]') : null; if (b) b.click(); else { g.n.style.transition = 'transform .35s cubic-bezier(.3,1.5,.5,1)'; g.n.style.transform = ''; setTimeout(() => { g.n.style.transition = ''; }, 380); } }, 0); };
document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
document.body.classList.toggle('swipe', !!on.swipe); setInterval(X.tick, 1000);
return X;
};
