import {existsSync,readdirSync,lstatSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=new URL('../',import.meta.url)
export const katalog=fileURLToPath(new URL('./.cache/pakiet/',import.meta.url))
const czytaj=f=>readFileSync(new URL(f,root))
export function przygotuj(cel){
  const pliki=new Map()
  const sumy=JSON.parse(czytaj('wersje.json'))
  const dodaj=(n,f)=>{
    const bajty=czytaj(f)
    const dane=f.endsWith('.png')?bajty:bajty.toString().replaceAll('\r','')
    const hash=sumy[f==='../logo_transparent.png'?'logo_transparent.png':f]
    if((f.startsWith('next-lokalny/')||f.endsWith('.png'))&&
      createHash('sha256').update(dane).digest('hex')!==hash)throw Error('Sprawdź '+f)
    pliki.set(n,dane)
  }
  for(const n of ['panel.mjs','dane.mjs','cele.mjs','styl.css','postep.mjs','prowadzenie.mjs','lokalnie.mjs'])dodaj(n,n)
  dodaj('znak.png','../logo_transparent.png')
  for(const n of ['czeslaw-next/body/sesja.mjs','czeslaw-next/body/biblioteka.mjs',
    'czeslaw-next/body/oddech641.js','js/cwiczenia-nazwy.mjs','js/czeslaw-trening.mjs',
    'czeslaw-next/vision/js/czeslaw-kamera.mjs','czeslaw-next/vision/poza.js']){
    dodaj('silnik/'+n,'next-lokalny/'+n)
  }
  const html=czytaj('index.html').toString().replace('<html lang="pl">','<html lang="pl" data-lokalnie>')
  if(!html.includes('data-lokalnie'))throw Error('Sprawdź wejście One.')
  pliki.set('index.html',html)
  function sprawdz(dir,prefix=''){
    if(lstatSync(dir).isSymbolicLink())throw Error('Dowiązanie w pakiecie')
    for(const f of readdirSync(dir,{withFileTypes:true})){
      if(f.isDirectory())sprawdz(join(dir,f.name),prefix+f.name+'/')
      else if(!f.isFile()||!pliki.has(prefix+f.name))throw Error('Obcy zasób w pakiecie')
    }
  }
  if(existsSync(cel))sprawdz(cel)
  for(const [n,dane] of pliki){
    const sciezka=join(cel,n)
    mkdirSync(dirname(sciezka),{recursive:true})
    writeFileSync(sciezka,dane)
  }
  return [...pliki.keys()]
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log('Pliki lokalne',przygotuj(katalog).length)
