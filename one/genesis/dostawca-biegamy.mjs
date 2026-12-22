import {createHash,createPublicKey,verify,constants} from 'node:crypto'
import {wymagaj} from './zdarzenia.mjs'

// Adapter istniejącego logowania BiegaMy.run (Supabase Auth) do kontraktu dostawcy Genesis.
//
// Osoba loguje się tym samym adresem i hasłem co dotąd, wprost u dostawcy logowania. One dostaje wyłącznie
// podpisany żeton i sprawdza go lokalnie kluczem publicznym. Hasło, żeton odświeżania ani żaden tajny klucz
// nie trafiają do One. Identyfikator osoby (sub) pozostaje ten sam, więc nikt nie zakłada konta od nowa.
//
// Ten plik nie zna adresu ani kluczy produkcji. Dostaje je z konfiguracji.
const ALGORYTMY={ES256:{kty:'EC',crv:'P-256'},RS256:{kty:'RSA'}}
const TAJNE=['d','p','q','dp','dq','qi','k','oth']
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const LIMIT=8192
const zwykly=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)

// Zestaw kluczy publicznych (JWKS). Klucze symetryczne i prywatne zatrzymują konfigurację: wspólny sekret
// oznacza, że każdy, kto umie sprawdzić żeton, umie go też wystawić.
export function zestawKluczy(jwks){
  wymagaj(zwykly(jwks)&&Array.isArray(jwks.keys)&&jwks.keys.length<=20&&jwks.keys.every(zwykly),503,'Niepoprawny zestaw kluczy')
  const wynik=new Map()
  for(const k of jwks.keys){
    wymagaj(k.kty!=='oct'&&!TAJNE.some(p=>Object.hasOwn(k,p)),503,'Zestaw kluczy zawiera materiał tajny')
    const a=Object.hasOwn(ALGORYTMY,String(k.alg))?ALGORYTMY[k.alg]:null
    if(!a||k.use!==undefined&&k.use!=='sig')continue
    wymagaj(k.kty===a.kty&&k.crv===a.crv&&typeof k.kid==='string'&&k.kid.length>0&&k.kid.length<=128&&!wynik.has(k.kid),503,'Niepoprawny klucz w zestawie')
    let klucz
    try{klucz=createPublicKey({key:a.kty==='EC'?{kty:k.kty,crv:k.crv,x:k.x,y:k.y}:{kty:k.kty,n:k.n,e:k.e},format:'jwk'})}catch{klucz=null}
    wymagaj(klucz&&(a.kty!=='RSA'||klucz.asymmetricKeyDetails.modulusLength>=2048),503,'Niepoprawny klucz w zestawie')
    wynik.set(k.kid,{alg:k.alg,klucz})
  }
  wymagaj(wynik.size>0,503,'Brak klucza ES256 lub RS256. Projekt logowania używa jeszcze wspólnego sekretu.')
  return wynik
}

// Adres wydawcy. W laboratorium wyłącznie ten komputer, poza nim wyłącznie HTTPS.
export function sprawdzWydawce(adres,{laboratorium=false}={}){
  let u
  try{u=new URL(adres)}catch{u=null}
  const lokalny=u?.protocol==='http:'&&u.hostname==='127.0.0.1'
  wymagaj(u&&(laboratorium?lokalny:u.protocol==='https:')&&!u.username&&!u.password&&!u.search&&!u.hash&&u.origin+u.pathname===adres&&u.pathname==='/auth/v1',503,
    laboratorium?'W laboratorium działa tylko lokalny wydawca próbny':'Niepoprawny adres wydawcy')
  return adres
}
// Jedyne połączenie sieciowe adaptera: publiczny dokument z kluczami. Bez przekierowań, z limitem czasu i rozmiaru.
export function pobieranieKluczy(wydawca,{laboratorium=false,pobierz=fetch}={}){
  const adres=sprawdzWydawce(wydawca,{laboratorium})+'/.well-known/jwks.json'
  return async()=>{
    const r=await pobierz(adres,{redirect:'error',signal:AbortSignal.timeout(5000),headers:{accept:'application/json'}})
    wymagaj(r.status===200,503,'Klucze niedostępne')
    const tekst=await r.text()
    wymagaj(tekst.length<=65536,503,'Zestaw kluczy jest za duży')
    return JSON.parse(tekst)
  }
}
// Klucze odświeżane poza sprawdzaniem żetonu. Nieudane pobranie nie kasuje dobrego zestawu, ale po maksWiek
// bez potwierdzenia logowanie staje. Nieznany numer klucza przyspiesza odświeżenie, bo może oznaczać rotację.
export function zrodloKluczy({pobierz,zegar=Date.now,co=600000,odstep=30000,maksWiek=86400000,zglos=()=>{}}){
  wymagaj(typeof pobierz==='function'&&co>=odstep&&maksWiek>co,503)
  let zestaw=null,udane=null,proba=null,trwa=null
  function odswiez(){
    if(trwa)return trwa
    proba=zegar()
    trwa=(async()=>{
      try{
        zestaw=zestawKluczy(await pobierz())
        udane=zegar()
        return true
      }catch(e){
        zglos(e.message)
        return false
      }finally{trwa=null}
    })()
    return trwa
  }
  const wolno=()=>proba===null||zegar()-proba>=odstep
  return {
    odswiez,
    zestaw(){
      if((udane===null||zegar()-udane>=co)&&wolno())void odswiez()
      return zestaw&&zegar()-udane<=maksWiek?zestaw:null
    },
    brakuje(){if(wolno())void odswiez()},
    stan:()=>({kluczy:zestaw?.size??0,udane,proba})
  }
}

