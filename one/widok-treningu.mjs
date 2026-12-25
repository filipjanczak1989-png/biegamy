import {podsumuj,segmenty,opisBudowy,typBudowy,celSlowem,dystansSlowem,czasSlowem,KROKI,GRANICE} from './trening.mjs'
import {czytajTrening} from './trening-tekst.mjs'

// Trening ze strukturą na ekranie: opis słowami, sumy i lista części. Liczby pochodzą z trening.mjs. Układ i wykres należą do Astry II (data-blok).
const zegar=s=>s>=3600?Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'):Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
export function suma(x,f){
  if(!x.pelne&&!x.do)return 'nie wiadomo'
  return (x.pelne?'':'co najmniej ')+(x.od===x.do?f(x.od):f(x.od)+' – '+f(x.do))
}
const dystans=m=>dystansSlowem(m>=10000?Math.round(m/10)*10:m)
export function podgladBudowy(r,b,{el},odniesienie={}){
  const p=podsumuj(b,odniesienie),blok=el(r,'div')
  blok.dataset.blok='trening'
  el(blok,'p',opisBudowy(b)).style.overflowWrap='anywhere'
  const l=el(blok,'dl'),para=(n,w)=>{el(l,'dt',n);el(l,'dd',w)}
  para('Dystans',suma(p.dystans,dystans))
  para('Czas',suma(p.czas,zegar))
  if(p.powtorzen){
    para('Powtórzenia',String(p.powtorzen))
    if(p.glowna.dystans.do)para('Część główna',suma(p.glowna.dystans,dystans)+(p.glowna.zPrzerwami.do>p.glowna.dystans.do?', z przerwami '+suma(p.glowna.zPrzerwami,dystans):''))
    if(p.glowna.czas.do)para('Czas pracy',suma(p.glowna.czas,zegar))
    if(p.odpoczynek.do||!p.odpoczynek.pelne)para('Czas przerw',suma(p.odpoczynek,zegar))
  }
  if(p.obciazenie)para('Obciążenie',(p.obciazenie.szacunek?'około ':'')+(p.obciazenie.od===p.obciazenie.do?p.obciazenie.od:p.obciazenie.od+' – '+p.obciazenie.do)+' pkt')
  if(p.szacunek)para('Szacunek przy Twoim spokojnym tempie',dystans(p.szacunek.dystans.do)+' · '+zegar(p.szacunek.czas.do))
  const bez=[...new Set([...(p.czas.bez??[]),...(p.dystans.bez??[])])]
  if(bez.length)el(blok,'p','Bez pełnej sumy, bo nie zadano tempa albo dystansu: '+bez.join(', ')+'.','sub')
  const d=el(blok,'details'),s=segmenty(b,odniesienie)
  el(d,'summary','Część po części · '+s.length)
  const o=el(d,'ol')
  for(const x of s){
    const w=el(o,'li',[x.etykieta,celSlowem(x),x.miejsce.length?x.miejsce.map(([i,n])=>i+' z '+n).join(', '):''].filter(Boolean).join(' · '))
    Object.assign(w.dataset,{rola:x.rola,poziom:x.poziom??'',szerokosc:x.szerokosc})
  }
  return blok
}

// Edytor: tekst zamienia się w budowę, a każdą część można potem poprawić osobno. Zwraca funkcję z budową albo null.
export function edytorBudowy(root,w,{el,lista,przycisk},{zmiana=()=>{}}={}){
  const pole=el(root,'details','','reczny')
  pole.dataset.blok='budowa'
  el(pole,'summary','Opisz trening słowami')
  el(pole,'p','Na przykład: 3 km spokojnie + 3 × (4 × 400 m po 78–80 s, przerwa 200 m truchtu), przerwa między seriami 3 min + 2 km schłodzenia.','sub')
  const tekst=Object.assign(el(el(pole,'label','Trening'),'textarea'),{maxLength:1000,rows:3,value:w?.budowa?opisBudowy(w.budowa):''})
  const wynik=el(pole,'div')
  wynik.setAttribute('role','status')
  let budowa=w?.budowa??null
  if(budowa)pole.open=true
  function pokaz({zalozenia=[],niezrozumiane=[]}={}){
    wynik.replaceChildren()
    if(niezrozumiane.length)el(wynik,'p','Nie rozumiem: „'+niezrozumiane.join('”, „')+'”. Popraw ten fragment albo wpisz go w opisie.','uwaga')
    for(const t of zalozenia)el(wynik,'p',t,'sub')
    if(budowa)podgladBudowy(wynik,budowa,{el})
  }
  przycisk(pole,'Przelicz trening',()=>{
    const r=czytajTrening(tekst.value)
    budowa=r.ok?r.budowa:null
    pokaz(r)
    zmiana(budowa)
    return budowa?'Trening przeliczony. Sprawdź części i zapisz.':'Trening nie jest jeszcze gotowy.'
  })
  przycisk(pole,'Usuń strukturę',()=>{budowa=null;tekst.value='';pokaz();zmiana(null);return 'Trening bez struktury. Wpisz dystans albo odcinki.'})
  if(budowa)pokaz()
  return {budowa:()=>budowa,otworz(){pole.open=true},
    // Zmieniony, ale nieprzeliczony tekst nie może zapisać poprzedniej wersji.
    nieprzeliczony:()=>!!tekst.value.trim()&&(!budowa||czytajTrening(tekst.value).ok&&opisBudowy(czytajTrening(tekst.value).budowa)!==opisBudowy(budowa))}
}
export {typBudowy,KROKI,GRANICE,czasSlowem}
