// เก็บหน้าแอปไว้เปิดได้ทันที โหลดของใหม่ก่อนเสมอ
const C = 'tarot-gift-v3.5';
const FILES = ['./', 'index.html', 'app.css', 'fx.css', 'surface.css', 'themes.css', 'art.css', 'polish.css', 'fonts.css', 'gsap.min.js', 'bg.js', 'art.js', 'fx.js', 'extras.js', 'card-192.png', 'app.js', 'engine.js', 'gifts.js', 'manifest.json', 'icon-192.png', 'supabase.js', 'config.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/overlay.html')) return;   // ลิงก์ overlay มีรหัสลับ ไม่เก็บ
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request)));
});
