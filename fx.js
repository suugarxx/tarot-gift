/* การเคลื่อนไหวของหน้าจอ — ทำหลังข้อมูลเปลี่ยนแล้วเท่านั้น ถ้าไฟล์นี้พัง คิวยังทำงานปกติ */
window.makeFX = function (look) {
'use strict';
const on = () => look.move && !!window.gsap && !document.hidden && !matchMedia('(prefers-reduced-motion:reduce)').matches;
const mid = el => { const b = el ? el.getBoundingClientRect() : null; return b && b.width ? [b.left + b.width / 2, b.top + b.height / 2] : [innerWidth / 2, innerHeight * .14]; };
const FX = {
  on, exit: '',
  wave(el, s) { if (!window.BG || !on()) return; const p = mid(el); BG.pulse(p[0], p[1], s); },
  /* เศษตามธีมกระจายจากปุ่ม: กลีบ ประกายเทียน หยดน้ำ ดาว ... */
  burst(el, n) {
    if (!on()) return; const p = mid(el), box = document.createElement('div'); box.className = 'fxb'; box.setAttribute('aria-hidden', 'true'); document.body.appendChild(box);
    for (let i = 0; i < (n || 18); i++) {
      const d = document.createElement('i'), a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 170, z = .5 + Math.random(); d.className = 'v' + (i % 3); box.appendChild(d);
      gsap.set(d, { x: p[0], y: p[1], scale: 0, rotation: Math.random() * 360 });
      gsap.timeline().to(d, { x: p[0] + Math.cos(a) * r, y: p[1] + Math.sin(a) * r * .8 - 40, scale: z, rotation: '+=' + (Math.random() * 260 - 130), duration: .5, ease: 'power3.out' }).to(d, { y: '+=' + (90 + Math.random() * 120), x: '+=' + (Math.random() * 60 - 30), rotation: '+=160', scale: 0, duration: .8 + Math.random() * .5, ease: 'power1.in' }, '-=.08');
    }
    setTimeout(() => box.remove(), 2200);
  },
  /* คำถามค่อยๆ ขึ้นทีละคำ */
  words(q, wait) {
    if (!q || q.children.length || !window.Intl || !Intl.Segmenter) { if (q) gsap.from(q, { opacity: 0, y: 14, duration: .4, delay: wait, clearProps: 'all' }); return; }
    const t = q.textContent, seg = Array.from(new Intl.Segmenter('th', { granularity: 'word' }).segment(t), x => x.segment); if (seg.length > 60) return;
    q.textContent = ''; seg.forEach(w => { const s = document.createElement('span'); s.textContent = w; s.style.display = /^\s+$/.test(w) ? 'inline' : 'inline-block'; q.appendChild(s); });
    gsap.from(q.children, { opacity: 0, y: 18, duration: .42, delay: wait, stagger: Math.min(.045, .5 / seg.length), ease: 'back.out(1.6)', onComplete: () => { if (q.isConnected) q.textContent = t; } });
  },
  /* เปลี่ยนเนื้อหา แล้วให้การ์ดกับแถวเคลื่อนจากที่เดิมไปที่ใหม่ */
  swap(box, html, kind) {
    if (!on() || !box.offsetParent || !box.firstChild) { box.innerHTML = html; FX.exit = ''; return; }
    const SEL = '.now[data-k],.big[data-k]', old = {}, stage = box.id === 'stage'; let card = box.querySelector(SEL), ghost = null, cr = null;
    box.querySelectorAll('.it[data-id]').forEach(e => { old[e.dataset.id] = e.getBoundingClientRect(); });
    if (card) { cr = card.getBoundingClientRect(); ghost = card.cloneNode(true); }
    const was = card && card.dataset.k, how = FX.exit; FX.exit = ''; box.innerHTML = html;
    try {
      card = box.querySelector(SEL); const k = card && card.dataset.k, moved = was !== k, out = moved && was;
      if (out) {
        ghost.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); ghost.querySelectorAll('[data-a]').forEach(e => e.removeAttribute('data-a')); ghost.removeAttribute('data-k'); ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true;
        ghost.classList.add('ghost'); if (stage) ghost.classList.add('gs'); ghost.style.cssText = 'left:' + cr.left + 'px;top:' + cr.top + 'px;width:' + cr.width + 'px;height:' + cr.height + 'px'; document.body.appendChild(ghost);
        const done = () => ghost.remove(), tl = gsap.timeline({ onComplete: done }); gsap.set(ghost, { transformPerspective: 1100 });
        if (how === 'hold') tl.to(ghost, { y: 100, scale: .9, rotationX: -24, opacity: 0, duration: .36, ease: 'power2.in' });
        else if (stage) tl.to(ghost, { y: -70, opacity: 0, duration: .32, ease: 'power2.in' });
        else tl.to(ghost, { y: -26, rotationY: 90, scale: .92, duration: .22, ease: 'power2.in' }).add(() => ghost.classList.add('flip')).fromTo(ghost, { rotationY: -90 }, { rotationY: 0, scale: .8, y: -44, duration: .24, ease: 'power2.out' })
          .to(ghost, { x: innerWidth - cr.left - cr.width * .3, y: -cr.top - cr.height * .5, rotation: 28, scale: .28, duration: .5, ease: 'power2.in' }, '+=.04');
        setTimeout(done, 1800);
      }
      if (moved && card) {
        const from = old[k], b = card.getBoundingClientRect(), wait = out ? (how === 'hold' || stage ? .16 : .3) : 0;
        gsap.fromTo(card, { y: from ? Math.min(from.top - b.top, 420) : stage ? 60 : 70, rotationX: stage ? 0 : -32, scale: from ? .9 : .96, opacity: 0, transformPerspective: 1100, transformOrigin: '50% 100%' }, { y: 0, rotationX: 0, scale: 1, opacity: 1, duration: .7, delay: wait, ease: 'back.out(1.3)', clearProps: 'all' });
        const s = document.createElement('i'); s.className = 'sheen'; if (!stage && !card.classList.contains('empty')) { card.appendChild(s); gsap.fromTo(s, { xPercent: -160 }, { xPercent: 420, duration: .9, delay: wait + .35, ease: 'power1.inOut', onComplete: () => s.remove() }); }
        const av = card.querySelector('.av'); if (av) gsap.from(av, { scale: 0, rotation: -90, duration: .55, delay: wait + .16, ease: 'back.out(2)', clearProps: 'all' });
        const ac = card.querySelector('.acts'); if (ac) gsap.from(ac.children, { y: 16, opacity: 0, duration: .35, delay: wait + .34, stagger: .06, ease: 'power2.out', clearProps: 'all' });
        const q = card.querySelector('.qq'); if (q) FX.words(q, wait + .2);
      }
      let n = 0; box.querySelectorAll('.it[data-id]').forEach((e, i) => { const b = e.getBoundingClientRect(), o = old[e.dataset.id]; if (b.bottom < -80 || b.top > innerHeight + 80) return;
        if (o) { const dy = o.top - b.top; if (Math.abs(dy) > 2 && Math.abs(dy) < 900) gsap.from(e, { y: dy, duration: .55, delay: Math.min(i, 6) * .025, ease: 'back.out(1.15)', clearProps: 'transform' }); }
        else if (n++ < 8) { gsap.from(e, { x: kind === 'feed' ? -22 : 56, opacity: 0, duration: .45, delay: n * .035, ease: 'power3.out', clearProps: 'transform,opacity' }); if (kind !== 'feed' && was) { e.classList.add('fresh'); setTimeout(() => e.classList.remove('fresh'), 1600); } } });
    } catch (e) { document.querySelectorAll('.ghost').forEach(x => x.remove()); }
  },
  /* เปลี่ยนธีม: วงกลมขยายจากจุดที่แตะ */
  theme(el, fn) {
    if (!on() || !document.startViewTransition) { fn(); return; } const p = mid(el), r = Math.hypot(Math.max(p[0], innerWidth - p[0]), Math.max(p[1], innerHeight - p[1]));
    const v = document.startViewTransition(fn); v.ready.then(() => document.documentElement.animate({ clipPath: ['circle(0 at ' + p[0] + 'px ' + p[1] + 'px)', 'circle(' + r + 'px at ' + p[0] + 'px ' + p[1] + 'px)'] }, { duration: 700, easing: 'cubic-bezier(.5,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  }
};
return FX;
};
