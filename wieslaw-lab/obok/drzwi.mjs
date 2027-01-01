// Jedyne drzwi między Wiesławem a niezmienionym One. Osobny proces rozmawia z One zwykłym HTTP, sesją osoby, która sama się zalogowała.
// Lista operacji jest zamknięta i nie da się jej rozszerzyć z zewnątrz. Nie ma na niej niczego, co zmienia plan, dziennik, zgody, relacje albo zdejmuje ochronę.
// Jedyny zapis to ochronaZglos: może wyłącznie wstrzymać treningi, a zdjąć to potrafi tylko człowiek na ekranie One.
// Uczciwa granica: sesja One ma pełne prawa tej osoby. Ograniczenie trzyma ten plik, nie One. Sesję tylko do odczytu może wydać dopiero One (KONTRAKT.md).
const pusta=q=>Object.keys(q).length===0,zOd=f=>q=>pusta(q)||Object.keys(q).join()==='od'&&f(q.od)
export const ZGLOSZENIA=Object.freeze(['112','przerwij','choroba','kryzys'])
const OPERACJE=Object.freeze({
  treningi:zOd(x=>Number.isInteger(x)&&x>=0),tydzienPlanu:zOd(x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)),mojeStarty:pusta,analiza:pusta,ochrona:pusta,
  ochronaZglos:q=>Object.keys(q).join()==='poziom'&&ZGLOSZENIA.includes(q.poziom)})
export const DOZWOLONE=Object.freeze(Object.keys(OPERACJE)),ZAPISY=Object.freeze(['ochronaZglos'])
const blad=(kod,powod)=>Object.assign(Error('One: '+powod),{kod,powod})
// sesja: numer sesji One osoby. adres: wyłącznie ten komputer. pobierz: tylko do prób.
export function drzwi({adres,sesja,limitMs=4000,pobierz=globalThis.fetch}){
  const u=new URL(adres);if(u.protocol!=='http:'||!['127.0.0.1','localhost'].includes(u.hostname)||u.username||u.password)throw Error('One musi działać na tym komputerze')
  const origin=u.origin,licznik=Object.fromEntries(DOZWOLONE.map(x=>[x,0]));let zamkniete=false
  async function surowe(typ,q,rewizja){
    let r
    try{r=await pobierz(origin+'/v1',{method:'POST',redirect:'error',headers:{origin,'content-type':'application/json',connection:'close'},body:JSON.stringify({typ,q,sesja,rewizja}),signal:AbortSignal.timeout(limitMs)})}catch{throw blad(0,'brak-polaczenia')}
    if(r.status!==200){await r.body?.cancel().catch(()=>{});throw blad(r.status,r.status===401?'sesja':r.status===403?'dostep':r.status===409?'zmiana':'odmowa')}
    try{return await r.json()}catch{throw blad(0,'nieczytelna')}
  }
  // Kto jest zalogowany. Konto przypina się przy pierwszym odczycie: zmiana konta, organizacji albo roli zamyka drzwi na stałe.
  let moje=null
  async function kontekst(){
    if(zamkniete)throw blad(401,'zamkniete')
    let k;try{k=await surowe('kontekst',{})}catch(e){if(e.kod===401)zamkniete=true;throw e}
    const klucz=k.org+'/'+k.konto
    if(k.rola!=='zawodnik'||k.zablokowane||moje!==null&&klucz!==moje){zamkniete=true;throw blad(403,'inna-osoba')}
    moje=klucz;return {klucz,rewizja:k.rewizja}
  }
  async function popros(typ,q={}){
    if(!Object.hasOwn(OPERACJE,typ)||!q||typeof q!=='object'||Array.isArray(q)||!OPERACJE[typ](q))throw blad(400,'niedozwolone')
    for(let i=0;;i++){
      const k=await kontekst()
      try{licznik[typ]++;return await surowe(typ,q,k.rewizja)}catch(e){if(e.kod===409&&i===0)continue;if(e.kod===401)zamkniete=true;throw e}
    }
  }
  return Object.freeze({adres:origin,kontekst,popros,zamknij(){zamkniete=true},zamkniete:()=>zamkniete,licznik:()=>({...licznik}),
    // Kształt, którego oczekuje zbieracz danych (../pomocnik/dane-one.mjs).
    wykonaj:async(_,typ,q)=>{try{return {s:200,j:await popros(typ,q)}}catch(e){return {s:e.kod||503,j:null}}}})
}
// Tylko próbne One z wymyślonymi osobami: wejście bez hasła. Poza laboratorium One odpowiada na to odmową 403.
export async function wejscieProbne(one,konto){
  const o=new URL(one).origin,r=await fetch(o+'/v1',{method:'POST',headers:{origin:o,'content-type':'application/json'},body:JSON.stringify({typ:'demo',q:{konto}})});if(r.status!==200)throw Error('Próbne One nie wpuściło osoby '+konto+' (HTTP '+r.status+')');return r.json()
}
