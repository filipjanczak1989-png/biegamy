import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
assert.equal(git('rev-parse','HEAD'),'4a26efa24c374c6832dfd71c248f0777e93240ae')
assert.equal(git('status','--porcelain'),'')
const one=f=>import(pathToFileURL(process.cwd()+'/one/'+f+'.mjs'))
const {swiat}=await one('convergence/swiat-fit'),{zatwierdzenie,zlecenie}=await one('convergence/fit-probny')
const {swiatPrzebiegu,doFit}=await one('swiat-przebieg'),{czytajFit,bezPomiarow}=await one('lapy')
for(const plan of [false,true])test('F16-PLAN '+(plan?'plan':'dziennik'),async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,a=await x.wejdz('ania')
 const q=swiatPrzebiegu([{s:1500,v:5000/1500}],{utc:Date.parse('2026-12-23T08:00:00Z'),szum:0})
 for(const r of q.probki){r.lat=12;r.lon=13}
 const s={},lapy=czytajFit(doFit(q),s)
 assert.equal(s.jakosc.slad.licznik,5000)
 if(plan){
  const z=zlecenie('ania','2026-12-23')
  z.metry=5000;z.odcinki=[{...z.odcinki[0],metry:5000}];z.typ='Spokojny bieg'
  await ok('zlecBieg',z,await x.wejdz('piotr','trener'))
  await ok('importFit',{plan:1,nr:0,lapy,mapa:[1],hash:'a'.repeat(64)},a)
  const [w]=(await ok('rejestrFit',{},a)).wpisy
  console.log(JSON.stringify(w).slice(0,800))
  await x.s.her(a,zatwierdzenie(w,'f16'))
 }else await ok('zapiszGpx',{lapy:bezPomiarow(lapy),wersja:(await ok('porownaj',{},a)).wersja,zrodlo:'fit',potwierdzam:true,slad:true},a)
 const {wpisy}=await ok('treningi',{},a)
 const rekord=!!(await ok('analiza',{},a)).rekordy.find(r=>r.dystans==='5 km')?.wyniki[0]
 console.log(JSON.stringify({plan,sygnal:s.jakosc.slad,liczba:wpisy.length,metry:wpisy[0]?.metry,flaga:wpisy[0]?.doWyjasnienia??null,rekord}))
 assert.equal(wpisy[0].metry,5000)
 assert.equal(rekord,false,'sprzeczny ślad nie powinien sam ustanowić rekordu')
})
