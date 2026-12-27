import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {join} from 'node:path'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {serwer} from './serwer.mjs'
import {klub} from './klub.mjs'
import {seriaSQLite} from './seria-sqlite.mjs'

async function uruchom(dir){
  const stan=seriaSQLite(join(dir,'seria.db'))
  const s=serwer(null,stan,undefined,undefined,klub(join(dir,'klub.db'))).listen(0,'127.0.0.1')
  await once(s,'listening')
  const origin='http://127.0.0.1:'+s.address().port
  return {
    async api(typ,sesja,q={},rewizja=0,kod=200){
      const r=await fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json'},
        body:JSON.stringify({typ,sesja,q,rewizja})})
      assert.equal(r.status,kod,typ+' • '+r.status)
      return r.json()
    },
    async stop(){
      s.close()
      s.closeAllConnections()
      await once(s,'close')
      stan.zamknij()
    }
  }
}

test('niezależne karty po odwołaniu i odnowieniu zgody nie wykonują wcześniejszych zapisów',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'one-karty-'))
  let serwis=await uruchom(dir)
  t.after(async()=>{await serwis.stop();rmSync(dir,{recursive:true})})
  const {api}=serwis
  const a=await api('demo',null,{konto:'b2'})
  const b=await api('demo',null,{konto:'b2'})
  const trener=await api('demo',null,{konto:'demo'})
  const cel={cel:'b2'}
  const wpis={...cel,klucz:'a'.repeat(32),wybor:1}
  await api('wiadomosc',trener,wpis)
  await api('zgoda',a,{tak:false})
  assert.equal((await api('kontekst',b)).rewizja,1)
  await api('skrzynka',trener,cel,1,403)
  await api('zgoda',b,{tak:true},0,409)
  await api('zgoda',a,{tak:true},1)
  await api('wiadomosc',trener,{...wpis,klucz:'b'.repeat(32)},0,409)
  await api('przeczytano',b,{nr:1},0,409)
  await api('wiadomosc',trener,wpis,null,409)
  const lista=await api('skrzynka',b,{},2)
  assert.equal(lista.wiadomosci.length,1)
  assert.ok(lista.wiadomosci[0].nowa)
  const obca=await api('zmien',trener,{org:'fit',rola:'klub'})
  await api('skrzynka',trener,cel,2,401)
  await api('skrzynka',obca,cel,0,403)
  await api('zmien',obca,{org:'fit',rola:'wlasciciel'},0,403)
  await api('zgoda',a,{tak:false},2)
  await serwis.stop()
  serwis=await uruchom(dir)
  const nowa=serwis.api
  await nowa('kontekst',b,{},0,401)
  const c=await nowa('demo',null,{konto:'demo'})
  await nowa('skrzynka',c,cel,0,403)
  const d=await nowa('demo',null,{konto:'b2'})
  assert.equal((await nowa('wlasne',d)).zgoda,false)
  await nowa('zgoda',d,{tak:true})
  const historia=await nowa('skrzynka',c,cel,1)
  assert.equal(historia.wiadomosci.length,1)
  assert.equal(historia.wiadomosci[0].tekst,lista.wiadomosci[0].tekst)
})

// Odpowiedź HTTP już istnieje, lecz jej treść jeszcze nie dotarła do renderera.
for(const alpha of [false,true])test('spóźniona odpowiedź ze skrzynki nie trafia do panelu po cofnięciu zgody'+(alpha?' • Alpha':''),async t=>{
  const dir=mkdtempSync(join(tmpdir(),'one-opoznienie-'))
  const serwis=await uruchom(dir)
  t.after(async()=>{await serwis.stop();rmSync(dir,{recursive:true})})
  const {api}=serwis
  const a=await api('demo',null,{konto:'b2'})
  const trener=await api('demo',null,{konto:'demo'})
  await api('wiadomosc',a,{klucz:'a'.repeat(32),wybor:1})
  const kod=readFileSync(new URL('./panel.mjs',import.meta.url),'utf8')
  const funkcja=kod.slice(kod.indexOf('const DLUGIE='),kod.indexOf('function wyczysc()'))
  let opoznij=false,konflikty=0
  const panel=runInNewContext(funkcja+'\napi',{
    AbortSignal,sesja:trener,rewizja:0,generacja:1,
    // Ta sama ochrona w Alpha. Zdarzenie o konflikcie nie przenosi treści odpowiedzi.
    root:{addEventListener(){}},addEventListener(){},CustomEvent,
    document:{querySelector:()=>alpha?{dataset:{api:'1'}}:null},
    dispatchEvent(e){assert.equal(e.type,'one-alpha-wynik');assert.equal(e.detail,'409');konflikty++},
    async fetch(url,opcje){
      assert.equal(url,'/v1')
      assert.equal(opcje.headers['X-One-API'],alpha?'1':undefined)
      const {typ,q,sesja,rewizja}=JSON.parse(opcje.body)
      const wynik=await api(typ,sesja,q,rewizja)
      return {ok:true,async json(){
        if(typ==='skrzynka'&&opoznij){
          assert.equal(wynik.wiadomosci.length,1)
          await api('zgoda',a,{tak:false})
        }
        return wynik
      }}
    }
  })
  assert.equal((await panel('skrzynka',{cel:'b2'})).wiadomosci.length,1)
  opoznij=true
  await assert.rejects(panel('skrzynka',{cel:'b2'}),{message:'409'})
  assert.equal(konflikty,alpha?1:0)
})

