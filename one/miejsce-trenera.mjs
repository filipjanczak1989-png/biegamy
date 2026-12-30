// Miejsce pracy trenera na czas odświeżenia strony. Tylko w pamięci tej karty, najwyżej dziesięć minut i dla tej samej osoby w tej samej roli.
// Zostaje nazwa ekranu, numer zawodnika, tydzień, filtr i strona listy. Bez nazwisk, szukanego słowa, treści i wyników. Urządzenie wspólne nie zachowuje niczego.
// Numer zawodnika nie jest uprawnieniem: o tym, czy ekran wolno otworzyć, przy każdym odczycie decyduje serwer.
const KLUCZ='one-miejsce-trenera',WAZNE=600000
// Rozmowy z Wiesławem nie ma na liście: o zawodniku nie zostaje w niej ślad, więc po odświeżeniu nie ma do czego wracać.
const EKRANY=new Set(['Poranny przegląd','Zespół','Zgłoszenia bólu','Porównanie zawodników','Warsztat planów','Rozmowy','Zawody','Kalendarz','Plan i wykonanie','Dziennik treningów','Forma i analiza','Profil sportowy','Notatki i bloki','Starty zawodnika','Siła zawodnika','Sprzęt zawodnika','Ból i dyskomfort','Dieta zawodnika','Plan treningowy','Powiadomienia','Planowanie'])
const DATA=/^\d{4}-\d{2}-\d{2}$/,numer=x=>typeof x==='string'&&/^[\w-]{1,64}$/.test(x)?x:null
const wspolne=()=>{try{return localStorage.getItem('one-wspolne-urzadzenie')==='1'}catch{return true}}
async function podpis({konto,org,rola}){
  const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([konto,org,rola])))
  return Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
}
const lista=z=>z&&typeof z==='object'?{grupa:String(z.grupa??''),strona:Number.isSafeInteger(z.strona)&&z.strona>=0?z.strona:0,od:DATA.test(z.od)?z.od:null,sortuj:String(z.sortuj??'uwaga'),filtr:String(z.filtr??''),
  uklad:typeof z.uklad==='string'&&/^[A-Za-z0-9_-]{16}(?:\.[A-Za-z0-9_-]{8,2000})?$/.test(z.uklad)?z.uklad:null,osoba:numer(z.osoba)??undefined,...(z.kalendarz?{kalendarz:{od:DATA.test(z.kalendarz.od)?z.kalendarz.od:undefined,dni:[7,14,28].includes(z.kalendarz.dni)?z.kalendarz.dni:7,...(({grupa,strona,uklad,osoba})=>({grupa,strona,uklad,osoba}))(lista(z.kalendarz)),lewo:Math.max(0,Math.round(Number(z.kalendarz.lewo)||0))}}:{})}:undefined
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
  // Odświeżenie w trakcie powrotu nie może zgubić miejsca, do którego strona właśnie wraca.
  let wraca=null
  addEventListener('beforeunload',()=>{
    try{
      sessionStorage.removeItem(KLUCZ)
      if(wspolne()||root.dataset.rola!=='trener'||!wraca&&root.querySelector('dialog[open]'))return
      const m=root.miejsce?.(),p=wraca?{...wraca,czas:Date.now()}:m&&(root.dataset.ekran??'Planowanie')===m.typ?doZapisu(m,kto,Date.now(),scrollY):null
      if(p)sessionStorage.setItem(KLUCZ,JSON.stringify(p))
    }catch{}
  })
  try{
    const t=sessionStorage.getItem(KLUCZ)
    sessionStorage.removeItem(KLUCZ)
    wraca=t?zZapisu(t,kto,Date.now()):null
    return wraca&&{...wraca,gotowe(){wraca=null}}
  }catch{return null}
}
