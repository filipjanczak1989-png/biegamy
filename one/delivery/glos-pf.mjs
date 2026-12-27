import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
function modul(nazwa,hash){
 const b=readFileSync(new URL('../../../mobile-ffaa4a8f/one/'+nazwa,import.meta.url))
 if(createHash('sha256').update(b).digest('hex')!==hash)throw Error('Zmieniony adapter głosu')
 return b.toString().replace(/^import .*$/gm,'').replace(/^export /gm,'')
}
function zamontuj({miejsce,pole,rozmowa,signal}){
 const pisz=miejsce.closest('.cz-pisz'),wyslij=pisz?.querySelector(':scope > button')
 if(!wyslij||!pisz.querySelector('.cz-skroty')||signal.aborted)return
 const el=(p,t,v='',c='')=>{const a=document.createElement(t);a.textContent=v;a.className=c;p.append(a);return a}
 const lektor=panelMowy({el,pisz,pole,wyslij,rozmowa})
 miejsce.hidden=true
 let czytaj
 const obs=new MutationObserver(lista=>{
  if(!rozmowa.isConnected||signal.aborted)return
  for(const z of lista)for(const d of z.addedNodes){
   if(d.dataset?.kto==='czlowiek')czytaj=lektor.pytanie()
   if(d.dataset?.kto==='czeslaw'&&czytaj){
    const koniec=czytaj;czytaj=null
    const tresc=Array.from(d.querySelectorAll(':scope > p,:scope > div:not([class]) > p'),p=>p.textContent).join('. ')
    koniec({tresc,pilne:true})
   }
  }
 })
 obs.observe(rozmowa,{childList:true})
 signal.addEventListener('abort',()=>{obs.disconnect();czytaj=null;pisz.querySelector('.wi-audio')?.remove()},{once:true})
}
export function konfiguracja(origin){
 if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))throw Error('Tylko laboratorium lokalne')
 const kod=modul('wymowa.mjs','e9228778b60a1429c26e020f48fe642b29097eb211d8b1b43ab8c2c6e7fea7d3')+'\n'+modul('mowa.mjs','39bea7c5cfa349f64ca5aa93f14df6f0b3881433975d0a7b04ad5ca2a6a2fb5c')
 return `(()=>{if(top!==self||location.origin!==${JSON.stringify(origin)})return
 sessionStorage.setItem('one-uklad','dzien')
 const polskie=s=>s?.getVoices().filter(v=>v.localService===true&&/^pl(-PL)?$/i.test(v.lang))??[]
 ${kod}
 globalThis.BM_GLOS_LOKALNY=Object.freeze({zamontuj:${zamontuj.toString()}})
 })()`
}