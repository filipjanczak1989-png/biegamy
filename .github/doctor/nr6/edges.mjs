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
const {swiat}=await one('convergence/swiat-fit')
const {dzienW}=await one('dzien-polski')
const opts={srodowisko:{beta:'Zamknięta Beta'},zakresy:['plan','treningi','odczucia','bol']}
test('VI-TZ',()=>{
 for (const [iso,date] of [
  ['2026-12-31T23:59:59+01:00','2026-12-31'],['2026-12-31T18:00:00-05:00','2027-01-01'],
  ['2027-01-01T00:15:00+02:00','2026-12-31'],['2026-03-29T01:59:59+01:00','2026-03-29'],
  ['2026-03-29T03:00:00+02:00','2026-03-29'],['2026-10-25T02:25:00+02:00','2026-10-25'],
  ['2026-10-25T02:25:00+01:00','2026-10-25']]){
    const actual=dzienW(Date.parse(iso))
    console.log(iso,actual)
    assert.equal(actual,date)
 }
})
test('VI-STALE',async t=>{
 const x=await swiat(t,opts),a=await x.wejdz('ania'),b=await x.wejdz('ania')
 const journal=s=>x.s.ok('porownaj',{},s)
 await x.s.ok('zapiszReczny',{utc:Date.parse('2026-12-22T23:15Z'),metry:4257,czas:1299,wersja:(await journal(a)).wersja,potwierdzam:true},a)
 const {wersja,wpisy:[{id,dostawca}]}=await journal(b)
 const save=(s,metry)=>x.st('koryguj',{wersja,dostawca,id,operacja:'dystans',metry},s)
 const statuses=[await save(a,4258),await save(b,5257)]
 await x.restart()
 const result=(await journal(await x.wejdz('ania'))).wpisy.map(v=>[v.id,v.metry])
 console.log({statuses,result})
 assert.deepEqual(statuses,[200,409])
 assert.deepEqual(result,[[id,4258]])
})
test('VI-DEPART',async t=>{
 const x=await swiat(t,opts),a=await x.wejdz('ania'),p=await x.wejdz('piotr','trener')
 const org='bm',cel='ania'
 await x.s.ok('zapiszBol',{id:'a'.repeat(32),wersja:0,dzien:'2026-12-23',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'NR6',stan:'trwa',koniec:null,dlaTrenera:true},a)
 const pain=async s=>(await x.s.ok('bol',{cel},s)).zgloszenia.length
 assert.equal(await pain(p),1)
 x.g.odbierzRole('ewa',{org,konto:'piotr',rola:'trener',powod:'zmiana'})
 const old=await Promise.all(['bol','treningi','skrzynka'].map(k=>x.st(k,{cel},p)))
 x.g.polaczZTrenerem('ewa',{org,zawodnik:cel,trener:'tola'})
 x.g.udzielZgody(cel,{org,odbiorca:'tola',zakresy:opts.zakresy,tekst:'proba-zgody'})
 await x.restart()
 const fresh=await x.wejdz('tola','trener')
 const next=await pain(fresh)
 const owner=(await x.s.ok('bol',{},await x.wejdz(cel))).zgloszenia.length
 x.g.cofnijZgody(cel,{org,odbiorca:'tola',zakresy:['bol']})
 const invalid=await x.st('bol',{cel},fresh)
 await x.restart()
 const denied=await x.st('bol',{cel},await x.wejdz('tola','trener'))
 console.log({old,next,owner,invalid,denied})
 assert.deepEqual([old,next,owner,invalid,denied],[[401,401,401],0,1,401,403])
})
