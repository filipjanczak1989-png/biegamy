const test=require('node:test');
const assert=require('node:assert/strict');
let plan,sesja,oddech,widoki;
test.before(async()=>({plan,sesja,oddech,widoki}=await import('../czeslaw-next/body/sesja.mjs')));
test('pełny katalog Vision, program 622 i strony',()=>{
  const lista=plan({program:'obwod',kamera:true});
  assert.equal(lista.length,11);
  for (const e of lista) assert.ok(widoki[e.id]);
  assert.ok(plan({program:'core'}).length);
  assert.throws(()=>plan({zestaw:['superman'],kamera:true}));
  assert.throws(()=>plan({grupa:true,kamera:true,program:'obwod'}));
  const dwie=plan({zestaw:['wykrok'],strony:true,serie:2,rundy:2});
  assert.equal(dwie.length,8);
  assert.equal(dwie[1].strona,'prawa');
});
test('pokaz, praca, pauza, odpoczynek, wznowienie i wynik',()=>{
  let t=0;
  const s=sesja({zestaw:['przysiad','deska'],powtorzenia:1,przerwa:2,sekundy:5},()=>t);
  assert.equal(s.krok('dodaj').wartosc,0);
  t=5000;
  assert.equal(s.krok().faza,'praca');
  s.krok('pauza');
  assert.equal(s.krok('dodaj').wartosc,0);
  s.krok('wznow');
  assert.equal(s.krok('dodaj').faza,'przerwa');
  t+=2000;
  assert.equal(s.krok().faza,'pokaz');
  t+=5000;
  s.krok();
  s.krok('pauza');
  t+=20000;
  s.krok('wznow');
  assert.equal(s.krok().wartosc,0);
  t+=5000;
  assert.equal(s.krok().wykonane,2);
  assert.equal(s.raport()[1].wynik,5);
});
test('grupa działa wyłącznie zegarem, kamera odmawia niepewnych pomiarów',()=>{
  let t=0;
  const o={zestaw:['przysiad'],sekundy:1};
  const g=sesja({...o,grupa:true},()=>t);
  const k=sesja({...o,kamera:true},()=>t);
  t=5000;
  g.krok();
  k.krok();
  t+=1000;
  assert.equal(g.krok().wykonane,1);
  assert.equal(k.krok('dodaj').wartosc,0);
  assert.match(k.krok('obraz',[{},{}],5).widok,/jedna/);
  assert.equal(k.krok('obraz',[],300).wartosc,0);
  assert.equal(k.krok('stop').faza,'koniec');
  assert.equal(k.krok('dodaj').wykonane,0);
});
test('zamknięty zbiór rytmów, brak dowolnych nazw i niezatwierdzonych faz',()=>{
  for(const id of ['wim','hof','WHM','wim-hof','zimno','wlasny','constructor',null]) {
    assert.throws(()=>oddech(id,()=>0));
  }
  for(const id of ['box','478','spokojny','przepona','wydech','wlasny']) {
    let t=0;
    const s=oddech(id,()=>t,{zatwierdzony:true,wdech:4,wydech:5});
    assert.equal(s.start().faza,'Wdech');
    t=4000;
    assert.notEqual(s.krok().faza,'Wdech');
    const p=s.pauza();
    t+=600000;
    assert.equal(s.wznow().pozostalo,p.pozostalo);
    assert.equal(s.stop().stan,'stop');
  }
});

function punkty(dol = false) {
  const p = Array(17).fill(null);
  p[0] = { x: 200, y: 30, score: 1 };
  const uklad = dol ? [[200, 80], [200, 240], [280, 240], [280, 320]] :
    [[200, 80], [200, 160], [200, 240], [200, 320]];
  for (const [j, i] of [5, 11, 13, 15].entries()) p[i] = { x: uklad[j][0], y: uklad[j][1], score: 1 };
  return p;
}
test('kamera zalicza cykl po wyproście, ale nie po luce, drugiej osobie ani przeciążeniu',()=>{
  let t=0;
  const s=sesja({zestaw:['przysiad'],kamera:true,powtorzenia:1},()=>t);
  t=5000;
  s.krok();
  function seria(dol) {
    for(let i=0;i<15;i++) {
      t+=90;
      s.krok('obraz',[{score:0.9,keypoints:punkty(dol)}],30);
    }
  }
  seria(false);
  for(const [dt,wiek,ile] of [[300,40,1],[70,300,1],[80,40,2]]) {
    seria(true);
    t+=dt;
    s.krok('obraz',Array(ile).fill({score:.9,keypoints:punkty(true)}),wiek);
    seria(false);
    assert.equal(s.stan().wykonane,0);
  }
  seria(true);
  seria(false);
  assert.equal(s.stan().wykonane,1);
});
