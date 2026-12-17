// Service Worker HPM284 Audit · v8
// - Aplikasi tetap bisa dibuka tanpa sinyal: file aplikasi disimpan di HP,
//   tetapi selama ada sinyal selalu diambil versi terbaru dari server.
// - Menampilkan notifikasi push Food Safety dan membuka aplikasi saat notifikasi diketuk.

const CACHE = 'hpm284-app-v8';
const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/';
const APP_FILES = [
  '/index.html', '/app.js', '/style.css', '/manifest.json',
  '/icon-192.png', '/icon-512.png', '/hypermart-logo.png',
  FIREBASE_SDK + '10.12.0/firebase-app.js',
  FIREBASE_SDK + '10.12.0/firebase-firestore.js',
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  // Satu file gagal disimpan tidak boleh menggagalkan pemasangan,
  // karena notifikasi push bergantung pada service worker ini.
  e.waitUntil(caches.open(CACHE).then((cache) => Promise.allSettled(APP_FILES.map((url) => cache.add(url)))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.href.startsWith(FIREBASE_SDK)) { e.respondWith(cacheFirst(req)); return; }
  // Database, API dan situs lain lewat langsung tanpa disimpan.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(networkFirst(req));
});

// File SDK Firebase memakai nomor versi di alamatnya, jadi isinya tidak pernah berubah.
async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

// File aplikasi: utamakan versi terbaru dari server. Kalau tidak ada sinyal,
// atau server tidak menjawab dalam 5 detik, pakai salinan yang tersimpan di HP.
async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  const key = req.mode === 'navigate' ? '/index.html' : req;
  const network = fetch(req).then((res) => {
    if (res.ok && res.type === 'basic' && !res.redirected) cache.put(key, res.clone());
    return res;
  });
  network.catch(() => {});
  try {
    return await Promise.race([
      network,
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000)),
    ]);
  } catch {
    const hit = await cache.match(key, { ignoreSearch: true });
    return hit || network;
  }
}

// ---------------- NOTIFIKASI PUSH ----------------
self.addEventListener('push', (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { data = { body: e.data ? e.data.text() : '' }; }
  const title = data.title || 'HPM284 Audit';
  e.waitUntil(self.registration.showNotification(title, {
    body: data.body || '',
    icon: '/icon-192.png',
    tag: data.tag || 'hpm284',
    renotify: true,
    vibrate: [120, 60, 120],
    data: { url: data.url || '/' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  e.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin === self.location.origin && 'focus' in client) {
        client.postMessage({ type: 'open-view', url });
        return client.focus();
      }
    }
    return self.clients.openWindow(url);
  })());
});

// Browser kadang mengganti langganan push; daftarkan ulang ke server agar HP tetap menerima notifikasi.
self.addEventListener('pushsubscriptionchange', (e) => {
  e.waitUntil((async () => {
    const old = e.oldSubscription;
    let sub = e.newSubscription;
    if (!sub) {
      let options = old && old.options;
      if (!options || !options.applicationServerKey) {
        const cfg = await fetch('/api/fs?action=config').then((r) => r.json());
        if (!cfg.publicKey) return;
        const pad = '='.repeat((4 - (cfg.publicKey.length % 4)) % 4);
        const raw = atob((cfg.publicKey + pad).replace(/-/g, '+').replace(/_/g, '/'));
        options = { userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, (c) => c.charCodeAt(0)) };
      }
      sub = await self.registration.pushManager.subscribe(options);
    }
    await fetch('/api/fs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'resubscribe', oldEndpoint: old && old.endpoint, subscription: sub.toJSON() }),
    });
  })());
});
