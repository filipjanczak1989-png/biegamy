// Dzień w Polsce dla podanej chwili. Formatowanie w strefie kosztuje kilkadziesiąt mikrosekund, a lista dużego zespołu pyta o to dziesiątki tysięcy razy.
// Granica dnia i zmiana czasu wypadają zawsze na pełnej minucie, więc minuta jednoznacznie wyznacza dzień i nadaje się na klucz.
const ZAPAMIETANYCH=50000
const format=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}),dni=new Map()
export function dzienW(ms){
  const minuta=Math.floor(ms/60000)
  let d=dni.get(minuta)
  if(d===undefined){
    d=format.format(new Date(ms))
    if(dni.size>=ZAPAMIETANYCH)dni.clear()
    dni.set(minuta,d)
  }
  return d
}
export const dzis=()=>dzienW(new Date().getTime())
// Trening zaczął się przed chwilą zgody. Gdy znamy tylko dzień, rozstrzyga dzień: bieg z dnia zgody nie jest sprzed niej.
export const sprzedZgody=(w,od)=>od>0&&(w.start==='dzien'?w.dzien<dzienW(od):w.utc<od)
