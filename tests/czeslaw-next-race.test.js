const test = require('node:test');
const assert = require('node:assert/strict');
let strategiaPlus, zawody, czasPlanu, symuluj;
test.before(async () => {
  ({ strategiaPlus, zawody, czasPlanu, symuluj } = await import('../czeslaw-next/race/etapy.mjs'));
});
const p = { format:'5km', tempo:360, petla:400, zatwierdzona:true, elektronika:true, gps:true, glos:true };
test('formaty i odmowa bez potwierdzenia', () => {
  for (const [format,m] of Object.entries({'5km':5000,'10km':10000,polmaraton:21097.5,
    maraton:42195,'50km':50000,'100km':100000,'100mil':160934.4,dystans:1234})) {
    assert.equal(strategiaPlus({...p,format,metry:1234}).meta,m);
  }
  for (const h of [6,12,24,48]) assert.equal(strategiaPlus({...p,format:h+'h'}).limit,h*3600);
  assert.equal(strategiaPlus({...p,format:'dni',dni:3}).limit,259200);
  assert.throws(()=>zawody({...p,zatwierdzona:false}));
  assert.throws(()=>zawody({...p,petla:0}));
  assert.throws(()=>zawody({...p,odcinki:[{do:2000,tempo:360}]}));
});
test('negative split, bieżnia, prognoza i zamrożenie planu', () => {
  const o = {...p,odcinki:[{do:2500,tempo:360},{do:5000,tempo:340}]};
  const plan = strategiaPlus(o);
  assert.equal(czasPlanu(plan,5000),1750);
  const z = zawody(o);
  o.odcinki[0].tempo=400;
  const w = z.krok({typ:'gps',s:360,m:1000});
  assert.equal(w.okrazenia,2);
  assert.equal(w.odchylenieS,0);
  assert.equal(w.prognoza,1800);
  assert.equal(z.miedzyczasy()[1].s,288);
  assert.throws(()=>z.krok({typ:'gps',s:380,m:1e20}));
  assert.equal(z.raport().s,360);
  assert.throws(()=>zawody(o,z.zapis()));
});
test('wyłączenia regulaminowe, koło ręczne i zdarzenie alarmowe', () => {
  const z=zawody({...p,elektronika:false,harmonogram:[{typ:'support',s:10},{typ:'picie',s:20}]});
  assert.throws(()=>z.krok({typ:'gps',s:1,m:1}));
  const w=z.krok({typ:'kolo',s:130});
  assert.equal(w.m,400);
  assert.equal(w.zdarzenia.length,1);
  assert.deepEqual(w.komunikaty,[]);
  assert.equal(z.krok({typ:'bol',s:131}).koniec,true);
  assert.throws(()=>z.krok({typ:'wznow',s:132}));
});
test('ultra ogranicza mowę, zachowuje potwierdzenia po awarii', () => {
  const o={...p,ultra:true,harmonogram:[{typ:'picie',s:60},{typ:'jedzenie',s:100}]};
  const z=zawody(o);
  assert.deepEqual(z.krok({typ:'czas',s:60}).komunikaty,['picie']);
  assert.deepEqual(z.krok({typ:'czas',s:100}).komunikaty,[]);
  z.krok({typ:'potwierdz',s:101,nr:0});
  assert.throws(()=>z.krok({typ:'potwierdz',s:101,nr:0}));
  assert.deepEqual(zawody(o,z.zapis()).raport(),z.raport());
});
for (const h of [24,48]) test('pełny zegar '+h+' h, pauza, utrata i wznowienie',()=>{
  const o={...p,format:h+'h'};
  const a=symuluj(o);
  assert.equal(a.koniec,true);
  assert.equal(a.s,h*3600);
  assert.ok(Math.abs(a.m-h*10000)<0.001);
  const b=symuluj(o,true);
  assert.equal(b.s,h*3600);
  assert.equal(b.aktywny,b.s-120);
  assert.equal(b.pozostalo,0);
  assert.equal(b.luka,true);
  assert.equal(b.prognoza,null);
  assert.equal(b.odchylenieS,null);
});

test('czas potwierdzenia nie przesuwa międzyczasu',()=>{
  const z=zawody(p);
  z.krok({typ:'gps',s:60,m:200});
  z.krok({typ:'czas',s:150});
  z.krok({typ:'gps',s:180,m:600});
  assert.equal(z.miedzyczasy()[0].s,120);
  z.krok({typ:'pauza',s:190});
  z.krok({typ:'wznow',s:220});
  const kopia=zawody(p,z.zapis());
  kopia.krok({typ:'gps',s:350,m:1000});
  assert.equal(kopia.miedzyczasy()[1].s,null);
  kopia.krok({typ:'gps',s:450,m:1400});
  assert.equal(kopia.miedzyczasy()[2].s,400);
});
test('meta dystansowa nie czeka na pełną minutę',()=>{
  assert.equal(symuluj({...p,format:'polmaraton'}).s,7596);
  assert.equal(symuluj({...p,odcinki:[{do:2500,tempo:360},{do:5000,tempo:340}]}).s,1750);
});

test('pełna doba na kilometrowej pętli bez utraty ostatniego okrążenia',()=>{
  const plan={...p,format:'24h',petla:1000};
  assert.equal(symuluj(plan).okrazenia,240);
  assert.ok(symuluj(plan,true).m<240000);
});

test('pauza nie usuwa ostatniej minuty przed postojem, luki nie mają czasu',()=>{
  const plan={...p,format:'6h',petla:100};
  const a=symuluj(plan,true);
  assert.ok(Math.abs(a.m-(a.aktywny-60)*1000/360)<.001);
  assert.equal(a.miedzyczasy.length,a.okrazenia);
  assert.equal(a.miedzyczasy[15].s,576);
  assert.equal(a.miedzyczasy[16].s,null);
  assert.equal(a.luka,true);
  assert.equal(a.odchylenieS,null);
});
test('czasowe formaty zachowują plan i nie potwierdzają jedzenia za biegacza',()=>{
  for(const h of [6,12,24,48]) {
    const z=symuluj({...p,format:h+'h',petla:1000,harmonogram:[{typ:'jedzenie',s:900}]});
    assert.equal(z.miedzyczasy.at(-1).plan,h*3600);
    assert.equal(z.zdarzenia.length,1);
    assert.equal(z.zdarzenia[0].potwierdzone,false);
  }
  assert.throws(()=>strategiaPlus({...p,format:'czas',sekundy:1.2}));
  assert.throws(()=>strategiaPlus({...p,harmonogram:Array(257).fill({typ:'picie',s:60})}));
});
test('własny limit kończący się w chwili awarii ma ostatni pomiar',()=>{
  const w=symuluj({...p,format:'czas',sekundy:600},true);
  assert.ok(w.koniec);
  assert.ok(Math.abs(w.m-600000/360)<.001);
});
