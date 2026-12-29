import {dzienZRokiem} from './widok-planu.mjs'
import {seria,przebieg} from './nauka-biegu.mjs'

// Wskaźniki sportowe na ekranie. Liczy je nauka.mjs i nauka-biegu.mjs, tutaj są tylko słowa. Układ i wykresy należą do Astry II (data-blok).
const l1=n=>String(Math.round(n*10)/10).replace('.',',')
const minuty=s=>{const x=Math.round(s);return Math.floor(x/60)+':'+String(x%60).padStart(2,'0')}
// Najpierw całe minuty, potem godziny. Odwrotnie wychodziło „1 h 60 min”.
const godz=s=>{const m=Math.round(s/60);return m>=60?Math.floor(m/60)+' h '+m%60+' min':m+' min'}
export const brakSlowem=x=>x.stan==='za długie okrążenia'?'Okrążenia są za długie, żeby porównać części biegu.':'Za mało danych: '+x.jest+' z '+x.trzeba+' '+x.czego+'.'
export function opisSerii(powtorzenia){
  const s=seria(powtorzenia)
  if(s.stan!=='policzone')return ''
  return 'Rozrzut tempa '+l1(s.rozrzut*100)+'% · ostatnie powtórzenie '+(Math.abs(s.trend)<.005?'w tempie pierwszego':l1(Math.abs(s.trend)*100)+'% '+(s.trend>0?'wolniejsze':'szybsze')+' od pierwszego')
}
export function opisPrzebiegu(r,lapy,rodzaj,{el}){
  const x=przebieg(lapy,rodzaj)
  if(!x)return
  const b=el(r,'div')
  b.dataset.blok='przebieg'
  el(b,'h4','Przebieg biegu')
  el(b,'p',x.polowy.stan==='policzone'?'Pierwsza połowa '+minuty(x.polowy.pierwsza)+'/km, druga '+minuty(x.polowy.druga)+'/km · '+({'negative split':'druga szybsza (negative split)','positive split':'druga wolniejsza (positive split)','równy':'równo'})[x.polowy.rodzaj]+', '+l1(Math.abs(x.polowy.roznica))+'%':'Połowy biegu · '+brakSlowem(x.polowy))
  if(x.stabilnosc.stan==='policzone')el(b,'p','Zmienność tempa okrążeń · '+l1(x.stabilnosc.zmiennosc)+'%')
  // Tętno tylko wtedy, gdy serwer je w ogóle podał tej osobie. Inaczej nie wspominamy o nim ani słowem.
  if(lapy.some(w=>w.tetno>0)){
    el(b,'p',x.dryf.stan==='policzone'?'Dryf tętna · '+l1(x.dryf.dryf)+'% · średnio '+x.dryf.tetno.join(' i ')+' ud./min w połowach czasu':'Dryf tętna · '+brakSlowem(x.dryf))
    if(x.ekonomia.stan==='policzone')el(b,'p','Metry na uderzenie serca · '+String(x.ekonomia.metryNaUderzenie).replace('.',',')+'. Porównuj tylko z podobnymi biegami.')
  }
}
export function czescWskaznikow(r,x,{el}){
  const b=el(r,'div','','zapis')
  b.dataset.blok='wskazniki'
  el(b,'h2','Wskaźniki')
  const p=x.progowe
  if(p.stan==='policzone'){
    el(b,'b','Tempo progowe · około '+minuty(p.tempo)+'/km')
    el(b,'p','To tempo na godzinę biegu, przeliczone z wyniku '+p.zrodlo.dystans+' w '+(p.zrodlo.czas>=3600?Math.floor(p.zrodlo.czas/3600)+':'+String(Math.floor(p.zrodlo.czas%3600/60)).padStart(2,'0')+':'+String(p.zrodlo.czas%60).padStart(2,'0'):minuty(p.zrodlo.czas))+' z dnia '+dzienZRokiem(p.zrodlo.dzien)+'. Przedział '+minuty(p.od)+'–'+minuty(p.do)+'/km.')
    const s=el(b,'ul')
    for(const z of x.strefy)el(s,'li','Strefa '+z.strefa+' · '+(z.wolniej===null?'wolniej niż '+minuty(z.szybciej):z.szybciej===null?'szybciej niż '+minuty(z.wolniej):minuty(z.wolniej)+'–'+minuty(z.szybciej))+'/km').dataset.strefa=z.strefa
  }else el(b,'p','Tempo progowe i strefy · '+brakSlowem(p))
  const i=x.rozklad
  if(i.stan==='policzone'){
    el(b,'p','Intensywność z 28 dni · lekko '+i.procent.lekko+'%, średnio '+i.procent.srednio+'%, mocno '+i.procent.mocno+'% czasu biegania ('+godz(i.sekundy.lekko+i.sekundy.srednio+i.sekundy.mocno)+')')
    el(b,'p','Liczymy ją z rodzaju treningu, a nie z tętna.'+(i.bezRodzaju?' Bez rodzaju lub czasu · '+i.bezRodzaju+'.':''),'sub')
  }else el(b,'p','Intensywność z 28 dni · '+brakSlowem(i))
  const g=x.regularnosc
  el(b,'p',g.stan==='policzone'?'Regularność · trening w '+g.aktywnych+' z '+g.tygodni+' pełnych tygodni, średnio '+l1(g.dniTygodnia)+' dnia w tygodniu'+(g.przerwa===null?'':', najdłuższa przerwa '+g.przerwa+' dni'):'Regularność · '+brakSlowem(g))
}
