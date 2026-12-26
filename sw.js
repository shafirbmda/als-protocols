const VER='als-2027-01-v43';
const NPAGES=346;
const PG=p=>'pages/p'+String(p).padStart(3,'0')+'.webp';
const SHELL=['./','index.html','calc.html','links.json','media.json','search.json','ask.json','messages.json','crops.json','version.json','files.json','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  const nc=await caches.open(VER);let topUp=false;
  let nm=null;try{nm=await (await nc.match('files.json')).json()}catch(_){}
  for(const key of await caches.keys()){
    if(key===VER||!key.startsWith('als-'))continue;
    try{
      const oc=await caches.open(key);
      let om=null;try{om=await (await oc.match('files.json')).json()}catch(_){}
      if(nm&&om){
        let kept=0;
        for(const u in nm){
          if(om[u]!==nm[u])continue;
          if(await nc.match(u))continue;
          const r=await oc.match(u);
          if(r){await nc.put(u,r.clone());kept++}
        }
        console.log('[sw] kept',kept,'files from',key);
        if(kept>=50)topUp=true;
      }
    }catch(err){console.log('[sw] migrate failed',err)}
    await caches.delete(key);
  }
  await self.clients.claim();
  if(topUp&&nm){                       // the device had a saved copy: fetch only what changed
    let got=0,bad=0;
    for(const u in nm){
      if(await nc.match(u))continue;
      try{await nc.add(new Request(u,{cache:'no-cache'}));got++}catch(_){bad++}
    }
    console.log('[sw] topped up',got,'failed',bad);
    (await self.clients.matchAll()).forEach(cl=>cl.postMessage({type:'migrated',added:got,failed:bad}));
  }
})())});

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
