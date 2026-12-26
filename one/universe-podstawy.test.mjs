// Próba Astry Cloud (Universe 4, 614023d0), bez zmian w treści. Pętla 800 m, duch, pojedynki i strona wydarzenia.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
const modul=x=>import('file://'+process.cwd()+'/one/'+x+'.mjs')
const {gra}=await modul('world/gra')
const {proba,komunikat,szlaki}=await modul('world/trasy')
const {klasyfikacja}=await modul('heritage/strony')
const {organizator}=await modul('heritage/organizator')
const {portAktywnosci}=await modul('heritage/aktywnosci')
const {serwer}=await modul('serwer')
for(const typ of ['trening','rower'])test('800 m i duch • '+typ,()=>{
  const g=gra(typ),p=proba()
  g.akcja('start')
  assert.equal(g.krok(.501,4),'przerwa')
  assert.equal(g.s.m,0)
  g.akcja('start')
  for(let i=0;i<10000&&g.s.stan==='gra';i++){
    g.krok(.05,typ==='rower'?7:4)
    p.krok(g.s)
  }
  assert.equal(g.s.m,800)
  const slad=p.meta()
  assert.equal(slad.length,161)
  assert.equal(proba(slad).krok({m:1,t:slad[80]}),400)
  assert.match(komunikat('zawody',g.s,slad),/remis/)
  assert.equal(proba().meta(),null)
  assert.equal(new Set(szlaki.map(t=>t.id)).size,6)
})
test('tylko znane i rozstrzygnięte pojedynki z własnym udziałem',()=>{
  const d={od:'ja',do:'a',stan:'koniec',a:1,b:2,wygrana:'adresat'}
  assert.deepEqual(klasyfikacja({kto:'ja',osoby:[{id:'a',nazwa:'Rywal'}],pojedynki:[d,{...d,do:'blok'},{...d,stan:'trwa'},{...d,od:'inni'},{...d,wygrana:null},{...d,a:2,wygrana:null}]}),[{miejsce:1,punkty:4,nazwa:'Rywal',mecze:2}])
})
test('wydarzenie HTTP • limit, duplikat, korekta, World, zgoda, izolacja, wycofanie i archiwum',async t=>{
  const db=new DatabaseSync(':memory:')
  const teraz=Date.parse('2026-03-30T12:00Z'),zegar=()=>teraz
  const e={org:'test',id:'wiosna',nazwa:'Ulica Wiosny',wersja:1,publiczna:true,zatwierdzone:true,
    okno:{start:'2026-03-28',koniec:'2026-03-31',limitM:5000,celM:15000,wystartowala:true,zamknieta:false},
    dystansM:5000,druzyny:[{id:'a',nazwa:'Klub',firma:'Firma'}],sponsorzy:[{nazwa:'Sponsor',groszeKm:100,limitGr:1200}],
    uczestnicy:[1,2,3].map(i=>({konto:'tajne'+i,druzyna:'a',publikacja:true,bieg:true}))}
  const b={id:'b',typ:'Spokojny',utc:teraz,metry:6000,zrodlo:'gps',wersja:1,aktywna:true,ext:null}
  const zmiany=[b,b,{...b,id:'w',zrodlo:'world'}]
  let org='test',prawa=['akcja']
  const odczyt=portAktywnosci(db,{zegar,autoryzuj:u=>({org,konto:u.konto,uzytkownik:u.konto,rewizja:1,prawa}),
    pobierz:k=>({...k,kompletna:true,wersja:zmiany.length,zmiany:zmiany.map(z=>({...z,org,konto:k.konto,zatwierdzona:true}))})})
  const o=organizator(db,{katalog:()=>[e],odczyt,zegar})
  assert.deepEqual(o.lista('inna'),[])
  const s=serwer(null,null,undefined,null,undefined,null,db,null,o)
  await new Promise(r=>s.listen(0,'127.0.0.1',r))
  t.after(()=>{s.close();db.close()})
  const get=()=>fetch('http://127.0.0.1:'+s.address().port+'/wydarzenia/wiosna')
  const html=o.strona(e.id)
  assert.equal(await (await get()).text(),html)
  assert.match(html,/15 km .*15 km/)
  assert.match(html,/12,00/)
  assert.match(html,/ukończenia 3/)
  assert.doesNotMatch(html,/tajne/)
  zmiany.push({...b,wersja:2,metry:1000})
  assert.match(o.strona(e.id),/3 km .*15 km/)
  for(const [k,v] of [['publikacja',false],['konto','tajne2']]){
    const u=e.uczestnicy[0],x=u[k];u[k]=v
    assert.equal((await get()).status,404);u[k]=x
  }
  prawa=[];assert.equal((await get()).status,404);prawa=['akcja']
  org='obca';assert.equal((await get()).status,404);org='test'
  e.publiczna=false;assert.equal((await get()).status,404);e.publiczna=true
  e.okno.zamknieta=true;e.metryKoncowe=3000
  assert.equal((await get()).status,404)
  o.zamknij(e.id)
  const arch=o.strona(e.id)
  e.metryKoncowe=9000;e.nazwa='Zmieniona'
  o.zamknij(e.id)
  assert.equal(organizator(db,{katalog:()=>[e],odczyt,zegar}).strona(e.id),arch)
  assert.equal(o.strona(e.id),arch)
  assert.match(arch,/archiwum/)
})
test('operator • kontrola rewizji, odrzucenie danych prywatnych, zamknięcie i wycofanie',async()=>{
  const {rejestrUlic}=await modul('heritage/organizator')
  const db=new DatabaseSync(':memory:')
  const r=rejestrUlic(db,{uczestnicy:()=>[],zegar:()=>Date.parse('2026-03-30T12:00Z')})
  const e={id:'las',org:'klub',nazwa:'Las',dystansM:5000,wersja:1,publiczna:true,uczestnicy:['sekret'],druzyny:[],sponsorzy:[],
    okno:{start:'2026-03-28',koniec:'2026-03-31',limitM:5000,celM:15000,wystartowala:true,zamknieta:false}}
  r.zapisz(e)
  assert.throws(()=>r.zapisz(e))
  assert.doesNotMatch(db.prepare('SELECT dane FROM historia_ulic').get().dane,/sekret/)
  assert.match(r.publiczny.strona('las'),/Brak publicznego wyniku/)
  e.wersja++
  assert.throws(()=>r.zapisz({...e,org:'inne'}))
  e.okno.zamknieta=true
  assert.throws(()=>r.zapisz(e))
  e.metryKoncowe=6000
  r.zapisz(e)
  const html=r.publiczny.strona('las')
  assert.match(html,/6 km/)
  e.wersja++
  assert.throws(()=>r.zapisz({...e,nazwa:'Zmiana'}))
  e.publiczna=false
  r.zapisz(e)
  assert.equal(r.publiczny.strona('las'),null)
  e.publiczna=true;e.wersja++
  r.zapisz(e)
  assert.equal(r.publiczny.strona('las'),html)
  db.close()
})
