// BlockFall offline support. With a connection the game always loads the newest version from the web (and
// saves it); without one, it opens from the copy saved on the phone. Fonts and the icon are served from the
// saved copy and refreshed in the background.
const CACHE='kims-games-v7.25';
const CORE=['./','index.html','blockfall.html','solitaire.html','backgammon.html','blackjack.html','kimmion.html','poker.html','icon-v2-180.png','icon-v2-512.png','manifest.webmanifest','cooper.jpg',
  ...['golden','aurora','hills','lanterns','starlight'].flatMap(n=>['bg/'+n+'.jpg','bg/'+n+'-d.jpg']),
  ...['idle','smile','happy','wow','sad','worried','think'].flatMap(n=>[n,n+'_t',n+'_b']).concat(['laugh','laugh_t','wink']).map(n=>'lily/'+n+'.webp')];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  const mine=url.origin===self.location.origin,fonts=/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if(!mine&&!fonts)return;
  if(/\.(mp4|mov|webm)$/i.test(url.pathname))return;   // video: the browser fetches it in pieces itself; never saved on the phone
  const page=req.mode==='navigate'||(mine&&/(\/|\.html)$/.test(url.pathname));
  e.respondWith(caches.open(CACHE).then(async c=>{
    if(page){
      const f=url.pathname.split('/').pop(),pageKey=/\.html$/.test(f)?f:'index.html';
      // newest version first; the saved copy only when there is no connection (or it takes over 4 seconds)
      try{
        const r=await Promise.race([fetch(req,{cache:'no-store'}),new Promise((_,j)=>setTimeout(()=>j(new Error('slow')),4000))]);
        if(r&&r.ok){c.put(pageKey,r.clone());return r;}
      }catch(err){}
      return (await c.match(pageKey))||new Response('BlockFall needs a connection the first time it opens.',{status:503,headers:{'Content-Type':'text/plain'}});
    }
    const hit=await c.match(req,{ignoreSearch:mine});
    const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r;}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit;}
    return (await net)||new Response('',{status:503});
  }));
});
