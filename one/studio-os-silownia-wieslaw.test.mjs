// Wiesław w klubie: godziny pracy, miejsca, ekrany wspólne, panele ról i odpowiedzi o sile.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {czeslaw} from './czeslaw/silnik.mjs'
import {swiat,klucz,DZIS,dzien} from './studio/swiat-testowy.mjs'
import {DOMYSLNE,PUBLICZNE,STANY,dostepny,przySesji,przyMaszynie,przyGrafiku,przyArenie} from './studio/wieslaw.mjs'
import {ETAPY,widok,nowa} from './studio/lustro.mjs'
import {rozwin,PLANY} from './studio/ruch.mjs'

const o=(d,g)=>Date.parse(d+'T'+g+'+01:00')
test('godziny pracy: ma dzień, przerwę na herbatę, wolną niedzielę i mówi, kiedy wróci',()=>{
  const u=DOMYSLNE,w=(d,g)=>{const x=dostepny(u,o(d,g));return [x.jest,x.powod,x.wraca]}
  assert.deepEqual(w(DZIS,'10:00'),[true,null,null]);assert.deepEqual(w(DZIS,'08:59'),[false,'przed','dziś o 09:00']);assert.deepEqual(w(DZIS,'13:10'),[false,'przerwa','o 13:30'])
  assert.deepEqual(w(DZIS,'17:00'),[false,'po','jutro o 09:00']);assert.deepEqual(w(dzien(5),'15:00'),[false,'po','w poniedziałek o 09:00'])
  assert.equal(dostepny({...u,wlaczony:false},o(DZIS,'10:00')).jest,false)
})
test('ekrany wspólne: każde zdanie ma dozwolony stan postaci i nie ma w nim imienia, zdrowia, pieniędzy ani rekordu',()=>{
  const u=DOMYSLNE,serie=rozwin(PLANY[1]),slowa=[]
  for(const etap of Object.keys(ETAPY))for(const nr of [0,4,9])for(const x of [u,{...u,zart:'bez',szczegoly:'krotko'}]){
    const s={...nowa(0),etap,nr,wroc:{etap:'seria'},wyniki:nr?[['Przysiad',5,40,null,2]]:[],start:0,licznik:nr,przerwana:nr===4},w=przySesji(widok(s,serie,1000),x);slowa.push([w,x])
  }
  for(const t of [null,{stan:'czeka',nazwa:'Bieg',kroki:[{sekundy:9}]},{stan:'trwa',nazwa:'Bieg',start:0,kroki:[{nazwa:'Szybciej',sekundy:60,wysilek:7,wskazowka:''}]}])for(const ms of [1000,99000])slowa.push([przyMaszynie(t,ms,u),u])
  slowa.push([przyGrafiku({zajecia:[{nazwa:'Joga',godzina:'18:00',wolne:3}]},1050,u),u],[przyGrafiku({zajecia:[]},1050,u),u],[przyArenie({stan:'trwa',tory:[{tor:2,procent:40,kto:'Pseudonim'}]}),u])
  for(const [w,x] of slowa){assert.ok(STANY.includes(w.stan),w.stan);assert.ok(w.tekst.length>5&&w.tekst.length<=260,w.tekst);assert.doesNotMatch(w.tekst,/undefined|null|Pseudonim|\d ?zł|rekord|ból|kontuz|zdrow|Cześć,/i);if(x.zart==='bez')assert.doesNotMatch(w.tekst,/herbat|Wąs|moim wieku/)}
  assert.ok(!STANY.includes('troska')&&!STANY.includes('ostrzezenie'))
  assert.match(slowa.find(([w])=>/Joga/.test(w.tekst))[0].tekst,/Za 30 min zaczyna się Joga\. Wolne miejsca: 3\./)
})
test('ustawienia klubu: dwanaście godzin to granica, wyłączone miejsce milczy, a trening idzie dalej bez Wiesława',async t=>{
  const x=await swiat(t,{osoby:1}),{os,odmowa}=x,u=await os('wiola','ustawieniaWieslawa'),{wlaczony,miejsca,zart,szczegoly,godziny}=u,q={wlaczony,miejsca,zart,szczegoly,godziny,wersja:0}
  assert.equal(u.godzinWTygodniu,41.5)
  await odmowa(400,'wiola','zapiszWieslawa',{...q,godziny:[{od:'06:00',do:'22:00'},...godziny.slice(1)]},/dwanaście godzin/)
  await odmowa(400,'wiola','zapiszWieslawa',{...q,godziny:Array(7).fill({od:'08:00',do:'20:00'})},/wolny dzień/)
  await odmowa(400,'wiola','zapiszWieslawa',{...q,zart:'swojsko'});await odmowa(403,'rita','zapiszWieslawa',q);await odmowa(403,'k1','ustawieniaWieslawa')
  const l=await x.stanowisko('Smart Mirror 1','lustro'),e=await x.maszyna('lustro',l),r=await x.maszyna('recepcja'),s=await x.maszyna('ekran'),slij=async m=>(await m.slij('obecnosc',{stan:'gotowe'})).stan
  for(const m of [e,r,s])assert.equal((await slij(m)).wieslaw.jest,true)
  await os('wiola','zapiszWieslawa',{...q,miejsca:miejsca.filter(m=>m!=='recepcja')});await odmowa(409,'wiola','zapiszWieslawa',q)
  assert.equal((await slij(r)).wieslaw,null)
  await x.czas(DZIS,'18:00');assert.match((await slij(e)).wieslaw.tekst,/po pracy\. Wraca jutro o 09:00/)
  assert.equal((await e.slij('sesja',{co:'gosc'})).stan.sila.etap,'wybor','lustro działa także po pracy Wiesława')
  assert.equal(PUBLICZNE.length,5)
})
test('panele: każda rola dostaje swoje zdanie, właściciel liczby bez nazwisk, a na podpowiedziane pytania Wiesław umie odpowiedzieć',async t=>{
  const x=await swiat(t,{osoby:2,nazwy:{k1:'Hania Lis',k2:'Kuba Wilk'}}),{os}=x
  x.odNowa();await x.zespol()
  const l=await x.stanowisko('Smart Mirror 1','lustro');await x.karnet('k1');await x.wejdz('k1');const z=await x.zajecia({nazwa:'Obwód',prowadzacy:'tomek'});await x.zapisz('k1',z)
  const id=klucz();await os('max','przypiszPlanSily',{klucz:id,plan:'sila-biegacza',konto:'k1'})
  await os('k1','zacznijSesjeSily',{klucz:klucz(),stanowisko:l,plan:'moj-'+id});await os('k1','krokSesjiSily',{krok:{co:'gotowe'}});await x.czas(DZIS,'10:01');for(const k of [{co:'koniecSerii'},{co:'zapisz',powt:6,kg:40,rir:3},{co:'zakoncz'},{co:'potwierdz'}])await os('k1','krokSesjiSily',{krok:k})
  assert.match((await os('k1','wieslaw')).tekst,/Dziś o 18:00 masz Obwód/);assert.match((await os('tomek','wieslaw')).tekst,/Prowadzisz dziś zajęcia: 1\..*zapisanych 1/);assert.match((await os('wiola','wieslaw')).tekst,/Wejścia dziś: 1\./)
  const cz=czeslaw({db:new DatabaseSync(':memory:'),wykonaj:(sesja,typ,q)=>x.s.post(typ,q,sesja)}),OS={wiola:'recepcjonista',rita:'recepcjonista',tomek:'trener',k1:'asystent'}
  for(const k of ['k1','tomek','wiola','rita'])for(const p of (await os(k,'wieslaw')).pytania){
    const w=await cz.zapytaj(await x.sesja(k),{osobowosc:OS[k],tekst:p})
    assert.ok(w.zrodlo!=='brak'&&!/nie wiem|nie umiem|nie mam/i.test(w.tresc),k+': '+p+' → '+w.tresc)
    if(k!=='k1')assert.doesNotMatch(w.tresc,/Hania|Kuba/)
  }
  const pyt=async(k,tekst)=>(await cz.zapytaj(await x.sesja(k),{osobowosc:OS[k],tekst})).tresc
  assert.match(await pyt('k1','Wyjaśnij mój plan siłowy'),/Siła dla biegacza trwa około/);assert.match(await pyt('k1','Jakie mam wyniki na siłowni?'),/Przysiad: 6 powt\. po 40 kg/);assert.match(await pyt('k1','Czy mam dołożyć ciężaru?'),/Decyzja: Twoja/)
  assert.doesNotMatch(await pyt('rita','Jakie wyniki na siłowni ma Hania?'),/40 kg/)
})
test('kto wyłączył żarty albo woli krócej, ma tak samo przy lustrze: osoba może Wiesława tylko wyciszyć, a klub decyduje o reszcie',async t=>{
  const x=await swiat(t,{osoby:2,serwer:{docelowy:false}}),{os}=x
  x.odNowa();await x.zespol()
  const l=await x.stanowisko('Smart Mirror 1','lustro'),e=await x.maszyna('lustro',l)
  const slowa=async k=>{
    await x.karnet(k);await x.wejdz(k)
    const id=klucz();await os('max','przypiszPlanSily',{klucz:id,plan:'sila-biegacza',konto:k})
    await os(k,'zacznijSesjeSily',{klucz:klucz(),stanowisko:l,plan:'moj-'+id})
    const w=(await e.slij('obecnosc',{stan:'gotowe'})).stan.wieslaw.tekst
    await os(k,'krokSesjiSily',{krok:{co:'zakoncz'}});await os(k,'krokSesjiSily',{krok:{co:'potwierdz'}})
    return w
  }
  const ZART=/Ja popatrzę|Czapka na głowie/,zwykle=await slowa('k1')
  assert.match(zwykle,ZART,'klub pozwala na delikatny żart')
  await x.s.ok('czeslawPamietaj',{rodzaj:'humor',wartosc:'wyłączony'},await x.sesja('k2'))
  const bez=await slowa('k2')
  assert.doesNotMatch(bez,ZART);assert.equal(zwykle.startsWith(bez),true,'te same słowa, tylko bez żartu')
  await x.s.ok('czeslawPamietaj',{rodzaj:'styl',wartosc:'krótko'},await x.sesja('k2'))
  const krocej=await slowa('k2')
  assert.ok(krocej.length<bez.length&&bez.startsWith(krocej),krocej)
  // Ustawienie klubu „bez żartów” zostaje także przy osobie, która je lubi.
  const u=await os('wiola','ustawieniaWieslawa'),{wlaczony,miejsca,szczegoly,godziny,wersja}=u
  await os('wiola','zapiszWieslawa',{wlaczony,miejsca,zart:'bez',szczegoly,godziny,wersja})
  assert.doesNotMatch(await slowa('k1'),ZART)
})
