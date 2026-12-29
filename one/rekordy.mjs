// Rekordy na każdym dystansie, z podziałem na to, skąd pochodzi wynik. Same obliczenia, bez bazy i tekstów. Opis: dokumenty/ANALITYKA.md.
// Zasada: wynik z zawodów, odcinek z treningu, bieżnia i World to cztery różne rzeczy. Nigdy nie konkurują o jeden rekord.
export const DYSTANSE=[[100,'100 m'],[200,'200 m'],[400,'400 m'],[800,'800 m'],[1000,'1000 m'],[1500,'1500 m'],[1609.344,'mila'],[3000,'3000 m'],[5000,'5 km'],[10000,'10 km'],[15000,'15 km'],[20000,'20 km'],[21097.5,'półmaraton'],[30000,'30 km'],[42195,'maraton'],[50000,'50 km'],[80467.2,'50 mil'],[100000,'100 km'],[160934.4,'100 mil']]
// Źródło wyniku i wiarygodność dystansu. Atest trasy zna tylko organizator, więc One go nie potwierdza.
export const ZRODLA={zawody:{nazwa:'zawody',wiarygodnosc:'dystans z zawodów',klasa:'zawody'},wpisany:{nazwa:'wpisany ręcznie',wiarygodnosc:'podany przez zawodnika',klasa:'zawody'},trening:{nazwa:'cały trening',wiarygodnosc:'dystans z urządzenia',klasa:'trening'},
  odcinek:{nazwa:'odcinek treningu',wiarygodnosc:'dystans z urządzenia',klasa:'trening'},'bieżnia':{nazwa:'bieżnia mechaniczna',wiarygodnosc:'dystans z bieżni',klasa:'bieżnia'},world:{nazwa:'BiegaMy World',wiarygodnosc:'wynik wirtualny',klasa:'world'}}
export const KLASY=['zawody','trening','bieżnia','world']
export const ZAPAS=1.02
export const PREDKOSC=[.4,12.5]
// Jedna reguła dla każdego ekranu: dystans pełny w całych metrach (półmaraton 21 097 m) albo do 2% dłuższy.
export const naDystansie=(metry,m,zapas=ZAPAS)=>metry>=Math.floor(m)&&metry<=m*zapas
export const dystans=(metry,zapas=ZAPAS)=>DYSTANSE.find(([m])=>naDystansie(metry,m,zapas))??null
// Sezon biegowy liczymy od 1 listopada: jesienne starty kończą sezon, a zimowe przygotowanie zaczyna następny.
export const sezon=d=>d.slice(5)>='11-01'?d.slice(0,4)+'/'+(+d.slice(0,4)+1):(+d.slice(0,4)-1)+'/'+d.slice(0,4)
export const wynikMozliwy=(metry,setne)=>Number.isSafeInteger(setne)&&setne>0&&metry/(setne/100)>=PREDKOSC[0]&&metry/(setne/100)<=(metry<=200?PREDKOSC[1]:metry<1000?9.8:7.8)
// Cztery dystanse z krótkiego podsumowania, liczone z tej samej listy co pełne rekordy. Bieżnia i World stoją osobno: nie są rekordem, nie zasilają
// prognozy ani tempa progowego. Start treningowy może być rekordem, ale nie mówi, na co osobę stać, więc też ich nie zasila. kandydaci: każdy wynik, z którego wolno liczyć dalej. O tym, które są świeże, decyduje dopiero obliczenie.
export const SKROT={'5 km':5000,'10 km':10000,'półmaraton':21097.5,'maraton':42195}
const SKAD={zawody:'zawody',wpisany:'wpisany',trening:'dziennik',odcinek:'odcinek'}
export function skrot(wyniki){
  // Wynik z setnymi zostaje z setnymi wszędzie. Zaokrąglony w górę 1:44:59,12 stawał się 1:45:00, choć osoba zeszła poniżej 1:45 (RC6-05, 29.12.2026).
  const l=wyniki.flatMap(w=>Object.entries(SKROT).filter(([,m])=>naDystansie(w.metry,m)).map(([dystans])=>({dystans,klasa:ZRODLA[w.zrodlo].klasa,luzno:w.luzno,skad:SKAD[w.zrodlo]??w.zrodlo,setne:w.setne,czas:w.setne/100,dzien:w.dzien??null,...(w.zrodlo==='wpisany'?{}:{metry:w.metry}),...(w.nazwa&&w.zrodlo!=='trening'?{nazwa:w.nazwa}:{})})))
  const naj=x=>x.sort((a,b)=>a.setne-b.setne||((a.dzien??'9')<(b.dzien??'9')?-1:1))[0],bez=({klasa,setne,luzno,...w})=>w
  const poza=l.filter(w=>['zawody','trening'].includes(w.klasa))
  return {kandydaci:poza.filter(w=>!w.luzno).map(bez),dystanse:Object.keys(SKROT).map(dystans=>{
    const tu=poza.filter(w=>w.dystans===dystans),b=naj(l.filter(w=>w.dystans===dystans&&w.klasa==='bieżnia'))
    return {dystans,wyniki:Object.values(SKAD).flatMap(skad=>naj(tu.filter(w=>w.skad===skad))??[]).sort((a,b)=>a.setne-b.setne).map(({dystans:_,...w})=>bez(w)),...(b?{bieznia:{czas:b.czas,dzien:b.dzien,metry:b.metry}}:{})}
  })}
}
const lepszy=(a,b)=>a.setne-b.setne||(a.dzien??'9')<(b.dzien??'9')&&-1||1
// wyniki: [{metry,setne,dzien|null,zrodlo,nazwa?,id?}]
export function zestaw(wyniki,dzis){
  const l=wyniki.flatMap(w=>{const d=dystans(w.metry);return d&&ZRODLA[w.zrodlo]?[{...w,nominalny:d[0],klasa:ZRODLA[w.zrodlo].klasa}]:[]})
  const rok=dzis.slice(0,4),s=sezon(dzis)
  return DYSTANSE.flatMap(([metry,nazwa])=>{
    const tu=l.filter(w=>w.nominalny===metry)
    if(!tu.length)return []
    const klasy=Object.fromEntries(KLASY.flatMap(k=>{
      const x=tu.filter(w=>w.klasa===k).sort(lepszy)
      if(!x.length)return []
      const wDniu=x.filter(w=>w.dzien).sort((a,b)=>a.dzien<b.dzien?-1:a.dzien>b.dzien?1:a.setne-b.setne),progresja=[]
      for(const w of wDniu)if(!progresja.length||w.setne<progresja.at(-1).setne)progresja.push(w)
      const naj=f=>x.find(w=>w.dzien&&f(w.dzien))??null,sezony=[...new Set(wDniu.map(w=>sezon(w.dzien)))].map(n=>({sezon:n,wynik:naj(d=>sezon(d)===n)}))
      return [[k,{zyciowy:x[0],poprzedni:progresja.length>1&&progresja.at(-1)===x[0]?progresja.at(-2):null,rok:naj(d=>d.startsWith(rok)),sezon:naj(d=>sezon(d)===s),progresja,sezony,ile:x.length}]]
    }))
    return [{metry,nazwa,klasy}]
  })
}
