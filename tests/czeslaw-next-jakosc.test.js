const test=require('node:test');
const assert=require('node:assert/strict');
const modul=import('../czeslaw-next/produkt/jakosc.mjs');
const etap={czas:false,cel:5,wynik:5,zrodlo:'własne'};
test('wynik przykładu bez punktów i bez zapisu podwójnego',async()=>{
  const r=(await modul).rejestrProb();
  const a=r.otworz('A');
  assert.equal(a.zapisz([{...etap,punkty:[1]}]),true);
  assert.equal(a.zapisz([etap]),false);
  const x=a.odczyt();
  assert.deepEqual(x,{profil:'A',demo:true,etapy:[{wykonano:5,jednostka:'powt.'}]});
  x.etapy.length=0;
  assert.equal(a.odczyt().etapy.length,1);
  r.wyczysc();
  assert.equal(a.odczyt(),null);
});
test('druga osoba, niepełna seria, grupa i niepoprawne wejście',async()=>{
  const r=(await modul).rejestrProb();
  const a=r.otworz('A');
  const b=r.otworz('B');
  assert.equal(a.zapisz([etap]),false);
  for(const z of [[],[null],[{...etap,wynik:4}],[{...etap,zrodlo:'zegar grupy'}],[{...etap,wynik:NaN}]]) {
    assert.equal(b.zapisz(z),false);
  }
  assert.equal(b.zapisz([{...etap,czas:true}]),true);
  assert.throws(()=>r.otworz('C'));
  assert.equal(b.odczyt(),null);
});
test('wolne klatki wydłużają odpoczynek bez osłabiania limitu',async()=>{
  const r=(await modul).regulator();
  assert.equal(r(20,20,'cpu'),20);
  assert.equal(r(5,400,'wasm'),100);
  assert.equal(r(5,20,'wasm'),81);
  assert.equal(r(5,20,'webgl'),5);
  assert.equal(r(200,20,'cpu'),200);
});
test('pasek zawiera metryki, bez punktów lub wymyślonych zer FPS',async()=>{
  const {pasek}=await modul;
  const s=pasek({stan:'aktywna',model:'gotowy',backend:'wasm',p95:98,pominiete:7,punkty:'tajne'});
  assert.match(s,/brak FPS.*98.0.*Odrzucone · 7/);
  assert.doesNotMatch(s,/tajne/);
  assert.match(pasek(null),/wyłączona/);
});
