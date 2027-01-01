// Plik FIT bez części okrążeń (Astra III, 60ff09c6): suma okrążeń jest za mała, a pełny dystans stoi w tym samym pliku. One pokazuje oba i nie zgaduje.
import test from 'node:test'
import assert from 'node:assert/strict'
import {probaFit} from './syntetyczny-fit.mjs'
import {bezPomiarow,calyZapis,czytajFit,podsumujFit,rozbieznosc} from './lapy.mjs'
import {swiat} from './convergence/swiat-fit.mjs'
// Próbka: 3000 m, sześć razy 1000 m z pięcioma przerwami po 200 m i 2000 m na koniec.
const CALOSC={cm:1200000,ms:(900+205+206+207+208+210+212+5*120+650)*1000,ruchMs:3000000}

test('rozbieżność widać tylko wtedy, gdy okrążenia nie składają się na zapis zegarka',()=>{
  const czytaj=o=>{const slad={},lapy=bezPomiarow(czytajFit(probaFit(o),slad));return {slad,lapy,r:rozbieznosc(lapy,slad)}}
  assert.deepEqual(czytaj({}).r,null,'zegarek nie podał całości')
  assert.deepEqual(czytaj({calosc:CALOSC}).r,null,'okrążenia zgodne z całością')
  assert.deepEqual(czytaj({calosc:{...CALOSC,cm:1204000}}).r,null,'40 m różnicy to zwykłe zaokrąglenia')
  const {slad,lapy,r}=czytaj({bezLapu:3,calosc:CALOSC})
  assert.deepEqual([r.okrazenia.cm,r.calosci.map(c=>c.cm)],[1100000,[1200000]])
  assert.equal(podsumujFit(lapy).metry,11000)
  const cale=podsumujFit(calyZapis(r.calosci[0],slad))
  assert.deepEqual([cale.metry,cale.czas,cale.ruch,cale.lukaMs],[12000,CALOSC.ms/1000,3000,0])
  // Zgubione ostatnie okrążenie skraca też czas. Całość ma go z podsumowania sesji.
  const o=czytaj({bezLapu:12,calosc:CALOSC})
  assert.deepEqual([podsumujFit(o.lapy).czas<CALOSC.ms/1000,podsumujFit(calyZapis(o.r.calosci[0],o.slad)).czas],[true,CALOSC.ms/1000])
  // Zawyżone okrążenie i sprzeczne podsumowanie (Astra III, F05, F06, F08): różnica w obie strony i sam czas też wymagają wyboru.
  const z=(cm,ms,wOkr=1200000)=>rozbieznosc([[1000,CALOSC.ms,null,wOkr,null,null,null,null,null]],{sesjaCm:cm,sesjaMs:ms,zapisCm:1200000})
  assert.deepEqual(z(1200000,CALOSC.ms,1250000).calosci.map(c=>c.cm),[1200000])
  assert.deepEqual(z(1290000,CALOSC.ms).calosci.map(c=>c.cm),[1290000])
  assert.deepEqual(z(1200000,CALOSC.ms+60000).calosci.map(c=>c.ms),[CALOSC.ms+60000])
  assert.equal(z(1200000,CALOSC.ms+20000),null,'20 s to nie sprzeczność')
  // Zgubione pierwsze okrążenie przesuwało też godzinę startu. Całość bierze ją z podsumowania sesji, ale nigdy późniejszą niż pierwsze okrążenie.
  const s=rozbieznosc([[1300,60000,null,100000,null,null,null,null,null]],{startS:1000,sesjaCm:200000,sesjaMs:360000}),p=rozbieznosc([[1300,60000,null,100000,null,null,null,null,null]],{startS:1400,sesjaCm:200000,sesjaMs:360000})
  assert.deepEqual([s.calosci[0].start,p.calosci[0].start],[1000,1300])
})

