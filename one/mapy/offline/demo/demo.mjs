// Laboratorium map offline. Regiony PMTiles trafiają do prywatnego magazynu przeglądarki; mapa czyta je stamtąd własnym protokołem.
// Strona nie zna żadnego dostawcy map. Trasy są zmyślone i nie idą po prawdziwych drogach.
import {el} from '../../../signature.mjs'
import {los} from '../../../swiat-przebieg.mjs'
import * as silnik from '../../../../native-run/wzorzec/silnik.mjs'
import {analiza} from '../../analiza.mjs'
import {mapaTrasy} from '../../mapa.mjs'
import {sterowaniePodkladem,bibliotekaMap} from '../../podklad.mjs'
import {nowaStrefa} from '../../prywatnosc.mjs'
import {scena} from '../../kontrakty.mjs'
import {zbuduj} from '../../scenariusze.mjs'
import {MIEJSCA,przenies} from '../../trasy-probne.mjs'
import {magazyn,podlacz,dostawcaOffline,czyZmiesci,opisRozmiaru,pokrycieSladu,BUDZETY} from '../../offline.mjs'
import {modelKarty,rysujKarte} from '../../../sports-story/karty.mjs'
import {zTreningu} from '../../../sports-story/dane.mjs'
import {replay} from '../../../sports-story/replay.mjs'
import {ramkaTrasy,podkladKarty} from '../../../sports-story/karta-mapa.mjs'

const main=document.getElementById('mo'),BIBLIOTEKA={skrypt:'/mapy/biblioteka/maplibre-gl.js',robotnik:'/mapy/biblioteka/maplibre-gl-worker.js',arkusz:'/mapy/biblioteka/maplibre-gl.css'}
const ZAWSZE={czy:()=>true,zapisz(){}},MIEJSCE={'poznan-malta':'jezioro','wroclaw-olimpijski':'stadion'},NAZWY={brak:'niepobrany',dobre:'na urządzeniu',niekompletne:'niekompletny',uszkodzone:'uszkodzony'}
const przycisk=(p,t)=>{const b=el(p,'button',t);b.type='button';return b}
const katalog=await (await fetch('/mapy/offline/katalog.json')).json(),sklad=await magazyn()
await new Promise((ok,zle)=>{const s=el(document.head,'script');s.src='/mapy/biblioteka/pmtiles.js';s.onload=ok;s.onerror=()=>zle(Error('Brak czytnika PMTiles.'))})
const ml=await bibliotekaMap(BIBLIOTEKA)
let podklad=null,mapa=null,wybrany=localStorage.getItem('mapy-offline-region'),budzet=Number(localStorage.getItem('mapy-offline-budzet'))||BUDZETY[1],stany=new Map
const komunikat=t=>{status.textContent=t}
// Nieczytelny kafel: mapa wraca do samej trasy, a region dostaje stan „uszkodzony”.
const lacze=podlacz(ml,globalThis.pmtiles,sklad,{naBlad:id=>{stany.set(id,{stan:'uszkodzone',powod:'Kafli tego regionu nie da się odczytać. Usuń region i pobierz go ponownie.',bajty:stany.get(id)?.bajty??0});podklad?.prywatna('Archiwum regionu jest uszkodzone.');lacze.zamknij(id);rysujRegiony();komunikat('Region '+id+' jest uszkodzony. Zostaje sama trasa.')}})

