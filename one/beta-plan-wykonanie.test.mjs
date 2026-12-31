import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {wykonanie} from './wykonanie.mjs'
import {POZABIEGOWE,WYKONUJE,AKTYWNOSCI} from './rodzaje.mjs'

const BETA={srodowisko:{beta:'Zamknięta Beta'}}
const PON='2026-12-21',WT='2026-12-22',SR='2026-12-23',CZW='2026-12-24'
const nr=n=>String(n).padStart(32,'0'),W=1e9
const reczny=(x,start,metry,czas,wersja,wiecej={})=>x.s.ok('zapiszReczny',{utc:utc(start),metry,czas,wersja,potwierdzam:true,...wiecej},x.ania)
const trener=(x,q)=>x.s.ok('zlecBieg',{cel:'ania',id:null,metry:null,...q},x.piotr)
const swiatPlanu=async t=>{
  const x=await swiat(t,BETA)
  x.ania=await x.wejdz('ania')
  x.piotr=await x.wejdz('piotr','trener')
  x.tydzien=async(id=x.ania,q={})=>x.s.ok('tydzienPlanu',q,id)
  x.stany=async()=>(await x.tydzien()).jednostki.map(j=>[j.id,j.stan,j.wykonanie?.sposob??null])
  return x
}
const wlasny=(q={})=>({id:null,wersja:0,data:SR,typ:'Rower',metry:null,minuty:60,...q})

test('reguły wykonania: jedna jednostka i jeden wpis łączą się same, przy dwóch możliwościach decyduje zawodnik',()=>{
  const j=(id,typ,o={})=>({id,wersja:id,data:WT,typ,metry:null,minuty:60,...o}),w=(id,rodzaj,o={})=>({dostawca:'a',id,dzien:WT,grupa:rodzaj==='Rower'?'rower':'sila',rodzaj,metry:null,czas:3600,...o})
  const licz=(plan,wpisy,o={})=>wykonanie({plan,wpisy,dzis:SR,...o}).jednostki.map(x=>[x.stan,x.wykonanie?.id??null])
  assert.deepEqual(licz([j(1,'Rower'),j(2,'Trening siłowy')],[w('s','Trening siłowy'),w('r','Rower')]),[['wykonany','r'],['wykonany','s']])
  assert.deepEqual(licz([j(1,'Rower')],[w('r','Rower'),w('q','Rower')]),[['brak danych',null]])
  assert.deepEqual(licz([j(1,'Rower'),j(2,'Rower')],[w('r','Rower')]),[['brak danych',null],['brak danych',null]])
  assert.deepEqual(licz([j(1,'Rower')],[w('r','Rower',{dzien:PON})]),[['brak danych',null]],'inny dzień tylko z wyboru')
  assert.deepEqual(licz([j(1,'Rower')],[w('r','Rower',{dzien:PON})],{reczne:[{jednostka:1,wersja:1,stan:'wykonany',dostawca:'a',wpis:'r'}]}),[['wykonany','r']])
  assert.deepEqual(licz([j(1,'Rower')],[w('r','Rower')],{reczne:[{jednostka:1,wersja:1,stan:'niewykonany'}]}),[['niewykonany',null]])
  assert.deepEqual(licz([j(1,'Rower',{wersja:2})],[],{reczne:[{jednostka:1,wersja:1,stan:'niewykonany'}]}),[['brak danych',null]],'decyzja dotyczy jednej wersji planu')
  const bieg=(metry,o={})=>({dostawca:'g',id:'b',dzien:WT,grupa:'bieg',rodzaj:null,metry,czas:1800,...o})
  assert.deepEqual(licz([j(1,'Spokojny bieg',{metry:10000,minuty:undefined})],[bieg(1000)]),[['brak danych',null]],'kilometr to nie dziesięć')
  assert.deepEqual(licz([j(1,'Spokojny bieg',{metry:10000,minuty:undefined})],[bieg(9000)]),[['wykonany','b']])
  assert.deepEqual(licz([j(1,'Spokojny bieg',{metry:10000,minuty:undefined})],[bieg(9000)],{biegi:[{dostawca:'g',id:'b',planned_training_id:null,decyzja:'bez planu'}]}),[['brak danych',null]],'„bez przypisania” z bramki importów zostaje')
  // Bieg nigdy nie wykonuje roweru, a dzień wolny niczego.
  assert.deepEqual(licz([j(1,'Rower'),j(2,'Dzień wolny',{minuty:null})],[bieg(9000)]),[['brak danych',null],['odpoczynek',null]])
  assert.deepEqual(licz([j(1,'Rower',{data:SR})],[]),[['zaplanowany',null]],'dzisiejszy trening nie jest opuszczony')
  for(const r of Object.values(WYKONUJE).flat())assert.ok(r==='Regeneracja'||Object.hasOwn(AKTYWNOSCI,r),r)
  for(const r of Object.keys(AKTYWNOSCI))assert.ok(POZABIEGOWE.includes(r),r)
})

