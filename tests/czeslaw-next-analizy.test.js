const test=require('node:test');
const assert=require('node:assert/strict');
let a;
test.before(async()=>{a=await import('../czeslaw-next/analizy/fakty.mjs');});
test('okresy i jawne luki, brak przyszłych wyników',()=>{
  const h=a.atrapa();
  const r=a.analiza(h,'2026-04-26',30);
  assert.equal(r.tygodnie.length,8);
  assert.equal(r.rok.liczba,40);
  assert.deepEqual(r.rok.rekordy,[[10,2460]]);
  assert.equal(r.rok.braki.length,1);
  assert.equal(r.dzien.liczba,1);
  assert.equal(r.rok.strefy.reduce((a,b)=>a+b),40);
  assert.deepEqual(a.analiza(h,'2026-04-25',30).rok.starty,[]);
  assert.throws(()=>a.analiza(h,'2025-02-29'));
});
test('rekord tylko przy zgodnych pomiarach',()=>{
  const w={...a.atrapa().at(-1),czasS:1};
  const r=a.okresDanych([w],w.dzien,w.dzien);
  assert.deepEqual(r.rekordy,[]);
  assert.equal(r.braki.length,1);
});
test('podobieństwo nie zgaduje braków',()=>{
  const w=a.atrapa()[0];
  assert.deepEqual(a.podobne({...w,tetno:w.tetno+3,tempo:'5:00'},w),{zmianaTempa:-20,zmianaTetna:null});
  assert.equal(a.podobne({...w,tetno:null},w),null);
  assert.equal(a.podobne({...w,km:30},w),null);
});
test('konsultacja wymaga jawnego potwierdzenia, 634 zamknięta przy braku zgód',async()=>{
  assert.equal(await a.konsultacja('plan',()=>1).zatwierdz(),false);
  assert.equal(await a.konsultacja('plan',()=>true).zatwierdz(),true);
  assert.equal(await a.przyklad634([]),false);
  assert.equal(await a.przyklad634(globalThis.BM_ZGODA_ANALIZY.NUMERY),true);
});
test('publiczne wyjście wyłącznie dla zatwierdzonych sum',()=>{
  assert.equal(a.wydarzenie({metry:1500,cel:3000}),null);
  assert.deepEqual(a.wydarzenie({metry:1500,cel:3000,zatwierdzone:true,tekst:'x'}),
    {km:1.5,procent:50,osiagniety:false});
});
