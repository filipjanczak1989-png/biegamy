// Router modeli. Wie, którzy dostawcy istnieją, co potrafią i w jakiej kolejności ich próbować. Nie woła modelu sam: oddaje nazwy,
// a wywołanie idzie przez bramę AI, która sprawdza zgody i minimalizuje dane. Dziś dostawcą może być wyłącznie lokalna atrapa
// (lokalny:true). Prawdziwy dostawca albo model lokalny wejdzie tu po osobnej decyzji, bez zmiany silnika: nowy wpis i kolejność.
export function routerModeli({dostawcy={},kolejnosc={}}={}){
  const znani=new Map()
  for(const [nazwa,d] of Object.entries(dostawcy)){
    if(d?.lokalny!==true||typeof d.model!=='string'||!Array.isArray(d.cele))throw Object.assign(Error('Dostawca '+nazwa+' nie jest lokalną atrapą z listą celów'),{kod:500})
    znani.set(nazwa,Object.freeze({model:d.model,cele:Object.freeze([...d.cele])}))
  }
  for(const [cel,lista] of Object.entries(kolejnosc))for(const n of lista)if(!znani.get(n)?.cele.includes(cel))throw Object.assign(Error('Kolejność celu '+cel+' wskazuje dostawcę, który go nie obsługuje: '+n),{kod:500})
  return Object.freeze({
    // Najpierw jawna kolejność celu, potem pozostali, którzy cel obsługują. Pusta lista znaczy: odpowiedź lokalna albo żadna.
    dla(cel){
      const jawni=kolejnosc[cel]??[]
      return [...jawni,...[...znani].filter(([n,d])=>d.cele.includes(cel)&&!jawni.includes(n)).map(([n])=>n)]
    },
    opis:()=>[...znani].map(([nazwa,d])=>({nazwa,model:d.model,cele:[...d.cele]}))
  })
}
