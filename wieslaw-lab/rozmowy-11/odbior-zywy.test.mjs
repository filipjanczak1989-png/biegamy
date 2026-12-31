import test from 'node:test'
import assert from 'node:assert/strict'
import {warunki,odbior} from './odbior-zywy.mjs'
test('odbiór żywy jest wyłączony, dopóki nie ma kompletu warunków, a limit nie przekracza 2 USD',()=>{
  const e={WIESLAW_LAB_PLATNE:'tak-place',ANTHROPIC_API_KEY:'x'};assert.equal(warunki([],{}).zywy,false);assert.equal(warunki(['--zaplac'],e).zywy,false);assert.equal(warunki(['--zaplac','--limit','5'],e).zywy,false)
  assert.equal(warunki(['--zaplac','--limit','0.2'],{...e,WIESLAW_LAB_PLATNE:''}).zywy,false);assert.equal(warunki(['--zaplac','--limit','0.2'],e).zywy,true)
})
test('limit dolarowy przerywa odbiór przed przekroczeniem',async()=>{
  let n=0;const o=await odbior({zywy:true,limit:.004,rozmowy:['r001','r002','r003'],silnik:{model:'claude-haiku-5-5',live:true,ask:async()=>{n++;return {text:'Aha.',cost:.0005}}}})
  assert.equal(o.stop,'limit');assert.ok(o.wydaneUSD<=.004,String(o.wydaneUSD));assert.ok(n>0)
})
