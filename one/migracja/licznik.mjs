import {DatabaseSync} from 'node:sqlite'
import {isRunType} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import {plikiW} from '../hosting/kopie.mjs'
import {osobyZOne,treningiZOne} from './biegi.mjs'
import {zapiszSql} from './powrot.mjs'
import {dzienW} from './przeklad.mjs'

// Licznik trwającej akcji prowadzi stara baza, do końca akcji i według swojej funkcji. One nie liczy drugi raz ani osobno.
// Zegarek połączony w starej aplikacji zasila go sam, także wtedy, gdy pod biegamy.run stoi One: intervals.icu zgłasza trening wprost funkcji
// starej bazy. Brakuje więc tylko tego, co zna samo One. To narzędzie wypisuje te biegi i marsze do pliku SQL i niczego nie wykonuje.
// Typy zna akcja_typ_liczy w starej bazie. Tu wystarczą te, które mogą powstać w One.
const MARSZ=new Set(['spacer','marsz','nordic walking','wędrówka'])
export function licznik({paczka,katalog,org='biegamy',akcja=null,zegar=Date.now}){
  const d=paczka.dane,teraz=zegar(),dzis=dzienW(teraz)
  const trwa=d.akcje.filter(a=>a.wystartowala_at&&a.testowa!==true&&String(a.start)<=dzis&&(akcja===null?!a.koniec||String(a.koniec)>=dzis:a.slug===akcja))
  if(trwa.length!==1)throw Error(trwa.length?'Trwa więcej niż jedna akcja. Podaj skrót po --akcja: '+trwa.map(a=>a.slug).join(', '):akcja===null?'Żadna akcja teraz nie trwa':'Nie ma takiej akcji: '+akcja)
  const [a]=trwa,ostatni=a.koniec&&String(a.koniec)<dzis?String(a.koniec):dzis
  const liczySie=(typ,chwila)=>{const dzien=dzienW(Date.parse(chwila));return dzien>=String(a.start)&&dzien<=ostatni&&(isRunType(typ)||MARSZ.has(String(typ).toLowerCase()))}
  const pliki=plikiW(katalog),bazy=Object.fromEntries(['genesis','klub'].map(n=>[n,new DatabaseSync(pliki[n],{readOnly:true,timeout:5000})]))
  try{
    const czytaj=(n,sql,...x)=>bazy[n].prepare(sql).all(...x),{osoby}=osobyZOne({d,czytaj,org}),t=treningiZOne({d,czytaj,osoby,org,teraz})
    const nowe=t.nowe.filter(x=>x.distance_km>0&&liczySie(x.training_type,x.logged_at)),zmiany=t.zmiany.filter(z=>liczySie(z.typ,z.kiedy)),stare=new Map(d.training_logs.map(l=>[l.id,l]))
    const w={akcja:a.slug,nazwa:a.nazwa,licznikKm:Number(paczka.wyliczenia.akcje.find(x=>x.akcja===a.id)?.km??0),dopisane:nowe.length,osoby:new Set(nowe.map(x=>x.athlete_id)).size,
      dopisaneKm:nowe.reduce((s,x)=>s+Math.round(x.distance_km*100),0)/100,poprawione:zmiany.filter(z=>z.zgodne).length,juzLiczone:t.znane.length,
      doDecyzji:{podobne:t.podobne.filter(x=>x.distance_km>0&&liczySie(x.training_type,x.logged_at)).map(x=>x.id),zmienioneWObuMiejscach:zmiany.filter(z=>!z.zgodne).map(z=>z.id),
        ukryteWOne:t.ukryte.filter(id=>liczySie(stare.get(id).training_type,stare.get(id).logged_at))}}
    // Ostatnie zdanie pliku pokazuje licznik po dopisaniu, policzony funkcją starej bazy.
    return {raport:w,sql:zapiszSql({training_logs:nowe},zmiany.filter(z=>z.zgodne),teraz,'Licznik akcji '+a.slug+': biegi i marsze, które zna samo One')+
      `select slug, round(public.akcja_km_okna(id, start, (now() at time zone 'Europe/Warsaw')::date), 2) as licznik_km from public.akcje where slug = '${a.slug.replace(/[^a-z0-9-]/g,'')}';\n`}
  }finally{for(const b of Object.values(bazy))b.close()}
}
