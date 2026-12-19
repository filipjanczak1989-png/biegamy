const test=require('node:test');
const assert=require('node:assert/strict');
let api,siec;
test.before(async()=>{
  api=await import('../czeslaw-next/strefy/centrala.mjs');
  siec=await import('../czeslaw-next/strefy/serwer.mjs');
});
function studio() {
  let t=0;
  const s=api.centrala(()=>t);
  const lacz=rola=>{
    const pin=s.kod(rola);
    const {klucz}=s.polacz({rola,pin});
    let nr=0;
    let w={rev:-1,sesjaId:-1};
    function daj(akcja='stan') {
      w=s.odbierz(klucz,{nr:++nr,rev:w.rev??-1,sesjaId:w.sesjaId??-1,akcja});
      return w;
    }
    daj();
    return {daj,klucz,pin};
  };
  return {s,lacz,tik:ms=>{t+=ms;s.kontrola();}};
}
test('jednorazowy kod przypisany do roli, ograniczenie liczby prób i ważności',()=>{
  const {s,lacz,tik}=studio();
  const {pin,klucz}=lacz('Mirror');
  assert.throws(()=>s.polacz({rola:'Mirror',pin}));
  assert.throws(()=>s.polacz({rola:'Control',pin}));
  const kod=s.kod('Mirror');
  assert.throws(()=>s.odbierz(klucz,{nr:2,rev:0,sesjaId:0,akcja:'stan'}));
  for(let i=0;i<5;i++) assert.throws(()=>s.polacz({rola:'Mirror',pin:''}));
  assert.throws(()=>s.polacz({rola:'Mirror',pin:kod}));
  const p=s.kod('OBS');
  tik(300000);
  assert.throws(()=>s.polacz({rola:'OBS',pin:p}));
  assert.equal(api.konta.dostep(),false);
});
test('jedna sesja, jedno źródło głosu, brak powtórzeń z poprzedniej sesji',()=>{
  const {lacz,tik}=studio();
  const m=lacz('Mirror').daj;
  const c=lacz('Control').daj;
  assert.equal(c('przysiad').glos,false);
  assert.equal(m().glos,true);
  tik(3000);
  m();c();
  tik(2100);
  assert.equal(m().faza,'praca');
  assert.equal(c('dodaj').wartosc,1);
  assert.equal(m('dodaj').odrzucono,true);
  assert.equal(m().wartosc,1);
  assert.equal(c('pauza').pauza,true);
  assert.equal(m().pauza,true);
  assert.equal(m('dodaj').wartosc,1);
  assert.equal(c('wznow').pauza,false);
  c('stop');
  c('oddech');
  assert.equal(m('stop').odrzucono,true);
  assert.equal(m().rodzaj,'Breath');
  assert.equal(m().cykl,1);
  tik(4000);
  assert.equal(c().rodzaj,'wolne');
  assert.equal(m().wartosc,undefined);
});
test('OBS, recepcja i robot nie otrzymują indywidualnych wyników',()=>{
  const {s,lacz}=studio();
  lacz('Mirror');
  lacz('Control').daj('oddech');
  for(const rola of ['OBS','Reception','Robot']) {
    const {daj,klucz}=lacz(rola);
    const w=daj();
    for(const k of ['id','wartosc','faza','cykl','glos','zasoby']) assert.equal(Object.hasOwn(w,k),false);
    assert.throws(()=>s.odbierz(klucz,{nr:3,rev:1,sesjaId:0,akcja:'stop'}));
  }
});
test('schemat, kolejność i brak obcych danych w protokole',()=>{
  const {s,lacz}=studio();
  const {klucz}=lacz('Control');
  const o={nr:2,rev:0,sesjaId:0,akcja:'stan'};
  assert.throws(()=>s.odbierz(klucz,{...o,klatka:'obca'}));
  assert.throws(()=>s.odbierz(klucz,{...o,tekst:'obcy'}));
  assert.throws(()=>s.odbierz('obcy',o));
  assert.equal(s.odbierz(klucz,o).rodzaj,'wolne');
  assert.throws(()=>s.odbierz(klucz,o));
  assert.equal(s.odbierz(klucz,{...o,nr:3,akcja:'oddech'}).odrzucono,true);
});
test('granice LAN i rozdzielenie roli Control',()=>{
  const {s}=studio();
  for(const ip of ['0.0.0.0','::','8.8.8.8','172.32.0.1','10.1.2.999']) assert.equal(siec.prywatny(ip),false);
  assert.equal(siec.prywatny('192.168.10.2'),true);
  assert.throws(()=>siec.serwer(s,{ip:'192.168.10.2'}));
  assert.throws(()=>s.polacz({rola:'Mirror',pin:s.kod('Mirror')},true));
  const {klucz}=s.polacz({rola:'Control',pin:s.kod('Control')},true);
  assert.equal(s.odbierz(klucz,{nr:1,rev:0,sesjaId:0,akcja:'stan'},true).rola,'Control');
});
test('serwer pętli zwrotnej blokuje obce źródła i pliki',async t=>{
  const {s}=studio();
  const http=siec.serwer(s);
  await new Promise(ok=>http.listen(0,'127.0.0.1',ok));
  t.after(()=>http.close());
  const url='http://127.0.0.1:'+http.address().port;
  const strona=await fetch(url+'/ekrany');
  assert.equal(strona.status,200);
  assert.match(await strona.text(),/connect-src 'self'/);
  assert.equal((await fetch(url+'/centrala.mjs')).status,403);
  const body=JSON.stringify({rola:'OBS',pin:s.kod('OBS')});
  const dodaj=origin=>fetch(url+'/paruj',{method:'POST',headers:{origin,'Content-Type':'application/json'},body});
  assert.equal((await dodaj('https://example.org')).status,403);
  assert.equal((await dodaj(url)).status,200);
  assert.equal((await dodaj(url)).status,403);
});

test('Linux w ChromeOS przyjmuje wyłącznie dokładny port lokalny',async t=>{
  const http=require('node:http');
  const {serwer}=await import('../czeslaw-next/strefy/serwer.mjs');
  const {centrala}=await import('../czeslaw-next/strefy/centrala.mjs');
  const centr=centrala();
  const s=serwer(centr);
  await new Promise(ok=>s.listen(0,'127.0.0.1',ok));
  t.after(()=>s.close());
  const port=s.address().port;
  const zapytaj=host=>new Promise((ok,blad)=>{
    const req=http.request({hostname:'127.0.0.1',port,path:'/ekrany',headers:{host}},r=>{
      r.resume();
      ok(r.statusCode);
    });
    req.on('error',blad);
    req.end();
  });
  assert.equal(await zapytaj('localhost:'+port),200);
  assert.notEqual(await zapytaj('localhost:'+(port+1)),200);
  assert.notEqual(await zapytaj('localhost.example:'+port),200);
});
