// Router modeli. Wie, którzy dostawcy istnieją, co potrafią i w jakiej kolejności ich próbować. Nie woła modelu sam: oddaje nazwy,
// a wywołanie idzie przez bramę AI, która sprawdza zgody i minimalizuje dane. Dziś dostawcą może być wyłącznie lokalna atrapa
// (lokalny:true). Prawdziwy dostawca albo model lokalny wejdzie tu po osobnej decyzji, bez zmiany silnika: nowy wpis i kolejność.
export function routerModeli({dostawcy={},kolejnosc={}}={}){
  const znani=new Map()
  for(const [nazwa,d] of Object.entries(dostawcy)){
    if(d?.lokalny!==true||typeof d.model!=='string'||!Array.isArray(d.cele))throw Object.assign(Error('Dostawca '+nazwa+' nie jest lokalną atrapą z listą celów'),{kod:500})
    znani.set(nazwa,Object.freeze({model:d.model,cele:Object.freeze([...d.cele])}))
  }
  for(const [cel,lista] of Object.entries(kolejnosc))for(const n of lista)if(!znani.get(n)?.cele.includes(cel))throw Object.assign(Error('Kolejność celu '+cel+' wskazuje dostawcę, który go nie obsługuje: '+n),{kod:500})
  return Object.freeze({
    // Najpierw jawna kolejność celu, potem pozostali, którzy cel obsługują. Pusta lista znaczy: odpowiedź lokalna albo żadna.
    dla(cel){
      const jawni=kolejnosc[cel]??[]
      return [...jawni,...[...znani].filter(([n,d])=>d.cele.includes(cel)&&!jawni.includes(n)).map(([n])=>n)]
    },
    opis:()=>[...znani].map(([nazwa,d])=>({nazwa,model:d.model,cele:[...d.cele]}))
  })
}

