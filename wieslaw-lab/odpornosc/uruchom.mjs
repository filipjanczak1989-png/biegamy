// Uruchamia macierz odporności na wskazanej dostawie i zapisuje wynik.
//   node wieslaw-lab/odpornosc/uruchom.mjs [katalog-lab] [plik-wyniku.json] [etykieta]
import {writeFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {swiat} from './swiat.mjs'
import {SCENARIUSZE} from './scenariusze.mjs'

export async function przebieg(lab=fileURLToPath(new URL('..',import.meta.url))){
  const adres=pathToFileURL(resolve(lab)).href.replace(/\/$/,''),wyniki=[]
  for(const sc of SCENARIUSZE){
    let s=null,wyjatek=null
    try{s=await swiat({lab:adres,pliki:sc.pliki});if(sc.pliki&&!s.katalog)throw Error('dostawa bez trwałego magazynu');await sc.f(s)}catch(e){wyjatek=String(e?.message??e).slice(0,140)}
    const bledy=[...(s?.bledy??[]),...(wyjatek?['wyjątek: '+wyjatek]:[])]
    wyniki.push({id:sc.id,grupa:sc.grupa,rodzaj:sc.rodzaj,kontrolny:sc.kontrolny,opis:sc.opis,wynik:bledy.length?'FAIL':'OK',bledy})
    s?.sprzataj()
  }
  return wyniki
}
export function podsumuj(wyniki){
  const grupy={}
  for(const w of wyniki){const g=grupy[w.grupa]??={razem:0,ok:0};g.razem++;if(w.wynik==='OK')g.ok++}
  const ile=f=>{const x=wyniki.filter(f);return {razem:x.length,ok:x.filter(w=>w.wynik==='OK').length}}
  return {razem:ile(()=>true),znane:ile(w=>w.rodzaj==='znane'),nowe:ile(w=>w.rodzaj==='nowe'),nowe2:ile(w=>w.rodzaj==='nowe-2'),kontrolne:ile(w=>w.kontrolny),ograniczajace:ile(w=>!w.kontrolny),grupy}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [lab,plik,etykieta='przebieg']=process.argv.slice(2),wyniki=await przebieg(lab),p=podsumuj(wyniki)
  if(plik)writeFileSync(plik,JSON.stringify({etykieta,podsumowanie:p,wyniki},null,1)+'\n')
  console.log(etykieta,JSON.stringify(p.razem),'znane',JSON.stringify(p.znane),'nowe',JSON.stringify(p.nowe),'nowe-2',JSON.stringify(p.nowe2))
  for(const [g,x] of Object.entries(p.grupy))console.log(' ',x.ok+'/'+x.razem,g)
  for(const w of wyniki.filter(w=>w.wynik==='FAIL'))console.log('  FAIL',w.id,w.opis.slice(0,90),'|',w.bledy[0].slice(0,110))
}