for(const typ of ['pomiary','historiaBiegow','sygnaly','otworzUwage']){
  test('Po wycofaniu zgody nie pokazuj spóźnionej odpowiedzi • '+typ,async t=>{
    const dir=mkdtempSync(join(tmpdir(),'one-zgoda-'))
    const serwis=await uruchom(dir)
    t.after(async()=>{await serwis.stop();rmSync(dir,{recursive:true})})
    const {api}=serwis
    const a=await api('demo',null,{konto:'b2'})
    const trener=await api('demo',null,{konto:'demo'})
    const cel='b2'
    await api('zlecBieg',trener,{cel,id:null,wersja:0,typ:'Interwały',data:'2026-03-03',metry:1000,
      odcinki:[{rodzaj:'Interwał',metry:1000,powtorzenia:1,przerwa:0,tempo:205}]})
    await api('pomiar',a,{plan:1,nr:0,etap:1,raz:1,metry:1000,sekundy:207})
    const zawodnik=['sygnaly','otworzUwage'].includes(typ)
    const sesja=zawodnik?await api('demo',null,{konto:cel}):trener
    let otwarcie
    if(zawodnik){
      await api('ocenaBiegu',a,{plan:1,nr:1,wersja:0,feel:'great',comment:'Po biegu',dlaTrenera:true})
      const {znacznik}=await api('pomiary',trener,{cel,plan:1})
      await api('uwagaBiegu',trener,{cel,plan:1,znacznik,tekst:'Do omówienia'})
      otwarcie={plan:1,odpowiedz:znacznik}
    }
    const kod=readFileSync(new URL('./panel.mjs',import.meta.url),'utf8')
    const funkcja=kod.slice(kod.indexOf('const DLUGIE='),kod.indexOf('function wyczysc()'))
    const panel=runInNewContext(funkcja+'\napi',{
      root:{addEventListener(){}},AbortSignal,sesja,rewizja:0,generacja:1,
      async fetch(url,opcje){
        const req=JSON.parse(opcje.body)
        const wynik=await api(req.typ,req.sesja,req.q,req.rewizja)
        return {ok:true,async json(){
          if(req.typ===typ){
            if(typ==='otworzUwage')assert.equal(wynik.tekst,'Do omówienia')
            else if(typ==='sygnaly')assert.equal(wynik.ile,1)
            else assert.equal(wynik.historia.length,1)
            await api('zgoda',a,{tak:false})
          }
          return wynik
        }}
      }
    })
    const q=zawodnik?(typ==='sygnaly'?{}:otwarcie):typ==='pomiary'?{cel,plan:1}:{cel,wersja:1,od:1}
    await assert.rejects(panel(typ,q),{message:'409'})
    await api(typ,sesja,q,0,409)
    await api(typ,sesja,q,1,403)
  })
}

test('Ocena biegu • wycofanie udostępnienia unieważnia kartę trenera, pomiar pozostaje',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'one-ocena-karty-'))
  const serwis=await uruchom(dir)
  t.after(()=>serwis.stop())
  const {api}=serwis
  const cel='b2'
  const a=await api('demo',null,{konto:cel})
  const trener=await api('demo',null,{konto:'demo'})
  const karta=await api('demo',null,{konto:'demo'})
  await api('zlecBieg',trener,{cel,id:null,wersja:0,typ:'Interwały',data:'2026-03-03',metry:1000,
    odcinki:[{rodzaj:'Interwał',metry:1000,powtorzenia:1,przerwa:0,tempo:205}]})
  await api('pomiar',a,{plan:1,nr:0,etap:1,raz:1,metry:1000,sekundy:207})
  const q={plan:1,nr:1,wersja:0,feel:'great',comment:'Po biegu',dlaTrenera:true}
  await api('ocenaBiegu',a,q,1,409)
  await api('ocenaBiegu',a,q)
  const obraz=await api('pomiary',karta,{cel,plan:1})
  assert.equal(obraz.ocena.comment,q.comment)
  const odpowiedz={cel,plan:1,znacznik:obraz.znacznik,tekst:'Spóźniona odpowiedź'}
  await api('ocenaBiegu',a,{...q,wersja:1,dlaTrenera:false})
  for(const s of [trener,karta]){
    await api('pomiary',s,{cel,plan:1},0,409)
    await api('uwagaBiegu',s,odpowiedz,0,409)
    await api('uwagaBiegu',s,odpowiedz,1,403)
    const r=await api('pomiary',s,{cel,plan:1},1)
    assert.equal(r.ocena,null)
    assert.equal(r.wpisy[0].sekundy,207)
    assert.ok(!JSON.stringify(r).includes(q.comment))
  }
  await api('ocenaBiegu',a,q,0,409)
  assert.equal((await api('pomiary',a,{plan:1})).ocena.comment,q.comment)
  assert.deepEqual((await api('pomiary',a,{plan:1})).uwagi,[])
})
