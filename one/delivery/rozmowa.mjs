import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
import {przegladarka,sprawdz} from './rc2.mjs'
export const wersjaWieslawa='062966f3d276c62c2e9082b1a2bdd07fd3183fdc'
const cwd=fileURLToPath(new URL('../../../wieslaw-664a333e/',import.meta.url))
// Ten sam scenariusz co laboratorium.mjs. Zamiast Ctrl+C zakończenie przez EOF własnego procesu.
const scena=`
import test from 'node:test'
import './one/przygotuj.mjs'
import {scena} from './one/odbior-wieslaw/scena.mjs'
test('Laboratorium',async t=>{
  const koniec=new Promise(ok=>process.stdin.once('end',ok))
  process.stdin.resume()
  if(process.exitCode)throw Error('Składniki')
  const {x,api}=await scena(t)
  for(const [rodzaj,wartosc] of [['tryb','swojski'],['humor','umiarkowanie'],['docinki','tak']])
    await api('czeslawPamietaj',{rodzaj,wartosc})
  console.log(x.s.adres()+'/')
  await koniec
})`
export function rozmowa(profil,test=false){
  let proces,okno
  async function zatrzymaj(){
    if(okno)await okno.cdp('Browser.close',{},null).catch(()=>{})
    proces?.stdin.end()
    for(let i=0;proces&&i<300;i++)await wait(100)
    if(proces)throw Error('Trwa zamykanie laboratorium')
  }
  async function otworz(){
    if(okno){await okno.cdp('Page.bringToFront');return okno}
    if(proces||process.versions.node!=='24.12.0')throw Error('Sprawdź laboratorium')
    await sprawdz(cwd,wersjaWieslawa)
    const env={...process.env,NODE_OPTIONS:'',NODE_PATH:'',TZ:'Europe/Warsaw'}
    for(const k of Object.keys(env))if(/^BM_/i.test(k))delete env[k]
    const node=spawn(process.execPath,['--no-warnings','--input-type=module','-e',scena],{env,cwd,windowsHide:true,stdio:['pipe','pipe','pipe']})
    proces=node
    node.stdin.on('error',()=>{})
    node.stderr.resume()
    node.once('close',()=>{
      if(proces!==node)return
      proces=null
      if(okno)void okno.cdp('Browser.close',{},null).catch(()=>{})
      okno=null
    })
    try{
      const adres=await new Promise((ok,fail)=>{
        const timer=setTimeout(()=>fail(Error('Limit startu')),90000)
        const blad=()=>{clearTimeout(timer);fail(Error('Start laboratorium'))}
        node.once('error',blad);node.once('close',blad)
        createInterface({input:node.stdout}).on('line',l=>{
          if(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(l)){clearTimeout(timer);ok(l)}
        })
      })
      const w=przegladarka(join(profil,'BiegaMy-Delivery','wieslaw-664a333e-chrome'),test,adres)
      okno=w
      w.chrome.once('close',()=>{if(okno===w)okno=null;node.stdin.end()})
      await w.wejscie(true)
      if(!await w.js(`(()=>{if(location.href!==${JSON.stringify(adres)})return false
        const b=[...document.querySelectorAll('.konta button')].find(x=>x.textContent.includes('Zawodnik 02'))
        b?.click();return !!b})()`))throw Error('Brak zawodnika')
      await w.czekaj(()=>w.js("!document.querySelector('[inert]')&&[...document.querySelectorAll('button')].some(x=>['Porozmawiaj','Wiesław'].includes(x.textContent.trim()))"))
      await w.js("(()=>{const b=[...document.querySelectorAll('button')];(b.find(x=>x.textContent.trim()==='Porozmawiaj')??b.find(x=>x.textContent.trim()==='Wiesław')).click()})()")
      await w.czekaj(()=>w.js("!document.querySelector('[inert]')&&!!document.querySelector('.cz-pisz textarea:not(:disabled)')"))
      await w.czekaj(()=>w.js("(()=>{const e=document.querySelector('.cz-pisz textarea');e?.focus();return !!e&&document.activeElement===e})()"))
      return w
    }catch(e){await zatrzymaj();throw e}
  }
  return {otworz,zatrzymaj,dziala:()=>!!proces&&!!okno,zajete:()=>!!proces}
}