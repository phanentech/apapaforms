/* Harvesters Apapa MIS — offline app shell (service worker)
 * Only used when index.html is hosted on your own domain (Netlify, Vercel, GitHub Pages, cPanel…).
 * Put this file next to index.html. Google Apps Script does not allow service workers, so it is not
 * needed there.
 *
 * Every page, script and font is served from the device first (instant start, works offline) and
 * refreshed in the background. Data requests (POST to Apps Script) always go to the network; the app
 * queues them itself when offline.
 */
const VERSION = 'mis-v1';
const SHELL = ['./', './index.html',
  'https://cdn.jsdelivr.net/npm/react@18.3.1/umd/react.production.min.js',
  'https://cdn.jsdelivr.net/npm/react-dom@18.3.1/umd/react-dom.production.min.js',
  'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { mode: u.startsWith('http') ? 'cors' : 'same-origin' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return; // data calls go straight to the network
  const url = new URL(req.url);
  if (/script\.google(usercontent)?\.com$/.test(url.hostname)) return; // never cache the backend
  const cacheable = url.origin === self.location.origin || /cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com|images\.unsplash\.com|lh3\.googleusercontent\.com/.test(url.hostname);
  if (!cacheable) return;
  const key = req.mode === 'navigate' ? './index.html' : req;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(key, { ignoreSearch: req.mode === 'navigate' });
    const fresh = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) cache.put(key, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(fresh); return hit; }
    const net = await fresh;
    return net || new Response('Offline', { status: 503, statusText: 'Offline' });
  }));
});
