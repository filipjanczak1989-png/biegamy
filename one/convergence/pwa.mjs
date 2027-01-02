// Działa na każdej stronie One: rejestruje pracownika, pilnuje, czy na serwerze nie ma innego wydania, i pamięta propozycję instalacji.
// Zasady: PWA.md.
const meta=n=>document.querySelector('meta[name="'+n+'"]')?.content??null
const MOJE=meta('one-wydanie'),TRYB=meta('one-pracownik')
async function pracownik(p){
  const nasz=r=>[r.active,r.waiting,r.installing].some(w=>w&&new URL(w.scriptURL).pathname==='/one-sw.js')
  if(TRYB==='tak'){
    // Pod adresem dawnej aplikacji stoi jej następca (/sw.js). Trzyma zgodę na powiadomienia potrzebną po powrocie, więc go nie zastępujemy.
    const r=await p.getRegistration('/')
    if(!r||nasz(r))await p.register('/one-sw.js')
  }else if(TRYB==='nie'){
    // Wyłączone w ustawieniach serwera: znika wszystko, co zostawiło poprzednie wydanie.
    for(const r of await p.getRegistrations())if(nasz(r))await r.unregister()
    for(const n of await caches.keys())if(n.startsWith('one-bez-internetu-'))await caches.delete(n)
    localStorage.removeItem('one-plan-bez-internetu')
    if(meta('one-plan-alpha'))await import('/bez-internetu.mjs').then(m=>m.usunPlan())
  }
}
if(navigator.serviceWorker)pracownik(navigator.serviceWorker).catch(()=>{})
// Plan do czytania bez internetu, starszy niż dwa tygodnie, znika przy najbliższym otwarciu One.
try{if(localStorage.getItem('one-plan-bez-internetu'))import('/bez-internetu.mjs').then(m=>m.czytajPlan()).catch(()=>{})}catch{}

// Otwarta strona może przeżyć aktualizację serwera. Nic nie przeładowuje się samo, bo ktoś może właśnie pisać.
// Na prywatnym serwerze częściej, bo tam nowa wersja przychodzi sama. O edycji, wersji i zmianach wie na-serwerze.mjs.
const SERWER=meta('one-serwer')==='tak',CO=SERWER?120000:900000,ODSTEP=SERWER?60000:300000
if(SERWER)import('/na-serwerze.mjs').catch(()=>{})
let kiedy=0
export async function jestInne(){
  const r=await fetch('/wydanie',{cache:'no-store'})
  if(!r.ok)throw Error(String(r.status))
  return (await r.json()).wydanie!==MOJE
}
function pasek(){
  const d=document.createElement('div'),p=document.createElement('p'),tak=document.createElement('button'),nie=document.createElement('button')
  d.id='one-nowe'
  d.setAttribute('role','status')
  p.textContent='Jest nowa wersja One. Dokończ to, co piszesz, i odśwież.'
  tak.type=nie.type='button'
  nie.className='drugi'
  tak.textContent='Odśwież'
  nie.textContent='Później'
  tak.onclick=async()=>{
    if(SERWER&&(await import('/na-serwerze.mjs')).zajete())return void(p.textContent='Masz na ekranie niezapisaną zmianę. Zapisz ją albo porzuć, a potem odśwież.')
    location.reload()
  }
  nie.onclick=()=>d.remove()
  d.append(p,tak,nie)
  document.body.append(d)
  if(SERWER)import('/na-serwerze.mjs').then(m=>m.opiszNowa(p)).catch(()=>{})
}
async function pilnuj(){
  if(meta('one-alpha')||!MOJE||document.hidden||Date.now()-kiedy<ODSTEP||document.getElementById('one-nowe'))return
  kiedy=Date.now()
  try{if(await jestInne())pasek()}catch{}
}
document.addEventListener('visibilitychange',()=>void pilnuj())
setInterval(()=>void pilnuj(),CO)

// Widok One zamknął się, bo serwer nie odpowiadał. Nie ma na nim już nic do stracenia, więc gdy serwer wróci, strona otwiera się na nowo.
// Najwyżej raz na minutę, żeby słaby zasięg nie zrobił z tego pętli.
let czeka=null
addEventListener('one-przerwa',()=>{
  if(meta('one-alpha'))return
  czeka??=setInterval(async()=>{
    if(document.hidden||document.querySelector('[data-bez-sieci] details[open]'))return
    try{if([502,503,504].includes((await fetch('/wydanie',{cache:'no-store'})).status))return}catch{return}
    if(Date.now()-Number(sessionStorage.getItem('one-powrot-sieci'))<60000)return
    sessionStorage.setItem('one-powrot-sieci',String(Date.now()))
    location.reload()
  },5000)
})

let propozycja=null
addEventListener('beforeinstallprompt',e=>{e.preventDefault();propozycja=e;dispatchEvent(new Event('one-instalacja'))})
addEventListener('appinstalled',()=>{propozycja=null;dispatchEvent(new Event('one-instalacja'))})
export const zainstalowana=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true
export const mozeInstalowac=()=>!!propozycja
export async function zainstaluj(){
  const p=propozycja
  propozycja=null
  if(!p)return false
  await p.prompt()
  return (await p.userChoice).outcome==='accepted'
}

// Zmiana trybu w tej samej karcie nie wywołuje zdarzenia storage.
// Przełącznik szkicu zmienia też tekst i widoczność swoich przycisków.
if(meta('one-plan-alpha')){
  const klucz='one-plan-bez-internetu',tryb='one-wspolne-urzadzenie'
  let ostatni
  function sprawdz(){
    try{
      const wspolne=localStorage.getItem(tryb)==='1'
      if(wspolne||meta('one-plan-alpha')!=='tak')localStorage.removeItem(klucz)
      if(wspolne===ostatni)return
      ostatni=wspolne
      if(wspolne||meta('one-plan-alpha')!=='tak')void import('/bez-internetu.mjs').then(m=>m.usunPlan()).catch(()=>{})
      dispatchEvent(new Event('one-tryb-planu'))
    }catch{}
  }
  sprawdz()
  new MutationObserver(sprawdz).observe(document.body,{childList:true,subtree:true})
  addEventListener('storage',e=>{if(!e.key||e.key===tryb)sprawdz()})
  addEventListener('one-wyjscie',()=>{try{localStorage.removeItem(klucz)}catch{}})
}
