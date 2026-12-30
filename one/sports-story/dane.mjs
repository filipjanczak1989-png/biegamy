// Dane dla kart i prezentacji. Wszystko, co tu jest, to przepakowanie gotowych wyników: analizy treningu (mapy/analiza.mjs),
// kontraktu karty (mapy/kontrakty.mjs) i podsumowania okresu. Żadnej nowej matematyki sportowej.
// Podsumowanie okresu (biegamy-okres-v1) to miejsce na kontrakt silnika Cloud I: dziś wypełnia je sumowanie dni, jutro może przyjść gotowe.
import {karta} from '../mapy/kontrakty.mjs'

export const OKRES='biegamy-okres-v1'
// Jeden trening: liczby z kontraktu karty plus to, czego karta potrzebuje do interwałów i kadencji. Tętno tylko na życzenie właściciela.
export function zTreningu(p,a,{strefy=[],zTetnem=false}={}){
  const k=karta(p,a,{strefy,zTetnem}),kad=a.miary.kadencja
  return {dyscyplina:{bieg:'Bieg',marsz:'Spacer',rower:'Rower'}[k.dyscyplina]??'Trening',dzien:k.dzien,liczby:{...k.liczby,...(kad.wartosc===null?{}:{kadencja:{wartosc:kad.wartosc,jednostka:kad.jednostka,kompletnosc:kad.kompletnosc.stan}})},
    ksztalt:k.ksztalt,najlepsze:k.najlepsze,zrodlo:k.zrodlo,...(a.interwaly?.powtorzenia?.length>=2?{interwaly:{powtorzenia:a.interwaly.powtorzenia.map(x=>({nr:x.nr,metry:x.metry,czas:x.czas,tempo:x.tempo}))}}:{})}
}
// Okres z listy dni. Dzień bez treningu ma metry 0; dzień, o którym nic nie wiemy, nie występuje na liście i nie udaje zera.
export function okres(dni,{nazwa=null,poprzedni=null,silnik=null}={}){
  const l=[...dni].sort((a,b)=>a.data<b.data?-1:1),suma=n=>l.reduce((s,x)=>s+(x[n]??0),0)
  return {wersja:OKRES,nazwa,od:l[0]?.data??null,do:l.at(-1)?.data??null,dni:l,treningow:l.reduce((s,x)=>s+(x.treningow??(x.metry>0?1:0)),0),metry:suma('metry'),sekundy:suma('sekundy'),podejscia:l.some(x=>x.podejscia!==undefined)?suma('podejscia'):null,
    ...(poprzedni?{poprzedni:{metry:poprzedni.metry,sekundy:poprzedni.sekundy,treningow:poprzedni.treningow}}:{}),...(silnik?{silnik}:{})}
}
// Tygodnie z dni: do wykresów w prezentacjach.
export function tygodnie(dni){
  const w=[]
  for(const x of [...dni].sort((a,b)=>a.data<b.data?-1:1)){
    const d=new Date(x.data+'T12:00:00Z'),pon=new Date(d.getTime()-((d.getUTCDay()+6)%7)*864e5).toISOString().slice(0,10)
    if(w.at(-1)?.od!==pon)w.push({od:pon,metry:0,sekundy:0,treningow:0,najdluzszy:0})
    const t=w.at(-1);t.metry+=x.metry??0;t.sekundy+=x.sekundy??0;t.treningow+=x.treningow??(x.metry>0?1:0);t.najdluzszy=Math.max(t.najdluzszy,x.metry??0)
  }
  return w
}
