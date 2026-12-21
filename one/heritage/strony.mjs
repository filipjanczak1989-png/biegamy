// Po pełnej kontroli widoczności. Kotwica niczego nie autoryzuje.
function sprawdz(ok){
  if(!ok)throw Object.assign(Error('Odśwież listę'),{kod:409})
}
export function strona(stan,{szukaj='',po=null,lista='wpisy'}={}){
  sprawdz(['wpisy','osoby','pojedynki'].includes(lista)&&typeof szukaj==='string'&&szukaj.length<=64)
  const fraza=szukaj.trim().toLocaleLowerCase('pl')
  const osoby=new Map(stan.osoby.map(o=>[o.id,o]))
  const autor=id=>osoby.get(id)?.nazwa
  const pasuje=x=>!fraza||x?.toLocaleLowerCase('pl').includes(fraza)
  const paginacja=(dane,k)=>{
    if(lista!==k)return []
    let i=0
    if(po!==null){
      i=dane.findIndex(w=>w.id===po)+1
      sprawdz(i>0)
    }
    const wynik=dane.slice(i,i+12)
    if(i+wynik.length<dane.length)nastepna=wynik.at(-1).id
    return wynik
  }
  let nastepna=null
  const ja=osoby.get(stan.kto)
  const profile=paginacja(stan.osoby.filter(o=>o!==ja&&pasuje(o.nazwa)),'osoby')
  const wpisy=paginacja(stan.wpisy.filter(w=>pasuje(w.tresc)||pasuje(autor(w.autor))),'wpisy')
    .map(w=>({...w,nazwa:autor(w.autor),komentarze:w.komentarze.map(z=>({...z,nazwa:autor(z.autor)}))}))
  const pojedynki=paginacja([...stan.pojedynki].reverse(),'pojedynki')
    .map(d=>({...d,rywal:autor(d.od===stan.kto?d.do:d.od)??'Uczestnik'}))
  return {kto:stan.kto,mozePisac:stan.mozePisac,cele:stan.cele,osoby:ja?[ja,...profile]:profile,
    blokady:lista==='osoby'?stan.blokady:[],wpisy,pojedynki,nastepna}
}
