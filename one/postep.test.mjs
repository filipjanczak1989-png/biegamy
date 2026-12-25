import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {seriaSQLite} from './seria-sqlite.mjs'

const zegar=()=>Date.parse('2026-01-01T10:00Z')
const q={tydzien:'2025-12-29',dzien:1,wersja:0,plan:1}
function baza(t){
  const dir=mkdtempSync(join(tmpdir(),'one-serie-'))
  t.after(()=>rmSync(dir,{recursive:true}))
  return join(dir,'seria.db')
}
for(const gdzie of ['przed','po','zatwierdzono'])test('przerwanie procesu '+gdzie,t=>{
  const plik=baza(t)
  const url=new URL('./seria-sqlite.mjs',import.meta.url).href
  const w=spawnSync(process.execPath,['--input-type=module','-e',`
    import {seriaSQLite} from '${url}'
    const db=seriaSQLite(process.argv[1],etap=>{if(etap===process.argv[2])process.exit(17)})
    db.dopisz('2/2025-12-29/1',0)
  `,plik,gdzie],{timeout:15000})
  assert.equal(w.status,17)
  const db=seriaSQLite(plik)
  try{
    const p=platforma(dane,zegar,null,db)
    const a=p.otworz('b2','bm','zawodnik')
    assert.equal(p.wykonaj(a,'seria').serie[1],gdzie==='zatwierdzono'?1:0)
    assert.equal(p.wykonaj(a,'krok',q),1)
    assert.equal(p.wykonaj(a,'krok',q),1)
    const nowa=platforma(dane,zegar,null,db)
    assert.throws(()=>nowa.wykonaj(a,'seria'),{kod:401})
    for(const [org,konto] of [['bm','demo'],['fit','f1'],['klub','s1']]){
      assert.equal(nowa.wykonaj(nowa.otworz(konto,org,'zawodnik'),'seria').serie[1],0)
    }
    const b=nowa.otworz('b2','bm','zawodnik')
    assert.equal(nowa.wykonaj(b,'seria').serie[1],1)
    for(let i=1;i<16;i++)assert.equal(nowa.wykonaj(b,'krok',{...q,wersja:i}),i+1)
    assert.throws(()=>nowa.wykonaj(b,'krok',q),{kod:409})
    assert.throws(()=>nowa.wykonaj(b,'krok',{...q,wersja:16}),{kod:400})
    const trener=nowa.otworz('demo','bm','trener')
    assert.equal(nowa.wykonaj(trener,'raportSerii',{cel:'b2'}).serie[1],16)
    nowa.wykonaj(b,'zgoda',{tak:false})
    assert.throws(()=>nowa.wykonaj(trener,'raportSerii',{cel:'b2'}),{kod:403})
  }finally{db.zamknij()}
})
test('obcy tydzień, zmiana planu, pominięcie i błędne pole pozostają bez skutku',()=>{
  const p=platforma(dane,zegar)
  const a=p.otworz('b2','bm','zawodnik')
  for(const z of [{wersja:2},{dzien:0},{dzien:-1},{plan:3},{tydzien:'2026-01-05'},{konto:'demo'}]){
    assert.throws(()=>p.wykonaj(a,'krok',{...q,...z}))
  }
  assert.equal(p.wykonaj(a,'seria').serie[1],0)
})

import {serwer} from './serwer.mjs'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'

