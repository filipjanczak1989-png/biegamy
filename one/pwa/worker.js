/*PACZKA*/
const prefiks='bm-one-demo-v1-'
const nazwa=prefiks+wersja
async function pobierz(url){
  const r=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error'})
  if(r.status!==200)throw Error('Brak zasobu '+url)
  const suma=await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer())
  if(Array.from(new Uint8Array(suma),b=>b.toString(16).padStart(2,'0')).join('')!==pliki[url])throw Error('Niespójna wersja '+url)
  return [url,r]
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const rekordy=await Promise.all(Object.keys(pliki).map(pobierz))
  const cache=await caches.open(nazwa)
  await Promise.all(rekordy.map(([url,r])=>cache.put(url,r)))
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith(prefiks)&&k!==nazwa)await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url)
  if(r.method!=='GET'||u.origin!==self.location.origin||u.search||!Object.hasOwn(pliki,u.pathname))return
  e.respondWith(caches.open(nazwa).then(async c=>{
    const jest=await c.match(r)
    if(jest)return jest
    // Po wyparciu z pamięci nie mieszaj modułów z dwóch wydań.
    const [url,res]=await pobierz(u.pathname)
    await c.put(url,res.clone())
    return res
  }))
})
// Zmiana wersji dopiero po zamknięciu wszystkich okien. Bez skipWaiting w trakcie treningu.
