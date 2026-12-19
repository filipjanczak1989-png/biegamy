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
test('awaria i wznowienie nie sklejają trasy ani nie odtwarzają pulsu',()=>{
  const b=urzadzenie(o);
  for(let i=1;i<=340;i++) b(e(i));
  const k=b(e(341,'kolo'));
  assert.equal(k.ms,341000);
  const c=urzadzenie({...o,zapis:JSON.parse(JSON.stringify(k.zapis)),teraz:500000});
  const w=c(e(501));
  assert.equal(w.ms,k.ms);
  assert.equal(w.bpm,null);
  assert.equal(w.pauza,true);
  c(e(503,'wznow'));
  assert.equal(c(e(504)).m,k.m);
  assert.ok(c(e(505)).m>k.m);
});
test('odrzucone sprzeczne agregaty, ukryty ślad i uszkodzone międzyczasy',()=>{
  const b=urzadzenie(o);
  for(let i=1;i<=340;i++) b(e(i));
  const zapis=b(e(341,'kolo')).zapis;
  for(const z of [{klucz:zapis.klucz},false,{},0]) {
    assert.throws(()=>urzadzenie({...o,zapis:z}));
  }
  for(const zmien of [
    s=>{s.gps={};},s=>{s.ms=-1;},s=>{s.odM=1;},s=>{s.zakonczony=true;},
    s=>{s.probkiBpm=0;},s=>{s.sumaBpm=1;},s=>{s.kilometry=[];},
    s=>{s.kilometry[0].metr=1001;},s=>{s.kilometry[0].odcinek=0;},
    s=>{s.okrazenia[0].m+=1;},s=>{s.okrazenia[0].ms+=1;},
    s=>{s.okrazenia.push(s.okrazenia[0]);},s=>{s.okrazenia[0].lat=0;},
  ]) {
    const z=structuredClone(zapis);
    zmien(z.stan);
    assert.throws(()=>urzadzenie({...o,zapis:z}));
  }
});
test('komunikat także przy przeskoczeniu progu 200 m i kopia planu',()=>{
  const plan=[{metry:501}];
  const b=urzadzenie({...o,plan,zatwierdzony:true});
  plan[0].metry=100;
  const komunikaty=[];
  for(let i=1;i<=140;i++) {
    const w=b(e(i));
    if(w.komunikat) komunikaty.push(w.komunikat);
  }
  assert.deepEqual(komunikaty,['Zostało około 200 metrów odcinka.']);
});
test('po błędzie otwarcia WebView nie kieruje zdarzeń do poprzedniego biegu',async()=>{
  await import('../czeslaw-next/android/telefon.mjs');
  globalThis.otworz(null,0);
  assert.equal(globalThis.przyjmij(e(1)),null);
  const tik={nr:1,t:1000,typ:'pomiar'};
  assert.equal(globalThis.przyjmij(tik).ms,1000);
  assert.throws(()=>globalThis.otworz({},0));
  assert.equal(globalThis.przyjmij({...tik,nr:2}),null);
});
