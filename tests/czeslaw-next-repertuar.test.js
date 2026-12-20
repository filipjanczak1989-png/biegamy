const test=require('node:test');
const assert=require('node:assert/strict');
const modul=import('../czeslaw-next/produkt/repertuar.mjs');

test('150 odrębnych kwestii bez danych z zewnątrz',async()=>{
  const {kwestieStudia}=await modul;
  assert.ok(Object.isFrozen(kwestieStudia));
  const teksty=Object.values(kwestieStudia);
  assert.equal(teksty.length,150);
  assert.equal(new Set(teksty).size,150);
  for(const t of teksty) {
    assert.ok(t.length>5 && t.length<110);
    assert.doesNotMatch(t,/[<>@\u2013\u2014]|https?:|\b(?:ai|wim|hof)\b/i);
  }
});
test('każda grupa wyczerpuje pulę i nie powtarza kwestii na granicy cykli',async()=>{
  const {repertuar,kwestieStudia}=await modul;
  let i=0;
  const r=repertuar(()=>++i%10===1 && i>10 ? .9999 : 0);
  assert.throws(()=>r('constructor'));
  for(const grupa of new Set(Object.keys(kwestieStudia).map(k=>k.split('_')[1]))) {
    let ostatnia;
    for(let cykl=0;cykl<3;cykl++) {
      const pula=new Set();
      for(let j=0;j<10;j++) {
        const id=r(grupa);
        assert.ok(kwestieStudia[id]);
        assert.notEqual(id,ostatnia);
        ostatnia=id;
        pula.add(id);
      }
      assert.equal(pula.size,10);
    }
  }
});
test('kanał nadal odrzuca tekst dowolny i nie odtwarza obcych wypowiedzi',async()=>{
  const {kanal}=await import('../czeslaw-next/produkt/system.mjs');
  const {repertuar,kwestieStudia}=await modul;
  let napis='';
  const m=kanal({clearTimeout},{mowa:false},t=>napis=t,()=>{});
  const klucz=repertuar()('zart');
  assert.equal(m.powiedz(klucz),true);
  assert.equal(napis,kwestieStudia[klucz]);
  assert.equal(m.powiedz('studio_zart_999'),false);
  assert.equal(m.powiedz('__proto__'),false);
  assert.equal(m.powiedz(napis),false);
});
