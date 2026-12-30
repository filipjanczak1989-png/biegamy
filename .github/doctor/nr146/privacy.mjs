// Fixed HTTP fixtures for the boundary between memory, conversation and safety.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=process.argv[2]
assert.match(sha,/^[a-f0-9]{40}$/)
assert.equal(git('rev-parse','HEAD'),sha)
assert.equal(git('status','--porcelain'),'')
console.log('product',sha,process.version)
const one=p=>import(pathToFileURL(resolve('one',p+'.mjs')))
const {srodowisko}=await one('convergence/srodowisko')
const {SYSTEM}=await one('genesis/genesis')
const {POTWIERDZENIE}=await one('convergence/tozsamosc')
const marker='Cel testowy Niebieski Most',second='Cel testowy Zielony Park'
async function fixture(t){
 const s=srodowisko(t,{beta:'Zamknięta Beta',docelowy:false})
 await s.start(g=>{
  g.utworzKonto(SYSTEM,{id:'szef',nazwa:'Szef'})
  for(const id of ['ola','ewa','trener'])g.zarejestruj(SYSTEM,{id,nazwa:id,dostawca:'test',podmiot:id})
  for(const org of ['bm','las']){
   g.utworzOrganizacje(SYSTEM,{id:org,nazwa:'Klub '+org,wlasciciel:'szef'})
   for(const konto of ['ola','ewa','trener'])g.nadajRole('szef',{org,konto,rola:konto==='trener'?'trener':'zawodnik'})
   g.polaczZTrenerem('szef',{org,zawodnik:'ola',trener:'trener'})
   g.udzielZgody('ola',{org,odbiorca:'trener',zakresy:['plan','treningi','odczucia'],tekst:'proba-zgody'})
  }
 })
 const login=async(id='ola',org='bm')=>(await s.toz(await s.zetonDla(id),{typ:'wejdz',org,rola:id==='trener'?'trener':'zawodnik'})).sesja
 const data=async(id='ola',typ='kopiaDanych')=>{
  const r=await s.wejscie({typ,konto:id,zeton:await s.zetonDla(id),dowod:s.dowod(id),dostawca:'test',...(typ==='usunKonto'?{klucz:'delete',potwierdzenie:POTWIERDZENIE}:{})})
  assert.equal(r.s,200)
  return r.j.dane
 }
 const save=(session,wartosc)=>s.ok('czeslawPamietaj',{rodzaj:'cel',wartosc},session)
 const get=async session=>(await s.ok('czeslawPamiec',{},session)).preferencje.map(p=>p.wartosc)
 const ask=(id,tekst)=>s.ok('czeslaw',{miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true,tekst},id)
 return {s,login,data,save,get,ask,restart:async()=>{await s.stop();await s.start()}}
}
const section=(rows,name)=>rows.filter(r=>r.sekcja===name).flatMap(r=>r.wiersze)
const pref=rows=>section(rows,'Co Wiesław o Tobie pamięta').map(v=>v.wartosc).sort()
const protect=rows=>section(rows,'Ostrożność Wiesława po Twoim objawie').map(v=>v.rodzaj)
test('MEM-SCOPE',async t=>{
 const {s,login,data,save,get,restart}=await fixture(t)
 const a=await login(),b=await login('ola','las'),e=await login('ewa'),coach=await login('trener')
 await save(a,marker);await save(b,second)
 assert.deepEqual(await get(a),[marker])
 assert.deepEqual(await get(b),[second])
 assert.deepEqual(await get(e),[])
 assert.equal((await s.post('czeslawPamiec',{},coach)).s,403)
 assert.equal((await s.post('czeslawPamiecUsun',{wszystko:true,potwierdzam:true},coach)).s,403)
 assert.deepEqual(pref(await data()),[marker,second])
 for(const id of ['ewa','trener'])assert.ok(!JSON.stringify(await data(id)).includes(marker))
 await s.ok('czeslawPamiecUsun',{wszystko:true,potwierdzam:true},a)
 await restart()
 assert.deepEqual(await get(await login()),[])
 assert.deepEqual(await get(await login('ola','las')),[second])
 assert.deepEqual(pref(await data()),[second])
})
test('MEM-KEEP',async t=>{
 const {s,login,data,save,get,restart,ask}=await fixture(t)
 const a=await login(),b=await login()
 assert.ok(a!==b)
 await save(a,marker)
 await ask(a,'Co mam dziś w planie?')
 assert.ok((await s.ok('czeslawHistoria',{},b)).wpisy.length>0)
 await ask(a,'Mam silny ból w klatce piersiowej')
 assert.deepEqual(protect(await data()),['112'])
 assert.equal((await s.ok('czeslawZapomnij',{potwierdzam:true},b)).ostroznosc,true)
 await restart()
 const id=await login(),copy=await data()
 assert.deepEqual((await s.ok('czeslawHistoria',{},id)).wpisy,[])
 assert.deepEqual(section(copy,'Rozmowy z Wiesławem'),[])
 assert.deepEqual(protect(copy),['112'])
 assert.deepEqual(pref(copy),[marker])
 assert.deepEqual(await get(id),[marker])
 await s.ok('czeslawPamiecUsun',{rodzaj:'cel',potwierdzam:true},id)
 const clean=await data()
 assert.ok(!JSON.stringify(clean).includes(marker))
 assert.deepEqual(protect(clean),['112'])
 assert.match((await ask(id,'Co mam dziś w planie?')).tresc,/112/)
})
test('MEM-DELETE',async t=>{
 const {s,login,data,save,get,restart}=await fixture(t)
 const a=await login(),b=await login('ola','las'),e=await login('ewa')
 await save(a,marker);await save(b,second);await save(e,'Cel kontrolny')
 assert.deepEqual(pref(await data()),[marker,second])
 await data('ola','usunKonto')
 for(const id of [a,b])assert.ok([401,403].includes((await s.post('czeslawPamiec',{},id)).s))
 await restart()
 const {DatabaseSync}=await import('node:sqlite')
 const db=new DatabaseSync(s.pliki.klub,{readOnly:true})
 try{assert.deepEqual(db.prepare('SELECT wartosc FROM czeslaw_preferencje').all().map(r=>r.wartosc),['Cel kontrolny'])}finally{db.close()}
 assert.deepEqual(await get(await login('ewa')),['Cel kontrolny'])
 assert.deepEqual(pref(await data('ewa')),['Cel kontrolny'])
})
