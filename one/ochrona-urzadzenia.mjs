// Alarm zdrowotny, którego serwer nie zdołał utrwalić (J17-02). Do czasu potwierdzenia pamięta go to urządzenie i oddaje przy każdym wejściu, zanim ekran
// pokaże plan. To czwarte miejsce, niezależne od dysku serwera: działa także wtedy, gdy baza i zapas odmówiły naraz, a serwer zaraz potem padł.
//
// Leży tu tylko numer sprawy i konto, bez słów, i tylko dopóki serwer mówi „nie zapisałem”. Potwierdzony zapis albo zamknięta sprawa kasuje wpis.
// Na urządzeniu wspólnym pamięta go sama karta: zamknięcie karty usuwa ślad po osobie. Alarm da się stąd tylko podnieść. O zamknięciu rozstrzyga serwer,
// więc sprawa zamknięta na innym urządzeniu stąd nie wróci.
const KLUCZ='one-ochrona',PONOW=5000,DOBA=86400000
const wspolne=()=>{try{return localStorage.getItem('one-wspolne-urzadzenie')==='1'}catch{return true}}
const magazyny=()=>{const l=[];try{l.push(sessionStorage)}catch{}try{l.push(localStorage)}catch{}return l}
const czytaj=m=>{try{const x=JSON.parse(m.getItem(KLUCZ));return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}}
const zapisz=(m,x)=>{try{if(Object.keys(x).length)m.setItem(KLUCZ,JSON.stringify(x));else m.removeItem(KLUCZ);return true}catch{return false}}
// Gdy magazyn odmawia, zostaje pamięć otwartej strony.
const pamiec=new Map()
export function otwarta(konto){
  for(const x of [pamiec.get(konto),...magazyny().map(m=>czytaj(m)[konto])])if(x&&typeof x.poziom==='string'&&typeof x.nr==='string'&&Date.now()-Number(x.nr.split('-').at(-1))<30*DOBA)return {dla:konto,poziom:x.poziom,nr:x.nr}
  return null
}
export function zapomnij(konto){
  pamiec.delete(konto)
  for(const m of magazyny()){const x=czytaj(m);if(Object.hasOwn(x,konto)){delete x[konto];zapisz(m,x)}}
}
// stan: pole ostroznosc z odpowiedzi serwera. Brak znaku nietrwale znaczy, że serwer ma sprawę na dysku albo jej nie ma wcale.
export function zapamietaj(konto,stan){
  if(!stan?.nietrwale){zapomnij(konto);return false}
  const wpis={poziom:stan.poziom,nr:stan.nr},m=(()=>{try{return wspolne()?sessionStorage:localStorage}catch{return null}})()
  pamiec.set(konto,wpis)
  if(m)zapisz(m,{...czytaj(m),[konto]:wpis})
  return true
}
let zegar=null
const TEKST='Rozpoznałem alarm zdrowotny, ale serwer nie potwierdził jeszcze zapisu. Pamięta go to urządzenie. Na innym powiedz mi o tym jeszcze raz. Nie zaczynaj treningu. W razie zagrożenia dzwoń pod 112.'
function belka(pokaz){
  const d=globalThis.document,stara=d?.querySelector('.ochrona-urzadzenia')
  if(!pokaz){stara?.remove();return}
  if(stara||!d?.body)return
  const b=d.createElement('aside'),p=d.createElement('p'),a=d.createElement('a')
  b.className='ochrona-urzadzenia uwaga'
  b.setAttribute('role','alert')
  p.textContent=TEKST
  a.textContent='Zadzwoń · 112'
  a.href='tel:112'
  b.append(p,a)
  d.body.prepend(b)
}
// Przed pierwszym ekranem zawodnika. Zwraca 'nic', 'oddana' albo 'czeka'. Przy 'czeka' nad ekranem stoi ostrzeżenie z numerem, a próby trwają dalej.
export async function oddaj(konto,api){
  clearTimeout(zegar)
  const o=otwarta(konto)
  if(!o){belka(false);return 'nic'}
  let w=null
  try{w=await api('czeslawStart',{miejsce:'ogolne',ostroznosc:o})}catch{}
  if(w&&!zapamietaj(konto,w.ostroznosc)){belka(false);globalThis.dispatchEvent?.(new Event('one:wstrzymanie'));return 'oddana'}
  belka(true)
  zegar=setTimeout(()=>void oddaj(konto,api),PONOW)
  zegar.unref?.()
  return 'czeka'
}
