const test=require('node:test');
const assert=require('node:assert/strict');
let publiczne,wyzwanie,powtorka;
test.before(async()=>{
  ({publiczne,wyzwanie,powtorka}=await import('../czeslaw-next/produkt/klub.mjs'));
  await import('../js/odznaki-akcji.mjs');
});
test('nakładka nie pobiera liczb z niezatwierdzonego źródła',()=>{
  const d={zatwierdzone:true,metry:100,cel:200,tekst:'pominięte'};
  assert.equal(publiczne(d),null);
  assert.equal(publiczne(d,async()=>true),null);
  assert.equal(publiczne({...d,zatwierdzone:false},()=>true),null);
  assert.deepEqual(publiczne(d,()=>true),{km:.1,procent:50,osiagniety:false});
});
test('tylko podgląd odznak istniejącego katalogu',()=>{
  const r={razem:{km:100},procentCelu:100};
  const w=wyzwanie(r,globalThis.BM_ODZNAKI_AKCJI.LISTA);
  assert.equal(w.cel,true);
  assert.equal(w.progi.length,2);
  assert.equal(wyzwanie({razem:{km:null}},[]),null);
});
test('powtórka nie interpoluje luki i nie modyfikuje pomiarów',()=>{
  const p=[[320,100],[null,null],[300,120],[330,null]];
  const r=powtorka(p,330);
  p[0][0]=200;
  assert.equal(r.klatka(0).roznica,-10);
  assert.equal(r.klatka(1).roznica,null);
  assert.equal(r.klatka(2).klucz,'zaSzybko');
  assert.equal(r.klatka(3).klucz,'brakPulsu');
  assert.equal(r.klatka(4),null);
});
