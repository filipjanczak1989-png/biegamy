export const posilki=['Śniadanie','Obiad','Kolacja','Przekąska']
function sprawdz(ok,kod=400){
  if(!ok)throw Object.assign(Error(String(kod)),{kod})
}
export function sprawdzPosilek(typ,q,data){
  sprawdz(q.data===data,409)
  sprawdz(Number.isInteger(q.pora)&&posilki[q.pora]&&typeof q.klucz==='string'&&/^[a-f0-9]{32}$/.test(q.klucz))
  if(typ==='posilek'){
    sprawdz(Object.keys(q).length===4&&Number.isInteger(q.kcal)&&q.kcal>0&&q.kcal<=10000)
    return {pora:posilki[q.pora],kcal:q.kcal}
  }
  sprawdz(typ==='porcja'&&Object.keys(q).length===8&&Number.isInteger(q.gramy)&&q.gramy>0&&q.gramy<=5000)
  sprawdz(Number.isFinite(q.kcal)&&q.kcal>=0&&q.kcal<=1000)
  const makro=[q.bialko,q.tluszcz,q.wegle]
  sprawdz(makro.every(x=>Number.isFinite(x)&&x>=0)&&makro.reduce((s,x)=>s+x,0)<=100.00001)
  const kcal=Math.round(q.kcal*q.gramy/100)
  sprawdz(kcal<=10000)
  return {pora:posilki[q.pora],kcal,etykieta:[q.gramy,q.kcal,...makro]}
}
export function przelicz(wiersze){
  const suma=[0,0,0]
  let porcje=0
  const lista=wiersze.map(({etykieta,...wynik})=>{
    sprawdz(posilki.includes(wynik.pora)&&Number.isInteger(wynik.kcal)&&wynik.kcal>=0&&wynik.kcal<=10000,503)
    if(etykieta!==undefined){
      sprawdz(Array.isArray(etykieta)&&etykieta.length===5,503)
      const [gramy,kcal,...makro]=etykieta
      sprawdz(Number.isInteger(gramy)&&gramy>0&&gramy<=5000&&Number.isFinite(kcal)&&kcal>=0&&kcal<=1000,503)
      sprawdz(makro.every(x=>Number.isFinite(x)&&x>=0)&&makro.reduce((s,x)=>s+x,0)<=100.00001,503)
      sprawdz(Math.round(kcal*gramy/100)===wynik.kcal,503)
      wynik.gramy=gramy
      wynik.makro=makro.map((x,i)=>{
        const dziesiate=Math.round(x*gramy/10)
        suma[i]+=dziesiate
        return dziesiate/10
      })
      porcje++
    }
    return wynik
  })
  return {lista,makro:porcje?suma.map(x=>x/10):null,porcje,kcal:lista.reduce((s,w)=>s+w.kcal,0)}
}

// Archiwum przyjmuje wyłącznie dzień kalendarza polskiego, bez czasu i bez identyfikatora osoby.
export function dataPosilkow(q,dzis){
  sprawdz(q&&Object.keys(q).length===1&&typeof q.data==='string'&&/^[1-9]\d{3}-\d{2}-\d{2}$/.test(q.data))
  const ms=Date.parse(q.data+'T00:00:00Z')
  sprawdz(Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===q.data&&q.data<=dzis)
  return q.data
}
