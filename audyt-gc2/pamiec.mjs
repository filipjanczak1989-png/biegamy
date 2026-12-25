import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import test from 'node:test'
test('stara baza, aktualizacja, powrót i kontrola izolacji',async t=>{
 const [old,next]=process.argv.slice(2)
 const tmp=mkdtempSync(resolve(tmpdir(),'imie-'))
 t.after(()=>rmSync(tmp,{recursive:true,force:true}))
 const k={org:'A',konto:'qa'},obcy={...k,org:'B'},rola='asystent'
 let expected,pref,now=1798000000000
 for(const [i,dir] of [old,next,old,next].entries()){
  const m=name=>import(pathToFileURL(resolve(dir,'one/czeslaw/'+name+'.mjs')))
  const db=new DatabaseSync(resolve(tmp,'dane.sqlite'))
  try{
   const options={zegar:()=>now++}
   const r=(await m('pamiec')).pamiec(db,options),p=(await m('preferencje')).preferencje(db,options)
   if(!i){
    r.dopisz(k,rola,'czlowiek','Czesław, pamiętasz mój plan?')
    r.dopisz(k,rola,'czeslaw','Jestem Czesław.','lokalne')
    p.zapisz(k,'dni','wtorek, czwartek')
   }else{
    assert.deepEqual(r.kopia(k.konto),expected)
    assert.deepEqual(p.kopia(k.konto),pref)
    if(i===1)r.dopisz(k,rola,'czeslaw','Jestem Wiesław.','lokalne')
   }
   assert.deepEqual(r.historia(obcy,rola),[])
   assert.deepEqual(r.historia(k,'trener'),[])
   assert.deepEqual(p.lista(obcy),[])
   assert.equal(p.aktualne(k).dni,'wtorek, czwartek')
   expected=r.kopia(k.konto);pref=p.kopia(k.konto)
   console.log(execFileSync('git',['rev-parse','HEAD'],{cwd:dir,encoding:'utf8'}).trim(),expected.map(w=>w.tekst),p.aktualne(k))
  }finally{db.close()}
 }
})
