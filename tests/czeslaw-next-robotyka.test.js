const test=require('node:test');
const assert=require('node:assert/strict');
let sym;
test.before(async()=>{sym=(await import('../czeslaw-next/robotyka/model.mjs')).stanowisko3d;});
test('sześć gniazd, pojedynczy przedmiot, tacka i brak zapasu',()=>{
  for (let i=0;i<6;i++) {
    const s=sym();
    s(i,0);
    for(let t=10;t<=4000;t+=10) assert.equal(s('tik',t).blokada,'');
    assert.equal(s('tik',4000).naTacy,true);
    assert.equal(s((i+1)%6,4100).stan,'Opróżnij tackę');
    s('odbierz',4200);
    assert.equal(s(i,4300).stan,'Puste gniazdo');
  }
});
test('zasięg, awarie i nieodwracalna blokada',()=>{
  assert.equal(sym(1)(0,0).blokada,'Poza zasięgiem');
  for(const akcja of ['przeszkoda','awaria','rozlaczenie','stop']) {
    const s=sym();
    s(1,0);
    const stan=s(akcja,500);
    assert.ok(stan.blokada);
    assert.equal(s(1,5000).blokada,stan.blokada);
    assert.equal(s('tik',9000).naTacy,false);
  }
});
test('brak komend przegubów, zatwierdzone gesty',()=>{
  const s=sym();
  assert.deepEqual(s({kat:10},0).reka,[-1.6,1.15,1.3]);
  s('machanie',0);
  assert.ok(s('tik',600).reka[1]>2);
});
