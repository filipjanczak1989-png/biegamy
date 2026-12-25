// Studio Arena: panel prowadzącego, dołączanie z telefonu i ekran pokazowy.
import {dzien} from './wspolny.mjs'
import {rysujArene,metry} from './tory.mjs'

const RODZAJE=[['wspolna','Wspólny cel'],['druzyny','Drużyny'],['sztafeta','Sztafeta'],['interwaly','Interwały'],['zawody','Zawody']]
const MASZYNY=['bieznia','rower','trenazer','orbitrek','wioslarz','schody','inne'],zesp=a=>a.druzyny.length>1
export async function arena(n,m){
  const prowadzacy='WMT'.includes(n.kim),lok=n.o.lokalizacje.filter(l=>!l.zamknieta).map(l=>[l.id,l.nazwa]),st=n.o.stanowiska.filter(s=>MASZYNY.includes(s.rodzaj)&&!s.wycofane)
  let l=await n.os('areny')
  const [kl,min,sezon]=await Promise.all(['WM'.includes(n.kim)?n.os('klienci'):n.kim==='T'?n.os('podopieczniStudia').catch(()=>[]):[],n.kim==='R'?[]:n.os('minioneAreny'),n.kim==='R'?[]:n.os('sezonAreny')])
  const g=n.el(m,'div'),panel=n.el(m,'div')
  const steruj=(a,akcja,t)=>async()=>{const w=await n.os('sterujArena',{id:a.id,akcja});if(akcja==='koniec')return n.odswiez(w.tekst??'Arena zamknięta.');l=await n.os('areny');rysuj();return t}
  const rysuj=()=>{
    const pelny=document.fullscreenElement?.dataset.arena
    if(!pelny)g.replaceChildren()
    for(const a of l){
      if(pelny){if(pelny===a.id){const e=document.fullscreenElement;e.replaceChildren();rysujArene(e,a)}continue}
      const k=n.karta(g,''),e=n.el(k,'div','','studio-pokaz');e.dataset.arena=a.id;rysujArene(e,a)
      n.el(k,'p',a.zrodla.symulacja?'Wyniki oznaczone „symulacja” pochodzą z World albo symulatora. Do sezonu wchodzą tylko pomiary maszyn.':'Każdy na własnym poziomie: liczy się procent własnego celu.')
      const p=n.el(k,'div','','studio-pasek')
      if(a.steruje){
        if(a.stan==='otwarta')n.guzik(p,'Wspólny start',steruj(a,'start','Start! Własne tempo.'),'glowny')
        if(a.stan==='trwa')n.guzik(p,'Przerwa',steruj(a,'pauza','Przerwa. Metry się nie liczą.'))
        if(a.stan==='pauza')n.guzik(p,'Wracamy',steruj(a,'wznow','Jedziemy dalej.'),'glowny')
        n.guzik(p,'Zakończ arenę',steruj(a,'koniec'))
        n.guzik(p,'Pokaż na pełnym ekranie',async()=>{await e.requestFullscreen()})
        const wolne=st.filter(s=>s.lokalizacja===a.lokalizacja&&(a.rodzaj==='sztafeta'||!a.tory.some(t=>t.stanowisko===s.nazwa))),osoby=kl.filter(o=>!a.tory.some(t=>t.konto===o.konto))
        if(wolne.length&&osoby.length)n.formularz(n.rozwin(k,'Przydziel osobę do toru'),[{n:'konto',e:'Kto',t:'wybor',o:osoby.map(o=>[o.konto,o.nazwa])},{n:'stanowisko',e:'Tor',t:'wybor',o:wolne.map(s=>[s.id,s.nazwa])},{n:'cel',e:'Własny cel w metrach',t:'liczba',v:3000,min:100,max:100000},...(zesp(a)?[{n:'druzyna',e:'Drużyna',t:'liczba',v:1,min:1,max:a.druzyny.length}]:[])],'Przydziel',async q=>{await n.os('przydzielDoAreny',{id:a.id,...q});return n.odswiez('Tor gotowy.')},{klasa:''})
        if(a.tory.length){const r=n.rozwin(k,'Kto jest na torach');n.tabela(r,['Tor','Osoba','Wynik',''],a.tory.map(t=>[t.kto,t.nazwa??'',t.procent+'% · '+metry(t.metry),c=>n.guzik(c,'Zdejmij · '+t.kto,async()=>{await n.os('wyjdzZAreny',{id:a.id,konto:t.konto});return n.odswiez('Zdjęto z toru.')})]),'Osoby na torach')}
      }
      if(n.kim==='Z'){
        if(a.moj){n.miary(k,[['Twój cel',a.moj.procent+'%'],['Twój wynik',metry(a.moj.metry),'z '+metry(a.moj.cel)]]);n.guzik(k,'Zejdź z toru',async()=>{await n.os('wyjdzZAreny',{id:a.id});return n.odswiez('Tor zwolniony.')})}
        else if(st.length)n.formularz(k,[{n:'stanowisko',e:'Twoja maszyna',t:'wybor',o:st.filter(s=>s.lokalizacja===a.lokalizacja).map(s=>[s.id,s.nazwa])},{n:'cel',e:'Twój cel w metrach',t:'liczba',v:3000,min:100,max:100000},...(zesp(a)?[{n:'druzyna',e:'Drużyna',t:'liczba',v:1,min:1,max:a.druzyny.length}]:[]),{n:'pseudonim',e:'Pseudonim na ekran, jeśli chcesz',max:20,puste:true}],'Zajmij tor',async q=>{await n.os('dolaczDoAreny',{id:a.id,...q,pseudonim:q.pseudonim||null});return n.odswiez('Tor jest Twój. Na ekranie nie ma nazwiska.')})
      }
    }
  }
  rysuj()
  if(!l.length)n.pusto(g,prowadzacy?'Żadna arena nie jest teraz otwarta.':'Gdy trener otworzy arenę, zobaczysz ją tutaj i zajmiesz tor.')
  n.co(1500,g,async()=>{const w=await n.os('areny');if(l.length!==w.length){if(document.fullscreenElement)await document.exitFullscreen();return n.odswiez()}l=w;if(!g.querySelector('details[open]'))rysuj()})
  if(prowadzacy&&lok.length){
    const k=n.karta(panel,'Otwórz arenę')
    if(!st.length)n.pusto(k,'Potrzebne są bieżnie, rowery, orbitreki albo wioślarze.')
    else n.formularz(k,[{n:'nazwa',e:'Nazwa',v:'Jezioro Świetlik',max:60},{n:'rodzaj',e:'Rodzaj',t:'wybor',o:RODZAJE},{n:'lokalizacja',e:'Miejsce',t:'wybor',o:lok},{n:'minuty',e:'Ile minut',t:'liczba',v:20,min:1,max:180},{n:'druzyn',e:'Ile drużyn (drużyny, sztafeta)',t:'liczba',v:2,min:2,max:6},{n:'serie',e:'Ile serii (interwały)',t:'liczba',v:6,min:1,max:40},{n:'praca',e:'Sekundy pracy (interwały)',t:'liczba',v:120,min:10,max:1800},{n:'przerwa',e:'Sekundy odpoczynku (interwały)',t:'liczba',v:60,min:0,max:900}],'Otwórz arenę',async({druzyn,serie,praca,przerwa,...q},id)=>{await n.os('otworzArene',{klucz:id,...q,...(['druzyny','sztafeta'].includes(q.rodzaj)?{druzyn}:q.rodzaj==='interwaly'?{serie,praca,przerwa}:{})});return n.odswiez('Arena otwarta. Uczestnicy mogą zajmować tory.')})
  }
  if(n.kim==='R')return
  const s=n.el(panel,'div','','studio-siatka'),h=n.karta(s,n.kim==='Z'?'Twoje areny':'Minione areny'),u=n.el(h,'ul','','studio-lista')
  if(!min.length)n.pusto(h,'Pojawią się po pierwszej arenie.')
  for(const a of min.slice(0,12)){const e=n.el(u,'li'),t=n.el(e,'div');n.el(t,'b',dzien(a.dzien)+' · '+a.nazwa);n.el(t,'small',a.moj?a.moj.procent+'% Twojego celu, '+metry(a.moj.metry):a.tekst)}
  const z=n.karta(s,'Sezon studia')
  n.el(z,'p','Liczą się wyłącznie pomiary maszyn i procent własnego celu. Nazwisk tu nie ma: widać pseudonim, który osoba podała sama.')
  if(!sezon.length)n.pusto(z,'Sezon czeka na pierwszy pomiar.')
  else n.tabela(z,['Kto','Areny','Punkty'],sezon.map(w=>[w.kto+(w.ja?' (Ty)':''),w.startow,w.punkty]),'Sezon')
}
