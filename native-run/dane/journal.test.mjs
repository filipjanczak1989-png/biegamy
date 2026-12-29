import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,openSync,closeSync,fsyncSync,writeSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {odczytaj,wiersz} from '../kontrakt/zdarzenia.mjs'
import {przebieg} from '../kontrakt/wektory.mjs'
const start={...przebieg().zdarzenia[0],rodzaj:'Bieg próbny',wlasciciel:'NR02_PRIVATE',plan:{id:'NR02_PLAN',wersja:1,odcinki:[{rodzaj:'bieg',metry:10000}]}}
const session=[start,...[
 ['polozenie',1000,{lat:0.01234567,lon:-0.07654321,dokl:4}],
 ['takt',2000],['pauza',3000],['wznow',5000],
 ['przerwa',8000,{od:5000,do:8000,powod:'proces',zegar:'monotoniczny'}],
 ['przerwa',12000,{od:8000,do:12000,powod:'restart',zegar:'utc'}],
 ['zakoncz',13000,{utc:start.utc-3600000}],['wycofaj',14000,{utc:start.utc+14000}]
].map(([typ,t,data],i)=>({v:1,sesja:start.sesja,nr:i+2,t,typ,...data}))]
const lines=session.map(wiersz),bytes=Buffer.from(lines.join(''))
const offsets=[0]
for(const row of lines)offsets.push(offsets.at(-1)+Buffer.byteLength(row))
test('Ucięcie po każdym bajcie, także w środku znaku UTF-8 i CRC',()=>{
 for(let i=0;i<=bytes.length;i++){
  const n=offsets.findLastIndex(x=>x<=i)
  const r=odczytaj(bytes.subarray(0,i).toString('utf8'))
  assert.equal(r.zdarzenia.length,n)
  assert.ok(JSON.stringify(r.zdarzenia)===JSON.stringify(session.slice(0,n)),'zmieniona treść')
  assert.equal(r.uciety,i!==offsets[n])
  assert.equal(r.uszkodzony,null)
 }
 console.log('granice',bytes.length+1)
})
test('Uszkodzenie każdego niekońcowego wiersza, powtórzenie i luka',()=>{
 for(let i=0;i<lines.length-1;i++){
  const b=Buffer.from(bytes)
  b[offsets[i]+10]^=1
  const r=odczytaj(b.toString())
  assert.equal(r.uszkodzony,i+1)
  assert.equal(r.zdarzenia.length,i)
 }
 for(const change of [lines.toSpliced(2,0,lines[1]),lines.toSpliced(2,1)])assert.equal(odczytaj(change.join('')).uszkodzony,3)
})
test('Zegar ścienny cofnięty nie zmienia t. Przerwa po restarcie i po procesie',()=>{
 const r=odczytaj(bytes.toString())
 assert.equal(r.zdarzenia[7].t,13000)
 assert.equal(r.zdarzenia[8].typ,'wycofaj')
 for(const e of [{...session[6],od:7000},{...session[6],zegar:'monotoniczny'},{...session[6],t:7000},{...session[6],v:2},{...session[6],obce:1}]){
  assert.equal(odczytaj(lines.with(6,wiersz(e)).join('')).uszkodzony,7)
 }
})
test('Pełny nośnik Linux · błąd zapisu nie jest potwierdzeniem', {skip:process.platform!=='linux'},()=>{
 const fd=openSync('/dev/full','r+')
 let ack=false
 try{
  assert.throws(()=>{writeSync(fd,bytes);fsyncSync(fd);ack=true},{code:'ENOSPC'})
  assert.equal(ack,false)
 }finally{closeSync(fd)}
})
test('Dwa procesy startujące równocześnie, jedna wyłączna rezerwacja pliku',async()=>{
 const folder=mkdtempSync(join(tmpdir(),'nr02-writer-')),file=join(folder,'audit')
 try{
  const workers=Array.from({length:2},()=>{
   const p=spawn(process.execPath,['-e',`
    const fs=require('node:fs')
    process.stdin.once('data',chunk=>{
     try{
      const f=fs.openSync(process.argv[1],'wx',0o600)
      if(fs.writeSync(f,chunk)!==chunk.length)process.exit(3)
      fs.fsyncSync(f);fs.closeSync(f);process.exit(0)
     }catch(e){process.exit(e.code==='EEXIST'?2:1)}
    })
    console.log('ready')
   `,file])
   return {p,ready:once(createInterface({input:p.stdout}),'line'),end:once(p,'exit')}
  })
  await Promise.all(workers.map(w=>w.ready))
  for(const w of workers)w.p.stdin.end(lines[0])
  assert.deepEqual((await Promise.all(workers.map(w=>w.end))).map(r=>r[0]).sort(),[0,2])
  assert.equal(odczytaj(readFileSync(file,'utf8')).zdarzenia.length,1)
 }finally{rmSync(folder,{force:true,recursive:true})}
})
test('Odczyt dziennika v1 po zmianie wersji aplikacji, nieznane pole zatrzymuje prefiks',()=>{
 const old=wiersz({...start,aplikacja:'1.0'})
 const original=old+lines.slice(1).join('')
 assert.equal(odczytaj(original).zdarzenia[0].aplikacja,'1.0')
 const unknown=old+wiersz({...session[1],nowe:1})+lines[2]
 const r=odczytaj(unknown)
 assert.equal(r.uszkodzony,2)
 assert.equal(r.zdarzenia.length,1)
})
test('Model utraty nieutrwalonego ogona do pięciu sekund, zachowany poprzedni trwały prefiks',()=>{
 // Model utraty wszystkich bajtów od ostatniego potwierdzonego fsync.
 const durable=lines.slice(0,5).join('')
 for(const ms of [1,4999,5000]){
  const event={...session[2],nr:6,t:5000+ms}
  const volatile=durable+wiersz(event)
  assert.equal(odczytaj(volatile).zdarzenia.length,6)
  const restored=odczytaj(durable).zdarzenia
  assert.equal(restored.length,5)
  assert.equal(event.t-restored.at(-1).t,ms)
 }
})
