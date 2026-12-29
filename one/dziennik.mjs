// Osobna próba importu. Adapter i zakres są ustalane przez hosta.
// Nie przyjmuje deklaracji źródła, odznak ani celu zbiórki w rekordzie.
const sprawdz=ok=>{if(!ok)throw new RangeError('Nieprawidłowa próbka importu.')}
const poprawnyDystans=m=>Number.isSafeInteger(m)&&m>=0&&m<=10000000
const ident=x=>typeof x==='string' && /^[a-z0-9_-]{1,48}$/.test(x)
const dozwolone=['gps','sprzet','recznie','gra','symulacja']
function nakladaja(p,w){
  return Math.abs(w.utc-p.utc)<=120000 ||
    (w.utc<p.utc+p.czas*1000 && p.utc<w.utc+w.czas*1000)
}
// Rekonstrukcja historii używa wielokrotnie tej samej strefy. Bez danych użytkownika.
const formaty=new Map()
export function dataLokalna(ms,strefa){
  let format=formaty.get(strefa)
  if(!format){
    format=new Intl.DateTimeFormat('sv-SE',{timeZone:strefa,year:'numeric',month:'2-digit',day:'2-digit'})
    if(formaty.size>=32)formaty.delete(formaty.keys().next().value)
    formaty.set(strefa,format)
  }
  const pola=format.formatToParts(ms)
  return ['year','month','day'].map(k=>pola.find(w=>w.type===k).value).join('-')
}
function poczatek({metry,czas,ruch}){
  return {wersja:1,typ:'import',metry,czas,ruch,nazwa:'',aktywny:true}
}
export function opisImportu(z){
  return z&&Object.getPrototypeOf(z)===Object.prototype&&Object.keys(z).length===3&&
    ['nazwa','czas','ruch'].every(k=>Object.hasOwn(z,k))&&
    typeof z.nazwa==='string'&&z.nazwa===z.nazwa.trim()&&z.nazwa.length<=80&&!/[\u0000-\u001f\u007f]/.test(z.nazwa)&&
    Number.isSafeInteger(z.czas)&&z.czas>0&&z.czas<=366*86400&&
    (z.ruch===null||Number.isSafeInteger(z.ruch)&&z.ruch>=0&&z.ruch<=z.czas)
}
// Czy człowiek zmienił pomiar. Poprawka ze źródła i przypisanie do planu to nie są jego poprawki pomiaru.
export const poprawiony=wersje=>wersje.some(z=>z.wersja>1&&z.typ!=='przypisanie'&&z.poprawkaZrodla!==z.wersja)
export function poKorekcie(stan,typ,metry,opis){
  sprawdz(typ==='opis'||opis===undefined)
  const nastepna={...stan,typ,wersja:stan.wersja+1}
  if(typ==='opis'){
    sprawdz(metry===undefined&&stan.aktywny&&opisImportu(opis))
    sprawdz(opis.czas!==stan.czas||opis.ruch!==stan.ruch||opis.nazwa!==stan.nazwa)
    nastepna.czas=opis.czas
    nastepna.ruch=opis.ruch
    nastepna.nazwa=opis.nazwa
  }else if(typ==='dystans'){
    sprawdz(stan.aktywny&&metry!==stan.metry&&poprawnyDystans(metry))
    nastepna.metry=metry
  }else{
    sprawdz(metry===undefined&&typ===(stan.aktywny?'wycofaj':'przywroc'))
    nastepna.aktywny=!stan.aktywny
  }
  return nastepna
}
// Tylko podgląd decyzji. Oczekujący wpis nie trafia do raportu.
export function poPoprawkach(w,poprawki){
  return poprawki.reduce((stan,z)=>poKorekcie(stan,z.operacja,z.metry,z.opis),poczatek(w))
}
export function dziennik(){
  const zakresy=new Map()
  function otworz(org,konto){
    sprawdz(ident(org)&&ident(konto))
    const klucz=JSON.stringify([org,konto])
    if(!zakresy.has(klucz)) zakresy.set(klucz,{decyzje:new Map(),sport:new Map(),wirtualne:new Map(),konflikty:new Map(),zmiany:new Map()})
    const {decyzje,sport,wirtualne,konflikty,zmiany}=zakresy.get(klucz)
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
        sprawdz(Number.isSafeInteger(utc)&&utc>=Date.UTC(1899,11,30)&&utc<Date.UTC(2100,0,2))
        sprawdz(poprawnyDystans(metry))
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
    // Oryginał nadal służy do wykrywania powtórzeń i nakładania czasu.
    // Ukrycie jest odwracalne. Nie usuwa źródła ani nie zmienia daty.
    function wersje(dostawca,id){
      sprawdz(ident(dostawca)&&ident(id))
      const k=JSON.stringify([dostawca,id])
      sprawdz(sport.has(k))
      return zmiany.get(k)??[poczatek(sport.get(k))]
    }
    function historia(dostawca,id){
      return structuredClone(wersje(dostawca,id))
    }
    function zmien(dostawca,id,wersja,typ,metry,opis){
      const lista=wersje(dostawca,id)
      const stan=lista.at(-1)
      sprawdz(stan.wersja===wersja)
      const nastepna=poKorekcie(stan,typ,metry,opis)
      lista.push(nastepna)
      zmiany.set(JSON.stringify([dostawca,id]),lista)
      return {...nastepna}
    }
    function widoczne(okres){
      const wpisy=[]
      for(const [k,w] of sport){
        if(!w.dzien.startsWith(okres))continue
        const stan=zmiany.get(k)?.at(-1)
        if(stan?.aktywny===false)continue
        wpisy.push(stan?{...w,metry:stan.metry,czas:stan.czas,ruch:stan.ruch,...(stan.nazwa?{nazwa:stan.nazwa}:{})}:w)
      }
      return wpisy
    }
    function raport(okres){
      sprawdz(typeof okres==='string'&&/^(?:19|20)\d\d(?:-(?:0[1-9]|1[012])(?:-\d\d)?)?$/.test(okres))
      if(okres.length===10)sprawdz(new Date(okres+'T00:00:00Z').toISOString().slice(0,10)===okres)
      const wpisy=widoczne(okres)
      return {...podsumujImporty(wpisy),
        doSprawdzenia:[...konflikty.values()].filter(w=>w.dzien.startsWith(okres)).length,
        wirtualne:[...wirtualne.values()].filter(w=>w.dzien.startsWith(okres)).length}
    }
    function porownaj(){
      return [...konflikty.values()].map(w=>({
        wpis:structuredClone(w),
        podobne:[...sport.values()].filter(p=>nakladaja(p,w)).map(p=>({
          ...p,stan:{...wersje(p.dostawca,p.id).at(-1)}
        }))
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
    return {port,raport,porownaj,rozstrzygnij,historia,zmien,wpisy:()=>structuredClone(widoczne(''))}
  }
  return {otworz}
}

// Sumy liczą tylko liczby z zakresu pomiaru (te same granice co rodzaje.mjs, ten plik nie ma importów): tekst, NaN i wartość ujemna nie sklejają się z sumą.
// Czas w ruchu jest sumą tylko wtedy, gdy każdy wpis ma pomiar większy od zera i nie dłuższy od czasu całkowitego.
// Tempo i prędkość dzielą dystans przez czas ruchu tych samych wpisów: wpis bez dystansu zostaje w liczbie, czasie i ruchu, a do tempa nie wchodzi (ESC-19).
export function podsumujImporty(wpisy){
  const jest=(x,granica)=>typeof x==='number'&&Number.isFinite(x)&&x>0&&x<=granica,m=w=>jest(w.metry,10000000),c=w=>jest(w.czas,31622400),r=w=>jest(w.ruch,31622400)&&!(c(w)&&w.ruch>w.czas)
  const suma=(k,wazne,l=wpisy)=>l.reduce((a,b)=>a+(wazne(b)?b[k]:0),0)
  const metry=suma('metry',m),czas=suma('czas',c),zDystansem=wpisy.filter(m)
  const ruch=wpisy.length&&wpisy.every(r)?suma('ruch',r):null,ruchNaDystansie=zDystansem.length&&zDystansem.every(r)?suma('ruch',r,zDystansem):null
  return {metry,czas,ruch,liczba:wpisy.length,
    tempo:metry&&ruchNaDystansie?1000*ruchNaDystansie/metry:null,
    kmh:metry&&ruchNaDystansie?3.6*metry/ruchNaDystansie:null}
}
