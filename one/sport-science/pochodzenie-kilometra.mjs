// Skąd wziął się każdy metr podsumowania (Sports Brain VII). Czyta historię wpisów One (porownaj → historia) i niczego nie liczy od nowa ani nie zapisuje.
// Suma pozycji jest równa sumie okresu. Gdy One czegoś nie zapisało, pozycja mówi to wprost w polu braki, zamiast zgadywać.
export const KONTRAKT_POCHODZENIA='biegamy-pochodzenie-kilometra-v1'
export const SKAD=Object.freeze({pomiar:'pierwszy pomiar',drugi:'pomiar z innego urządzenia, wybrany przez Ciebie',osoba:'Twoja poprawka',zrodlo:'poprawka z zegarka lub jego serwisu',plik:'poprawiony plik FIT'})
export const BRAKI=Object.freeze({urzadzenie:'One nie zapisało nazwy urządzenia',chwila:'One nie zapisało, kiedy to weszło do dziennika',strefa:'plik nie zna strefy, przyjęto polską',godzina:'znany jest tylko dzień, bez godziny'})
const poz=v=>JSON.stringify(v?.pomiarZ??null)
// Która wersja ustaliła dzisiejszy dystans. Wersja, która zmienia tylko czas, nazwę albo widoczność, nie jest autorem metrów.
export function autorMetrow(wersje){
  let n=0;for(let i=1;i<wersje.length;i++)if(wersje[i].metry!==wersje[i-1].metry)n=i
  const v=wersje[n],p=wersje[n-1],skad=!n?'pomiar':v.typ==='korekta FIT'?'plik':v.poprawkaZrodla===v.wersja?'zrodlo':v.pomiarZ&&poz(v)!==poz(p)?'drugi':'osoba'
  return {wersja:v.wersja,skad,kiedy:v.zapisano??null,bylo:n?p.metry:null}
}
export function pozycja({dostawca,id,zrodlo,dzien,wersje}){
  const o=wersje.at(-1),a=autorMetrow(wersje),braki=[],z=a.skad==='drugi'?wersje.find(v=>v.wersja===a.wersja).pomiarZ:null,urzadzenie=z?z.urzadzenie??null:o.urzadzenie??null,start=o.start??(dostawca==='biegamy'&&zrodlo==='recznie'?'dzien':null)
  if(!urzadzenie&&a.skad!=='osoba'&&zrodlo!=='recznie'||z&&!z.urzadzenie)braki.push('urzadzenie');if(!Number.isFinite(a.kiedy))braki.push('chwila');if(['gpx','fit','reczny'].includes(dostawca)&&o.strefa==='Europe/Warsaw')braki.push('strefa');if(start==='dzien')braki.push('godzina')
  return {dostawca,id,dzien,strefa:o.strefa??null,utc:start==='dzien'?null:o.utc??null,metry:o.metry,skad:a.skad,wersja:a.wersja,wersji:wersje.length,kiedy:a.kiedy,pierwotnie:wersje[0].metry,...(a.bylo!==null?{bylo:a.bylo}:{}),pomiar:z?{dostawca:z.dostawca,id:z.id}:{dostawca,id},urzadzenie,
    ...(wersje.some(v=>v.decyzja?.wybor==='osobny')?{osobnyOd:wersje.findLast(v=>v.decyzja?.wybor==='osobny').decyzja.kolizje??[]}:{}),...(o.przeniesionyZ?{przeniesionyZ:o.przeniesionyZ}:{}),braki}
}
// m: {historia:[{dostawca,id,zrodlo,dzien,wersje}]}. okres: początek daty, np. '2027' albo '2027-03'.
export function pochodzenieOkresu(m,okres){
  const tu=m.historia.filter(x=>x.dzien.startsWith(okres)&&x.wersje.length),pozycje=[],ukryte=[]
  for(const x of tu)(x.wersje.at(-1).aktywny?pozycje:ukryte).push(pozycja(x))
  pozycje.sort((a,b)=>a.dzien<b.dzien?-1:a.dzien>b.dzien?1:(a.utc??0)-(b.utc??0)||(a.id<b.id?-1:1))
  const skad={};for(const p of pozycje){const s=skad[p.skad]??={wpisow:0,metry:0};s.wpisow++;s.metry+=p.metry}
  const braki={};for(const p of pozycje)for(const b of p.braki){const s=braki[b]??={wpisow:0,metry:0};s.wpisow++;s.metry+=p.metry}
  return {kontrakt:KONTRAKT_POCHODZENIA,okres,metry:pozycje.reduce((n,p)=>n+p.metry,0),pozycje,ukryte,skad,braki}
}
