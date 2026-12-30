// Strona listy, która zmienia się podczas przeglądania. Osoba, której sprawę trener właśnie załatwił, wypada z filtra, a wtedy zwykłe „druga dwunastka”
// zaczyna się o jedno miejsce dalej i ktoś nie pojawia się na żadnej stronie. Dlatego układ z pierwszej strony obowiązuje do końca przeglądania:
//   kto wypadł, zostawia puste miejsce; kto doszedł, staje na końcu; nikt nie jest pominięty ani pokazany dwa razy.
// uklad: numery osób w kolejności z pierwszej strony albo null. Numer nie jest uprawnieniem: pokazujemy tylko tych, którzy są w liście z serwera.
export const NAJWIECEJ=2000
export const dobryUklad=u=>u===null||Array.isArray(u)&&u.length<=NAJWIECEJ&&u.every(id=>typeof id==='string'&&id.length<=64)&&new Set(u).size===u.length
export function stronaUkladu(osoby,uklad,strona,ile){
  const obecne=new Map(osoby.map(a=>[a.id,a])),znane=new Set(uklad??[])
  // Obce i zmyślone numery nie wracają w odpowiedzi, ale zajmują miejsce, więc niczego nie przesuwają.
  const miejsca=[...(uklad??[]),...osoby.filter(a=>!znane.has(a.id)).map(a=>a.id)],stron=Math.max(1,Math.ceil(miejsca.length/ile)),nr=Math.min(strona,stron-1)
  return {stron,strona:nr,osoby:miejsca.slice(nr*ile,(nr+1)*ile).flatMap(id=>obecne.get(id)??[]),uklad:miejsca}
}
