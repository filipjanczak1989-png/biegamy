import test from 'node:test'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
assert.equal(sha,'ea8fa7f424daedb1ae213eaa5b138ef66a346fa4')
const {tydzien}=await import(resolve('one/zywe/tydzien.mjs'))
const {bazy}=await import(resolve('one/zywe/serwer.mjs'))
test('Po usunięciu konta • oddziel pola od zbieżnych fragmentów',async t=>{
 const katalog=mkdtempSync(join(tmpdir(),'pa301-'))
 t.after(()=>rmSync(katalog,{recursive:true,force:true}))
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2027-01-03T12:00:00+01:00')})
 const w=await tydzien({katalog,ustaw:ms=>t.mock.timers.setTime(ms)})
 const hits=[]
 for(const [name,file] of Object.entries(bazy(katalog))){
  const db=new DatabaseSync(file,{readOnly:true})
  try{
   for(const {name:table} of db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()){
    for(const row of db.prepare('SELECT * FROM "'+table.replaceAll('"','""')+'"').iterate()){
     for(const [key,val] of Object.entries(row)){
      if(typeof val==='object')continue
      const m=String(val).match(/Bartek Dąb|31240|31200/)
      if(m)hits.push({name,table,key,len:String(val).length,matched:m[0],exact:String(val)===m[0],type:typeof val})
     }
    }
   }
  }finally{db.close()}
 }
 const {porownan,roznice,cofniecie,usuniecie,nieprzewidziane}=w
 writeFileSync(process.argv[2],JSON.stringify({sha,porownan,roznice,cofniecie,usuniecie,nieprzewidziane,hits},null,2),{flag:'wx'})
 assert.equal(roznice.length,0);assert.equal(usuniecie.wejscie,401)
 assert.equal(cofniecie.wyciek.length,0)
})