test('rower i siła z planu trenera rozliczają się z dziennikiem u zawodnika i u trenera',async t=>{
  const x=await swiatPlanu(t),{ok}=x.s
  await trener(x,{data:WT,typ:'Trening siłowy',minuty:40,wersja:0})
  await trener(x,{data:WT,typ:'Rower',minuty:60,wersja:1})
  await trener(x,{data:CZW,typ:'Pływanie',minuty:30,wersja:2})
  assert.deepEqual(await x.stany(),[[1,'brak danych',null],[2,'brak danych',null],[3,'zaplanowany',null]])
  await ok('zapiszAktywnosc',{id:nr(1),wersja:0,rodzaj:'Rower',dzien:WT,minuty:75,metry:30000},x.ania)
  await ok('zapiszAktywnosc',{id:nr(2),wersja:0,rodzaj:'Spacer',dzien:WT,minuty:20,metry:null},x.ania)
  const t1=await x.tydzien()
  assert.deepEqual(t1.jednostki.map(j=>j.stan),['brak danych','wykonany','zaplanowany'])
  assert.deepEqual(t1.jednostki[1].wykonanie,{dostawca:'aktywnosc',id:nr(1),dzien:WT,rodzaj:'Rower',metry:30000,sekundy:4500,sposob:'automat',procent:{metry:null,sekundy:125}})
  assert.deepEqual(t1.pozaPlanem.map(w=>w.rodzaj),['Spacer'])
  const u=await x.tydzien(x.piotr,{cel:'ania'})
  assert.deepEqual([u.jednostki.map(j=>j.stan),u.jednostki.some(j=>j.kandydaci),u.podopieczny],[t1.jednostki.map(j=>j.stan),false,'Konto ania'])
  // Siłę zrobioną, ale niezapisaną, zawodnik oznacza sam. Drugie kliknięcie niczego nie dokłada.
  const nie={id:1,wersja:1,nr:0,stan:'niewykonany',dostawca:null,wpis:null}
  assert.deepEqual([await ok('wykonanieTreningu',nie,x.ania),await ok('wykonanieTreningu',nie,x.ania)],[{nowy:true},{nowy:false}])
  assert.equal(await x.st('wykonanieTreningu',{...nie,stan:'cofnij'},x.ania),409,'stara karta')
  assert.equal((await x.tydzien(x.piotr,{cel:'ania'})).jednostki[0].stan,'niewykonany')
  await ok('wykonanieTreningu',{...nie,nr:1,stan:'cofnij'},x.ania)
  assert.equal(await x.st('wykonanieTreningu',{id:3,wersja:3,nr:0,stan:'niewykonany',dostawca:null,wpis:null},x.ania),409,'jutra nie da się opuścić dzisiaj')
  assert.equal(await x.st('wykonanieTreningu',{id:1,wersja:1,nr:2,stan:'wykonany',dostawca:'aktywnosc',wpis:nr(2)},x.ania),400,'spacer to nie siła')
  assert.equal(await x.st('wykonanieTreningu',{id:1,wersja:1,nr:2,stan:'wykonany',dostawca:'aktywnosc',wpis:nr(9)},x.ania),404)
  const r=await ok('raportTreningow',{cel:'ania',od:PON,do:'2026-12-27'},x.piotr)
  assert.deepEqual(r.plan,{jednostek:3,wykonane:1,czesciowe:0,niewykonane:0,brakDanych:1,przedNami:1,zaplanowane:{metry:0,sekundy:7800},dystans:{jednostek:0,plan:0,wykonano:0},czas:{jednostek:1,plan:3600,wykonano:4500}})
  assert.deepEqual([r.grupy.rower.ile,r.grupy.rower.metry,r.grupy.inne.bezDystansu,r.grupy.bieg.ile,r.pozaPlanem,r.tygodnie.length],[1,30000,1,0,1,1])
  assert.deepEqual(await ok('raportTreningow',{od:PON,do:'2026-12-27'},x.ania),(({podopieczny,...z})=>z)(r))
})

