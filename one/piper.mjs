// Usługa lokalna włączana wyłącznie po przygotowaniu zatwierdzonych wag.
export const modele=['pl_PL-darkman-medium','pl_PL-mc_speech-medium']
import {publiczne} from './glos.mjs'
import {wymowa} from './wymowa.mjs'
export {publiczne}
export function adapter(oznaczenia='',pobierz=fetch){
  const lista=modele.filter(v=>oznaczenia.split(',').includes(v))
  let zajety=false
  return async(q,odczyt)=>{
    if(!q||typeof q!=='object')throw Object.assign(Error(),{kod:400})
    if(Object.keys(q).length===0)return lista
    const {model,tekst,wersja}=q
    if(!lista.includes(model)||typeof tekst!=='string'||tekst.length>220||!tekst.trim())throw Object.assign(Error(),{kod:400})
    const typPubliczny=!Object.hasOwn(q,'wersja')&&publiczne.includes(tekst)
    function zgoda(){
      if(typPubliczny)return
      const stan=odczyt()
      if(!stan.zgoda||!stan.dziennik.at(-1)?.mowa||stan.wersja!==wersja||stan.dziennik.at(-1)?.tekst!==tekst)
        throw Object.assign(Error(),{kod:403})
    }
    zgoda()
    if(zajety)return null
    zajety=true
    try{
      const odpowiedz=await pobierz('http://127.0.0.1:5000/synthesize',{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(3500),
        headers:{'Content-Type':'application/json'},body:JSON.stringify({voice:model,text:wymowa(tekst)})
      })
      if(!odpowiedz.ok)return null
      const bloki=[]
      let bajty=0
      for await(const b of odpowiedz.body){
        bajty+=b.length
        if(bajty>2_000_000)return null
        bloki.push(b)
      }
      const wav=Buffer.concat(bloki)
      if(wav.length<44||wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,12)!=='WAVE')return null
      return wav.toString('base64')
    }catch{return null}
    finally{
      zajety=false
      zgoda()
    }
  }
}
