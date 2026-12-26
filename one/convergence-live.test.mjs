import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {join} from 'node:path'
import {SYSTEM} from './genesis/genesis.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'

// Tożsamość na żywo: każda zmiana w Genesis obowiązuje w One od następnego żądania,
// bez restartu. Wszystko przez HTTP, na nowych kontach i nowych organizacjach.
const st=async(s,typ,q,id)=>(await s.post(typ,q,id)).s
async function ludzie(s,lista){
  const z={}
  for(const id of lista)z[id]=await s.zarejestruj(id,'Konto '+id)
  return z
}
const wejdz=async(s,zeton,org,rola)=>(await s.toz(zeton,{typ:'wejdz',org,rola})).sesja
async function dolacz(s,z,zarzadca,org,konto,rola,klucz){
  await s.cmd(z[zarzadca],org,'wlasciciel',{typ:'zapros',konto,rola,klucz:'zap-'+klucz})
  await s.toz(z[konto],{typ:'odpowiedz',org,rola,tak:true,klucz:'odp-'+klucz})
}

test('nowa organizacja i nowi członkowie działają w One bez restartu',async t=>{
  const s=srodowisko(t)
  const g=await s.start()
  const z=await ludzie(s,['wera','igor','piotr'])
  assert.equal((await s.wejscie({typ:'wejdz',zeton:z.wera,org:'las',rola:'wlasciciel'})).s,403,'organizacji jeszcze nie ma')
  const w=await s.toz(z.wera,{typ:'zaloz',id:'las',nazwa:'Leśna Ekipa',rodzaj:'studio',klucz:'o1'})
  assert.deepEqual([w.rodzaj,w.pakiet],['studio','studio'])
  const wl=await wejdz(s,z.wera,'las','wlasciciel')
  assert.equal((await s.ok('kontekst',{},wl)).nazwa,'Leśna Ekipa')
  assert.deepEqual((await s.ok('studio',{},wl)).klienci,[])
  await dolacz(s,z,'wera','las','igor','zawodnik','1')
  await dolacz(s,z,'wera','las','piotr','trener','2')
  assert.deepEqual((await s.ok('studio',{},wl)).klienci.map(k=>k.id),['igor'],'otwarta sesja właścicielki widzi nowego członka')
  const igor=await wejdz(s,z.igor,'las','zawodnik')
  assert.equal((await s.ok('wlasne',{},igor)).nazwa,'Konto igor')
  await s.ok('importuj',{},igor)
  assert.ok((await s.ok('porownaj',{},igor)).para,'nowy profil ma własny import')
  const piotr=await wejdz(s,z.piotr,'las','trener')
  assert.equal(await st(s,'raportSerii',{cel:'igor'},piotr),403,'trener bez relacji i zgody nie widzi nic')
  // Zmiana wykonana poza routerem (narzędzie operatora w tym samym procesie) też jest widoczna od razu.
  g.utworzKonto(SYSTEM,{id:'zosia',nazwa:'Zosia Spoza'})
  g.nadajRole(SYSTEM,{org:'las',konto:'zosia',rola:'zawodnik'})
  assert.equal((await s.ok('wlasne',{},await s.zaloguj('zosia','las','zawodnik'))).nazwa,'Zosia Spoza')
  assert.deepEqual((await s.ok('studio',{},wl)).klienci.map(k=>k.id),['igor','zosia'])
  g.utworzKonto(SYSTEM,{id:'celina',nazwa:'Celina Spoza'})
  g.nadajRole(SYSTEM,{org:'las',konto:'celina',rola:'zawodnik'})
  assert.deepEqual((await s.ok('studio',{},wl)).klienci.map(k=>k.id),['celina','igor','zosia'],'pierwsze żądanie otwartej sesji po zmianie widzi nowy stan')
  await s.cmd(z.wera,'las','wlasciciel',{typ:'nazwaOrganizacji',nazwa:'Leśna Drużyna',klucz:'n1'})
  assert.equal((await s.ok('kontekst',{},wl)).nazwa,'Leśna Drużyna','nazwa organizacji zmienia się w otwartej sesji')
  assert.equal(g.sprawdz().ok,true)
})

