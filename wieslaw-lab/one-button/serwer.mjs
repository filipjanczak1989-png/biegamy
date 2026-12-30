// Serwer demonstratora „jeden przycisk”. Ten sam pokój, ochrona, budżet i protokół co Let’s Talk; dochodzi tylko widok rozmowy głosowej.
//   node serwer.mjs [--live] [--open] [--proba]
import {readFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {serve} from '../lets-talk/server.mjs'
import {lab} from '../lets-talk/lab.mjs'
import {haiku,simulator} from '../lets-talk/model.mjs'
import {przeliczenie,odcinek,portWzorcowy,KONTRAKT_JEDNOSTEK} from '../zamrozone-1.4.5/one/sport-science/jednostki.mjs'
import {czytnikDemonstratora} from './czytnik.mjs'
const plik=n=>readFileSync(new URL(n,import.meta.url))
export function widok({proba=false}={}){
  const m=new Map([['/rozmowa.html',Buffer.from(plik('./rozmowa.html').toString().replace('LAB_PROBA',proba?'tak':'nie'))],
    ...['rozmowa.mjs','widok.css','sterownik.mjs','ucho-chrome.mjs','usta-chrome.mjs'].map(n=>['/'+n,plik('./'+n)])])
  if(proba)for(const n of ['proba.mjs','atrapy.mjs'])m.set('/'+n,plik('./'+n))
  return m
}
// Kalkulator Cloud II z zamrożonego One 1.4.5 (kopia tylko do odczytu w zamrozone-1.4.5, kontrakt biegamy-jednostki-odcinka-v1).
// Do rozmowy trafia wyłącznie gotowe zdanie z wyniku „policzone”. Dopytania i odmowy kalkulatora zostają przy dotychczasowym rdzeniu.
export function portyKalkulatora(){
  const calc=tekst=>{
    for(const licz of [przeliczenie,odcinek]){
      const w=licz(tekst,{port:portWzorcowy})
      if(w?.kontrakt===KONTRAKT_JEDNOSTEK&&w.stan==='policzone'&&typeof w.zdanie==='string')return {tresc:w.zdanie,zrodlo:'kalkulator Cloud II (One 1.4.5)'}
    }
    return null
  }
  return {ports:()=>({calc}),kalkulator:true}
}
if(import.meta.main){
  const dir=join(process.env.LOCALAPPDATA||homedir(),'.WiechuLab')
  mkdirSync(dir,{recursive:true,mode:0o700})
  const proba=process.argv.includes('--proba'),live=process.argv.includes('--live')&&!proba,engine=live?haiku():simulator
  // Drugi czytnik tylko na wyraźne życzenie i tylko w trybie LIVE. Ma własną księgę i własny limit, osobno od rozmowy.
  const czytnik=live&&process.argv.includes('--czytnik')?czytnikDemonstratora({klucz:process.env.ANTHROPIC_API_KEY,ksiega:join(dir,'czytnik-ksiega.json')}):null
  delete process.env.ANTHROPIC_API_KEY
  const {ports,kalkulator}=portyKalkulatora()
  const app=lab({path:proba?':memory:':join(dir,'synthetic.db'),engine,ports,host:czytnik?{secondReader:czytnik.secondReader}:null})
  const server=serve(app,{extra:widok({proba}),index:'/rozmowa.html'})
  server.listen(Number(process.env.WIESLAW_PORT)||0,'127.0.0.1',async()=>{
    const address='http://127.0.0.1:'+server.address().port
    console.log(address,engine.model??'symulacja',kalkulator?'kalkulator Cloud II':'liczby z lokalnego rdzenia',czytnik?'drugi czytnik włączony':'drugi czytnik wyłączony',proba?'PRÓBA BEZ SPRZĘTU':'')
    if(process.platform==='win32'&&process.argv.includes('--open')){
      const {spawn}=await import('node:child_process')
      spawn('explorer.exe',[address],{stdio:'ignore'}).unref()
    }
  })
}
