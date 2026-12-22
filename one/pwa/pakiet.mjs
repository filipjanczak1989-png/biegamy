import {livePakiet} from './live-pakiet.mjs'
import {przygotuj} from '../android/pakiet.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const czytaj=f=>readFileSync(new URL(f,import.meta.url))
const hash=d=>createHash('sha256').update(d).digest('hex')
export function pakiet(dir,live=false){
  // Wyłącznie nowy katalog, bez baz, konfiguracji gospodarza i danych kont.
  mkdirSync(dir)
  const lista=przygotuj(dir)
  function dodaj(f,d){
    writeFileSync(join(dir,f),d)
    lista.push(f)
  }
  for(const n of [192,512])dodaj('icon-'+n+'.png',czytaj('../../icon-'+n+'.png'))
  dodaj('one.webmanifest',JSON.stringify({
    id:'/',name:live?'BiegaMy • Czesław Live':'BiegaMy One • Demo',short_name:live?'Czesław Live':'BiegaMy One',lang:'pl',start_url:'/',scope:'/',
    display:'standalone',background_color:'#07070a',theme_color:'#07070a',
    icons:[192,512].map(n=>({src:'/icon-'+n+'.png',sizes:n+'x'+n,type:'image/png'}))
  }))
  dodaj('instalacja.js',czytaj('instalacja.js'))
  const szablon=czytaj('worker.js').toString()
  const wejscie=join(dir,'index.html')
  const html=readFileSync(wejscie,'utf8')
    .replace('0.11-local','PWA')
    .replace('Panel testowy','Demo')
    .replace('systemowego WebView','pamięci przeglądarki')
    .replace('<link rel="icon"','<meta name="theme-color" content="#07070a"><link rel="manifest" href="/one.webmanifest"><script defer src="/instalacja.js"></script><link rel="icon"')
    .replace('</aside>','</aside>'+czytaj('pasek.html').toString())
  writeFileSync(wejscie,html)
  const styl=join(dir,'styl.css')
  writeFileSync(styl,Buffer.concat([readFileSync(styl),czytaj('pasek.css')]))
  if(live)livePakiet({dir,dodaj,html,czytaj,hash})
  const sumy=()=>Object.fromEntries(lista.map(f=>['/'+(f==='index.html'?'':f),hash(readFileSync(join(dir,f)))]))
  const wersja=hash(szablon+JSON.stringify(sumy())).slice(0,16)
  writeFileSync(wejscie,readFileSync(wejscie,'utf8').replace('data-wersja="PWA"','data-wersja="PWA '+wersja+'"'))
  dodaj('sw.js',szablon.replace('/*PACZKA*/','const wersja='+JSON.stringify(wersja)+',pliki='+JSON.stringify(sumy())))
  return {wersja,lista}
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(pakiet(process.argv[2]).wersja)
