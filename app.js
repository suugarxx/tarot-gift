(function () {
'use strict';
const VERSION = 'v3.7';
const $ = s => document.querySelector(s);
const store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ago = t => { const s = Math.max(0, (Date.now() - t) / 1000 | 0); return s < 60 ? 'เมื่อกี้' : s < 3600 ? (s / 60 | 0) + ' นาที' : (s / 3600 | 0) + ' ชม.'; };
const mmss = ms => { const n = ms < 0, a = Math.abs(ms) / 1000 | 0; return (n ? '-' : '') + String(a / 60 | 0).padStart(2, '0') + ':' + String(a % 60).padStart(2, '0'); };
const I = {
  queue: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', overlay: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 15h7M7 11h4"/>', settings: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', top: '<path d="M5 4h14M12 20V9M7 13l5-5 5 5"/>', hold: '<path d="M9 5v14M15 5v14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', chev: '<path d="M9 5l7 7-7 7"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', plus: '<path d="M12 5v14M5 12h14"/>'  , note: '<path d="M5 4h14v16H5zM9 9h6M9 13h4"/>', sum: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>', theme: '<path d="M12 3c5 5.6 7 8.6 7 11.5a7 7 0 0 1-14 0C5 11.6 7 8.6 12 3z"/><path d="M12 18a3.5 3.5 0 0 0 3.5-3.5"/>', undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>' };
const ico = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[k] + '</svg>';

// ---------- ข้อมูล ----------
let cfg = Object.assign(Queue.defaultCfg(), store.get('tarot.v2.cfg', {}));
cfg.pkgs = Queue.fixPkgs(cfg.pkgs);
let live = Object.assign(Queue.emptyLive(), store.get('tarot.v2.live', {})), realLive = null;      // realLive = ข้อมูลจริงที่พักไว้ตอนโหมดทดลอง
let tab = 'queue', feed = 'chat', role = store.get('tarotGift.role', null) || (function () { try { return localStorage.getItem('tarotGift.role'); } catch (e) {} })() || 'main';
let conn = { st: 'idle', text: 'ยังไม่ได้เชื่อมต่อ' }, me = null, openGroups = {}, sheetFn = null, sheetEdit = false;
if (role !== 'view') role = 'main';
const E = Queue.create(cfg, live, { emit: onEvent });
const isOn = () => conn.st === 'live' || conn.st === 'connecting';

let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { store.set('tarot.v2.cfg', cfg); if (!demoT) store.set('tarot.v2.live', Object.assign({}, E.live, { chat: E.live.chat.slice(-600) })); }, 400); }
window.addEventListener('pagehide', () => { if (!demoT) store.set('tarot.v2.live', Object.assign({}, E.live, { chat: E.live.chat.slice(-600) })); });
let raf; function soon() { save(); cancelAnimationFrame(raf); raf = requestAnimationFrame(render); push(); }

function onEvent(k, d) {
  if (k === 'gift') { ex('gift', d); if (d.pkg) { ding(); toast(d.user.name + ' ส่ง ' + d.gift + (d.n > 1 ? ' ×' + d.n : '') + ' · ' + d.pkg.label, '', '', null, gUrl(d.gift)); FX.wave(null, .7); } }
  else if (k === 'credit' && d.src === 'text') { ding(); toast(E.live.users[d.uid].name + ' แจ้งโอน LINE · อย่าลืมเช็กสลิป'); }
  else if (k === 'back') { ding(); toast(E.live.users[d.uid].name + ' ส่งคำถามใหม่แล้ว ต่อเป็นคิวถัดไป'); }
}

// ---------- แจ้งเตือน / เสียง / จอไม่ดับ ----------
function toast(text, kind, btn, fn, img) {
  const box = $('#toasts'), d = document.createElement('div'); d.className = 'toast ' + (kind || ''); d.innerHTML = (img ? '<img src="' + esc(img) + '" alt="" referrerpolicy="no-referrer">' : '') + '<span class="grow">' + esc(text) + '</span>';
  if (btn) { const b = document.createElement('button'); b.textContent = btn; b.onclick = () => { d.remove(); fn(); }; d.appendChild(b); }
  while (box.children.length > 1) box.firstChild.remove();
  box.appendChild(d); setTimeout(() => d.remove(), btn ? 6000 : 3000);
}
let ac; const audio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} };
document.addEventListener('pointerdown', audio, { once: true });
function ding(n) { if (!cfg.sound || !ac) return; for (let i = 0; i < (n || 1); i++) [880, 1320].forEach((f, j) => { const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + i * .5 + j * .09; o.frequency.value = f; o.connect(g); g.connect(ac.destination); g.gain.setValueAtTime(.12, s); g.gain.exponentialRampToValueAtTime(.001, s + .35); o.start(s); o.stop(s + .36); }); }
let lock; async function awake() { try { if (cfg.awake && navigator.wakeLock && (isOn() || role === 'view')) lock = await navigator.wakeLock.request('screen'); } catch (e) {} }

// ---------- ต่อไลฟ์ (Euler Stream) ----------
let ws = null, want = false, retry = 0, demoT = null; const dbg = { types: {}, gift: null };
const CLOSE = { 4404: 'ยังไม่ได้ไลฟ์ เริ่มไลฟ์ใน TikTok ก่อนแล้วกดใหม่', 4401: 'API key ไม่ถูกต้อง เช็กในตั้งค่า', 4403: 'API key นี้ไม่มีสิทธิ์', 4429: 'เชื่อมต่อพร้อมกันเกินโควตา ปิดเครื่องอื่นก่อน', 4005: 'ไลฟ์จบแล้ว', 4400: 'ชื่อ TikTok ไม่ถูกต้อง' };
function setConn(st, text) { conn = { st, text }; render(); push(); if (sheetFn && !sheetEdit) drawSheet(); }
function connect(force) {
  const u = String(cfg.username || '').trim().replace(/^@/, ''); cfg.username = u;
  if (!u) { toast('ใส่ชื่อ TikTok ก่อน', 'bad'); return; }
  if (!cfg.key) { toast('ยังไม่ได้ใส่ Euler API key', 'bad'); go('settings'); return; }
  if (force !== true && otherOn()) return sheet(() => head('มีอีกเครื่องต่อไลฟ์อยู่แล้ว', 'คิวทั้งหมดอยู่ที่เครื่องนั้น') + '<button class="do opt" data-a="view">' + ico('queue') + '<span class="grow">ดูคิวจากเครื่องนั้น<br><small>เห็นชื่อ ของขวัญ และคำถามเหมือนกัน กดตอบแล้วได้</small></span></button><button class="do opt" data-a="connect2">' + ico('chat') + '<span class="grow">ย้ายมาต่อไลฟ์ที่เครื่องนี้แทน<br><small>เริ่มคิวใหม่ คิวที่ค้างอยู่ไม่ย้ายมาด้วย</small></span></button>');
  halt(); want = true; retry = 0; store.set('tarot.v2.on', { t: Date.now() }); save(); cloudSave(); openWs();
}
function openWs() {
  setConn('connecting', 'กำลังเชื่อมต่อ…');
  const s = ws = new WebSocket('wss://ws.eulerstream.com?uniqueId=' + encodeURIComponent('@' + cfg.username) + '&apiKey=' + encodeURIComponent(cfg.key) + '&features.schemaVersion=v2&features.bundleEvents=true');
  s.onopen = () => { if (ws !== s) return; retry = 0; store.set('tarot.v2.on', { t: Date.now() }); setConn('live', 'กำลังไลฟ์'); awake(); };
  s.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } for (const x of (m.messages || [m])) incoming(x); soon(); };
  s.onclose = e => {
    if (ws !== s) return; ws = null; if (!want) return;
    if (CLOSE[e.code]) { want = false; if (e.code !== 4429) store.del('tarot.v2.on'); setConn(e.code === 4005 ? 'idle' : 'error', CLOSE[e.code]); return; }
    if (retry++ < 8) { setConn('connecting', 'หลุด กำลังต่อใหม่…'); setTimeout(() => { if (want && !ws) openWs(); }, Math.min(15000, 1500 * retry)); }
    else { want = false; setConn('error', 'เชื่อมต่อไม่ได้ (รหัส ' + e.code + ')'); }
  };
}
function halt() { want = false; if (ws) { const s = ws; ws = null; s.close(); } streaks.clear(); if (demoT) endDemo(); }
function resume() { const v = store.get('tarot.v2.on'); if (role === 'main' && v && Date.now() - v.t < 8 * 3600e3 && !ws && !demoT && cfg.key && cfg.username) { want = true; retry = 0; openWs(); } }
const http = x => typeof x === 'string' && /^https?:/.test(x);
const imgOf = v => { if (!v) return ''; if (typeof v === 'string') return http(v) ? v : ''; const u = (v.url || v.urlList || v.url_list || []); const f = Array.isArray(u) ? u.find(http) : (http(u) ? u : ''); if (f) return f; const id = v.mUri || v.uri; return id ? 'https://p16-webcast.tiktokcdn.com/img/maliva/' + id + '~tplv-obj.png' : ''; };
const giftImg = o => { for (const k of ['giftImage', 'image', 'icon', 'previewImage', 'giftPictureUrl']) { const u = imgOf(o && o[k]); if (u) return u; } return ''; };
const person = (u) => { u = u || {}; const id = u.uniqueId || u.displayId || u.userId || u.id || 'unknown'; const pic = v => (v && (v.url || v.urlList) || []).find ? (v && (v.url || v.urlList) || []).find(http) : ''; return { id, name: u.nickname || id, avatar: pic(u.profilePicture) || pic(u.avatarThumb) || '' }; };
const streaks = new Map(), seen = new Set();
function dupe(d) { const id = (d.common && d.common.msgId) || d.msgId; if (!id) return false; const k = String(id); if (seen.has(k)) return true; seen.add(k); if (seen.size > 3000) seen.delete(seen.values().next().value); return false; }
function incoming(x) {
  const t = String(x.type || x.event || ''), d = x.data || x; dbg.types[t] = (dbg.types[t] || 0) + 1;
  if (/gift/i.test(t) && !/broadcast|panel|prompt|restriction|gallery/i.test(t)) {
    dbg.gift = d; const g = d.giftDetails || d.gift || {}, name = g.giftName || g.name || d.giftName || 'Gift#' + d.giftId, coins = g.diamondCount || d.diamondCount || 0;
    const rep = d.repeatCount || d.comboCount || 1, who = person(d.user), im = giftImg(g) || giftImg(d); let n = rep;
    if (g.combo === true || g.giftType === 1 || g.type === 1) { const k = who.id + '|' + d.giftId + '|' + (d.groupId || ''), last = streaks.get(k) || 0; streaks.set(k, rep); n = rep >= last ? rep - last : rep; if (d.repeatEnd) streaks.delete(k); }
    else if (dupe(d)) return;
    E.gift(who, name, coins, n, im);
  } else if (/chat|comment/i.test(t)) { if (!dupe(d)) E.chat(person(d.user), d.comment != null ? d.comment : d.content || ''); }
}

// ---------- โหมดทดลอง: ใช้ข้อมูลแยก ไม่ปนกับไลฟ์จริง ----------
function startDemo() {
  halt(); realLive = E.live; E.live = Queue.emptyLive(); setConn('live', 'โหมดทดลอง');
  const Ppl = ['มิ้นท์', 'บอส', 'ฟ้าใส', 'นุ่น', 'ต้นกล้า', 'จ๋า', 'พลอย', 'เบส'], Q = ['เขาจะกลับมาไหมคะ', 'งานใหม่จะได้ไหม', 'เดือนนี้การเงินเป็นยังไงบ้าง', 'คนคุยจริงใจไหม', 'ย้ายงานปีหน้าดีไหมคะ', 'จะสอบติดไหม'], G = [['Heart Me', 1], ['Heart Me', 1], ['Doughnut', 30], ['Rose', 1], ['Hand Heart', 100]];
  let i = 0; const pick = a => a[Math.random() * a.length | 0], who = n => ({ id: 'demo_' + n, name: Ppl[n % Ppl.length] });
  const step = () => { const p = who(i++ % Ppl.length), r = Math.random(); if (r < .2) E.chat(p, '💚 ' + p.name + '/' + pick(Q)); else if (r < .85) { const g = pick(G); E.gift(p, g[0], g[1], 1, ''); if (Math.random() < .8) E.chat(p, p.name + '/' + pick(Q)); } else E.chat(p, pick(['สวัสดีค่ะ', 'ขอดูฟรีได้ไหม', 'น่ารักมากค่ะ'])); soon(); };
  demoT = setInterval(step, 4000); step(); step(); step(); step(); go('queue');
}
function endDemo() { clearInterval(demoT); demoT = null; if (realLive) E.live = realLive; realLive = null; }

