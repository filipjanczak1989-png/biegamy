// Wskaźniki pojedynczego biegu, serii i dwóch okresów. Tego samego pliku używa przeglądarka, więc jedyny import to rodzaje.mjs, który też tam jest.
// Reszta wskaźników: nauka.mjs.
// Każdy wynik ma `stan`. „policzone” niesie liczbę, każdy inny mówi, czego brakuje i ile trzeba. Metodologia: dokumenty/SPORT-SCIENCE.md.
import {porownywalneTempo} from './rodzaje.mjs'
export const suma=(l,f=x=>x)=>l.reduce((n,x)=>n+f(x),0)
export const d1=x=>Math.round(x*10)/10
export const malo=(jest,trzeba,czego)=>({stan:'za mało danych',jest,trzeba,czego})
export const MINIMUM=Object.freeze({podobne:2,powtorzenia:2,okrazenia:4,dryfSekund:1200,rozkladBiegow:8,spokojne:3})

// Zmiana w procentach między okresami. Bez punktu odniesienia procentu nie ma: wzrost od zera to nie 100%.
export const zmianaProcent=(teraz,wczesniej)=>wczesniej>0&&Number.isFinite(teraz)?Math.round((teraz-wczesniej)/wczesniej*100):null

// Bieg na tle najwyżej trzech wcześniejszych biegów tego samego rodzaju. Średnia ważona dystansem, czyli łączny czas przez łączny dystans.
export function wobecPodobnych(bieg,inne){
  const l=bieg.rodzaj?inne.filter(x=>x!==bieg&&x.rodzaj===bieg.rodzaj&&x.metry>0&&x.czas>0&&x.dzien<=bieg.dzien).sort((a,b)=>a.dzien<b.dzien?1:-1).slice(0,3):[]
  if(!(bieg.metry>0&&bieg.czas>0))return malo(0,1,'biegu z dystansem i czasem')
  if(l.length<MINIMUM.podobne)return malo(l.length,MINIMUM.podobne,'wcześniejszych biegów tego rodzaju')
  const p=porownywalneTempo([bieg,...l]),tempo=p.jedno(bieg),srednie=p.razem(l)
  return {stan:'policzone',tempo,srednie,biegow:l.length,roznica:tempo-srednie,podstawa:p.podstawa,jak:p.jak}
}

// Powtórzenia jednej serii w kolejności. rozrzut: (najwolniejsze − najszybsze) / średnia. trend: ostatnie wobec pierwszego, plus to zwolnienie.
export function seria(powtorzenia){
  const l=powtorzenia.filter(x=>x.tempo>0).sort((a,b)=>a.raz-b.raz)
  if(l.length<MINIMUM.powtorzenia)return malo(l.length,MINIMUM.powtorzenia,'powtórzeń z tempem')
  const srednie=suma(l,x=>x.tempo)/l.length,naj=l.reduce((a,b)=>b.tempo<a.tempo?b:a),slab=l.reduce((a,b)=>b.tempo>a.tempo?b:a),pierwsze=l[0],ostatnie=l.at(-1)
  return {stan:'policzone',powtorzen:l.length,srednie,najszybsze:naj,najwolniejsze:slab,pierwsze,ostatnie,rozrzut:(slab.tempo-naj.tempo)/srednie,trend:(ostatnie.tempo-pierwsze.tempo)/pierwsze.tempo}
}

