// Obecność klienta: karta, konto i tura. Plik dołącza serwer do każdej strony, przed jej własnymi skryptami.
// Każde wczytanie strony ma własny numer karty, a każde pytanie własny numer tury. Zanim serwer wywoła model, pyta TĘ kartę, czy TA tura nadal
// obowiązuje. Karta odpowiada od razu: „tak” albo „nie”. Inna karta, okno ani profil nie może odpowiedzieć za nią. Brak odpowiedzi w 500 ms to „nie”.
// STOP, przerwanie, cofnięcie zgody, usunięcie rozmowy albo pamięci i zmiana konta unieważniają tury tej karty lokalnie, w chwili kliknięcia,
// także wtedy, gdy żądanie do serwera nie przejdzie, bo nie ma sieci.
const token=document.querySelector('meta[name="lab"]')?.content
const karta=crypto.randomUUID(),tury=new Map(),pobierz=globalThis.fetch.bind(globalThis)
const UNIEWAZNIA={'/turn':['stop','revoke','interrupt','forget'],'/memory':['deleteAll','delete','edit']}
let kanal=null
function uniewaznij(konto=null){
  for(const [nr,k] of tury)if(konto===null||k===konto){
    tury.delete(nr)
    try{if(kanal?.readyState===1)kanal.send('anuluj '+nr)}catch{}
  }
}
globalThis.wieslawObecnosc=Object.freeze({karta,uniewaznij,czeka:()=>tury.size})
globalThis.fetch=async(url,o={})=>{
  const adres=typeof url==='string'?url:null
  if(o?.method!=='POST'||!Object.hasOwn(UNIEWAZNIA,adres)||typeof o.body!=='string')return pobierz(url,o)
  let d={}
  try{d=JSON.parse(o.body)??{}}catch{}
  if(UNIEWAZNIA[adres].includes(d.action)||adres==='/memory'&&['consent','share'].includes(d.action)&&d.value!==true)uniewaznij(d.account??null)
  const naglowki=new Headers(o.headers);naglowki.set('x-karta',karta)
  if(adres!=='/turn'||d.action!=='ask')return pobierz(url,{...o,headers:naglowki})
  const nr=crypto.randomUUID()
  tury.set(nr,d.account);naglowki.set('x-tura',nr)
  try{return await pobierz(url,{...o,headers:naglowki})}
  finally{tury.delete(nr)}
}
addEventListener('pagehide',()=>uniewaznij())
function polacz(){
  kanal=new WebSocket('ws://'+location.host+'/obecnosc?t='+encodeURIComponent(token)+'&k='+karta)
  // Pytanie: „numer-pytania numer-tury”. Zgoda to samo pytanie odesłane bez zmian, odmowa ma przedrostek „nie”.
  kanal.onmessage=e=>{const p=String(e.data),nr=p.split(' ')[1];kanal.send(navigator.onLine!==false&&tury.has(nr)?p:'nie '+p)}
  kanal.onclose=()=>setTimeout(polacz,1000)
}
if(token&&typeof WebSocket==='function')polacz()