// ---------- บัญชี + คลาวด์ ----------
const sb = window.supabase && window.SUPABASE_URL ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY) : null;
const OVDEF = { tpl: 'navy', now: true, next: true, menu: true, how: true, nextCount: 4, align: 'top', call: 'ถึงคิวแล้ว', howText: 'ส่งของขวัญ แล้วพิมพ์คำถามในแชทได้เลย' };
let ov = Object.assign({}, OVDEF, store.get('tarot.v2.ov', {})), ovToken = null, cloudReady = false, cloudT, ovT, ovTest = 0;
async function cloudLoad() {
  const r = await sb.from('tarot_settings').select('*').eq('user_id', me.id).maybeSingle();
  if (r.error) toast('โหลดการตั้งค่าไม่ได้ ' + r.error.message, 'bad');
  else { const d = r.data; if (d) { if (d.euler_key) cfg.key = d.euler_key; if (d.tiers && d.tiers.length) cfg.pkgs = Queue.fixPkgs(d.tiers); if (d.username) cfg.username = d.username; cfg.countOthers = !!d.count_others; cfg.preWindow = d.pre_window || 0; } cloudReady = true; }
  let o = await sb.from('overlay_feed').select('token,config').eq('user_id', me.id).maybeSingle();
  if (!o.error && !o.data) o = await sb.from('overlay_feed').insert({ user_id: me.id, config: ov }).select('token,config').single();
  if (o.data) { ovToken = o.data.token; ov = Object.assign({}, OVDEF, o.data.config); store.set('tarot.v2.ov', ov); }
  soon(); if (tab === 'settings' || tab === 'overlay') page(); resume();
}
function cloudSave() { save(); if (!sb || !me || !cloudReady) return; clearTimeout(cloudT); cloudT = setTimeout(async () => { const r = await sb.from('tarot_settings').upsert({ user_id: me.id, euler_key: cfg.key || null, tiers: cfg.pkgs, count_others: !!cfg.countOthers, pre_window: +cfg.preWindow || 0, username: cfg.username || null, updated_at: new Date().toISOString() }); if (r.error) toast('บันทึกไม่สำเร็จ ' + r.error.message, 'bad'); }, 700); }
function menuItems() { return cfg.pkgs.filter(p => !p.hideMenu && p.match).map(p => { if (p.kind === 'text') return { text: p.match, label: p.label }; const g = Queue.names(p.match)[0], s = E.live.gifts[g]; if (s && s.image) p.image = s.image; return { gift: g, label: p.label, image: p.image || gLocal(g) }; }); }
function ovState() {
  const v = E.view(), s = c => ({ id: c.id, name: c.name, avatar: c.avatar, pkg: c.pkg, color: c.color });
  let now = v.now && s(v.now); if (v.buy && v.buy.top) now = { id: 'buy' + v.buy.uid, name: v.buy.name, avatar: v.buy.avatar, pkg: v.buy.pkg, color: v.buy.color };
  const o = { now, next: (v.buy && v.buy.top && v.now ? [v.now] : []).concat(v.line).slice(0, 5).map(s), total: v.line.length + (v.buy && v.buy.top && v.now ? 1 : 0), menu: menuItems(), buy: v.buy ? { name: v.buy.name, avatar: v.buy.avatar, end: E.live.session.end } : null, test: ovTest || undefined };
  ex('ov', o); return o;
}
let ovLast = '', ovUsed = false;
function pushOv() {                    // ส่งไปหน้า overlay เฉพาะตอนเครื่องนี้เป็นเครื่องหลักที่ใช้งานอยู่
  if (isOn() || ovTest) ovUsed = true;
  if (!sb || !me || !ovToken || role !== 'main' || !ovUsed) return;
  clearTimeout(ovT); ovT = setTimeout(async () => { const st = ovState(), k = JSON.stringify(st); if (k === ovLast) return; ovLast = k; const r = await sb.from('overlay_feed').update({ state: st, updated_at: new Date().toISOString() }).eq('user_id', me.id); if (r.error) ovLast = ''; }, 500);
}
let ovcT; function saveOv() { store.set('tarot.v2.ov', ov); preview(); if (sb && me && ovToken) { clearTimeout(ovcT); ovcT = setTimeout(() => sb.from('overlay_feed').update({ config: ov }).eq('user_id', me.id).then(r => { if (r.error) toast('บันทึก overlay ไม่สำเร็จ', 'bad'); }), 500); } }
function loginArt() { const f = $('#loginForm'); let d = f.querySelector('.scene'); if (!window.SCENE) return; if (!d) { d = document.createElement('div'); d.className = 'scene'; f.prepend(d); } d.innerHTML = SCENE.scene(look.bg, 'l'); }
function setMe(u) {
  const was = me && me.id; me = u || null; $('#login').hidden = !sb || !!me;
  if (me && me.id !== was) { cloudLoad(); join(); if (!store.get('tarot.v2.help')) { store.set('tarot.v2.help', 1); help(); } } else if (!me) leave();
  render();
}
const lg = (t, ok) => { $('#loginMsg').textContent = t; $('#loginMsg').style.color = ok ? 'var(--ok)' : 'var(--red)'; };
const thErr = m => /Invalid login/i.test(m) ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' : /not confirmed/i.test(m) ? 'ยังไม่ได้ยืนยันอีเมล เช็กกล่องจดหมาย' : /already registered/i.test(m) ? 'อีเมลนี้สมัครแล้ว กดเข้าสู่ระบบได้เลย' : /fetch|load failed/i.test(m) ? 'ต่อเซิร์ฟเวอร์ไม่ได้ เช็กอินเทอร์เน็ต' : m;
$('#loginForm').addEventListener('submit', async e => { e.preventDefault(); lg('กำลังเข้าสู่ระบบ…', 1); const r = await sb.auth.signInWithPassword({ email: $('#lgEmail').value.trim(), password: $('#lgPass').value }); if (r.error) return lg(thErr(r.error.message)); lg(''); setMe(r.data.user); });
$('#lgUp').onclick = async () => { const email = $('#lgEmail').value.trim(), password = $('#lgPass').value; if (!email || password.length < 6) return lg('ใส่อีเมล และรหัสผ่านอย่างน้อย 6 ตัว'); lg('กำลังสมัคร…', 1); const r = await sb.auth.signUp({ email, password }); if (r.error) return lg(thErr(r.error.message)); if (r.data.session) { lg(''); setMe(r.data.user); } else lg('สมัครแล้ว เปิดอีเมลเพื่อยืนยัน แล้วกลับมาเข้าสู่ระบบ', 1); };

// ---------- 2 จอ ----------
let room = null, roomSt = 'off', pushT, snap = null, viewer = 0, warned = 0; let DEV = Math.random().toString(36).slice(2, 8); try { DEV = sessionStorage.getItem('tarot.dev') || DEV; sessionStorage.setItem('tarot.dev', DEV); } catch (e) {}      // รีเฟรชแล้วยังเป็นเครื่องเดิม
const send = (event, payload) => { if (room && roomSt === 'SUBSCRIBED') room.send({ type: 'broadcast', event, payload }); };
const giftFeed = () => E.live.giftLog.slice(-10).reverse().map(r => { const u = E.live.users[r.uid] || { name: r.uid }, p = E.giftPkg(r.gift); return { k: r.t + '|' + r.uid + '|' + r.gift, t: r.t, name: u.name, gift: r.gift, n: r.n, image: gUrl(r.gift), pkg: p ? p.label : '' }; });
// อีกเครื่องที่กำลังต่อไลฟ์อยู่ (บัญชีเดียวกัน)
let other = null; const busy = c => c && (c.st === 'live' || c.st === 'connecting'), otherOn = () => !!(other && busy(other.conn) && Date.now() - other.at < 25000);
// จอหมอดูฟังเครื่องที่ต่อไลฟ์อยู่เท่านั้น เครื่องว่างที่เปิดเว็บทิ้งไว้ต้องไม่มาทับคิว
function takeSnap(p) {
  if (snap && snap.dev !== p.dev && Date.now() - snap.at < (busy(snap.conn) && !busy(p.conn) ? 600000 : 25000) && (busy(snap.conn) || !busy(p.conn))) return;
  const old = snap && snap.dev === p.dev && snap.v && snap.v.gifts; snap = p; snap.at = Date.now(); stage();
  if (!old || !p.v.gifts) return; const last = old.length ? old[0].t : 0, seenK = {}; old.forEach(g => { seenK[g.k] = 1; });
  const fresh = p.v.gifts.filter(g => g.pkg && g.t >= last && !seenK[g.k]); if (!fresh.length) return;
  const g = fresh[0], sum = fresh.filter(x => x.name === g.name && x.gift === g.gift).reduce((a, x) => a + x.n, 0); ding(); toast(g.name + ' ส่ง ' + g.gift + (sum > 1 ? ' ×' + sum : '') + ' · ' + g.pkg, '', '', null, g.image); FX.wave(null, .7);
}
function push(now) { pushOv(); if (role !== 'main') return; clearTimeout(pushT); pushT = setTimeout(() => { const v = E.view(); v.total = v.line.length; v.line = v.line.slice(0, 6); v.waitN = v.wait.length; v.wait = v.wait.slice(-10).reverse().map(c => ({ name: c.name, avatar: c.avatar, pkg: c.pkg, color: c.color, gift: c.gift, image: c.image, left: c.left })); delete v.hold; v.gifts = giftFeed(); send('v2snap', { dev: DEV, conn, v }); }, now ? 0 : 250); }
async function join() {
  leave(); try { await sb.realtime.setAuth(); } catch (e) {}
  if (!me) return;
  room = sb.channel('room:' + me.id, { config: { private: true, broadcast: { self: false } } });
  room.on('broadcast', { event: 'v2snap' }, m => { if (role === 'view') return takeSnap(m.payload); if (m.payload.dev !== DEV && busy(m.payload.conn)) { const was = otherOn(); other = { at: Date.now(), conn: m.payload.conn }; if (!was && !isOn()) render(); } if (m.payload.dev !== DEV && isOn() && m.payload.conn.st === 'live' && Date.now() - warned > 60000) { warned = Date.now(); toast('มีอีกเครื่องต่อไลฟ์เป็นเบื้องหลังอยู่ด้วย ให้เหลือเครื่องเดียว', 'bad'); } });
  room.on('broadcast', { event: 'v2hello' }, () => { if (role === 'main') { viewer = Date.now(); push(true); } });
  room.on('broadcast', { event: 'v2act' }, m => { if (role !== 'main') return; if (m.payload.k === 'done') act('done', m.payload.id, true); else if (m.payload.k === 'next') { E.buyNext(1); soon(); } });
  room.subscribe(st => { roomSt = st; if (st === 'SUBSCRIBED') { if (role === 'view' || !isOn()) send('v2hello', {}); if (role !== 'view') push(true); } if (role === 'view') stage(); });
}
function leave() { if (room) sb.removeChannel(room); room = null; roomSt = 'off'; }
setInterval(() => { if (role === 'view') { if (!snap || Date.now() - snap.at > 25000) { send('v2hello', {}); stage(); } } else { push(); if (!isOn() && other && !otherOn()) { other = null; render(); } } }, 8000);
function setRole(r) { role = r; document.body.dataset.role = r; same.stage = ''; try { localStorage.setItem('tarotGift.role', r); } catch (e) {} $('#stage').hidden = r !== 'view'; if (r === 'view') { halt(); stage(); send('v2hello', {}); awake(); } else { render(); resume(); push(true); } }

