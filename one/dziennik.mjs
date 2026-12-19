// Osobna próba importu. Adapter i zakres są ustalane przez hosta.
// Nie przyjmuje deklaracji źródła, odznak ani celu zbiórki w rekordzie.
const sprawdz=ok=>{if(!ok)throw new RangeError('Nieprawidłowa próbka importu.')}
const ident=x=>typeof x==='string' && /^[a-z0-9_-]{1,48}$/.test(x)
const dozwolone=['gps','sprzet','recznie','gra','symulacja']
function nakladaja(p,w){
  return Math.abs(w.utc-p.utc)<=120000 ||
    (w.utc<p.utc+p.czas*1000 && p.utc<w.utc+w.czas*1000)
}
function dataLokalna(ms,strefa){
  const pola=new Intl.DateTimeFormat('sv-SE',{timeZone:strefa,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(ms)
  return ['year','month','day'].map(k=>pola.find(w=>w.type===k).value).join('-')
}
export function dziennik(){
  const zakresy=new Map()
  function otworz(org,konto){
    sprawdz(ident(org)&&ident(konto))
    const klucz=JSON.stringify([org,konto])
    if(!zakresy.has(klucz)) zakresy.set(klucz,{decyzje:new Map(),sport:new Map(),wirtualne:new Map(),konflikty:new Map()})
    const {decyzje,sport,wirtualne,konflikty}=zakresy.get(klucz)
    function port(zrodlo,dostawca){
      sprawdz(dozwolone.includes(zrodlo)&&ident(dostawca))
      const gra=['gra','symulacja'].includes(zrodlo)
      const rejestr=gra?wirtualne:sport
      return w=>{
        sprawdz(w&&Object.getPrototypeOf(w)===Object.prototype)
        const pola=['id','utc','strefa','metry','czas','ruch']
        sprawdz(Object.keys(w).length===pola.length&&pola.every(k=>Object.hasOwn(w,k)))
        const {id,utc,strefa,metry,czas,ruch}=w
        sprawdz(ident(id)&&typeof strefa==='string'&&strefa.length>0&&strefa.length<=70)
        sprawdz(Number.isSafeInteger(utc)&&Math.abs(utc)<=8640000000000000)
        sprawdz(Number.isSafeInteger(metry)&&metry>=0&&metry<=10000000)
        sprawdz(Number.isSafeInteger(czas)&&czas>0&&czas<=366*86400)
        sprawdz(ruch===null||Number.isSafeInteger(ruch)&&ruch>=0&&ruch<=czas)
        const dzien=dataLokalna(utc,strefa)
        sprawdz(/^(19|20)\d\d-/.test(dzien))
        const dane={id,utc,strefa,dzien,metry,czas,ruch,zrodlo,dostawca}
        const k=JSON.stringify([dostawca,id])
        const poprzedni=rejestr.get(k)??(gra?undefined:konflikty.get(k)??decyzje.get(k))
        if(poprzedni){
          if(JSON.stringify(poprzedni)!==JSON.stringify(dane))return 'konflikt'
          return 'powtorzenie'
        }
        // Kolizje przedziałów oraz rozbieżności zegarów do dwóch minut
        // czekają na rozstrzygnięcie. Nie łączymy rekordów heurystyką.
        if(!gra&&[...sport.values()].some(p=>nakladaja(p,dane))){
          konflikty.set(k,dane)
          return 'do sprawdzenia'
        }
        rejestr.set(k,dane)
        return gra?'wirtualne':'zapisano'
      }
    }
    function raport(okres){
      sprawdz(typeof okres==='string'&&/^(?:19|20)\d\d(?:-(?:0[1-9]|1[012])(?:-\d\d)?)?$/.test(okres))
      if(okres.length===10)sprawdz(new Date(okres+'T00:00:00Z').toISOString().slice(0,10)===okres)
      const wpisy=[...sport.values()].filter(w=>w.dzien.startsWith(okres))
      const suma=k=>wpisy.reduce((a,b)=>a+b[k],0)
      const metry=suma('metry'),czas=suma('czas')
      const ruch=wpisy.length&&wpisy.every(w=>w.ruch!==null)?suma('ruch'):null
      return {metry,czas,ruch,liczba:wpisy.length,
        tempo:metry&&ruch?1000*ruch/metry:null,
        kmh:metry&&ruch?3.6*metry/ruch:null,
        doSprawdzenia:[...konflikty.values()].filter(w=>w.dzien.startsWith(okres)).length,
        wirtualne:[...wirtualne.values()].filter(w=>w.dzien.startsWith(okres)).length}
    }
    function porownaj(){
      return [...konflikty.values()].map(w=>({
        wpis:structuredClone(w),
        podobne:[...sport.values()].filter(p=>nakladaja(p,w)).map(p=>structuredClone(p))
      }))
    }
    function rozstrzygnij(dostawca,id,wynik){
      const k=JSON.stringify([dostawca,id])
      sprawdz(konflikty.has(k)&&['duplikat','osobny'].includes(wynik))
      const w=konflikty.get(k)
      if(wynik==='osobny')sport.set(k,w)
      else decyzje.set(k,w)
      konflikty.delete(k)
      return wynik
    }
    return {port,raport,porownaj,rozstrzygnij}
  }
  return {otworz}
}
