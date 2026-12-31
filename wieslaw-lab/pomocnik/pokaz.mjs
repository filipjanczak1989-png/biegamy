// Pokaz pomocnika bez One: ten sam obowiązujący silnik co w usłudze, zmyślony dziennik i dwie zmyślone osoby. Symulator, bez klucza i kosztów.
//   node pomocnik/pokaz.mjs [--open] [--tryb pisze|pisze-glos|rozmowa] [--atrapa-czytnika] [--bez-sprzetu]
import {serve} from '../lets-talk/server.mjs'
import {widok} from '../wieslaw-4/serwer.mjs'
import {pamiecHttp} from '../one-button-3/serwer.mjs'
import {plikiReguly} from '../ochrona-9/serwer.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {zbudujPomocnika} from './silnik.mjs'
export function pokaz({argv=[],katalog=null}={}){
  const proba=argv.includes('--bez-sprzetu'),t=argv[argv.indexOf('--tryb')+1],tryb=argv.includes('--tryb')&&['pisze','pisze-glos','rozmowa'].includes(t)?t:'pisze'
  const p=zbudujPomocnika({katalog,atrapaCzytnika:argv.includes('--atrapa-czytnika'),dane:zrodloSyntetyczne({dniWstecz:760})})
  const {pliki}=widok({proba,technika:true});for(const [k,v] of plikiReguly())pliki.set(k,v)
  pliki.set('/technika.html',Buffer.from(pliki.get('/technika.html').toString().replace('<meta name="lab"','<meta name="ochrona9" content="tak"><meta name="lab"')))
  return {...p,tryb,server:serve(p.app,{extra:pliki,index:'/technika.html',tryb,routes:new Map([['/memory',pamiecHttp()]])})}
}
if(import.meta.main){
  delete process.env.ANTHROPIC_API_KEY
  const argv=process.argv.slice(2),{server,tryb}=pokaz({argv})
  server.listen(Number(process.env.WIESLAW_PORT)||0,'127.0.0.1',async()=>{
    const adres='http://127.0.0.1:'+server.address().port;console.log(adres,'| Wiesław, pokaz bez One | symulator, bez kosztów | tryb',tryb,'| pamięć:',adres+'/pamiec.html')
    if(process.platform==='win32'&&argv.includes('--open')){const {spawn}=await import('node:child_process');spawn('explorer.exe',[adres],{stdio:'ignore'}).unref()}
  })
}
