const C="money-v42",F=["/","/manifest.json","/icon.png","/fonts/urbanist-latin-wght-normal.woff2","/vendor/jspdf.umd.min.js","/vendor/html2canvas.min.js"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x))))));
self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET"||new URL(r.url).pathname.startsWith("/api/"))return; // data always goes straight to the server
  e.respondWith(fetch(r).catch(()=>caches.match(r,{ignoreSearch:true})));
});
