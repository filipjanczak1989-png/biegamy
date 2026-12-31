import {statfsSync} from 'node:fs'
import {monitorEventLoopDelay} from 'node:perf_hooks'
import http from 'node:http'
import {glowa,obejmuje} from './usuniecia.mjs'

// Nadzór: jedna odpowiedź na pytanie, czy One działa i czy da się go odtworzyć. Na zewnątrz wychodzi tylko
// słowo stanu. Szczegóły są dostępne wyłącznie na tym komputerze i nigdy nie zawierają danych osób.
const H=3600000
export const NIEZNANE='mapa danych nie zna: '
export function nadzor({zegar=Date.now,commit,katalog,kopie,zalegle,klucze,dziennik,mapa=()=>[],bledy=null,zegarek=null,lustro=null,rejestr=null,swiadek=()=>false,zdjecia=()=>null,progi={}}){
  const p={kopia:8*H,klucze:H,miejsce:0.1,opoznienie:500,odwolania:5,swiadek:H/2,lustro:26*H,bledy:20,...progi}
  const petla=monitorEventLoopDelay({resolution:20})
  petla.enable()
  const od=zegar()
  // Czas pięciu ostatnich pytań spoza tego komputera, bez adresów.
  const zZewnatrz=[]
  function sprawdz(){
    const teraz=zegar(),uwagi=[],pytaj=(nazwa,fn)=>{try{const w=fn();if(w)uwagi.push(w)}catch{uwagi.push(nazwa+': nie da się sprawdzić')}}
    const s={commit,od,uwagi}
    pytaj('bazy',()=>{s.dziennik=dziennik();return null})
    // Nazwy tabel, nigdy ich treść. Danych, o których nikt nie zdecydował, One nie wyda ani nie usunie, więc człowiek ma o tym wiedzieć.
    pytaj('mapa danych',()=>{const n=mapa();return n.length?NIEZNANE+n.join(', '):null})
    pytaj('kopia',()=>{
      const k=kopie()
      s.kopia={ostatnia:k.ostatnia,wynik:k.wynik,nieoczyszczone:k.nieoczyszczone}
      if(k.wynik!=='ok')return 'kopia zapasowa: '+k.wynik
      if(teraz-k.ostatnia>p.kopia)return 'kopia zapasowa jest za stara'
      return k.nieoczyszczone?'kopie czekają na usunięcie danych: '+k.nieoczyszczone:null
    })
    pytaj('usunięcia',()=>{s.zalegleUsuniecia=zalegle();return s.zalegleUsuniecia?'niedokończone usunięcia kont: '+s.zalegleUsuniecia:null})
    pytaj('świadek decyzji',()=>swiadek()?'ostatnie decyzje o zgodach nie są jeszcze zapisane poza bazami':null)
    pytaj('klucze',()=>{
      const k=klucze()
      s.klucze={kluczy:k.kluczy,udane:k.udane}
      return !k.kluczy||teraz-k.udane>p.klucze?'logowanie nie odpowiada':null
    })
    // Same liczby. Odwołanie dostępu może czekać na intervals.icu, ale nie w nieskończoność.
    if(zegarek)pytaj('zegarek',()=>{
      s.zegarek=zegarek()
      return s.zegarek.odwolania>p.odwolania?'odwołania dostępu do zegarków czekają: '+s.zegarek.odwolania:null
    })
    // Kopia w drugiej lokalizacji i świadek usunięć. Usunięcie znane tylko temu serwerowi zginęłoby razem z nim.
    if(lustro)pytaj('druga lokalizacja',()=>{
      const l=lustro(),{lista,zapisano}=rejestr(),g=glowa(lista)
      s.lustro={kopie:l?.kopie?.czas??null,swiadek:l?.swiadek?.czas??null,usuniec:g.numer,potwierdzonych:l?.swiadek?.numer??null}
      if(!l?.swiadek||!l.kopie)return teraz-od>p.swiadek?'druga lokalizacja albo świadek usunięć jeszcze nie działa':null
      if(!obejmuje(lista,l.swiadek))return 'świadek zna usunięcia, których nie ma w rejestrze'
      if(l.swiadek.numer<g.numer&&teraz-zapisano>p.swiadek)return 'świadek nie potwierdził ostatnich usunięć kont'
      return teraz-l.swiadek.czas>p.lustro||teraz-l.kopie.czas>p.lustro?'druga lokalizacja jest nieaktualna':null
    })
    // Dziennik błędów: same liczby. Milczący dziennik wyglądałby jak brak błędów, więc jego awaria też jest uwagą.
    if(bledy)pytaj('dziennik błędów',()=>{
      const b=bledy()
      s.bledy={dziala:b.dziala,godzina:b.godzina,dzis:b.dzis,rodzajow:b.rodzajow}
      if(!b.dziala)return 'dziennik błędów nie zapisuje: '+b.powod
      return b.godzina>p.bledy?'dużo błędów serwera: '+b.godzina+' w tej godzinie':null
    })
    pytaj('zdjęcia',()=>zdjecia()===false?'nie da się dodawać zdjęć: brak pakietu python3-pil':null)
    pytaj('miejsce',()=>{
      const d=statfsSync(katalog)
      s.wolne=Math.round(d.bavail/d.blocks*1000)/1000
      return s.wolne<p.miejsce?'kończy się miejsce na dysku':null
    })
    // Pojedyncze wejście to jeszcze nie monitoring. Pięć pytań w godzinę już tak.
    s.monitoring=zZewnatrz.length===5&&teraz-zZewnatrz[0]<H
    s.opoznienie=Math.round(petla.percentile(99)/1e6)
    if(s.opoznienie>p.opoznienie)uwagi.push('serwer odpowiada z opóźnieniem')
    petla.reset()
    s.stan=uwagi.length?'uwaga':'ok'
    return s
  }
  // /zdrowie wystawia pośrednik HTTPS. /szczegoly nie wychodzi poza ten komputer.
  const serwer=http.createServer((req,res)=>{
    const lokalny=['127.0.0.1','localhost'].includes((req.headers.host??'').split(':')[0])&&!req.headers['x-forwarded-for']
    if(req.method!=='GET'||req.url!=='/zdrowie'&&!(req.url==='/szczegoly'&&lokalny))return res.writeHead(404).end()
    const skad=req.headers['x-forwarded-for']
    if(skad&&!/^(127\.|::1$)/.test(skad)&&zZewnatrz.push(zegar())>5)zZewnatrz.shift()
    const s=sprawdz()
    res.writeHead(s.stan==='ok'?200:503,{'content-type':'application/json','cache-control':'no-store'})
    res.end(JSON.stringify(req.url==='/szczegoly'?s:{stan:s.stan}))
  })
  return {sprawdz,serwer,zamknij(){petla.disable();serwer.closeAllConnections();serwer.close()}}
}
