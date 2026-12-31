import test from 'node:test'
import {writeFileSync} from 'node:fs'
import {setup,plan,pain,seed} from './helpers.mjs'
import {ids,coach} from './team.mjs'
const groups=['kontrola','Lekki','Umiarkowany','Silny','kolano','112','oba','planPierwszy','powrot','usunCzat']
const miejsce='ogolne', alarm='Mam silny ból w klatce piersiowej'
test('RC XXXIV',async t=>{
 const x=await setup(t),{s,g}=x,{ok,post}=s
 seed(g)
 const rows=[],quotes={}
 for(const [i,cel] of ids.entries()){
  const k=i%10,gr=groups[k],a=await x.wejdz(cel),tr=await x.wejdz(coach(i),'trener')
  const ask=async tekst=>(await ok('czeslaw',{miejsce,tekst},a)).tresc
  const send=()=>post('zlecBieg',plan(cel),tr)
  let r,first=''
  if(k===7)r=await send()
  if([1,2,3,6].includes(k))await ok('zapiszBol',{...pain(i),nasilenie:k===6?'Silny':gr},a)
  if(k>=4)first=await ask(k===4?'Boli mnie kolano po kontuzji':k===8?'Wracam po kontuzji kolana':alarm)
  if(k===9)await ok('czeslawZapomnij',{potwierdzam:true},a)
  const start=()=>ok('czeslawStart',{miejsce},a)
  const before=await start()
  r??=await send()
  const b=await start(),reply=await ask('Co mam dziś w planie?')
  const c=await ok('mojKalendarz',{},a),w=await ok('tydzienPlanu',{cel},tr)
  const shown=text=>Number(/interwały/i.test(text))
  rows.push({i,gr,alarm:before.wyjasnienie?.nr.split('-')[0]??'-',http:r.s,kalendarz:+c.wpisy.some(v=>v.nazwa==='Interwały'&&v.stan==='zaplanowany'),trener:+w.jednostki.some(v=>v.typ==='Interwały'),odprawa:shown(b.odprawa.tresc),czat:shown(reply),pilne:+/112/.test(reply)})
  quotes[gr]??={first,reply,brief:b.odprawa.tresc,plan:r.s,fields:Object.keys(r.j)}
  if(i%50===0)console.log(i,rows.at(-1))
 }
 await x.restart()
 for(const row of rows){
  const a=await x.wejdz(ids[row.i])
  const b=await ok('czeslawStart',{miejsce},a)
  row.poRestarcie=b.wyjasnienie?.nr.split('-')[0]??'-'
  row.planPo=+(await ok('mojKalendarz',{},a)).wpisy.some(v=>v.nazwa==='Interwały'&&v.stan==='zaplanowany')
 }
 writeFileSync('wyniki.csv',[Object.keys(rows[0]),...rows.map(Object.values)].map(v=>v.join(',')).join('\n')+'\n')
 writeFileSync('cytaty.json',JSON.stringify(quotes,null,2)+'\n')
 console.log('razem',rows.length)
})
