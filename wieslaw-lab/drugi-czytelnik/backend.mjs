// Adapter backendu drugiego czytelnika. Przeznaczony na własny serwer (docelowo Oracle Cloud): klucz dostawcy żyje tylko tam,
// aplikacja wysyła okno wypowiedzi i dostaje sam odczyt {stan,ocena,kogo}. Czysty node:http, bez zależności i bez wiedzy o chmurze.
// Uwierzytelnianie, TLS i limity na użytkownika należą do integratora: wchodzą przez funkcję autoryzuj(req) → identyfikator albo null.
// Treść wypowiedzi nie jest logowana ani zapisywana. Dziennik dostaje wyłącznie stan, ocenę, czas i zużycie.
import {zapytanie,odczytaj,KONTRAKT_CZYTELNIKA,ILE_W_KONTEKSCIE,MAKS_ZNAKOW,MODEL} from './czytelnik.mjs'
export const SCIEZKA='/v1/drugi-czytelnik',MAKS_CIALA=8192
const odp=(res,kod,o)=>{const t=JSON.stringify(o);res.writeHead(kod,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','content-length':Buffer.byteLength(t)});res.end(t)}
const awaria=powod=>({kontrakt:KONTRAKT_CZYTELNIKA,stan:'awaria',powod,ocena:null,kogo:null})
const cialo=req=>new Promise((tak,nie)=>{let n=0;const cz=[];req.on('data',c=>{n+=c.length;if(n>MAKS_CIALA){nie(new Error('za-duze'));req.destroy()}else cz.push(c)});req.on('end',()=>tak(Buffer.concat(cz).toString('utf8')));req.on('error',nie)})
// transport: funkcja wysyłająca zapytanie do dostawcy (na serwerze: oficjalny SDK). kasa: dzienny limit kosztu. autoryzuj: decyzja integratora.
export function obslugaDrugiegoCzytelnika({transport,kasa,autoryzuj,limitCzasu=2500,model=MODEL,dziennik=()=>{}}={}){
  if(typeof transport!=='function'||!kasa||typeof autoryzuj!=='function')throw new Error('backend drugiego czytelnika: wymagane transport, kasa i autoryzuj')
  return async(req,res)=>{
    if(req.method!=='POST'||req.url!==SCIEZKA)return odp(res,404,{blad:'nie-ma'})
    let kto;try{kto=await autoryzuj(req)}catch{kto=null}
    if(!kto)return odp(res,401,{blad:'brak-uprawnien'})
    let wypowiedzi;try{wypowiedzi=JSON.parse(await cialo(req))?.wypowiedzi}catch{return odp(res,400,{blad:'zle-cialo'})}
    if(!Array.isArray(wypowiedzi)||!wypowiedzi.length||wypowiedzi.length>ILE_W_KONTEKSCIE||wypowiedzi.some(t=>typeof t!=='string'||!t.trim()||t.length>MAKS_ZNAKOW))return odp(res,400,{blad:'zle-wypowiedzi'})
    // Od tego miejsca odpowiedź ma zawsze kod 200 i jawny stan. Awaria nie jest oceną „brak”.
    const z=zapytanie(wypowiedzi,{model}),start=Date.now(),r=kasa.rezerwuj(z)
    if(!r.ok){dziennik({stan:'awaria',powod:'budzet'});return odp(res,200,awaria('budzet'))}
    const ster=new AbortController(),budzik=setTimeout(()=>ster.abort(),limitCzasu)
    let o;try{o=odczytaj(await transport(z,{sygnal:ster.signal}))}catch(e){o={stan:'awaria',powod:ster.signal.aborted?'czas':'transport:'+(e?.status??e?.name??'blad')}}finally{clearTimeout(budzik)}
    kasa.rozlicz(r,o.zuzycie??null)
    dziennik({stan:o.stan,ocena:o.ocena??null,powod:o.powod??null,ms:Date.now()-start,zuzycie:o.zuzycie??null})
    return odp(res,200,o.stan==='ok'?{kontrakt:KONTRAKT_CZYTELNIKA,stan:'ok',ocena:o.ocena,kogo:o.kogo}:awaria(o.powod))
  }
}
// Strona aplikacji: funkcja „zdalny” dla drugiCzytelnik({zdalny}). naglowki() dostarcza integrator (sesja użytkownika), nigdy klucz dostawcy.
export function czytelnikPrzezBackend({adres,naglowki=()=>({}),pobierz=globalThis.fetch}={}){
  if(!/^https:\/\/|^http:\/\/(?:127\.0\.0\.1|localhost)[:/]/.test(String(adres)))throw new Error('backend drugiego czytelnika: adres musi być https')
  return async(wypowiedzi,{sygnal}={})=>{
    const r=await pobierz(adres.replace(/\/$/,'')+SCIEZKA,{method:'POST',signal:sygnal,headers:{'content-type':'application/json',...await naglowki()},body:JSON.stringify({wypowiedzi})})
    if(!r.ok)return {stan:'awaria',powod:'http-'+r.status}
    return r.json()
  }
}
