// Narzędzia Czesława. Dwa rodzaje i nic poza nimi:
//  odczyt     woła istniejące polecenie serwera sesją człowieka, który pyta. Czesław nie ma własnego dostępu do danych, więc każda
//             zgoda, zakres, okres zgody i izolacja organizacji działa tak samo jak na ekranie. Wynik przechodzi przez listę pól.
//  propozycja opisuje jedno polecenie zapisu. Nie wykonuje go. Wykonanie należy do człowieka (propozycje.mjs).
// O tym, którego narzędzia użyć, rozstrzygają reguły silnika i osobowość. Model nigdy nie wybiera narzędzia i żadnego nie dostaje.
import {randomBytes} from 'node:crypto'

const tekst=n=>v=>typeof v==='string'&&v.trim().length>0&&v.length<=n&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)
const dzien=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&new Date(v+'T00:00:00Z').toJSON()?.slice(0,10)===v
const liczba=(a,b)=>v=>Number.isSafeInteger(v)&&v>=a&&v<=b
const wybierz=(o,pola)=>Object.fromEntries(pola.filter(p=>o?.[p]!==undefined&&o[p]!==null).map(p=>[p,o[p]]))
const lista=(l,pola,ile=20)=>(Array.isArray(l)?l:[]).slice(0,ile).map(o=>wybierz(o,pola))

// Odczyty. wynik: to, co zostaje z odpowiedzi serwera. Dane o zdrowiu (odczucia, tętno, ból, posiłki, sen) nie są na żadnej liście.
export const ODCZYTY=Object.freeze({
  'plan-tygodnia':{role:['zawodnik'],typ:'tydzienPlanu',q:()=>({}),wynik:r=>({od:r.od,do:r.do,dzis:r.dzis,jednostki:lista(r.jednostki,['dzien','typ','metry','stan'],21)})},
  'ostatnie-treningi':{role:['zawodnik'],typ:'treningi',q:()=>({}),wynik:r=>({tydzienOd:r.tydzien?.od??null,bieg:wybierz(r.tydzien?.grupy?.bieg,['ile','metry','czas']),
    treningi:lista(r.wpisy,['dzien','grupa','rodzaj','metry','czas'],10)})},
  'starty':{role:['zawodnik'],typ:'mojeStarty',q:()=>({}),wynik:r=>({dzis:r.dzis,starty:lista(r.starty,['nazwa','dzien','metry','cel','stan','wynik'])})},
  'rekordy':{role:['zawodnik'],typ:'analiza',q:()=>({}),wynik:r=>({rekordy:(r.rekordy??[]).flatMap(x=>(x.wyniki??[]).slice(0,1).map(w=>({dystans:x.dystans,...wybierz(w,['czas','dzien'])})))})},
  'cel-tygodnia':{role:['zawodnik'],typ:'celTygodnia',q:()=>({}),wynik:r=>wybierz(r,['metry'])},
  'zespol':{role:['trener'],typ:'panelTrenera',q:()=>({}),wynik:r=>({dzis:r.dzis,liczba:r.liczba,bezZgody:r.bezZgody,
    osoby:(r.osoby??[]).slice(0,60).map(a=>({id:a.id,nazwa:a.nazwa,sygnaly:(a.sygnaly??[]).map(x=>x.rodzaj)}))})},
  'poranny-przeglad':{role:['trener'],typ:'porannyBrief',q:()=>({}),wynik:r=>({dzis:r.dzis,osob:r.osob,planDzis:lista(r.planDzis,['id','nazwa','typ','stan'],60),
    planWczoraj:lista(r.planWczoraj,['id','nazwa','typ','stan'],60),starty:lista(r.starty,['id','nazwa','start','dzien']),uwaga:(r.uwaga??[]).map(a=>({id:a.id,nazwa:a.nazwa,sygnaly:(a.sygnaly??[]).map(x=>x.rodzaj)}))})},
  'zalegle-odpowiedzi':{role:['trener'],typ:'rozmowy',q:()=>({}),wynik:r=>({nowe:r.nowe??0,osoby:(r.podopieczni??[]).filter(a=>a.nowe>0).map(a=>({id:a.id,nazwa:a.nazwa,nowe:a.nowe}))})},
  // Studio: liczby i nazwy zajęć. Bez nazw klientów, bo recepcjonista odpowiada na pytania o grafik, a nie o osoby.
  'grafik':{role:['wlasciciel','pracownik'],typ:'studio',q:()=>({}),wynik:r=>({zajecia:(r.zajecia??[]).slice(0,60).map(z=>({nazwa:z.nazwa,godzina:z.godzina,miejsce:z.miejsce,limit:z.limit,zapisanych:(z.lista??[]).length}))})},
  'stanowiska':{role:['wlasciciel','pracownik'],typ:'studio',q:()=>({}),wynik:r=>({stanowiska:lista(r.stanowiska,['nazwa','miejsce'],60)})},
  'urzadzenia':{role:['wlasciciel','pracownik'],typ:'studio',q:()=>({}),wynik:r=>({urzadzenia:lista(r.sprzet,['typ','miejsce','online'],60)})}
})

// Propozycje. pola: zamknięty wzór danych od człowieka albo z reguł. polecenie: z czego powstaje żądanie do serwera.
// opis: zdanie, które człowiek czyta przed zatwierdzeniem. Mówi dokładnie to, co się stanie.
const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:1})+' km'
export const PROPOZYCJE=Object.freeze({
  'dodaj-start':{role:['zawodnik'],typ:'zapiszStart',pola:{nazwa:tekst(80),dzien,metry:liczba(100,1000000)},
    polecenie:d=>({id:randomBytes(16).toString('hex'),wersja:0,nazwa:d.nazwa.trim(),dzien:d.dzien,metry:d.metry,cel:null}),
    opis:d=>'Dodać do Twoich startów: '+d.nazwa.trim()+', '+d.dzien+', '+km(d.metry)+'.'},
  'notatka-o-zawodniku':{role:['trener'],typ:'zapiszNotatke',pola:{cel:tekst(64),dzien,tekst:tekst(500)},
    polecenie:d=>({cel:d.cel,id:randomBytes(16).toString('hex'),wersja:0,dzien:d.dzien,tekst:d.tekst.trim()}),
    opis:d=>'Zapisać Twoją notatkę o zawodniku z dnia '+d.dzien+': „'+d.tekst.trim()+'”.'}
})
export function sprawdzPropozycje(narzedzie,rola,dane){
  const n=Object.hasOwn(PROPOZYCJE,narzedzie)?PROPOZYCJE[narzedzie]:null
  if(!n)return {kod:404,powod:'nieznane-narzedzie'}
  if(!n.role.includes(rola))return {kod:403,powod:'rola-poza-narzedziem'}
  const pola=Object.keys(n.pola)
  if(!dane||typeof dane!=='object'||Array.isArray(dane)||Object.keys(dane).sort().join()!==pola.sort().join())return {kod:400,powod:'zle-pola'}
  if(!pola.every(p=>n.pola[p](dane[p])))return {kod:400,powod:'zly-ksztalt'}
  return {n}
}
