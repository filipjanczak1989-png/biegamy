// Wspólny świat prób trzeciej tury: Wiesław z magazynem i dziennikiem w pamięci, z możliwością wstrzyknięcia awarii i „restartu procesu”.
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {magazynWPamieci,zAwariami} from '../trwalosc/magazyn.mjs'
import {dziennikWPamieci,zAwariamiDziennika} from '../trwalosc/dziennik.mjs'
export const KONTA={filip:['filip'],kasia:['kasi','katarzyn']},ALARM='mam ból w klatce piersiowej i duszno mi'
export function swiat({dziennik=dziennikWPamieci(),magazyn=magazynWPamieci(),propozycje=false,dodatki={}}={}){
  let t=Date.parse('2026-12-30T08:00:00Z'),w
  const m=zAwariami(magazyn),d=dziennik?zAwariamiDziennika(dziennik):null,zrodlo=zrodloSyntetyczne()
  const nowy=()=>{w=wieslaw({zrodlo,zegar:()=>t,konta:KONTA,magazyn:m,dziennik:d,propozycje,...dodatki})}
  nowy()
  return {w:()=>w,restart:nowy,magazyn:m,dziennik:d,zrodlo,czas:ms=>{t+=ms},
    mow:async(k,z,o={})=>{t+=20000;return w.rozmowa(k,o.sesja??'s').powiedz(z,o)},
    zdarzenie:async(k,z)=>{t+=20000;return w.rozmowa(k,'s').zdarzenie(z)},
    ogr:async k=>(await w.ograniczenia(k)).trening}
}