el(main,'h2','Regiony na urządzeniu')
el(main,'p','Region to jeden plik PMTiles z kaflami wektorowymi (poziomy '+katalog.regiony[0].zoom.od+'–14). Po pobraniu mapa działa bez sieci, także po zamknięciu i ponownym otwarciu aplikacji. Dane: '+katalog.zrodlo+', wydanie '+katalog.wersjaDanych+'.','mo-uwaga')
const rzB=el(main,'div','','mo-rzad'),lB=el(rzB,'label','Budżet na mapy'),sB=el(lB,'select');for(const b of BUDZETY){const o=el(sB,'option',opisRozmiaru(b));o.value=b}sB.value=budzet
const zuzycie=el(rzB,'span'),bWszystko=przycisk(rzB,'Usuń wszystkie mapy')
const miara=el(el(main,'div','','mo-miara'),'i'),lista=el(main,'ul','','mo-regiony'),status=el(main,'p','','mo-uwaga');status.setAttribute('role','status');status.id='mo-status'
el(main,'h2','Trasa i podkład')
const rzR=el(main,'div','','mo-rzad'),lR=el(rzR,'label','Okolica treningu'),sR=el(lR,'select')
const opisTrasy=el(main,'p','','mo-uwaga'),dwa=el(main,'div','','mo-dwa'),hostMapy=el(dwa,'div'),prawa=el(dwa,'div')
el(main,'h2','Pomiary');const pomiary=el(el(main,'div','','mo-tabela'),'table')

