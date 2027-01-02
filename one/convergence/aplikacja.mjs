// One jako aplikacja na ekranie telefonu (PWA): manifest, ikony, numer wydania i pracownik ze stroną „bez internetu”. Zasady: PWA.md.
// Tylko w środowisku z nazwą, czyli tam, gdzie loguje się człowiek. Ekrany One i odpowiedzi serwera idą zawsze z serwera („no-store”),
// a pracownik zna wyłącznie stronę zapasową, więc nikt nie zostaje ze starym wydaniem.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

const KOLOR='#07070a',JS='text/javascript;charset=utf-8',CSS='text/css;charset=utf-8',HTML='text/html;charset=utf-8'
const IKONY=new Map([['/ikona-192.png','icon-192.png'],['/ikona-512.png','icon-512.png'],['/ikona-maska-192.png','icon-maskable-192.png'],['/ikona-maska-512.png','icon-maskable-512.png'],['/ikona-ios.png','apple-touch-icon.png']])
const ikona=(src,bok,purpose)=>({src,sizes:bok+'x'+bok,type:'image/png',purpose})
const czytaj=f=>readFileSync(new URL(f,import.meta.url)),obraz=adres=>readFileSync(new URL('../../'+IKONY.get(adres),import.meta.url)),suma=t=>createHash('sha256').update(t).digest('hex')
// Strona zapasowa i jej pliki pod /zapas/. Pracownik dostaje je razem z sumami i przyjmuje tylko komplet z jednego wydania. Plan czytają także
// zwykłe ekrany, więc ten sam plik stoi też pod adresem, którego pracownik nie dotyka.
const ZAPAS='/bez-internetu',ZAPASOWE=new Map([['/zapas/strona.css',[CSS,'bez-internetu.css']],['/zapas/strona.mjs',[JS,'bez-internetu-strona.mjs']],['/zapas/plan.mjs',[JS,'bez-internetu.mjs']]]),IKONA='/zapas/ikona.png'
const STALE=new Map([...ZAPASOWE,['/bez-internetu.mjs',[JS,'bez-internetu.mjs']],['/pwa.mjs',[JS,'pwa.mjs']],['/pwa.css',[CSS,'pwa.css']]])
// Bez strony zapasowej pod tym samym adresem stoi pracownik, który sprząta po poprzednim. Przeglądarka sama po niego sięgnie.
const sprzatacz=zostaje=>`self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const n of await caches.keys())if(n.startsWith('one-bez-internetu-'))await caches.delete(n)${zostaje?'':'\n  await self.registration.unregister()'}
})()))
`
// Plan na urządzeniu to dane osoby poza serwerem. Przy dokumentach otwiera go dopiero polityka prywatności, która o nim mówi.
export const ZAPOWIEDZ_PLANU='Plan bez internetu'

