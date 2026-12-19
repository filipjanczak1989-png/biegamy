// Odtworzenie przypiętego Next z lokalnego obiektu Git. Bez sieci i bez checkoutu gałęzi.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,mkdirSync,existsSync,writeFileSync} from 'node:fs'
const root=new URL('./',import.meta.url)
const rewizja='1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c'
const prefiks='../.czeslaw-next/'
const wersje=JSON.parse(readFileSync(new URL('wersje.json',root)))
let bledy=0
for(const [id,hash] of Object.entries(wersje)){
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
    }else plik=new URL(id.startsWith('../.world01/')?id.slice('../.world01/'.length):'../'+id,root)
    const raw=readFileSync(plik)
    const dane=id.endsWith('.png')?raw:raw.toString().replaceAll('\r','')
    if(createHash('sha256').update(dane).digest('hex')!==hash)throw Error()
  }catch{
    console.error('Brak lub inna wersja składnika',id)
    bledy++
  }
}
console.log('Sprawdzono składniki',Object.keys(wersje).length,'Błędy',bledy)
if(bledy)process.exitCode=1
