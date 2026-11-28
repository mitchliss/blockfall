// BlockFall offline support. The first visit saves the game and its fonts on the phone; after that it opens
// from the phone's copy, with or without a connection, and quietly fetches any newer version for next time.
const CACHE='blockfall-v4.1a';
const CORE=['./','index.html','apple-touch-icon.png','manifest.webmanifest'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  const mine=url.origin===self.location.origin,fonts=/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if(!mine&&!fonts)return;
  // serve the saved copy at once; refresh it from the network in the background
  e.respondWith(caches.open(CACHE).then(async c=>{
    const key=req.mode==='navigate'?'index.html':req;
    const hit=await c.match(key,{ignoreSearch:mine});
    const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(key,r.clone());return r;}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit;}
    return (await net)||new Response('BlockFall is offline and this file was never saved. Open the game once with a connection.',{status:503,headers:{'Content-Type':'text/plain'}});
  }));
});
