import assert from 'node:assert/strict'
export function audit(expected,rows){
 const ids=new Map(expected.map(r=>[r.id,r]))
 assert.equal(ids.size,expected.length)
 const seen=new Set(),duplicates=[],unexpected=[],partial=[]
 const total=xs=>xs.reduce((a,r)=>a+(Number.isSafeInteger(r.metry)?r.metry:0),0)
 for(const r of rows){
  if(seen.has(r.id))duplicates.push(r.id)
  seen.add(r.id)
  const want=ids.get(r.id)
  if(!want){unexpected.push(r.id);continue}
  for(const [field,value] of Object.entries({...want,dostawca:'telefon',zrodlo:'gps'}))
   if(r[field]!==value)partial.push([r.id,field])
 }
 const missing=[...ids.keys()].filter(k=>!seen.has(k))
 const diff=total(rows)-total(expected)
 return {ok:!diff&&!missing.length&&!duplicates.length&&!unexpected.length&&!partial.length,count:rows.length,meters:total(rows),diff,missing,duplicates,unexpected,partial}
}
