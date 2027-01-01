// Wydania zainstalowane obok siebie. Nowe trafia do osobnego katalogu, przechodzi sumy i start na kopii danych, a dopiero potem staje się czynne.
// Poprzednie zostaje. Powrót do niego to zmiana jednego wpisu, a nie ponowna instalacja.
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,readdirSync,renameSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {join,relative,sep} from 'node:path'
import {rozpakuj} from './zip.mjs'
const blad=(powod,tekst)=>Object.assign(Error(tekst),{powod})
const numer=v=>/^\d+\.\d+\.\d+$/.test(v)?v.split('.').map(Number):null
export const porownaj=(a,b)=>{const x=numer(a),y=numer(b);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return 0}
const pliki=d=>readdirSync(d,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>relative(d,join(f.parentPath,f.name)).split(sep).join('/')).sort()
const suma=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
// Komplet plików i ich sumy. Nadmiarowy plik też jest błędem: nie wiadomo, skąd się wziął.
export function sprawdzWydanie(katalog){
  let o,s
  try{o=JSON.parse(readFileSync(join(katalog,'wersja.json'),'utf8'));s=JSON.parse(readFileSync(join(katalog,'sumy.json'),'utf8'))}catch{throw blad('paczka','W paczce brakuje opisu wydania.')}
  if(!numer(o.numer)||!/^[0-9a-f]{40}$/.test(o.sha))throw blad('paczka','Nieczytelny opis wydania.')
  const jest=pliki(katalog).filter(f=>f!=='sumy.json')
  if(JSON.stringify(jest)!==JSON.stringify(Object.keys(s).sort()))throw blad('paczka','Paczka jest niekompletna.')
  for(const f of jest)if(suma(join(katalog,f))!==s[f])throw blad('paczka','Paczka jest uszkodzona: '+f+'.')
  return o
}
export function wydania(miejsca){
  const w=new Map()
  for(const m of miejsca)if(existsSync(m))for(const n of readdirSync(m))if(numer(n)&&existsSync(join(m,n,'wersja.json'))&&!w.has(n))try{w.set(n,{...JSON.parse(readFileSync(join(m,n,'wersja.json'),'utf8')),katalog:join(m,n)})}catch{}
  return [...w.values()].filter(x=>numer(x.numer)).sort((a,b)=>porownaj(b.numer,a.numer))
}
// Plik z paczką leży już na dysku. Zwraca opis rozpakowanego i sprawdzonego wydania. Nieudane nie zostawia po sobie nic.
export function przyjmijPaczke(zip,cel,{czynna,wezel=process.versions.node}){
  mkdirSync(cel,{recursive:true})
  const praca=join(cel,'.nowa-'+process.pid)
  rmSync(praca,{recursive:true,force:true})
  try{
    let nr=null
    rozpakuj(zip,praca,{wybierz(n){
      const m=/(?:^|\/)wersje\/(\d+\.\d+\.\d+)\/(.+)$/.exec(n)
      if(!m)return null
      if(nr&&nr!==m[1])throw blad('paczka','W paczce jest więcej niż jedno wydanie.')
      nr=m[1];return m[2]
    }})
    if(!nr)throw blad('paczka','To nie jest paczka BiegaMy.')
    const o=sprawdzWydanie(praca)
    if(o.numer!==nr)throw blad('paczka','Nieczytelny opis wydania.')
    if(['wycofana','odrzucona'].includes(o.stan))throw blad('paczka','To wydanie zostało wycofane. Nie instaluję go.')
    if(porownaj(o.numer,czynna)<=0)throw blad('nie-nowsza','To nie jest nowsza wersja. Masz '+czynna+', a w pliku jest '+o.numer+'.')
    if(o.wezel&&porownaj(wezel,o.wezel)<0)throw blad('paczka','To wydanie potrzebuje całej nowej paczki, a nie samej aktualizacji. Rozpakuj ją w nowym folderze.')
    const gotowe=join(cel,nr)
    if(existsSync(gotowe)){try{sprawdzWydanie(gotowe);rmSync(praca,{recursive:true,force:true});return {...o,katalog:gotowe}}catch{renameSync(gotowe,gotowe+'.uszkodzona-'+Date.now())}}
    renameSync(praca,gotowe)
    return {...o,katalog:gotowe}
  }catch(e){
    try{rmSync(praca,{recursive:true,force:true})}catch{}
    if(['ENOSPC','EDQUOT'].includes(e.code))throw blad('miejsce','Zabrakło miejsca na dysku. Dotychczasowa wersja działa dalej.')
    throw e
  }
}
export const posprzatajPoPrzerwanych=cel=>{if(existsSync(cel))for(const n of readdirSync(cel))if(n.startsWith('.nowa-')&&Date.now()-statSync(join(cel,n)).mtimeMs>0)rmSync(join(cel,n),{recursive:true,force:true})}
// Katalog drzewa z kodem, który właśnie pracuje, gdy nie ma wersja.json (próby z repozytorium).
export const zapiszStan=(plik,stan)=>{writeFileSync(plik+'.nowy',JSON.stringify(stan,null,1),{flush:true});renameSync(plik+'.nowy',plik)}
export const czytajStan=plik=>{try{return JSON.parse(readFileSync(plik,'utf8'))}catch{return {}}}
