const test=require('node:test');
const assert=require('node:assert/strict');
let zestawy,ruchy,sylwetka,sesja,plan,nazwa;
test.before(async()=>{
  ({zestawy,ruchy}=await import('../czeslaw-next/body/biblioteka.mjs'));
  ({sylwetka}=await import('../czeslaw-next/body/sylwetka.mjs'));
  ({sesja,plan,nazwa}=await import('../czeslaw-next/body/sesja.mjs'));
  await import('../czeslaw-next/body/rysunki.js');
});
test('40 ruchów ma nazwę, wariant, ograniczenie, pokaz i dawkę',()=>{
  assert.equal(Object.keys(ruchy).length,40);
  for(const [id,k] of Object.entries(ruchy)) {
    assert.ok(nazwa(id));
    for(const v of [k.opis,k.rada,k.latwiej,k.ograniczenie]) assert.ok(v.length>8);
    assert.ok(plan({zestaw:[id]})[0].cel>0);
    if(k.nazwa) assert.throws(()=>plan({zestaw:[id],kamera:true}));
    else assert.ok(['birdDog','wspinaczka'].includes(id)||globalThis.BM_CWICZENIA_ANIMACJE.opisy[id==='deska'?'plank':id]);
  }
});
test('22 dodatkowe animacje mają poprawne klatki i wersję bez ruchu',()=>{
  let liczba=0;
  for(const [id,k] of Object.entries(ruchy)) {
    if(!k.nazwa) continue;
    liczba++;
    for(const ruch of [true,false]) {
      const wezly=[];
      const d={createElementNS(ns,tag){
        assert.equal(ns,'http://www.w3.org/2000/svg');
        const el={tag,setAttribute(n,v){this[n]=v;},append(){}};
        wezly.push(el);
        return el;
      }};
      assert.equal(sylwetka(id,ruch,d).role,'img');
      const animacje=wezly.filter(x=>x.tag==='animate');
      assert.equal(animacje.length>0,ruch,id);
      for(const a of animacje) {
        const fazy=a.values.split(';');
        assert.equal(fazy.length,5);
        assert.equal(fazy[0],fazy[4]);
        for(const f of fazy) assert.doesNotMatch(f,/NaN|undefined|Infinity/);
      }
    }
  }
  assert.equal(liczba,22);
});
test('zestawy obejmują cały czas łącznie z pokazami i przerwami',()=>{
  assert.equal(Object.keys(zestawy).length,5);
  for(const n of [5,10,15,20,30]) {
    const program='min'+n;
    let ms=0;
    const s=sesja({program},()=>ms);
    const etapy=plan({program});
    assert.equal(etapy.length,n);
    assert.throws(()=>plan({program,kamera:true}));
    for(const e of etapy) {
      assert.equal(s.stan().faza,'pokaz');
      ms+=5000;
      assert.equal(s.krok().faza,'praca');
      ms+=e.cel*1000;
      const w=s.krok();
      if(e.przerwa) {
        assert.equal(w.faza,'przerwa');
        ms+=e.przerwa*1000;
        s.krok();
      }
    }
    assert.equal(s.stan().faza,'koniec');
    assert.equal(ms,n*60000);
    assert.equal(s.stan().wykonane,n);
  }
});
