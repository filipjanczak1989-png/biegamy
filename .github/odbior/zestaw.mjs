// zestaw.mjs <drzewo> <numer zestawu> <plik logu>: jeden zestaw celowych błędów z listy MUTACJE badanego kodu, oceniony tą samą regułą co w kandydat.mjs.
import {spawnSync} from 'node:child_process'
import {closeSync,openSync,readFileSync} from 'node:fs'
const [,,drzewo,nr,plik]=process.argv,{MUTACJE,ocen}=await import(drzewo+'/one/convergence/kandydat.mjs')
const b=MUTACJE[nr]
if(!b)throw Error('Nie ma zestawu '+nr)
const start=Date.now(),fd=openSync(plik,'w'),r=spawnSync(b.polecenie[0],b.polecenie.slice(1),{cwd:drzewo,stdio:['ignore',fd,fd]})
closeSync(fd)
const log=readFileSync(plik,'utf8'),o=ocen(b,{status:r.status,signal:r.signal,error:r.error,stdout:log,stderr:''})
for(const w of log.split('\n'))if(/PRZEŻYŁA|NIEROZSTRZYGNIĘTA|Niewykryte|nie dotyczy|Error/.test(w))console.log(w.slice(0,400))
console.log(log.split('\n').slice(-15).join('\n').slice(-3000))
console.log('\n'+(o.ok?'ZALICZONY ':'NIEZALICZONY ')+b.nazwa+' · '+o.wynik+(o.powod?' · '+o.powod:'')+' · '+Math.round((Date.now()-start)/1000)+' s')
process.exitCode=o.ok?0:1
