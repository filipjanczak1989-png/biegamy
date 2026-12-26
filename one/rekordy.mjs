// Rekordy na każdym dystansie, z podziałem na to, skąd pochodzi wynik. Same obliczenia, bez bazy i tekstów. Opis: dokumenty/ANALITYKA.md.
// Zasada: wynik z zawodów, odcinek z treningu, bieżnia i World to cztery różne rzeczy. Nigdy nie konkurują o jeden rekord.
export const DYSTANSE=[[100,'100 m'],[200,'200 m'],[400,'400 m'],[800,'800 m'],[1000,'1000 m'],[1500,'1500 m'],[1609.344,'mila'],[3000,'3000 m'],[5000,'5 km'],[10000,'10 km'],[15000,'15 km'],[20000,'20 km'],[21097.5,'półmaraton'],[30000,'30 km'],[42195,'maraton'],[50000,'50 km'],[80467.2,'50 mil'],[100000,'100 km'],[160934.4,'100 mil']]
// Źródło wyniku i wiarygodność dystansu. Atest trasy zna tylko organizator, więc One go nie potwierdza.
export const ZRODLA={zawody:{nazwa:'zawody',wiarygodnosc:'dystans z zawodów',klasa:'zawody'},wpisany:{nazwa:'wpisany ręcznie',wiarygodnosc:'podany przez zawodnika',klasa:'zawody'},trening:{nazwa:'cały trening',wiarygodnosc:'dystans z urządzenia',klasa:'trening'},
  odcinek:{nazwa:'odcinek treningu',wiarygodnosc:'dystans z urządzenia',klasa:'trening'},'bieżnia':{nazwa:'bieżnia mechaniczna',wiarygodnosc:'dystans z bieżni',klasa:'bieżnia'},world:{nazwa:'BiegaMy World',wiarygodnosc:'wynik wirtualny',klasa:'world'}}
export const KLASY=['zawody','trening','bieżnia','world']
export const ZAPAS=1.02
export const PREDKOSC=[.4,12.5]
export const dystans=(metry,zapas=ZAPAS)=>DYSTANSE.find(([m])=>metry>=Math.floor(m)&&metry<=m*zapas)??null
// Sezon biegowy liczymy od 1 listopada: jesienne starty kończą sezon, a zimowe przygotowanie zaczyna następny.
export const sezon=d=>d.slice(5)>='11-01'?d.slice(0,4)+'/'+(+d.slice(0,4)+1):(+d.slice(0,4)-1)+'/'+d.slice(0,4)
export const wynikMozliwy=(metry,setne)=>Number.isSafeInteger(setne)&&setne>0&&metry/(setne/100)>=PREDKOSC[0]&&metry/(setne/100)<=(metry<=200?PREDKOSC[1]:metry<1000?9.8:7.8)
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
