import './offline.mjs'
import {writeSync} from 'node:fs'
import {context} from './fixture.mjs'
import {recover} from './one.mjs'
const [root,point]=process.argv.slice(3)
recover(context(root),root+'/copy',root,{at(name){
 if(name===point){
   writeSync(1,name)
   process.kill(process.pid,'SIGKILL')
 }
}})
throw Error('point not reached')
