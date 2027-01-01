/* เครื่องยนต์คิว — ไม่ยุ่งกับหน้าจอ ทดสอบแยกได้ (tests/engine.test.js)
   1 สิทธิ์ = 1 ตั๋ว (ticket):  wait → line → now → done    (พักได้ที่ hold)
   กติกา: คนที่ขึ้น now แล้วไม่มีใครแซง · ลัดคิว/เหมา ต่อหลัง now · ที่เหลือใครถามก่อนได้ก่อน */
(function (root) {
'use strict';
const MIN = 60e3;
const PALETTE = ['#8fa8ff', '#5fd98a', '#ffc25c', '#f58ad8', '#5cc8f2', '#ff8f6b', '#b79bff'];
const rid = () => Math.random().toString(36).slice(2, 10);

const defaultPkgs = () => ([
  { id: 'jump', kind: 'gift', match: 'Hand Heart', label: 'ลัดคิว เจาะลึก', color: PALETTE[6], jump: true, minutes: 0 },
  { id: 'line', kind: 'text', match: '💚', label: 'โอน LINE', color: PALETTE[1], jump: false, minutes: 0 },
  { id: 'short', kind: 'gift', match: 'Doughnut', label: 'คำถามปกติ ตอบสั้น', color: PALETTE[2], jump: false, minutes: 0 },
  { id: 'yesno', kind: 'gift', match: 'Heart Me', label: 'Yes / No', color: PALETTE[3], jump: false, minutes: 0 },
]);
/* รับแพ็กเกจจากแอปแบบเดิมได้ (ช่องเดียวกัน แค่ยังไม่มี id) */
function fixPkgs(list) {
  if (!Array.isArray(list) || !list.length) return defaultPkgs();
  return list.map((p, i) => Object.assign({ jump: /ลัดคิว/.test(p.label || ''), minutes: 0 }, p, {
    id: p.id || rid(), kind: p.kind || 'gift', match: p.match != null ? p.match : (p.gift || ''), color: p.color || PALETTE[i % PALETTE.length], minutes: +p.minutes || 0 }));
}
const defaultCfg = () => ({ username: '', key: '', pkgs: defaultPkgs(), preWindow: 0, countOthers: false, sound: true, awake: true });
const emptyLive = () => ({ users: {}, chat: [], tickets: {}, line: [], now: null, log: [], gifts: {}, giftLog: [], session: null, coins: 0, seq: 0 });

const CHATTY = /^(ส่ง(แล้ว|ให้|ไป)|โอน(แล้ว|ให้|ไป)|ขอบคุณ|ขอบใจ|สวัสดี|หวัดดี|รอ|555|ฮ่า|โอเค|ok|ค่ะ|คะ|ครับ|จ้า|จ้ะ|น่ารัก|สู้ๆ|เย้|ได้(ค่ะ|ครับ|เลย)|ใช่|ไม่ใช่|เข้าใจ|ตามนั้น|thx|thank)/i;
const QWORDS = /[?？]|ไหม|มั้ย|ม้าย|มั๊ย|ไม๊|มั๋ย|หรือเปล่า|รึเปล่า|หรือป่าว|ป่าว|ยังไง|อย่างไร|เมื่อไหร่|เมื่อไร|กี่|ที่ไหน|อะไร|ใคร|ทำไม|จะได้|จะกลับ|จะมี|จะเป็น|จะรวย|ช่วยดู|ขอดู|ดูให้|ดูดวง|อยากรู้|อยากถาม|เรื่อง|ความรัก|งาน|เงิน|แฟน|คนคุย|คนเก่า|สอบ|โชค|ย้าย|เปลี่ยน|ลาออก|สุขภาพ|ครอบครัว|ปีหน้า|เดือนนี้|\/|\d{1,2}\s*[\/\-.]\s*\d{1,2}/;
const strip = t => String(t || '').replace(/[\p{Extended_Pictographic}\p{P}\p{S}\s\u200d\ufe0f]/gu, '');
const names = m => String(m || '').split(',').map(x => x.trim()).filter(Boolean);
const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

function create(cfg, live, opt) {
  opt = opt || {};
  const clock = opt.now || (() => Date.now());
  const emit = opt.emit || (() => {});
  const E = { cfg, live };
  const L = () => E.live, P = () => E.cfg.pkgs;

  // ---------- แพ็กเกจ ----------
  const OTHER = { id: 'other', kind: 'gift', match: '', label: 'อื่นๆ', color: '#9aa6cf', jump: false, minutes: 0 };
  const pkg = id => P().find(p => p.id === id) || OTHER;
  const giftPkg = g => P().find(p => p.kind === 'gift' && names(p.match).some(x => same(x, g)));
  const textPkg = t => P().find(p => p.kind === 'text' && p.match && t.indexOf(p.match) >= 0);
  const isPrio = t => !!t && (t.front || pkg(t.pkg).jump || pkg(t.pkg).minutes > 0);
  const rank = t => { const i = P().indexOf(pkg(t.pkg)); return i < 0 ? 999 : i; };      // แพ็กลัดคิวที่อยู่บนกว่า ขึ้นก่อน
  const isBuy = t => !!t && pkg(t.pkg).minutes > 0;

  // ---------- ข้อความ ----------
  const core = text => { let t = String(text || ''); for (const p of P()) if (p.kind === 'text' && p.match) t = t.split(p.match).join(''); return strip(t); };
  const isQuestion = text => core(text).length >= 3 && QWORDS.test(text);
  const isTalk = text => { const c = core(text); return c.length < 3 || CHATTY.test(c); };           // คุยเล่น ไม่เอามาเป็นคำถาม
  const msgsOf = uid => L().chat.filter(m => m.uid === uid);
  const T = id => L().tickets[id];
  const openOf = uid => Object.values(L().tickets).filter(t => t.uid === uid && t.st !== 'done' && t.st !== 'cancel').sort((a, b) => a.seq - b.seq);

  function user(raw) {
    const id = String(raw.id);
    const u = L().users[id] || (L().users[id] = { id, name: raw.name || id, avatar: '', coins: 0, gifts: {} });
    if (raw.name) u.name = raw.name;
    if (raw.avatar) u.avatar = raw.avatar;
    return u;
  }
  const useMsg = (m, t, sure) => { m.used = t.id; t.q = { mid: m.id, text: m.text, t: Math.max(m.t0 || m.t, t.after || 0), sure }; };
  const freeMsg = t => { if (!t.q) return; const m = L().chat.find(x => x.id === t.q.mid); if (m && m.used === t.id) m.used = null; };

  // ---------- แถวคิว ----------
  const out = id => { L().line = L().line.filter(x => x !== id); if (L().now === id) L().now = null; };
  function enter(t) {
    out(t.id); t.st = 'line';
    const line = L().line; let i;
    if (t.front) { i = 0; while (i < line.length && T(line[i]).front) i++; }
    else if (isPrio(t)) { i = 0; const r = rank(t); while (i < line.length) { const p = T(line[i]); if (!isPrio(p) || !(p.front || p.moved || rank(p) <= r)) break; i++; } }
    else {
      i = line.length;
      const at = x => (x.q ? x.q.t : x.at);
      while (i > 0) { const p = T(line[i - 1]); if (isPrio(p) || p.moved || at(p) <= at(t)) break; i--; }
    }
    line.splice(i, 0, t.id);
    promote();
  }
  function promote() {
    if (L().now && T(L().now)) return;
    const id = L().line.shift(); if (!id) { L().now = null; return; }
    L().now = id; const t = T(id); t.st = 'now'; t.front = false; t.moved = false;
    emit('now', t);
  }

  // ---------- ให้สิทธิ์ ----------
  function credit(u, p, n, src) {
    const cur = openOf(u.id).find(t => t.pkg === p.id && t.src === src.src && t.st !== 'hold');
    if (cur) { cur.left += n; if (src.gift) cur.gift = src.gift; emit('credit', cur); return cur; }
    const t = { id: rid(), seq: ++L().seq, uid: u.id, pkg: p.id, left: n, st: 'wait', at: clock(), q: null, src: src.src, gift: src.gift || '', slip: !!src.slip,
      after: clock() - Math.max(0, +E.cfg.preWindow || 0) * 1000 };
    L().tickets[t.id] = t;
    emit('credit', t);
    return t;
  }
  const latest = (uid, from, test) => msgsOf(uid).filter(m => !m.used && m.t >= from && test(m.text)).pop();
  function firstQuestion(t) {        // ตอนได้สิทธิ์: ใช้ข้อความที่เพิ่งพิมพ์ (ตามที่ตั้งไว้ ค่าเริ่มต้น = ไม่ย้อนเลย)
    if (+E.cfg.preWindow > 0) {
      const q = latest(t.uid, t.after, isQuestion) || latest(t.uid, t.after, x => !isTalk(x));
      if (q) useMsg(q, t, isQuestion(q.text));
    }
    if (t.q || isBuy(t)) enter(t);
  }

  // ---------- เหตุการณ์จากไลฟ์ ----------
  E.gift = function (raw, name, coins, n, image) {
    if (!(n > 0)) return;
    const u = user(raw), g = L().gifts[name] || (L().gifts[name] = { coins, image: '' });
    g.coins = coins; if (image) g.image = image;
    u.coins += coins * n; u.gifts[name] = (u.gifts[name] || 0) + n; L().coins += coins * n;
    const p = giftPkg(name) || (E.cfg.countOthers ? OTHER : null);
    const rec = { uid: u.id, gift: name, n, coins: coins * n, t: clock(), tid: null };
    L().giftLog.push(rec); if (L().giftLog.length > 1500) L().giftLog.shift();
    emit('gift', { user: u, gift: name, n, coins: coins * n, pkg: p });
    if (!p) return;
    const t = credit(u, p, n, { src: 'gift:' + name, gift: name }); rec.tid = t.id;
    if (t.st === 'wait' && !t.q) firstQuestion(t);
  };

  E.chat = function (raw, text) {
    const u = user(raw), now = clock(), body = String(text || '').trim(); if (!body) return;
    // คนเดิมพิมพ์ซ้ำ → รวมเป็น ×n
    let m = msgsOf(u.id).pop();
    if (m && m.text === body && now - m.t < 10 * MIN) {
      m.n = (m.n || 1) + 1; m.t0 = m.t0 || m.t; m.t = now;
      const k = m.used && T(m.used); if (m.used && !(k && k.q && k.q.mid === m.id && k.st !== 'done' && k.st !== 'cancel') && m.used !== 'session') m.used = null;
      L().chat = L().chat.filter(x => x !== m); L().chat.push(m);
    } else {
      m = { id: rid(), uid: u.id, text: body, t: now, n: 1, used: null };
      L().chat.push(m); if (L().chat.length > 1200) L().chat.shift();
    }
    const q = isQuestion(body), ss = L().session;
    // คนที่กำลังเหมา: ทุกคำถามเข้ารายการของเขา ตอบทีละข้อ
    if (ss && ss.uid === u.id && !textPkg(body)) { if (q && !m.used) { m.used = 'session'; ss.qs.push({ mid: m.id, text: body, t: now }); } return; }
    // 💚 โอน LINE: 1 สิทธิ์ต่อคนจนกว่าจะตอบ
    const p = textPkg(body);
    if (p && !openOf(u.id).some(t => t.pkg === p.id && t.src === 'text')) {
      const t = credit(u, p, 1, { src: 'text', slip: true });
      const pick = q ? m : (latest(u.id, now - 10 * MIN, isQuestion) || (isTalk(body) ? null : m));
      if (pick && !pick.used) { t.after = 0; useMsg(pick, t, isQuestion(pick.text)); enter(t); }
      return;
    }
    if (m.used) return;
    assign(u.id, m, q);
  };
  function assign(uid, m, q) {
    const open = openOf(uid);
    if (q) {
      const h = open.find(t => t.st === 'hold');
      if (h) { useMsg(m, h, true); h.front = true; enter(h); emit('back', h); return; }
      const w = open.filter(t => t.st === 'wait').sort((a, b) => (isPrio(b) - isPrio(a)) || (a.seq - b.seq))[0];
      if (w) { useMsg(m, w, true); enter(w); return; }
      const v = open.find(t => t.q && !t.q.sure);                  // เดิมเป็นข้อความไม่ชัด → เปลี่ยนเป็นคำถามจริง ลำดับเดิม
      if (v) { const t0 = v.q.t; freeMsg(v); useMsg(m, v, true); v.q.t = t0; return; }
      const b = open.find(t => isBuy(t) && !t.q);
      if (b) useMsg(m, b, true);
    } else if (!isTalk(m.text)) {
      const w = open.find(t => t.st === 'wait');
      if (w) { useMsg(m, w, false); enter(w); }
    }
  }

  // ---------- ปุ่มต่างๆ ----------
  E.done = function (id) {
    const t = T(id); if (!t || t.st === 'done' || t.st === 'cancel') return;
    L().log.push({ id: rid(), tid: id, uid: t.uid, pkg: t.pkg, q: t.q, t: clock() }); if (L().log.length > 300) L().log.shift();
    out(id); t.left--; t.moved = false; t.front = false;
    const asked = t.q ? t.q.t : t.at;
    t.q = null;
    if (t.left > 0) {                // ยังเหลือสิทธิ์: ใช้คำถามที่พิมพ์รอไว้ หรือรอข้อใหม่
      t.st = 'wait'; t.at = clock(); t.after = 0;
      const nx = msgsOf(t.uid).find(m => !m.used && (m.t0 || m.t) > asked && isQuestion(m.text));
      if (nx) { useMsg(nx, t, true); enter(t); }
    } else t.st = 'done';
    promote();
  };
  E.undo = function (logId) {        // เลิกทำ: กลับขึ้นมาเป็นคนที่กำลังตอบ
    const i = logId ? L().log.findIndex(x => x.id === logId) : L().log.length - 1; if (i < 0) return;
    const r = L().log.splice(i, 1)[0], t = T(r.tid); if (!t) return;
    freeMsg(t); out(t.id); t.left++; t.q = r.q;
    const m = r.q && L().chat.find(x => x.id === r.q.mid); if (m) m.used = t.id;
    E.toNow(t.id);
  };
  E.cancel = function (id) { const t = T(id); if (!t) return; freeMsg(t); out(id); t.st = 'cancel'; t.q = null; promote(); };
  E.hold = function (id) { const t = T(id); if (!t) return; out(id); t.q = null; t.st = 'hold'; t.at = clock(); t.after = clock(); promote(); };
  E.unhold = function (id) { const t = T(id); if (!t) return; t.front = true; enter(t); };
  E.toNow = function (id) {
    const t = T(id); if (!t || L().now === id) return;
    out(id); const c = T(L().now);
    if (c) { c.st = 'line'; c.front = true; L().line.unshift(c.id); }
    L().now = id; t.st = 'now'; t.front = false; emit('now', t);
  };
  E.move = function (id, d) {
    const a = L().line, i = a.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= a.length) return;
    a.splice(i, 1); a.splice(j, 0, id); T(id).moved = true;
  };
  E.setQ = function (id, mid) {      // เลือกคำถามเอง
    const t = T(id), m = L().chat.find(x => x.id === mid); if (!t || !m) return;
    freeMsg(t); const t0 = t.q && t.q.t; useMsg(m, t, true); if (t0) t.q.t = t0;
    if (t.st === 'hold') { t.front = true; enter(t); } else if (t.st === 'wait') enter(t);
  };
  E.grant = function (mid, pkgId) {  // ปักคอมเมนต์เข้าคิวเอง
    const m = L().chat.find(x => x.id === mid); if (!m) return;
    const u = L().users[m.uid], ss = L().session;
    if (pkgId === 'session') { if (ss && !ss.qs.some(q => q.mid === mid)) { m.used = 'session'; ss.qs.push({ mid, text: m.text, t: clock() }); } return; }
    const old = m.used && T(m.used); if (old && old.q && old.q.mid === mid) old.q = null;
    const t = credit(u, pkg(pkgId), 1, { src: 'manual:' + mid }); t.after = clock(); useMsg(m, t, true); enter(t);
  };
  E.assignGift = function (gift, pkgId) {   // null = ไม่นับ
    for (const p of P()) if (p.kind === 'gift') p.match = names(p.match).filter(x => !same(x, gift)).join(', ');
    const p = pkgId && P().find(x => x.id === pkgId); if (p) p.match = names(p.match).concat(gift).join(', ');
    for (const t of Object.values(L().tickets)) {
      if (t.src !== 'gift:' + gift || t.st === 'done' || t.st === 'cancel' || t.st === 'now') continue;
      if (!p) { E.cancel(t.id); L().giftLog.forEach(r => { if (r.tid === t.id) r.tid = null; }); }
      else if (t.pkg !== p.id) { t.pkg = p.id; if (t.st === 'line' || isBuy(t)) enter(t); }
    }
    if (p) for (const r of L().giftLog) if (r.gift === gift && !r.tid) {          // คนที่ส่งมาแล้วได้สิทธิ์ย้อนหลัง
      const t = credit(L().users[r.uid], p, r.n, { src: 'gift:' + gift, gift }); r.tid = t.id; if (t.st === 'wait' && !t.q) firstQuestion(t);
    }
  };

  // ---------- เหมาไลฟ์ ----------
  E.startBuy = function (id) {
    const t = T(id); if (!t || !isBuy(t) || L().session) return false;
    const ms = pkg(t.pkg).minutes * t.left * MIN, now = clock(), qs = t.q ? [{ mid: t.q.mid, text: t.q.text, t: t.q.t }] : [];
    for (const m of msgsOf(t.uid)) if (!m.used && m.t >= t.at && isQuestion(m.text)) { m.used = 'session'; qs.push({ mid: m.id, text: m.text, t: m.t }); }
    L().session = { uid: t.uid, pkg: t.pkg, start: now, end: now + ms, total: ms, qs, i: 0, focus: 'buy' };
    out(id); t.left = 0; t.st = 'done'; promote(); return true;
  };
  E.buyNext = d => { const s = L().session; if (s) s.i = Math.max(0, Math.min(s.qs.length, s.i + d)); };
  E.buyAdd = min => { const s = L().session; if (s) { s.end += min * MIN; s.total = Math.max(MIN, s.total + min * MIN); s.over = s.end <= clock(); s.soon = false; } };
  E.buyFocus = f => { const s = L().session; if (s) s.focus = f; };
  E.buyEnd = () => { L().session = null; };
  E.buyIsTop = () => { const s = L().session; return !!(s && s.focus === 'buy' && s.i < s.qs.length); };

  // ---------- ข้อมูลสำหรับแสดงผล ----------
  E.card = function (t) {
    const u = L().users[t.uid] || { name: t.uid }, p = pkg(t.pkg), g = t.gift && L().gifts[t.gift];
    return { id: t.id, uid: t.uid, name: u.name, avatar: u.avatar || '', pkg: p.label, color: p.color, jump: !!p.jump, minutes: p.minutes * t.left, left: t.left,
      q: t.q ? t.q.text : '', sure: t.q ? t.q.sure : true, at: t.q ? t.q.t : t.at, slip: t.slip, gift: t.gift, image: g ? g.image : '', st: t.st };
  };
  const by = st => Object.values(L().tickets).filter(t => t.st === st).sort((a, b) => a.at - b.at).map(E.card);
  E.view = function () {
    const s = L().session, su = s && (L().users[s.uid] || { name: s.uid }), sp = s && pkg(s.pkg);
    return {
      now: L().now && T(L().now) ? E.card(T(L().now)) : null,
      line: L().line.map(id => E.card(T(id))), wait: by('wait'), hold: by('hold'),
      buy: s ? { uid: s.uid, name: su.name, avatar: su.avatar || '', pkg: sp.label, color: sp.color, left: s.end - clock(), total: s.total, q: s.qs[s.i] ? s.qs[s.i].text : '', more: Math.max(0, s.qs.length - s.i - 1), nextQ: s.qs.slice(s.i + 1, s.i + 3).map(x => x.text), i: s.i, n: s.qs.length, focus: s.focus, top: E.buyIsTop() } : null,
    };
  };
  Object.assign(E, { pkg, giftPkg, textPkg, isQuestion, isTalk, openOf, msgsOf, ticket: T, isBuy, promote });
  return E;
}
const api = { create, defaultCfg, emptyLive, fixPkgs, names, PALETTE, rid };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Queue = api;
})(typeof window !== 'undefined' ? window : globalThis);
