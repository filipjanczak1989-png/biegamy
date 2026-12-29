import {compare} from './balance4.mjs'
import assert from 'node:assert/strict'
export function periods(rows){
 const out={total:0,day:{},week:{},month:{},year:{}}
 for(const [,d,,m] of rows){
  assert.match(d,/^\d{4}-\d\d-\d\d$/)
  const date=new Date(d+'T00:00Z')
  assert.equal(date.toISOString().slice(0,10),d)
  assert.ok(Number.isSafeInteger(m)&&m>0)
  date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7)
  const monday=date.toISOString().slice(0,10)
  for(const [span,key] of Object.entries({day:d,week:monday,month:d.slice(0,7),year:d.slice(0,4)}))out[span][key]=(out[span][key]??0)+m
  out.total+=m
 }
 return out
}
export function reconcile(expected,actual,detail=true){
 const a=periods(expected),b=periods(actual)
 const differences=[]
 for(const key of ['day','week','month','year']){
  for(const k of new Set([...Object.keys(a[key]),...Object.keys(b[key])])){
   const delta=(b[key][k]??0)-(a[key][k]??0)
   if(delta)differences.push([key,k,delta])
  }
 }
 const mismatch=detail?compare(expected,actual):[]
 const delta=b.total-a.total
 return {total:b.total,delta,differences,mismatch,falseMatch:delta===0&&!!(differences.length||mismatch.length)}
}