// ---------- หน้าตา: พื้นหลัง + การเคลื่อนไหว (เก็บเฉพาะเครื่องนี้) ----------
const THEMES = [['silk', 'ผ้าไหม', '#5a1024', '#f3bd67', 4, '#4a0d1d'], ['sky', 'ฟ้าเย็น', '#ffd9c4', '#c2412d', 9, '#2b2750'], ['water', 'ผิวน้ำ', '#0c525a', '#86ead6', 7, '#053c40'], ['petal', 'กลีบดอกไม้', '#ffe3e8', '#bd2a54', 12, '#fbe3e3'], ['star', 'แผนที่ดาว', '#13232f', '#d9ab5c', 1, '#0a1218'], ['candle', 'แสงเทียน', '#fddfa8', '#9c3d0c', 4, '#30130a'], ['pearl', 'ซาตินมุก', '#efe2f6', '#4b46a8', 11, '#e9e5f1'], ['ink', 'หมึก', '#f3f1ea', '#c8281e', 0, '#efeeea']];
let look = Object.assign({ bg: 'silk', move: true }, store.get('tarot.v2.look', {}));
function applyLook() { document.documentElement.classList.toggle('still', !look.move); if (!THEMES.some(t => t[0] === look.bg)) look.bg = 'silk'; document.documentElement.dataset.bg = look.bg; if (window.BG) BG.set(look.bg, look.move); const m = $('meta[name=theme-color]'); if (m) m.content = THEMES.find(t => t[0] === look.bg)[5]; }
applyLook();
const FX = window.makeFX ? makeFX(look) : { on: () => false, wave() {}, burst() {}, swap(box, html) { box.innerHTML = html; }, theme(el, fn) { fn(); } };
const EX = window.makeExtras ? makeExtras({ store, esc, E, cfg, demo: () => !!demoT, gurl: n => gUrl(n) }) : null;
const ex = (k, a, b) => (EX && EX[k] ? EX[k](a, b) || '' : '');
const ex2 = (k, ...a) => { if (EX) EX[k](...a); };
const scene = cls => (window.SCENE ? '<div class="scene' + (cls || '') + '">' + SCENE.scene(look.bg) + '</div>' : ''), HAS = () => (window.SCENE ? ' has' : '');
const mini = (k, sh) => (window.SCENE && sh !== 'r' ? '<img class="sc" alt="" src="tex/' + k + '-a.jpg">' : '');
const themePick = () => '<div class="bgs">' + THEMES.map(t => '<button data-a="bg" data-v="' + t[0] + '" class="' + (look.bg === t[0] ? 'on' : '') + '" aria-pressed="' + (look.bg === t[0]) + '"><i style="background-image:url(tex/' + t[0] + '-s.jpg);--tp:' + t[2] + ';--ta:' + t[3] + ';--tr:' + t[4] + 'px">' + mini(t[0]) + '</i>' + t[1] + '</button>').join('') + '</div>';
const same = {}; const redraw = (key, html, fn) => { const k = html.replace(/scaleX\([^)]*\)/g, '').replace(/(data-end="\d+"[^>]*>)[^<]*/g, '$1').replace(/data-end="(\d+)"/g, (_, x) => Math.round(x / 4000)); if (same[key] === k) return; same[key] = k; fn(); };

// ---------- ชิ้นส่วนหน้าจอ ----------
const av = p => { const c = esc(Array.from(String(p.name || '?').trim().replace(/^[เแโใไ]+(?=.)/, ''))[0] || '?'); return p.avatar ? '<img class="av" src="' + esc(p.avatar) + '" alt="" referrerpolicy="no-referrer" data-c="' + c + '">' : '<span class="av">' + c + '</span>'; };
document.addEventListener('error', e => { const el = e.target; if (el.tagName === 'IMG' && el.dataset.c) { const d = document.createElement('span'); d.className = 'av'; d.textContent = el.dataset.c; el.replaceWith(d); } }, true);
// รูปของขวัญ: ใช้รูปที่ TikTok ส่งมาก่อน ถ้ายังไม่เคยได้ใช้รูปที่เก็บไว้ในแอป แล้วค่อยเป็นไอคอนวาด
const GPIC = { 'heart me': 'heart-me', doughnut: 'doughnut', 'hand heart': 'hand-heart', 'hand hearts': 'hand-heart', 'glitter bow': 'glitter-bow', 'relaxed goose': 'relaxed-goose', rose: 'rose' };
const GCAT = {}; (window.GIFTCAT || []).forEach(g => { GCAT[g[1].toLowerCase()] = g; });
const gFile = id => (window.GIFTDATA && GIFTDATA[id]) || new URL('gifts/i/' + id + '.webp', location.href).href;      // GIFTDATA มีเฉพาะหน้าตัวอย่าง
const gLocal = n => { const x = String(n || '').trim().toLowerCase(), k = GPIC[x], g = GCAT[x]; return k ? new URL('gifts/' + k + '.webp', location.href).href : g ? gFile(g[0]) : ''; };
const gUrl = (n, im) => im || (E.live.gifts[n] || {}).image || (cfg.pkgs.find(p => p.image && Queue.names(p.match)[0] === n) || {}).image || gLocal(n);
const gDraw = n => (window.SCENE ? SCENE.gift(n, 'var(--acc)', 'var(--paper2)') : '');
const gImg = (n, im, cls) => { const u = gUrl(n, im); return u ? '<img class="' + (cls || 'gi') + '" src="' + esc(u) + '" data-g="' + esc(n) + '" alt="' + esc(n) + '" referrerpolicy="no-referrer">' : gDraw(n); };
document.addEventListener('error', e => { const el = e.target; if (el.tagName !== 'IMG' || !el.dataset.g) return; const l = gLocal(el.dataset.g); if (l && el.src !== l) el.src = l; else { const d = document.createElement('span'); d.innerHTML = gDraw(el.dataset.g); el.replaceWith(d.firstChild || d); } }, true);
const pkGift = p => (!p ? '' : p.kind === 'text' ? '<em class="gi">' + esc(p.match) + '</em>' : gImg(Queue.names(p.match)[0] || '', ''));
const pk = c => { const p = cfg.pkgs.find(x => c.pkg === x.label || String(c.pkg).indexOf(x.label + ' ข้อ ') === 0); return '<span class="pk">' + (c.gift ? gImg(c.gift, c.image) : pkGift(p) || '<i class="tag" style="background:' + esc(c.color) + '"></i>') + esc(c.pkg) + (c.left > 1 && !c.minutes ? ' ×' + c.left : '') + '</span>'; };
const slip = c => c.slip ? '<span class="slip">เช็กสลิป</span>' : '';
const NAV = [['queue', 'คิว'], ['chat', 'แชท'], ['overlay', 'Overlay'], ['settings', 'ตั้งค่า']];

