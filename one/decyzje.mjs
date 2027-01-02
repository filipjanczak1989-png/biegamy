export function dopuszczalne({nr,decyzja}){
  if(nr===0)return ['wczytaj']
  if(decyzja==='cofnij'||decyzja==='wczytaj')return ['duplikat','osobny']
  return ['cofnij']
}
export function pamiec(){
  const decyzje=new Map()
  const stan=k=>decyzje.get(k)??{nr:0,decyzja:null}
  function operacja(k,nr,decyzja){
    const przed=stan(k)
    if(nr!==przed.nr||!dopuszczalne(przed).includes(decyzja)){
      throw Object.assign(Error('Odśwież próbę.'),{kod:409})
    }
    const wynik={nr:nr+1,decyzja}
    decyzje.set(k,wynik)
    return wynik
  }
  return {stan,operacja}
}
