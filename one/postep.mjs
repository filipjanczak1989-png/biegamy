// Wyłącznie postęp ćwiczeń demonstracyjnych. Żadnych kilometrów i nagród.
const sprawdz=(ok,kod=409)=>{
  if(!ok)throw Object.assign(Error('Sprawdź stan treningu.'),{kod})
}
// Ten plik działa też w telefonie, więc nie sięga po moduł serwera (dzien-polski.mjs). Ta sama zasada: dzień zmienia się na pełnej minucie.
const format=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}),dni=new Map()
function dzienW(ms){
  const minuta=Math.floor(ms/60000)
  if(!dni.has(minuta)){
    if(dni.size>=5000)dni.clear()
    dni.set(minuta,format.format(new Date(ms)))
  }
  return dni.get(minuta)
}
export function dzienTreningu(ms){
  const pola=dzienW(ms)
  const dzien=(new Date(pola+'T12:00Z').getUTCDay()+6)%7
  const p=new Date(pola+'T12:00Z')
  p.setUTCDate(p.getUTCDate()-dzien)
  return {data:pola,dzien,tydzien:p.toISOString().slice(0,10)}
}
export function postep(baza){
  const pamiec=new Map()
  function odczyt(k){
    const nr=baza?baza.odczytaj(k):pamiec.get(k)??0
    sprawdz(Number.isInteger(nr)&&nr>=0&&nr<=16,503)
    return nr
  }
  function sprawdzPlan(a,dzien){
    sprawdz(Number.isInteger(dzien)&&dzien>=0&&dzien<7,400)
    sprawdz(a.plan[dzien]==='Mobilność')
  }
  function klucz(zakres,a,tydzien,i){
    const numer=a.zlecenia?.[i]
    return zakres+'/'+tydzien+'/'+i+(numer?'/'+numer:'')
  }
  function stan(zakres,a,ms){
    const kiedy=dzienTreningu(ms)
    const serie=a.plan.map((_,i)=>odczyt(klucz(zakres,a,kiedy.tydzien,i)))
    return {...kiedy,serie,zlecenia:a.zlecenia?.slice()??Array(7).fill(0),trwale:!!baza}
  }
  function potwierdz(zakres,a,ms,q){
    const teraz=dzienTreningu(ms)
    const {tydzien,dzien,wersja,plan}=q
    sprawdz(Object.keys(q).length===4&&Number.isInteger(wersja)&&wersja>=0&&wersja<16,400)
    sprawdz(tydzien===teraz.tydzien&&plan===a.wersja)
    sprawdzPlan(a,dzien)
    const k=klucz(zakres,a,tydzien,dzien)
    // Numer jest też kluczem ponowienia. Żądanie opisuje konkretną pozycję serii.
    const nr=odczyt(k)
    if(nr===wersja+1)return nr
    sprawdz(nr===wersja)
    if(baza)baza.dopisz(k,nr)
    else pamiec.set(k,nr+1)
    return nr+1
  }
  return {stan,potwierdz}
}