test('pełny restart HTTP zachowuje plan, postęp i odmowę dostępu',async t=>{
  const plik=baza(t)
  async function uruchom(akcja){
    const db=seriaSQLite(plik)
    const http=serwer(null,db).listen(0,'127.0.0.1')
    await once(http,'listening')
    const origin='http://127.0.0.1:'+http.address().port
    async function api(typ,q,sesja,kod=200,rewizja){
      const res=await fetch(origin+'/v1',{method:'POST',
        headers:{origin,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})})
      assert.equal(res.status,kod,typ)
      return res.json()
    }
    try{
      const a=await api('demo',{konto:'b2'})
      const c=await api('demo',{konto:'demo'})
      await akcja(api,a,c)
    }finally{
      await new Promise(resolve=>http.close(resolve))
      db.zamknij()
    }
  }
  let stara
  await uruchom(async(api,a,c)=>{
    stara=a
    await api('szkic',{cel:'b2',z:'b2',wersja:1,wersjaZ:1,dzien:0,trening:'Mobilność'},c)
    await api('zatwierdz',{cel:'b2',wersja:2},c)
    const {tydzien,wersja}=await api('seria',{},a)
    await api('krok',{tydzien,plan:wersja,dzien:0,wersja:0},a)
    await api('zgoda',{tak:false},a)
  })
  await uruchom(async(api,a,c)=>{
    await api('seria',{},stara,401)
    assert.deepEqual(await api('konta',{},undefined,403),{})
    assert.deepEqual(await api('podgladKorekty',{},a,403),{})
    const przed=(await api('kontekst',{},c)).rewizja
    await api('raportSerii',{cel:'b2'},c,403,przed)
    assert.equal((await api('pulpit',{tekst:'02'},c)).liczba,0)
    const w=await api('wlasne',{},a)
    assert.equal(w.zgoda,false)
    assert.equal(w.plan[0],'Mobilność')
    const stan=await api('seria',{},a)
    assert.equal(stan.serie[0],1)
    await api('krok',{tydzien:stan.tydzien,dzien:0,wersja:1,plan:stan.wersja},a)
    await api('zgoda',{tak:true},a,409)
    assert.equal((await api('wlasne',{},a)).zgoda,false)
    await api('zgoda',{tak:true},a,200,(await api('kontekst',{},a)).rewizja)
    const aktualna=(await api('kontekst',{},c)).rewizja
    assert.notEqual(aktualna,przed)
    for(const stara of [undefined,przed,String(aktualna)])
      assert.deepEqual(await api('raportSerii',{cel:'b2'},c,409,stara),{})
    assert.equal((await api('raportSerii',{cel:'b2'},c,200,aktualna)).serie[0],2)
  })
})
test('zmiana przydziału nie przenosi poprzednich powtórzeń',()=>{
  const p=platforma(dane,zegar)
  const a=p.otworz('b2','bm','zawodnik')
  const c=p.otworz('demo','bm','trener')
  p.wykonaj(a,'krok',q)
  for(const trening of ['Rytmy','Mobilność']){
    const wersja=p.wykonaj(a,'seria').wersja
    p.wykonaj(c,'szkic',{cel:'b2',z:'b2',wersja,wersjaZ:wersja,dzien:1,trening})
    p.wykonaj(c,'zatwierdz',{cel:'b2',wersja:wersja+1})
  }
  assert.equal(p.wykonaj(a,'seria').serie[1],0)
  assert.throws(()=>p.wykonaj(a,'krok',q),{kod:409})
})
test('nieaktualne połączenie nie czyta po cofnięciu, awaria zapisu nie udaje sukcesu',t=>{
  const plik=baza(t)
  const db=seriaSQLite(plik)
  const drugie=seriaSQLite(plik)
  try{
    const p=platforma(dane,zegar,null,db)
    const b=platforma(dane,zegar,null,drugie)
    const c=b.otworz('demo','bm','trener')
    const a=p.otworz('b2','bm','zawodnik')
    p.wykonaj(a,'zgoda',{tak:false})
    assert.throws(()=>b.wykonaj(c,'plan'),{kod:503})
    db.dopiszWizyty=db.utrwal=()=>{throw Error('Brak miejsca')}
    assert.throws(()=>p.wykonaj(a,'zgoda',{tak:true}))
    assert.equal(p.wykonaj(a,'wlasne').zgoda,false)
  }finally{db.zamknij();drugie.zamknij()}
})
test('zapis wersji 1 bez zgód wymaga decyzji po odtworzeniu',t=>{
  const plik=baza(t)
  const baza1=new DatabaseSync(plik)
  baza1.exec("CREATE TABLE kroki(k TEXT,nr INTEGER); INSERT INTO kroki VALUES('2/2025-12-29/1',1); PRAGMA application_id=0x424d5331; PRAGMA user_version=1")
  baza1.close()
  const db=seriaSQLite(plik)
  try{
    const p=platforma(dane,zegar,null,db)
    const c=p.otworz('demo','bm','trener')
    const a=p.otworz('b2','bm','zawodnik')
    assert.throws(()=>p.wykonaj(c,'raportSerii',{cel:'b2'}),{kod:403})
    assert.equal(p.wykonaj(a,'seria').serie[1],1)
  }finally{db.zamknij()}
})

test('odwołanie tylko w jednej organizacji i przywrócenie bez zgody po restarcie',t=>{
  const otwarte=[]
  t.after(()=>otwarte.forEach(db=>db.zamknij()))
  const plik=baza(t)
  function start(){
    const db=seriaSQLite(plik)
    otwarte.push(db)
    return platforma(dane,zegar,null,db)
  }
  let p=start()
  const b=p.otworz('b2','bm','zawodnik')
  const inne=p.otworz('demo','bm','trener')
  p.wykonaj(p.otworz('fit','fit','wlasciciel'),'odwolaj',{konto:'demo'})
  assert.equal(p.wykonaj(inne,'plan').osoby.length,2)
  p.wykonaj(p.otworz('demo','bm','wlasciciel'),'odwolaj',{konto:'b2'})
  assert.throws(()=>p.wykonaj(b,'wlasne'),{kod:401})
  p=start()
  assert.equal(p.dostepne().some(k=>k.id==='b2'),false)
  assert.throws(()=>p.otworz('b2','bm','zawodnik'),{kod:403})
  assert.throws(()=>p.otworz('demo','fit','klub'),{kod:403})
  const w=p.otworz('demo','bm','wlasciciel')
  const trener=p.otworz('demo','bm','trener')
  const obcy=p.otworz('fit','fit','wlasciciel')
  assert.deepEqual(p.wykonaj(w,'studio').wstrzymane,['b2'])
  assert.throws(()=>p.wykonaj(obcy,'przywrocDemo',{konto:'b2'}),{kod:403})
  assert.throws(()=>p.wykonaj(trener,'przywrocDemo',{konto:'b2'}),{kod:403})
  assert.throws(()=>p.wykonaj(w,'przywrocDemo',{konto:'b2',rola:'trener'}),{kod:400})
  p.wykonaj(w,'przywrocDemo',{konto:'b2'})
  assert.throws(()=>p.wykonaj(w,'przywrocDemo',{konto:'b2'}),{kod:403})
  p=start()
  assert.equal(p.wykonaj(p.otworz('b2','bm','zawodnik'),'wlasne').zgoda,false)
  assert.throws(()=>p.otworz('b2','bm','trener'),{kod:403})
  assert.throws(()=>p.otworz('demo','fit','klub'),{kod:403})
})
