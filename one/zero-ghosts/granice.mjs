import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {srodowisko}=await modul('convergence/srodowisko')
const {SYSTEM}=await modul('genesis/genesis')

async function przygotuj(t,liczba,orgi=['las','gory']){
  const s=srodowisko(t,{docelowy:true})
  const osoby=Array.from({length:liczba},(_,i)=>'osoba'+i)
  await s.start(g=>{
    g.utworzKonto(SYSTEM,{id:'szef',nazwa:'QA Studio'})
    for(const org of orgi)g.utworzOrganizacje(SYSTEM,{id:org,nazwa:'QA '+org,wlasciciel:'szef'})
    for(const id of osoby){
      g.zarejestruj(SYSTEM,{id,nazwa:'QA '+id,dostawca:'test',podmiot:id})
      for(const org of orgi)g.nadajRole('szef',{org,konto:id,rola:'zawodnik'})
    }
  })
  async function wejdz(id,org='las'){
    const zeton=await s.zetonDla(id)
    const r=await s.wejscie({typ:'wejdz',zeton,org,rola:'zawodnik'})
    return {id,org,kod:r.s,sesja:r.j?.sesja}
  }
  async function sprawdz({id,org,sesja}){
    const k=await s.ok('kontekst',{},sesja)
    assert.deepEqual([k.konto,k.org],[id,org])
  }
  return {s,osoby,wejdz,sprawdz}
}
test('ZG3 • 105 jednoczesnych sesji, bez wyrzucania poprzednich',async t=>{
  const {s,osoby,wejdz,sprawdz}=await przygotuj(t,105)
  const sesje=await Promise.all(osoby.map(id=>wejdz(id)))
  const ok=sesje.filter(x=>x.kod===200)
  assert.equal(new Set(ok.map(x=>x.sesja)).size,ok.length)
  await Promise.all(ok.map(sprawdz))
  await s.stop();await s.start()
  for(const x of [ok[0],ok.at(-1)])assert.equal((await s.surowe('kontekst',{},x.sesja)).s,401)
  await sprawdz(await wejdz(osoby.at(-1)))
  assert.deepEqual(sesje.filter(x=>x.kod!==200).map(x=>[x.id,x.kod]),[])
})
for(const orgi of [['las'],['las','gory']])test('ZG4 • 105 osób w trzech partiach po 35 • '+orgi.join('/'),async t=>{
  const {s,osoby,wejdz,sprawdz}=await przygotuj(t,105,orgi)
  const bledy=[]
  for(let i=0;i<105;i+=35){
    await Promise.all(osoby.slice(i,i+35).map(async id=>{
      const x=await wejdz(id)
      await sprawdz(x)
      const r=await s.post('importuj',{},x.sesja)
      if(r.s!==200){bledy.push([id,r.s]);return}
      await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},x.sesja)
      assert.ok((await s.her(x.sesja,{typ:'sport'})).historia.length)
    }))
    await s.stop();await s.start()
  }
  const db=new DatabaseSync(s.pliki.heritage,{readOnly:true})
  try{
    const nr=id=>db.prepare("SELECT nr FROM one_profile WHERE org='las' AND konto=?").get(id)?.nr
    console.log('Organizacje',orgi,'odmowy importu',bledy.length,'numery',bledy.map(([id])=>nr(id)).sort((a,b)=>a-b).join(','))
    assert.ok(osoby.every(id=>Number.isSafeInteger(nr(id))))
    assert.equal(new Set(osoby.map(nr)).size,105)
    for(const id of [osoby[0],osoby[34],osoby[69],osoby[104]]){
      const x=await wejdz(id)
      await sprawdz(x)
      const r=await s.post('heritage',{typ:'sport'},x.sesja)
      if(r.s!==200||!r.j.historia?.length)bledy.push([id,nr(id),'sport po restarcie',r.s])
    }
  }finally{db.close()}
  assert.deepEqual(bledy,[])
})
test('ZG5 • ten sam autor i klucz, dwie organizacje, powtórzenie i restart',async t=>{
  const {s,wejdz,sprawdz}=await przygotuj(t,2)
  const orgi=['las','gory']
  await Promise.all(orgi.map(async org=>{
    const x=await wejdz('osoba0',org)
    await sprawdz(x)
    await s.ok('importuj',{},x.sesja)
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},x.sesja)
    await s.her(x.sesja,{typ:'profil',nazwa:'QA '+org,widok:'publiczny',klucz:'profil'})
    const q={typ:'post',tresc:'QA wpis '+org,widok:'publiczny',klucz:'wpis'}
    await Promise.all([1,2].map(()=>s.her(x.sesja,q)))
  }))
  const kontrola=()=>Promise.all(orgi.map(async org=>{
    const x=await wejdz('osoba1',org)
    await sprawdz(x)
    const stan=await s.her(x.sesja,{typ:'stan'})
    assert.deepEqual(stan.wpisy.map(w=>w.tresc),['QA wpis '+org])
    assert.ok(!JSON.stringify(stan).includes('QA '+orgi.find(o=>o!==org)))
  }))
  await kontrola()
  await s.stop();await s.start()
  await kontrola()
})

test('ZG6 • po cofnięciu zgody obie karty trenera tracą odczyt i zapis',async t=>{
  const {wykonaj,zOne}=await modul('genesis/migracja')
  const {dane}=await modul('dane')
  const s=srodowisko(t)
  await s.start(g=>wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true}))
  const trener=()=>s.zaloguj('solo','klub','trener')
  const zmien=async(typ,zakresy,klucz)=>s.ok('genesis',{typ,odbiorca:'solo',zakresy,klucz},await s.zaloguj('s1','klub','zawodnik'))
  await zmien('udziel',['tetno'],'tak')
  const karty=await Promise.all([trener(),trener()])
  assert.notEqual(...karty)
  const cel='s1'
  const {profil,biblioteka}=await s.ok('pulpit',{cel},karty[0])
  assert.equal(profil.tetno,143)
  assert.ok(profil.plan)
  const trening=biblioteka.find(x=>x!==profil.plan[0])
  assert.ok(trening)
  const szkic={cel,z:cel,wersja:profil.wersja,wersjaZ:profil.wersja,dzien:0,trening}
  const rewizje=await Promise.all(karty.map(async id=>(await s.ok('kontekst',{},id)).rewizja))
  await zmien('cofnij',['plan','tetno','treningi'],'cofnij')
  async function odmowy(id,rewizja,kod){
    await Promise.all([['pulpit',{cel}],['raportSerii',{cel}],['szkic',szkic]].map(async([typ,q])=>{
      const r=await s.surowe(typ,q,id,rewizja)
      assert.equal(r.s,kod,typ)
      assert.ok(!JSON.stringify(r.j).includes('143'))
    }))
  }
  await Promise.all(karty.map((id,i)=>odmowy(id,rewizje[i],401)))
  for(const restart of [false,true]){
    if(restart){await s.stop();await s.start()}
    const id=await trener()
    await odmowy(id,(await s.ok('kontekst',{},id)).rewizja,403)
  }
  await zmien('udziel',['plan'],'nowy-plan')
  const p=(await s.ok('pulpit',{cel},await trener())).profil
  assert.deepEqual(p.plan,profil.plan)
  assert.equal(p.tetno,null)
  assert.equal(p.tempo,null)
  assert.deepEqual(p.szkic,profil.szkic)
})
