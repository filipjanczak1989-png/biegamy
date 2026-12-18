const test=require('node:test');
const assert=require('node:assert/strict');
let urzadzenie,typy,eksport,symulator;
test.before(async()=>{
  ({urzadzenie,typy,eksport}=await import('../czeslaw-next/android/most.mjs'));
  ({symulator}=await import('../czeslaw-next/run/bieg.mjs'));
});
const o={zrodlo:'symulator',rodzaj:'Spokojny',progi:{tempo:[430,400,350,300],tetno:[120,140,160,180]}};
const e=(nr,typ='pomiar')=>({zrodlo:o.zrodlo,nr,t:nr*1000,typ,...symulator(nr)});
test('pełny kilometr, bieżące tempo i strefy, brak trasy w zapisie',()=>{
  const krok=urzadzenie(o);
  let w;
  for(let i=1;i<=340;i++) w=krok(e(i));
  assert.equal(w.zapis.stan.kilometry.length,1);
  assert.equal(Math.round(w.srednie),331);
  assert.equal(w.strefy.tetno,3);
  assert.equal(w.strefy.tempo,4);
  assert.doesNotMatch(JSON.stringify(w.zapis),/lat"|lon"|gps"/);
  assert.equal(krok(e(341,'kolo')).zapis.stan.okrazenia.length,1);
  assert.equal(krok(e(342,'stop')).koniec,true);
  assert.equal(krok(e(343)),null);
});
test('odtworzenie w pauzie i twarde rozdzielenie źródeł',()=>{
  const krok=urzadzenie(o);
  const a=krok(e(1));
  assert.equal(krok(e(1)),null);
  assert.equal(krok({...e(2),zrodlo:'telefon'}),null);
  assert.throws(()=>urzadzenie({...o,zapis:a.zapis,zrodlo:'telefon'}));
  const po=urzadzenie({...o,zapis:a.zapis});
  assert.equal(po(e(200)).ms,a.ms);
  assert.equal(po(e(201,'wznow')).pauza,false);
  assert.equal(po(e(202)).m,a.m);
});
test('brak pomiaru, utrata łączności i jawny plan',()=>{
  const krok=urzadzenie(o);
  krok(e(1));
  assert.ok(krok(e(2)).chwilowe);
  const w=krok({...e(20),gps:undefined,bpm:undefined});
  assert.equal(w.bpm,null);
  assert.equal(w.chwilowe,null);
  assert.equal(w.strefy.tempo,null);
  assert.equal(w.kadencja,null);
  assert.equal(w.wysokosc,null);
  assert.throws(()=>urzadzenie({...o,plan:[{metry:100}]}));
  assert.throws(()=>urzadzenie({...o,plan:[{metry:100}],zatwierdzony:1}));
  for (const rodzaj of typy) assert.ok(urzadzenie({...o,rodzaj,plan:[{metry:200}],zatwierdzony:true}));
});
test('eksport odmawia brakującej trasy lub pomieszanej kolejności',()=>{
  assert.throws(()=>eksport([],'telefon'));
  const p={lat:0,lon:0,t:1000};
  assert.throws(()=>eksport([p,p],'symulator'));
  assert.match(eksport([p],'symulator').gpx,/<name>symulator<\/name>/);
});