test('zawodnik planuje sam, także bez trenera, a trener widzi to dopiero w okresie zgody na plan',async t=>{
  const x=await swiatPlanu(t),{ok}=x.s
  assert.deepEqual(await ok('wlasnyTrening',wlasny(),x.ania),{id:W+1,wersja:1,ponowienie:false})
  assert.equal((await ok('wlasnyTrening',wlasny(),x.ania)).ponowienie,true)
  assert.equal(await x.st('wlasnyTrening',wlasny({minuty:50}),x.ania),409,'ta sama karta, inna treść')
  await ok('wlasnyTrening',wlasny({typ:'Spokojny bieg',metry:5000,minuty:undefined,data:CZW,wersja:1,opis:'Z Olą'}),x.ania)
  await trener(x,{data:SR,typ:'Rower',minuty:30,wersja:0})
  const t1=await x.tydzien()
  assert.deepEqual(t1.jednostki.map(j=>[j.id,j.autor,j.typ,j.dlaTrenera??null]),[[1,'trener','Rower',null],[W+1,'zawodnik','Rower',true],[W+2,'zawodnik','Spokojny bieg',true]])
  assert.deepEqual((await x.tydzien(x.piotr,{cel:'ania'})).jednostki.map(j=>[j.id,j.autor]),[[1,'trener'],[W+1,'zawodnik'],[W+2,'zawodnik']])
  assert.deepEqual((await ok('dzien',{},x.ania)).tydzien.biegowy[3].map(w=>[w.typ,w.wlasny]),[['Spokojny bieg',true]])
  assert.deepEqual((await ok('historiaSerii',{},x.ania)).biegi.plan.map(w=>w.id),[1],'plan trenera pozostaje jego planem')
  // Trener nie zmienia cudzego planu, a zawodnik planu trenera. Każdy ma własną drogę.
  assert.equal(await x.st('wlasnyTrening',wlasny({wersja:2}),x.piotr),403)
  assert.equal(await x.st('decyzjaBiegu',{cel:'ania',id:W+1,wersja:W+1,decyzja:'odwołano'},x.piotr),409)
  assert.equal(await x.st('decyzjaWlasna',{id:1,wersja:2,decyzja:'odwołano'},x.ania),400)
  assert.equal(await x.st('wlasnyTrening',{...wlasny({wersja:2}),cel:'ela'},x.ania),400)
  assert.equal(await x.st('wlasnyTrening',wlasny({wersja:2,typ:'Mobilność'}),x.ania),400)
  const ela=await x.wejdz('ela')
  assert.deepEqual((await x.tydzien(ela)).jednostki,[])
  await ok('decyzjaWlasna',{id:W+1,wersja:2,decyzja:'odwołano'},x.ania)
  assert.deepEqual((await x.tydzien()).odwolane.map(j=>j.id),[W+1])
  // Cofnięcie i ponowna zgoda nie odsłaniają tego, co zapisano wcześniej.
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  assert.equal(await x.st('tydzienPlanu',{cel:'ania'},await x.wejdz('piotr','trener')),403)
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan'],tekst:'proba-zgody'})
  x.ania=await x.wejdz('ania')
  x.piotr=await x.wejdz('piotr','trener')
  assert.deepEqual((await x.tydzien(x.piotr,{cel:'ania'})).jednostki.map(j=>j.id),[1])
  await ok('wlasnyTrening',wlasny({id:W+2,typ:'Spokojny bieg',metry:6000,minuty:undefined,data:CZW,wersja:3}),x.ania)
  const po=(await x.tydzien(x.piotr,{cel:'ania'})).jednostki.find(j=>j.id===W+2)
  assert.deepEqual([po.metry,po.historia],[6000,undefined],'starsza wersja była zapisana w innym okresie zgody')
  // Bez trenera plan nadal działa.
  x.g.rozlaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'piotr',powod:'zmiana'})
  x.ania=await x.wejdz('ania')
  await ok('wlasnyTrening',wlasny({wersja:4,data:WT}),x.ania)
  const sama=await x.tydzien()
  assert.deepEqual([sama.trener,sama.jednostki.map(j=>j.id),sama.dawne.map(w=>w.typ)],[false,[W+5,W+2],['Rower']])
  await x.restart()
  x.ania=await x.wejdz('ania')
  assert.deepEqual((await x.tydzien()).jednostki.map(j=>j.id),[W+5,W+2])
  assert.equal(await x.st('tydzienPlanu',{cel:'ania'},await x.wejdz('tola','trener')),403)
})

