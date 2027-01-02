const {test}=require('node:test');
const assert=require('node:assert/strict');
const {lacze}=require('../czeslaw-next/produkt/lacze.cjs');

test('zerwanie odrzuca całą kolejkę i zwalnia serwer tylko raz',async()=>{
  let zamkniecia=0;
  const l=lacze(()=>{});
  const pomiar=async()=>{
    try {
      await Promise.all([l.wyslij('a'),l.wyslij('b')]);
    } finally {
      zamkniecia++;
    }
  };
  const wynik=pomiar();
  assert.equal(l.liczba(),2);
  l.zerwij();
  l.zerwij();
  l.odbierz({id:1,result:2});
  await assert.rejects(wynik,/Przerwano/);
  assert.equal(l.liczba(),0);
  assert.equal(zamkniecia,1);
  await assert.rejects(l.wyslij('c'),/zamknięte/);
});
test('odpowiedzi różnych kart mogą przyjść w odwrotnej kolejności',async()=>{
  const dane=[];
  const l=lacze(s=>dane.push(JSON.parse(s.slice(0,-1))));
  const a=l.wyslij('a',{},'pierwsza');
  const b=l.wyslij('b',{},'druga');
  assert.equal(dane[1].sessionId,'druga');
  l.odbierz({id:2,result:42});
  l.odbierz({id:2,result:99});
  l.odbierz({id:1,error:{message:'brak'}});
  await assert.rejects(a,/brak/);
  assert.equal(await b,42);
  assert.equal(l.liczba(),0);
});
test('oba sposoby awarii zapisu kończą pomiar',async()=>{
  for(const pisz of [()=>{throw Error();},(_,fn)=>queueMicrotask(()=>fn(Error()))]){
    const l=lacze(pisz);
    await assert.rejects(l.wyslij('a'),/Przerwano/);
    assert.equal(l.liczba(),0);
  }
});

test('czas, rozmiary, liczebność scen i rozkład bloków muszą się zgadzać',()=>{
  const {pelnyPomiar}=require('../czeslaw-next/produkt/lacze.cjs');
  const rozdzielczosci=[320,640,1280].map((szer,i)=>({
    szer,n:i?60:120,ms:20000,fps:i?3:6,p50:150,p95:300,spoznione:10,
    detekcje:Array.from({length:4},()=>[i?15:30,0,0])
  }));
  const w={minuty:1,sekundy:60,rundy:4,rozdzielczosci};
  assert.ok(pelnyPomiar(w,1));
  assert.equal(pelnyPomiar(w,10),false);
  for(const zmien of [
    x=>x.sekundy=59,x=>x.rundy++,x=>x.blad='limit',
    x=>x.rozdzielczosci[1].szer=320,x=>x.rozdzielczosci[2].p95=NaN,
    x=>x.rozdzielczosci[0].detekcje[0][0]--,x=>x.rozdzielczosci[1].spoznione=61
  ]) {
    const kopia=structuredClone(w);
    zmien(kopia);
    assert.equal(pelnyPomiar(kopia,1),false);
  }
});
