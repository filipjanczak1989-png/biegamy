import {readFileSync} from 'node:fs'
const {czytajPrzebieg,przebieg,miary}=await import(process.argv[2]+'/qa/one/przebieg.mjs')
for(const id of ['F00','F07','F12','F15','F16','F17','F18','F20']){
 const f='fixtures/'+id+'.fit'
 const p=przebieg(czytajPrzebieg(readFileSync(f),f))
 console.log(JSON.stringify({id,source:p.dystans,meters:p.metry,maxCad:Math.max(...p.probki.map(x=>x.kad??0)),summary:miary(p),notes:p.uwagi,stops:p.przerwy.length}))
}