function bajty(x){
  if(typeof x!=='string'||!/^[A-Za-z0-9_-]+$/.test(x))return null
  const b=Buffer.from(x,'base64url')
  // Tylko postać kanoniczna. Inaczej ten sam podpis miałby kilka zapisów.
  return b.toString('base64url')===x?b:null
}
const dekoder=new TextDecoder('utf-8',{fatal:true})
function obiekt(x){
  const b=bajty(x)
  if(!b)return null
  try{const o=JSON.parse(dekoder.decode(b));return zwykly(o)?o:null}catch{return null}
}
const sekundy=x=>Number.isSafeInteger(x)&&x>0&&x<1e11

// zrodlo: {zestaw(), brakuje()} albo stały zestaw JWKS.
// swiezosc: od wystawienia żetonu może minąć najwyżej tyle. Dawno przechwycony żeton nie otworzy sesji One.
// maksZycie: dłużej ważny żeton oznacza inną konfigurację niż uzgodniona.
export function dostawcaBiegaMy({wydawca,zrodlo,zegar=Date.now,laboratorium=false,nazwa='biegamy',tolerancja=30000,swiezosc=300000,maksZycie=3600000,kluczPubliczny=null}){
  sprawdzWydawce(wydawca,{laboratorium})
  const stale=typeof zrodlo?.zestaw==='function'?null:zestawKluczy(zrodlo)
  const klucze=stale?()=>stale:()=>zrodlo.zestaw()
  function sprawdz(dowod){
    if(typeof dowod!=='string'||dowod.length>LIMIT)return null
    const [n,t,p,...reszta]=dowod.split('.')
    if(reszta.length||p===undefined)return null
    const naglowek=obiekt(n),podpis=bajty(p)
    if(!naglowek||!podpis||typeof naglowek.kid!=='string'||Object.hasOwn(naglowek,'crit'))return null
    // Klucz wybiera numer z naszego zestawu, a algorytm musi być algorytmem tego klucza. Klucze i adresy
    // podane w samym żetonie (jwk, jku, x5c) nie mają żadnego znaczenia.
    const zestaw=klucze(),k=zestaw?.get(naglowek.kid)
    if(!k){
      if(zestaw)zrodlo.brakuje?.()
      return null
    }
    if(naglowek.alg!==k.alg)return null
    const opcje=k.alg==='ES256'?{key:k.klucz,dsaEncoding:'ieee-p1363'}:{key:k.klucz,padding:constants.RSA_PKCS1_PADDING}
    if(!verify('sha256',Buffer.from(n+'.'+t),opcje,podpis))return null
    const d=obiekt(t),teraz=zegar()
    if(!d||d.iss!==wydawca||d.aud!=='authenticated'||d.role!=='authenticated')return null
    if(d.is_anonymous!==undefined&&d.is_anonymous!==false)return null
    if(typeof d.sub!=='string'||!UUID.test(d.sub)||!['aal1','aal2'].includes(d.aal))return null
    if(!sekundy(d.exp)||!sekundy(d.iat)||d.nbf!==undefined&&!sekundy(d.nbf))return null
    const wygasa=d.exp*1000,wydany=d.iat*1000
    if(wygasa<=teraz||wydany>teraz+tolerancja||d.nbf*1000>teraz+tolerancja||wygasa-wydany>maksZycie||teraz-wydany>swiezosc)return null
    // Kiedy osoba naprawdę podała hasło. Odświeżenie żetonu tego nie zmienia, więc nie zastąpi ponownego logowania.
    const hasla=(Array.isArray(d.amr)?d.amr:[]).filter(a=>a?.method==='password'&&sekundy(a.timestamp)&&a.timestamp*1000<=teraz+tolerancja).map(a=>a.timestamp*1000)
    return {podmiot:d.sub,wygasa,poziom:d.aal,...(hasla.length?{kiedy:Math.min(teraz,Math.max(...hasla))}:{}),
      znak:createHash('sha256').update(n+'.'+t).digest('hex')}
  }
  return {nazwa,laboratoryjny:false,sprawdz,publiczne:{wydawca,klucz:kluczPubliczny}}
}
