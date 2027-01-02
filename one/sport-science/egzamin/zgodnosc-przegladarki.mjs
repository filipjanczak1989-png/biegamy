// Ten sam plik FIT policzony w Node i w Chromium ma dać identyczny raport, co do bitu: node egzamin/zgodnosc-przegladarki.mjs <katalog one> [spowolnienie procesora]
// Moduły bierze z działającego serwera One, czyli te, które dostaje telefon. Po wczytaniu modułów strona jest odcięta od sieci.
import {spawn} from 'node:child_process'
import {createRequire} from 'node:module'
import {createInterface} from 'node:readline'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {PRZYKLADY,zbuduj} from '../przyklady-biegu.mjs'
const ONE=resolve(process.argv[2]??'.'),SPOWOLNIENIE=+(process.argv[3]??6),z=n=>import(pathToFileURL(join(ONE,n))),{doFit}=await z('swiat-przebieg.mjs'),{czytajPrzebieg,przebieg}=await z('przebieg.mjs'),{calaAnaliza}=await z('sport-science/calosc-biegu.mjs'),{odpowiedzBiegu}=await z('sport-science/odpowiedzi-biegu.mjs')
const {PYTANIA_FILIPA}=await import('./pytania-filipa.mjs'),{chromium}=createRequire(import.meta.url)('playwright')
const g=d=>150+60*Math.sin(d/2500),DLUGIE={'5 km':[{m:5000,tempo:330}],'10 km':[{m:10000,tempo:330}],maraton:[{m:42195,tempo:340}],'100 km':[{m:50000,tempo:400},{postoj:600},{m:50000,tempo:450}],'zapis 24 h':[{m:60000,tempo:480},{postoj:3600},{m:50000,tempo:600},{postoj:3600},{m:40000,tempo:660}]}
const pliki=[...PRZYKLADY.map(x=>[x.id,doFit(zbuduj(x.kroki,x.opcje))]),...Object.entries(DLUGIE).map(([n,k])=>[n,doFit(zbuduj(k,{profil:g}))])]
const wpis=p=>({dostawca:'fit',id:'x',wersja:1,utc:p.utc,dzien:'2026-10-03',grupa:'bieg',metry:Math.round(p.metry),czas:Math.round(p.czas),rodzaj:null})
const licz=(bajty,M)=>{const p=M.przebieg(M.czytajPrzebieg(bajty,'x.fit'),0),t=performance.now(),a=M.calaAnaliza({wpis:M.wpis(p),przebieg:p}),ms=performance.now()-t,odp=M.pytania.map(q=>M.odpowiedzBiegu({...a,pytanie:q,zgody:{zdrowie:true}})?.tresc??null);return {json:JSON.stringify({a,odp}),ms,probek:p.probki.length}}
const s=spawn(process.execPath,['--no-warnings','proba-serwer.mjs','--beta'],{cwd:join(ONE,'convergence'),stdio:['pipe','pipe','inherit']}),url=(await createInterface({input:s.stdout})[Symbol.asyncIterator]().next()).value.trim(),b=await chromium.launch()
try{
  const k=await b.newContext(),p=await k.newPage();await p.goto(url)
  await p.evaluate(async pytania=>{const [a,c,o]=await Promise.all([import('/przebieg.mjs'),import('/sport-science/calosc-biegu.mjs'),import('/sport-science/odpowiedzi-biegu.mjs')]);window.M={...a,...c,...o,pytania}},PYTANIA_FILIPA)
  await p.evaluate('window.M.wpis='+wpis+';window.licz='+licz+';null')
  await k.setOffline(true)
  const cdp=await k.newCDPSession(p),M={czytajPrzebieg,przebieg,calaAnaliza,odpowiedzBiegu,pytania:PYTANIA_FILIPA,wpis},wPrzegladarce=f=>p.evaluate(x=>window.licz(Uint8Array.from(atob(x),c=>c.charCodeAt(0)),window.M),Buffer.from(f).toString('base64'))
  let zgodne=0;for(const [n,f] of pliki){const w=await wPrzegladarce(f),t=licz(new Uint8Array(f),M);assert.equal(w.json,t.json,n);zgodne++}
  console.log('identyczne raporty i odpowiedzi: '+zgodne+' z '+pliki.length+', bez sieci')
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:SPOWOLNIENIE})
  for(const [n,f] of pliki.slice(-5)){const l=[];for(let i=0;i<3;i++)l.push(await wPrzegladarce(f));console.log(n+': '+l[0].probek+' próbek, '+Math.round(l.map(x=>x.ms).sort((a,b)=>a-b)[1])+' ms przy procesorze spowolnionym '+SPOWOLNIENIE+' razy')}
}finally{await b.close();s.kill()}
