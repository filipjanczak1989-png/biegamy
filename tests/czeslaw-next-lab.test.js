const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const lab=require('../czeslaw-next/lab/serwer.cjs');
const lista=require('../czeslaw-next/lab/pliki.json');
const produkt=require('../czeslaw-next/produkt/serwer.cjs');
test('manifest pełny, jednoznaczny, tylko https i kontrola pochodzenia',()=>{
  assert.equal(new Set(lista.map(w=>w.plik)).size,23);
  for(const w of lista) {
    assert.match(w.sha256,/^[a-f0-9]{64}$/);
    assert.ok(w.url.startsWith('https://'));
  }
  assert.throws(()=>lab.zasob({...lista[0],plik:'../x'}),/Nieznany/);
  assert.throws(()=>lab.zasob({...lista[0],url:'https://example.org/a'}),/Nieznany/);
  assert.throws(()=>lab.zasob({...lista[0],sha256:'0'.repeat(64)}),/Brak|Niezgodność/);
});
test('laboratorium nie może otworzyć urządzeń ani pobierać obcego kodu',async t=>{
  const s=lab.serwer();
  await new Promise(ok=>s.listen(0,'127.0.0.1',ok));
  t.after(()=>s.close());
  const adres='http://127.0.0.1:'+s.address().port;
  const r=await fetch(adres+'/');
  assert.match(r.headers.get('permissions-policy'),/camera=\(\)/);
  assert.doesNotMatch(r.headers.get('content-security-policy'),/https|unsafe-inline|'unsafe-eval'/);
  assert.equal((await fetch(adres+'/pliki.json')).status,404);
  const kod=await (await fetch(adres+'/pomiar.js')).text();
  assert.doesNotMatch(kod,/getUserMedia|localStorage|sendBeacon/);
});
test('worker produktu korzysta tylko z lokalnych plików',async t=>{
  const s=produkt.serwer(new Map([['proba.wasm',Buffer.alloc(1)]]));
  await new Promise(ok=>s.listen(0,'127.0.0.1',ok));
  t.after(()=>s.close());
  const url='http://127.0.0.1:'+s.address().port;
  const r=await fetch(url+'/czeslaw-next/profil/szybki.js');
  const csp=r.headers.get('content-security-policy');
  assert.match(csp,/connect-src 'self'$/);
  assert.doesNotMatch(csp,/https|unsafe-inline|'unsafe-eval'/);
  assert.equal((await fetch(url+'/wagi/proba.wasm')).headers.get('content-type'),'application/wasm');
  const kod=fs.readFileSync(path.join(__dirname,'../czeslaw-next/produkt/system.mjs'),'utf8');
  assert.match(kod,/new URL\('\/wagi\/',location.origin\)/);
});

test('wagi po kompresji zachowują bajty, uszkodzone archiwum odpada',()=>{
  const dane=Buffer.from([0,2,4,0,9,10,255]);
  for(const plik of ['a.bin','b.task','c.onnx']) {
    const wynik=lab.spakuj(plik,dane);
    assert.deepEqual([...wynik.subarray(0,2)],[31,139]);
    assert.deepEqual(lab.odczytaj(plik,wynik),dane);
    wynik[wynik.length-1]^=1;
    assert.throws(()=>lab.odczytaj(plik,wynik));
  }
  assert.equal(lab.spakuj('d.js',dane),dane);
});
