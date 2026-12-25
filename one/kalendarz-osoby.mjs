import {data,dodaj,dzis,poniedzialek} from './plan-zawodnika.mjs'

// Jeden kalendarz zawodnika. Nic nie przechowuje i niczego nie zmienia: stawia na jednej osi to, co prowadzą plan (terminy.mjs), starty
// (samodzielny.mjs), dziennik wizyt One (platforma.mjs) i rezerwacje stanowisk (studio/). Pyta tymi samymi poleceniami co ekrany, sesją tej
// osoby, więc nie pokaże niczego ponad nie. Zmianę robi się tam, gdzie wpis mieszka.
const blad=kod=>Object.assign(Error('Sprawdź dzień kalendarza.'),{kod})
const godzina=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
export function kalendarzOsoby(p,s,q,{plan,starty,stanowiska=null}){
  const k=p.kontekst(s),pola=Object.keys(q??{}).join()
  if(k.rola!=='zawodnik'||k.zablokowane)throw blad(403)
  if(pola!==''&&(pola!=='od'||!data(q.od)))throw blad(400)
  const teraz=dzis(),od=poniedzialek(q?.od??teraz),koniec=dodaj(od,6),wpisy=[],brakuje=[],tydzien=d=>d>=od&&d<=koniec
  // 403 i 404 znaczą, że ta część nie dotyczy osoby, na przykład klub bez studia. Zmiana dostępu zamyka całość. Każdy inny błąd to brak, o którym
  // kalendarz mówi wprost, zamiast pokazać tydzień bez zajęć.
  const czesc=(nazwa,fn)=>{
    try{fn()}catch(e){
      if([401,409].includes(e.kod))throw e
      if(![403,404].includes(e.kod))brakuje.push(nazwa)
    }
  }
  czesc('plan',()=>{
    for(const {id,data,typ,metry,minuty,stan,autor} of plan(p,s,{od}).jednostki)wpisy.push({co:'trening',id,dzien:data,godzina:null,nazwa:typ,metry:metry??null,minuty:minuty??null,stan,autor})
  })
  czesc('starty',()=>{
    for(const w of starty(p,s,{}).starty)if(tydzien(w.dzien))wpisy.push({co:'start',id:w.id,dzien:w.dzien,godzina:null,nazwa:w.nazwa,metry:w.metry,stan:w.stan})
  })
  czesc('zajęcia w studiu',()=>{
    const w=p.wykonaj(s,'mojeWizyty',{grafik:true})
    for(const z of w.wpisy)if(z.data&&tydzien(z.data))wpisy.push({co:'zajecia',id:z.zajecia,dzien:z.data,godzina:z.godzina,nazwa:z.nazwa,stan:z.obecny?'obecny':z.data<teraz?'bez obecności':'zapisany'})
    for(const z of w.terminy)if(z.pozycja&&z.data&&tydzien(z.data))wpisy.push({co:'zajecia',id:z.zajecia,dzien:z.data,godzina:z.godzina,nazwa:z.nazwa,stan:'w kolejce',pozycja:z.pozycja})
  })
  if(stanowiska)czesc('rezerwacje stanowisk',()=>{
    for(const r of stanowiska(p,s))if(tydzien(r.dzien))wpisy.push({co:'stanowisko',id:r.id,dzien:r.dzien,godzina:godzina(r.od),koniec:godzina(r.do),nazwa:r.stanowisko,stan:r.stan})
  })
  // Trening nie ma godziny, więc stoi na początku dnia, a start przed nim.
  const kolej={start:0,trening:1,zajecia:2,stanowisko:2}
  wpisy.sort((a,b)=>a.dzien<b.dzien?-1:a.dzien>b.dzien?1:kolej[a.co]-kolej[b.co]||(a.godzina??'').localeCompare(b.godzina??''))
  return {od,do:koniec,dzis:teraz,wpisy,brakuje}
}
