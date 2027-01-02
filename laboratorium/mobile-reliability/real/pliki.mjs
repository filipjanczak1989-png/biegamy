import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {swiatPrzebiegu,doFit,doGpx,doTcx} from './one/swiat-przebieg.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const dir=process.env.OUT
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
 const page=await b.newPage({offline:true})
 await page.route('**/*',r=>r.request().url().endsWith('lapy.mjs')?r.fulfill({contentType:'text/javascript',body:readFileSync('one/lapy.mjs')}):r.fulfill({body:'<main/>'}))
 await page.goto('http://127.0.0.1:8137/')
 console.log('plik,okrażenia,alert_rozbieznosci,wynik')
 for(const mode of ['zegarek-pauza','telefon-luka','stala-pozycja','podwojny-gps','pas-bez-gps']){
  const part={s:80,v:3,lap:true}
  const run=swiatPrzebiegu([part,...(mode==='zegarek-pauza'?[{s:25,stop:true}]:[]),part],{szum:0,gps:mode!=='pas-bez-gps',tetno:false})
  if(mode==='telefon-luka')run.probki=run.probki.filter(p=>p.t<=30||p.t>=65)
  for(const p of run.probki){
   if(mode==='stala-pozycja'){p.lat=51.1;p.lon=17.03}
   if(mode==='podwojny-gps'){p.lat=2*p.lat-51.1;p.lon=2*p.lon-17.03}
  }
  for(const [ext,fn] of Object.entries({fit:doFit,gpx:doGpx,tcx:doTcx})){
   if(mode==='pas-bez-gps'&&ext==='gpx')continue
   const raw=fn(run),name=mode+'.'+ext
   writeFileSync(dir+'/'+name,raw)
   const result=await page.evaluate(async([ext,data])=>{
    const f=await import('/lapy.mjs'),meta={}
    try{
     const bytes=Uint8Array.from(data),rows=ext==='fit'?f.czytajFit(bytes,meta):ext==='gpx'?f.czytajGpx(bytes):f.czytajTcx(bytes)
     return [rows.length,!!meta.jakosc?.slad,rows.length?'odczyt':'pusto']
    }catch(e){return [0,false,'odmowa '+e.message.replaceAll(',',' ')]}
   },[ext,[...raw]])
   console.log([name,...result].join(','))
  }
 }
}finally{await b.close()}
