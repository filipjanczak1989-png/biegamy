import test from 'node:test'
import assert from 'node:assert/strict'
import {probaB10} from './convergence/proba-b10.mjs'

// Kontrakt B10 zaproponowała Astra Cloud. Tu ta sama fabryka, którą uruchamia jej zestaw odbiorowy, i dodatkowo
// dowód, że kontrola po usunięciu nie jest pusta: przed usunięciem każda z tych liczb jest niezerowa.
test('B10: kopia całego konta zgodna z niezależnym zapisem, cudze próby odrzucone, usunięcie wszędzie i na zawsze',async t=>{
  await assert.rejects(probaB10(t),/syntetycznych/)
  const f=await probaB10(t,{syntetyczne:true}),{a,b,obca,druga,moderator}=f.sesje,wzor=f.oczekiwane()
  assert.deepEqual([...new Set(wzor.a.zdarzenia.map(z=>z.org))].sort(),['Klub Południe','Klub Północ',null].sort(),'kopia obejmuje obie organizacje')
  for(const [sesja,w] of [[a,wzor.a],[druga,wzor.a],[obca,wzor.obca],[b,wzor.b]]){
    const r=await f.eksport(sesja)
    assert.deepEqual([r.status,r.dane],[200,w])
  }
  const przed=await f.kontrola()
  assert.deepEqual({...przed,aktywneSesje:przed.aktywneSesje>=6,niezgodneZRetencja:przed.niezgodneZRetencja>5},
    {aktywneSesje:true,integralnoscGenesis:true,niezgodneZRetencja:true,zamkniecia:0,publiczneZdjecia:1,zgodyAktywne:2})
  const {konto}=wzor.a
  for(const s of [b,moderator]){
    assert.equal((await f.eksport(s,{konto})).status,403)
    assert.equal((await f.zamknij(s,{konto,klucz:'cudze',dowod:f.potwierdz(s)})).status,403)
    assert.equal((await f.zamknij(s,{klucz:'cudze',dowod:f.potwierdz(a)})).status,401,'cudze hasło')
  }
  assert.equal((await f.zamknij(a,{klucz:'bez-hasla'})).status,400)
  assert.equal((await f.obraz(a)).status,200)
  const q={dowod:f.potwierdz(a),klucz:'zamknij'}
  assert.equal((await f.zamknij(b,q)).status,401,'nieudana próba nie zużywa dowodu właścicielki')
  assert.deepEqual(await f.zamknij(a,q),{status:200,dane:{usuniete:true,gotowe:true}})
  for(const s of [a,druga,obca])assert.deepEqual([(await f.eksport(s)).status,(await f.zamknij(s,q)).status,(await f.obraz(s)).status],[401,401,401])
  await f.restart()
  assert.deepEqual([f.wznow(),f.wznow()],[0,0],'po restarcie nie ma czego dokańczać')
  assert.equal((await f.wejdz(konto)).status,401)
  assert.deepEqual((await f.eksport(await f.noweB())).dane,wzor.b,'druga osoba nic nie straciła')
  assert.deepEqual(await f.kontrola(),{aktywneSesje:0,integralnoscGenesis:true,niezgodneZRetencja:0,zamkniecia:1,publiczneZdjecia:0,zgodyAktywne:0})
})
