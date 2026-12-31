// Pięć lat 500 zmyślonych osób na potrzeby odznak: prawdziwe wysiłki, pomiary z urządzeń, chwile dotarcia do One i chwile otwarcia aplikacji.
// Podstawa to symulator Fair Play (zegarek, telefon, czujnik, urwane zapisy, poprawki). Tu dochodzą rodzaje biegów, ultra, praca offline, zmiana telefonu,
// przejście ze starej aplikacji i nawyk zaglądania. Częstości to założenia, nie pomiary. To samo ziarno daje te same dane.
import {osoba,losuj} from '../symulator-sezonu.mjs'
export const LATA=5,DOBA=864e5,KONIEC=Date.UTC(2030,0,15,12)
export const ZALOZENIA=Object.freeze({otwiera:{'po każdym treningu':.35,'raz w tygodniu':.35,'raz w miesiącu':.2,'raz na kwartał':.1},offline:.1,offlineDni:[1,21],zmianaTelefonu:.5,migracja:.3,ultra:.04,ultraNaRok:2})
const TYPY=['Spokojny','Spokojny','Spokojny','Wybieganie','Tempo','Interwały','Długi','Regeneracja']
export function osobaPieciuLat(nr,{ziarno=2026}={}){
  const o=osoba(nr,{ziarno,lata:LATA}),r=losuj(ziarno*7+nr*104729),u=r.u(),nawyk=u<.35?'po każdym treningu':u<.7?'raz w tygodniu':u<.9?'raz w miesiącu':'raz na kwartał'
  const typ=new Map(o.prawda.map(w=>[w.nr,r.k(TYPY)])),ultra=r.z(ZALOZENIA.ultra),pomiary=o.pomiary.map(p=>({...p,typ:typ.get(+p.id.split('-')[1])}))
  if(ultra)for(let i=0;i<LATA*ZALOZENIA.ultraNaRok;i++){
    // Ultra trwa ponad 6 godzin: usuwamy z tego dnia inne wysiłki, żeby nie nakładały się w sztuczny sposób.
    const utc=Date.UTC(2025,0,10)+Math.round((i+r.u()*.8)*365/ZALOZENIA.ultraNaRok)*DOBA+5*36e5,metry=Math.round(52000+r.u()*40000),czas=Math.round(metry*(.36+r.u()*.15)),nrW=100000+i
    for(let j=pomiary.length-1;j>=0;j--)if(Math.abs(pomiary[j].utc-utc)<2*DOBA)pomiary.splice(j,1)
    o.prawda=o.prawda.filter(w=>Math.abs(w.utc-utc)>=2*DOBA);typ.set(nrW,'Wybieganie')
    o.prawda.push({nr:nrW,utc,metry,czas,rower:false,pomiary:[o.osoba+'-'+nrW+'-zegarek']})
    pomiary.push({id:o.osoba+'-'+nrW+'-zegarek',zapisano:utc+czas*1000+6e5,utc,czas,ruch:czas,metry,zrodlo:'sprzet',dyscyplina:'bieg',miejsce:'teren',luki:0,slad:metry,poprawki:[],typ:'Wybieganie'})
  }
  o.prawda.sort((a,b)=>a.utc-b.utc)
  // Okresy bez sieci: pomiary z telefonu i zegarka czekają i wchodzą razem.
  const offline=[];for(let t=Date.UTC(2025,0,1)+r.u()*90*DOBA;t<KONIEC;t+=(60+r.u()*240)*DOBA)if(r.z(.7))offline.push([t,t+(1+r.u()*20)*DOBA])
  for(const p of pomiary)for(const [a,b] of offline)if(p.zapisano>=a&&p.zapisano<b)p.zapisano=Math.round(b)
  // Przejście ze starej aplikacji: wszystko sprzed tej chwili wchodzi do One jednego dnia.
  const migracja=r.z(ZALOZENIA.migracja)?Date.UTC(2026,Math.floor(r.u()*12),1+Math.floor(r.u()*28),12):null
  const zmianyTelefonu=[];if(r.z(ZALOZENIA.zmianaTelefonu))zmianyTelefonu.push(Date.UTC(2026,0,1)+Math.round(r.u()*4*365)*DOBA)
  const otwarcia=[],krok={'raz w tygodniu':7,'raz w miesiącu':30,'raz na kwartał':91}[nawyk]
  if(krok)for(let t=Date.UTC(2025,0,1)+r.u()*krok*DOBA;t<KONIEC;t+=krok*DOBA*(.7+r.u()*.6))otwarcia.push(Math.round(t))
  else for(const p of pomiary)otwarcia.push(p.zapisano+6e4)
  return {...o,pomiary,typ,nawyk,offline,migracja,zmianyTelefonu,otwarcia:otwarcia.filter(t=>t<KONIEC).sort((a,b)=>a-b)}
}
