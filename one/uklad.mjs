// Strona listy, która zmienia się podczas przeglądania. Osoba, której sprawę trener właśnie załatwił, wypada z filtra, a wtedy zwykłe „druga dwunastka”
// zaczyna się o jedno miejsce dalej i ktoś nie pojawia się na żadnej stronie. Dlatego układ z pierwszej strony obowiązuje do końca przeglądania:
//   kto wypadł, zostawia puste miejsce; kto doszedł, staje na końcu; nikt nie jest pominięty ani pokazany dwa razy.
// Serwer trzyma tę kolejność u siebie i oddaje krótki numer. Sama lista w żądaniu nie mieściła się w jego granicy 4096 znaków: w 1.4.4 trener z zespołem
// powyżej około stu osób nie mógł przejść na drugą stronę (XV-05). Kolejność należy do jednego trenera i ginie przy restarcie.
// Dalsza strona bez zapamiętanej kolejności to nie jest dalszy ciąg przeglądu: nowe sortowanie ze starym numerem strony pominęło osobę z silnym bólem (XIX-01).
// Gdy żądanie podało numer kolejności, której już nie ma, przegląd zaczyna się od pierwszej strony, a odpowiedź mówi to wprost polem odNowa.
import {createHash} from 'node:crypto'
const WAZNE=900000,PRZEGLAD=12*3600000,TRENEROW=300,NA_TRENERA=8,pamiec=new Map()
export const dobryUklad=u=>u===null||typeof u==='string'&&/^[A-Za-z0-9_-]{16}$/.test(u)
const numerUkladu=osoby=>createHash('sha256').update(JSON.stringify(osoby)).digest('base64url').slice(0,16)
// jedna: cała lista mieści się na jednej stronie. Taka kolejność ustępuje pierwsza, więc wyszukiwanie pojedynczych osób nie wypiera trwającego przeglądu.
export function zapamietajUklad(kto,osoby,teraz=Date.now(),jedna=false){
  const nr=numerUkladu(osoby),moje=pamiec.get(kto)??new Map()
  moje.delete(nr)
  moje.set(nr,{osoby,czas:teraz,jedna})
  while(moje.size>NA_TRENERA)moje.delete([...moje].find(([,w])=>w.jedna)?.[0]??moje.keys().next().value)
  pamiec.delete(kto)
  pamiec.set(kto,moje)
  while(pamiec.size>TRENEROW)pamiec.delete(pamiec.keys().next().value)
  return nr
}
// Kwadrans dotyczy pierwszej strony: kto otwiera listę po przerwie, ma dostać świeżą kolejność, z pilnymi na górze. Rozpoczęty przegląd trwa dłużej,
// bo kwadrans nad jedną stroną to zwykła praca. Pamięć i tak ma granicę liczby: osiem kolejności na trenera.
export function wezUklad(kto,nr,teraz=Date.now(),wazne=WAZNE){
  const w=nr===null?null:pamiec.get(kto)?.get(nr)
  return w&&Math.abs(teraz-w.czas)<wazne?w.osoby:null
}
// Gdy lista ma dziś dokładnie tę kolejność, z której powstał numer, nic nie zginęło: przegląd idzie dalej także po restarcie.
export const zywyUklad=(kto,nr,osoby,dalsza=false)=>wezUklad(kto,nr,Date.now(),dalsza?PRZEGLAD:WAZNE)??(nr!==null&&numerUkladu(osoby.map(a=>a.id))===nr?osoby.map(a=>a.id):null)
export function stronaPrzegladu(kto,osoby,nr,strona,ile){
  const uklad=zywyUklad(kto,nr,osoby,strona>0),odNowa=strona>0&&nr!==null&&!uklad,w=stronaUkladu(osoby,uklad,odNowa?0:strona,ile)
  return {...w,...(odNowa?{odNowa:true}:{}),uklad:zapamietajUklad(kto,w.uklad,Date.now(),w.stron===1)}
}
// uklad: numery osób w kolejności z pierwszej strony albo null. Numer nie jest uprawnieniem: pokazujemy tylko tych, którzy są w liście z serwera.
export function stronaUkladu(osoby,uklad,strona,ile){
  const obecne=new Map(osoby.map(a=>[a.id,a])),znane=new Set(uklad??[])
  // Obce i zmyślone numery nie wracają w odpowiedzi, ale zajmują miejsce, więc niczego nie przesuwają.
  const miejsca=[...(uklad??[]),...osoby.filter(a=>!znane.has(a.id)).map(a=>a.id)],stron=Math.max(1,Math.ceil(miejsca.length/ile)),nr=Math.min(strona,stron-1)
  return {stron,strona:nr,osoby:miejsca.slice(nr*ile,(nr+1)*ile).flatMap(id=>obecne.get(id)??[]),uklad:miejsca}
}
