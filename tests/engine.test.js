// รัน: node tests/engine.test.js
const Q = require('../engine.js'), assert = require('assert');
let clock;
function mk(cfg) {
  clock = 1e12; const c = Object.assign(Q.defaultCfg(), cfg);
  c.pkgs.push({ id: 'buy', kind: 'gift', match: 'Corgi', label: 'เหมา 30', color: '#f90', jump: true, minutes: 30 });
  const ev = [], E = Q.create(c, Q.emptyLive(), { now: () => clock, emit: (k, d) => ev.push([k, d]) }); E.ev = ev;
  E.c = (u, t) => { clock += 1000; E.chat({ id: u, name: u }, t); }; E.g = (u, g, n = 1) => { clock += 1000; E.gift({ id: u, name: u }, g, 1, n, ''); };
  E.o = () => { const v = E.view(); return [v.now, ...v.line].filter(Boolean).map(x => x.name).join(''); };
  E.id = u => E.openOf(u)[0].id; return E;
}
const tests = {
  'ถามหลังส่ง เข้าคิวตามเวลาที่ถาม'() { const E = mk(); E.g('A', 'Heart Me'); E.g('B', 'Doughnut'); assert.equal(E.o(), ''); E.c('B', 'งานจะได้ไหม'); E.c('A', 'แฟนเก่าจะกลับมาไหม'); assert.equal(E.o(), 'BA'); },
  'ไม่เอาข้อความก่อนส่ง แต่ตั้งให้ย้อนได้'() { let E = mk(); E.c('A', 'งานจะได้ไหม'); E.g('A', 'Heart Me'); assert.equal(E.o(), ''); E = mk({ preWindow: 30 }); E.c('A', 'งานจะได้ไหม'); E.g('A', 'Heart Me'); assert.equal(E.o(), 'A'); },
  'พิมพ์คำถามเดิมซ้ำหลังส่ง ต้องเข้าคิว'() { const E = mk(); E.c('A', 'งานจะได้ไหม'); E.g('A', 'Heart Me'); E.c('A', 'งานจะได้ไหม'); assert.equal(E.o(), 'A'); assert.equal(E.live.chat.length, 1); },
  'ลัดคิวไม่แซงคนที่กำลังตอบ'() { const E = mk(); for (const u of 'ABC') { E.g(u, 'Heart Me'); E.c(u, u + ' งานไหม'); } E.g('V', 'Hand Heart'); E.c('V', 'เรื่องงาน'); E.g('W', 'Hand Heart'); E.c('W', 'เรื่องเงิน'); assert.equal(E.o(), 'AVWBC'); E.done(E.id('A')); assert.equal(E.view().now.name, 'V'); },
  'ลัดคิวเรียงตามลำดับแพ็กเกจ แบบระบบเก่า'() {
    const names = ['Glitter Bow', 'Hand Heart', 'LINE', 'Doughnut', 'Heart Me'], set = E => { E.cfg.pkgs = names.map((g, i) => ({ id: 'k' + i, kind: g === 'LINE' ? 'text' : 'gift', match: g === 'LINE' ? '💚' : g, label: g, color: '#fff', jump: i < 4, minutes: 0 })); return E; };
    const add = (E, u, k) => { if (k === 2) E.c(u, '💚 งานจะได้ไหม ' + u); else { E.g(u, names[k]); E.c(u, 'งานจะได้ไหม ' + u); } };
    let E = set(mk()); [4, 4, 3, 1, 3, 2, 0, 1].forEach((k, i) => add(E, 'ABCDEFGH'[i], k)); assert.equal(E.o(), 'AGDHFCEB');
    let s = 7; const rnd = n => (s = (s * 16807) % 2147483647) % n;      // สุ่มคนเข้าและตอบสลับกัน คิวที่รอต้องเรียงตามแพ็กเกจ แล้วตามเวลาเสมอ
    for (let r = 0; r < 60; r++) { E = set(mk()); let n = 0; for (let j = 0; j < 30; j++) { if (rnd(3)) add(E, 'u' + (n++), rnd(5)); else if (E.view().now) E.done(E.view().now.id);
      const l = E.view().line.map(x => [names.indexOf(x.pkg), +x.name.slice(1)]); assert.deepEqual(l, l.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])); } }
    E = set(mk()); [4, 3, 3].forEach((k, i) => add(E, 'ABC'[i], k)); E.move(E.id('C'), -1); add(E, 'D', 0); assert.equal(E.o()[0], 'A'); assert(E.o().indexOf('C') < E.o().indexOf('B'));
  },
  'กุหลาบไม่นับ แล้วผูกแพ็กเกจย้อนหลังได้'() { const E = mk(); E.g('A', 'Rose', 2); assert.equal(E.openOf('A').length, 0); E.assignGift('Rose', 'yesno'); assert.equal(E.openOf('A')[0].left, 2); E.c('A', 'งานไหม'); E.assignGift('Rose', null); assert.equal(E.view().now.name, 'A'); const F = mk(); F.g('B', 'Heart Me'); F.c('B', 'รักไหม'); F.g('A', 'Doughnut'); F.c('A', 'งานไหม'); F.assignGift('Doughnut', null); assert.equal(F.o(), 'B'); F.assignGift('Doughnut', 'short'); assert.equal(F.view().wait.length, 1); },
  'คุยเล่นไม่เป็นคำถาม / คำถามจริงแทนข้อความไม่ชัด'() { const E = mk(); E.g('A', 'Heart Me'); E.c('A', 'ส่งแล้วค่ะ'); E.c('A', '555555'); assert.equal(E.o(), ''); E.c('A', 'มินนี่ เกิดวันจันทร์'); assert.equal(E.view().now.sure, false); E.c('A', 'คนคุยจริงใจไหม'); assert.equal(E.view().now.q, 'คนคุยจริงใจไหม'); E.c('A', 'แล้วงานล่ะจะได้ไหม'); assert.equal(E.view().now.q, 'คนคุยจริงใจไหม'); },
  '2 สิทธิ์ 2 คำถาม'() { const E = mk(); E.g('A', 'Heart Me', 2); E.c('A', 'ข้อหนึ่ง งานไหม'); E.g('B', 'Heart Me'); E.c('B', 'รักไหม'); E.c('A', 'ข้อสอง เงินไหม'); E.done(E.id('A')); assert.equal(E.o(), 'BA'); assert.equal(E.view().line[0].q, 'ข้อสอง เงินไหม'); E.done(E.id('B')); E.done(E.id('A')); assert.equal(E.o(), ''); assert.equal(E.openOf('A').length, 0); },
  'ส่งรอบใหม่หลังตอบ ใช้คำถามใหม่'() { const E = mk(); E.g('A', 'Heart Me'); E.c('A', 'งานไหม'); E.done(E.id('A')); E.c('A', 'ขอบคุณค่ะ'); E.g('A', 'Heart Me'); assert.equal(E.o(), ''); E.c('A', 'รักไหม'); assert.equal(E.view().now.q, 'รักไหม'); },
  '💚 ทุกแบบ'() { const E = mk(); E.c('A', '💚เนย สอง งั้นในใจเขาเราเป็นอันดับท็อปๆมั้ยคะ'); assert(E.view().now.slip); E.c('B', 'บี/งานจะได้ไหม'); E.c('B', '💚'); assert.equal(E.o(), 'AB'); E.c('C', '💚 โอนแล้วค่ะ'); assert.equal(E.o(), 'AB'); assert.equal(E.view().wait.length, 1); E.c('C', 'ซี/รักไหม'); assert.equal(E.o(), 'ABC'); E.c('A', '💚'); assert.equal(E.openOf('A')[0].left, 1); E.done(E.id('A')); E.c('A', 'เอ/เงินไหม'); E.c('A', '💚'); assert.equal(E.o(), 'BCA'); E.cancel(E.id('C')); assert.equal(E.o(), 'BA'); },
  'พัก แล้วกลับมาต่อจากคนที่กำลังตอบ'() { const E = mk(); for (const u of 'ABC') { E.g(u, 'Heart Me'); E.c(u, u + ' งานไหม'); } E.hold(E.id('A')); assert.equal(E.o(), 'BC'); E.c('A', 'โอเคค่ะ'); assert.equal(E.o(), 'BC'); E.c('A', 'เขาจะทักไหม'); assert.equal(E.o(), 'BAC'); assert.equal(E.view().line[0].q, 'เขาจะทักไหม'); },
  'เลิกทำ / ขึ้นตอนนี้ / เลื่อน'() { const E = mk(); for (const u of 'ABCD') { E.g(u, 'Heart Me'); E.c(u, u + ' งานไหม'); } E.done(E.id('A')); assert.equal(E.o(), 'BCD'); E.undo(); assert.equal(E.o(), 'ABCD'); assert.equal(E.view().now.q, 'A งานไหม'); E.toNow(E.id('C')); assert.equal(E.o(), 'CABD'); E.move(E.id('D'), -1); assert.equal(E.o(), 'CADB'); E.g('E', 'Heart Me'); E.c('E', 'รักไหม'); assert.equal(E.o(), 'CADBE'); },
  'ปักคอมเมนต์เอง'() { const E = mk(); E.c('A', 'สวัสดี'); E.grant(E.live.chat[0].id, 'line'); assert.equal(E.view().now.q, 'สวัสดี'); assert.equal(E.view().now.slip, false); },
  'เหมาไลฟ์'() { const E = mk(); E.g('A', 'Heart Me'); E.c('A', 'งานไหม'); E.g('B', 'Corgi', 2); assert.equal(E.o(), 'AB'); E.c('B', 'ข้อ1 รักไหม'); E.toNow(E.id('B')); assert(E.startBuy(E.view().now.id)); let v = E.view(); assert.equal(v.buy.total, 60 * 60e3); assert.equal(v.buy.q, 'ข้อ1 รักไหม'); assert.equal(v.now.name, 'A'); E.c('B', 'ข้อ2 งานไหม'); E.c('B', 'น่ารักมากค่ะ'); E.c('B', 'ข้อ3 เงินไหม'); v = E.view(); assert.equal(v.buy.q, 'ข้อ1 รักไหม'); assert.equal(v.buy.more, 2); E.buyNext(1); assert.equal(E.view().buy.q, 'ข้อ2 งานไหม'); E.buyNext(-1); E.buyNext(1); E.buyNext(1); E.buyNext(1); assert.equal(E.buyIsTop(), false); E.c('B', 'ข้อ4 สอบไหม'); assert.equal(E.view().buy.q, 'ข้อ4 สอบไหม'); E.buyEnd(); assert.equal(E.view().buy, null); },
  'ส่งของขวัญเพิ่มตอนรอ ไม่เสียคิว'() { const E = mk(); for (const u of 'AB') { E.g(u, 'Heart Me'); E.c(u, u + ' งานไหม'); } E.g('A', 'Heart Me'); assert.equal(E.o(), 'AB'); assert.equal(E.view().now.left, 2); },
  'บันทึกแล้วโหลดกลับได้'() { const E = mk(); E.g('A', 'Heart Me'); E.c('A', 'งานไหม'); const F = Q.create(E.cfg, JSON.parse(JSON.stringify(E.live)), { now: () => clock }); F.chat({ id: 'B', name: 'B' }, '💚 รักไหม'); assert.equal(F.view().line[0].name, 'B'); F.done(F.view().now.id); assert.equal(F.view().now.name, 'B'); },
};
let bad = 0; for (const [n, f] of Object.entries(tests)) { try { f(); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.stack.split('\n').slice(0, 6).join('\n')); } }
process.exit(bad ? 1 : 0);
