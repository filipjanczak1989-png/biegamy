// Jedynie własny katalog tymczasowy i losowy port pętli zwrotnej.
import fs from 'node:fs'
import {join} from 'node:path'
import os from 'node:os'
import net from 'node:net'
import {spawnSync} from 'node:child_process'
import {once} from 'node:events'
const results={}
const probe=async(name,fn)=>{
 try{results[name]=await fn()?'PASS':'FAIL'}catch(e){results[name]='INFRA ERROR '+(e.code||'')}
}
const dir=fs.mkdtempSync(join(os.tmpdir(),'BiegaMy • próba ąę '))
try{
 for(const n of [1,13]){
  await probe('Ścieżka • '+n,()=>{
   const folder=join(dir,...Array(n).fill('Zażółć gęślą jaźń 12345'))
   fs.mkdirSync(folder,{recursive:true})
   const path=join(folder,'Wznowienie.txt')
   fs.writeFileSync(path,'żółć\r\nOne\n')
   return fs.readFileSync(path,'utf8').split(/\r?\n/).join('.')==='żółć.One.'
  })
 }
 await probe('Nieistniejący katalog',()=>{
  try{fs.accessSync(join(dir,'brak'));return false}catch(e){return e.code==='ENOENT'}
 })
 const host='127.0.0.1',a=net.createServer(),b=net.createServer()
 try{
  a.listen(0,host)
  await once(a,'listening')
  const port=a.address().port
  await probe('Zajęty port',async()=>{
   try{b.listen(port,host);await once(b,'listening');return false}catch(e){return e.code==='EADDRINUSE'}
  })
  a.close()
  await once(a,'close')
  await probe('Ponowne związanie portu',async()=>{b.listen(port,host);await once(b,'listening');return true})
 }finally{if(a.listening)a.close();if(b.listening)b.close()}
 const {bavail,bsize}=fs.statfsSync(dir)
 for(const program of [process.platform==='win32'?'python':'python3',process.env.BM_CHROMIUM||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'google-chrome')]){
  // Na Windows wyłącznie odczyt pliku Chrome, bez uruchamiania profilu.
  await probe(program.endsWith('.exe')?'Plik Chrome':program,()=>program.endsWith('.exe')?fs.existsSync(program):spawnSync(program,['--version'],{timeout:5000,windowsHide:true}).status===0)
 }
 console.log(JSON.stringify({os:process.platform,host:process.env.GITHUB_ACTIONS?'GitHub Actions':'lokalny, fizyczność niepotwierdzona',
 node:process.version,freeMiB:Math.floor(os.freemem()/1048576),diskMiB:Math.floor(bavail*bsize/1048576),results},null,2))
 if(Object.values(results).some(x=>x!=='PASS'))process.exitCode=1
}finally{fs.rmSync(dir,{recursive:true,force:true})}
