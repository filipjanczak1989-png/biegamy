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
const {SYSTEM}=await one('genesis/genesis'),{srodowisko}=await one('convergence/srodowisko'),{POTWIERDZENIE}=await one('convergence/tozsamosc')
const org='bm',rola='zawodnik',konto='ola'
async function create(t){
 const s=srodowisko(t,{docelowy:true,beta:'Zamknięta Beta'})
 const g=await s.start(g=>{
  for(const id of ['ewa','piotr','tola'])g.zarejestruj(SYSTEM,{id,nazwa:'Osoba '+id,dostawca:'test',podmiot:'sub-'+id})
  g.utworzOrganizacje(SYSTEM,{id:org,nazwa:'Studio',wlasciciel:'ewa'})
  for(const konto of ['piotr','tola'])g.nadajRole('ewa',{org,konto,rola:'trener'})
 })
 const tok=id=>s.zetonDla('sub-'+id)
 const login=async(id,rola)=>s.wejscie({typ:'wejdz',org,rola,zeton:await tok(id)})
 const z=await s.zarejestruj(konto,'Osoba Ola')
 await s.cmd(await tok('ewa'),org,'wlasciciel',{typ:'zapros',konto,rola,klucz:'z1'})
 await s.toz(z,{typ:'odpowiedz',org,rola,tak:true,klucz:'o1'})
 function link(trener){
  g.polaczZTrenerem('ewa',{org,zawodnik:konto,trener})
  g.udzielZgody(konto,{org,odbiorca:trener,zakresy:['plan','treningi'],tekst:'proba-zgody'})
 }
 link('piotr')
 return {g,s,tok,login,link}
}
for(const repair of [false,true])test(repair?'RECOVER':'SHARED',async t=>{
 const {s,g,login,link}=await create(t)
 const entry=async()=>Promise.all(['piotr','tola','ola'].map(async id=>(await login(id,id==='ola'?rola:'trener')).s))
 const before=await entry()
 const code=(await s.wejscie({typ:'polecenie',zeton:await s.zetonDla('sub-ewa'),org,rola:'wlasciciel',q:{typ:'polacz',zawodnik:konto,trener:'tola',klucz:'second'}})).s
 const trainers=g.trenerzy(SYSTEM,{org,zawodnik:konto})
 const after=await entry()
 console.log({code,trainers,before,after})
 if(repair&&trainers.includes('tola')){
  const undo=(await s.wejscie({typ:'polecenie',zeton:await s.zetonDla('sub-ewa'),org,rola:'wlasciciel',q:{typ:'rozlacz',zawodnik:konto,trener:'tola',klucz:'undo'}})).s
  console.log({undo})
  assert.equal(undo,200)
 }
 await s.stop()
 let restored
 try{await s.start(db=>{restored=db.trenerzy(SYSTEM,{org,zawodnik:konto})})}
 catch(e){console.log({restored,error:e.message});if(e.kod===409)assert.fail(e.message);throw e}
 const restart=await entry()
 console.log({restart,restored})
 assert.deepEqual(before,[200,200,200])
 assert.deepEqual(restored,['piotr'])
 assert.deepEqual(restart,before)
 if(repair)return
 assert.equal(code,409)
 if(code===409)assert.deepEqual(trainers,['piotr'])
 assert.deepEqual(before,[200,200,200])
 assert.deepEqual(after,before);assert.deepEqual(restart,before)
})
test('LIFE',async t=>{
 const {g,s,tok,login}=await create(t)
 g.nadajRole('ewa',{org,konto,rola:'trener'})
 const as=async(id,r)=>{const a=await login(id,r);assert.equal(a.s,200);return a.j.sesja}
 const ath=await as(konto,rola),coach=await as(konto,'trener')
 assert.notEqual(ath,coach)
 g.zawiesKonto(SYSTEM,{id:konto,powod:'Test'})
 for(const id of [ath,coach])assert.equal((await s.post('wlasne',{},id)).s,401)
 g.przywrocKonto(SYSTEM,{id:konto})
 assert.notEqual(await as(konto,rola),ath)
 const old=await as('piotr','trener')
 const report=async id=>s.post('raportTreningow',{od:'2026-12-21',do:'2026-12-27',cel:konto},id)
 assert.equal((await report(old)).s,200)
 g.rozlaczZTrenerem('ewa',{org,zawodnik:konto,trener:'piotr',powod:'Test'})
 assert.ok([401,403].includes((await report(old)).s))
 g.polaczZTrenerem('ewa',{org,zawodnik:konto,trener:'piotr'})
 const denied=(await report(await as('piotr','trener'))).s
 console.log({denied})
 assert.equal(denied,403)
 g.udzielZgody(konto,{org,odbiorca:'piotr',zakresy:['plan','treningi'],tekst:'proba-zgody'})
 assert.equal((await report(await as('piotr','trener'))).s,200)
 const data=async typ=>s.wejscie({typ,konto,zeton:await tok(konto),dowod:s.dowod('sub-ola'),dostawca:'test',...(typ==='usunKonto'?{klucz:'del',potwierdzenie:POTWIERDZENIE}:{})})
 const active=await as(konto,rola)
 const marker='Osoba Ola'
 const exported=await data('kopiaDanych')
 assert.equal(exported.s,200)
 console.log(Object.keys(exported.j),JSON.stringify(exported.j).includes(marker))
 assert.ok(JSON.stringify(exported.j).includes(marker))
 assert.equal((await data('usunKonto')).s,200)
 assert.equal((await s.post('wlasne',{},active)).s,401)
 await s.stop();await s.start(()=>{})
 const reg=await s.wejscie({typ:'zarejestruj',dostawca:'test',dowod:s.dowod('sub-ola'),nazwa:'Nowa Osoba'})
 console.log({reg:reg.s})
 assert.equal(reg.s,200)
 assert.notEqual(reg.j.konto,konto)
 assert.deepEqual((await s.toz(reg.j.zeton,{typ:'ja'})).role,[])
 const copy=await s.wejscie({typ:'kopiaDanych',konto:reg.j.konto,zeton:await tok(konto),dowod:s.dowod('sub-ola'),dostawca:'test'})
 assert.equal(copy.s,200)
 assert.ok(!JSON.stringify(copy.j).includes(marker))
})
