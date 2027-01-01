// Biegi z aplikacji pomiaru na telefonie: łączenie kodem, zapis dokładnie raz, podobny bieg, wycofanie, zmiana konta, usunięcie konta.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane,laboratoriumFit} from './dane.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'
import {UJAWNIENIE,odcisk,sprawdzTrening} from './convergence/bieg-z-telefonu.mjs'

const DZIEN='2026-12-22'
export const bieg=(zmiana={})=>({sesja:randomUUID(),utc:Date.parse(DZIEN+'T06:00Z'),strefa:'Europe/Warsaw',rodzaj:'Spokojny bieg',metry:10000,szacowaneM:120,czas:3100,aktywny:3050,ruch:3000,przerw:0,przerwyS:0,jakosc:'pełna',aplikacja:'0.3',...zmiana})
async function swiat(t,opcje={}){
  const czas={skok:0},s=srodowisko(t,{docelowy:true,telefonBiegu:{zegar:()=>Date.now()+czas.skok,...opcje}}),x={s,czas,zetony:{},g:await s.start()}
  for(const id of ['aga','tom','ola','ewa'])x.zetony[id]=await s.zarejestruj(id,id[0].toUpperCase()+id.slice(1))
  await s.toz(x.zetony.aga,{typ:'zaloz',id:'studio',nazwa:'Studio',rodzaj:'studio',klucz:'o'})
  for(const [konto,rola] of [['tom','trener'],['ola','zawodnik'],['ewa','zawodnik']]){
    await s.cmd(x.zetony.aga,'studio','wlasciciel',{typ:'zapros',konto,rola,klucz:'z'+konto})
    await s.toz(x.zetony[konto],{typ:'odpowiedz',org:'studio',rola,tak:true,klucz:'o'+konto})
  }
  x.wejdz=async(id,rola='zawodnik')=>(await s.toz(x.zetony[id],{typ:'wejdz',org:'studio',rola})).sesja
  x.one=(sesja,q)=>s.ok('telefonBiegu',q,sesja)
  x.kod=async sesja=>(await x.one(sesja,{typ:'kod',ujawnienie:UJAWNIENIE.wersja})).kod
  x.surowo=(tresc,naglowki={})=>fetch(s.adres()+'/v1/bieg-z-telefonu',{method:'POST',headers:{'content-type':'application/json',...naglowki},body:typeof tresc==='string'?tresc:JSON.stringify(tresc)})
  x.tel=async(l,q)=>{const r=await x.surowo({v:1,...(l?{konto:l.konto}:{}),...q},l?{authorization:'Bearer '+l.klucz}:{});return {s:r.status,...await r.json()}}
  x.polacz=async sesja=>{const r=await x.tel(null,{typ:'polacz',kod:await x.kod(sesja),nazwa:'SM-M127F'});assert.equal(r.s,200);return r}
  x.wyslij=(l,trening)=>x.tel(l,{typ:'wyslij',trening})
  x.dziennik=sesja=>s.ok('porownaj',{},sesja)
  x.baza=fn=>{const db=new DatabaseSync(s.pliki.klub,{readOnly:true});try{return fn(db)}finally{db.close()}}
  return x
}
test('bez łączenia: aplikacja na telefon nie ma internetu, więc kodu nie ma, a podsumowanie z pliku działa',async t=>{
  const x=await swiat(t,{laczenie:false}),ania=await x.wejdz('ola'),tel=q=>x.s.post('telefonBiegu',q,ania)
  const stan=await x.s.ok('telefonBiegu',{typ:'stan'},ania);assert.deepEqual([stan.wlaczone,stan.laczenie],[true,false])
  assert.equal((await tel({typ:'kod',ujawnienie:stan.ujawnienie.wersja})).s,409);assert.deepEqual((await x.s.ok('telefonBiegu',{typ:'stan'},ania)).telefony,[])
  assert.match(await (await fetch(x.s.adres()+'/')).text(),/data-bieg-telefon/)
})
test('łączenie: kod jednorazowy, na dziesięć minut, z aktualną informacją o danych; klucz i kod nie leżą w bazie jawnie',async t=>{
  const x=await swiat(t),ola=await x.wejdz('ola')
  assert.equal((await x.s.post('telefonBiegu',{typ:'kod',ujawnienie:'stara'},ola)).s,409)
  const kod=await x.kod(ola)
  assert.match(kod,/^[A-Z2-9]{4} [A-Z2-9]{4}$/)
  const zly=await x.tel(null,{typ:'polacz',kod:'ABCD EFGH',nazwa:'x'})
  assert.equal(zly.s,401)
  const l=await x.tel(null,{typ:'polacz',kod:kod.toLowerCase().replace(' ','-'),nazwa:'Samsung M12'})
  assert.deepEqual([l.s,l.nazwa],[200,'Ola'])
  assert.equal((await x.tel(null,{typ:'polacz',kod,nazwa:'drugi'})).s,401,'kod działa raz')
  x.baza(db=>{const wszystko=JSON.stringify([...db.prepare('SELECT * FROM telefony_biegu').all(),...db.prepare('SELECT * FROM telefony_kody').all()]);assert.ok(!wszystko.includes(l.klucz)&&!wszystko.includes(kod.replace(' ','')))})
  const drugi=await x.kod(ola)
  x.czas.skok=11*60000
  assert.equal((await x.tel(null,{typ:'polacz',kod:drugi,nazwa:'późno'})).s,401)
  x.czas.skok=0
  assert.deepEqual((await x.one(ola,{typ:'stan'})).telefony.map(y=>y.nazwa),['Samsung M12'])
  for(let i=0;i<40;i++)await x.tel(null,{typ:'polacz',kod:'ABCD EFGH',nazwa:'x'})
  assert.equal((await x.tel(null,{typ:'polacz',kod:await x.kod(ola),nazwa:'x'})).s,429,'zgadywanie kodu się kończy')
})
test('bieg zapisuje się raz: powtórka, utracona odpowiedź, drugi telefon i plik dają jeden trening',async t=>{
  const x=await swiat(t),ola=await x.wejdz('ola'),l=await x.polacz(ola),l2=await x.polacz(ola),b=bieg()
  const a=await x.wyslij(l,b)
  assert.deepEqual([a.s,a.stan,a.odcisk],[200,'zapisany',odcisk(b)])
  for(const y of [l,l2,l])assert.deepEqual((await x.wyslij(y,b)).stan,'zapisany')
  assert.deepEqual(await x.one(ola,{typ:'plik',tekst:JSON.stringify({v:1,typ:'biegamy-podsumowanie',trening:b})}),{sesja:b.sesja,stan:'zapisany',powtorzenie:true})
  const d=await x.dziennik(ola)
  assert.deepEqual([d.wpisy.length,d.raport.metry,d.wpisy[0].ruch],[1,10000,3000])
  assert.equal((await x.wyslij(l,{...b,metry:10500})).stan,'inna-tresc')
  assert.equal((await x.dziennik(ola)).raport.metry,10000,'inna treść pod tym samym numerem niczego nie zmienia')
  const bezRuchu=bieg({ruch:null,utc:b.utc+86400000,metry:0,szacowaneM:0,jakosc:'brak'})
  assert.equal((await x.wyslij(l,bezRuchu)).stan,'zapisany')
  assert.equal((await x.dziennik(ola)).wpisy.find(w=>w.id===bezRuchu.sesja).ruch,null,'brak pomiaru to nie zero')
})
test('zamknięta lista pól: ślad trasy, właściciel, zła strefa i ruch równy zero odrzucają całość',async t=>{
  const x=await swiat(t),ola=await x.wejdz('ola'),l=await x.polacz(ola),b=bieg()
  for(const zle of [{trasa:[[52.2,17.2]]},{lat:52.2},{wlasciciel:'ewa'},{plan:{}},{ruch:0},{ruch:3051},{aktywny:3101},{szacowaneM:10001},{strefa:'Mars/Olimp'},{sesja:'x'},{metry:-1},{metry:1.5},{czas:0},{jakosc:'super'},{rodzaj:'<b>'},{utc:null}])
    assert.equal((await x.wyslij(l,{...b,...zle})).s,400,JSON.stringify(zle))
  const {ruch,...bez}=b
  assert.equal((await x.wyslij(l,bez)).s,400)
  assert.throws(()=>sprawdzTrening({...b,punkty:1}))
  assert.equal((await x.dziennik(ola)).wpisy.length,0)
  assert.equal((await x.surowo('{"v":1,'+' '.repeat(20000)+'}')).status,413)
  assert.equal((await x.surowo({v:2,typ:'wyslij'})).status,426,'nowszy telefon dowiaduje się, że One jest starsze')
  assert.equal((await x.surowo({v:1,typ:'stan',konto:l.konto,sesje:[]},{authorization:'Bearer '+l.klucz,origin:'http://zlo.example'})).status,403,'strona w przeglądarce tą drogą nie wejdzie')
})
test('NR02-02: trening z jutra nie wchodzi do salda, a telefon poznaje powód',async t=>{
  const x=await swiat(t),ola=await x.wejdz('ola'),l=await x.polacz(ola)
  for(const utc of [Date.now()+86400000,Date.UTC(2098,0,1)])assert.equal((await x.wyslij(l,bieg({utc}))).stan,'zla-data')
  assert.equal((await x.dziennik(ola)).wpisy.length,0)
  assert.equal((await x.wyslij(l,bieg({utc:Date.now()-3000000}))).stan,'zapisany','bieg skończony przed chwilą, z małą różnicą zegarów')
})
test('NR02-02 w bramce: trening z jutra odrzuca sam zapis, niezależnie od adaptera',()=>{
  const k=klub(':memory:',laboratoriumFit),p=platforma(dane,Date.now,null,null,k.korekty,k.wyniki,k.importy.odczyt)
  try{
    const s=p.otworz('b2','bm','zawodnik'),w=utc=>({id:'nr02',utc,strefa:'Europe/Warsaw',metry:5000,czas:1500,ruch:null})
    assert.throws(()=>k.importy.telefon(p,s,w(Date.now())),{kod:400})
    assert.equal(p.wykonaj(s,'porownaj',{}).raport.metry,0)
    assert.deepEqual(k.importy.telefon(p,s,w(Date.now()-1500000)),{powtorzenie:false})
  }finally{k.zamknij()}
})
test('NR02-01: jeden plan tego dnia i bieg z telefonu to wykonany plan, a przy dwóch planach wybiera osoba',async t=>{
  const x=await swiat(t),{s}=x,ola=await x.wejdz('ola'),tom=await x.wejdz('tom','trener')
  await s.cmd(x.zetony.aga,'studio','wlasciciel',{typ:'polacz',zawodnik:'ola',trener:'tom',klucz:'rel'})
  await s.cmd(x.zetony.ola,'studio','zawodnik',{typ:'udziel',odbiorca:'tom',zakresy:['plan','treningi'],klucz:'zg'})
  const o2=await x.wejdz('ola'),t2=await x.wejdz('tom','trener')
  await s.ok('zlecBieg',{cel:'ola',id:null,data:DZIEN,typ:'Spokojny bieg',metry:10000,wersja:0},t2)
  const l=await x.polacz(o2),b=bieg()
  assert.equal((await x.wyslij(l,b)).stan,'zapisany')
  const plan=(await s.ok('mojKalendarz',{od:'2026-12-21'},o2)).wpisy.find(c=>c.co==='trening')
  assert.equal(plan.stan,'wykonany')
  void ola;void tom
})
test('podobny bieg z ręki: pytanie, żadnego podwójnego liczenia, obie odpowiedzi działają i są ostateczne dla ponowień',async t=>{
  for(const [wybor,metry,wpisow] of [['duplikat',10000,1],['osobny',20000,2]]){
    const x=await swiat(t),ola=await x.wejdz('ola'),l=await x.polacz(ola),b=bieg()
    await x.s.ok('zapiszReczny',{utc:b.utc+60000,metry:10000,czas:3100,wersja:0,potwierdzam:true},ola)
    assert.equal((await x.wyslij(l,b)).stan,'czeka')
    assert.equal((await x.dziennik(ola)).raport.metry,10000)
    assert.equal((await x.wyslij(l,b)).stan,'czeka','ponowienie nie rozstrzyga za osobę')
    const st=await x.one(ola,{typ:'stan'})
    assert.deepEqual([st.czekaja.length,st.czekaja[0].kolizje.length],[1,1])
    assert.equal((await x.s.post('telefonBiegu',{typ:'rozstrzygnij',sesja:b.sesja,wybor,dziennik:st.dziennik+1},ola)).s,409)
    assert.deepEqual(await x.one(ola,{typ:'rozstrzygnij',sesja:b.sesja,wybor,dziennik:st.dziennik}),{stan:wybor==='osobny'?'zapisany':'duplikat'})
    const d=await x.dziennik(ola)
    assert.deepEqual([d.wpisy.length,d.raport.metry],[wpisow,metry])
    assert.equal((await x.wyslij(l,b)).stan,wybor==='osobny'?'zapisany':'duplikat')
    assert.deepEqual((await x.tel(l,{typ:'stan',sesje:[b.sesja,randomUUID()]})).sesje.map(y=>y.stan),[wybor==='osobny'?'zapisany':'duplikat','nieznany'])
  }
})
test('wycofanie przed wysłaniem, po wysłaniu i po decyzji: spóźniona wysyłka nie wskrzesza',async t=>{
  const x=await swiat(t),ola=await x.wejdz('ola'),l=await x.polacz(ola),przed=bieg(),po=bieg({utc:Date.parse('2026-12-20T06:00Z')})
  assert.equal((await x.tel(l,{typ:'wycofaj',sesja:przed.sesja})).stan,'wycofany')
  assert.equal((await x.wyslij(l,przed)).stan,'wycofany')
  await x.wyslij(l,po)
  assert.equal((await x.dziennik(ola)).raport.metry,10000)
  for(let i=0;i<2;i++)assert.equal((await x.tel(l,{typ:'wycofaj',sesja:po.sesja})).stan,'wycofany')
  assert.equal((await x.dziennik(ola)).raport.metry,0)
  assert.equal((await x.wyslij(l,po)).stan,'wycofany')
  assert.equal((await x.dziennik(ola)).raport.metry,0)
  x.baza(db=>assert.deepEqual(db.prepare('SELECT DISTINCT dane,odcisk FROM biegi_z_telefonu').all().map(y=>({...y})),[{dane:null,odcisk:null}],'po wycofaniu zostaje sam numer'))
})
test('korekta i ukrycie w One wygrywają z ponowioną wysyłką',async t=>{
  const x=await swiat(t),ola=await x.wejdz('ola'),l=await x.polacz(ola),b=bieg()
  await x.wyslij(l,b)
  await x.s.ok('koryguj',{operacja:'dystans',dostawca:'telefon',id:b.sesja,wersja:1,metry:9900},ola)
  assert.equal((await x.wyslij(l,b)).stan,'zapisany')
  assert.equal((await x.dziennik(ola)).raport.metry,9900)
  await x.s.ok('koryguj',{operacja:'wycofaj',dostawca:'telefon',id:b.sesja,wersja:2},ola)
  await x.wyslij(l,b)
  assert.equal((await x.dziennik(ola)).raport.metry,0)
  assert.equal((await x.tel(l,{typ:'wycofaj',sesja:b.sesja})).stan,'wycofany','wycofanie z telefonu po ukryciu w One')
})
test('inne konto: bieg Oli nie trafi do Ewy, odłączony telefon nie wchodzi, utrata roli wstrzymuje',async t=>{
  const x=await swiat(t),ola=await x.wejdz('ola'),ewa=await x.wejdz('ewa'),l=await x.polacz(ola),e=await x.polacz(ewa),b=bieg()
  assert.notEqual(l.konto,e.konto)
  assert.equal((await x.tel({klucz:e.klucz,konto:l.konto},{typ:'wyslij',trening:b})).s,409,'telefon połączony teraz z Ewą, bieg powstał dla Oli')
  assert.equal((await x.dziennik(ewa)).wpisy.length,0)
  assert.equal((await x.wyslij(e,b)).stan,'zapisany','ten sam numer u innej osoby to jej własny zakres')
  assert.equal((await x.dziennik(ola)).wpisy.length,0)
  const [tel]=(await x.one(ola,{typ:'stan'})).telefony
  assert.equal((await x.s.post('telefonBiegu',{typ:'odlacz',id:tel.id},ewa)).s,409,'cudzego telefonu nie odłączy')
  await x.one(ola,{typ:'odlacz',id:tel.id})
  assert.equal((await x.wyslij(l,b)).s,401)
  assert.equal((await x.s.post('telefonBiegu',{typ:'stan'},await x.wejdz('tom','trener'))).s,403)
  await x.s.cmd(x.zetony.aga,'studio','wlasciciel',{typ:'odbierz',konto:'ewa',rola:'zawodnik',powod:'próba',klucz:'od'})
  assert.equal((await x.wyslij(e,bieg())).s,403)
  assert.equal((await x.tel(e,{typ:'stan',sesje:[b.sesja]})).s,403,'bez roli telefon nie czyta też stanów')
})
test('usunięte konto zabiera telefony i biegi, a kopia danych nie zawiera klucza',async t=>{
  const x=await swiat(t),ola=await x.wejdz('ola'),l=await x.polacz(ola),b=bieg()
  await x.wyslij(l,b)
  const q=(typ,dodatek={})=>x.s.wejscie({typ,zeton:x.zetony.ola,konto:'ola',dostawca:'test',dowod:x.s.dowod('sub-ola'),...dodatek})
  const kopia=await q('kopiaDanych'),tekst=JSON.stringify(kopia.j)
  assert.equal(kopia.s,200)
  assert.ok(tekst.includes(b.sesja)&&tekst.includes('SM-M127F'),'biegi i telefon są w kopii danych')
  assert.ok(!tekst.includes(l.klucz)&&!tekst.includes(createHash('sha256').update(l.klucz).digest('hex')))
  assert.equal((await q('usunKonto',{potwierdzenie:'USUŃ KONTO',klucz:'u'})).s,200)
  assert.equal((await x.wyslij(l,bieg({utc:b.utc-86400000}))).s,401)
  x.baza(db=>{for(const tab of ['telefony_biegu','telefony_kody','biegi_z_telefonu'])assert.equal(db.prepare('SELECT count(*) n FROM '+tab).get().n,0,tab)})
})
test('po restarcie serwera połączenie, numer wycofanego i decyzja zostają',async t=>{
  const x=await swiat(t),ola=await x.wejdz('ola'),l=await x.polacz(ola),b=bieg(),w=bieg({utc:Date.parse('2026-12-19T06:00Z')})
  await x.wyslij(l,b);await x.tel(l,{typ:'wycofaj',sesja:w.sesja})
  await x.s.stop();await x.s.start()
  assert.deepEqual([(await x.wyslij(l,b)).stan,(await x.wyslij(l,w)).stan],['zapisany','wycofany'])
})
test('słaby pomiar telefonu: bieg się liczy, ale rekord czeka na potwierdzenie dystansu, a dobry pomiar rekord ustanawia od razu',async t=>{
  for(const droga of ['plik','osobny','nowy']){
    const x=await swiat(t,{laczenie:true}),ola=await x.wejdz('ola'),rekord=async()=>(await x.s.ok('analiza',{},ola)).rekordy.find(r=>r.dystans==='10 km')?.wyniki[0]??null
    const wgraj=b=>x.one(ola,{typ:'plik',tekst:JSON.stringify({v:1,typ:'biegamy-podsumowanie',trening:b})}),wpis=async()=>(await x.s.ok('treningi',{},ola)).wpisy.find(w=>w.metry===10000)
    const slaby=bieg({jakosc:'słaba',metry:10000})
    if(droga!=='plik')await x.s.ok('zapiszReczny',{utc:slaby.utc+60000,metry:9000,czas:3100,wersja:0,potwierdzam:true},ola)
    const r=await wgraj(slaby);assert.equal(r.stan,droga==='plik'?'zapisany':'czeka')
    if(droga!=='plik')await x.one(ola,{typ:'rozstrzygnij',sesja:slaby.sesja,wybor:droga,dziennik:(await x.one(ola,{typ:'stan'})).dziennik})
    const w=await wpis();assert.equal(w.doWyjasnienia,'telefon',droga);assert.equal(await rekord(),null,droga)
    await x.s.ok('koryguj',{operacja:'potwierdz',dostawca:w.dostawca,id:w.id,wersja:(await x.dziennik(ola)).wersja},ola)
    assert.equal((await wpis()).doWyjasnienia,undefined);assert.ok(await rekord(),droga)
  }
  const x=await swiat(t),ola=await x.wejdz('ola');await x.one(ola,{typ:'plik',tekst:JSON.stringify({v:1,typ:'biegamy-podsumowanie',trening:bieg({jakosc:'ograniczona'})})})
  assert.ok((await x.s.ok('analiza',{},ola)).rekordy.find(r=>r.dystans==='10 km')?.wyniki[0])
})
