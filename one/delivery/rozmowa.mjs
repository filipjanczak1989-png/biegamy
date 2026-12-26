import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
export const wersjaM4='3f52addb3e9b0b02897305939e1919c4e208d7ac'
function sprawdzModel(){
 const dir=join(process.env.LOCALAPPDATA,'BiegaMy-Delivery','model-hpl-01032')
 const sha=b=>createHash('sha256').update(b).digest('hex')
 const sumy=readFileSync(join(dir,'SHA256SUMS'))
 if(sha(sumy)!=='1555e44429c8e872596b84d5117a270254ff7c11cae817d9b37793fb45b2c851')throw Error('Zmieniony wykaz MediaPipe')
 for(const linia of sumy.toString().trim().split(/\r?\n/)){
   const [hash,plik]=linia.split('  ')
   if(sha(readFileSync(join(dir,plik)))!==hash)throw Error('Niekompletne MediaPipe')
 }
 return dir
}
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
import {kandydatSha,przegladarka,sprawdz} from './rc2.mjs'
export const wersjaWieslawa='49252d1d0baaf8d8f57d149c9cf146ba3ffc71be'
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
export function rozmowa(profil,test=false,mirror=false){
  const hpl=mirror==='hpl'
  const katalog=hpl?fileURLToPath(new URL('../../../hpl-39f4fd96/',import.meta.url)):mirror?fileURLToPath(new URL('../../../wspolne-'+kandydatSha.slice(0,8)+'/',import.meta.url)):cwd
  const lustro="process.stdin.once('end',()=>process.exit(0));process.stdin.resume();await import('./one/mirror/serwer.mjs')"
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
    await sprawdz(katalog,hpl?wersjaM4:mirror?kandydatSha:wersjaWieslawa)
    const env={...process.env,NODE_OPTIONS:'',NODE_PATH:'',TZ:'Europe/Warsaw'}
    for(const k of Object.keys(env))if(/^BM_/i.test(k))delete env[k]
    if(hpl)env.BM_MODEL=sprawdzModel()
    const node=spawn(process.execPath,['--no-warnings','--input-type=module','-e',mirror?lustro:scena],{env,cwd:katalog,windowsHide:true,stdio:['pipe','pipe','pipe']})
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
          if(mirror?/^http:\/\/127\.0\.0\.1:\d+\/#[0-9a-f-]{36}$/.test(l):/^http:\/\/127\.0\.0\.1:\d+\/$/.test(l)){clearTimeout(timer);ok(l)}
        })
      })
      const w=przegladarka(join(profil,'BiegaMy-Delivery',hpl?'hpl-m4-chrome':mirror?'mirror-m1-chrome':'wieslaw-664a333e-chrome'),test,adres)
      okno=w
      w.chrome.once('close',()=>{if(okno===w)okno=null;node.stdin.end()})
      if(mirror){
        await w.wejscie('mirror')
        if(hpl)await w.czekaj(()=>w.js("document.querySelector('#model')?.dataset.ok==='1'&&document.querySelector('#opis').textContent.includes('20 powt.')&&document.querySelector('#stop').hidden"))
        return w
      }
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