import {odleglosc,miary,kilometry,czasW} from '../przebieg.mjs'
import {POLMARATON,MARATON} from '../sport-science/jednostki.mjs'
const ok=Number.isFinite
const data=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&ok(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
// Próbkowanie wyłącznie do porównania kształtu, nie do Replay ani naliczania kilometrów.
function wzor(m){
  if(!m.porownywalna)return null
  const p=m.p.probki.filter(x=>ok(x.lat)),s=[0]
  for(let i=1;i<p.length;i++)s.push(s.at(-1)+odleglosc(p[i-1],p[i]))
  const d=s.at(-1)
  if(d<100)return null
  let i=1
  const petla=odleglosc(p[0],p.at(-1))<40
  const punkty=Array.from({length:128},(_,j)=>{
    const x=j===127&&!petla?d:j*d/(petla?128:127)
    while(s[i]<x)i++
    const a=p[i-1],b=p[i],f=(x-s[i-1])/(s[i]-s[i-1]||1)
    return {lat:a.lat+(b.lat-a.lat)*f,lon:a.lon+(b.lon-a.lon)*f}
  })
  return {d,punkty,petla}
}
export function podobne(a,b){
  const A=wzor(a),B=wzor(b)
  if(!A||!B||a.p.dyscyplina!==b.p.dyscyplina)return {stan:'brak danych',powod:'Inna dyscyplina, krótki odcinek, brak ciągłości lub niespójny GPS.'}
  const roznica=Math.abs(A.d-B.d)/Math.max(A.d,B.d)
  if(roznica>.04)return {stan:'różne długości',powod:'Różnica ponad 4%. Sprawdź końcówkę lub dodatkowe okrążenie.'}
  let best={blad:Infinity}
  const petla=A.petla&&B.petla
  for(const kierunek of [1,-1])for(let i=0;i<(petla?128:1);i++){
    let suma=0,wspolne=0
    for(let j=0;j<128;j++){
      const d=odleglosc(A.punkty[j],B.punkty[!petla&&kierunek<0?127-j:(128+i+kierunek*j)%128])
      suma+=d
      if(d<25)wspolne++
    }
    if(suma/128<best.blad)best={blad:suma/128,wspolne,kierunek,przesuniecie:i}
  }
  const blisko=best.blad<=12&&best.wspolne>=116
  const zgodne=blisko&&best.kierunek===1&&!best.przesuniecie
  const wynik={stan:blisko?'podobne':'brak potwierdzenia',powod:best.wspolne+'/128 próbek w promieniu 25 m. Średnie oddalenie '+Math.round(best.blad)+' m.',...best}
  if(!blisko)return wynik
  const przebieg=[]
  if(zgodne)for(let d=500;d<=Math.min(a.p.metry,b.p.metry);d+=500){
    const pierwszy=czasW(a.p,d),drugi=czasW(b.p,d)
    if(ok(pierwszy)&&ok(drugi))przebieg.push({metry:d,pierwszy,drugi,roznica:drugi-pierwszy})
  }
  function czasy(p){
    const x=miary(p),km=kilometry(p).filter(k=>!k.niepelny&&ok(k.tempo)).map(k=>k.tempo)
    return {czas:x.czas,ruch:x.ruch,postoj:x.czas-x.ruch,tempo:x.tempo,podbieg:x.wGore,rozstepTempa:km.length>1?Math.max(...km)-Math.min(...km):null}
  }
  const A1=czasy(a.p),B1=czasy(b.p)
  const delta=Object.fromEntries(Object.keys(A1).map(k=>[k,ok(A1[k])&&ok(B1[k])?B1[k]-A1[k]:null]))
  return {...wynik,czasy:[A1,B1],roznice:delta,fragmenty:zgodne?przebieg:null}
}
// Czyta już autoryzowane i rozstrzygnięte pozycje, żadnego własnego rejestru rekordów.
export function wybierz(lista,filtr={}){
  const ids=new Set()
  return lista.filter(r=>{
    if(!r.id||ids.has(r.id))throw Error('Nieunikalna aktywność')
    ids.add(r.id)
    if(r.zatwierdzona!==true||r.wirtualna||r.wycofana)return false
    const f=filtr
    return (!f.rok||r.dzien?.slice(0,4)===String(f.rok))&&(!f.miesiac||r.dzien?.slice(0,7)===f.miesiac)&&
      (!f.od||r.dzien>=f.od)&&(!f.do||r.dzien<=f.do)&&(!f.typ||f.typ===r.typ)&&(!f.urzadzenie||f.urzadzenie===r.urzadzenie)&&
      (f.start===undefined||f.start===r.start)&&(!ok(f.min)||ok(r.metry)&&r.metry>=f.min)&&(!ok(f.max)||ok(r.metry)&&r.metry<=f.max)
  })
}
function sumy(lista,klucz){
  const s=new Map()
  for(const r of lista){
    const k=klucz(r)
    if(!k)continue
    const g=s.get(k)??{nazwa:k,ile:0,metry:0,ostatni:null}
    g.ile++
    g.metry+=r.metry
    g.ostatni=r.dzien
    s.set(k,g)
  }
  return [...s.values()]
}
export function historia(lista,{rekordy=null}={}){
  const runs=wybierz(lista,{typ:'bieg'}).filter(x=>ok(x.metry)&&x.metry>=0&&data(x.dzien)).sort((a,b)=>a.dzien.localeCompare(b.dzien)||(a.utc??0)-(b.utc??0))
  const fakt=r=>r?{id:r.id,dzien:r.dzien,metry:r.metry}:null
  const czeste=k=>sumy(runs,r=>r[k]).sort((a,b)=>b.ile-a.ile)
  const przerwy=[]
  for(let i=1;i<runs.length;i++)if(Date.parse(runs[i].dzien)-Date.parse(runs[i-1].dzien)>=30*86400000)przerwy.push(runs[i].dzien)
  const stad=runs.filter(x=>x.miejsceTyp==='stadion')
  return {pierwszy:fakt(runs[0]),najdluzszy:fakt(runs.reduce((a,b)=>!a||a.metry<b.metry?b:a,null)),
    progi:[5000,10000,Math.floor(POLMARATON),MARATON].map(m=>({m,bieg:fakt(runs.find(r=>r.metry>=m))})),
    lata:sumy(runs,r=>r.dzien.slice(0,4)),miesiace:sumy(runs,r=>r.dzien.slice(0,7)).sort((a,b)=>b.metry-a.metry),
    przerwy,trasy:czeste('trasaId'),miejsca:czeste('miejsceId'),sprzet:czeste('sprzetId'),
    stadion:stad.length?stad.reduce((n,x)=>n+x.metry,0):null,rekordy}
}
export function trend(lista,trasaId,rok){
  if(!trasaId)return null
  const runs=wybierz(lista,{typ:'bieg'}).filter(x=>data(x.dzien)&&x.trasaId===trasaId&&x.jakoscOK===true&&ok(x.tempo)&&x.tempo>0)
  const lata=[rok-1,rok].map(y=>runs.filter(x=>x.dzien?.startsWith(y+'-')))
  if(lata.some(a=>!a.length))return null
  return lata.map(a=>({rok:a[0].dzien.slice(0,4),ile:a.length,tempo:a.reduce((n,x)=>n+x.tempo,0)/a.length}))
}
// Port dla Cloud III. Dane lokalizacyjne i identyfikatory pozostają po stronie właściciela.
export function odpowiedz(lista,pytanie,{trasaId,miejsceId,rok,pozwol,osoba}={}){
  if(!osoba||lista.some(x=>x.osoba!==osoba)||pozwol?.(pytanie)!==true)return null
  const h=historia(lista)
  switch(pytanie){
    case '10km':return h.progi[1].bieg?.dzien??null
    case 'stadion':return h.stadion
    case 'ostatnio':return h.miejsca.find(r=>r.nazwa===miejsceId)?.ostatni??null
    case 'porownaj':return trend(lista,trasaId,rok)
    case 'trasa':case 'miejsce':{
      const a=pytanie==='trasa'?h.trasy:h.miejsca
      if(!a.length||a[1]?.ile===a[0].ile)return null
      return {numerLokalny:1,ile:a[0].ile} // etykietę rozwiązuje lokalny klient z tej samej listy
    }
    default:return null
  }
}