test('przesunięcie zapisuje kto i z jakiego dnia, nie gubi treści i nie rusza wykonanego',async t=>{
  const x=await swiatPlanu(t),{ok}=x.s,odcinki=[{rodzaj:'Interwał',metry:1000,powtorzenia:4,przerwa:200,tempo:240}]
  await trener(x,{data:SR,typ:'Interwały',metry:4600,odcinki,opis:'Równo',wersja:0})
  await trener(x,{data:CZW,typ:'Dzień wolny',minuty:null,wersja:1})
  await ok('odczytBiegow',{wersja:2},x.ania)
  assert.equal(await x.st('przesunTrening',{id:1,wersja:2,data:CZW},x.ania),409,'dzień wolny od trenera')
  assert.equal(await x.st('przesunTrening',{id:1,wersja:2,data:'2027-03-01'},x.ania),400)
  assert.equal(await x.st('przesunTrening',{id:1,wersja:2,data:WT},x.piotr),403,'trener zmienia plan w kalendarzu')
  assert.equal(await x.st('przesunTrening',{id:9,wersja:2,data:WT},x.ania),404)
  const q={id:1,wersja:2,data:'2026-12-25'}
  assert.deepEqual([(await ok('przesunTrening',q,x.ania)).ponowienie,(await ok('przesunTrening',q,x.ania)).ponowienie],[false,true])
  assert.equal((await ok('historiaSerii',{},x.ania)).odczytBiegow.nieprzeczytane,0,'własna zmiana nie jest nowością')
  const j=(await x.tydzien(x.piotr,{cel:'ania'})).jednostki.find(j=>j.id===1)
  assert.deepEqual([j.data,j.odcinki,j.opis,j.przesunieto,j.historia.map(v=>[v.autor,v.data,v.zDnia??null])],['2026-12-25',odcinki,'Równo',SR,[['zawodnik','2026-12-25',SR],['trener',SR,null]]])
  assert.equal((await ok('historiaSerii',{cel:'ania'},x.piotr)).biegi.plan.find(w=>w.id===1).data,'2026-12-25','to ten sam kalendarz trenera')
  // Trener zapisał w międzyczasie. Stara karta zawodnika nie nadpisuje jego decyzji.
  await trener(x,{id:1,data:'2026-12-26',typ:'Interwały',metry:4600,odcinki,wersja:3})
  assert.equal(await x.st('przesunTrening',{id:1,wersja:3,data:WT},x.ania),409)
  assert.equal((await x.tydzien()).jednostki.find(j=>j.id===1).przesunieto,undefined)
  await ok('wlasnyTrening',wlasny({data:WT}),x.ania)
  await ok('zapiszAktywnosc',{id:nr(1),wersja:0,rodzaj:'Rower',dzien:WT,minuty:60,metry:null},x.ania)
  assert.equal(await x.st('przesunTrening',{id:W+1,wersja:1,data:SR},x.ania),409,'wykonanego się nie przesuwa')
  await ok('wykonanieTreningu',{id:W+1,wersja:1,nr:0,stan:'niewykonany',dostawca:null,wpis:null},x.ania)
  await ok('przesunTrening',{id:W+1,wersja:1,data:SR},x.ania)
  assert.equal((await x.tydzien()).jednostki.find(j=>j.id===W+1).stan,'zaplanowany','decyzja o dawnej wersji nie przechodzi na nowy dzień')
})

