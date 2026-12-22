// Port odbiorowy do dostarczenia przez gospodarza w izolowanej kopii.
// Ten plik nie uruchamia żadnej operacji na uruchomionym serwerze.
import {pathToFileURL} from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
// 400: serwer nie zna pola, którym próbujemy wskazać cudze konto. Tak samo jak w QA03.
const odmowa=async(p,kod=401)=>assert.equal((await p).status,kod)

test('B10 • kopia i zamknięcie tożsamości na syntetycznej kopii',async t=>{
  const {probaB10}=await import(pathToFileURL(process.cwd()+'/one/convergence/proba-b10.mjs'))
  const f=await probaB10(t,{syntetyczne:true})
  const {a,b,obca,druga,moderator}=f.sesje
  assert.ok(a&&b&&obca&&druga&&moderator&&new Set([a,b,obca,druga,moderator]).size===5)
  const prawda=await f.oczekiwane()
  assert.ok(prawda.a.zdarzenia.length&&prawda.b.zdarzenia.length&&prawda.obca.zdarzenia.length)
  assert.notDeepEqual(prawda.a,prawda.b)
  assert.notDeepEqual(prawda.a,prawda.obca)
  const kopia=async(s,oczekiwane)=>{
    const r=await f.eksport(s,{})
    assert.equal(r.status,200)
    assert.deepEqual(r.dane,oczekiwane)
  }
  await kopia(a,prawda.a)
  await kopia(druga,prawda.a)
  await kopia(obca,prawda.obca)
  assert.deepEqual(prawda.a.zdarzenia,prawda.obca.zdarzenia)
  for(const s of [b,moderator]){
    await odmowa(f.eksport(s,{konto:prawda.a.konto}),403)
    await odmowa(f.zamknij(s,{konto:prawda.a.konto,dowod:await f.potwierdz(s),klucz:'cudze'}),403)
  }
  for(const s of [b,moderator,obca]){
    await odmowa(f.eksport(s,{konto:prawda.a.konto,org:prawda.a.org}),400)
    await odmowa(f.zamknij(s,{konto:prawda.a.konto,org:prawda.a.org,klucz:'cudze'}),400)
  }
  await odmowa(f.zamknij(a,{klucz:'bez-potwierdzenia'}),400)
  await kopia(a,prawda.a)
  const dowod=await f.potwierdz(a)
  const q={dowod,klucz:'zamknij'}
  await odmowa(f.zamknij(b,q))
  const r=await f.zamknij(a,q)
  assert.ok([200,202].includes(r.status))
  for(const s of [a,druga,obca]){
    await odmowa(f.eksport(s,{}))
    await odmowa(f.zamknij(s,q))
    await odmowa(f.obraz(s))
  }
  await f.restart()
  await f.wznow()
  await f.wznow()
  await odmowa(f.wejdz(prawda.a.konto))
  await kopia(await f.noweB(),prawda.b)
  const wynik=await f.kontrola()
  assert.equal(wynik.zamkniecia,1)
  assert.equal(wynik.publiczneZdjecia,0)
  assert.equal(wynik.aktywneSesje,0)
  assert.equal(wynik.zgodyAktywne,0)
  assert.equal(wynik.integralnoscGenesis,true)
  assert.equal(wynik.niezgodneZRetencja,0)
})
