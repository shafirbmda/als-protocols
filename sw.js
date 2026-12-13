const VER='als-2027-01-v22';
const SHELL=['./','index.html','links.json','media.json','search.json','ask.json','messages.json','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VER).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(/\/pages\//.test(u.pathname)){ // pages: cache first
    e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{const c=res.clone();caches.open(VER).then(x=>x.put(e.request,c));return res})));return}
  // shell & data: network first, so updates arrive immediately; fall back to cache offline
  e.respondWith(fetch(e.request).then(res=>{const c=res.clone();caches.open(VER).then(x=>x.put(e.request,c));return res}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
self.addEventListener('message',e=>{if(e.data==='cache-all'){e.waitUntil((async()=>{const c=await caches.open(VER);try{await c.add('pages/new.webp')}catch(_){}for(let p=1;p<=345;p++){const u='pages/p'+String(p).padStart(3,'0')+'.webp';if(!(await c.match(u))){try{await c.add(u)}catch(_){}}
  if(p%25===0)(await self.clients.matchAll()).forEach(cl=>cl.postMessage({cached:p}))}(await self.clients.matchAll()).forEach(cl=>cl.postMessage({cached:345,done:true}))})())}});