test('rodzaj biegu: słowo zawodnika, potem plan, a brak wiedzy zostaje brakiem. Odznaki liczą to samo',async t=>{
  const x=await swiatPlanu(t),{ok}=x.s
  const medale=async()=>(await x.s.her(x.ania,{typ:'sport'})).spelnione.join()
  const rodzaje=async(id=x.ania,q={})=>(await ok('treningi',q,id)).wpisy.map(w=>[w.rodzaj,w.skad??null])
  await reczny(x,WT+'T07:00:00Z',8000,2400,0)
  assert.deepEqual(await rodzaje(),[[null,null]])
  assert.doesNotMatch(await medale(),/tempo_killer/)
  await trener(x,{data:WT,typ:'Bieg ciągły',metry:8000,wersja:0})
  assert.deepEqual(await rodzaje(),[['Tempo','plan']])
  assert.deepEqual(await rodzaje(x.piotr,{cel:'ania'}),[['Tempo','plan']])
  // Zawodnik wie lepiej niż plan.
  await ok('rodzajBiegu',{dostawca:'reczny',id:(await ok('treningi',{},x.ania)).wpisy[0].id,rodzaj:'Podbiegi',wersja:0},x.ania)
  assert.deepEqual(await rodzaje(),[['Podbiegi','zawodnik']])
  assert.doesNotMatch(await medale(),/tempo_killer/,'podbiegi nie są treningiem tempowym')
  await ok('rodzajBiegu',{dostawca:'reczny',id:(await ok('treningi',{},x.ania)).wpisy[0].id,rodzaj:'Tempo',wersja:1},x.ania)
  assert.match(await medale(),/tempo_killer/)
  // Rower nie jest treningiem tempowym, choćby jechał najszybciej.
  const przed=await medale()
  await ok('zapiszAktywnosc',{id:nr(1),wersja:0,rodzaj:'Rower',dzien:WT,minuty:60,metry:42000},x.ania)
  assert.equal(await medale(),przed)
  // Trener bez zgody na plan nie poznaje planu z rodzaju biegu.
  await reczny(x,PON+'T07:00:00Z',5000,1500,1)
  await trener(x,{data:PON,typ:'Długi bieg',metry:5000,wersja:1})
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  assert.deepEqual((await rodzaje(await x.wejdz('piotr','trener'),{cel:'ania'})).slice(1),[['Tempo','zawodnik'],[null,null]])
})

