// Trasa zapamiętana na tym urządzeniu. Tylko po osobnej zgodzie przy danym treningu, nigdy sama. Nic stąd nie idzie na serwer ani na inne urządzenie.
// Trzymamy wyłącznie oryginalny plik, spakowany i zaszyfrowany kluczem, którego strona nie umie wyjąć. Próbki, wykresy i odcinki liczą się od nowa przy otwarciu,
// więc nie ma tu drugiej kopii śladu ani indeksu miejsc. W spisie jawne są tylko dzień i rozmiar. Nazwa pliku też jest zaszyfrowana, bo bywa w niej miejscowość.
//
// Czego to nie daje: przeglądarka może te dane usunąć, gdy brakuje miejsca albo gdy ktoś wyczyści dane strony, a na nowym telefonie ich nie będzie.
// Dlatego zawsze można pobrać oryginalny plik z powrotem.
const BAZA='one-slady',NAJWIECEJ=25*1024*1024
const wspolne=()=>{try{return localStorage.getItem('one-wspolne-urzadzenie')==='1'}catch{return true}}
export const mozna=()=>!globalThis.indexedDB||!globalThis.crypto?.subtle||!globalThis.CompressionStream?'brak':wspolne()?'wspolne':'tak'
const obietnica=r=>new Promise((ok,zle)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>zle(r.error)})
let otwarta=null
function baza(){
  return otwarta??=new Promise((ok,zle)=>{
    const r=indexedDB.open(BAZA,1)
    r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('klucze');d.createObjectStore('pliki');d.createObjectStore('spis',{keyPath:['konto','wpis']})}
    r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();otwarta=null};ok(r.result)}
    r.onerror=()=>{otwarta=null;zle(r.error)}
  })
}
const przebiegBazy=async(magazyny,tryb,fn)=>{
  const t=(await baza()).transaction(magazyny,tryb),koniec=new Promise((ok,zle)=>{t.oncomplete=ok;t.onerror=t.onabort=()=>zle(t.error)})
  const w=await fn(n=>t.objectStore(n))
  await koniec
  return w
}
const przez=async(dane,S)=>new Uint8Array(await new Response(new Blob([dane]).stream().pipeThrough(new S('gzip'))).arrayBuffer())
async function klucz(konto,utworz){
  const jest=await przebiegBazy(['klucze'],'readonly',m=>obietnica(m('klucze').get(konto)))
  if(jest||!utworz)return jest??null
  const k=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  return przebiegBazy(['klucze'],'readwrite',async m=>{const s=m('klucze'),inny=await obietnica(s.get(konto));if(inny)return inny;s.put(k,konto);return k})
}
const opisSzyfru=(konto,wpis)=>new TextEncoder().encode(JSON.stringify(['one-slad-1',konto,wpis]))
export async function zapamietaj(konto,wpis,bajty,{nazwa,dzien}){
  const powod=mozna()
  if(powod!=='tak'||!konto||!wpis||!(bajty instanceof Uint8Array)||bajty.length>NAJWIECEJ)throw Object.assign(Error(powod==='wspolne'?'To urządzenie jest oznaczone jako wspólne, więc trasy tu nie zostają.':'Ta przeglądarka nie pozwala zapamiętać trasy.'),{kod:400})
  const iv=crypto.getRandomValues(new Uint8Array(12)),k=await klucz(konto,true),dane=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:opisSzyfru(konto,wpis)},k,await przez(bajty,CompressionStream)),iv2=crypto.getRandomValues(new Uint8Array(12)),podpis=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv2,additionalData:opisSzyfru(konto,wpis)},k,new TextEncoder().encode(String(nazwa).slice(0,200)))
  await przebiegBazy(['pliki','spis'],'readwrite',async m=>{m('pliki').put({iv,dane,iv2,podpis},[konto,wpis]);m('spis').put({konto,wpis,dzien,rozmiar:dane.byteLength,zapisano:Date.now()})})
  // Prośba do przeglądarki, żeby nie sprzątała tych danych przy braku miejsca. Może odmówić, więc niczego na tym nie opieramy.
  void navigator.storage?.persist?.().catch(()=>{})
  if(!await odczytaj(konto,wpis))throw Error('Zapis trasy się nie powiódł.')
}
export async function odczytaj(konto,wpis){
  if(mozna()==='brak')return null
  const [w,s]=await przebiegBazy(['pliki','spis'],'readonly',m=>Promise.all([obietnica(m('pliki').get([konto,wpis])),obietnica(m('spis').get([konto,wpis]))])),k=w&&await klucz(konto,false)
  if(!w||!s||!k)return null
  const otworz=(iv,d)=>crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:opisSzyfru(konto,wpis)},k,d)
  try{return {nazwa:new TextDecoder().decode(await otworz(w.iv2,w.podpis)),bajty:await przez(await otworz(w.iv,w.dane),DecompressionStream)}}catch{return null}
}
export const spis=async konto=>mozna()==='brak'?[]:(await przebiegBazy(['spis'],'readonly',m=>obietnica(m('spis').getAll()))).filter(x=>x.konto===konto).sort((a,b)=>b.dzien.localeCompare(a.dzien))
export const usun=(konto,wpis)=>przebiegBazy(['pliki','spis'],'readwrite',async m=>{m('pliki').delete([konto,wpis]);m('spis').delete([konto,wpis])})
// Bez konta: wszystkie ślady i klucze na tym urządzeniu. Tak samo przy oznaczeniu urządzenia jako wspólne i przy usunięciu konta.
export async function usunWszystkie(konto=null){
  if(!globalThis.indexedDB)return
  if(konto===null){
    if(otwarta)(await otwarta.catch(()=>null))?.close()
    otwarta=null
    return new Promise((ok,zle)=>{const r=indexedDB.deleteDatabase(BAZA);r.onsuccess=()=>ok();r.onerror=()=>zle(r.error);r.onblocked=()=>{}})
  }
  for(const x of await spis(konto))await usun(konto,x.wpis)
  await przebiegBazy(['klucze'],'readwrite',async m=>{m('klucze').delete(konto)})
}