test('zmiana roli, relacji i odejście podczas aktywnej sesji',async t=>{
  const s=srodowisko(t)
  const g=await s.start()
  const z=await ludzie(s,['wera','igor','kuba','piotr','tola'])
  await s.toz(z.wera,{typ:'zaloz',id:'las',nazwa:'Leśna Ekipa',rodzaj:'studio',klucz:'o1'})
  for(const [konto,rola] of [['igor','zawodnik'],['kuba','zawodnik'],['piotr','trener'],['tola','trener']])await dolacz(s,z,'wera','las',konto,rola,konto)
  const wera=(typ,q)=>s.cmd(z.wera,'las','wlasciciel',{typ,...q})
  await wera('polacz',{zawodnik:'igor',trener:'piotr',klucz:'r1'})
  let igor=await wejdz(s,z.igor,'las','zawodnik'),piotr=await wejdz(s,z.piotr,'las','trener')
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['plan','treningi'],klucz:'z1'},igor)
  assert.equal((await s.ok('wlasne',{},igor)).zgoda,true,'flaga zgody One wynika z Genesis')
  assert.equal(await st(s,'raportSerii',{cel:'igor'},piotr),401,'sesja trenera sprzed zgody jest zamykana')
  piotr=await wejdz(s,z.piotr,'las','trener')
  await s.ok('raportSerii',{cel:'igor'},piotr)
  const wersja=async sesja=>(await s.ok('plan',{},sesja)).osoby.find(o=>o.nazwa==='Konto igor').wersja
  const przed=await wersja(piotr)

  // Zmiana roli: członek dostaje drugą rolę i przełącza się na nią bez restartu.
  assert.equal(await st(s,'zmien',{org:'las',rola:'pracownik'},piotr),403)
  await wera('nadaj',{konto:'piotr',rola:'pracownik',klucz:'p1'})
  assert.equal(await st(s,'raportSerii',{cel:'igor'},piotr),401,'zmiana dostępu zamyka otwartą sesję')
  piotr=await wejdz(s,z.piotr,'las','trener')
  const recepcja=await s.ok('zmien',{org:'las',rola:'pracownik'},piotr)
  assert.equal((await s.ok('kontekst',{},recepcja)).rola,'pracownik')
  assert.equal(await st(s,'raportSerii',{cel:'igor'},recepcja),403,'aktywna rola pracownika nie daje danych sportowych')
  await wera('odbierz',{konto:'piotr',rola:'pracownik',powod:'koniec zastępstwa',klucz:'p2'})
  assert.equal(await st(s,'kontekst',{},recepcja),401)
  piotr=await wejdz(s,z.piotr,'las','trener')
  assert.equal(await st(s,'zmien',{org:'las',rola:'pracownik'},piotr),403,'odebrana rola znika bez restartu')
  assert.equal((await s.wejscie({typ:'wejdz',zeton:z.piotr,org:'las',rola:'pracownik'})).s,403)

  // Zmiana relacji: stary trener traci dostęp, nowy zyskuje go dopiero po zgodzie zawodnika.
  await wera('zmienTrenera',{zawodnik:'igor',z:'piotr',na:'tola',klucz:'t1'})
  assert.equal(await st(s,'raportSerii',{cel:'igor'},piotr),401)
  piotr=await wejdz(s,z.piotr,'las','trener')
  assert.equal(await st(s,'raportSerii',{cel:'igor'},piotr),403,'poprzedni trener nie widzi zawodnika')
  assert.ok(!JSON.stringify(await s.ok('plan',{},piotr)).includes('Konto igor'))
  let tola=await wejdz(s,z.tola,'las','trener')
  assert.equal(await st(s,'raportSerii',{cel:'igor'},tola),403,'zgoda nie przechodzi na nowego trenera')
  assert.equal(await st(s,'wlasne',{},igor),401)
  igor=await wejdz(s,z.igor,'las','zawodnik')
  assert.equal((await s.ok('wlasne',{},igor)).zgoda,false)
  await s.ok('genesis',{typ:'udziel',odbiorca:'tola',zakresy:['plan','treningi'],klucz:'z2'},igor)
  tola=await wejdz(s,z.tola,'las','trener')
  await s.ok('raportSerii',{cel:'igor'},tola)
  const poZmianie=await wersja(tola)
  assert.ok(poZmianie>przed,'plan zawodnika zachował ciągłość wersji przy zmianie trenera')

  // Odejście w aktywnej sesji. Zapis profilu czeka na powrót.
  await s.ok('importuj',{},igor)
  await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},igor)
  await s.ok('genesis',{typ:'opusc',klucz:'x1'},igor)
  assert.equal(await st(s,'wlasne',{},igor),401)
  assert.equal((await s.wejscie({typ:'wejdz',zeton:z.igor,org:'las',rola:'zawodnik'})).s,403)
  assert.equal(await st(s,'demo',{konto:'igor'}),403)
  const wl=await wejdz(s,z.wera,'las','wlasciciel')
  assert.deepEqual((await s.ok('studio',{},wl)).klienci.map(k=>k.id),['kuba'])
  tola=await wejdz(s,z.tola,'las','trener')
  assert.equal(await st(s,'raportSerii',{cel:'igor'},tola),403)
  assert.deepEqual((await s.toz(z.igor,{typ:'ja'})).role,[],'konto zostaje, role znikają')
  assert.deepEqual(g.zgody(SYSTEM,{org:'las',zawodnik:'igor'}).filter(x=>x.stan==='udzielona'&&!g.zgody(SYSTEM,{org:'las',zawodnik:'igor'}).some(y=>y.odbiorca===x.odbiorca&&y.zakres===x.zakres&&y.wersja>x.wersja)),[],'odejście cofa zgody')

  // Powrót: nowe zaproszenie, nowa relacja, nowa zgoda. Plan i dziennik wracają, zgody nie.
  await dolacz(s,z,'wera','las','igor','zawodnik','powrot')
  igor=await wejdz(s,z.igor,'las','zawodnik')
  assert.equal((await s.ok('wlasne',{},igor)).zgoda,false)
  assert.deepEqual((await s.ok('porownaj',{},igor)).wpisy.map(w=>w.metry),[5000],'dziennik aktywności przetrwał odejście i powrót')
  assert.equal(await st(s,'raportSerii',{cel:'igor'},tola),403,'powrót nie przywraca relacji ani zgody')
  await wera('polacz',{zawodnik:'igor',trener:'tola',klucz:'r2'})
  igor=await wejdz(s,z.igor,'las','zawodnik')
  await s.ok('genesis',{typ:'udziel',odbiorca:'tola',zakresy:['plan'],klucz:'z3'},igor)
  tola=await wejdz(s,z.tola,'las','trener')
  assert.ok(await wersja(tola)>poZmianie,'wersja planu ciągnie się od stanu sprzed odejścia, nie od zera')
  assert.equal(await st(s,'raportSerii',{cel:'igor'},tola),403,'zgoda tylko na plan nie otwiera treningów')

  // Stan na żywo jest tym samym, co stan po restarcie.
  const widok=async()=>{
    const a=await wejdz(s,z.igor,'las','zawodnik'),b=await wejdz(s,z.tola,'las','trener'),c=await wejdz(s,z.wera,'las','wlasciciel'),d=await wejdz(s,z.kuba,'las','zawodnik')
    const k=async id=>{const {wygasa,rewizja,...reszta}=await s.ok('kontekst',{},id);return reszta}
    return {igor:await s.ok('wlasne',{},a),kuba:await s.ok('wlasne',{},d),plan:await s.ok('plan',{},b),studio:(await s.ok('studio',{},c)).klienci,
      konteksty:[await k(a),await k(b),await k(c),await k(d)],dziennik:(await s.ok('porownaj',{},a)).wpisy.map(w=>w.metry),
      czlonkowie:await s.cmd(z.wera,'las','wlasciciel',{typ:'czlonkowie'})}
  }
  const naZywo=await widok()
  await s.stop()
  await s.start()
  for(const id of Object.keys(z))z[id]=await s.zetonDla('sub-'+id)
  assert.deepEqual(await widok(),naZywo)
})

