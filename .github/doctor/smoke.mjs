import {inspect} from './assets.mjs'
import {spawn} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import assert from 'node:assert/strict'
import {same} from './verdict.mjs'
const p=JSON.parse(process.argv[2]),dir=mkdtempSync(join(tmpdir(),'Próba One '))
const manifest=join(dir,'wydanie.json')
writeFileSync(manifest,JSON.stringify(p))
const child=spawn(process.execPath,['--no-warnings','one/zywe/start.mjs','--director'],{
 env:{...process.env,BM_DIRECTOR_OPEN:'0',BM_ONE_ALPHA:manifest,BM_ZYWE:join(dir,'studio')},stdio:['pipe','pipe','inherit']})
const closed=once(child,'close')
const deadline=setTimeout(()=>child.kill(),610000)
try{
 let served=false
 for await(const line of createInterface({input:child.stdout})){
  const url=line.match(/^http:\/\/127\.0\.0\.1:\d+\b/)?.[0]
  if(!url)continue
  const get=path=>fetch(url+path,{redirect:'error',signal:AbortSignal.timeout(10000)})
  const data=await (await get('/alpha/release')).json()
  assert.ok(same(data,p)&&data.api===p.api&&data.database?.migration===p.database.migration,'Niezgodny serwer')
  const home=await get('/')
  assert.equal(home.status,200)
  const html=await home.text()
  for(const s of ['data-sha="'+p.sha+'"','data-sequence="'+p.sequence+'"','content="'+p.version+'"','data-build="'+data.build+'"'])assert.ok(html.includes(s),s)
  console.log('Sprawdzono SHA256 i wejścia',await inspect(p,data,html,get))
  console.log('RD_REF '+JSON.stringify({sha:p.sha,version:p.version,sequence:p.sequence,api:p.api,build:data.build,files:data.files}))
  console.log('HTTP 200 · klient i serwer',data.version,data.sequence,data.sha,data.build)
  served=true
  break
 }
 assert.ok(served,'Brak odpowiedzi laboratorium')
}finally{
 child.stdin.end()
 const [code]=await closed
 clearTimeout(deadline)
 rmSync(dir,{recursive:true,force:true})
 assert.equal(code,0)
}
