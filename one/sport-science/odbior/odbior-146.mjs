// Przebieg macierzy 1.4.6 przez moduł kalkulatora. Uruchomienie z katalogu one/sport-science:
//   node odbior/odbior-146.mjs                      moduł z tej gałęzi
//   MODUL=/sciezka/one/sport-science WYNIK=plik.json node odbior/odbior-146.mjs     moduł z innej kopii (na przykład z wydania)
// Kod wyjścia 1, gdy choć jeden przypadek nie przeszedł. Wynik to liczba przypadków na grupę i lista niezgodności; niczego nie poprawia.
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {ROZMOWY,NARZEDZIA,PLAN,ocenRozmowe,ocenWynik} from './macierz-146.mjs'
const M=process.env.MODUL?pathToFileURL(process.env.MODUL+'/').href:new URL('../',import.meta.url).href
export async function przebieg(baza=M){
  const {wywolaj,dopowiedz}=await import(baza+'kalkulator.mjs'),{odpowiedzTekstem}=await import(baza+'one-button.mjs'),w=[]
  for(const p of ROZMOWY){
    let watek=null
    const kroki=p.rozmowa.map(([tekst,o])=>{let r;try{r=odpowiedzTekstem(tekst,{watek})}catch(e){r={stan:'wyjątek',tresc:'BŁĄD: '+e.message,watek}}watek=r.watek;return {pytanie:tekst,stan:r.stan,odpowiedz:r.tresc,...ocenRozmowe(r.tresc,r.stan,o)}})
    w.push({czesc:'rozmowy',grupa:p.grupa,nazwa:p.nazwa,ok:kroki.every(k=>k.ok),kroki})
  }
  for(const p of NARZEDZIA){
    let watek=null
    const kroki=p.kroki.map(k=>{let r;try{r=k.dopowiedz?dopowiedz(watek,k.dopowiedz):wywolaj(k.funkcja,k.argumenty,k.dane?{dane:JSON.parse(JSON.stringify(PLAN))}:{})}catch(e){r={stan:'wyjątek: '+e.message,liczby:[]}}if(!k.zostawWatek)watek=r.watek??watek;const bledy=ocenWynik(r,k);return {wywolanie:k.dopowiedz?{dopowiedz:k.dopowiedz}:{funkcja:k.funkcja,argumenty:k.argumenty},stan:r.stan,ok:!bledy.length,bledy}})
    w.push({czesc:'narzędzia',grupa:p.grupa,nazwa:p.nazwa,ok:kroki.every(k=>k.ok),kroki})
  }
  return w
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const w=await przebieg(),grupy=[...new Set(w.map(p=>p.grupa))]
  for(const g of grupy){const x=w.filter(p=>p.grupa===g);console.log(g,x.filter(p=>p.ok).length+'/'+x.length)}
  for(const p of w.filter(p=>!p.ok))console.log('NIE:',p.grupa,p.nazwa,JSON.stringify(p.kroki.filter(k=>!k.ok).map(k=>k.bledy??{pytanie:k.pytanie,odpowiedz:k.odpowiedz,brak:k.brak,zakazane:k.zakazane,niePyta:k.niePyta,stan:k.stan})))
  console.log('RAZEM',w.filter(p=>p.ok).length+'/'+w.length)
  if(process.env.WYNIK)writeFileSync(process.env.WYNIK,JSON.stringify(w,null,1))
  process.exit(w.every(p=>p.ok)?0:1)
}
