// Składniki poza energią i makro, na 100 g. Brak pola znaczy „nie wiadomo”, a nie zero, i tak przechodzi przez przepisy, porcje i sumy.
function sprawdz(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź składniki.'),{kod})
}
export const MIKRO={blonnik:['Błonnik','g',100],cukry:['Cukry','g',100],nasycone:['Tłuszcze nasycone','g',100],sol:['Sól','g',100],
  wapn:['Wapń','mg',50000],zelazo:['Żelazo','mg',5000],magnez:['Magnez','mg',50000],potas:['Potas','mg',50000],witC:['Witamina C','mg',50000],witD:['Witamina D','µg',5000],witB12:['Witamina B12','µg',5000]}
const zaokr=(x,n=1000)=>Math.round(x*n)/n
export function sprawdzMikro(m,{tluszcz,wegle}){
  sprawdz(m&&Object.getPrototypeOf(m)===Object.prototype&&Object.entries(m).every(([n,x])=>Object.hasOwn(MIKRO,n)&&Number.isFinite(x)&&x>=0&&x<=MIKRO[n][2]))
  sprawdz((m.cukry??0)<=wegle+.1&&(m.nasycone??0)<=tluszcz+.1)
  return Object.keys(m).length?{...m}:null
}
// Przepis ma składnik tylko wtedy, gdy zna go każdy produkt w przepisie.
export function mikroPrzepisu(skladniki,produkt){
  const masa=skladniki.reduce((n,x)=>n+x.gramy,0),l=skladniki.map(x=>({...x,mikro:produkt(x.id)?.mikro??{}}))
  const w=Object.fromEntries(Object.keys(MIKRO).filter(n=>l.every(x=>x.mikro[n]!==undefined)).map(n=>[n,zaokr(l.reduce((s,x)=>s+x.mikro[n]*x.gramy,0)/masa)]))
  return Object.keys(w).length?w:null
}
export const wPorcji=(m,gramy)=>m?Object.fromEntries(Object.entries(m).map(([n,x])=>[n,zaokr(x*gramy/100)])):null
// Suma mówi, z ilu wpisów pochodzi. Przy niepełnych danych to dolna granica.
export const sumaMikro=wpisy=>Object.fromEntries(Object.keys(MIKRO).flatMap(n=>{
  const l=wpisy.filter(w=>w.mikro?.[n]!==undefined)
  return l.length?[[n,{suma:zaokr(l.reduce((s,w)=>s+w.mikro[n],0),100),znane:l.length}]]:[]
}))
