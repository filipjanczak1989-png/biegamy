import {readFileSync} from 'node:fs'
export const field=[0,1,2,3].flatMap(i=>JSON.parse(readFileSync('gps'+i+'.json'))).sort((a,b)=>a.i-b.i)
