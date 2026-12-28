// Pracownik One (service worker). Zna tylko stronę „bez internetu” i jej pliki spod /zapas/. Ekranów One, odpowiedzi serwera i danych osoby
// nie zapamiętuje, więc z internetem wszystko przychodzi z serwera i nikt nie zostaje ze starym wydaniem. Zasady: PWA.md.
// WYDANIE i PLIKI (adres i suma SHA-256) dopisuje serwer.
const NAZWA='one-bez-internetu-'+WYDANIE,STRONA='/bez-internetu',CZEKAJ=8000
async function pobierz(adres){
  const r=await fetch(adres,{cache:'no-store',credentials:ALPHA?'same-origin':'omit',redirect:'error'})
  if(r.status!==200)throw Error('Brak pliku '+adres)
  const suma=await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer())
  if(Array.from(new Uint8Array(suma),b=>b.toString(16).padStart(2,'0')).join('')!==PLIKI[adres])throw Error('Inne wydanie pliku '+adres)
  return [adres,r]
}
// Komplet albo nic: brak jednego pliku albo inna suma zostawia poprzedniego pracownika.
self.addEventListener('install',e=>{
  e.waitUntil(Promise.all(Object.keys(PLIKI).map(pobierz)).then(async lista=>{
    const pamiec=await caches.open(NAZWA)
    await Promise.all(lista.map(([adres,r])=>pamiec.put(adres,r)))
  }))
  // Druga prośba: Chrome potrafi zostawić następcę w kolejce, gdy strona akurat korzysta z poprzednika (pomiar: hosting/przejscie/proba-wymiany.py).
  if(ALPHA)return
  self.skipWaiting()
  setTimeout(()=>self.skipWaiting(),3000)
})
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const n of await caches.keys())if(n.startsWith('one-bez-internetu-')&&n!==NAZWA)await caches.delete(n)
  await self.clients.claim()
})()))
const zPamieci=async adres=>(await caches.open(NAZWA)).match(adres)
// Otwarcie dowolnej strony One bez sieci, w czasie przerwy serwera albo gdy sieć milczy, pokazuje stronę zapasową pod tym samym adresem.
// Po każdym milczeniu czekamy dwa razy dłużej. Inaczej przy bardzo słabym zasięgu One nie otworzyłoby się nigdy.
let czekaj=CZEKAJ
async function otworz(zapytanie){
  let zegar
  try{
    const r=await Promise.race([fetch(zapytanie),new Promise((_,zle)=>{zegar=setTimeout(()=>{czekaj=Math.min(czekaj*2,60000);zle(Error('Sieć milczy'))},czekaj)})])
    czekaj=CZEKAJ
    return [502,503,504].includes(r.status)?await zPamieci(STRONA)??r:r
  }catch{return await zPamieci(STRONA)??Response.error()}
  finally{clearTimeout(zegar)}
}
self.addEventListener('fetch',e=>{
  const r=e.request,adres=new URL(r.url)
  if(r.method!=='GET'||adres.origin!==self.location.origin)return
  if(r.mode==='navigate'){if(r.destination!=='iframe')e.respondWith(otworz(r))}
  // Strona zapasowa dostaje swoje pliki zawsze z tego samego kompletu, także gdy sieć milczy albo serwer odpowiada „przerwa”.
  else if(adres.pathname.startsWith('/zapas/')&&Object.hasOwn(PLIKI,adres.pathname))e.respondWith(zPamieci(adres.pathname).then(o=>o??fetch(r)))
})