test('niezależny trener, studio i klub: Genesis trzyma tożsamość, One pakiet',async t=>{
  const s=srodowisko(t)
  const g=await s.start()
  const z=await ludzie(s,['kuba','wera','olek','ada'])
  const d=await s.wejscie({typ:'dostawcy'})
  assert.deepEqual(d.j.rodzaje.map(r=>r.id),['trener','studio','klub'])
  const solo=await s.toz(z.kuba,{typ:'zaloz',id:'kuba-biega',nazwa:'Kuba Biega',rodzaj:'trener',klucz:'o1'})
  assert.deepEqual([solo.rodzaj,solo.pakiet,solo.zdarzenia],['trener','pro',3])
  assert.deepEqual(await s.toz(z.kuba,{typ:'zaloz',id:'kuba-biega',nazwa:'Kuba Biega',rodzaj:'trener',klucz:'o1'}),{powtorzenie:true,zdarzenia:0,rodzaj:'trener',pakiet:'pro'})
  assert.deepEqual((await s.toz(z.kuba,{typ:'ja'})).role.map(r=>r.rola).sort(),['trener','wlasciciel'])
  await s.toz(z.wera,{typ:'zaloz',id:'studio-wery',nazwa:'Studio Wery',rodzaj:'studio',klucz:'o2'})
  await s.toz(z.olek,{typ:'zaloz',id:'klub-olka',nazwa:'Klub Olka',rodzaj:'klub',klucz:'o3'})
  assert.deepEqual((await s.toz(z.wera,{typ:'ja'})).role.map(r=>r.rola),['wlasciciel'],'właścicielka studia nie zostaje trenerem z automatu')
  assert.deepEqual(await s.cmd(z.kuba,'kuba-biega','wlasciciel',{typ:'pakiet'}),{rodzaj:'trener',pakiet:'pro',nazwa:'Coach Pro'})
  // Odmowy: cudzy identyfikator, nieznany rodzaj, próba wyboru pakietu, brak sesji tożsamości.
  for(const [q,kod] of [[{id:'kuba-biega',nazwa:'Przejęcie',rodzaj:'studio',klucz:'x1'},409],[{id:'nowa',nazwa:'Nowa',rodzaj:'korporacja',klucz:'x2'},400],
    [{id:'nowa',nazwa:'Nowa',rodzaj:'studio',pakiet:'max',klucz:'x3'},400],[{id:'Zła Nazwa',nazwa:'Nowa',rodzaj:'studio',klucz:'x4'},400],[{id:'platforma',nazwa:'P',rodzaj:'studio',klucz:'x5'},400]]){
    assert.equal((await s.wejscie({typ:'zaloz',zeton:z.ada,...q})).s,kod,JSON.stringify(q))
  }
  assert.equal((await s.wejscie({typ:'zaloz',zeton:'nie-ma',id:'nowa',nazwa:'Nowa',rodzaj:'studio',klucz:'x6'})).s,401)
  assert.deepEqual(g.spis(SYSTEM).organizacje,['klub-olka','kuba-biega','studio-wery'],'odmowy nie zostawiają organizacji')
  const one=new DatabaseSync(join(s.katalog,'heritage.sqlite'),{readOnly:true})
  assert.deepEqual(one.prepare('SELECT org,rodzaj,pakiet FROM one_pakiety ORDER BY org').all().map(w=>({...w})),
    [{org:'klub-olka',rodzaj:'klub',pakiet:'studio'},{org:'kuba-biega',rodzaj:'trener',pakiet:'pro'},{org:'studio-wery',rodzaj:'studio',pakiet:'studio'}],'odmowy nie zostawiają wpisu pakietu')
  one.close()
  // Każda z trzech organizacji działa w One od razu.
  const trener=await wejdz(s,z.kuba,'kuba-biega','trener')
  assert.deepEqual((await s.ok('plan',{},trener)).osoby,[])
  assert.deepEqual((await s.ok('studio',{},await wejdz(s,z.wera,'studio-wery','wlasciciel'))).klienci,[])
  assert.deepEqual((await s.ok('studio',{},await wejdz(s,z.olek,'klub-olka','wlasciciel'))).klienci,[])
  // Pakiet Coach Pro nie ma modułu studia: właściciel solo zarządza organizacją w Control Center, nie w panelu studia One.
  assert.notEqual((await s.wejscie({typ:'wejdz',zeton:z.kuba,org:'kuba-biega',rola:'wlasciciel'})).s,200)
  assert.deepEqual((await s.cmd(z.kuba,'kuba-biega','wlasciciel',{typ:'czlonkowie'})).osoby.map(o=>o.konto),['kuba'])
  // Właściciel nie ma z urzędu dostępu do danych sportowych.
  await dolacz(s,z,'kuba','kuba-biega','ada','zawodnik','a')
  await s.cmd(z.kuba,'kuba-biega','wlasciciel',{typ:'polacz',zawodnik:'ada',trener:'kuba',klucz:'r1'})
  const kuba=await wejdz(s,z.kuba,'kuba-biega','trener')
  assert.equal(await st(s,'raportSerii',{cel:'ada'},kuba),403,'założyciel bez zgody zawodniczki nie widzi treningów')
  assert.equal(g.moze({konto:'kuba',org:'kuba-biega',rola:'wlasciciel',akcja:'podopieczny.czytaj',cel:'ada',zakres:'treningi'}).ok,false)
  // Limit organizacji na konto obowiązuje także tutaj.
  for(let i=0;i<4;i++)await s.toz(z.ada,{typ:'zaloz',id:'ada-'+i,nazwa:'Ada '+i,rodzaj:'trener',klucz:'l'+i})
  await s.toz(z.ada,{typ:'zaloz',id:'ada-4',nazwa:'Ada 4',rodzaj:'trener',klucz:'l4'})
  assert.equal((await s.wejscie({typ:'zaloz',zeton:z.ada,id:'ada-5',nazwa:'Ada 5',rodzaj:'trener',klucz:'l5'})).s,429)
  await s.stop()
  await s.start()
  const po=await s.zetonDla('sub-kuba')
  assert.deepEqual(await s.cmd(po,'kuba-biega','wlasciciel',{typ:'pakiet'}),{rodzaj:'trener',pakiet:'pro',nazwa:'Coach Pro'},'przydział przetrwał restart')
  assert.deepEqual((await s.ok('plan',{},await wejdz(s,po,'kuba-biega','trener'))).osoby.map(o=>o.nazwa),[])
})

