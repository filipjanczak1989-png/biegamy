import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=process.argv[2]
assert.equal(git('rev-parse','HEAD'),sha)
assert.equal(git('status','--porcelain'),'')
console.log('product',sha,process.version)
const one=p=>import(pathToFileURL(resolve('one',p+'.mjs')))
const {swiat}=await one('convergence/swiat-fit'),{SYSTEM}=await one('genesis/genesis')
const scope=['plan','treningi','odczucia','bol'],org='bm',trener='piotr'
for(const n of process.argv.slice(3).map(Number))test('TEAM-'+n,async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'},zakresy:scope}),{s,g}=x
 const ids=['ania','ela'].slice(0,n)
 if(n===1)g.rozlaczZTrenerem('ewa',{org,trener,zawodnik:'ela',powod:'Test'})
 for(let i=2;i<n;i++){
  const konto='test'+String(i).padStart(4,'0')
  ids.push(konto)
  g.utworzKonto(SYSTEM,{id:konto,nazwa:'Osoba '+konto})
  g.nadajRole('ewa',{org,konto,rola:'zawodnik'})
  g.polaczZTrenerem('ewa',{org,zawodnik:konto,trener})
  g.udzielZgody(konto,{org,odbiorca:trener,zakresy:scope,tekst:'proba-zgody'})
  if(i%200===0)console.log('seed',i)
 }
 g.utworzKonto(SYSTEM,{id:'obca',nazwa:'Inny zespół'})
 g.nadajRole('ewa',{org,konto:'obca',rola:'zawodnik'})
 g.polaczZTrenerem('ewa',{org,zawodnik:'obca',trener:'tola'})
 g.udzielZgody('obca',{org,odbiorca:'tola',zakresy:scope,tekst:'proba-zgody'})
 const a=await x.wejdz('piotr','trener'),b=await x.wejdz('piotr','trener'),c=await x.wejdz('tola','trener')
 const page=(ses,strona=0,uklad=null)=>s.ok('panelTrenera',{strona,uklad},ses)
 const first=await page(a),end=await page(a,first.stron-1,first.uklad),last=end.osoby.at(-1).id
 const pain=async(id,i)=>s.ok('zapiszBol',{id:String(i).padStart(32,'0'),wersja:0,dzien:'2026-12-23',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'NR4',stan:'trwa',koniec:null,dlaTrenera:true},await x.wejdz(id))
 const reporters=[...new Set(['ania',last])]
 for(const [i,id] of reporters.entries())await pain(id,i+1)
 const signal=o=>o.sygnaly.some(v=>v.rodzaj==='zgłoszony ból')
 const other=await page(c,0,first.uklad)
 assert.deepEqual(other.osoby.map(o=>o.id),['obca'])
 assert.ok(!other.osoby.some(signal))
 const read=async(ses,head)=>{
  const rows=[...head.osoby]
  let token=head.uklad
  for(let i=1;i<head.stron;i++){const p=await page(ses,i,token);token=p.uklad;rows.push(...p.osoby)}
  const got=rows.map(o=>o.id)
  return {total:got.length,unique:new Set(got).size,missing:ids.filter(id=>!got.includes(id)),pain:rows.filter(signal).map(o=>o.id).sort()}
 }
 const [old,fresh]=await Promise.all([read(a,first),read(b,await page(b))])
 console.log(JSON.stringify({n,old,fresh,reporters,pages:first.stron,rss:process.memoryUsage().rss}))
 for(const v of [old,fresh]){assert.equal(v.total,n);assert.equal(v.unique,n);assert.deepEqual(v.missing,[])}
 assert.deepEqual(fresh.pain,reporters.sort())
 if(first.stron>1)assert.ok(old.pain.includes(last))
})
