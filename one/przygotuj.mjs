// Odtworzenie przypiętego Next z lokalnego obiektu Git. Bez sieci i bez checkoutu gałęzi.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {zgodnoscThree,wymagajNode} from './srodowisko.mjs'
wymagajNode()
const root=new URL('./',import.meta.url)
const rewizja='1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c'
const prefiks='next-lokalny/'
import {kontrola,produkcja,wersje} from './przypiecia.mjs'
const rozbieznosci=kontrola()
for(const w of rozbieznosci)console.error('Sprawdź wpływ na reguły',JSON.stringify(w))
let bledy=rozbieznosci.length
for(const [id,hash] of Object.entries(wersje)){
  if(produkcja.includes(id))continue
  let plik
  try{
    if(id.startsWith(prefiks)){
      const nazwa=id.slice(prefiks.length)
      if(!/^[a-z0-9.\-/]+$/i.test(nazwa)||nazwa.includes('..'))throw Error()
      plik=new URL('next-lokalny/'+nazwa,root)
      if(!existsSync(plik)){
        const tekst=execFileSync('git',['show',rewizja+':'+nazwa],{cwd:root,maxBuffer:16000000,encoding:'utf8',stdio:['ignore','pipe','pipe']}).replaceAll('\r','')
        if(createHash('sha256').update(tekst).digest('hex')!==hash)throw Error()
        mkdirSync(new URL('.',plik),{recursive:true})
        writeFileSync(plik,tekst,{flag:'wx'})
      }
    }else plik=new URL(id.startsWith('world/')?id:'../'+id,root)
    const raw=readFileSync(plik)
    const dane=id.endsWith('.png')?raw:raw.toString().replaceAll('\r','')
    if(createHash('sha256').update(dane).digest('hex')!==hash)throw Error()
  }catch{
    console.error('Brak lub inna wersja składnika',id)
    bledy++
  }
}
try{zgodnoscThree()}catch{
  console.error('Brak zgodnego Three.js 0.180.0 lub licencji MIT.')
  bledy++
}
if(rozbieznosci.length)console.error('Sprawdź pliki przez node one/przypiecia.mjs.')
else if(bledy)console.error('W świeżej kopii uruchom node one/instaluj.mjs.')
console.log('Sprawdzono składniki',Object.keys(wersje).length,'Błędy',bledy)
if(bledy)process.exitCode=1