test('dziennik pamięta różnicę, a zgodny plik i inne formaty jej nie przyjmują',async t=>{
  const x=await swiat(t,{fit:true,srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,s=await x.wejdz('ania')
  const lapy=bezPomiarow(czytajFit(probaFit({bezLapu:3,calosc:CALOSC}))),wersja=async()=>(await ok('porownaj',{},s)).wersja
  for(const zle of [{wPlikuCm:0},{wPlikuCm:'1200000'},{wPlikuCm:1.5},{wPlikuCm:2e9}])assert.equal(await x.st('zapiszGpx',{lapy,wersja:await wersja(),zrodlo:'fit',potwierdzam:true,...zle},s),400,JSON.stringify(zle))
  const r=await ok('zapiszGpx',{lapy,wersja:await wersja(),zrodlo:'fit',potwierdzam:true,wPlikuCm:1200000},s)
  const w=(await ok('treningi',{},s)).wpisy.find(w=>w.id===r.id)
  assert.deepEqual([w.metry,w.wPlikuCm],[11000,1200000])
})

test('F16 i F20, sprzeczny ślad: bieg liczy się w dzienniku i tygodniu, ale sam nie ustanawia rekordu. Zdejmuje to poprawka człowieka albo świadomy wpis rekordu',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,s=await x.wejdz('ania'),wersja=async()=>(await ok('porownaj',{},s)).wersja
  const lap=(utc,m)=>[[(utc-Date.UTC(1989,11,31))/1000,1200000,null,m*100,null,null,null,null,null]],dzis=Date.parse('2026-12-23T08:00:00Z'),dodaj=async(utc,m,o)=>ok('zapiszGpx',{lapy:lap(utc,m),wersja:await wersja(),zrodlo:'fit',potwierdzam:true,...o},s)
  const rekord=async()=>(await ok('analiza',{},s)).rekordy.find(r=>r.dystans==='5 km')?.wyniki[0]??null,tydzien=async()=>(await ok('analiza',{},s)).tygodnie.at(-1).metry
  for(const zle of [{slad:false},{slad:'tak'},{slad:1}])assert.equal(await x.st('zapiszGpx',{lapy:lap(dzis,5000),wersja:await wersja(),zrodlo:'fit',potwierdzam:true,...zle},s),400,JSON.stringify(zle))
  assert.equal(await x.st('zapiszGpx',{lapy:lap(dzis,5000),wersja:await wersja(),potwierdzam:true,slad:true},s),400,'tylko plik FIT zna licznik i ślad naraz')
  const r=await dodaj(dzis,5000,{slad:true}),w=(await ok('treningi',{},s)).wpisy.find(q=>q.id===r.id)
  assert.deepEqual([w.doWyjasnienia,await tydzien()],[true,5000])
  assert.equal(await rekord(),null,'bez automatycznego rekordu')
  await ok('koryguj',{operacja:'opis',dostawca:'gpx',id:r.id,wersja:await wersja(),opis:{nazwa:'Poranny',czas:1200,ruch:null}},s)
  assert.equal(await rekord(),null,'sama nazwa niczego nie wyjaśnia')
  await ok('koryguj',{operacja:'dystans',dostawca:'gpx',id:r.id,wersja:await wersja(),metry:5010},s)
  assert.ok(await rekord()!==null,'dystans podał człowiek')
  // Kontrola: ten sam plik bez sprzeczności daje rekord od razu.
  await dodaj(dzis-86400000,10000,{})
  assert.ok((await ok('analiza',{},s)).rekordy.find(q=>q.dystans==='10 km')?.wyniki[0])
})

test('F16 i F20 poza rekordami: suma, odznaka za dystans i wkład do akcji liczą sprzeczny bieg jak każdy inny. Poprawka zmienia sumę i wkład, a zdobyta odznaka zostaje',async t=>{
  const ulica={org:'bm',id:'ulica-f16',nazwa:'Ulica Próby',wersja:1,okno:{start:'2026-12-01',koniec:'2027-01-31',limitM:30000,celM:100000,wystartowala:true,zamknieta:false}}
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',ulica}}),{ok}=x.s,s=await x.wejdz('ania'),wersja=async()=>(await ok('porownaj',{},s)).wersja,utc=Date.parse('2026-12-23T08:00:00Z')
  await x.s.her(s,{typ:'profil',nazwa:'Biegaczka',widok:'publiczny',klucz:'prof'});await ok('udzialUlica',{op:'dolacz',id:ulica.id,zgoda:true},s)
  const stan=async()=>{const a=await ok('analiza',{},s),h=await x.s.her(s,{typ:'sport'})
    return {tydzien:a.tygodnie.at(-1).metry,rekord:!!a.rekordy.find(r=>r.dystans==='10 km')?.wyniki[0],odznaka:h.historia.some(o=>o.id==='dwucyfrowy'&&o.stan==='ważna'),akcja:(await x.s.her(s,{typ:'akcje'})).wklad.metry}}
  assert.deepEqual(await stan(),{tydzien:0,rekord:false,odznaka:false,akcja:0})
  const r=await ok('zapiszGpx',{lapy:[[(utc-Date.UTC(1989,11,31))/1000,3600000,null,1200000,null,null,null,null,null]],wersja:await wersja(),zrodlo:'fit',potwierdzam:true,slad:true},s)
  assert.deepEqual(await stan(),{tydzien:12000,rekord:false,odznaka:true,akcja:12000})
  await ok('koryguj',{operacja:'dystans',dostawca:'gpx',id:r.id,wersja:await wersja(),metry:9000},s)
  assert.deepEqual(await stan(),{tydzien:9000,rekord:false,odznaka:true,akcja:9000})
})
