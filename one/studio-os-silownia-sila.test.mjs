// Trening siłowy i Smart Mirror: układ planu, przebieg sesji, propozycje, granice prywatności.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,klucz,dzien,DZIS} from './studio/swiat-testowy.mjs'
import {RUCH,PLANY,WZORCE,znane,sprawdzPlan,rozwin,doZestawu,propozycje,zBiegiem,rozpiska,zamienniki,objasnij} from './studio/ruch.mjs'
import {nowa,czas,krok,licz,podsumuj,ODLICZANIE_MS,BEZCZYNNOSC_MS} from './studio/lustro.mjs'

const c=(nazwa,q={})=>({nazwa,powt:5,kg:40,rir:2,przerwa:60,...q})
const PLAN={nazwa:'Mój',bloki:[{uklad:'serie',rundy:2,przerwa:60,cwiczenia:[c('Przysiad')]},{uklad:'superseria',rundy:2,przerwa:90,cwiczenia:[c('Wykrok',{przerwa:10,kg:null}),c('Pompki',{przerwa:10,kg:null})]}]}
test('katalog: każde ćwiczenie One ma opis i wzorzec, a gotowe plany mieszczą się w kształcie One',()=>{
  assert.deepEqual(znane().filter(n=>!RUCH[n]),[])
  assert.deepEqual(Object.entries(RUCH).filter(([,r])=>!WZORCE[r.wzorzec]||!r.gdzie.length||!r.opis||!r.uwaga),[])
  for(const {id,klubowy,...p} of PLANY){assert.ok(doZestawu(sprawdzPlan(p)),id);assert.ok(objasnij(p).every(z=>z.length<=500))}
  // Zamiennik ma zawsze ten sam wzorzec ruchu.
  for(const n of Object.keys(RUCH))for(const z of zamienniki(n))assert.equal(RUCH[z.nazwa].wzorzec,RUCH[n].wzorzec)
})
test('układ planu: serie, superseria i obwód mają własną kolejność i przerwy, RPE i RIR to jedna miara',()=>{
  const p=sprawdzPlan(PLAN)
  assert.deepEqual(rozwin(p).map(s=>[s.nazwa,s.runda,s.przerwa]),[['Przysiad',1,60],['Przysiad',2,60],['Wykrok',1,10],['Pompki',1,90],['Wykrok',2,10],['Pompki',2,0]])
  assert.equal(rozwin(p,{Przysiad:42.5})[0].kg,42.5)
  assert.equal(sprawdzPlan({nazwa:'A',bloki:[{uklad:'serie',rundy:1,przerwa:0,cwiczenia:[{nazwa:'Przysiad',powt:5,rpe:8}]}]}).bloki[0].cwiczenia[0].rir,2)
  for(const zle of [{uklad:'superseria',rundy:2,przerwa:0,cwiczenia:[c('Przysiad')]},{uklad:'serie',rundy:2,przerwa:0,cwiczenia:[c('Przysiad',{rpe:8})]},{uklad:'serie',rundy:2,przerwa:0,cwiczenia:[c('Przysiad',{sekundy:30})]},{uklad:'serie',rundy:2,przerwa:0,cwiczenia:[c('Salto')]},{uklad:'serie',rundy:2,przerwa:0,cwiczenia:[c('Przysiad',{kg:40.3})]},{uklad:'serie',rundy:10,przerwa:0,cwiczenia:Array(7).fill(c('Przysiad'))}])assert.throws(()=>sprawdzPlan({nazwa:'Zły',bloki:[zle]}),e=>e.kod===400)
})
test('propozycje: zapas dodaje, dwa braki i długa przerwa zdejmują, a powód jest zawsze',()=>{
  const p=sprawdzPlan({nazwa:'A',bloki:[{uklad:'serie',rundy:2,przerwa:60,cwiczenia:[c('Przysiad')]}]}),s=(dzien,...serie)=>({dzien,nazwa:'A',wpis:null,cwiczenia:[{nazwa:'Przysiad',serie,uwagi:''}]}),co=(...l)=>{const [w]=propozycje(p,l,'2027-01-20');return w&&[w.co,w.kg]}
  assert.equal(co(),undefined)
  assert.deepEqual(co(s('2027-01-18',[5,40,null,3],[5,40,null,3])),['dodaj',42.5])
  assert.deepEqual(co(s('2027-01-18',[5,40,null,3],[5,40,null,1])),['powtorz',40])
  assert.deepEqual(co(s('2027-01-18',[5,40,null,null],[5,40,null,null])),['powtorz',40])
  assert.deepEqual(co(s('2027-01-18',[4,40,null,0],[3,40,null,0])),['powtorz',40])
  assert.deepEqual(co(s('2027-01-16',[4,40,null,0],[3,40,null,0]),s('2027-01-18',[4,40,null,0],[3,40,null,0])),['lzej',37.5])
  assert.deepEqual(co(s('2026-12-20',[5,40,null,3],[5,40,null,3])),['lzej',35])
  assert.ok(propozycje(p,[s('2027-01-18',[5,40,null,3],[5,40,null,3])],'2027-01-20')[0].powod.length>10)
})
test('siła i bieg: ciężkie nogi nie wypadają dzień przed mocnym biegiem, a grupa krąży bez zderzeń',()=>{
  const p=sprawdzPlan(PLAN),d=(...t)=>t.map((typy,i)=>({dzien:'2027-01-0'+(i+1),typy}))
  assert.deepEqual(zBiegiem(p,d([],['Interwały'],['Spokojny bieg'],['Długi bieg'],[])).map(x=>x.ocena),['slaby','uwaga','slaby','uwaga'])
  assert.deepEqual(zBiegiem(sprawdzPlan({nazwa:'G',bloki:[{uklad:'serie',rundy:1,przerwa:0,cwiczenia:[c('Pompki')]}]}),d([],['Interwały'])).map(x=>x.ocena),['dobry'])
  const r=rozpiska(PLANY.find(x=>x.id==='obwod-grupowy'),14)
  assert.equal(r.grupy.reduce((n,g)=>n+g.osob,0),14)
  for(let i=0;i<r.stacje.length;i++)assert.equal(new Set(r.grupy.map(g=>g.trasa[i])).size,r.grupy.length)
})
test('automat: serię zaczyna człowiek, powtórzenia zatwierdza człowiek, a czas działa tak samo przy każdej częstości pytań',()=>{
  const serie=rozwin(sprawdzPlan(PLAN)),q=(s,co,t,r={})=>krok(s,serie,{co,...r},t)
  let t=1000,s=q(nowa(t),'wybierz',t,{plan:'x'})
  assert.equal(s.etap,'prezentacja')
  assert.throws(()=>q(s,'zapisz',t,{powt:5}),e=>e.kod===409)
  // Powtórzenia poza serią nic nie znaczą.
  assert.equal(licz(s,serie,{powtorzen:9,pewnosc:99},t).licznik,null)
  s=q(s,'gotowe',t);assert.equal(czas(s,serie,t+ODLICZANIE_MS-1).etap,'odliczanie');t+=ODLICZANIE_MS;s=czas(s,serie,t);assert.equal(s.etap,'seria')
  s=licz(s,serie,{powtorzen:4,pewnosc:90},t+=1000);s=licz(s,serie,{powtorzen:30,pewnosc:20},t+=1000)
  assert.deepEqual([s.licznik,s.pewnosc],[4,20],'niepewna liczba nie zmienia licznika')
  // Poprawka człowieka jest ważniejsza niż późniejsza liczba z lustra.
  const c=licz(q(s,'popraw',t,{powt:6}),serie,{powtorzen:9,pewnosc:99},t+1000);assert.deepEqual([c.licznik,c.pewnosc],[6,100])
  s=q(s,'koniecSerii',t);s=q(s,'zapisz',t,{powt:5,kg:40,rpe:8});assert.deepEqual([s.etap,s.wyniki],['przerwa',[['Przysiad',5,40,null,2]]])
  // Przerwa mija, ale nowa seria nie rusza sama, nawet po dziewięciu minutach.
  assert.equal(czas(s,serie,t+540000).etap,'prezentacja')
  let a=s;for(let i=1;i<=540;i++)a=czas(a,serie,t+i*1000)
  assert.deepEqual(a,czas(s,serie,t+540000))
  const p=q(s,'pauza',t+10000),w=q(p,'wznow',t+70000);assert.equal(w.do-(t+70000),50000)
  s=q(s,'dalej',t);s=q(s,'pominCwiczenie',t);assert.equal(serie[s.nr].nazwa,'Wykrok')
  const inne=serie.map(x=>({...x}));const z=krok(s,inne,{co:'zamien',nazwa:zamienniki('Wykrok')[0].nazwa},t);assert.equal(z.etap,'prezentacja');assert.equal(inne.filter(x=>x.zamiast==='Wykrok').length,2)
  assert.throws(()=>krok(s,inne.map(x=>({...x})),{co:'zamien',nazwa:'Pompki'},t),e=>e.kod===409)
  // Zapomniana sesja zamyka się sama i nie gubi zrobionych serii.
  const f=czas(s,serie,t+BEZCZYNNOSC_MS+61000);assert.equal(f.etap,'koniec');assert.deepEqual([podsumuj(f,serie).serii,f.przerwana],[1,true])
  for(const e of ['gotowe','pauza'])assert.equal(q(q(s,e,t),'zakoncz',t).etap,'podsumowanie')
})
async function klub(t){
  const x=await swiat(t,{osoby:3,nazwy:{k1:'Hania Lis',k2:'Kuba Wilk'}})
  x.lustro=await x.stanowisko('Smart Mirror 1','lustro');x.brama=await x.stanowisko('Suwnica','sila');x.ekran=await x.maszyna('lustro',x.lustro)
  await x.karnet('k1');await x.wejdz('k1')
  return x
}
test('Smart Mirror: cały trening od wyboru do podsumowania, a na ekranie nie ma nazwiska, tytułu planu, uwag ani historii',async t=>{
  const x=await klub(t),{os,odmowa}=x,u=x.ekran
  const {id:plan}=await os('max','zapiszPlanSily',{nazwa:'Tajna nazwa planu',bloki:[{uklad:'serie',rundy:2,przerwa:30,cwiczenia:[{nazwa:'Przysiad z kettlem',powt:5,kg:12,rir:2,uwagi:'uwaga tylko dla Hani'}]}]})
  await odmowa(400,'max','zapiszPlanSily',{nazwa:'Po kontuzji kolana',bloki:PLAN.bloki},/zdrowia/)
  await os('max','przypiszPlanSily',{klucz:klucz(),plan,konto:'k1'})
  const moje=(await os('k1','mojaSila')).plany[0]
  assert.equal(moje.przypisanie.od,'Osoba MAX')
  const id=klucz()
  await odmowa(409,'k1','zacznijSesjeSily',{klucz:klucz(),stanowisko:await x.stanowisko()},/przy lustrze/)
  await os('k1','zacznijSesjeSily',{klucz:id,stanowisko:x.lustro})
  await os('k1','zacznijSesjeSily',{klucz:id,stanowisko:x.lustro})
  const widziane=[],ekran=async(z='obecnosc',d={stan:'gotowe'})=>{const w=(await u.slij(z,d)).stan;widziane.push(JSON.stringify(w));return w}
  let s=await ekran()
  assert.equal(s.sila.etap,'wybor');assert.equal(s.sila.plany[0].nazwa,'Twój plan')
  assert.equal((await u.proba('start',{trening:id})).s,409,'zwykły start nie omija wyboru i odliczania')
  s=await ekran('sesja',{co:'wybierz',plan:s.sila.plany[0].id});assert.deepEqual([s.sila.etap,s.sila.cwiczenie.nazwa,s.sila.cel.kg,s.sila.cel.rpe],['prezentacja','Przysiad z kettlem',12,8])
  assert.match(s.wieslaw.tekst,/^Przysiad z kettlem\./);assert.equal(s.wieslaw.stan,'wyjasnianie')
  assert.equal((await os('rita','mapa',{lokalizacja:'a'})).stanowiska.find(q=>q.id===x.lustro).stan,'uzywane')
  for(let i=0;i<2;i++){
    await ekran('sesja',{co:'gotowe'});await x.czas(DZIS,'10:0'+(i*2+1))
    await ekran('cwiczenie',{powtorzen:5,pewnosc:90});s=await ekran();assert.deepEqual([s.sila.etap,s.sila.licznik],['seria',5])
    await ekran('sesja',{co:'koniecSerii'});s=await ekran('sesja',{co:'zapisz',powt:5,kg:12,rir:3})
    assert.equal(s.sila.etap,i?'podsumowanie':'przerwa')
    if(!i){await x.czas(DZIS,'10:02');s=await ekran();assert.equal(s.sila.etap,'prezentacja')}
  }
  assert.deepEqual([s.sila.podsumowanie.serii,s.sila.podsumowanie.powtorzen,s.wieslaw.stan],[2,10,'gratulacje'])
  s=await ekran('sesja',{co:'potwierdz'});assert.equal(s.sila,undefined);assert.equal(s.trening,null)
  for(const w of widziane)assert.doesNotMatch(w,/Hania Lis|Tajna|uwaga tylko|k1"|historia|rekord/)
  const m=await os('k1','mojaSila');assert.equal(m.historia.length,1);assert.deepEqual([m.plany[0].propozycje[0].co,m.plany[0].propozycje[0].kg],['dodaj',14.5]);assert.equal(m.rekordy[0].ciezar.wartosc,12)
  await os('k1','przyjmijCiezar',{cwiczenie:'Przysiad z kettlem',kg:14.5});assert.equal((await os('k1','mojaSila')).plany[0].propozycje[0].teraz,14.5)
  // Obsługa i właściciel nie mają polecenia, które oddaje cudzy wynik.
  for(const k of ['max','rita','wiola'])await odmowa(403,k,'mojaSila')
  assert.equal((await os('wiola','silaKlubu')).zaMalo,true)
  await odmowa(404,'k2','usunSesjeSily',{id});await os('k1','usunSesjeSily',{id});assert.equal((await os('k1','mojaSila')).historia.length,0)
})
test('przerwanie: obsługa odwołuje, serwer pada, człowiek odchodzi. Zrobione serie zostają, a ekran jest pusty',async t=>{
  const x=await klub(t),{os}=x,u=x.ekran;let min=0
  const zrob=async()=>{
    const id=klucz();await os('k1','zacznijSesjeSily',{klucz:id,stanowisko:x.lustro,plan:'przed-lustrem'})
    await os('k1','krokSesjiSily',{krok:{co:'gotowe'}});await x.czas(DZIS,min>30?'11:31':'10:0'+ ++min)
    await os('k1','krokSesjiSily',{krok:{co:'koniecSerii'}});await os('k1','krokSesjiSily',{krok:{co:'zapisz',powt:12}});return id
  }
  const a=await zrob();await x.restart()
  assert.equal((await os('k1','mojaSesjaSily')).etap,'przerwa','sesja przeżyła restart serwera')
  await os('rita','odwolajTrening',{id:a})
  assert.equal(await os('k1','mojaSesjaSily'),null);assert.equal((await os('k1','mojaSila')).historia[0].podsumowanie.przerwana,true)
  await zrob();await x.czas(DZIS,'11:30');min=31
  assert.equal((await u.slij('obecnosc',{stan:'gotowe'})).stan.sila,undefined);assert.equal((await os('k1','mojaSila')).historia.length,2)
  assert.equal((await os('rita','mapa',{lokalizacja:'a'})).stanowiska.find(q=>q.id===x.lustro).stan,'wolne')
  // Zmiana stanowiska w trakcie zabiera sesję ze sobą, ale nie na bieżnię.
  const b=await zrob();await x.odmowa(409,'k1','przeniesTrening',{id:b,stanowisko:await x.stanowisko()})
  await os('k1','przeniesTrening',{id:b,stanowisko:x.brama});assert.equal((await u.slij('obecnosc',{stan:'gotowe'})).stan.sila,undefined);assert.equal((await os('k1','mojaSesjaSily')).etap,'przerwa')
})
test('gość przed lustrem: bez konta, bez śladu, tylko na wolnym stanowisku',async t=>{
  const x=await klub(t),{os}=x,u=x.ekran,ekran=async(z='obecnosc',d={stan:'gotowe'})=>(await u.slij(z,d)).stan
  assert.equal((await ekran()).silaMozliwa,true)
  assert.equal((await u.proba('sesja',{co:'gotowe'})).s,409)
  let s=await ekran('sesja',{co:'gosc'});assert.equal(s.sila.gosc,true);assert.ok(s.sila.plany.every(p=>p.id!=='cale-cialo'),'gość nie dostaje planu na maszyny')
  assert.equal((await os('rita','mapa',{lokalizacja:'a'})).stanowiska.find(q=>q.id===x.lustro).stan,'uzywane')
  await x.odmowa(409,'k1','zacznijSesjeSily',{klucz:klucz(),stanowisko:x.lustro})
  await ekran('sesja',{co:'wybierz',plan:'przed-lustrem'});await ekran('sesja',{co:'zakoncz'});s=await ekran('sesja',{co:'potwierdz'})
  assert.equal(s.sila,undefined);assert.equal((await os('rita','mapa',{lokalizacja:'a'})).stanowiska.find(q=>q.id===x.lustro).stan,'wolne')
  assert.equal((await (await x.maszyna('sila',x.brama)).proba('sesja',{co:'gosc'})).s,409)
})
test('trener: plan dla swoich, wyniki po zgodzie zawodnika, plan na zajęcia widzi tylko zapisana osoba, a grupa dostaje rozpiskę',async t=>{
  const x=await klub(t),{os,odmowa}=x
  await odmowa(403,'tomek','przypiszPlanSily',{klucz:klucz(),plan:'cale-cialo',konto:'k1'})
  const z=await x.zajecia({nazwa:'Obwód',prowadzacy:'tomek'});await x.zapisz('k1',z)
  const id=klucz();await os('tomek','przypiszPlanSily',{klucz:id,plan:'przed-lustrem',konto:'k1'})
  await os('k1','zacznijSesjeSily',{klucz:klucz(),stanowisko:x.lustro,plan:'moj-'+id});await os('k1','krokSesjiSily',{krok:{co:'gotowe'}});await x.czas(DZIS,'10:01')
  await os('k1','krokSesjiSily',{krok:{co:'koniecSerii'}});await os('k1','krokSesjiSily',{krok:{co:'zapisz',powt:12}});await os('k1','krokSesjiSily',{krok:{co:'zakoncz'}});await os('k1','krokSesjiSily',{krok:{co:'potwierdz'}})
  let p=(await os('tomek','silaPodopiecznych'))[0];assert.deepEqual([p.kto,p.pokaz,p.sesje],['Hania Lis',false,undefined])
  await os('k1','pokazSileTrenerowi',{id,tak:true});p=(await os('tomek','silaPodopiecznych'))[0];assert.equal(p.sesje.length,1)
  await os('k1','pokazSileTrenerowi',{id,tak:false});assert.equal((await os('tomek','silaPodopiecznych'))[0].sesje,undefined)
  const {id:swoj}=await os('tomek','zapiszPlanSily',{nazwa:'Plan Tomka',rodzaj:'bieg',bloki:PLAN.bloki});assert.equal((await os('tomek','planySily')).find(p=>p.id===swoj).cel,'bieg')
  assert.deepEqual((await os('tomek','osobySily')).map(o=>o.id),['k1'])
  await os('tomek','przypiszPlanSily',{klucz:klucz(),plan:'obwod-grupowy',zajecia:z})
  const cudze=await x.zajecia({nazwa:'Cudzy obwód',godzina:'20:00',prowadzacy:'max'});await odmowa(403,'tomek','przypiszPlanSily',{klucz:klucz(),plan:'obwod-grupowy',zajecia:cudze})
  assert.ok((await os('k1','mojaSila')).plany.some(q=>q.przypisanie.zajecia));assert.equal((await os('k2','mojaSila')).plany.length,0)
  assert.equal((await os('tomek','rozpiskaSily',{plan:'obwod-grupowy',zajecia:z})).osob,1)
  await odmowa(409,'tomek','rozpiskaSily',{plan:'cale-cialo',osob:4});await odmowa(404,'k2','cofnijPlanSily',{id});await os('k1','cofnijPlanSily',{id})
  assert.ok(dzien(1))
})

test('Lustro HPL • dwie osoby przy tym samym stanowisku i spóźnione polecenie',async t=>{
 const x=await klub(t),u=x.ekran
 await x.karnet('k2');await x.wejdz('k2')
 const start=async kto=>{
  await x.os(kto,'zacznijSesjeSily',{klucz:klucz(),stanowisko:x.lustro})
  return (await u.slij('obecnosc',{stan:'gotowe'},'stan')).odcinek
 }
 const a=await start('k1')
 assert.ok(a.etap)
 const b=await u.slij('sesja',{co:'zakoncz'},a.etap)
 await u.slij('sesja',{co:'potwierdz'},b.odcinek.etap)
 const c=await start('k2')
 assert.notEqual(a.sesja,c.sesja)
 assert.equal((await u.proba('sesja',{co:'zakoncz'},a.etap)).s,409)
 assert.equal((await u.proba('cwiczenie',{powtorzen:19,pewnosc:95},a.etap)).s,409)
 const po=await u.slij('obecnosc',{stan:'gotowe'},'stan')
 assert.equal(po.stan.sila.etap,'wybor')
 assert.deepEqual(po.odcinek,c)
})
