// Zapis wyników egzaminu RC8-01. Uruchom: node --no-warnings --test one/rc8/raport.mjs, z ETAP=before albo ETAP=after (domyślnie after).
import test from 'node:test'
import {mkdirSync,writeFileSync} from 'node:fs'
import {egzamin} from './egzamin.mjs'
test('egzamin RC8-01',async t=>{
  const etap=process.env.ETAP??'after',wiersze=await egzamin(t),dir=new URL('./wyniki/',import.meta.url)
  mkdirSync(dir,{recursive:true})
  writeFileSync(new URL(etap+'.json',dir),JSON.stringify(wiersze,null,1)+'\n')
  const zle=wiersze.filter(w=>w.bledy.length)
  console.log(etap.toUpperCase()+': wierszy '+wiersze.length+', zgodnych '+(wiersze.length-zle.length)+', niezgodnych '+zle.length)
})
