// Serwer demonstratora „jeden przycisk”. Ten sam pokój, ochrona, budżet i protokół co Let’s Talk; dochodzi tylko widok rozmowy głosowej.
//   node serwer.mjs [--live] [--open] [--proba]
import {readFileSync,mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {serve} from '../lets-talk/server.mjs'
import {lab} from '../lets-talk/lab.mjs'
import {haiku,simulator} from '../lets-talk/model.mjs'
const plik=n=>readFileSync(new URL(n,import.meta.url))
export function widok({proba=false}={}){
  const m=new Map([['/rozmowa.html',Buffer.from(plik('./rozmowa.html').toString().replace('LAB_PROBA',proba?'tak':'nie'))],
    ...['rozmowa.mjs','widok.css','sterownik.mjs','ucho-chrome.mjs','usta-chrome.mjs'].map(n=>['/'+n,plik('./'+n)])])
  if(proba)for(const n of ['proba.mjs','atrapy.mjs'])m.set('/'+n,plik('./'+n))
  return m
}
// Kalkulator Cloud II, jeśli jest w tym drzewie (One 1.4.5 albo gałąź science-of-running). Bez niego liczby daje lokalny rdzeń jak dotąd.
export async function portyKalkulatora(){
  const adres=new URL('../../one/sport-science/jednostki.mjs',import.meta.url)
  if(!existsSync(adres))return {ports:()=>({}),kalkulator:false}
  try{
    const j=await import(adres.href)
    const calc=tekst=>{const w=j.przeliczenie?.(tekst,{port:j.portWzorcowy})??j.odcinek?.(tekst,{port:j.portWzorcowy});return typeof w?.tresc==='string'?{tresc:w.tresc,zrodlo:'kalkulator Cloud II'}:null}
    return {ports:()=>({calc}),kalkulator:true}
  }catch{return {ports:()=>({}),kalkulator:false}}
}
if(import.meta.main){
  const dir=join(process.env.LOCALAPPDATA||homedir(),'.WiechuLab')
  mkdirSync(dir,{recursive:true,mode:0o700})
  const proba=process.argv.includes('--proba'),engine=process.argv.includes('--live')&&!proba?haiku():simulator
  delete process.env.ANTHROPIC_API_KEY
  const {ports,kalkulator}=await portyKalkulatora()
  const app=lab({path:proba?':memory:':join(dir,'synthetic.db'),engine,ports})
  const server=serve(app,{extra:widok({proba}),index:'/rozmowa.html'})
  server.listen(Number(process.env.WIESLAW_PORT)||0,'127.0.0.1',async()=>{
    const address='http://127.0.0.1:'+server.address().port
    console.log(address,engine.model??'symulacja',kalkulator?'kalkulator Cloud II':'liczby z lokalnego rdzenia',proba?'PRÓBA BEZ SPRZĘTU':'')
    if(process.platform==='win32'&&process.argv.includes('--open')){
      const {spawn}=await import('node:child_process')
      spawn('explorer.exe',[address],{stdio:'ignore'}).unref()
    }
  })
}