// Dwie połowy biegu ciągłego z okrążeń. Okrążenie na granicy dzielimy w jego średnim tempie, więc musi być krótkie wobec całości.
const okrazenia=l=>l.filter(x=>x.metry>0&&x.sekundy>0)
export function polowy(lapy){
  const l=okrazenia(lapy),metry=suma(l,x=>x.metry)
  if(l.length<MINIMUM.okrazenia)return malo(l.length,MINIMUM.okrazenia,'okrążeń z dystansem i czasem')
  if(l.some(x=>x.metry>metry/3))return {stan:'za długie okrążenia'}
  let przed=0,t1=0
  for(const x of l){
    const czesc=Math.min(1,Math.max(0,(metry/2-przed)/x.metry))
    t1+=x.sekundy*czesc
    przed+=x.metry
  }
  const t2=suma(l,x=>x.sekundy)-t1,roznica=(t2-t1)/t1*100
  return {stan:'policzone',pierwsza:t1/metry*2000,druga:t2/metry*2000,roznica:d1(roznica),rodzaj:roznica<=-1?'negative split':roznica>=1?'positive split':'równy'}
}
// Rozrzut tempa okrążeń: odchylenie standardowe ważone dystansem, w procentach średniego tempa.
export function stabilnosc(lapy){
  const l=okrazenia(lapy)
  if(l.length<MINIMUM.okrazenia)return malo(l.length,MINIMUM.okrazenia,'okrążeń z dystansem i czasem')
  const metry=suma(l,x=>x.metry),srednie=suma(l,x=>x.sekundy)*1000/metry
  return {stan:'policzone',tempo:srednie,zmiennosc:d1(Math.sqrt(suma(l,x=>x.metry*(x.sekundy*1000/x.metry-srednie)**2)/metry)/srednie*100)}
}
// Dryf tętna: o ile procent spadł stosunek prędkości do tętna między połowami czasu. Dodatni wynik to wyższe tętno przy tym samym tempie.
export function dryf(lapy){
  const wszystkie=okrazenia(lapy),l=wszystkie.filter(x=>x.tetno>0),czas=suma(l,x=>x.sekundy)
  if(l.length<MINIMUM.okrazenia||l.length<wszystkie.length)return malo(l.length,Math.max(MINIMUM.okrazenia,wszystkie.length),'okrążeń z tętnem')
  if(czas<MINIMUM.dryfSekund)return malo(czas,MINIMUM.dryfSekund,'sekund biegu')
  if(l.some(x=>x.sekundy>czas/3))return {stan:'za długie okrążenia'}
  const p=[{m:0,t:0,h:0},{m:0,t:0,h:0}]
  let przed=0
  for(const x of l){
    const c=Math.min(1,Math.max(0,(czas/2-przed)/x.sekundy))
    for(const [i,k] of [[0,c],[1,1-c]]){p[i].m+=x.metry*k;p[i].t+=x.sekundy*k;p[i].h+=x.tetno*x.sekundy*k}
    przed+=x.sekundy
  }
  const [a,b]=p.map(x=>(x.m/x.t)/(x.h/x.t))
  return {stan:'policzone',dryf:d1((a-b)/a*100),tetno:p.map(x=>Math.round(x.h/x.t))}
}
// Metry na minutę na jedno uderzenie serca. Porównywać wolno tylko podobne biegi tej samej osoby.
export function ekonomia(lapy){
  const l=okrazenia(lapy).filter(x=>x.tetno>0),t=suma(l,x=>x.sekundy)
  if(!l.length||l.length<okrazenia(lapy).length)return malo(l.length,Math.max(1,okrazenia(lapy).length),'okrążeń z tętnem')
  return {stan:'policzone',metryNaUderzenie:Math.round(suma(l,x=>x.metry)/suma(l,x=>x.tetno*x.sekundy/60)*1000)/1000,sekund:t}
}
// Połowy, stabilność i dryf mają sens tylko w biegu ciągłym. Seria powtórzeń ma własną miarę.
export const CIAGLE=new Set(['Spokojny','Spokojny bieg','Długi','Długi bieg','Tempo','Bieg ciągły','Start'])
export const przebieg=(lapy,rodzaj)=>CIAGLE.has(rodzaj)?{polowy:polowy(lapy),stabilnosc:stabilnosc(lapy),dryf:dryf(lapy),ekonomia:ekonomia(lapy)}:null
