import {writeFileSync} from 'node:fs'
import {swiatPrzebiegu,doFit,doGpx,doTcx} from './swiat-przebieg.mjs'
const run=swiatPrzebiegu([{s:900,v:3},{s:60,stop:true},{s:900,v:3.4}])
for(const [type,fn] of Object.entries({fit:doFit,gpx:doGpx,tcx:doTcx})){
  writeFileSync(process.argv[2]+'/sample.'+type,fn(run),{flag:'wx'})
}
