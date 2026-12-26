const fs = require("fs"),
  crypto = require("crypto");
const files = fs
  .readdirSync("dist")
  .filter((x) => fs.statSync("dist/" + x).isFile())
  .filter(
    (x) =>
      x !== "sw.js" &&
      !x.startsWith("soffice") &&
      x !== "office-worker.js" &&
      !x.startsWith("media-") &&
      !x.startsWith("face_detection") &&
      !x.startsWith("selfie_segmentation"),
  );
const hash = crypto.createHash("sha256");
for (const f of files) hash.update(fs.readFileSync("dist/" + f));
fs.writeFileSync(
  "dist/sw.js",
  `
const name='orbit-${hash.digest("hex").slice(0, 12)}'
const assets=${JSON.stringify(files)}
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('orbit-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
const tickets=new Map()
self.addEventListener('message',e=>{
 const key=e.data?.ticket,entry=tickets.get(key)
 if(!key||!e.ports[0])return
 tickets.delete(key)
 e.ports[0].postMessage(entry&&entry.expires>Date.now()?entry.files:[])
})
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin===location.origin&&u.pathname==='/receive'&&e.request.method==='POST'){
  e.respondWith((async()=>{
   const key=crypto.randomUUID()
   const data=await e.request.formData().catch(()=>null)
   const files=data?.getAll('files').filter(f=>f instanceof File)||[]
   if(files.length&&files.reduce((n,f)=>n+f.size,0)<=50000000){
    tickets.clear()
    tickets.set(key,{files,expires:Date.now()+60000})
    setTimeout(()=>tickets.delete(key),60000)
   }
   return Response.redirect('/?shared='+key,303)
  })())
  return
 }
 if(e.request.method!=='GET'||u.origin!==location.origin||e.request.cache==='no-store')return
 const file=u.pathname==='/'?'index.html':u.pathname.slice(1)
 if(assets.includes(file))e.respondWith(caches.open(name).then(c=>c.match(file)).then(r=>r||fetch(e.request)))
})
`,
);
