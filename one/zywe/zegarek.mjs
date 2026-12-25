// Próbny zegarek Filipa: intervals.icu na tym komputerze, a w nim jeden trening dziennie, ten dzisiejszy. Z prawdziwym intervals.icu nie łączy
// się nic. Zegarek pamięta swoje treningi i zgodę między uruchomieniami, więc raz połączony zostaje połączony (plik w katalogu laboratorium).
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
import {intervalsProbny} from '../convergence/intervals-probny.mjs'
import {PODOPIECZNI} from './obsada.mjs'
import {dzienTygodnia,dzis,przebieg} from './zycie.mjs'

const ATLETA='i2014'
export async function zegarekOsoby(katalog,{osoba,nazwa,powrot,teraz=Date.now()}){
  const plik=join(katalog,'zegarek.json'),z=existsSync(plik)?JSON.parse(readFileSync(plik,'utf8')):{klucz:randomBytes(32).toString('hex'),treningi:[],zetony:[]}
  const dzien=dzis(teraz)
  // Dopóki nikt nie połączył zegarka, dawne dni nie mają znaczenia: te treningi stoją już w dzienniku.
  if(!z.zetony.length)z.treningi=z.treningi.filter(t=>t.dzien===dzien)
  const w=PODOPIECZNI[osoba].tydzien[dzienTygodnia(dzien)],b=przebieg(osoba,dzien,dzien),sekundy=b?.czas??(w?.minuty??0)*60
  // Trening skończył się przed chwilą. Tuż po północy nie ma jeszcze żadnego.
  const start=teraz-sekundy*1000-1500000
  if(sekundy&&dzis(start)===dzien&&!z.treningi.some(t=>t.dzien===dzien))z.treningi.push({id:'i'+dzien.replaceAll('-',''),dzien,start,metry:b?.metry??0,sekundy,nazwa:w.typ})
  const icu=intervalsProbny()
  icu.osoba(ATLETA).nazwa=nazwa
  for(const t of z.treningi)icu.dodaj(ATLETA,new Date(t.start).toISOString(),t.metry,t.sekundy,{id:t.id,name:t.nazwa,...(t.metry?{}:{type:'WeightTraining',stream_types:[]})})
  for(const [zeton,k] of z.zetony)icu.zetony.set(zeton,k)
  await icu.start()
  const zapisz=()=>writeFileSync(plik,JSON.stringify({...z,zetony:[...icu.zetony]})+'\n',{mode:0o600})
  zapisz()
  return {icu,zapisz,ustawienia:{klient:icu.klient,sekret:icu.sekret,powrot,klucz:Buffer.from(z.klucz,'hex'),adresy:icu.adresy()},async zamknij(){zapisz();await icu.zamknij()}}
}