test('operacje listowe trenera są przycinane do zakresów zgody każdej osoby',async t=>{
  const s=srodowisko(t)
  await s.start()
  const z=await ludzie(s,['wera','igor','kuba','piotr'])
  await s.toz(z.wera,{typ:'zaloz',id:'las',nazwa:'Las',rodzaj:'studio',klucz:'o'})
  for(const [konto,rola] of [['igor','zawodnik'],['kuba','zawodnik'],['piotr','trener']])await dolacz(s,z,'wera','las',konto,rola,konto)
  for(const zawodnik of ['igor','kuba'])await s.cmd(z.wera,'las','wlasciciel',{typ:'polacz',zawodnik,trener:'piotr',klucz:'r'+zawodnik})
  const udziel=async(konto,zakresy,klucz)=>s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy,klucz},await wejdz(s,z[konto],'las','zawodnik'))
  await udziel('igor',['plan'],'u1')
  await udziel('kuba',['treningi'],'u2')
  const piotr=await wejdz(s,z.piotr,'las','trener')
  const plan=await s.ok('plan',{},piotr)
  assert.deepEqual(plan.osoby.map(a=>a.id),['igor'],'lista planów pomija osobę bez zgody na plan')
  assert.deepEqual([plan.osoby[0].tempo,plan.osoby[0].metry,plan.osoby[0].tetno],[null,null,null],'zgoda na plan nie odsłania danych treningowych ani tętna')
  assert.equal(plan.osoby[0].plan.length,7)
  // Wybór domyślny, wyszukiwanie i jawne wskazanie dają ten sam, przycięty profil (odbiór C1).
  const pIgor=await s.ok('pulpit',{},piotr),pKuba=await s.ok('pulpit',{tekst:'Konto kuba',strona:0},piotr)
  for(const [cel,wzor] of [['igor',pIgor],['kuba',pKuba]]){
    const jawny=await s.ok('pulpit',{cel},piotr)
    assert.deepEqual([jawny.profil,jawny.raport],[wzor.profil,wzor.raport],'pulpit z jawnym celem: '+cel)
    assert.ok(!Object.hasOwn(jawny.profil,'okresy'),'historia decyzji zawodnika nie trafia do trenera')
  }
  assert.deepEqual(pIgor.osoby.map(a=>a.id),['igor','kuba'])
  assert.deepEqual([pIgor.profil.id,pIgor.profil.plan.length,pIgor.profil.tempo,pIgor.raport],['igor',7,null,null])
  assert.deepEqual([pKuba.profil.id,pKuba.profil.plan,pKuba.profil.cel,pKuba.profil.zlecenia,pKuba.profil.tetno],['kuba',null,null,null,null])
  assert.ok(pKuba.raport&&pKuba.profil.tempo>0,'zgoda na treningi odsłania raport i tempo')
  assert.deepEqual(pKuba.profil.zakresy,{plan:false,treningi:true,tetno:false,odczucia:false,zywienie:false,regeneracja:false,bol:false,wizyty:false})
  assert.equal((await s.ok('pulpit',{cel:null},piotr)).profil.id,'igor','panel One wysyła cel równy null')
  // Osoba bez żadnego zakresu albo spoza listy: odmowa, nie profil kogoś innego.
  for(const cel of ['wera','piotr','nikt',5,{}])assert.equal(await st(s,'pulpit',{cel},piotr),403,'pulpit z celem bez zgody: '+JSON.stringify(cel))
  // Operacje wskazujące osobę: tylko te z jej zakresu.
  const wolno=async cel=>{
    const lista=[]
    for(const typ of ['decyzjePlanu','raportSerii','raportBiegu','historiaSerii','historiaBiegow','pomiary','sezon','rejestrFit','zlecBieg','szkic','zatwierdz','ocenaSerii','komentuj']){
      if((await s.post(typ,{cel},piotr)).s===200)lista.push(typ)
    }
    return lista
  }
  assert.deepEqual(await wolno('igor'),['decyzjePlanu'])
  assert.deepEqual((await wolno('kuba')).filter(x=>!['raportSerii','raportBiegu','historiaSerii','pomiary','sezon'].includes(x)),[],'zgoda na treningi nie otwiera żadnej operacji planu')
  assert.ok((await wolno('kuba')).includes('raportSerii'))
  // Szkic kopiujący plan od osoby bez zgody na plan jest odrzucany, zanim One go zobaczy.
  assert.equal(await st(s,'szkic',{cel:'igor',z:'kuba',wersja:pIgor.profil.wersja,wersjaZ:pKuba.profil.wersja,dzien:0},piotr),403)
  await s.ok('genesis',{typ:'cofnij',odbiorca:'piotr',zakresy:['treningi'],klucz:'c1'},await wejdz(s,z.kuba,'las','zawodnik'))
  const bezKuby=await wejdz(s,z.piotr,'las','trener')
  assert.equal(await st(s,'pulpit',{cel:'kuba'},bezKuby),403,'po cofnięciu ostatniego zakresu odmowa')
  assert.deepEqual((await s.ok('pulpit',{},bezKuby)).osoby.map(a=>a.id),['igor'])
  await udziel('kuba',['treningi'],'u2b')
  // Tętno ma własny zakres.
  await udziel('kuba',['tetno','plan'],'u3')
  assert.equal((await s.ok('pulpit',{cel:'kuba'},await wejdz(s,z.piotr,'las','trener'))).profil.plan.length,7,'przy obu zakresach jawny cel działa')
  const po=await s.ok('plan',{},await wejdz(s,z.piotr,'las','trener'))
  assert.deepEqual(po.osoby.map(a=>[a.id,a.zakresy.tetno,a.metry===null]),[['igor',false,true],['kuba',true,false]])
})

