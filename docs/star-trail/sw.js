const root=new URL(self.registration.scope);
const cachePrefix='pips-star-trail:';
const cacheName=cachePrefix+'2';
const urls=['index.html','trail.css','trail.js','engine.js','paint.js','forest.webp','icon.png','icon-512.png',
 'manifest.webmanifest','woodland.mp3','../pip.webp','../fanfare.mp3','../vendor/fredoka.woff2','../vendor/nunito.woff2']
 .map(path=>new URL(path,root).href);
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith(cachePrefix)&&k!==cacheName).map(k=>caches.delete(k)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET')return;
 url.search='';url.hash='';
 const key=url.href===root.href?urls[0]:url.href;
 if(!urls.includes(key))return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  const saved=await cache.match(key);
  return saved||fetch(event.request);
 })());
});
