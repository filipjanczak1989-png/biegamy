// Egzamin 11: interfejsy przyszłych funkcji. Narracja powstaje z podanych faktów i żadna liczba nie bierze się znikąd.
import test from 'node:test'
import assert from 'node:assert/strict'
import {analizaTreninguGlosem,podsumowanieOkresu,prezentacjaSportowa,narracjaReplay,sprawdzScenariusz,sprawdzPortMap,sprawdzPortStatystyk,KONTRAKT_NARRACJI} from '../przyszlosc/interfejsy.mjs'
import {zrodloSyntetyczne,dostep} from '../rdzen/dane.mjs'

const cz=dostep(zrodloSyntetyczne(),'kasia')
test('analiza treningu głosem: fakty z wpisu, mowa bez cyfr, kontrola liczb przechodzi',()=>{
  const t=cz.ostatni(),a=analizaTreninguGlosem({trening:t,dzis:cz.dzis,odcinki:[{nr:1,metry:1000,czas:372},{nr:2,metry:1000,czas:361},{nr:3,metry:1000,czas:380}],trasa:{nazwa:'pętla nad rzeką'}})
  assert.equal(a.kontrakt,KONTRAKT_NARRACJI);assert.deepEqual(sprawdzScenariusz(a,a.fakty),[])
  for(const s of a.segmenty)assert.doesNotMatch(s.mowa,/\d/)
  assert.ok(a.segmenty.some(s=>s.rodzaj==='miejsce'))
})
test('podsumowanie tygodnia i miesiąca: sumy z dziennika, porównanie z planem i z okresem wcześniej',()=>{
  const tydz={od:'2026-12-21',do:'2026-12-27',nazwa:'w zeszłym tygodniu'},mies={od:'2026-12-01',do:'2026-12-31',nazwa:'w grudniu'}
  const a=podsumowanieOkresu({okres:tydz,treningi:cz.treningi(tydz),poprzednie:cz.treningi({od:'2026-12-14',do:'2026-12-20'}),plan:cz.plan({od:'2026-12-28',do:'2027-01-03'}),dzis:cz.dzis})
  const b=podsumowanieOkresu({okres:mies,treningi:cz.treningi(mies),dzis:cz.dzis})
  for(const x of [a,b]){assert.deepEqual(sprawdzScenariusz(x,x.fakty),[]);assert.ok(x.segmenty.length>=3)}
  assert.equal(podsumowanieOkresu({okres:{od:'2020-01-01',do:'2020-01-07',nazwa:'w tamtym tygodniu'},treningi:[],dzis:cz.dzis}).segmenty.length,1)
})
test('scenariusz ze zmyśloną liczbą albo liczbą w segmencie stylu jest odrzucany',()=>{
  const t=cz.ostatni(),a=analizaTreninguGlosem({trening:t,dzis:cz.dzis})
  const zly={...a,segmenty:[...a.segmenty,{rodzaj:'fakt',tekst:'To o 17 km więcej niż rok temu.',mowa:'x',zrodlo:'dane'}]}
  assert.ok(sprawdzScenariusz(zly,a.fakty).length>0)
  assert.ok(sprawdzScenariusz({...a,segmenty:[{rodzaj:'wstep',tekst:'Rekord 3 razy z rzędu!',mowa:'x',zrodlo:'styl'}]},a.fakty).length>0)
  assert.deepEqual(sprawdzScenariusz({},[]),['kształt'])
})
test('prezentacja: najwyżej trzy punkty na slajd, narracja z tych samych faktów',()=>{
  const p=prezentacjaSportowa({tytul:'Grudzień w skrócie',slajdy:[{naglowek:'Kilometry',fakty:['W grudniu: 62,8 km.','10 biegów.','Najdłuższy: 7,4 km.','Czwarty fakt, który się nie zmieści.']}]})
  assert.equal(p.slajdy[0].punkty.length,3);assert.deepEqual(sprawdzScenariusz(p,p.zrodla),[])
})
test('narracja Replay: kwestie z czasem na osi, w czasie przeszłym, bez poleceń; po utracie GPS nie ma tempa bez zdarzenia',()=>{
  const r=narracjaReplay({zdarzenia:[{t:0,zdarzenie:'start'},{t:330000,zdarzenie:'kilometr',dane:{nr:1,czasKm:330}},{t:331000,zdarzenie:'w-celu'},{t:900000,zdarzenie:'utrata-gps'},{t:960000,zdarzenie:'powrot-gps'},{t:1200000,zdarzenie:'ponizej-celu',dane:{tempo:372}},{t:2000000,zdarzenie:'cos-nieznanego'},{t:2100000,zdarzenie:'koniec',dane:{metryRazem:5200,czas:2100}}],miejsca:[{t:600000,nazwa:'most'}]})
  assert.deepEqual(sprawdzScenariusz(r,r.fakty),[])
  assert.deepEqual(r.segmenty.map(s=>s.t),[...r.segmenty.map(s=>s.t)].sort((a,b)=>a-b))
  assert.equal(r.segmenty.length,7)
  for(const s of r.segmenty){assert.doesNotMatch(s.mowa,/\d/);assert.doesNotMatch(s.tekst,/[Pp]rzyspiesz|[Zz]wolnij/)}
})
test('porty map i statystyk mają sprawdzany kształt',()=>{
  assert.deepEqual(sprawdzPortMap({opisTrasy:()=>null}),[]);assert.ok(sprawdzPortMap({}).length>0)
  assert.deepEqual(sprawdzPortStatystyk({seria:()=>[]}),[]);assert.ok(sprawdzPortStatystyk(null).length>0)
})
