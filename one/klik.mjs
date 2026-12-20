import {adres as adresSerwera} from './port.mjs'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import {wymagajNode} from './srodowisko.mjs'
wymagajNode()
const chrome=['ProgramFiles','ProgramFiles(x86)','LOCALAPPDATA'].map(k=>process.env[k]).filter(Boolean)
  .map(k=>join(k,'Google','Chrome','Application','chrome.exe')).find(p=>existsSync(p))
await import('./przygotuj.mjs')
if(!process.exitCode){
  const {http}=await import('./wznow.mjs')
  function otworz(){
    const adres=adresSerwera(http)
    const recznie=()=>console.log('Otwórz w przeglądarce '+adres)
    if(!chrome)return recznie()
    const proces=spawn(chrome,[adres],{detached:true,stdio:'ignore'})
    proces.on('error',recznie)
    proces.unref()
  }
  if(http.listening)otworz()
  else http.once('listening',otworz)
}
