// Laboratory clock, only for the isolated One process
import {readFileSync} from 'node:fs'
const Real=Date
let offset=0
setInterval(()=>{try{offset=Number(readFileSync('/tmp/alive-clock-ms','utf8'))||0}catch{}},100).unref()
globalThis.Date=class extends Real{
 constructor(...args){super(...(args.length?args:[Real.now()+offset]))}
 static now(){return Real.now()+offset}
}
