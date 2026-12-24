import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const {rozstrzygnijKolizje:decide}=await import(pathToFileURL(process.cwd()+'/supabase/functions/_shared/kolizja-importu.mjs'))
const row={id:'M',source:'manual',external_source:'app',external_id:'form',training_type:'Spokojny',distance_km:5,duration:'30:00',logged_at:'2026-12-22T11:00:00Z',created_at:'2026-12-22T06:31:00Z'}
const morning={start:'2026-12-22T06:00:00Z',duration:'30:00',distance_km:5,isRun:true}
const evening={...morning,start:'2026-12-22T18:00:00Z'}
test('poranny wpis pasuje do porannego biegu',()=>assert.equal(decide(morning,[row]).cel,'M'))
test('wieczorny powinien wejść osobno',()=>assert.equal(decide(evening,[row]).akcja,'wstaw'))
test('wieczorny bieg nie może zablokować późniejszego dopasowania porannego',()=>{
 const watch={...row,source:'intervals',external_source:'intervals',external_id:'PM',id:'W',logged_at:evening.start,created_at:'2026-12-22T18:32:00Z'}
 const result=decide(morning,[row,watch])
 console.log(result)
 assert.deepEqual(result,{akcja:'wzbogac',cel:'M',powod:'jednoznaczna'})
})