test('zapis profilu osoby, która odeszła, przetrwa restart i wraca razem z nią',async t=>{
  const s=srodowisko(t)
  await s.start()
  const z=await ludzie(s,['wera','igor','piotr'])
  await s.toz(z.wera,{typ:'zaloz',id:'las',nazwa:'Las',rodzaj:'studio',klucz:'o'})
  for(const [konto,rola] of [['igor','zawodnik'],['piotr','trener']])await dolacz(s,z,'wera','las',konto,rola,konto)
  const polaczIZgoda=async klucz=>{
    await s.cmd(z.wera,'las','wlasciciel',{typ:'polacz',zawodnik:'igor',trener:'piotr',klucz:'r'+klucz})
    await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['plan'],klucz:'u'+klucz},await wejdz(s,z.igor,'las','zawodnik'))
    return (await s.ok('plan',{},await wejdz(s,z.piotr,'las','trener'))).osoby[0].wersja
  }
  const przed=await polaczIZgoda('1')
  await s.ok('genesis',{typ:'opusc',klucz:'x'},await wejdz(s,z.igor,'las','zawodnik'))
  await s.stop()
  await s.start()
  for(const id of Object.keys(z))z[id]=await s.zetonDla('sub-'+id)
  await dolacz(s,z,'wera','las','igor','zawodnik','powrot')
  assert.ok(await polaczIZgoda('2')>przed,'wersja planu ciągnie się przez odejście, restart i powrót')
  // Trener, którego nie ma już w relacji, nie przejmuje szkicu ani planu.
  assert.equal(await st(s,'raportSerii',{cel:'igor'},await wejdz(s,z.piotr,'las','trener')),403)
})

