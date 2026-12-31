import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const git=(p,...args)=>execFileSync('git',['-C',p,...args],{encoding:'utf8'}).trim()
const [sha,old]=process.argv.slice(2)
assert.equal(sha,'db5785954e252a2d7feb81374f271eba37c54613')
assert.equal(git('.','rev-parse','HEAD'),sha)
assert.equal(git(old,'rev-parse','HEAD'),'9ed3b0cbcf952614b4c6026b0c611b89d56666ab')
for(const d of [old,'.'])assert.equal(git(d,'status','--porcelain'),'')
const org='bm',cel='ola',marker='Cel testowy Niebieski Most',data='2026-12-24'
const load=(root,name)=>import(pathToFileURL(resolve(root,'one',name+'.mjs')))
test('BRIDGE',async t=>{
 const dir=mkdtempSync(resolve(tmpdir(),'doctor8-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const scope=['plan','treningi','odczucia','bol']
 const grant=g=>g.udzielZgody(cel,{org,odbiorca:'trener',zakresy:scope,tekst:'proba-zgody'})
 let baseline,oldId
 for(const [i,path] of [old,'.','.',old,'.','.'].entries()){
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-23T12:00Z')+i*10000})
  const {srodowisko}=await load(path,'convergence/srodowisko'),{SYSTEM}=await load(path,'genesis/genesis')
  const s=srodowisko(t,{beta:'Zamknięta Beta',docelowy:false,katalogProby:dir})
  const g=await s.start(g=>{
   if(i)return
   g.utworzKonto(SYSTEM,{id:'szef',nazwa:'Szef'})
   for(const id of [cel,'ewa','trener'])g.zarejestruj(SYSTEM,{id,nazwa:id,dostawca:'test',podmiot:id})
   g.utworzOrganizacje(SYSTEM,{id:org,nazwa:'Klub Test',wlasciciel:'szef'})
   for(const konto of [cel,'ewa','trener'])g.nadajRole('szef',{org,konto,rola:konto==='trener'?'trener':'zawodnik'})
   g.polaczZTrenerem('szef',{org,zawodnik:cel,trener:'trener'})
   grant(g)
  })
  const enter=async id=>(await s.toz(await s.zetonDla(id),{typ:'wejdz',org,rola:id==='trener'?'trener':'zawodnik'})).sesja
  const identity=async(typ,id)=>s.wejscie({typ,konto:id,zeton:await s.zetonDla(id),dowod:s.dowod(id),dostawca:'test',...(typ==='usunKonto'?{klucz:'delete',potwierdzenie:'USUŃ KONTO'}:{})})
  if(oldId)assert.equal((await s.surowe('kontekst',{},oldId)).s,401)
  const e=await enter('ewa')
  if(!i)await s.ok('czeslawPamietaj',{rodzaj:'cel',wartosc:'Cel kontrolny'},e)
  const pref=async id=>(await s.ok('czeslawPamiec',{},id)).preferencje.map(p=>p.wartosc)
  assert.deepEqual(await pref(e),['Cel kontrolny'])
  if(i===5){
   const {DatabaseSync}=await import('node:sqlite')
   const db=new DatabaseSync(s.pliki.klub,{readOnly:true})
   try{assert.deepEqual(db.prepare('SELECT wartosc FROM czeslaw_preferencje').all().map(r=>r.wartosc),['Cel kontrolny'])}finally{db.close()}
   console.log('after delete: stale 401, other preference retained')
   await s.stop();t.mock.timers.reset();break
  }
  if(i===1)g.cofnijZgody(cel,{org,odbiorca:'trener',zakresy:['treningi','bol']})
  if(i===4)g.udzielZgody(cel,{org,odbiorca:'trener',zakresy:['treningi','bol'],tekst:'proba-zgody'})
  const a=await enter(cel),p=await enter('trener')
  oldId=a
  if(!i){
   await s.ok('czeslawPamietaj',{rodzaj:'cel',wartosc:marker},a)
   await s.ok('zapiszReczny',{utc:Date.parse('2026-12-22T09:00Z'),metry:10001,czas:3250,wersja:0,potwierdzam:true},a)
   await s.ok('zapiszBol',{id:'e'.repeat(32),wersja:0,dzien:'2026-12-23',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'NR8',stan:'trwa',koniec:null,dlaTrenera:true},a)
   const r=await s.ok('zlecBieg',{cel,id:null,data,metry:5000,typ:'Spokojny bieg',wersja:0},p)
   await s.ok('zlecBieg',{cel,id:r.id,data,metry:6000,typ:'Spokojny bieg',wersja:r.wersja},p)
  }
  const access=[]
  for(const name of ['treningi','bol','tydzienPlanu'])access.push((await s.post(name,{cel},p)).s)
  if(i===4)for(const k of ['treningi','bol','tydzienPlanu']){const result=await s.post(k,{cel},p);console.log('regrant',k,result.s,result.j.wpisy?.length??result.j.zgloszenia?.length??result.j.jednostki?.length)}
  const week=(await s.ok('tydzienPlanu',{},a)).jednostki[0],sport=await s.her(a,{typ:'sport'})
  const result={pref:await pref(a),plan:[week.id,week.metry,week.historia],pain:(await s.ok('bol',{},a)).zgloszenia.map(z=>z.opis),medals:sport.spelnione,history:sport.historia,run:(await s.ok('treningi',{},a)).wpisy.map(z=>[z.id,z.metry])}
  console.log('OBS',JSON.stringify({i,sha:git(path,'rev-parse','HEAD'),access,result}))
  assert.deepEqual(access,i===0||i===4?[200,200,200]:[403,403,403])
  assert.deepEqual(result.pref,[marker]);assert.deepEqual(result.pain,['NR8'])
  assert.equal(week.historia.length,2);assert.equal(week.metry,6000)
  assert.ok(result.medals.includes('pierwsze_10km')&&result.history.length)
  baseline??=result
  assert.deepEqual(result,baseline)
  const copy=await identity('kopiaDanych',cel)
  assert.equal(copy.s,200);assert.ok(JSON.stringify(copy.j).includes(marker))
  if(i===4){
   assert.equal((await identity('usunKonto',cel)).s,200)
   assert.ok([401,403].includes((await s.post('czeslawPamiec',{},a)).s))
  }
  await s.stop();t.mock.timers.reset()
 }
})
