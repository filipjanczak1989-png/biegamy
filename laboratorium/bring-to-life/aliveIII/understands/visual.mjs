// Adapt only the visual side of Cloud III's lab notifications. No audio APIs.
import {articulation} from './expression.mjs'
import {ucho} from './proba.mjs'
import {ustaAtrapa} from './atrapy.mjs'
export {ucho}
const clock={za(ms,fn){const t=setTimeout(fn,ms);return()=>clearTimeout(t)}}
const output=ustaAtrapa({zegar:clock,msNaZnak:55})
const root=document.body
const lips=articulation(root)
let owner,timer
function clear(){
 clearTimeout(timer)
 owner=null
 lips.stop()
 delete root.dataset.voicing
}
export const face={stop:clear}
export const usta={...output,glosy:()=>['Symulacja'],nazwa:()=> 'Symulacja',
 mow(text,events){
  clear()
  const key=owner={}
  const stop=()=>{if(owner===key)clear()}
  const words=text.split(/\s+/)
  let i=0
  function pulse(){
   if(owner!==key||!output.mowi()||document.hidden||root.hasAttribute('data-stop')||root.hasAttribute('data-static')||root.hasAttribute('data-outside')||root.dataset.ochrona==='tak')return
   const word=words[i++]
   if(!word)return
   const ms=55*(word.length+1)
   const gap=/[.!?…]$/.test(word)?135:/[,;:]$/.test(word)?75:0
   lips.word(word.length,(92+word.length*37)/Math.max(145,ms-gap))
   timer=setTimeout(pulse,ms)
  }
  const task=output.mow(text,{
   naStart(){if(owner!==key)return
    events.naStart?.()
    if(owner!==key)return
    root.dataset.voicing='yes'
    pulse()
   },
   naKoniec(){stop();events.naKoniec()},
   naBlad(e){stop();events.naBlad(e)}
  })
  return {przerwij(){stop();task.przerwij()}}
 }}