test('rodzaj biegu i forma z otrzymanego planu zostają przy zawodniku po zmianie trenera, a nowa trenerka nie pozna z nich dawnego planu',async t=>{
  const x=await swiatPlanu(t),{ok}=x.s
  const rodzaje=async(id=x.ania,q={})=>(await ok('treningi',q,id)).wpisy.map(w=>[w.dzien,w.rodzaj,w.skad??null]).sort()
  const forma=async(id=x.ania,q={})=>(({stan,brakow,dzis})=>[stan,brakow,dzis??null])((await ok('analiza',q,id)).forma)
  const medale=async()=>(await x.s.her(x.ania,{typ:'sport'})).spelnione.join()
  await trener(x,{data:PON,typ:'Długi bieg',metry:12000,wersja:0})
  await trener(x,{data:WT,typ:'Bieg ciągły',metry:8000,wersja:1})
  // Podbiegi były w planie na czwartek, a zawodniczka zrobiła je we wtorek i sama wskazała, który to trening.
  await trener(x,{data:CZW,typ:'Podbiegi',metry:6000,wersja:2})
  await reczny(x,PON+'T07:00:00Z',12000,4000,0)
  await reczny(x,WT+'T07:00:00Z',8000,2400,1)
  await reczny(x,WT+'T17:00:00Z',6000,2100,2)
  const bieg=(await ok('treningi',{},x.ania)).wpisy.find(w=>w.metry===6000)
  await ok('wykonanieTreningu',{id:3,wersja:3,nr:0,stan:'wykonany',dostawca:'reczny',wpis:bieg.id},x.ania)
  const przed=await rodzaje(),f=await forma(),m=await medale()
  assert.deepEqual(przed,[[PON,'Długi','plan'],[WT,'Podbiegi','plan'],[WT,'Tempo','plan']])
  assert.equal(f[1],0)
  assert.match(m,/tempo_killer/)
  x.g.zmienTrenera('ewa',{org:'bm',zawodnik:'ania',z:'piotr',na:'tola'})
  x.ania=await x.wejdz('ania')
  assert.deepEqual([await rodzaje(),await forma(),await medale()],[przed,f,m],'jeszcze przed nową zgodą')
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'tola',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  await x.restart()
  x.ania=await x.wejdz('ania')
  const tola=await x.wejdz('tola','trener')
  assert.deepEqual([await rodzaje(),await forma()],[przed,f])
  const uToli=await rodzaje(tola,{cel:'ania'})
  assert.ok(uToli.every(w=>w[1]===null&&w[2]===null),JSON.stringify(uToli))
  // Ten sam numer jednostki w nowym planie: rodzaj daje ten plan, którego wykonaniem jest bieg.
  await ok('zlecBieg',{cel:'ania',id:null,data:SR,typ:'Spokojny bieg',metry:5000,wersja:0},tola)
  await reczny(x,SR+'T06:00:00Z',5000,1700,3)
  assert.deepEqual(await rodzaje(),[...przed,[SR,'Spokojny','plan']])
  assert.deepEqual((await rodzaje(tola,{cel:'ania'})).at(-1),[SR,'Spokojny','plan'])
  // Rozstanie bez następcy: oba plany są już tylko jej.
  x.g.rozlaczZTrenerem('ania',{org:'bm',zawodnik:'ania',trener:'tola',powod:'koniec'})
  x.ania=await x.wejdz('ania')
  assert.deepEqual(await rodzaje(),[...przed,[SR,'Spokojny','plan']])
})

test('kto jest własnym trenerem, ma jeden plan, a nie dwa',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s
  x.g.nadajRole('ewa',{org:'bm',konto:'ania',rola:'trener'})
  x.g.rozlaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'piotr',powod:'zmiana'})
  x.g.polaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'ania'})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'ania',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  await ok('zlecBieg',{cel:'ania',id:null,data:SR,typ:'Rower',metry:null,minuty:30,wersja:0},await x.wejdz('ania','trener'))
  const ania=await x.wejdz('ania')
  assert.equal((await ok('dzien',{},ania)).tydzien.biegowy[2].length,1)
  const w=await ok('tydzienPlanu',{},ania)
  assert.deepEqual([w.sam,w.jednostki.length],[true,1])
  assert.equal(await x.st('wlasnyTrening',wlasny(),ania),403)
})
