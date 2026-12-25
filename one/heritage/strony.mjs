// Po pełnej kontroli widoczności. Kotwica niczego nie autoryzuje.
function sprawdz(ok){
  if(!ok)throw Object.assign(Error('Odśwież listę'),{kod:409})
}
export function strona(stan,{szukaj='',po=null,id,lista='wpisy'}={}){
  sprawdz(['wpisy','osoby','pojedynki','blokady','komentarze'].includes(lista)&&typeof szukaj==='string'&&szukaj.length<=64)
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
  const komentarz=z=>({...z,nazwa:autor(z.autor)})
  if(lista==='komentarze'){
    const w=stan.wpisy.find(w=>w.id===id)
    sprawdz(w)
    return {komentarze:paginacja(w.komentarze,lista).map(komentarz),nastepna}
  }
  if(lista==='blokady')return {blokady:paginacja(stan.blokady.map(id=>({id})),lista).map(x=>x.id),nastepna}
  const ja=osoby.get(stan.kto)
  const profile=paginacja(stan.osoby.filter(o=>o!==ja&&pasuje(o.nazwa)),'osoby')
  const wpisy=paginacja(stan.wpisy.filter(w=>pasuje(w.tresc)||pasuje(autor(w.autor))),'wpisy')
    .map(w=>({...w,nazwa:autor(w.autor),komentarze:w.komentarze.slice(0,12).map(komentarz),dalej:w.komentarze.length>12?w.komentarze[11].id:null}))
  const pojedynki=paginacja([...stan.pojedynki].reverse(),'pojedynki')
    .map(d=>({...d,rywal:autor(d.od===stan.kto?d.do:d.od)??'Uczestnik'}))
  return {kto:stan.kto,mozePisac:stan.mozePisac,cele:stan.cele,osoby:ja?[ja,...profile]:profile,
    blokady:lista==='osoby'?stan.blokady.slice(0,12):[],wpisy,pojedynki,nastepna}
}

// Zgodność z dawnym stanem także po zapisie. Nigdy nie przesyłaj agregatu.
export function skrot(s){
  const wpisy=strona(s).wpisy
  const osoby=strona(s,{lista:'osoby'}).osoby
  return {kto:s.kto,cele:s.cele,mozePisac:s.mozePisac,osoby,wpisy,
    pojedynki:s.pojedynki.slice(-12),blokady:s.blokady.slice(0,12)}
}

// Tylko zamknięte spotkania z widocznej historii właściciela, bez identyfikatorów i pomiarów.
export function klasyfikacja({kto,osoby,pojedynki}){
  const nazwy=new Map(osoby.map(o=>[o.id,o.nazwa]))
  const tabela=new Map()
  for(const d of pojedynki){
    if(d.stan!=='koniec'||![d.a,d.b].every(Number.isFinite)||![d.od,d.do].includes(kto))continue
    const id=d.od===kto?d.do:d.od
    if(!nazwy.has(id)||id===kto)continue
    const remis=!d.wygrana&&d.a===d.b
    if(!remis&&!['autor','adresat'].includes(d.wygrana))continue
    const r=tabela.get(id)??{nazwa:nazwy.get(id),punkty:0,mecze:0}
    r.mecze++
    r.punkty+=remis?1:d.wygrana===(id===d.od?'autor':'adresat')?3:0
    tabela.set(id,r)
  }
  const top=[...tabela.values()].sort((a,b)=>b.punkty-a.punkty||a.nazwa.localeCompare(b.nazwa,'pl')).slice(0,10)
  let miejsce
  return top.map((r,i)=>{
    if(r.punkty!==top[i-1]?.punkty)miejsce=i+1
    return {...r,miejsce}
  })
}
