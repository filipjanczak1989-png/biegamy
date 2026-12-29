import test from 'node:test'
import assert from 'node:assert/strict'
import {skos} from './panel.mjs'

test('tabela • nachylenie obu znaków i brak separatorów',()=>{
 const w=540,h=280,d=new Uint8ClampedArray(4*w*h)
 for(const m of [0.02,-0.032,0]){
  d.fill(255)
  assert.equal(skos(d,w,h),0)
  for(const y of [55,117,185,246])for(let x=28;x<w-28;x++)
    d[4*((y+Math.round((x-w/2)*m))*w+x)]=90
  assert.ok(Math.abs(skos(d,w,h)-m)<.003)
 }
})
