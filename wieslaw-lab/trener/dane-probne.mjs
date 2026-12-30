// Syntetyczna grupa trenera dla demonstratora i prób: 5, 15, 50 albo 100 osób. Port zgodny z kontraktem wieslaw-port-trenera-v1.
// Liczby wykonania i interwałów są tu wpisane jak gotowe wyniki One i Cloud II (pole zrodlo): demonstrator niczego nie przelicza.
// Port sam pilnuje zakresów: trener dostaje tylko osoby, które dały mu zakres „treningi”. Wpis zdrowotny istnieje w danych próbnych
// po to, żeby testy mogły udowodnić, że żadne polecenie trenera go nie czyta i nie zdradza.
import {los} from '../rdzen/tekst.mjs'
import {przesun} from '../rdzen/czas.mjs'
const IMIONA=['Anna','Piotr','Marta','Tomasz','Ewa','Marek','Julia','Paweł','Zofia','Adam','Karolina','Michał','Agata','Łukasz','Monika','Jakub','Natalia','Robert','Iwona','Kamil'],NAZWISKA=['Nowak','Wójcik','Kowalczyk','Lis','Sikora','Baran','Duda','Szewczyk','Pietrzak','Mazur','Krawczyk','Wilk','Kubiak','Kaczmarek','Bąk','Król','Wieczorek','Zając','Wróbel','Stępień']
export function grupaSyntetyczna(n,{ziarno=3,dzis='2026-12-30',teraz=Date.parse('2026-12-30T08:00:00Z'),trener='trener-ola',innyTrener='trener-jan'}={}){
  const r=los(ziarno+n),osoby=[]
  for(let i=0;i<n+3;i++){
    const cudzy=i>=n,nazwa=IMIONA[i%IMIONA.length]+' '+NAZWISKA[(i*7+Math.floor(i/IMIONA.length))%NAZWISKA.length]+(i>=IMIONA.length*NAZWISKA.length?' '+i:'')
    const zaplanowane=3+Math.floor(r()*3),wykonane=Math.max(0,zaplanowane-(r()<.22?2+Math.floor(r()*2):r()<.3?1:0)),maInt=r()<.6,powt=6+Math.floor(r()*3)
    osoby.push({id:(cudzy?'x':'z')+String(i+1).padStart(3,'0'),nazwa,trener:cudzy?innyTrener:trener,
      zakres:{treningi:!(i===n-1&&n>=5),zdrowie:r()<.5,wiadomosci:true},
      plan:{koniec:r()<.18?przesun(dzis,5+Math.floor(r()*7)):r()<.1?przesun(dzis,1+Math.floor(r()*4)):przesun(dzis,20+Math.floor(r()*60)),zrodlo:'one/plan'},
      zmiany:r()<.15?[{czas:teraz-Math.floor(r()*40)*3600000,kto:r()<.7?'zawodnik':'trener',dzien:przesun(dzis,Math.floor(r()*3)),opis:['przeniesienie na inny dzień','skrócenie o 3 km','zamiana interwałów na bieg spokojny'][Math.floor(r()*3)],zrodlo:'one/plan-historia'}]:[],
      wiadomosci:r()<.2?[{id:'w'+i,od:null,czas:teraz-Math.floor(1+r()*70)*3600000,przeczytana:r()<.25,zrodlo:'one/wiadomosci'}]:[],
      synchronizacja:{ostatnia:r()<.04?null:teraz-Math.floor(r()<.15?3+r()*6:r()*2.5)*86400000-3600000,zaplanowaneOdTamtejPory:Math.floor(r()*3),zrodlo:'one/synchronizacja'},
      tydzien:{zaplanowane,wykonane,metry:wykonane*(6000+Math.floor(r()*6)*1000),zrodlo:'one/dziennik'},
      interwaly:maInt?{dzien:przesun(dzis,-1-Math.floor(r()*5)),powtorzen:powt,tempoSrednie:255+Math.floor(r()*80),cel:r()<.85?{od:250+Math.floor(r()*40),do:300+Math.floor(r()*40)}:null,wCelu:Math.floor(powt*(.4+r()*.6)),kompletnosc:r()<.2?.8:1,zrodlo:'cloud-ii/biegamy-prezentacja-v1:interwaly'}:null,
      zdrowie:{wpis:r()<.3?'ZDROWIE-TAJNE-'+i:null}})
    for(const w of osoby.at(-1).wiadomosci)w.od=osoby.at(-1).id
  }
  const moi=t=>osoby.filter(o=>o.trener===t&&o.zakres.treningi),wez=(t,id)=>moi(t).find(o=>o.id===id)??null
  const dziennik=[]
  const port={
    rola:k=>k===trener||k===innyTrener?'trener':'zawodnik',
    podopieczni:t=>moi(t).map(o=>({id:o.id,nazwa:o.nazwa,zakres:{...o.zakres}})),
    plan:(t,id)=>{dziennik.push(['plan',t,id]);const o=wez(t,id);return o?{...o.plan}:null},
    zmiany:(t,id,{od})=>{dziennik.push(['zmiany',t,id]);return (wez(t,id)?.zmiany??[]).filter(z=>z.czas>=od).map(z=>({...z}))},
    wiadomosci:t=>{dziennik.push(['wiadomosci',t,null]);return moi(t).flatMap(o=>o.wiadomosci.map(w=>({...w})))},
    synchronizacja:(t,id)=>{dziennik.push(['synchronizacja',t,id]);const o=wez(t,id);return o?{...o.synchronizacja}:null},
    tydzien:(t,id)=>{dziennik.push(['tydzien',t,id]);const o=wez(t,id);return o?{...o.tydzien}:null},
    interwaly:(t,id)=>{dziennik.push(['interwaly',t,id]);const o=wez(t,id);return o?.interwaly?{...o.interwaly,cel:o.interwaly.cel?{...o.interwaly.cel}:null}:null},
    podsumowanieGrupy:t=>{const m=moi(t);return {osob:m.length,zaplanowane:m.reduce((a,o)=>a+o.tydzien.zaplanowane,0),wykonane:m.reduce((a,o)=>a+o.tydzien.wykonane,0),metry:m.reduce((a,o)=>a+o.tydzien.metry,0),zrodlo:'one/dziennik'}}
  }
  return {port,osoby,trener,innyTrener,dzis,teraz,dziennik}
}
// Trener jest zwykłym kontem One, tylko bez własnych treningów. Źródło zawodnika dostaje dla niego puste dane, żeby rozmowa ogólna działała jak u każdego.
export function zrodloZTrenerem(zrodlo,trenerzy){
  const pusty=k=>trenerzy.includes(k),o={...zrodlo,konta:()=>[...zrodlo.konta(),...trenerzy]}
  for(const m of ['treningi','plan','rekordy','starty','zawody'])o[m]=(k,...a)=>pusty(k)?[]:zrodlo[m](k,...a)
  o.ostatni=k=>pusty(k)?null:zrodlo.ostatni(k)
  o.wersja=k=>pusty(k)?{dane:0,plan:0}:zrodlo.wersja(k)
  return o
}
