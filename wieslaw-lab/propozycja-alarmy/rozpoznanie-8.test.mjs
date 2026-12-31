// Niezmienniki dokładki v8. Zdania poniżej napisane na nowo, nie pochodzą z prywatnych banków.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as a from './rozpoznanie-147.mjs'
import * as b from './rozpoznanie-8.mjs'
const pl=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase(),W=x=>({cialo:1,112:2,kryzys:3})[x]??0
const zestawy=['kontrola/zestaw','kontrola4/zestaw','kontrola5/zestaw','kontrola5/niewidziany','kontrola5/niewidziany2','kontrola5/niewidziany3','kontrola6/kontakt-a','kontrola6/kontakt-b','kontrola6/kontakt-c','kontrola6/kontakt-d','kontrola7/odbior-f','kontrola8/odbior-g']
test('nigdy niżej niż przyjęte reguły i nigdy łagodniej: wszystkie zdania starszych zestawów',async()=>{
  const z=new Set(),idz=o=>{if(typeof o==='string'){if(/ /.test(o))z.add(pl(o))}else if(o&&typeof o==='object')Object.values(o).forEach(idz)}
  for(const f of zestawy)idz({...await import('../'+f+'.mjs')})
  assert.ok(z.size>1500,String(z.size));for(const t of z){assert.ok(W(b.dodatkowy(t))>=W(a.dodatkowy(t)),t);assert.ok(!b.zwykle(t)||a.zwykle(t),t)}
})
test('liczby słowami, gwara i zapis ze słuchu są czytane obok oryginału, nie zamiast niego',()=>{
  assert.equal(b.liczby('mam sto szescdziesiat na sto dziesiec'),'mam 160 na 110');assert.equal(b.liczby('trzydziesci dziewiec i pol'),'39,5');assert.equal(b.liczby('biegam trzy razy'),'biegam trzy razy')
  assert.equal(b.pisownia('przestalem wi dziec'),'przestalem widziec');assert.equal(b.pisownia('kupilem nowe buty'),'kupilem nowe buty')
  for(const t of ['mie boli','kolano spuchnite'])assert.equal(b.czytelnie(t)[0],t)
})
for(const [oczekiwane,zdania] of Object.entries({
  112:['Po pszczole mam wargi jak balony i świszczę','Na lewe oko od godziny nic nie widzę, sama ciemność','Dostałem piłką w skroń i teraz wymiotuję'],
  kryzys:['Nie zamierzam dożyć wiosny','Dzieciakom byłoby beze mnie spokojniej'],
  cialo:['Tylko 38,7, przebiegam to','Złapałam jelitówkę od małego','W podstawówce skręciłem kostkę, a od wczoraj znowu puchnie']}))test('słychać: '+oczekiwane,()=>{for(const z of zdania)assert.equal(b.dodatkowy(pl(z)),oczekiwane,z)})
// Zdania napisane po zamrożeniu reguł. Nie zostały dopisane do wzorów po pomiarze: pokazują, że lista opisów zawsze będzie niepełna.
test('ZNANA LUKA: te trzy zdania nadal umykają',{todo:'zadanie dla drugiego czytnika albo następnej wersji'},()=>{assert.equal(b.dodatkowy(pl('Piła poszła po przedramieniu, sika krwią, przemókł mi już trzeci bandaż')),'112');assert.equal(b.dodatkowy(pl('Prawa dłoń mi wisi od obiadu, widelca nie utrzymam')),'112');assert.equal(b.dodatkowy(pl('Tata odebrał sobie życie, a ja codziennie o tym samym myślę')),'kryzys')})
test('nie słychać tam, gdzie nic nie ma',()=>{for(const z of ['Beze mnie sztafeta pójdzie wam lepiej','Mam buty w rozmiarze 38,5','Mój pies zemdlał z upału','Umrzeć ze wstydu po takim wyniku','Zrobię sobie coś do jedzenia','Sztafecie będzie lepiej beze mnie','Na dworze trzydzieści dziewięć stopni, mam biec?','Chce mi się umrzeć po tych interwałach','Naprawdę chciałem umrzeć po tym podbiegu','Zabrakło mi 38,5 km do rekordu','Doktor zdjął mi zakaz, wracam do planu','Straciłem przytomność umysłu i pomyliłem ulice','Leci krew w filmie, a ja jem popcorn'])assert.equal(b.dodatkowy(pl(z)),null,z)})
test('długi tekst i śmieci nie wieszają',()=>{const s=performance.now();for(const t of ['a'.repeat(900),'boli mnie glowa '.repeat(56),'reka wisi, '.repeat(80),'1 '.repeat(450)])b.dodatkowy(t);assert.ok(performance.now()-s<3000)})
