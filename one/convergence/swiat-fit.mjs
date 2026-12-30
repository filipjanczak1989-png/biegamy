import {SYSTEM} from '../genesis/genesis.mjs'
import {srodowisko} from './srodowisko.mjs'
import {okrazenia,plik,zlecenie,DOPUSZCZENIE} from './fit-probny.mjs'

// Rzeczywisty port zatwierdzania FIT One w połączonym ekosystemie: Genesis, One i Heritage VII,
// wszystko przez HTTP, na nowych kontach w organizacji syntetycznej. Zegar jest sterowany, żeby
// sprawdzić granice doby i tygodnia.
export const SRODA=Date.parse('2026-12-23T17:00:00Z')
export const utc=t=>Date.parse(t)
// zakresy: na co zawodnicy pozwolili trenerowi. Odczucia są osobnym zakresem i bez niego trener nie dostaje ocen ani notatek,
// więc próby rozmowy o treningu mają go w zestawie. Próby odmowy podają własną, węższą listę.
export async function swiat(t,{teraz=SRODA,dopusc=true,srodowisko:opcje,zakresy=['plan','treningi','odczucia']}={}){
  t.mock.timers.enable({apis:['Date'],now:teraz})
  const s=srodowisko(t,opcje)
  const zasiej=g=>{
    if(g.spis(SYSTEM).konta.length)return
    for(const id of ['op','ewa','piotr','tola','ania','ela'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
    g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
    g.utworzOrganizacje('op',{id:'bm',nazwa:'Organizacja syntetyczna',wlasciciel:'ewa'})
    for(const [konto,rola] of [['piotr','trener'],['tola','trener'],['ania','zawodnik'],['ela','zawodnik']])g.nadajRole('ewa',{org:'bm',konto,rola})
    for(const zawodnik of ['ania','ela'])g.polaczZTrenerem('ewa',{org:'bm',zawodnik,trener:'piotr'})
    for(const konto of ['ania','ela'])g.udzielZgody(konto,{org:'bm',odbiorca:'piotr',zakresy,tekst:'proba-zgody'})
    if(dopusc)g.dopusc('op',{org:'bm',...DOPUSZCZENIE})
  }
  const x={s,zasiej,g:await s.start(zasiej)}
  x.wejdz=(konto,rola='zawodnik')=>s.zaloguj(konto,'bm',rola)
  x.st=async(typ,q,id)=>(await s.post(typ,q,id)).s
  x.czas=ms=>t.mock.timers.setTime(ms)
  x.restart=async()=>{await s.stop();x.g=await s.start(zasiej)}
  // Plan od trenera i import pliku. Zwraca wpis rejestru do zatwierdzenia.
  x.bieg=async(konto,sesja,start,{data,wersja=0,plan=1,zmien}={})=>{
    await s.ok('zlecBieg',zlecenie(konto,data??new Date(start).toISOString().slice(0,10),{wersja}),await x.wejdz('piotr','trener'))
    await s.ok('importFit',plik(okrazenia(start,zmien),{plan}),sesja)
    return (await s.ok('rejestrFit',{},sesja)).wpisy.find(w=>w.plan===plan)
  }
  x.sport=async id=>s.her(id,{typ:'sport'})
  x.dziennik=async id=>s.ok('porownaj',{},id)
  return x
}
export async function znajomosc({s},ania,ela){
  for(const [id,nazwa] of [[ania,'Ania'],[ela,'Ela']])await s.her(id,{typ:'profil',nazwa,widok:'publiczny',klucz:'p'})
  await s.her(ania,{typ:'zapros',id:'ela',klucz:'z'})
  await s.her(ela,{typ:'akceptuj',id:'ania',klucz:'a'})
}

// Otwarta sprawa zdrowotna w rozmowie z Wiesławem: jedno świadome potwierdzenie albo wszystkie po kolei, tak jak zrobiłaby to osoba na ekranie.
export async function wyjasnij(s,sesja,powod='pomylka'){
  const {wyjasnienie:w}=await s.ok('czeslawStart',{miejsce:'ogolne'},sesja)
  if(!w)throw Error('Nie ma otwartej sprawy')
  return s.ok('czeslawWyjasnij',{nr:w.nr,powod,potwierdzam:true},sesja)
}
export async function wyjasnijWszystko(s,sesja){
  for(let n=0;n<8&&(await s.ok('czeslawStart',{miejsce:'ogolne'},sesja)).wyjasnienie;n++)await wyjasnij(s,sesja)
}
