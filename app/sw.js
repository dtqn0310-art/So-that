/* Offline support. Network first, so a new version reaches people as soon as they are online; the cache is only a fallback.
   The ledger lives in localStorage and is never touched here. */
const CACHE='sothat-web-1.0.9';
const FILES=['./','index.html','app.js','data.js','deep.js','stats.js','config.js','cloud.js','web.js','privacy.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','fonts/fonts.css'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res})
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):undefined))))});
