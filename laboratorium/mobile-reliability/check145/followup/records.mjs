import {readFileSync} from 'node:fs'
import {czytajPrzebieg} from '../../../one/przebieg.mjs'
import assert from 'node:assert/strict'
for(const id of ['F00','F07','F12']){
 const p=czytajPrzebieg(new Uint8Array(readFileSync(process.env.FROZEN+'/'+id+'.fit')),id+'.fit')
 const {probki,stopy}=p.surowe
 const rows=[]
 for(let i=1;i<probki.length;i++){
   const a=probki[i-1],b=probki[i]
   if(b.d<a.d||b.t-a.t>1)rows.push({i,t:[a.t-probki[0].t,b.t-probki[0].t],d:[a.d,b.d],pause:stopy.some(([l,r])=>l<b.t&&r>a.t)})
 }
 console.log(JSON.stringify({id,count:probki.length,session:p.czesci[0].metry,last:probki.at(-1).d,rows}))
 assert.equal(p.czesci[0].metry,3000)
 assert.equal(probki.at(-1).d,3000)
 if(id==='F07')assert.ok(rows.some(x=>x.d[1]<x.d[0]))
 if(id==='F12')assert.ok(rows.some(x=>x.t[1]-x.t[0]===300&&!x.pause))
}
