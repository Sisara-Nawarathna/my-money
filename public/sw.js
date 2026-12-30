// Change the version in C whenever a file in F other than "/" changes: those are served from the cache.
const C="money-v63",F=["/","/manifest.json","/icon.png","/fonts/urbanist-latin-wght-normal.woff2","/vendor/jspdf.umd.min.js","/vendor/html2canvas.min.js"];
const WAIT=800; // ms to wait for a fresh page before opening the saved one
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x))))));
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url),p=u.pathname;
  if(r.method!=="GET"||u.origin!==location.origin||p.startsWith("/api/"))return; // data always goes straight to the server
  if(p==="/"){
    const net=fetch(r).then(async s=>{
      if(s.ok&&!s.redirected){const k=s.clone();await caches.open(C).then(c=>c.put("/",k)).catch(()=>{})}
      return s;
    });
    e.waitUntil(net.catch(()=>{}));
    const saved=()=>caches.match("/");
    const slow=new Promise(ok=>setTimeout(ok,WAIT)).then(saved).then(s=>s||net);
    e.respondWith(Promise.race([net,slow]).catch(async()=>(await saved())||Response.error()));
  }else if(F.includes(p))e.respondWith(caches.match(p).then(s=>s||fetch(r)));
});