test('aktywną rolę wskazaną w poleceniu sprawdza Genesis, nie deklaracja',async t=>{
  const s=srodowisko(t,{docelowy:true})
  await s.start()
  const z=await ludzie(s,['wera','igor'])
  await s.toz(z.wera,{typ:'zaloz',id:'las',nazwa:'Las',rodzaj:'studio',klucz:'o'})
  await dolacz(s,z,'wera','las','igor','zawodnik','i')
  for(const [rola,q] of [['trener',{typ:'podopieczni'}],['wlasciciel',{typ:'pakiet'}],['administrator',{typ:'ja'}],['pracownik',{typ:'historia'}]]){
    assert.equal((await s.wejscie({typ:'polecenie',zeton:z.igor,org:'las',rola,q})).s,403,rola+' '+q.typ)
  }
  assert.equal((await s.wejscie({typ:'polecenie',zeton:z.wera,org:'las',rola:'trener',q:{typ:'podopieczni'}})).s,403,'właścicielka studia nie jest trenerką')
  assert.equal((await s.cmd(z.igor,'las','zawodnik',{typ:'ja'})).rola,'zawodnik')
})

test('szkic planu należy do okresu zgody na plan: cofnięcie samego planu zamyka go, także poza działającym One',async t=>{
  const s=srodowisko(t)
  await s.start()
  const z=await ludzie(s,['wera','igor','kuba','piotr'])
  await s.toz(z.wera,{typ:'zaloz',id:'las',nazwa:'Las',rodzaj:'studio',klucz:'o'})
  for(const [konto,rola] of [['igor','zawodnik'],['kuba','zawodnik'],['piotr','trener']])await dolacz(s,z,'wera','las',konto,rola,konto)
  let nr=0
  const zgoda=async(konto,typ,zakresy)=>s.ok('genesis',{typ,odbiorca:'piotr',zakresy,klucz:'z'+nr++},await wejdz(s,z[konto],'las','zawodnik'))
  for(const zawodnik of ['igor','kuba']){
    await s.cmd(z.wera,'las','wlasciciel',{typ:'polacz',zawodnik,trener:'piotr',klucz:'r'+zawodnik})
    await zgoda(zawodnik,'udziel',['plan','treningi'])
  }
  const trener=()=>wejdz(s,z.piotr,'las','trener')
  const stan=async()=>{
    const osoby=(await s.ok('plan',{},await trener())).osoby
    return Object.fromEntries(osoby.map(a=>[a.id,{wersja:a.wersja,szkic:a.szkic?.z??null}]))
  }
  const szkic=async(cel,zrodlo,zmiana)=>{
    const o=await stan()
    await s.ok('szkic',{cel,z:zrodlo,wersja:o[cel].wersja,wersjaZ:o[zrodlo].wersja,...zmiana},await trener())
  }
  const zPlanuKuby=()=>szkic('igor','kuba',{caly:true}).catch(()=>szkic('igor','kuba',{dzien:0,trening:'Odpoczynek'}))
  await szkic('kuba','kuba',{dzien:0,trening:'Długi bieg'})
  await s.ok('zatwierdz',{cel:'kuba',wersja:(await stan()).kuba.wersja},await trener())
  await zPlanuKuby()
  assert.equal((await stan()).igor.szkic,'kuba')
  // Cofnięcie samych treningów nie rusza planu ani szkicu.
  await zgoda('kuba','cofnij',['treningi'])
  assert.equal((await stan()).igor.szkic,'kuba')
  // Cofnięcie samego planu źródła zamyka szkic innej osoby. Treningi nadal działają niezależnie.
  await zgoda('kuba','udziel',['treningi'])
  const przed=(await stan()).igor.wersja
  await zgoda('kuba','cofnij',['plan'])
  assert.equal((await s.post('raportSerii',{cel:'kuba'},await trener())).s,200)
  assert.deepEqual((await stan()).igor,{wersja:przed+1,szkic:null})
  assert.equal(await st(s,'zatwierdz',{cel:'igor',wersja:przed+1},await trener()),409,'nie ma czego zatwierdzić')
  await zgoda('kuba','udziel',['plan'])
  assert.equal((await stan()).igor.szkic,null,'ponowna zgoda nie przywraca szkicu')
  // Własny szkic osoby, która cofnęła i ponowiła zgodę na plan.
  await szkic('igor','igor',{dzien:1,trening:'Odpoczynek'})
  await zgoda('igor','cofnij',['plan'])
  await zgoda('igor','udziel',['plan'])
  assert.equal((await stan()).igor.szkic,null)
  // Restart bez zmian zachowuje szkic. Zmiana zgody wykonana przy wyłączonym One zamyka go przy starcie.
  await zPlanuKuby()
  const restart=async(zmien=()=>{})=>{
    await s.stop()
    await s.start(zmien)
    for(const id of Object.keys(z))z[id]=await s.zetonDla('sub-'+id)
  }
  await restart()
  assert.equal((await stan()).igor.szkic,'kuba','zwykły restart nie gubi szkicu')
  const q={org:'las',odbiorca:'piotr',zakresy:['plan']}
  await restart(g=>{
    g.cofnijZgody('kuba',q)
    g.udzielZgody('kuba',{...q,tekst:'proba-zgody'})
  })
  assert.equal((await stan()).igor.szkic,null)
  // To samo, gdy zgodę zmienia właściciel szkicu, a szkic powstał z własnego albo z cudzego planu.
  for(const zrodlo of ['igor','kuba']){
    await (zrodlo==='igor'?szkic('igor','igor',{dzien:2,trening:'Odpoczynek'}):zPlanuKuby())
    assert.equal((await stan()).igor.szkic,zrodlo)
    await restart(g=>{
      g.cofnijZgody('igor',q)
      g.udzielZgody('igor',{...q,tekst:'proba-zgody'})
    })
    assert.equal((await stan()).igor.szkic,null,'szkic z planu: '+zrodlo)
  }
})