// Router inteligencji (etap 6). Rozstrzyga, skąd ma przyjść odpowiedź: z reguł lokalnych, z narzędzi analitycznych One, z modelu
// lokalnego czy z modelu w chmurze. Liczy koszty, pilnuje limitów i opóźnień, odcina dostawcę, który się psuje, i przełącza
// bezpiecznie: w stronę bardziej prywatnej warstwy zawsze, w stronę chmury tylko wtedy, gdy polityka na to pozwala.
// Dziś każdy model jest atrapą. Prawdziwego dostawcy nie da się tu nawet zarejestrować: wymaga to osobnej decyzji i zmiany tego pliku.
// Router nie woła modeli. Oddaje kolejność, a wywołanie idzie przez bramę AI, która sprawdza zgody i przycina dane.
export const WARSTWY=Object.freeze(['reguly','analityka','model-lokalny','chmura'])
const blad=tekst=>Object.assign(Error(tekst),{kod:500})
export function routerInteligencji({dostawcy={},polityka={},zegar=Date.now}={}){
  const zasady={chmura:false,eskalacja:false,budzetDzienny:0,awarie:{prog:3,przerwa:60000},...polityka,awarie:{prog:3,przerwa:60000,...(polityka.awarie??{})}}
  const znani=new Map()
  for(const [nazwa,d] of Object.entries(dostawcy)){
    if(!WARSTWY.includes(d?.rodzaj)||!Array.isArray(d.cele))throw blad('Dostawca '+nazwa+' nie ma warstwy albo listy celów')
    const model=d.rodzaj==='model-lokalny'||d.rodzaj==='chmura'
    // Modele: wyłącznie atrapy. Warstwy lokalne nic nie kosztują, bo niczego nie wołają.
    if(model&&d.atrapa!==true)throw blad('Dostawca '+nazwa+' nie jest atrapą. Prawdziwy model wymaga osobnej decyzji')
    if(!model&&(d.koszt??0)!==0)throw blad('Warstwa lokalna '+nazwa+' nie może mieć kosztu')
    if(![d.koszt??0,d.opoznienie??0].every(v=>Number.isFinite(v)&&v>=0))throw blad('Dostawca '+nazwa+' ma zły koszt albo opóźnienie')
    znani.set(nazwa,{rodzaj:d.rodzaj,cele:[...d.cele],koszt:d.koszt??0,opoznienie:d.opoznienie??0,limit:{naMinute:d.limit?.naMinute??Infinity,naDzien:d.limit?.naDzien??Infinity},
      zatwierdzony:d.zatwierdzony===true,wolania:[],wydano:[],awarie:0,przerwaDo:0,proba:false,sredniaMs:null})
  }
  const dzien=t=>Math.floor(t/86400000)
  const wOknie=(l,od)=>l.filter(t=>t>od)
  const wydaneDzis=()=>{const t=zegar();return [...znani.values()].reduce((a,d)=>a+d.wydano.filter(w=>dzien(w.t)===dzien(t)).reduce((x,w)=>x+w.koszt,0),0)}
  // Dlaczego dostawca nie może teraz odpowiadać. null znaczy: może.
  function przeszkoda(nazwa,d,{budzetMs=Infinity,poprzednia=null}={}){
    const t=zegar()
    if(d.rodzaj==='chmura'&&!zasady.chmura)return 'chmura-wylaczona'
    if(d.rodzaj==='chmura'&&!d.zatwierdzony)return 'niezatwierdzony'
    // Przełączanie: z modelu lokalnego do chmury tylko za zgodą polityki. W drugą stronę zawsze wolno.
    if(d.rodzaj==='chmura'&&poprzednia==='model-lokalny'&&!zasady.eskalacja)return 'bez-eskalacji-do-chmury'
    if(d.przerwaDo>t)return 'przerwa-po-awariach'
    if(wOknie(d.wolania,t-60000).length>=d.limit.naMinute)return 'limit-minutowy'
    if(d.wolania.filter(x=>dzien(x)===dzien(t)).length>=d.limit.naDzien)return 'limit-dzienny'
    if(d.koszt>0&&wydaneDzis()+d.koszt>zasady.budzetDzienny)return 'budzet-dzienny'
    if((d.sredniaMs??d.opoznienie)>budzetMs)return 'za-wolny'
    return null
  }
  const kolejnosc=cel=>[...znani].filter(([,d])=>d.cele.includes(cel)).sort(([an,a],[bn,b])=>WARSTWY.indexOf(a.rodzaj)-WARSTWY.indexOf(b.rodzaj)||a.koszt-b.koszt||a.opoznienie-b.opoznienie||(an<bn?-1:1))
  return Object.freeze({
    // Pełny plan dla celu, z powodem przy każdym odrzuconym. To jest zapis decyzji routera, do wglądu i do prób.
    plan(cel,opcje={}){
      let poprzednia=null
      return kolejnosc(cel).map(([nazwa,d])=>{
        const powod=przeszkoda(nazwa,d,{...opcje,poprzednia})
        if(!powod&&(d.rodzaj==='model-lokalny'||d.rodzaj==='chmura'))poprzednia=poprzednia??d.rodzaj
        return {nazwa,warstwa:d.rodzaj,przyjety:!powod,...(powod?{powod}:{}),koszt:d.koszt}
      })
    },
    // Modele do wywołania przez bramę, w kolejności. Warstwy lokalne (reguły, analityka) silnik obsługuje sam, przed modelami.
    dla(cel,opcje={}){return this.plan(cel,opcje).filter(p=>p.przyjety&&(p.warstwa==='model-lokalny'||p.warstwa==='chmura')).map(p=>p.nazwa)},
    // Wynik wywołania: ok, czas i koszt. Trzy porażki z rzędu odcinają dostawcę na minutę; potem dostaje jedną próbę.
    zglos(nazwa,{ok,ms=null,koszt=null}={}){
      const d=znani.get(nazwa),t=zegar()
      if(!d)return
      d.wolania.push(t)
      d.wolania=wOknie(d.wolania,t-2*86400000)
      if(ok){
        d.awarie=0
        d.wydano.push({t,koszt:koszt??d.koszt})
        d.wydano=d.wydano.filter(w=>w.t>t-2*86400000)
        if(Number.isFinite(ms)&&ms>=0)d.sredniaMs=d.sredniaMs===null?ms:Math.round(.7*d.sredniaMs+.3*ms)
      }else if(++d.awarie>=zasady.awarie.prog){
        d.przerwaDo=t+zasady.awarie.przerwa
        d.awarie=zasady.awarie.prog-1
      }
    },
    stan(){
      const t=zegar()
      return {wydaneDzis:wydaneDzis(),budzetDzienny:zasady.budzetDzienny,chmura:zasady.chmura,dostawcy:[...znani].map(([nazwa,d])=>({nazwa,warstwa:d.rodzaj,przeszkoda:przeszkoda(nazwa,d),
        awarie:d.awarie,wolanDzis:d.wolania.filter(x=>dzien(x)===dzien(t)).length,sredniaMs:d.sredniaMs}))}
    },
    opis:()=>[...znani].map(([nazwa,d])=>({nazwa,warstwa:d.rodzaj,cele:[...d.cele],koszt:d.koszt}))
  })
}
