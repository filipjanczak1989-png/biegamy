import {readdirSync,statSync} from 'node:fs'
import {join} from 'node:path'

// Same foldery powstają także podczas nieudanego pobierania.
// Obecność plików pozwala ponowić rejestrację, nie potwierdza gotowości.
export function plikiPL(root){
  function ma(dir,...plik){
    try{
      return readdirSync(dir,{withFileTypes:true}).some(v=>{
        if(!v.isDirectory()||!/^\d+(\.\d+)+$/.test(v.name))return false
        const s=statSync(join(dir,v.name,...plik),{throwIfNoEntry:false})
        return s?.isFile()&&s.size>0
      })
    }catch{return false}
  }
  return ma(join(root,'SODA'),'SODAFiles','SODA.dll')&&
    ma(join(root,'SODALanguagePacks','pl-PL'),'SODAModels','endtoendmodel','medium-encoder.tflite')
}

export async function sprawdzPL(origin,ponow){
  if(location.origin!==origin||location.hostname!=='127.0.0.1'||window!==top)return {pakiet:'origin'}
  const S=window.SpeechRecognition||window.webkitSpeechRecognition
  const p={langs:['pl-PL'],processLocally:true}
  const a={pakiet:'unknown'}
  const limit=async(f,ms)=>{
    let t
    try{return await Promise.race([f(),new Promise(r=>{t=setTimeout(()=>r('timeout'),ms)})])}
    finally{clearTimeout(t)}
  }
  try{
    if(!S?.available||!('processLocally' in S.prototype))a.pakiet='no-api'
    else{
      a.przed=a.pakiet=await limit(()=>S.available(p),4000)
      if(ponow&&a.przed==='downloadable'&&S.install){
        a.rejestracja=await limit(()=>S.install(p),12000)
        a.pakiet=await limit(()=>S.available(p),4000)
      }
    }
  }catch(e){a.blad=e.name;a.pakiet='error'}
  const glosy=()=>window.speechSynthesis?.getVoices().filter(v=>v.localService&&/^pl(-PL)?$/i.test(v.lang))??[]
  for(let i=0;i<20&&!glosy().length;i++)await new Promise(r=>setTimeout(r,150))
  return {...a,pl:!!glosy().length,adam:glosy().some(v=>/Adam/i.test(v.name))}
}

export async function stanPL(w,adres,katalog,zgoda=false){
  const ponow=zgoda===true&&plikiPL(katalog)
  const expression='('+sprawdzPL.toString()+')('+JSON.stringify(new URL(adres).origin)+','+ponow+')'
  const r=await w.cdp('Runtime.evaluate',{awaitPromise:true,userGesture:ponow,returnByValue:true,expression})
  return r.result?.value??{pakiet:'error',pl:false}
}

export function kontraktGlosu(m){
  const pola=['adapterPL','diagnozaPL','poCiszy']
  if(typeof m?.zamontuj!=='function'||typeof m.stanProby!=='function')return 'nieznany'
  const obecne=pola.filter(k=>typeof m[k]==='function').length
  return obecne===3?'wspolny':obecne===0?'historyczny':'nieznany'
}

export async function trybOne(w){
  const plik=w.alpha.pref+'/mowa.mjs'
  const expression='import('+JSON.stringify(plik)+').then('+kontraktGlosu.toString()+')'
  const r=await w.cdp('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression})
  if(r.exceptionDetails||!['wspolny','historyczny'].includes(r.result?.value))return 'nieznany'
  return r.result.value
}
