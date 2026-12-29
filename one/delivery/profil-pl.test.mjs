import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {plikiPL,sprawdzPL} from './profil-pl.mjs'

test('puste katalogi i zerowy plik nie wystarczają',t=>{
  const root=mkdtempSync(join(tmpdir(),'one-pl-'))
  t.after(()=>rmSync(root,{recursive:true}))
  const dll=join(root,'SODA/1.2.13/SODAFiles/SODA.dll')
  const pl=join(root,'SODALanguagePacks/pl-PL/1.3071.0/SODAModels/endtoendmodel/medium-encoder.tflite')
  for(const p of [dll,pl])mkdirSync(dirname(p),{recursive:true})
  assert.equal(plikiPL(root),false)
  writeFileSync(dll,'x');writeFileSync(pl,'')
  assert.equal(plikiPL(root),false)
  writeFileSync(pl,'x')
  assert.equal(plikiPL(root),true)
})

const origin='http://127.0.0.1:12345'
for(const [przed,zgoda,po,ile] of [
  ['downloadable',true,'available',1],['downloadable',false,'downloadable',0],
  ['downloading',true,'downloading',0],['available',true,'available',0],
  ['unavailable',true,'unavailable',0],['wyjatek',true,'error',0],
  ['brak',true,'no-api',0],['nadal',true,'downloadable',1]
])test(przed+' zgoda '+zgoda,async()=>{
  let n=0
  class S {
    constructor(){throw Error('mikrofon')}
    get processLocally(){return true}
    static async available(p){
      assert.deepEqual(p,{langs:['pl-PL'],processLocally:true})
      if(przed==='wyjatek')throw new DOMException('','NotAllowedError')
      if(przed==='nadal')return 'downloadable'
      return n?'available':przed
    }
    static async install(p){assert.equal(p.processLocally,true);n++;return true}
  }
  const window={webkitSpeechRecognition:przed==='brak'?null:S,speechSynthesis:{getVoices:()=>[{localService:true,name:'Adam',lang:'pl-PL'}]}}
  const run=Function('window','top','location','return ('+sprawdzPL.toString()+')')(window,window,new URL(origin))
  assert.equal((await run(origin+'1',true)).pakiet,'origin')
  const a=await run(origin,zgoda)
  assert.equal(a.pakiet,po);assert.equal(n,ile)
  if(przed==='wyjatek')assert.equal(a.blad,'NotAllowedError')
})
import {kontraktGlosu,trybOne} from './profil-pl.mjs'
test('wspólne One obsługuje ciszę bez historycznej nakładki',async()=>{
  const stare={zamontuj(){},stanProby(){}}
  assert.equal(kontraktGlosu(stare),'historyczny')
  assert.equal(kontraktGlosu({...stare,poCiszy(){}}),'nieznany')
  assert.equal(kontraktGlosu({...stare,poCiszy(){},diagnozaPL(){},adapterPL(){}}),'wspolny')
  assert.equal(await trybOne({alpha:{pref:'/test'},cdp:async()=>({exceptionDetails:{}})}),'nieznany')
})
