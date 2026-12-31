import {DatabaseSync} from 'node:sqlite'
import {copyFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
if(process.argv[2]){
 const d=new DatabaseSync(process.argv[2])
 d.exec('PRAGMA cache_size=16;BEGIN IMMEDIATE;DELETE FROM przyjete_importy;DELETE FROM plan_biegow')
 assert.equal(d.prepare('SELECT count(*) n FROM przyjete_importy').get().n,0)
 process.exit(24)
}
const dir=mkdtempSync(tmpdir()+'/crash24-'),file=dir+'/scratch.sqlite'
function snapshot(){
 const d=new DatabaseSync(file),data={integrity:d.prepare('PRAGMA integrity_check').get().integrity_check}
 for(const name of ['plan_biegow','przyjete_importy']){
  const h=createHash('sha256');let n=0
  for(const row of d.prepare('SELECT * FROM '+name+' ORDER BY rowid').iterate()){h.update(JSON.stringify(row));n++}
  data[name]={n,sha256:h.digest('hex')}
 }
 d.close()
 return data
}
try{
 copyFileSync(process.env.RC24+'/klub.sqlite',file)
 const before=snapshot()
 const r=spawnSync(process.execPath,[fileURLToPath(import.meta.url),file],{stdio:'inherit'})
 assert.equal(r.status,24)
 const after=snapshot()
 assert.deepEqual(after,before)
 writeFileSync('crash.json',JSON.stringify({before,after},null,2))
}finally{rmSync(dir,{recursive:true})}
