// NR-01. Rozpisanie treningu na odcinki planu native-run-v1. Wiersze mają kształt wierszy z one/odcinki.mjs:
//   {rodzaj, metry | sekundy, powtorzenia?, przerwa? (metry truchtu między powtórzeniami), truchtSek? | postojSek?, tempo?, tempoDo?}
// Po ostatnim powtórzeniu przerwy nie ma. Zakres tempa trafia do planu tylko wtedy, gdy wiersz podaje oba końce
// albo wywołujący poda tolerancję: silnik nie dostaje celu, którego nikt nie zatwierdził.
const RODZAJ={'Rozgrzewka':'rozgrzewka','Schłodzenie':'schlodzenie','Interwał':'praca','Podbieg':'praca','Fartlek':'praca','Bieg':'bieg','Progresja':'bieg','Marsz':'przerwa','Przerwa':'przerwa'}
export function rozpisz(wiersze,{tolerancja=null}={}){
  const odcinki=[]
  for(const w of wiersze){
    const rodzaj=RODZAJ[w.rodzaj]
    if(!rodzaj)throw new Error('Nieznany rodzaj odcinka: '+w.rodzaj)
    const dlugosc=w.metry!==undefined?{metry:w.metry}:{sekundy:w.sekundy}
    const tempo=w.tempo&&w.tempoDo?{tempo:[w.tempo,w.tempoDo]}:w.tempo&&tolerancja?{tempo:[w.tempo-tolerancja.szybciej,w.tempo+tolerancja.wolniej]}:{}
    const n=w.powtorzenia??1
    for(let i=1;i<=n;i++){
      odcinki.push({rodzaj,...dlugosc,...tempo})
      if(i<n){
        if(w.przerwa)odcinki.push({rodzaj:'przerwa',metry:w.przerwa})
        else if(w.truchtSek??w.postojSek)odcinki.push({rodzaj:'przerwa',sekundy:w.truchtSek??w.postojSek})
      }
    }
  }
  return odcinki
}
export const metry=odcinki=>odcinki.reduce((n,o)=>n+(o.metry??0),0)
// Trening wzorcowy Filipa: 2 km rozgrzewki, 6 × 800 m po 3:56/km z 400 m truchtu, 1 km schłodzenia. Razem 9800 m, pięć przerw.
export const WZORCOWY=Object.freeze([{rodzaj:'Rozgrzewka',metry:2000},{rodzaj:'Interwał',metry:800,powtorzenia:6,przerwa:400,tempo:236},{rodzaj:'Schłodzenie',metry:1000}])
export const planV1=(wiersze,opcje,id='plan-nr01')=>({id,wersja:1,odcinki:rozpisz(wiersze,opcje)})
