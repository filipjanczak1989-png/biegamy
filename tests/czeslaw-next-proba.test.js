const test = require('node:test');
const assert = require('node:assert/strict');
const modul = import('../czeslaw-next/produkt/proba.mjs');

test('pozycja to suma kroków także przy zmianach tempa',async()=>{
  const {proba} = await modul;
  const b = proba('czas',true);
  let dystans = 0;
  for(let t=1;t<=600;t++) {
    dystans+=1000/(330+12*Math.sin(t/36));
    assert.ok(Math.abs(b.krok(true,true).m-dystans)<1e-6);
  }
  assert.equal(b.historia.length,300);
  assert.equal(b.stop().ms,600000);
});
test('krótka luka, powrót, pauza i stop nie dodają nieznanej drogi',async()=>{
  const {proba} = await modul;
  const b = proba('czas',true);
  const a = b.krok(true,true);
  const luka = b.krok(false,false);
  assert.equal(luka.m,a.m);
  assert.equal(luka.bpm,null);
  assert.deepEqual(b.historia[1],[null,null,330]);
  assert.equal(b.replay().klatka(1).roznica,null);
  const c=b.krok(true,true);
  assert.ok(c.m-a.m>2 && c.m-a.m<4);
  b.pauza();
  assert.equal(b.krok(true,true).ms,3000);
  b.wznow();
  assert.equal(b.krok(true,true).ms,4000);
  b.stop();
  assert.equal(b.krok(true,true).ms,4000);
});
test('powtórka porównuje próbkę z jej etapem',async()=>{
  const {proba}=await modul;
  const b=proba('przebiezki',true);
  for(let t=0;t<16;t++) b.krok(true,true);
  const r=b.replay();
  for(const [i,cel] of [[14,270],[15,390]]) {
    assert.equal(r.klatka(i).roznica,Math.round(r.klatka(i).tempo-cel));
  }
});
test('wszystkie plany dochodzą do mety wyłącznie po akceptacji przykładu',async()=>{
  const {proba,nazwyBiegow,rozpiska}=await modul;
  assert.equal(Object.keys(nazwyBiegow).length,11);
  assert.throws(()=>proba('constructor',true));
  for (const id of Object.keys(nazwyBiegow)) {
    assert.match(rozpiska(id),/s\/km/);
    assert.throws(()=>proba(id,false));
    const b=proba(id,true);
    let s;
    for(let i=0;i<6000 && !s?.zakonczony;i++) s=b.krok(true,true);
    assert.ok(s.zakonczony,id);
    assert.equal(s.etap,b.liczba);
  }
});
