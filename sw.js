// เปลี่ยนเลขเวอร์ชันนี้ทุกครั้งที่อัปเดตไฟล์ เพื่อให้เครื่องแจ้ง "มีเวอร์ชันใหม่"
const CACHE = 'pos-v12';
const SHELL = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); });
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // ออนไลน์: ใช้ไฟล์ล่าสุด (รอไม่เกิน 4 วินาที) / ออฟไลน์: ใช้ไฟล์ที่เก็บไว้
    e.respondWith(Promise.race([
      fetch(r, { cache: 'no-cache' }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; }),
      new Promise((_, no) => setTimeout(() => no(), 4000))
    ]).catch(() => caches.match(r, { ignoreSearch: true })));
  } else if (['fonts.googleapis.com', 'fonts.gstatic.com', 'lh3.googleusercontent.com'].indexOf(u.hostname) >= 0) {
    // ฟอนต์และรูปเมนู: ใช้ที่เก็บไว้ก่อน (ออฟไลน์ยังเห็นรูป)
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; }).catch(() => m)));
  }
});
