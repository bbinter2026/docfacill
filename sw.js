/* DocFácil · service worker: arranque offline e cache da biblioteca do Supabase */
const V='docfacil-v2',SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const put=(r,res)=>{if(res&&(res.ok||res.type==='opaque'))caches.open(V).then(c=>c.put(r,res.clone())).catch(()=>{});return res};
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  if(u.hostname.endsWith('supabase.co'))return;               // a API nunca vai para a cache
  if(r.mode==='navigate'){                                   // página: rede primeiro (4 s), senão a cópia guardada
    e.respondWith(Promise.race([fetch(r).then(res=>put('index.html',res)),new Promise((_,j)=>setTimeout(j,4000))])
      .catch(()=>caches.match('index.html').then(x=>x||caches.match('./')||Response.error())));
    return}
  const ok=u.origin===location.origin||['cdn.jsdelivr.net','unpkg.com','fonts.googleapis.com','fonts.gstatic.com'].includes(u.hostname);
  if(!ok)return;                                             // anúncios e outros: sem cache
  e.respondWith(caches.match(r).then(hit=>{const net=fetch(r).then(res=>put(r,res)).catch(()=>hit);return hit||net}));
});
