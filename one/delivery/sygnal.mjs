// Wyłącznie znormalizowane próbki laboratoryjne. Brak transportu i komend sprzętowych.
export const kanaly=Object.freeze({
  biezna:['Bieżnia · FTMS','km/h',9,40],
  rower:['Rower · FTMS','km/h',22,150],
  tetno:['Tętno · HR','ud./min',128,255],
  korba:['Korba · CSC','obr./min',70,300],
  kinect:['Kinect v2 · krok','kroków/min',150,300]
})
export function wejscie(kanal){
  if(!Object.hasOwn(kanaly,kanal))throw Error('Nieznany kanał')
  const [nazwa,jednostka,,maks]=kanaly[kanal]
  let ostatni=-1,stop=false,pauza=false,wartosc=null,czas=-1
  function krok(akcja,teraz,ramka){
    if(stop)return stan()
    if(akcja==='stop'){stop=true;wartosc=null;return stan()}
    if(!Number.isFinite(teraz)||teraz<0||teraz<czas)throw Error('Sprawdź zegar')
    czas=teraz
    // Po utracie sygnału nawet nowa próbka nie wznawia ruchu bez decyzji.
    if(akcja==='utrata'||(ostatni>=0&&teraz-ostatni>500)){pauza=true;wartosc=null}
    if(akcja==='probka'){
      const {id,t,v,osoby}=ramka??{}
      if(id!==kanal||!Number.isFinite(t)||t<0||t<=ostatni||t>teraz||teraz-t>500||
        !Number.isFinite(v)||v<0||v>maks||(kanal==='tetno'&&v===0)||
        (kanal==='kinect'&&osoby!==1)){
        pauza=true;wartosc=null
      }else{ostatni=t;wartosc=v}
    }else if(akcja==='wznow'&&wartosc!==null)pauza=false
    else if(!['tik','utrata','wznow'].includes(akcja))throw Error('Nieznana akcja')
    return stan()
  }
  function stan(){
    return {zrodlo:'symulacja',nazwa,jednostka,stan:stop?'stop':pauza?'pauza':wartosc===null?'oczekiwanie':'aktywny',
      wartosc:pauza?null:wartosc}
  }
  return krok
}

export function proba(){
  return Object.entries(kanaly).map(([id,[nazwa,jednostka,v]])=>{
    const krok=wejscie(id)
    const probka=t=>krok('probka',t,{id,t,v,osoby:1})
    const start=probka(0)
    const poprawny=start.wartosc===v&&krok('tik',501).stan==='pauza'&&
      probka(502).stan==='pauza'&&krok('wznow',503).wartosc===v&&
      krok('stop',504).stan==='stop'&&probka(505).wartosc===null
    return nazwa+' · '+v+' '+jednostka+' · '+(poprawny?'pauza, wznowienie i Stop poprawne':'błąd próby')
  })
}

// Model wyłącznie cyfrowy. Brak wyjścia sterownika. Każdy błąd wymaga
// osobnego potwierdzenia operatora, po którym poprzedni gest przepada.
export function recepcja(){
  let stan='blokada'
  return ({akcja,operator,polaczenie,wolnaStrefa}={})=>{
    if(polaczenie!==true||wolnaStrefa!==true||operator!==true||akcja==='stop')stan='blokada'
    else if(akcja==='reset')stan='spoczynek'
    else if(akcja==='powitaj'&&stan==='spoczynek')stan='gest cyfrowy'
    else if(akcja==='koniec'&&stan==='gest cyfrowy')stan='spoczynek'
    else stan='blokada'
    return stan
  }
}
export function probaRobota(){
  const krok=recepcja()
  const warunki={operator:true,polaczenie:true,wolnaStrefa:true}
  const ok=krok({...warunki,akcja:'reset'})==='spoczynek'&&
    krok({...warunki,akcja:'powitaj'})==='gest cyfrowy'&&
    krok({...warunki,akcja:'stop'})==='blokada'&&
    krok({...warunki,akcja:'powitaj'})==='blokada'
  return 'Robot · symulacja · '+(ok?'Stop blokuje ponowienie gestu':'błąd blokady')
}
