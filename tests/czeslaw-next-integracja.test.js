const test=require('node:test');
const assert=require('node:assert/strict');
const port=import('../czeslaw-next/integracja/kontrakt.mjs');
const zakresy=['plan','trener','historia','odznaki','spolecznosc'];
const prosba=zakres=>JSON.stringify({wersja:1,zakres});
const odczytaj=(k,z)=>k.odczyt(prosba(z));

test('plan, bieg w Run i odznaki, trener zna wyłącznie sumę',async()=>{
  const {zawodnik:z,trener:t}=(await port).portTestowy().otworz('czas',zakresy);
  assert.equal(odczytaj(z,'plan').rodzaj,'czas');
  assert.throws(()=>z.symuluj(false));
  assert.deepEqual(odczytaj(z,'historia').biegi,[]);
  z.symuluj(true);
  const a=odczytaj(z,'historia').biegi;
  assert.equal(a[0].sekundy,600);
  assert.ok(a[0].metry>1700);
  assert.deepEqual(odczytaj(t,'trener'),{wersja:1,demo:true,zakres:'trener',metry:a[0].metry,liczba:1,edycja:false});
  a.length=0;
  assert.equal(odczytaj(z,'historia').biegi.length,1);
  assert.deepEqual(odczytaj(z,'odznaki').lista,['Pierwszy kilometr']);
  assert.deepEqual(odczytaj(z,'spolecznosc'),{wersja:1,demo:true,zakres:'spolecznosc',publikacja:false});
  assert.throws(()=>odczytaj(z,'trener'));
  assert.throws(()=>odczytaj(t,'historia'));
  assert.equal(t.symuluj,undefined);
});

test('cofnięcie zgody odcina odczyt i obliczenia pochodne',async()=>{
  const {zawodnik:z,trener:t}=(await port).portTestowy().otworz('trener',zakresy);
  z.symuluj(true);
  z.cofnij('historia');
  assert.throws(()=>odczytaj(z,'historia'));
  assert.throws(()=>odczytaj(t,'trener'));
  assert.throws(()=>odczytaj(z,'odznaki'));
  assert.throws(()=>z.symuluj(true));
  assert.equal(odczytaj(z,'plan').rodzaj,'trener');
  z.cofnij('plan');
  assert.throws(()=>odczytaj(z,'plan'));
});

test('zmiana uczestnika unieważnia stary panel i spóźnione zakończenie',async()=>{
  const p=(await port).portTestowy();
  const a=p.otworz('czas',zakresy);
  a.zawodnik.symuluj(true);
  const b=p.otworz('prog',['plan','historia']);
  assert.throws(()=>odczytaj(a.trener,'trener'));
  assert.throws(()=>a.zawodnik.symuluj(true));
  a.zawodnik.zamknij();
  assert.doesNotThrow(()=>odczytaj(b.zawodnik,'historia'));
  assert.deepEqual(odczytaj(b.zawodnik,'historia').biegi,[]);
  assert.throws(()=>odczytaj(b.trener,'trener'));
  b.zawodnik.zamknij();
  assert.throws(()=>odczytaj(b.zawodnik,'plan'));
});

test('odrzucone nadmiarowe pola, żądania zmiany oraz nieznane wersje',async()=>{
  const p=(await port).portTestowy();
  const {zawodnik:z}=p.otworz('czas',['plan']);
  for(const x of [null,{},'x','null',prosba('edycja'),prosba('plan').replace('1','2'),
    JSON.stringify({wersja:1,zakres:'plan',rola:'trener'}),' '.repeat(161)+prosba('plan')]) {
    assert.throws(()=>z.odczyt(x));
  }
  assert.throws(()=>p.otworz('constructor',zakresy));
  assert.throws(()=>odczytaj(z,'plan'));
  assert.throws(()=>p.otworz('czas',['edycja']));
});