// Odbiór B2 Astry Cloud i własna sonda: plan zdradzały jeszcze numery zleceń w raporcie serii i cel w raporcie biegów.
test('bez zgody na plan trener nie widzi jego śladów w raportach treningów',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-23T17:00:00Z')})
  const s=srodowisko(t)
  const g=await s.start(g=>{
    for(const id of ['ewa','piotr','ania'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
    g.utworzOrganizacje(SYSTEM,{id:'las',nazwa:'Las',wlasciciel:'ewa'})
    g.nadajRole(SYSTEM,{org:'las',konto:'piotr',rola:'trener'})
    g.nadajRole(SYSTEM,{org:'las',konto:'ania',rola:'zawodnik'})
    g.polaczZTrenerem(SYSTEM,{org:'las',zawodnik:'ania',trener:'piotr'})
    g.udzielZgody('ania',{org:'las',odbiorca:'piotr',zakresy:['plan','treningi'],tekst:'x'})
  })
  const cel='ania'
  let trener=await s.zaloguj('piotr','las','trener')
  const wersja=async()=>(await s.ok('pulpit',{cel},trener)).profil.wersja
  const w=await wersja()
  await s.ok('szkic',{cel,z:cel,wersja:w,wersjaZ:w,dzien:2,trening:'Mobilność'},trener)
  await s.ok('zatwierdz',{cel,wersja:await wersja()},trener)
  const slady=async()=>{
    const pulpit=await s.ok('pulpit',{cel},trener)
    return [pulpit.profil.cel,pulpit.raport.zlecenia,(await s.ok('raportSerii',{cel},trener)).zlecenia,(await s.ok('raportBiegu',{cel},trener)).cel]
  }
  const zlecenia=[0,0,3,0,0,0,0]
  assert.deepEqual(await slady(),[30000,zlecenia,zlecenia,30000],'ze zgodą na plan wszystko jest widoczne')
  g.cofnijZgody('ania',{org:'las',odbiorca:'piotr',zakresy:['plan']})
  trener=await s.zaloguj('piotr','las','trener')
  assert.deepEqual(await slady(),[null,null,null,null])
  assert.equal((await s.ok('raportSerii',{cel},trener)).serie.length,7,'sam raport treningów zostaje')
  // Zawodniczka widzi swoje dane bez zmian, a rozliczenie serii nadal zna numery zleceń.
  assert.deepEqual((await s.ok('seria',{},await s.zaloguj('ania','las','zawodnik'))).zlecenia,zlecenia)
})

// Zakresy trenera są pamiętane do następnego zdarzenia w dzienniku tożsamości, bo lista dużego zespołu pyta o nie po kilka razy na osobę.
test('dwoje trenerów tej samej osoby w dwóch klubach: każde widzi swoje zgody, a cofnięcie działa od następnego pytania',async t=>{
  const s=srodowisko(t)
  const g=await s.start(g=>{
    for(const id of ['op','ewa','piotr','tola','ania'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
    g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
    for(const [org,trener,zakresy] of [['las','piotr',['plan','treningi']],['most','tola',['plan']]]){
      g.utworzOrganizacje('op',{id:org,nazwa:'Klub '+org,wlasciciel:'ewa'})
      g.nadajRole('ewa',{org,konto:trener,rola:'trener'})
      g.nadajRole('ewa',{org,konto:'ania',rola:'zawodnik'})
      g.polaczZTrenerem('ewa',{org,zawodnik:'ania',trener})
      g.udzielZgody('ania',{org,odbiorca:trener,zakresy,tekst:'proba-zgody'})
    }
  })
  const piotr=await s.zaloguj('piotr','las','trener'),tola=await s.zaloguj('tola','most','trener')
  const widzi=async sesja=>(await s.ok('panelTrenera',{},sesja)).osoby.find(a=>a.id==='ania')?.zakresy
  assert.deepEqual(await widzi(piotr),{plan:true,treningi:true})
  assert.deepEqual(await widzi(tola),{plan:true,treningi:false},'zgoda dana jednemu trenerowi nie przechodzi na drugiego')
  assert.deepEqual(await widzi(piotr),{plan:true,treningi:true})
  g.cofnijZgody('ania',{org:'las',odbiorca:'piotr',zakresy:['treningi']})
  // Cofnięcie zamyka też otwartą sesję trenera, więc wchodzi na nowo i widzi już węższy zakres.
  assert.equal(await st(s,'panelTrenera',{},piotr),401)
  assert.deepEqual(await widzi(await s.zaloguj('piotr','las','trener')),{plan:true,treningi:false})
  assert.deepEqual(await widzi(tola),{plan:true,treningi:false})
})