function render() {
  const v = E.view(), n = v.line.length + (v.now ? 1 : 0);
  document.body.dataset.tab = tab;
  const name = cfg.username ? '@' + cfg.username : 'คิวดูดวง', cls = conn.st;
  $('#chip').className = cls; $('#chip').innerHTML = '<span class="dot"></span><span class="cut"><b style="font-weight:500">' + esc(name) + '</b> <small>' + esc(conn.text) + '</small></span>';
  $('#acName').textContent = name; $('#acState').textContent = conn.text;
  $('#sideLive').innerHTML = isOn() ? '<button class="btn line" data-a="stop">' + (demoT ? 'จบโหมดทดลอง' : 'หยุดเชื่อมต่อ') + '</button>' : '<button class="btn pri" data-a="live">เชื่อมต่อไลฟ์</button>';
  const nav = NAV.map(x => '<button data-a="go" data-v="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '"' + (tab === x[0] ? ' aria-current="page"' : '') + '>' + ico(x[0]) + '<span>' + x[1] + '</span>' + (x[0] === 'queue' && n ? '<span class="badge">' + n + '</span>' : '') + '</button>').join('');
  const at = NAV.findIndex(x => x[0] === tab); $('#navs').style.setProperty('--i', at);
  redraw('nav', nav, () => { $('#navs').innerHTML = nav + '<button data-a="themes">' + ico('theme') + '<span>ธีม</span></button><button data-a="help"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.6M12 16.6v.1"/></svg><span>วิธีใช้</span></button>'; });
  let bn = $('.nav'); if (!bn) { bn = document.createElement('nav'); bn.className = 'nav'; $('#app').appendChild(bn); } bn.style.setProperty('--i', at); if (bn.dataset.h !== nav) { bn.dataset.h = nav; bn.innerHTML = nav; }
  const all = (v.now ? [v.now] : []).concat(v.line);
  $('#sidePk').innerHTML = '<p>แพ็กเกจที่รออยู่</p>' + cfg.pkgs.map(p => '<div>' + pkGift(p) + '<span class="cut">' + esc(p.label) + '</span><span>' + (all.filter(c => c.pkg === p.label).length || '') + '</span></div>').join('');
  { const c = v.buy && v.buy.top ? { id: 'buy' + v.buy.i, name: v.buy.name, q: v.buy.q } : v.now; if (role === 'main') ex2('seen', c ? c.id : null, c && c.name, c && c.q); }
  queue(v); feedList(); if (sheetFn && !sheetEdit) drawSheet();
}
function queue(v) {
  let h = '';
  if (!isOn() && otherOn()) h += '<div class="card vw"><b>มีเครื่องอื่นต่อไลฟ์อยู่แล้ว</b><p class="mut">ดูคิวจากเครื่องนั้นที่จอนี้ได้เลย เห็นชื่อ ของขวัญ และคำถามครบ</p><button class="btn pri" data-a="view">ดูคิวที่เครื่องนี้</button></div>';
  if (!isOn()) h += '<div class="card" style="margin-bottom:16px"><label class="lb" for="un">ชื่อ TikTok ที่จะไลฟ์</label><div class="row"><input type="text" id="un" data-c="username" value="' + esc(cfg.username) + '" placeholder="เช่น tarot.diary19" autocapitalize="off" autocorrect="off" spellcheck="false"><button class="btn pri" data-a="connect" style="flex:none">เชื่อมต่อ</button></div>' + (conn.st === 'error' ? '<p style="color:var(--red);margin-top:10px">' + esc(conn.text) + '</p>' : '<p class="mut" style="margin-top:10px;font-size:15px">เริ่มไลฟ์ใน TikTok ก่อน แล้วกดเชื่อมต่อ</p>') + (sb && me && !otherOn() ? '<button class="btn text" data-a="view" style="margin-top:4px">เป็นหมอดู? ใช้เครื่องนี้ดูคิวอย่างเดียว</button>' : '') + '</div>';
  const b = v.buy;
  if (b) {
    h += '<div class="buy"><i class="tb" style="transform:scaleX(' + Math.max(0, Math.min(1, b.left / b.total)).toFixed(3) + ')"></i><div class="row">' + av(b) + '<div class="grow"><b class="cut" style="display:block;font-weight:500">' + esc(b.name) + '</b><small>' + esc(b.pkg) + '</small></div><span class="cd" data-end="' + E.live.session.end + '" data-tt="' + b.total + '">' + mmss(b.left) + '</span><button class="ic" data-a="buymenu" aria-label="จัดการเวลา">' + ico('more') + '</button></div>'
      + '<div class="seg"><button data-a="focus" data-v="buy" class="' + (b.focus === 'buy' ? 'on' : '') + '">ตอบเหมาก่อน' + (b.n - b.i ? ' (' + (b.n - b.i) + ')' : '') + '</button><button data-a="focus" data-v="queue" class="' + (b.focus === 'queue' ? 'on' : '') + '">ตอบคิวปกติก่อน</button></div>'
      + (b.top ? '' : '<small>' + (b.q ? 'มีคำถามรออยู่ ' + (b.n - b.i) + ' ข้อ' : 'ยังไม่มีคำถามใหม่ ตอบคิวปกติไปก่อนได้') + '</small>') + '</div>';
  }
  if (b && b.top) h += '<div class="now" data-k="buy' + b.i + '"><small>คำถามเหมาไลฟ์ ข้อ ' + (b.i + 1) + (b.more ? ' · รออีก ' + b.more : '') + '</small><div class="qq">' + esc(b.q) + '</div><div class="acts"><button class="btn pri" data-a="bnext">ตอบแล้ว ข้อถัดไป</button>' + (b.i ? '<button class="btn line" data-a="bprev">ย้อน</button>' : '') + '</div></div>' + (v.now ? '<div class="h"><span>คิวปกติที่รออยู่</span></div><div class="list">' + item(v.now, 0) + '</div>' : '');
  else if (v.now) {
    const c = v.now, buy = c.minutes > 0;
    h += '<div class="now' + HAS() + '" data-k="' + c.id + '">' + scene() + '<div class="row"><button data-a="open" data-id="' + c.id + '" class="row grow">' + av(c) + '<span class="grow"><span class="nm cut" style="display:block">' + esc(c.name) + '</span>' + pk(c) + ' ' + slip(c) + '</span></button>' + (c.gift ? gImg(c.gift, c.image, 'gimg') : '') + '</div>'
      + '<div class="qq">' + (c.q ? esc(c.q) : '<span class="mut">' + (buy ? 'เหมาไลฟ์ ' + c.minutes + ' นาที' : 'ยังไม่ได้พิมพ์คำถาม') + '</span>') + '</div>' + (c.q && !c.sure ? '<small class="note">ยังไม่ชัดว่าเป็นคำถาม ถ้าเขาพิมพ์มาใหม่จะเปลี่ยนให้เอง</small>' : '')
      + ex('row', c) + '<div class="acts"' + '>' + (buy ? '<button class="btn pri" data-a="startbuy" data-id="' + c.id + '">เริ่มจับเวลา ' + c.minutes + ' นาที</button>' : '<button class="btn pri" data-a="done" data-id="' + c.id + '">ตอบแล้ว</button>') + '<button class="btn line" data-a="hold" data-id="' + c.id + '">พักไว้</button><button class="btn line" data-a="open" data-id="' + c.id + '" aria-label="ตัวเลือกเพิ่มเติม" style="padding:0 14px">' + ico('more') + '</button></div></div>';
  } else h += '<div class="now empty' + HAS() + '">' + (scene() || '<div class="deck" aria-hidden="true"><i></i><i></i><i></i></div>') + '<h2>' + (isOn() ? 'ยังไม่มีคิว' : 'พร้อมเริ่มไลฟ์') + '</h2>' + (isOn() ? 'พอมีคนส่งของขวัญและพิมพ์คำถาม จะขึ้นตรงนี้' : 'คิวจะขึ้นตรงนี้หลังเชื่อมต่อ') + '</div>';
  if (v.line.length) h += '<div class="h"><span>ถัดไป</span><span>' + v.line.length + ' คน</span></div><div class="list">' + v.line.map((c, i) => item(c, i + 1)).join('') + '</div>';
  h += group('wait', 'รอพิมพ์คำถาม', v.wait) + group('hold', 'พักไว้ รอคำถามใหม่', v.hold);
  const a = document.activeElement, keep = a && a.id === 'un' ? [a.selectionStart, a.value] : null;
  let hit = false; redraw('queue', h, () => { hit = true; FX.swap($('#p-queue'), h); ex('tick'); }); if (hit && keep) { const u = $('#un'); if (u) { u.value = keep[1]; u.focus(); u.setSelectionRange(keep[0], keep[0]); } }
}
const item = (c, i) => '<button class="it" style="--pc:' + esc(c.color) + '" data-a="open" data-id="' + c.id + '">' + (i ? '<span class="no">' + i + '</span>' : '') + av(c) + '<span class="grow"><span class="t">' + (c.q ? esc(c.q) : c.minutes ? 'เหมาไลฟ์ ' + c.minutes + ' นาที' : esc(c.name)) + '</span><span class="s">' + (c.q || c.minutes ? '<span class="cut" style="max-width:150px">' + esc(c.name) + '</span>' : '') + pk(c) + slip(c) + ex('tag', c, i) + '</span></span></button>';
const group = (k, t, l) => l.length ? '<details data-g="' + k + '"' + (openGroups[k] ? ' open' : '') + '><summary>' + ico('chev') + '<span class="grow">' + t + '</span><span class="badge p">' + l.length + '</span></summary><div class="list">' + l.map(c => item(c, 0)).join('') + '</div></details>' : '';
document.addEventListener('toggle', e => { if (e.target.dataset && e.target.dataset.g) openGroups[e.target.dataset.g] = e.target.open; }, true);

function feedList() {
  const tabs = [['chat', 'แชท'], ['gift', 'ของขวัญ'], ['done', 'ตอบแล้ว']].map(x => '<button data-a="feed" data-v="' + x[0] + '" class="' + (feed === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join(''); $('#feedTabs').style.setProperty('--i', ['chat', 'gift', 'done'].indexOf(feed)); if ($('#feedTabs').dataset.h !== tabs) { $('#feedTabs').dataset.h = tabs; $('#feedTabs').innerHTML = tabs; }
  const q = $('#search').value.trim().toLowerCase(), L = E.live, hit = (u, t) => !q || (u.name + ' ' + u.id + ' ' + t).toLowerCase().indexOf(q) >= 0, U = id => L.users[id] || { id, name: id }; let h;
  if (feed === 'chat') h = L.chat.filter(m => hit(U(m.uid), m.text)).slice(-120).reverse().map(m => { const u = U(m.uid), o = E.openOf(m.uid)[0], c = o && E.card(o); return '<div class="it" data-id="m' + m.id + '">' + av(u) + '<div class="grow"><div class="s"><span class="cut" style="max-width:170px">' + esc(u.name) + '</span>' + (c ? pk(c) : '') + '</div><div style="overflow-wrap:anywhere">' + esc(m.text) + (m.n > 1 ? '<span class="rep">×' + m.n + '</span>' : '') + '</div></div><button class="pin" data-a="grant" data-id="' + m.id + '">เข้าคิว</button></div>'; });
  else if (feed === 'gift') h = L.giftLog.filter(r => hit(U(r.uid), r.gift)).slice(-120).reverse().map(r => { const g = L.gifts[r.gift] || {}, p = E.giftPkg(r.gift); return '<button class="it" data-a="pick" data-v="' + esc(r.gift) + '">' + gImg(r.gift, g.image, 'g') + '<span class="grow"><span class="t">' + esc(U(r.uid).name) + '</span><span class="s">' + esc(r.gift) + (r.n > 1 ? ' ×' + r.n : '') + ' · ' + r.coins + ' เหรียญ · ' + (p ? esc(p.label) : 'ไม่นับคิว') + '</span></span><small>' + ago(r.t) + '</small></button>'; });
  else h = L.log.filter(r => hit(U(r.uid), r.q ? r.q.text : '')).slice(-120).reverse().map(r => '<div class="it">' + av(U(r.uid)) + '<div class="grow"><div class="s">' + esc(U(r.uid).name) + ' · ' + ago(r.t) + '</div><div style="overflow-wrap:anywhere">' + esc(r.q ? r.q.text : '-') + '</div></div><button class="pin" data-a="undo" data-id="' + r.id + '">เอากลับมา</button></div>');
  const fh = h.length ? '<div class="list">' + h.join('') + '</div>' : '<div class="empty">' + (q ? 'ไม่เจอที่ค้นหา' : { chat: 'ยังไม่มีแชท', gift: 'ยังไม่มีของขวัญ', done: 'ยังไม่ได้ตอบใคร' }[feed]) + '</div>';
  redraw('feed', fh, () => { if (feedWas === feed + q) FX.swap($('#feed'), fh, 'feed'); else $('#feed').innerHTML = fh; }); feedWas = feed + q;
}
let feedWas = '';
$('#search').oninput = feedList;

// ---------- หน้า Overlay ----------
const TPLS = [['navy', 'การ์ดกรมท่า', 600, 1000], ['pastel', 'พาสเทล', 600, 1000], ['tarot', 'ไพ่ทาโรต์', 600, 1250], ['clear', 'โปร่งใส', 600, 1000], ['bar', 'แถบยาว', 1080, 200], ['mini', 'มินิ', 620, 180]];
const ovUrl = extra => location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '') + 'overlay.html?t=' + ovToken + (extra || '');
const sw = (k, t, on, sub) => '<label class="sw"><span class="grow">' + t + (sub ? '<br><small>' + sub + '</small>' : '') + '</span><input type="checkbox" data-c="' + k + '"' + (on ? ' checked' : '') + '></label>';
let guide = 'pc';
// ชุดใหม่: c-<ธีม> การ์ด, r-<ธีม> แถบวิ่ง
const isNewTpl = () => /^[cr]-/.test(ov.tpl), tplInfo = k => TPLS.find(t => t[0] === k) || (/^r-/.test(k) ? [k, '', 1080, 330] : /^c-/.test(k) ? [k, '', 600, 1200] : TPLS[0]);
let ovShape = null; const shape = () => ovShape || (/^r-/.test(ov.tpl) ? 'r' : 'c');
const tplMark = () => { document.querySelectorAll('[data-a=tpl]').forEach(b => { const on = b.dataset.v === ov.tpl; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); const T = tplInfo(ov.tpl), li = document.querySelectorAll('#p-overlay .steps li')[1]; if (li) li.textContent = 'วางลิงก์ แล้วตั้งขนาดกว้าง ' + T[2] + ' สูง ' + T[3]; };
function pageOverlay() {
  const T = tplInfo(ov.tpl);
  $('#p-overlay').innerHTML = '<h1 style="font-size:24px">Overlay สำหรับไลฟ์</h1><p class="mut" style="margin:2px 0 16px">ให้ลูกค้าเห็นว่าถึงคิวใคร เปลี่ยนแบบแล้วหน้าไลฟ์เปลี่ยนตามเอง</p>'
    + '<div class="card"><div class="seg" style="margin-top:0">' + [['c', 'การ์ด'], ['r', 'แถบวิ่ง']].map(x => '<button data-a="ovshape" data-v="' + x[0] + '" class="' + (shape() === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div><div class="bgs">' + THEMES.map(t => { const k = shape() + '-' + t[0]; return '<button data-a="tpl" data-v="' + k + '" class="' + (ov.tpl === k ? 'on' : '') + '" aria-pressed="' + (ov.tpl === k) + '"><i class="sh-' + shape() + '" style="background-image:url(tex/' + t[0] + '-s.jpg);--tp:' + t[2] + ';--ta:' + t[3] + ';--tr:' + t[4] + 'px">' + mini(t[0], shape()) + '</i>' + t[1] + '</button>'; }).join('') + '</div></div>'
    + '<details data-g="oldtpl"' + (openGroups.oldtpl || !isNewTpl() ? ' open' : '') + '><summary>' + ico('chev') + '<span class="grow">แบบเดิม 6 แบบ</span></summary><div class="tpls">' + TPLS.map(t => '<button class="tpl ' + (t[0] === ov.tpl ? 'on' : '') + '" data-a="tpl" data-v="' + t[0] + '" aria-pressed="' + (t[0] === ov.tpl) + '"><i><iframe src="overlay.html?demo=1&fit=1&tpl=' + t[0] + '" tabindex="-1" title="" loading="lazy"></iframe></i>' + t[1] + '</button>').join('') + '</div></details>'
    + '<div class="ovgrid"><div><div class="h"><span>ใช้กับไลฟ์</span></div><div class="card"><div class="seg" style="margin-top:0"><button data-a="guide" data-v="pc" class="' + (guide === 'pc' ? 'on' : '') + '">ไลฟ์จากคอม</button><button data-a="guide" data-v="phone" class="' + (guide === 'phone' ? 'on' : '') + '">ไลฟ์จากมือถือ</button></div>'
    + (!ovToken ? '<p class="mut">กำลังเตรียมลิงก์…</p>' : guide === 'pc' ? '<label class="lb" for="ovl">ลิงก์ overlay (อย่าโชว์ในไลฟ์)</label><div class="lnk"><input type="text" id="ovl" readonly value="' + esc(ovUrl()) + '"><button class="btn pri" data-a="copy" style="flex:none">คัดลอก</button></div><ol class="steps" style="margin-top:12px"><li>TikTok LIVE Studio: กด Add source แล้วเลือก Link (OBS: เลือก Browser)</li><li>วางลิงก์ แล้วตั้งขนาดกว้าง ' + T[2] + ' สูง ' + T[3] + '</li><li>ลากไปวางตรงที่ไม่บังหน้าไพ่</li></ol>'
      : '<p>แอป TikTok ในมือถือซ้อนลิงก์บนภาพไม่ได้ ให้ใช้ iPad หรือมือถืออีกเครื่องเปิดจอคิว แล้ววางให้กล้องเห็น</p><button class="btn pri" data-a="screen" style="width:100%;margin:14px 0 8px">เปิดจอคิวบนเครื่องนี้</button><button class="btn line" data-a="copyscreen" style="width:100%">คัดลอกลิงก์ไปเปิดเครื่องอื่น</button>')
    + '<button class="btn line" data-a="testcall" style="width:100%;margin-top:14px">ทดสอบป้าย “' + esc(ov.call) + '”</button></div>'
    + '<div class="h"><span>สิ่งที่โชว์</span></div><div class="card">' + sw('ov.now', 'คนที่กำลังดูอยู่', ov.now) + sw('ov.next', 'คิวถัดไป', ov.next) + '<div class="seg" style="margin:0 0 6px">' + [3, 4, 5].map(n => '<button data-a="ncount" data-v="' + n + '" class="' + (+ov.nextCount === n ? 'on' : '') + '">' + n + ' คน</button>').join('') + '</div>' + sw('ov.menu', 'เมนูของขวัญ', ov.menu, 'เลือกแพ็กเกจที่โชว์ได้ในตั้งค่า') + sw('ov.how', 'วิธีส่งคำถาม', ov.how)
    + '<label class="lb" for="ovhow">ข้อความวิธีส่งคำถาม</label><input type="text" id="ovhow" data-c="ov.howText" maxlength="80" value="' + esc(ov.howText) + '"><label class="lb" for="ovcall">ข้อความตอนถึงคิว</label><input type="text" id="ovcall" data-c="ov.call" maxlength="30" value="' + esc(ov.call) + '">' + sw('ov.bottom', 'ชิดขอบล่าง', ov.align === 'bottom') + '</div><button class="btn text" data-a="newtoken" style="margin-top:8px">เปลี่ยนลิงก์ใหม่ (ลิงก์เก่าจะใช้ไม่ได้)</button></div>'
    + '<div><div class="h"><span>ตัวอย่าง</span></div><div class="prev"><iframe id="ovprev" src="overlay.html?fit=1" title="ตัวอย่าง overlay"></iframe></div></div></div>';
  $('#ovprev').onload = preview;
}
function preview(test) {
  const f = $('#ovprev'); if (!f || !f.contentWindow) return; let s = ovState();
  if (!s.now && !s.next.length) s = Object.assign(s, { now: { id: 'x', name: 'มิ้นท์ ชาเขียว', pkg: 'คำถามปกติ', color: '#ffc25c' }, next: [['บอส', '#b79bff', 'ลัดคิว'], ['ฟ้าใส', '#5fd98a', 'โอน LINE'], ['นุ่น', '#f58ad8', 'Yes / No'], ['ต้นกล้า', '#f58ad8', 'Yes / No'], ['จ๋า', '#ffc25c', 'คำถามปกติ']].map(a => ({ name: a[0], color: a[1], pkg: a[2] })) });
  if (test === true) s.test = Date.now(); f.contentWindow.postMessage({ ov: { config: ov, state: s } }, location.origin);
}

// ---------- หน้าตั้งค่า ----------
const pkIcon = p => { const g = p.kind === 'gift' ? Queue.names(p.match)[0] : '', x = g && E.live.gifts[g]; return '<span class="pki" style="--pc:' + esc(p.color) + '" aria-hidden="true">' + (p.kind === 'text' ? esc(p.match) : gImg(g, x && x.image)) + '</span>'; };
function pageSettings() {
  const gifts = Object.keys(E.live.gifts).sort((a, b) => E.live.gifts[b].coins - E.live.gifts[a].coins);
  $('#p-settings').innerHTML = '<h1 style="font-size:24px">ตั้งค่า</h1><p class="mut">แก้แล้วบันทึกให้เอง</p>'
    + '<div class="h"><span>แพ็กเกจ</span></div><p class="mut" style="margin:-4px 0 8px;font-size:14px">แพ็กที่เปิดลัดคิว อันบนขึ้นก่อนอันล่าง</p><div class="list">' + cfg.pkgs.map((p, i) => '<button class="it" data-a="pkg" data-v="' + i + '">' + pkIcon(p) + '<span class="grow"><span class="t">' + esc(p.label) + '</span><span class="s">' + (p.match ? (p.kind === 'text' ? 'พิมพ์ ' : 'ส่ง ') + esc(p.match) : '<span class="slip">ยังไม่ได้เลือกของขวัญ</span>') + (p.minutes ? ' · จับเวลา ' + p.minutes + ' นาที' : p.jump ? ' · ลัดคิว' : '') + '</span></span>' + ico('chev') + '</button>').join('') + '<button class="it" data-a="newpkg">' + ico('plus') + '<span>เพิ่มแพ็กเกจ</span></button></div>'
    + (gifts.length ? '<div class="h"><span>ของขวัญที่ได้รับ แตะเพื่อเลือกแพ็กเกจ</span></div><div class="list">' + gifts.map(g => { const x = E.live.gifts[g], p = E.giftPkg(g); return '<button class="it" data-a="pick" data-v="' + esc(g) + '">' + gImg(g, x.image, 'g') + '<span class="grow"><span class="t">' + esc(g) + '</span><span class="s">' + x.coins + ' เหรียญ</span></span><small>' + (p ? esc(p.label) : 'ไม่นับคิว') + '</small></button>'; }).join('') + '</div>' : '')
    + '<div class="h"><span>คำถาม</span></div><div class="card"><label class="lb" for="pw">ใช้ข้อความไหนเป็นคำถาม</label><select id="pw" data-c="preWindow"><option value="0">เฉพาะที่พิมพ์หลังส่งของขวัญ</option><option value="30">รวมที่พิมพ์ก่อนส่งไม่เกิน 30 วินาที</option><option value="120">รวมที่พิมพ์ก่อนส่งไม่เกิน 2 นาที</option></select>' + sw('countOthers', 'นับของขวัญอื่นเป็นคิวด้วย', cfg.countOthers) + '</div>'
    + '<div class="h"><span>ธีมของเครื่องนี้</span></div><div class="card">' + themePick() + sw('look.move', 'ให้ภาพเคลื่อนไหว', look.move, 'ปิดได้ถ้าเครื่องร้อนหรืออยากประหยัดแบต') + '</div>'
    + (EX ? '<div class="h"><span>ฟีเจอร์เสริม</span></div><div class="card">' + EX.LIST.map(x => sw('ex.' + x[0], x[1], EX.on[x[0]], x[2])).join('') + '<button class="btn line" data-a="sum" style="width:100%;margin-top:8px">ดูสรุปไลฟ์นี้</button></div>' : '')
    + '<div class="h"><span>เครื่องนี้</span></div><div class="card">' + sw('sound', 'เสียงเตือนเมื่อมีคิวใหม่', cfg.sound) + sw('awake', 'ไม่ให้จอดับระหว่างไลฟ์', cfg.awake) + '<button class="btn line" data-a="view" style="width:100%;margin-top:8px">ใช้เครื่องนี้เป็นจอหมอดู</button></div>'
    + '<div class="h"><span>การเชื่อมต่อ</span></div><div class="card"><label class="lb" for="key">Euler Stream API key</label><input type="password" id="key" data-c="key" value="' + esc(cfg.key) + '" autocomplete="off" placeholder="euler_…"><p style="margin-top:8px"><small>สมัครฟรีที่ <a href="https://www.eulerstream.com" target="_blank" rel="noopener">eulerstream.com</a></small></p>' + (me ? '<p style="margin-top:12px" class="mut">เข้าสู่ระบบด้วย ' + esc(me.email) + '</p>' : '') + '</div>'
    + '<div class="h"></div><div class="list"><button class="it" data-a="demo"><span class="grow">ลองโหมดทดลอง<br><small>ใช้ข้อมูลปลอมแยกต่างหาก ไม่ปนกับไลฟ์จริง</small></span></button><button class="it" data-a="install" id="inst"' + (installEv ? '' : ' hidden') + '>ติดตั้งเป็นแอป</button><a class="it" href="old/" style="color:inherit;text-decoration:none"><span class="grow">กลับไปใช้แบบเดิม<br><small>คิวของ 2 แบบแยกกัน</small></span></a><button class="it" data-a="debug">ข้อมูลสำหรับแก้ปัญหา</button><button class="it slip" data-a="clear" style="color:var(--red)">ล้างคิว เริ่มไลฟ์รอบใหม่</button>' + (me ? '<button class="it" data-a="logout">ออกจากระบบ</button>' : '') + '</div><p class="mut" style="text-align:center;margin-top:16px;font-size:14px">เวอร์ชัน ' + VERSION + '</p>';
  $('#pw').value = String(cfg.preWindow || 0);
}
function page() { if (tab === 'overlay') pageOverlay(); else if (tab === 'settings') pageSettings(); }
function go(t) { tab = t; render(); page(); window.scrollTo(0, 0); }

// ---------- แผ่นตัวเลือก ----------
function sheet(fn, edit) { sheetFn = fn; sheetEdit = !!edit; $('#sheet').hidden = false; drawSheet(); $('#sheetIn').scrollTop = 0; }
function drawSheet() { const h = sheetFn && sheetFn(); if (h) $('#sheetIn').innerHTML = h; else shut(); }
function shut() { const e = sheetEdit; sheetFn = null; sheetEdit = false; $('#sheet').hidden = true; if (e) { soon(); page(); } }
const head = (t, s) => '<div class="row" style="margin-bottom:12px"><div class="grow"><h2 style="font-size:20px;line-height:1.4">' + t + '</h2>' + (s ? '<small>' + s + '</small>' : '') + '</div><button class="ic" data-a="shut" aria-label="ปิด">' + ico('x') + '</button></div>';
const doBtn = (a, id, i, t, c) => '<button class="do ' + (c || '') + '" data-a="' + a + '" data-id="' + id + '">' + ico(i) + '<span>' + t + '</span></button>';
function openTicket(id) {
  sheet(() => {
    const t = E.ticket(id); if (!t || t.st === 'done' || t.st === 'cancel') return ''; const c = E.card(t), u = E.live.users[t.uid], pos = E.live.line.indexOf(id), ms = E.msgsOf(t.uid).slice(-12).reverse(), gs = Object.keys(u.gifts);
    return head(esc(c.name), '@' + esc(u.id) + (u.coins ? ' · ' + u.coins + ' เหรียญ' : '')) + '<div>' + pk(c) + ' ' + slip(c) + '</div>'
      + '<div style="margin-top:8px">' + (t.st !== 'now' ? doBtn(t.st === 'hold' ? 'unhold' : 'tonow', id, 'top', t.st === 'hold' ? 'กลับเข้าคิวเลย' : 'ขึ้นตอบตอนนี้') : '') + (pos > 0 ? doBtn('up', id, 'up', 'เลื่อนขึ้น') : '') + (pos >= 0 && pos < E.live.line.length - 1 ? doBtn('down', id, 'down', 'เลื่อนลง') : '') + (t.st === 'line' ? doBtn('hold', id, 'hold', 'พักไว้ รอคำถามใหม่') : '') + doBtn('cancel', id, 'x', t.slip ? 'ไม่พบสลิป เอาออกจากคิว' : 'เอาออกจากคิว', 'red') + '</div>'
      + (EX && EX.on.regular ? doBtn('note', t.uid, 'note', EX.note(t.uid) ? 'แก้โน้ต: ' + esc(EX.note(t.uid)).slice(0, 60) : 'จดโน้ตคนนี้') : '') + (ms.length ? '<hr><small>แตะข้อความเพื่อใช้เป็นคำถาม</small>' + ms.map(m => { const on = t.q && t.q.mid === m.id; return '<button class="do" data-a="setq" data-id="' + id + '" data-v="' + m.id + '"' + (on ? ' style="background:var(--paper2)"' : '') + '><span class="grow" style="overflow-wrap:anywhere">' + esc(m.text) + '</span><small>' + (on ? 'คำถามตอนนี้' : ago(m.t)) + '</small></button>'; }).join('') : '')
      + (gs.length ? '<hr><small>ของขวัญที่ส่ง: ' + gs.map(g => esc(g) + ' ×' + u.gifts[g]).join(', ') + '</small>' : '');
  });
}
function choosePkg(title, sub, a, id, opts) { return head(title, sub) + opts.map(o => '<button class="do" data-a="' + a + '" data-id="' + esc(id) + '" data-v="' + o[0] + '">' + (pkGift(cfg.pkgs.find(p => p.id === o[0])) || '<i class="tag" style="background:' + esc(o[2]) + '"></i>') + '<span class="grow">' + esc(o[1]) + '</span>' + (o[3] ? '<small>' + o[3] + '</small>' : '') + '</button>').join(''); }
const coinTx = n => { const g = GCAT[String(n).trim().toLowerCase()], l = E.live.gifts[n], c = (l && l.coins) || (g && g[2]); return c ? Number(c).toLocaleString('en-US') + ' เหรียญ' : ''; };
function editPkg(i) {
  sheet(() => {
    const p = cfg.pkgs[i]; if (!p) return ''; const text = p.kind === 'text', gs = text ? [] : Queue.names(p.match), own = Queue.PALETTE.indexOf(p.color) < 0;
    return head('ปรับแพ็กเกจ') + '<div class="pvw">' + pkIcon(p) + '<span class="grow"><small>ลูกค้าจะเห็นแบบนี้</small><b class="cut" id="pvl">' + esc(p.label) + '</b></span></div>'
      + (text ? '<label class="lb" for="e2">คำหรืออิโมจิที่พิมพ์ในแชท</label><input type="text" id="e2" data-p="' + i + '.match" value="' + esc(p.match) + '" placeholder="เช่น 💚" autocapitalize="off">'
        : '<div class="lb">ของขวัญของแพ็กเกจนี้</div>' + gs.map(g => '<div class="gsel">' + gImg(g, '', 'gi') + '<span class="grow"><b class="cut">' + esc(g) + '</b><small>' + coinTx(g) + '</small></span><button class="ic" data-a="gdrop" data-id="' + i + '" data-v="' + esc(g) + '" aria-label="เอา ' + esc(g) + ' ออก">' + ico('x') + '</button></div>').join('') + '<button class="btn" data-a="gpick" data-id="' + i + '" style="width:100%">' + (gs.length ? 'เปลี่ยนหรือเพิ่มของขวัญ' : 'เลือกของขวัญ') + '</button>')
      + '<label class="lb" for="e1">ชื่อที่ลูกค้าเห็น</label><input type="text" id="e1" data-p="' + i + '.label" value="' + esc(p.label) + '" maxlength="40">'
      + '<div class="lb">สี</div><div class="cols">' + Queue.PALETTE.map(c => '<button class="colr ' + (p.color === c ? 'on' : '') + '" style="background:' + esc(c) + '" data-a="color" data-id="' + i + '" data-v="' + esc(c) + '" aria-label="สี"></button>').join('') + '<label class="colr own ' + (own ? 'on' : '') + '"' + (own ? ' style="background:' + esc(p.color) + '"' : '') + '><input type="color" data-p="' + i + '.color" value="' + esc(/^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#8fa8ff') + '" aria-label="เลือกสีเอง"></label></div>'
      + '<label class="sw" style="margin-top:8px"><span class="grow">ลัดคิว<br><small>ขึ้นก่อนแพ็กที่ไม่ลัดคิว ถ้าลัดคิวเหมือนกัน แพ็กที่อยู่บนกว่าขึ้นก่อน</small></span><input type="checkbox" data-p="' + i + '.jump"' + (p.jump ? ' checked' : '') + '></label><label class="sw"><span class="grow">โชว์ในเมนูบน overlay</span><input type="checkbox" data-p="' + i + '.showMenu"' + (p.hideMenu ? '' : ' checked') + '></label>'
      + (text ? '' : '<label class="lb" for="e3">เหมาไลฟ์ จับเวลากี่นาที (0 = ไม่ใช่เหมา)</label><input type="number" id="e3" min="0" max="600" inputmode="numeric" data-p="' + i + '.minutes" value="' + (p.minutes || 0) + '">')
      + '<div class="lb">ลำดับแพ็กเกจ ใช้ทั้งในเมนูและการลัดคิว (' + (i + 1) + ' จาก ' + cfg.pkgs.length + ')</div><div class="mv"><button class="btn" data-a="pmove" data-id="' + i + '" data-v="-1"' + (i ? '' : ' disabled') + '>ขึ้น</button><button class="btn" data-a="pmove" data-id="' + i + '" data-v="1"' + (i < cfg.pkgs.length - 1 ? '' : ' disabled') + '>ลง</button></div>'
      + '<hr><button class="do red" data-a="delpkg" data-id="' + i + '">' + ico('x') + '<span>ลบแพ็กเกจนี้</span></button><button class="btn pri" data-a="shut" style="width:100%;margin-top:8px">เสร็จแล้ว</button>';
  }, true);
}
// ---------- เลือกของขวัญจากรูป ----------
let gp = null;      // { i: แพ็กเกจที่แก้ (-1 = สร้างใหม่), buy, sel: [ชื่อ], q, c: ช่วงราคา, n: จำนวนที่โชว์ }
const GCOST = [['', 'ทุกราคา'], ['1-9', '1-9'], ['10-99', '10-99'], ['100-499', '100-499'], ['500-', '500+']];
const low = x => String(x).trim().toLowerCase(), inSel = n => gp.sel.some(x => low(x) === low(n));
const setMatch = (p, sel) => { const a = Queue.names(p.match)[0]; p.match = sel.join(', '); if (a !== sel[0]) delete p.image; };
function giftPick(i, buy) {
  gp = { i, buy, sel: i < 0 ? [] : Queue.names(cfg.pkgs[i].match), q: '', c: '', n: 60 };
  sheet(() => '<div class="gtop">' + head('เลือกของขวัญ', 'เลือกได้มากกว่า 1 ชิ้น แตะซ้ำเพื่อเอาออก') + '<input type="search" id="gq" value="' + esc(gp.q) + '" placeholder="ค้นชื่อ เช่น Rose, Heart" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" aria-label="ค้นชื่อของขวัญ"><div class="gcost">' + GCOST.map(c => '<button data-a="gcost" data-v="' + c[0] + '" class="' + (gp.c === c[0] ? 'on' : '') + '" aria-pressed="' + (gp.c === c[0]) + '">' + c[1] + '</button>').join('') + '</div></div><div id="ggrid">' + giftGrid() + '</div><div class="gbot" id="gbot">' + giftBar() + '</div>', true);
}
function giftGrid() {
  const q = low(gp.q), r = gp.c.split('-'), used = {}, seen = {};
  cfg.pkgs.forEach((p, k) => { if (p.kind === 'gift' && k !== gp.i) Queue.names(p.match).forEach(n => { used[low(n)] = p.label; }); });
  const ok = (n, c) => (!q || low(n).indexOf(q) >= 0) && (!gp.c || (c >= +r[0] && (!r[1] || c <= +r[1])));
  const cell = (n, c) => { seen[low(n)] = 1; const u = used[low(n)], on = inSel(n), im = gUrl(n); return '<button class="gc' + (on ? ' on' : '') + (u ? ' used' : '') + '" data-a="gtap" data-v="' + esc(n) + '" aria-pressed="' + on + '">' + (im ? '<img src="' + esc(im) + '" data-g="' + esc(n) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : gDraw(n)) + '<b>' + esc(n) + '</b><small>' + (u ? 'ใช้ใน ' + esc(u) : c ? Number(c).toLocaleString('en-US') + ' เหรียญ' : '') + '</small></button>'; };
  const cost = n => { const l = E.live.gifts[n], g = GCAT[low(n)]; return (l && l.coins) || (g ? g[2] : 0); };
  const top = gp.top || (gp.top = gp.sel.concat(Object.keys(E.live.gifts).sort((a, b) => (E.live.gifts[b].n || 0) - (E.live.gifts[a].n || 0)).filter(n => !inSel(n)).slice(0, 12)));
  const a = top.filter(n => ok(n, cost(n))).map(n => cell(n, cost(n)));
  const all = (window.GIFTCAT || []).filter(g => !seen[low(g[1])] && ok(g[1], g[2])); if (gp.c || q) all.sort((x, y) => (q ? (low(y[1]).indexOf(q) === 0) - (low(x[1]).indexOf(q) === 0) : 0) || (gp.c ? x[2] - y[2] : 0));
  const exact = q && (GCAT[q] || top.some(n => low(n) === q)), nm = gp.q.replace(/,/g, ' ').trim();
  return (a.length ? '<div class="gh">เลือกไว้และที่ได้ในไลฟ์</div><div class="gg">' + a.join('') + '</div>' : '')
    + (all.length ? '<div class="gh">' + (q || gp.c ? 'เจอ ' + all.length + ' ชิ้น' : 'ของขวัญใน TikTok ไทย') + '</div><div class="gg">' + all.slice(0, gp.n).map(g => cell(g[1], g[2])).join('') + '</div>' + (all.length > gp.n ? '<button class="btn" data-a="gmore" style="width:100%;margin-top:12px">ดูเพิ่ม (อีก ' + (all.length - gp.n) + ')</button>' : '') : '')
    + (!a.length && !all.length ? '<p class="mut" style="padding:20px 0 4px;text-align:center">ไม่เจอในรายการ</p>' : '')
    + (nm && !exact ? '<button class="btn" data-a="gtap" data-v="' + esc(nm) + '" style="width:100%;margin-top:12px">ใช้ชื่อ “' + esc(nm) + '” ตามที่พิมพ์</button>' : '');
}
const giftBar = () => (gp.sel.length ? '<div class="gch">' + gp.sel.map(n => gImg(n, '', 'gi')).join('') + '</div>' : '') + '<button class="btn pri grow" data-a="gok"' + (gp.sel.length ? '' : ' disabled') + '>' + (gp.sel.length > 1 ? 'ใช้ ' + gp.sel.length + ' ชิ้นนี้' : gp.sel.length ? 'ใช้ ' + esc(gp.sel[0]) : 'แตะรูปเพื่อเลือก') + '</button>';
const gridDraw = () => { const g = $('#ggrid'); if (g && gp) { g.innerHTML = giftGrid(); $('#gbot').innerHTML = giftBar(); } };
function help() {
  sheet(() => head('วิธีใช้') + '<ol class="steps"><li>เริ่มไลฟ์ใน TikTok แล้วกด <b>เชื่อมต่อ</b></li><li>คนส่งของขวัญแล้วพิมพ์คำถาม จะเข้าคิวเอง การ์ดใหญ่คือคนที่ต้องตอบตอนนี้</li><li>ตอบเสร็จกด <b>ตอบแล้ว</b> กดผิดกด <b>เลิกทำ</b> ได้</li><li>คำถามไม่ตรงของขวัญ กด <b>พักไว้</b> พอเขาพิมพ์ใหม่จะกลับมาต่อคิวเอง</li><li>แตะชื่อใครก็ได้ เพื่อเลื่อนลำดับ เลือกคำถาม หรือเอาออก</li><li>จ่ายทาง LINE แต่ไม่ได้พิมพ์ 💚 ไปที่แชท กด <b>เข้าคิว</b> ที่ข้อความของเขา</li><li>หน้า <b>Overlay</b> มีป้ายคิวให้ลูกค้าดูในไลฟ์ เลือกธีมให้เข้ากับไลฟ์ได้</li></ol><button class="btn pri" data-a="shut" style="width:100%;margin-top:16px">เข้าใจแล้ว</button>');
}

// ---------- จอหมอดู ----------
function stage() {
  if (role !== 'view') return; const ok = roomSt === 'SUBSCRIBED', v = snap && snap.v; const gone = snap ? Date.now() - snap.at : 0, late = gone > 30000; let h = '<div class="row ' + (late ? 'error' : ok && snap ? snap.conn.st : 'connecting') + '"><span class="dot"></span><span class="grow mut">' + (!me ? 'เข้าสู่ระบบก่อน' : !ok ? 'กำลังเชื่อมกับเครื่องเบื้องหลัง…' : !snap ? 'รอเครื่องที่ต่อไลฟ์เปิดแอป…' : late ? 'เครื่องที่ต่อไลฟ์เงียบไป ' + Math.max(1, Math.round(gone / 60000)) + ' นาที เปิดแอปที่เครื่องนั้นไว้' : esc(snap.conn.text)) + '</span><button class="btn text" data-a="main">ออกจากจอหมอดู</button></div>';
  if (!v) { same.stage = ''; $('#stage').innerHTML = h + '<div class="big empty"><h2>จอหมอดู</h2>คำถามจะขึ้นตรงนี้</div>'; return; }
  const b = v.buy, end = b && snap.at + b.left; let c, btn;
  if (b && b.top) { c = { name: b.name, avatar: b.avatar, pkg: b.pkg + ' ข้อ ' + (b.i + 1), color: b.color, q: b.q }; btn = '<button class="btn pri" data-a="vnext">ตอบแล้ว ข้อถัดไป</button>'; }
  else if (v.now) { c = v.now; btn = c.minutes ? '<p class="mut">รอเบื้องหลังกดเริ่มจับเวลา</p>' : '<button class="btn pri" data-a="vdone" data-id="' + c.id + '">ตอบแล้ว</button>'; }
  if (b) h += '<div class="buy" style="margin:12px 0 0"><div class="row"><span class="grow cut">' + esc(b.name) + ' · ' + esc(b.pkg) + (b.top ? '' : b.q ? ' · มีคำถามรอ ' + (b.n - b.i) : '') + '</span><span class="cd" data-end="' + end + '">' + mmss(end - Date.now()) + '</span></div></div>';
  h += c ? '<div class="big' + HAS() + '" data-k="' + (c.id || 'buy' + b.i) + '">' + (window.SCENE ? '<div class="sideart" aria-hidden="true"><div class="fr">' + SCENE.scene(look.bg, 's') + '</div><b class="cut">' + esc(c.pkg) + '</b></div>' : '') + '<div class="row">' + av(c) + '<div class="grow"><div class="nm cut">' + esc(c.name) + '</div>' + pk(c) + ' ' + slip(c) + '</div></div><div class="qq' + ((c.q || '').length > 130 ? ' q3' : (c.q || '').length > 60 ? ' q2' : '') + '">' + (c.q ? esc(c.q) : '<span class="mut">ยังไม่ได้พิมพ์คำถาม</span>') + '</div>' + (EX && EX.on.timer ? '<div class="xt" style="margin:-6px 0 16px"><span>คนนี้ใช้ไป <b class="tm"></b></span></div>' : '') + btn + '</div>' : '<div class="big empty"><h2>ยังไม่มีคิว</h2></div>';
  const nx = (b && b.top && v.now ? [v.now] : []).concat(v.line); if (nx.length) h += '<div class="nx">' + nx.slice(0, 6).map((x, i) => '<div><b class="cut" style="display:block;font-weight:500">' + (i + 1) + '. ' + esc(x.name) + '</b>' + pk(x) + '</div>').join('') + '</div>';
  const wt = v.wait || [], gf = v.gifts || [];
  if (wt.length || gf.length) h += '<div class="sx">' + (wt.length ? '<div><small>ส่งแล้ว รอพิมพ์คำถาม' + (v.waitN > 1 ? ' ' + v.waitN + ' คน' : '') + '</small><p>' + wt.map(x => '<span>' + (x.gift ? gImg(x.gift, x.image) : pkGift(cfg.pkgs.find(p => p.label === x.pkg))) + '<b class="cut">' + esc(x.name) + '</b></span>').join('') + '</p></div>' : '') + (gf.length ? '<div><small>ของขวัญล่าสุด</small><p>' + gf.map(x => '<span>' + gImg(x.gift, x.image) + '<b class="cut">' + esc(x.name) + '</b>' + (x.n > 1 ? '<i>×' + x.n + '</i>' : '') + '</span>').join('') + '</p></div>' : '') + '</div>';
  ex2('seen', c ? c.id || 'buy' + b.i : null, c && c.name, c && c.q); redraw('stage', h, () => { FX.swap($('#stage'), h); ex('tick'); });
}

// ---------- คำสั่ง ----------
function act(k, id, remote) {
  const t = E.ticket(id), n = t && E.live.users[t.uid].name;
  if (k === 'done') { if (!t || (remote && E.live.now !== id)) return; FX.wave(document.querySelector('[data-a=done]') || document.querySelector('.now')); FX.burst(document.querySelector('[data-a=done]') || document.querySelector('.now')); E.done(id); ex('done', t.uid); const lid = E.live.log[E.live.log.length - 1].id; toast('ตอบ ' + n + ' แล้ว', 'ok', 'เลิกทำ', () => { FX.exit = 'hold'; ex('undo', t.uid); E.undo(lid); soon(); }); }
  else if (k === 'hold') { FX.exit = 'hold'; E.hold(id); toast('พัก ' + n + ' ไว้ รอเขาพิมพ์คำถามใหม่'); }
  else if (k === 'cancel') { FX.exit = 'hold'; E.cancel(id); toast('เอา ' + n + ' ออกจากคิวแล้ว'); }
  soon();
}
const copy = t => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('คัดลอกแล้ว', 'ok'), () => toast('คัดลอกไม่ได้ กดค้างที่ลิงก์แทน', 'bad'));
let armed = 0; const sure = (el, t) => { if (Date.now() - armed < 4000 && el.dataset.armed) return true; armed = Date.now(); el.dataset.armed = 1; const o = el.innerHTML; el.textContent = t; setTimeout(() => { if (el.isConnected) { el.innerHTML = o; delete el.dataset.armed; } }, 4000); return false; };
const A = {
  go: d => go(d.v), help, shut, feed: d => { feed = d.v; feedList(); }, connect, stop() { halt(); store.del('tarot.v2.on'); setConn('idle', 'หยุดเชื่อมต่อแล้ว'); shut(); },
  live() { if (!isOn()) { go('queue'); const u = $('#un'); if (u && !cfg.username) u.focus(); else if (cfg.username) connect(); return; } sheet(() => isOn() ? head('@' + esc(cfg.username), esc(conn.text) + ' · ' + E.live.coins.toLocaleString() + ' เหรียญ · ' + E.live.log.length + ' คำถามที่ตอบแล้ว') + (EX ? '<button class="btn pri" data-a="sum" style="width:100%;margin-bottom:8px">ดูสรุปไลฟ์นี้</button>' : '') + '<button class="btn line" data-a="stop" style="width:100%">' + (demoT ? 'จบโหมดทดลอง' : 'หยุดเชื่อมต่อ') + '</button>' : ''); },
  done: d => act('done', d.id), hold: d => { shut(); act('hold', d.id); }, cancel: d => { shut(); act('cancel', d.id); }, open: d => openTicket(d.id),
  tonow: d => { shut(); FX.exit = 'hold'; E.toNow(d.id); soon(); }, unhold: d => { shut(); E.unhold(d.id); soon(); }, up: d => { E.move(d.id, -1); soon(); }, down: d => { E.move(d.id, 1); soon(); },
  setq: d => { E.setQ(d.id, d.v); shut(); soon(); toast('เปลี่ยนคำถามแล้ว', 'ok'); }, undo: d => { FX.exit = 'hold'; const g = E.live.log.find(x => x.id === d.id); if (g) ex('undo', g.uid); E.undo(d.id); soon(); toast('เอากลับมาตอบแล้ว', 'ok'); },
  grant: d => { const m = E.live.chat.find(x => x.id === d.id); if (!m) return; const s = E.live.session; sheet(() => choosePkg('ส่งเข้าคิว', esc(m.text), 'grant2', d.id, (s && s.uid === m.uid ? [['session', 'เพิ่มเป็นคำถามเหมาไลฟ์', '#ffc25c']] : []).concat(cfg.pkgs.map(p => [p.id, p.label, p.color])))); },
  grant2: d => { E.grant(d.id, d.v); shut(); soon(); toast('เข้าคิวแล้ว', 'ok'); },
  pick: d => { const cur = E.giftPkg(d.v); sheet(() => choosePkg(esc(d.v), 'คนที่ส่งมาแล้วจะปรับตามให้ด้วย', 'assign', d.v, cfg.pkgs.filter(p => p.kind === 'gift').map(p => [p.id, p.label, p.color, p === cur ? 'ใช้อยู่' : '']).concat([['', 'ไม่นับเป็นคิว', '#b9a3a0', cur ? '' : 'ใช้อยู่'], ['+', 'สร้างแพ็กเกจใหม่', '#2b1118']]))); },
  assign: d => { let id = d.v; if (id === '+') { const p = { id: Queue.rid(), kind: 'gift', match: '', label: d.id, color: Queue.PALETTE[cfg.pkgs.length % 7], jump: false, minutes: 0 }; cfg.pkgs.push(p); id = p.id; } E.assignGift(d.id, id || null); shut(); cloudSave(); soon(); page(); toast('บันทึกแล้ว', 'ok'); },
  startbuy: d => { if (!E.startBuy(d.id)) toast('มีคนเหมาไลฟ์อยู่ กดจบเหมาก่อน', 'bad'); soon(); }, bnext: (d, el) => { FX.wave(el); FX.burst(el); E.buyNext(1); soon(); }, bprev: () => { E.buyNext(-1); soon(); }, focus: d => { FX.exit = 'hold'; E.buyFocus(d.v); soon(); },
  buymenu: () => sheet(() => E.live.session ? head('เวลาเหมาไลฟ์') + [[-1, 'ลด 1 นาที'], [1, 'เพิ่ม 1 นาที'], [5, 'เพิ่ม 5 นาที']].map(x => '<button class="do" data-a="badd" data-v="' + x[0] + '">' + ico('clock') + '<span>' + x[1] + '</span></button>').join('') + '<hr><button class="do red" data-a="bend">' + ico('x') + '<span>จบเหมาไลฟ์</span></button>' : ''),
  badd: d => { E.buyAdd(+d.v); soon(); }, bend: () => { E.buyEnd(); shut(); soon(); toast('จบเหมาไลฟ์แล้ว', 'ok'); },
  tpl: d => { ov.tpl = d.v; saveOv(); tplMark(); },
  ovshape: d => { ovShape = d.v; if (isNewTpl()) { ov.tpl = d.v + ov.tpl.slice(1); saveOv(); } pageOverlay(); },
  guide: d => { guide = d.v; pageOverlay(); }, ncount: d => { ov.nextCount = +d.v; saveOv(); document.querySelectorAll('[data-a=ncount]').forEach(b => b.classList.toggle('on', b.dataset.v === d.v)); },
  copy: () => copy(ovUrl()), copyscreen: () => copy(ovUrl('&screen=1')), screen: () => { location.href = ovUrl('&screen=1'); }, testcall() { ovTest = Date.now(); preview(true); pushOv(); toast('ส่งไปที่ overlay แล้ว', 'ok'); },
  async newtoken(d, el) { if (!sure(el, 'แตะอีกครั้งเพื่อยืนยัน')) return; const t = Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2, '0')).join(''); const r = await sb.from('overlay_feed').update({ token: t }).eq('user_id', me.id); if (r.error) return toast('เปลี่ยนไม่สำเร็จ', 'bad'); ovToken = t; pageOverlay(); toast('เปลี่ยนลิงก์แล้ว อย่าลืมวางลิงก์ใหม่', 'ok'); },
  pkg: d => editPkg(+d.v), newpkg: () => sheet(() => head('เพิ่มแพ็กเกจ', 'ลูกค้าเข้าคิวแพ็กเกจนี้ด้วยวิธีไหน') + [['gift', gImg('Heart Me', '', 'gi'), 'ส่งของขวัญ', 'เลือกของขวัญจากรูป ตั้งชื่อและสีเองได้'], ['text', '<em class="gi">💚</em>', 'พิมพ์คำในแชท', 'เช่น โอนทาง LINE แล้วพิมพ์ 💚'], ['buy', gImg('Relaxed Goose', '', 'gi'), 'เหมาไลฟ์ จับเวลา', 'ส่งของขวัญชิ้นใหญ่ แล้วจับเวลาให้']].map(o => '<button class="do opt" data-a="newpkg2" data-v="' + o[0] + '">' + o[1] + '<span class="grow">' + o[2] + '<br><small>' + o[3] + '</small></span>' + ico('chev') + '</button>').join('')),
  newpkg2: d => { if (d.v !== 'text') return giftPick(-1, d.v === 'buy'); cfg.pkgs.push({ id: Queue.rid(), kind: 'text', match: '', label: 'โอน LINE', color: Queue.PALETTE[cfg.pkgs.length % 7], jump: false, minutes: 0 }); cloudSave(); editPkg(cfg.pkgs.length - 1); },
  gpick: d => giftPick(+d.id), gmore: () => { gp.n += 120; gridDraw(); }, gcost: (d, el) => { gp.c = d.v; gp.n = 60; Array.from(el.parentNode.children).forEach(b => { b.className = b === el ? 'on' : ''; b.setAttribute('aria-pressed', b === el); }); gridDraw(); $('#sheetIn').scrollTop = 0; },
  gtap: d => { const n = d.v, o = cfg.pkgs.find((p, k) => p.kind === 'gift' && k !== gp.i && Queue.names(p.match).some(x => low(x) === low(n))); if (o) return toast(n + ' ใช้อยู่ใน ' + o.label + ' ถ้าจะย้าย ให้เอาออกจากแพ็กเกจนั้นก่อน'); if (inSel(n)) gp.sel = gp.sel.filter(x => low(x) !== low(n)); else gp.sel.push(n); const hit = Array.from(document.querySelectorAll('#ggrid .gc')).filter(b => b.dataset.v === n)[0]; if (hit) { hit.classList.toggle('on', inSel(n)); hit.setAttribute('aria-pressed', inSel(n)); $('#gbot').innerHTML = giftBar(); } else { gp.top = null; gp.q = ''; $('#gq').value = ''; gridDraw(); } },
  gok: () => { if (!gp || !gp.sel.length) return; let i = gp.i; if (i < 0) { cfg.pkgs.push({ id: Queue.rid(), kind: 'gift', match: '', label: gp.buy ? 'เหมาไลฟ์' : gp.sel[0].slice(0, 40), color: Queue.PALETTE[cfg.pkgs.length % 7], jump: gp.buy, minutes: gp.buy ? 30 : 0 }); i = cfg.pkgs.length - 1; } setMatch(cfg.pkgs[i], gp.sel); gp = null; cloudSave(); editPkg(i); },
  gdrop: d => { const p = cfg.pkgs[+d.id]; setMatch(p, Queue.names(p.match).filter(x => x !== d.v)); cloudSave(); drawSheet(); },
  pmove: d => { const i = +d.id, j = i + +d.v; if (!cfg.pkgs[j]) return; const p = cfg.pkgs[i]; cfg.pkgs[i] = cfg.pkgs[j]; cfg.pkgs[j] = p; cloudSave(); const y = $('#sheetIn').scrollTop; editPkg(j); $('#sheetIn').scrollTop = y; },
  color: d => { cfg.pkgs[+d.id].color = d.v; cloudSave(); drawSheet(); }, delpkg: (d, el) => { if (!sure(el, 'แตะอีกครั้งเพื่อลบ')) return; cfg.pkgs.splice(+d.id, 1); cloudSave(); shut(); },
  view: () => { if (!me) return toast('เข้าสู่ระบบก่อน', 'bad'); shut(); setRole('view'); }, connect2: () => { shut(); connect(true); }, main: () => setRole('main'), vdone: (d, el) => { el.disabled = true; same.stage = ''; FX.wave(el); FX.burst(el, 24); send('v2act', { k: 'done', id: d.id }); }, vnext: (d, el) => { el.disabled = true; same.stage = ''; FX.wave(el); send('v2act', { k: 'next' }); },
  bg: (d, el) => { if (look.bg === d.v) return; FX.theme(el, () => { look.bg = d.v; store.set('tarot.v2.look', look); applyLook(); document.querySelectorAll('.bgs button').forEach(b => { const on = b.dataset.v === d.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); same.queue = same.stage = ''; loginArt(); if (role === 'view') stage(); else render(); }); },
  themes: () => sheet(() => head('ธีม', 'เปลี่ยนเฉพาะเครื่องนี้') + themePick(), true),
  sum: () => sheet(() => head('สรุปไลฟ์นี้') + EX.sumHtml() + '<button class="btn pri" data-a="sumcopy" style="width:100%;margin-top:16px">คัดลอกสรุป</button>', true), sumcopy: () => copy(EX.sumText()),
  note: d => { const u = E.live.users[d.id] || { name: d.id }; sheet(() => head('โน้ตของ ' + esc(u.name), 'เก็บในเครื่องนี้เท่านั้น ลูกค้าไม่เห็น') + '<textarea data-n="' + esc(d.id) + '" maxlength="600" aria-label="โน้ต" placeholder="เช่น ถามเรื่องงาน ไพ่ออก The Sun บอกว่าได้ช่วงมีนา">' + esc(EX.note(d.id)) + '</textarea><button class="btn pri" data-a="shut" style="width:100%;margin-top:12px">เสร็จแล้ว</button>', true); },
  demo: startDemo, clear(d, el) { if (!sure(el, 'แตะอีกครั้งเพื่อล้างคิวทั้งหมด')) return; E.live = Queue.emptyLive(); soon(); page(); toast('ล้างคิวแล้ว', 'ok'); },
  async logout() { halt(); store.del('tarot.v2.on'); cloudReady = false; ovToken = null; cfg.key = ''; save(); await sb.auth.signOut(); setConn('idle', 'ยังไม่ได้เชื่อมต่อ'); setMe(null); },
  install() { if (installEv) { installEv.prompt(); installEv = null; } }, debug: () => { const t = VERSION + ' ' + navigator.userAgent + '\n' + JSON.stringify(dbg.types, null, 1) + '\nของขวัญล่าสุด: ' + JSON.stringify(dbg.gift || null).slice(0, 1500); sheet(() => head('ข้อมูลสำหรับแก้ปัญหา', 'แคปหน้านี้ส่งมาได้') + '<pre style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px">' + esc(t) + '</pre>', true); },
};
document.addEventListener('click', e => { if (e.target.id === 'sheet') return shut(); const el = e.target.closest('[data-a]'); if (el && A[el.dataset.a]) A[el.dataset.a](el.dataset, el); });
document.addEventListener('input', e => {
  const el = e.target, v = el.type === 'checkbox' ? el.checked : el.type === 'number' || el.id === 'pw' ? Math.max(0, +el.value || 0) : el.value;
  if (el.id === 'gq') { if (gp) { gp.q = el.value; gp.n = 60; gridDraw(); } return; }
  if (el.dataset.n != null) ex2('setNote', el.dataset.n, el.value); else if (el.dataset.p) { const a = el.dataset.p.split('.'), p = cfg.pkgs[+a[0]]; if (a[1] === 'showMenu') p.hideMenu = !v; else p[a[1]] = v; cloudSave(); if (a[1] === 'label' && $('#pvl')) $('#pvl').textContent = v; else if (a[1] === 'color') { el.parentNode.style.background = v; Array.from(el.parentNode.parentNode.children).forEach(b => b.classList.toggle('on', b === el.parentNode)); const k = document.querySelector('.pvw .pki'); if (k) k.style.setProperty('--pc', v); } }
  else if (el.dataset.c) { const k = el.dataset.c; if (k.indexOf('ex.') === 0) { ex2('set', k.slice(3), v); same.queue = ''; soon(); } else if (k === 'look.move') { look.move = v; store.set('tarot.v2.look', look); applyLook(); } else if (k === 'ov.bottom') { ov.align = v ? 'bottom' : 'top'; saveOv(); } else if (k.indexOf('ov.') === 0) { ov[k.slice(3)] = v; saveOv(); } else { cfg[k] = k === 'key' || k === 'username' ? String(v).trim() : v; cloudSave(); if (k === 'awake' && v) awake(); } }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetFn) shut(); if (e.key === 'Enter' && e.target.id === 'un') connect(); });

// ---------- นาฬิกา ----------
setInterval(() => {
  document.querySelectorAll('.cd[data-end]').forEach(el => { const ms = +el.dataset.end - Date.now(); el.textContent = ms > 0 ? mmss(ms) : 'หมดเวลา'; el.classList.toggle('over', ms <= 0); const tb = el.dataset.tt && el.closest('.buy').querySelector('.tb'); if (tb) tb.style.transform = 'scaleX(' + Math.max(0, Math.min(1, ms / el.dataset.tt)).toFixed(3) + ')'; });
  const s = E.live.session; if (!s || role !== 'main') return; const ms = s.end - Date.now();
  if (!s.soon && ms > 0 && ms < 60000 && s.total > 90000) { s.soon = true; ding(); toast('เหมาไลฟ์เหลือ 1 นาที'); save(); }
  if (!s.over && ms <= 0) { s.over = true; ding(3); toast('หมดเวลาเหมาไลฟ์', 'bad'); save(); }
}, 1000);
setInterval(() => { if (role === 'main' && !document.hidden && (tab === 'queue' || tab === 'chat')) feedList(); }, 30000);

// ---------- ปุ่มย้อนกลับ Android / กลับเข้าแอป / ติดตั้ง ----------
let exitAt = 0; history.replaceState({ r: 1 }, ''); history.pushState({ g: 1 }, '');
window.addEventListener('popstate', () => { if (sheetFn) shut(); else if (tab !== 'queue') go('queue'); else if (Date.now() - exitAt > 2000) { exitAt = Date.now(); toast('กดย้อนกลับอีกครั้งเพื่อออก'); } else { history.back(); return; } history.pushState({ g: 1 }, ''); });
document.addEventListener('visibilitychange', () => { if (document.hidden) return; awake(); resume(); if (me && roomSt !== 'SUBSCRIBED') join(); });
window.addEventListener('online', resume);
let installEv = null; window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

loginArt(); render(); if (role === 'view') setRole('view');
if (sb) { sb.auth.getSession().then(r => setMe(r.data.session && r.data.session.user)); sb.auth.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_OUT') setMe(null); }); } else resume();
})();
