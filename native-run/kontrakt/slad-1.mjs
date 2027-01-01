// slad-1, laboratorium: pełna trasa z telefonu do przeglądarki osoby przez serwer, który jej nie umie przeczytać. Opis: slad-1.md.
// Ten sam kod opisuje trzy strony: telefon zamyka paczkę, skrzynka ją przechowuje, przeglądarka otwiera. W aplikacji i w One tego jeszcze nie ma.
const C=globalThis.crypto.subtle,EC={name:'ECDH',namedCurve:'P-256'},T=new TextEncoder(),b64=b=>Buffer.from(b).toString('base64url'),zB64=s=>new Uint8Array(Buffer.from(s,'base64url'))
const blad=(powod)=>Object.assign(Error('slad-1: '+powod),{powod}),wymagaj=(ok,powod)=>{if(!ok)throw blad(powod)}
export const LIMIT=5*1048576,WAZNA=7*86400000,NA_KONTO=20
const UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/,strumien=async(b,s)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer())
const aad=({konto,sesja,odcisk})=>T.encode(JSON.stringify(['slad-1',konto,sesja,odcisk]))
async function klucz(moj,cudzy,sol,uzycie){
  const wspolny=await C.importKey('raw',await C.deriveBits({name:'ECDH',public:await C.importKey('raw',cudzy,EC,false,[])},moj,256),'HKDF',false,['deriveKey'])
  return C.deriveKey({name:'HKDF',hash:'SHA-256',salt:sol,info:T.encode('biegamy slad-1')},wspolny,{name:'AES-GCM',length:256},false,[uzycie])
}
// Przeglądarka. Klucz prywatny jest nieeksportowalny i zostaje na tym urządzeniu, publiczny trafia do telefonu w kodzie łączenia.
export async function kluczUrzadzenia(){const p=await C.generateKey(EC,false,['deriveBits']);return {prywatny:p.privateKey,publiczny:b64(await C.exportKey('raw',p.publicKey))}}
// Telefon. plik: dokładnie ten sam tekst, który dziś człowiek zapisuje jako „Z trasą”. zgoda: odpowiedź na pytanie przy tym jednym biegu.
export async function zamknij(plik,{konto,odcisk,publiczny,zgoda}){
  wymagaj(zgoda===true,'bez-zgody')
  const o=JSON.parse(plik);wymagaj(o.v===1&&o.typ==='biegamy-trening'&&o.slad&&UUID.test(o.trening.sesja),'plik')
  const e=await C.generateKey(EC,true,['deriveBits']),sol=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),n={konto,sesja:o.trening.sesja,odcisk}
  const tresc=new Uint8Array(await C.encrypt({name:'AES-GCM',iv,additionalData:aad(n)},await klucz(e.privateKey,zB64(publiczny),sol,'encrypt'),await strumien(T.encode(plik),new CompressionStream('deflate-raw'))))
  wymagaj(tresc.length<=LIMIT,'za-duza')
  return {v:1,...n,klucz:b64(await C.exportKey('raw',e.publicKey)),sol:b64(sol),iv:b64(iv),tresc:b64(tresc)}
}
export async function otworz(p,{prywatny,konto,odcisk}){
  wymagaj(p?.v===1&&p.konto===konto&&p.odcisk===odcisk,'nie-ta-paczka')
  let plik
  try{plik=new TextDecoder('utf-8',{fatal:true}).decode(await strumien(new Uint8Array(await C.decrypt({name:'AES-GCM',iv:zB64(p.iv),additionalData:aad(p)},await klucz(prywatny,zB64(p.klucz),zB64(p.sol),'decrypt'),zB64(p.tresc))),new DecompressionStream('deflate-raw')))}catch{throw blad('nie-do-otwarcia')}
  const o=JSON.parse(plik);wymagaj(o.trening?.sesja===p.sesja,'inny-trening')
  return plik
}
// Skrzynka po stronie serwera. Przyjmuje trasę tylko do biegu, którego podsumowanie już ma, pod tym samym odciskiem. Nie czyta treści i trzyma ją najkrócej, jak się da.
export function skrzynka({zegar=Date.now,podsumowanie}){
  const m=new Map(),k=(konto,sesja)=>konto+'/'+sesja,sprzatnij=()=>{for(const [x,p] of m)if(p.wygasa<=zegar())m.delete(x)}
  return {
    przyjmij(p){
      sprzatnij()
      wymagaj(p&&Object.keys(p).sort().join()==='iv,klucz,konto,odcisk,sesja,sol,tresc,v'&&p.v===1&&typeof p.tresc==='string'&&p.tresc.length<=Math.ceil(LIMIT*4/3),'paczka')
      const s=podsumowanie(p.konto,p.sesja);wymagaj(s?.stan==='zapisany'&&s.odcisk===p.odcisk,'nie-ma-biegu')
      if(m.has(k(p.konto,p.sesja)))return {stan:'czeka',powtorzenie:true}
      wymagaj([...m.values()].filter(x=>x.p.konto===p.konto).length<NA_KONTO,'pelna')
      m.set(k(p.konto,p.sesja),{p:structuredClone(p),wygasa:zegar()+WAZNA});return {stan:'czeka'}
    },
    lista(konto){sprzatnij();return [...m.values()].filter(x=>x.p.konto===konto).map(x=>({sesja:x.p.sesja,wygasa:x.wygasa}))},
    pobierz(konto,sesja){sprzatnij();return structuredClone(m.get(k(konto,sesja))?.p??null)},
    // Dopiero gdy przeglądarka otworzyła i sprawdziła trasę. To samo robi wycofanie biegu, odłączenie telefonu i usunięcie konta.
    odebrane(konto,sesja){return m.delete(k(konto,sesja))},
    zapomnij(konto){for(const [x,p] of m)if(p.p.konto===konto)m.delete(x)}
  }
}
