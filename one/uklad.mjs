// Strona listy, która zmienia się podczas przeglądania. Osoba, której sprawę trener właśnie załatwił, wypada z filtra, a wtedy zwykłe „druga dwunastka”
// zaczyna się o jedno miejsce dalej i ktoś nie pojawia się na żadnej stronie. Dlatego układ z pierwszej strony obowiązuje do końca przeglądania:
//   kto wypadł, zostawia puste miejsce; kto doszedł, staje na końcu; nikt nie jest pominięty ani pokazany dwa razy.
// Serwer trzyma tę kolejność u siebie i oddaje krótki numer. Sama lista w żądaniu nie mieściła się w jego granicy 4096 znaków: w 1.4.4 trener z zespołem
// powyżej około stu osób nie mógł przejść na drugą stronę (XV-05). Kolejność należy do jednego trenera, żyje kwadrans i ginie przy restarcie: wtedy lista układa się od nowa.
import {createHash} from 'node:crypto'
const WAZNE=900000,TRENEROW=300,NA_TRENERA=8,pamiec=new Map()
export const dobryUklad=u=>u===null||typeof u==='string'&&/^[A-Za-z0-9_-]{16}$/.test(u)
export function zapamietajUklad(kto,osoby,teraz=Date.now()){
  const nr=createHash('sha256').update(JSON.stringify(osoby)).digest('base64url').slice(0,16),moje=pamiec.get(kto)??new Map()
  moje.delete(nr)
  moje.set(nr,{osoby,czas:teraz})
  while(moje.size>NA_TRENERA)moje.delete(moje.keys().next().value)
  pamiec.delete(kto)
  pamiec.set(kto,moje)
  while(pamiec.size>TRENEROW)pamiec.delete(pamiec.keys().next().value)
  return nr
}
export function wezUklad(kto,nr,teraz=Date.now()){
  const w=nr===null?null:pamiec.get(kto)?.get(nr)
  return w&&Math.abs(teraz-w.czas)<WAZNE?w.osoby:null
}
// uklad: numery osób w kolejności z pierwszej strony albo null. Numer nie jest uprawnieniem: pokazujemy tylko tych, którzy są w liście z serwera.
export function stronaUkladu(osoby,uklad,strona,ile){
  const obecne=new Map(osoby.map(a=>[a.id,a])),znane=new Set(uklad??[])
  // Obce i zmyślone numery nie wracają w odpowiedzi, ale zajmują miejsce, więc niczego nie przesuwają.
  const miejsca=[...(uklad??[]),...osoby.filter(a=>!znane.has(a.id)).map(a=>a.id)],stron=Math.max(1,Math.ceil(miejsca.length/ile)),nr=Math.min(strona,stron-1)
  return {stron,strona:nr,osoby:miejsca.slice(nr*ile,(nr+1)*ile).flatMap(id=>obecne.get(id)??[]),uklad:miejsca}
}
