import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,klucz,dzien,DZIS} from './studio/swiat-testowy.mjs'
import {krokiZPlanu} from './studio/innowacje.mjs'

const wejdz=async(x,k)=>{const o=await x.os('rita','odprawa',{konto:k,miejsce:'a'});await x.os('rita','wpusc',{odprawa:o.odprawa})}
test('plan na stanowisku: kroki z odcinków trenera i ze zwykłego biegu, bez wymyślania brakujących danych',async t=>{
  const k=krokiZPlanu({typ:'Interwały',odcinki:[{rodzaj:'Rozgrzewka',sekundy:600,powtorzenia:1,przerwa:0,tempo:null},{rodzaj:'Interwał',metry:400,powtorzenia:3,przerwa:200,tempo:240}]})
  assert.deepEqual(k.map(x=>[x.nazwa,x.sekundy]),[['Rozgrzewka',600],['Interwał 1/3',96],['Przerwa',84],['Interwał 2/3',96],['Przerwa',84],['Interwał 3/3',96]])
  assert.match(k[1].wskazowka,/400 m\. Tempo 4:00/)
  assert.equal(krokiZPlanu({typ:'Spokojny bieg',minuty:40}).reduce((n,x)=>n+x.sekundy,0),2400)
  assert.deepEqual(krokiZPlanu({typ:'Odpoczynek'}),[])
  const x=await swiat(t),{os,odmowa,s}=x
  const st=(await os('wiola','stanowisko',{sala:'a-1',nazwa:'Bieżnia 1',rodzaj:'bieznia'})).id
  assert.deepEqual((await os('k1','mojPlanDnia')).jednostki,[])
  await s.ok('wlasnyTrening',{id:null,wersja:0,data:DZIS,typ:'Spokojny bieg',metry:5000},await x.sesja('k1'))
  const p=await os('k1','mojPlanDnia')
  assert.deepEqual([p.jednostki.length,p.jednostki[0].minut,p.stanowiska[0].powod],[1,30,null])
  await x.karnet('k1')
  await odmowa(409,'k1','zacznijPlan',{klucz:klucz(),stanowisko:st,nr:0},/wejścia/)
  await wejdz(x,'k1')
  await os('k1','zacznijPlan',{klucz:klucz(),stanowisko:st,nr:0})
  // Obsługa wie, że stanowisko pracuje. Treść planu jest między zawodnikiem a trenerem.
  assert.equal((await os('wiola','stanObiektu')).stanowiska[0].trening.nazwa,'Trening własny')
})
test('spokojna pora: bez danych mówi, że nie wie, a z danymi wskazuje wolniejsze godziny otwarcia',async t=>{
  const x=await swiat(t),{os}=x
  for(const k of ['k1','k2'])await x.karnet(k,{dni:60})
  assert.equal((await os('k1','spokojnaPora',{lokalizacja:'a'})).zaMalo,true)
  for(let i=1;i<=14;i++){await x.czas(dzien(i),'18:00');await wejdz(x,'k1');if(i%2)await wejdz(x,'k2')}
  await x.czas(dzien(15),'08:00')
  const p=await os('k3','spokojnaPora',{lokalizacja:'a'})
  assert.deepEqual([p.zaMalo,p.dniZDanymi,p.dni.length],[false,14,7])
  const d=Object.fromEntries(p.dni[0].godziny.map(g=>[g.h,g.poziom]))
  assert.equal(d[17],'spokojnie');assert.notEqual(d[18],'spokojnie')
  assert.ok(![18,19].includes(p.dni[0].najlepiej)&&!(5 in d))
  assert.doesNotMatch(JSON.stringify(p),/k1|k2/)
})
test('plan B: po odwołaniu klient dostaje wolne terminy, na które ma karnet, najpierw te same zajęcia',async t=>{
  const x=await swiat(t),{os}=x
  await x.karnet('k1')
  const a=await x.zajecia({od:dzien(1),tygodnie:2}),joga=await x.zajecia({nazwa:'Joga',godzina:'19:00',od:dzien(1)}),pelne=await x.zajecia({nazwa:'Siła',godzina:'17:00',limit:1,od:dzien(1)})
  await x.karnet('k2');await x.zapisz('k2',pelne);await x.zapisz('k1',a)
  await os('max','odwolajZajecia',{zajecia:a,powod:'Awaria prądu'})
  const l=await os('k1','zamienniki',{zajecia:a})
  assert.deepEqual(l.map(z=>[z.nazwa,z.teSame]),[['Joga',false],['Interwały',true]])
  assert.equal(l[0].id,joga)
  assert.deepEqual(await os('k3','zamienniki',{zajecia:a}),[],'bez karnetu nie ma obietnic')
})
test('opiekun powrotu: własny rytm osoby, wypisanie się i kontakt zdejmują z listy, a rezerwacja znaczy, że wraca',async t=>{
  const x=await swiat(t),{os}=x
  for(const k of ['k1','k2','k3'])await x.karnet(k,{dni:120})
  for(let i=0;i<=12;i+=3){await x.czas(dzien(i));for(const k of ['k1','k2'])await wejdz(x,k)}
  await wejdz(x,'k3')
  await x.czas(dzien(18));assert.deepEqual(await os('rita','opieka'),[],'sześć dni to jeszcze nie przerwa')
  await x.czas(dzien(20))
  assert.deepEqual((await os('rita','opieka')).map(o=>[o.konto,o.rytm,o.bezWizyty]),[['k1',3,8],['k2',3,8]])
  await os('k1','mojeWybory',{opieka:false})
  assert.deepEqual((await os('max','opieka')).map(o=>o.konto),['k2'])
  const a=await x.zajecia({od:dzien(21)});await x.zapisz('k2',a)
  assert.deepEqual(await os('max','opieka'),[])
  await x.s.ok('wypiszMnie',{zajecia:a,cykl:0},await x.sesja('k2'))
  assert.equal((await os('max','opieka')).length,1)
  await os('rita','odnotujKontakt',{konto:'k2',wynik:'rozmowa'})
  assert.deepEqual(await os('max','opieka'),[])
})
test('serwis z użycia: godziny z rezerwacji przyspieszają przegląd, a mniej używana maszyna dostaje gości',async t=>{
  const x=await swiat(t),{os}=x,st=[]
  for(const n of ['Bieżnia 1','Bieżnia 2'])st.push((await os('wiola','stanowisko',{sala:'a-1',nazwa:n,rodzaj:'bieznia'})).id)
  await x.karnet('k1',{dni:60})
  const s1=(await os('serwis','wyposazenie')).sprzet[0]
  await os('serwis','sprzet',{id:s1.id,wersja:s1.wersja,nazwa:s1.nazwa,rodzaj:s1.rodzaj,lokalizacja:'a',stanowisko:st[0],przegladDni:180,przegladGodzin:10})
  for(let i=0;i<4;i++){
    await x.czas(dzien(i))
    const k=klucz();await os('k1','zarezerwujStanowisko',{klucz:k,stanowisko:st[0],dzien:dzien(i),od:'10:00',minuty:60})
    const o=await os('rita','odprawa',{konto:'k1',miejsce:'a'});await os('rita','wpusc',{odprawa:o.odprawa,rezerwacja:k})
  }
  const r=await os('max','serwis')
  assert.deepEqual([r.sprzet[0].nazwa,r.sprzet[0].godziny,r.sprzet[0].powod,r.sprzet[0].za],['Bieżnia 1',4,'użycie',4])
  assert.deepEqual(r.rotacja.map(o=>[o.kieruj,o.zamiast]),[['Bieżnia 2','Bieżnia 1']])
})
test('powtórka zajęć i ktoś na start: cień dopiero od pięciu osób, powitanie za zgodą obu stron',async t=>{
  const x=await swiat(t,{osoby:6}),{os,odmowa}=x
  for(let i=1;i<=5;i++)await x.karnet('k'+i,{dni:90})
  const a=await x.zajecia({godzina:'10:30',limit:10}),id=klucz()
  await os('max','zacznijZajecia',{klucz:id,zajecia:a,scenariusz:'mobilnosc-20',prowadzi:'czeslaw',tryb:'wirtualny'})
  for(let i=1;i<=4;i++){await os('k'+i,'dolaczDoZajec',{id,zdalnie:true,pseudonim:null});await os('k'+i,'potwierdzKrok',{id,krok:0})}
  await odmowa(409,'k5','powtorka',{id})
  await os('k5','dolaczDoZajec',{id,zdalnie:true,pseudonim:null})
  await os('max','sterujZajeciami',{id,akcja:'koniec'})
  const p=await os('k5','powtorka',{id})
  assert.deepEqual([p.cien,p.kroki.length],[[80,0,0,0],4])
  await odmowa(403,'k6','powtorka',{id},/uczestników/)
  // k2 chodzi od dawna, ale się nie zgłosił. Powitanie dostaje dopiero, gdy sam to zaznaczy.
  for(let i=0;i<5;i++){await x.czas(dzien(i+1));await wejdz(x,'k2')}
  const b=await x.zajecia({nazwa:'Joga',od:dzien(8)});await x.zapisz('k1',b);await x.zapisz('k2',b)
  assert.deepEqual(await os('k1','ktosNaStart',{zajecia:b}),{jest:false})
  await os('k2','mojeWybory',{wita:true})
  assert.deepEqual(await os('k1','ktosNaStart',{zajecia:b}),{jest:true,imie:'Osoba'})
  assert.deepEqual(await os('k1','ktosNaStart',{zajecia:b}),{jest:true,imie:'Osoba'})
  assert.equal((await os('k2','mojeStudio')).komunikaty.filter(k=>k.rodzaj==='powitanie').length,1)
  await odmowa(409,'k2','ktosNaStart',{zajecia:b},/pierwsze wizyty/)
})
