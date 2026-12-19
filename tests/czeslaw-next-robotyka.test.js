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

test('pełny tor obejmuje przeszkodę pomiędzy klatkami i po obu stronach półki',()=>{
  const przeszkoda={punkt:[1.4,1.2,.6],promien:.01};
  const s=sym(3.6,[przeszkoda]);
  przeszkoda.punkt[0]=9;
  assert.equal(s(1,0).blokada,'Kolizja');
  const bariera={punkt:[.55,.92,2.7],promien:.01};
  for(let i=0;i<6;i++) {
    const b=sym(3.6,[bariera]);
    assert.equal(b(i,0).blokada,'Kolizja');
    const w=b('tik',5000);
    assert.ok(w.pelne.every(Boolean));
    assert.equal(w.naTacy,false);
  }
  assert.equal(sym(3.6,[{punkt:[.55,.1,2.7],promien:.1}])(0,0).blokada,'');
});

test('zatrzymanie zamraża pozycję i zachowuje pierwszą przyczynę',()=>{
  const b=sym();
  b(1,0);
  const a=b('tik',1234);
  const chwyt=a.chwyt.slice();
  a.chwyt.fill(8);
  a.bark.fill(9);
  const w=b('rozlaczenie',1300);
  assert.deepEqual(w.chwyt,chwyt);
  assert.deepEqual(w.bark,[1.05,1.9,0]);
  assert.equal(b('stop',1800).blokada,'rozlaczenie');
  assert.deepEqual(b('tik',8000).chwyt,chwyt);
  assert.equal(b('tik',8001).naTacy,false);
  assert.equal(w.pelne[1],false);
});

test('niepoprawna geometria nie uruchamia symulacji',()=>{
  for(const z of [null,[null],Array(1),[{punkt:[0,0,0],promien:0}],
    [{punkt:[0,0,NaN],promien:1}],[{punkt:Array(3),promien:1}]]) {
    assert.throws(()=>sym(3.6,z),RangeError);
  }
});

test('odbiór w czasie powrotu nie odtwarza przedmiotu na tacy',()=>{
  const b=sym();
  b(0,0);
  assert.equal(b('tik',1200).ladunek,0);
  assert.equal(b('odbierz',1500).ladunek,0);
  assert.equal(b('tik',2800).naTacy,true);
  assert.equal(b('odbierz',2900).ladunek,null);
  assert.equal(b('tik',4200).naTacy,false);
  assert.equal(b('tik',4300).ladunek,null);
});
test('gest zatrzymuje się w chwili awarii',()=>{
  const b=sym();
  b('machanie',0);
  const a=b('tik',600);
  assert.deepEqual(b('awaria',610).reka,a.reka);
});
