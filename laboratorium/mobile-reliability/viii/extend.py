from pathlib import Path
import os
base=Path(os.environ['d'])/'qa/laboratorium/mobile-reliability'
s=(base/'vii/health.mjs').read_text()
s=s.replace("Object.entries(cases)","Object.entries(cases).filter(([l])=>POZIOMY[l]==='blokada')")
s=s[:s.index('for(const phase')] + "for(const phase of ['create','switch','flight','lost','ack']){\n"+s[s.index(' test([level'):]
s=s.replace(' record([level',""" const hold=state.wstrzymany
 let retry={}
 if(phase==='create'){
   const resume=odcisk=>s.post('zegarek',{typ:'planWznow',odcisk},p)
   retry.active=(await resume('0'.repeat(64))).s
   await s.ok('czeslawWyjasnij',{nr:after,powod:'pomylka',potwierdzam:true},p)
   await z.tick(61)
   const review=(await z.state()).wstrzymany
   retry.before=events()
   retry.bad=(await resume('0'.repeat(64))).s
   retry.review=review?.biegi
   retry.valid=(await resume(review?.odcisk)).s
   await z.tick(61)
   retry.final=events()
 }
 record([level""").replace('policy:POZIOMY[level]','retry,held:hold?.trwa,warnings:hold?.wyslane,policy:POZIOMY[level]').replace('assert.equal(after,alarm)',"""assert.equal(after,alarm)
 assert.equal(hold?.trwa,true)
 assert.equal(hold.wyslane.length,remote.length)
 if(phase==='create'){
  assert.deepEqual([retry.active,retry.bad,retry.valid],[409,409,200])
  assert.equal(retry.before.length,0);assert.equal(retry.final.length,1)
 }""")
(base/'vii/review.mjs').write_text(s)