async function odswiezStany(pelna=false){for(const r of katalog.regiony)if(stany.get(r.id)?.stan!=='uszkodzone'||pelna)stany.set(r.id,await sklad.stan(r,{pelna}))}
async function rysujRegiony(){
  const zajete=await sklad.zajete()
  zuzycie.textContent='Zajęte '+opisRozmiaru(zajete)+' z '+opisRozmiaru(budzet);miara.style.width=Math.min(100,zajete/budzet*100)+'%'
  lista.replaceChildren()
  for(const r of katalog.regiony){
    const s=stany.get(r.id),li=el(lista,'li','','mo-region'),g=el(li,'header');li.dataset.id=r.id
    el(g,'b',r.nazwa);el(g,'span',r.opis);el(g,'span',opisRozmiaru(r.bajty)+' · '+r.kafli+' kafli · poziomy '+r.zoom.od+'–'+r.zoom.do)
    const z=el(g,'span',NAZWY[s.stan],'mo-stan');z.dataset.stan=s.stan
    if(s.powod)el(li,'p',s.powod)
    const rz=el(li,'div','','mo-rzad'),bP=przycisk(rz,s.stan==='brak'?'Pobierz':'Pobierz ponownie'),bU=przycisk(rz,'Usuń'),bS=przycisk(rz,'Sprawdź'),bL1=przycisk(rz,'Laboratorium: urwij pobieranie'),bL2=przycisk(rz,'Laboratorium: uszkodź plik')
    bU.disabled=s.stan==='brak';bS.disabled=s.stan==='brak'||s.stan==='niekompletne';bL2.disabled=s.stan!=='dobre';bP.dataset.rola='pobierz';bU.dataset.rola='usun';bS.dataset.rola='sprawdz';bL1.dataset.rola='urwij';bL2.dataset.rola='uszkodz'
    const pobierz=async urwijPo=>{
      const wolne=await navigator.storage.estimate().then(e=>e.quota-e.usage).catch(()=>null),m=czyZmiesci(r.bajty,{zajete:zajete-(s.bajty??0),budzet,wolne})
      if(!m.wolno)return komunikat(m.powod)
      try{
        komunikat('Pobieram '+r.nazwa+'…');lacze.zamknij(r.id);await sklad.usun(r.id)
        await sklad.czcionki(katalog,'/mapy/offline/czcionki/')
        await sklad.pobierz(r,'/mapy/offline/regiony/'+r.plik,{urwijPo,naPostep:(a,b)=>{z.textContent=Math.round(a/b*100)+'%'}})
        komunikat('Region „'+r.nazwa+'” ('+r.rozmiar+') jest na urządzeniu: '+opisRozmiaru(r.bajty)+', suma kontrolna zgodna.')
      }catch(e){komunikat('Nie pobrano regionu: '+e.message)}
      stany.delete(r.id);await odswiezStany();await rysujRegiony();await rysujTrase()
    }
    bP.onclick=()=>pobierz(null);bL1.onclick=()=>pobierz(Math.floor(r.bajty/2))
    bU.onclick=async()=>{if(wybrany===r.id){podklad?.zniszcz();podklad=null}lacze.zamknij(r.id);await sklad.usun(r.id);stany.delete(r.id);await odswiezStany();komunikat('Usunięto region „'+r.nazwa+'” ('+r.rozmiar+'). Zwolniono '+opisRozmiaru(s.bajty)+'.');await rysujRegiony();await rysujTrase()}
    bS.onclick=async()=>{komunikat('Sprawdzam sumę kontrolną…');stany.set(r.id,await sklad.stan(r,{pelna:true}));const k=stany.get(r.id);komunikat(k.stan==='dobre'?'Region „'+r.nazwa+'” ('+r.rozmiar+') jest cały: suma kontrolna zgodna.':'Region „'+r.nazwa+'”: '+k.powod);if(k.stan!=='dobre'&&wybrany===r.id){lacze.zamknij(r.id);await rysujTrase()}await rysujRegiony()}
    bL2.onclick=async()=>{lacze.zamknij(r.id);await sklad.uszkodz(r.id);komunikat('Laboratorium: zepsuto 4 kB w środku pliku regionu. Nagłówek jest cały, więc szybka kontrola tego nie widzi; wykryje to „Sprawdź” albo pierwszy zepsuty kafel.');await odswiezStany();await rysujRegiony();await rysujTrase()}
  }
  rysujPomiary()
}
function trening(region){
  const sc=zbuduj(region==='wroclaw-olimpijski'?'stadion-400':'spokojny-10km',{silnik}),pelny=przenies(sc.przebieg,MIEJSCA[MIEJSCE[region]??'jezioro']),start=pelny.probki.find(x=>x.lat!==undefined)
  const strefy=[nowaStrefa({lat:start.lat,lon:start.lon,promien:300},los(5))]
  return {sc,pelny,strefy,a:analiza(pelny,{tetno:{maks:186}})}
}
let karta=null
async function rysujTrase(){
  const dobre=katalog.regiony.filter(r=>stany.get(r.id)?.stan==='dobre'),okolice=[...new Set(katalog.regiony.map(r=>r.region))]
  if(!sR.options.length)for(const o of okolice){const x=el(sR,'option',katalog.regiony.find(r=>r.region===o).nazwa);x.value=o}
  const okolica=sR.value||okolice[0],r=dobre.filter(x=>x.region===okolica).sort((a,b)=>b.zoom.do-a.zoom.do)[0]??null,t=trening(okolica)
  wybrany=r?.id??null;localStorage.setItem('mapy-offline-okolica',okolica)
  podklad?.zniszcz();podklad=null;karta=null
  mapa=mapaTrasy(hostMapy,{przebieg:t.pelny,analiza:t.a,barwa:'tempo',strefy:t.strefy,opis:'Mapa trasy: '+t.sc.nazwa})
  const pokrycie=r?pokrycieSladu(r.ramka,t.pelny.probki):null
  opisTrasy.textContent=t.sc.nazwa+', trasa zmyślona. '+(r?'Podkład z urządzenia: '+r.nazwa+' ('+r.rozmiar+', '+opisRozmiaru(r.bajty)+'). W ramce regionu leży '+Math.round(pokrycie*100)+'% śladu'+(pokrycie<1?'; poza ramką widać samą trasę.':'.'):'Dla tej okolicy nie ma mapy na urządzeniu. Widać samą trasę: ślad, liczby i Replay działają bez podkładu.')
  if(r)podklad=sterowaniePodkladem(mapa,{biblioteka:BIBLIOTEKA,dostawca:dostawcaOffline(r,katalog,location.host),zgoda:ZAWSZE,tryb:localStorage.getItem('mapy-offline-styl')??undefined,naZmiane:s=>{localStorage.setItem('mapy-offline-styl',s);rysujPomiary()}})
  prawa.replaceChildren()
  const kk=el(prawa,'div','','mo-karta'),rzK=el(prawa,'div','','mo-rzad'),bK=przycisk(rzK,r?'Karta z podkładem offline':'Karta bez podkładu'),uw=el(prawa,'p','','mo-uwaga');uw.id='mo-karta-stan'
  const d=zTreningu(t.pelny,t.a,{strefy:t.strefy}),rysuj=async zPodkladem=>{
    const m=modelKarty({rodzaj:'mapa',dane:d,format:'4:5',motyw:'ciemny',podklad:zPodkladem})
    let tlo=null
    if(zPodkladem)try{tlo=await podkladKarty(m,ramkaTrasy(t.pelny,{strefy:t.strefy}),{biblioteka:BIBLIOTEKA,dostawca:dostawcaOffline(r,katalog,location.host),zgoda:ZAWSZE})}catch(e){uw.textContent='Karta bez podkładu: '+e.message;return rysuj(false)}
    const c=document.createElement('canvas');c.width=m.w;c.height=m.h;c.setAttribute('role','img');c.setAttribute('aria-label','Karta treningu. '+m.alt);rysujKarte(c.getContext('2d'),m,{mapa:tlo});kk.replaceChildren(c);karta={zPodkladem:!!tlo,w:m.w,h:m.h}
    uw.textContent=tlo?'Karta ma podkład z urządzenia (styl Minimal). Okolica domu i końce trasy pozostają ucięte jak na każdej karcie.':uw.textContent||'Karta bez podkładu: sama trasa i liczby.'
  }
  bK.onclick=()=>rysuj(!!r);await rysuj(false)
  el(prawa,'h2','Replay');replay(el(prawa,'div'),scena(t.pelny,t.a,{dla:'wlasciciel',strefy:t.strefy,klatek:600}),{predkosc:60})
  rysujPomiary()
}
function rysujPomiary(){
  const l=lacze.licznik,pam=performance.memory?.usedJSHeapSize??null,w=[['Kafle odczytane z urządzenia',l.kafli],['Bajty kafli po rozpakowaniu',opisRozmiaru(l.bajtow)],['Kafle spoza regionu (puste)',l.pustych],['Odczyty czcionek',l.czcionek],['Błędy odczytu',l.bledow],['Sterta JS',pam?opisRozmiaru(pam):'przeglądarka nie podaje'],['Styl podkładu',podklad?.tryb()??'brak podkładu']]
  pomiary.replaceChildren();const b=el(pomiary,'tbody');for(const [n,v] of w){const r=el(b,'tr');el(r,'td',n);el(r,'td',String(v))}
}
sB.onchange=()=>{budzet=Number(sB.value);localStorage.setItem('mapy-offline-budzet',budzet);rysujRegiony()}
bWszystko.onclick=async()=>{podklad?.zniszcz();podklad=null;for(const r of katalog.regiony)lacze.zamknij(r.id);await sklad.usunWszystko();stany.clear();await odswiezStany();komunikat('Usunięto wszystkie mapy i czcionki z urządzenia.');await rysujRegiony();await rysujTrase()}
sR.onchange=rysujTrase
await odswiezStany()
const zapamietana=localStorage.getItem('mapy-offline-okolica')
await rysujRegiony();if(zapamietana){await rysujTrase();sR.value=zapamietana}
await rysujTrase()
globalThis.__offline={licznik:()=>({...lacze.licznik}),stany:()=>Object.fromEntries(stany),tlo:()=>podklad?.stan()??null,mapa:()=>mapa.stan(),karta:()=>karta,zajete:()=>sklad.zajete(),pamiec:()=>performance.memory?.usedJSHeapSize??null,szacunek:()=>navigator.storage.estimate().then(e=>({usage:e.usage,quota:e.quota}))}
setInterval(rysujPomiary,1000)
main.dataset.gotowe='1'
