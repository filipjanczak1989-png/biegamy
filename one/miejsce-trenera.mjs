// Miejsce pracy trenera na czas odświeżenia strony. Tylko w pamięci tej karty, najwyżej dziesięć minut i dla tej samej osoby w tej samej roli.
// Zostaje nazwa ekranu, numer zawodnika, tydzień, filtr i strona listy. Bez nazwisk, szukanego słowa, treści i wyników. Urządzenie wspólne nie zachowuje niczego.
// Numer zawodnika nie jest uprawnieniem: o tym, czy ekran wolno otworzyć, przy każdym odczycie decyduje serwer.
const KLUCZ='one-miejsce-trenera',WAZNE=600000
const EKRANY=new Set(['Poranny przegląd','Zespół','Zgłoszenia bólu','Porównanie zawodników','Warsztat planów','Rozmowy','Zawody','Kalendarz','Plan i wykonanie','Dziennik treningów','Forma i analiza','Profil sportowy','Notatki i bloki','Starty zawodnika','Siła zawodnika','Sprzęt zawodnika','Ból i dyskomfort'])
const DATA=/^\d{4}-\d{2}-\d{2}$/,numer=x=>typeof x==='string'&&/^[\w-]{1,64}$/.test(x)?x:null
const wspolne=()=>{try{return localStorage.getItem('one-wspolne-urzadzenie')==='1'}catch{return true}}
async function podpis({konto,org,rola}){
  const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([konto,org,rola])))
  return Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
}
const lista=z=>z&&typeof z==='object'?{grupa:String(z.grupa??''),strona:Number.isSafeInteger(z.strona)&&z.strona>=0?z.strona:0,od:DATA.test(z.od)?z.od:null,sortuj:String(z.sortuj??'uwaga'),filtr:String(z.filtr??''),
  uklad:Array.isArray(z.uklad)&&z.uklad.length<=500&&z.uklad.every(numer)?z.uklad:null,osoba:numer(z.osoba)??undefined}:undefined
export function doZapisu(m,kto,teraz,y=0){
  if(!m||!EKRANY.has(m.typ))return null
  const skad=m.skad&&EKRANY.has(m.skad.typ)?{typ:m.skad.typ,cel:numer(m.skad.cel),od:DATA.test(m.skad.od)?m.skad.od:null,zespol:lista(m.skad.zespol)}:null
  return {kto,czas:teraz,typ:m.typ,cel:numer(m.cel),od:DATA.test(m.od)?m.od:null,zespol:lista(m.zespol),skad,y:Math.max(0,Math.round(y))}
}
export function zZapisu(tekst,kto,teraz){
  let p
  try{p=JSON.parse(tekst)}catch{return null}
  return p&&p.kto===kto&&Number.isFinite(p.czas)&&p.czas<=teraz&&teraz-p.czas<WAZNE?doZapisu(p,kto,p.czas,Number(p.y)||0):null
}
export async function pilnujMiejsca(root,k){
  if(wspolne()||!globalThis.crypto?.subtle)return null
  const kto=await podpis(k)
  addEventListener('beforeunload',()=>{
    try{
      sessionStorage.removeItem(KLUCZ)
      if(wspolne()||root.inert||root.dataset.rola!=='trener'||root.querySelector('dialog[open]'))return
      const m=root.miejsce?.(),p=m&&root.dataset.ekran===m.typ?doZapisu(m,kto,Date.now(),scrollY):null
      if(p)sessionStorage.setItem(KLUCZ,JSON.stringify(p))
    }catch{}
  })
  try{
    const t=sessionStorage.getItem(KLUCZ)
    sessionStorage.removeItem(KLUCZ)
    return t?zZapisu(t,kto,Date.now()):null
  }catch{return null}
}
