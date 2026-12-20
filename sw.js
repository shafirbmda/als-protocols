const VER='als-2027-01-v33';
const NPAGES=346;
const PG=p=>'pages/p'+String(p).padStart(3,'0')+'.webp';
const SHELL=['./','index.html','links.json','media.json','search.json','ask.json','messages.json','crops.json','version.json','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VER).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const fresh=()=>fetch(u.href,{cache:'no-cache'});
  if(/\/pages\//.test(u.pathname)&&!/new\.webp$/.test(u.pathname)){ // pages: cache first (always revalidated with the server on first fetch)
    e.respondWith(caches.match(e.request).then(r=>r||fresh().then(res=>{const c=res.clone();caches.open(VER).then(x=>x.put(e.request,c));return res})));return}
  // shell, data and the What's New page: network first, so updates arrive immediately; fall back to cache offline
  e.respondWith(fresh().then(res=>{const c=res.clone();caches.open(VER).then(x=>x.put(e.request,c));return res}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
self.addEventListener('message',e=>{
  const say=async m=>{(await self.clients.matchAll()).forEach(cl=>cl.postMessage(m))};
  if(e.data==='cache-status'){e.waitUntil((async()=>{
    const c=await caches.open(VER);let n=0;
    for(let p=1;p<=NPAGES;p++) if(await c.match(PG(p))) n++;
    await say({type:'status',cached:n,total:NPAGES});
  })())}
  if(e.data==='cache-all'){e.waitUntil((async()=>{
    const c=await caches.open(VER);let done=0,failed=0;
    try{await c.add(new Request('pages/new.webp',{cache:'reload'}))}catch(_){}
    for(let p=1;p<=NPAGES;p++){
      const u=PG(p);
      if(await c.match(u)){done++}
      else{try{await c.add(new Request(u,{cache:'no-cache'}));done++}catch(_){failed++}}
      if(p%10===0||p===NPAGES) await say({type:'cache',done,failed,total:NPAGES});
    }
    await say({type:'cache',done,failed,total:NPAGES,finished:true});
  })())}
});