// dokumenty: regulamin, polityka prywatności i zgody na dane o zdrowiu, czytelne także przed zalogowaniem.
// offline: strona zapasowa. false ją wyłącza i sprząta telefony, które już ją mają. Zostaje sama instalacja i wiadomość o nowym wydaniu.
export function aplikacja(srodowisko,dokumenty=null,{offline=true}={}){
  const dokument=adres=>{const tresc=dokumenty?.strona(adres);return tresc?{typ:HTML,tresc}:null}
  if(!srodowisko)return {plik:dokument,strona:html=>html,przygotuj:()=>null,planBezInternetu:false}
  // Beta i środowisko testowe mogą leżeć na jednym telefonie. Muszą się różnić nazwą.
  const nazwa=srodowisko==='Zamknięta Beta'?'BiegaMy One':['Na tym komputerze','Prywatny serwer'].includes(srodowisko)?'BiegaMy':srodowisko==='Demonstracja'?'BiegaMy · demonstracja':'One · test'
  const manifest=JSON.stringify({id:'/',name:nazwa,short_name:nazwa,lang:'pl',start_url:'/',scope:'/',display:'standalone',background_color:KOLOR,theme_color:KOLOR,
    icons:[ikona('/ikona-192.png',192,'any'),ikona('/ikona-512.png',512,'any'),ikona('/ikona-maska-192.png',192,'maskable'),ikona('/ikona-maska-512.png',512,'maskable')]})
  const znaczniki=`<link rel="manifest" href="/aplikacja.webmanifest">\n<meta name="theme-color" content="${KOLOR}">\n<link rel="apple-touch-icon" href="/ikona-ios.png">`+(srodowisko==='Prywatny serwer'?'\n<meta name="one-serwer" content="tak">':'')
  let zapas=czytaj('bez-internetu.html').toString().replace('<title>',`<meta name="theme-color" content="${KOLOR}">\n<title>`)
  let trybPlanu="",wydanie=null,pracownik=null,tryb=null
  return {
    planBezInternetu:offline&&(!dokumenty||dokumenty.strona('/prywatnosc').includes(ZAPOWIEDZ_PLANU)),
    // Serwer podaje raz, przy starcie, wszystko, co wysyła przeglądarce. Numer wydania to skrót tej treści: ten sam kod ma ten sam numer
    // na każdym komputerze, a zmiana któregokolwiek ekranu go zmienia. powiadomienia: kod pracownika powiadomień, gdy są włączone. Jeden adres
    // może mieć tylko jednego pracownika, więc obie role są wtedy w jednym pliku.
    przygotuj({alpha=false,tresci=()=>[],powiadomienia=''}={}){
      if(alpha){
        trybPlanu=`<meta name="one-plan-alpha" content="${this.planBezInternetu?'tak':'nie'}">`
        zapas=zapas.replace('<html lang="pl">','<html lang="pl" data-alpha-offline>').replace('<title>',trybPlanu+'<title>')
      }
      const pliki=Object.fromEntries([[ZAPAS,zapas],...[...ZAPASOWE].map(([a,[,f]])=>[a,czytaj(f)]),[IKONA,obraz('/ikona-192.png')]].map(([a,t])=>[a,suma(t)]))
      tryb=offline?'tak':powiadomienia?'na-zadanie':'nie'
      pracownik=(offline?`const ALPHA=${alpha},WYDANIE='${suma(JSON.stringify(pliki)).slice(0,16)}',PLIKI=${JSON.stringify(pliki)}\n`+czytaj('pracownik.js'):sprzatacz(!!powiadomienia))+powiadomienia
      return wydanie=suma(JSON.stringify([nazwa,tryb,...[pracownik,czytaj('pwa.mjs'),czytaj('pwa.css'),...tresci()].map(suma)])).slice(0,16)
    },
    plik(adres){
      if(adres==='/aplikacja.webmanifest')return {typ:'application/manifest+json;charset=utf-8',tresc:manifest}
      if(IKONY.has(adres))return {typ:'image/png',tresc:obraz(adres)}
      if(STALE.has(adres)){const [typ,f]=STALE.get(adres);return {typ,tresc:czytaj(f)}}
      if(adres===IKONA)return {typ:'image/png',tresc:obraz('/ikona-192.png')}
      if(adres===ZAPAS)return {typ:HTML,tresc:zapas}
      if(wydanie&&adres==='/one-sw.js')return {typ:JS,tresc:pracownik}
      if(wydanie&&adres==='/wydanie')return {typ:'application/json',tresc:JSON.stringify({wydanie})}
      return dokument(adres)
    },
    strona(html){
      const s=html.toString().replace(/<meta name="theme-color"[^>]*>\n/,'')
      return s.replace('<title>',(s.includes('rel="icon"')?'':'<link rel="icon" href="/ikona-192.png">\n')+znaczniki+trybPlanu+
        (wydanie?`\n<meta name="one-wydanie" content="${wydanie}">\n<meta name="one-pracownik" content="${tryb}">\n<link rel="stylesheet" href="/pwa.css">\n<script type="module" src="/pwa.mjs"></script>`:'')+'\n<title>')
    }
  }
}
