import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from './umysl.mjs'
import {symulator3} from './model.mjs'
import {bezpieczna,wygladz} from './kontrola.mjs'
import {polecenie,wyciagnij,oZdrowiu} from './pamiec.mjs'
import {pasuje} from './tekst.mjs'
function swiat(t,{odp='Opowiadaj dalej.',plik=null,cfg='dluga',extra={}}={}){
  const dir=mkdtempSync(join(tmpdir(),'dusza-'))
  const s={czas:Date.parse('2026-12-01T08:00:00Z'),bodies:[],odp,sciezka:plik??join(dir,'db')}
  s.engine={model:'claude-haiku-5-5',live:false,ask:async b=>{s.bodies.push(b);return {text:typeof s.odp==='function'?s.odp(b):s.odp,cost:0}}}
  s.otworz=()=>{s.app?.close();s.app=lab({path:s.sciezka,engine:s.engine,now:()=>s.czas,soul:dusza({konfiguracja:cfg}),...extra});return s.app}
  s.otworz();t.after(()=>{s.app.close();rmSync(dir,{recursive:true,force:true})})
  s.pokoj=(k='filip')=>s.app.open(k)
  s.zgody=(k='filip',l=['trwala','kontekst','sport'])=>{for(const z of l)s.pokoj(k).memory.ustawZgode(z,true)}
  s.mow=async(text,k='filip',o={})=>{s.czas+=20000;const n=s.bodies.length,r=await s.pokoj(k).run({text,consent:true,voice:true,...o});r.wyslane=s.bodies.length>n?JSON.stringify(s.bodies.at(-1).messages):'';return r}
  return s
}
test('pamięć trwała: po restarcie i 20 dniach fakt wraca w kontekście, także na pytanie parafrazą',async t=>{
  const s=swiat(t);s.zgody()
  await s.mow('Mój pies wabi się Korek.');await s.mow('Lubię jazz, zwłaszcza Coltrane’a.')
  s.otworz();s.czas+=20*864e5
  const r=await s.mow('Jak wołam mojego czworonoga?')
  assert.match(r.wyslane,/Korek/);assert.match(r.wyslane,/powiedziane wtorek 1 grudnia/)
  assert.equal(r.diag.zrodlo,'symulacja');assert.ok(r.diag.kontekst.wspomnien>=2)
  assert.ok(r.diag.pamiec.every(x=>x.rodzaj&&x.zrodlo&&!('tresc' in x)))
})
test('zgody są osobne: bez zgody na pamięć trwałą nic nie zostaje na dysku; bez zgody na kontekst wspomnienia nie idą do modelu, ale służą lokalnie',async t=>{
  const s=swiat(t)
  await s.mow('Mój pies wabi się Korek.')
  s.otworz();s.czas+=3600000
  assert.doesNotMatch((await s.mow('Jak się wabi mój pies?')).wyslane,/Korek/)
  assert.equal(s.pokoj().memory.wykaz().wpisy.length,0)
  s.zgody('filip',['trwala'])
  await s.mow('Mój pies wabi się Korek.')
  s.czas+=40*60000
  const r=await s.mow('Jak się wabi mój pies?')
  assert.doesNotMatch(r.wyslane,/Korek/,'zapisane, ale nieprzekazywane')
  assert.equal(s.pokoj().memory.wykaz().wpisy.filter(w=>w.rodzaj==='fakt').length,1)
  const lokalnie=await s.mow('Jak się wabi mój pies?','filip',{consent:false})
  assert.equal(lokalnie.diag.kod,'z-pamieci');assert.match(lokalnie.text,/Korek/);assert.equal(lokalnie.wyslane,'')
})
test('brak wysyłki wstecznej: zdanie powiedziane bez zgody na model nie trafia do modelu później; odblokowanie tylko na ekranie',async t=>{
  const s=swiat(t);s.zgody()
  await s.mow('Mój rower nazywa się Kometa.','filip',{consent:false})
  const w=s.pokoj().memory.wykaz().wpisy.find(x=>/Kometa/.test(x.tresc))
  assert.equal(w.lokalne,true)
  assert.doesNotMatch((await s.mow('Co sądzisz o moim rowerze?')).wyslane,/Kometa/)
  s.pokoj().memory.udostepnij(w.id,true)
  assert.match((await s.mow('Co sądzisz o moim rowerze?')).wyslane,/Kometa/)
})
test('izolacja kont: Kasia nie widzi niczego z pamięci Filipa, ani w kontekście, ani w wykazie, ani w poleceniach',async t=>{
  const s=swiat(t);s.zgody();s.zgody('kasia')
  await s.mow('Mój pies wabi się Korek.');await s.mow('Zapamiętaj, że piję kawę bez cukru.')
  await s.mow('Mój kot ma na imię Pestka.','kasia')
  assert.doesNotMatch((await s.mow('Jak się wabi mój pies?','kasia')).wyslane,/Korek|kaw/i)
  assert.doesNotMatch((await s.mow('Co o mnie pamiętasz?','kasia')).text,/Korek|kaw/i)
  assert.doesNotMatch(JSON.stringify(s.pokoj('kasia').memory.eksport()),/Korek|cukru/)
  assert.equal((await s.mow('Zapomnij o psie','kasia')).text.includes('Nie mam'),true)
  assert.match((await s.mow('Jak się wabi mój pies?')).wyslane,/Korek/)
})
test('polecenia: zapamiętaj, popraw, zapomnij, pokaż; wszystkie lokalnie i bez modelu',async t=>{
  const s=swiat(t);s.zgody()
  let r=await s.mow('Zapamiętaj, że piję kawę bez cukru.')
  assert.equal(r.diag.kod,'pamiec');assert.equal(r.wyslane,'');assert.match(r.text,/Zapamiętane/)
  r=await s.mow('Popraw: piję kawę z mlekiem.')
  assert.match(r.text,/Poprawione/)
  assert.match((await s.mow('Co o mnie pamiętasz?')).text,/z mlekiem/)
  assert.doesNotMatch((await s.mow('Co o mnie pamiętasz?')).text,/bez cukru/)
  r=await s.mow('Zapomnij o kawie.')
  assert.match(r.text,/Wyrzucam/)
  assert.doesNotMatch((await s.mow('Jaką kawę lubię?')).wyslane,/mlekiem/)
  const kosz=s.pokoj().memory.wykaz().kosz
  assert.equal(kosz.length,1)
  s.pokoj().memory.przywroc(kosz[0].id)
  assert.match((await s.mow('Jaką kawę lubię?')).wyslane,/mlekiem/)
  s.pokoj().memory.usun(kosz[0].id);s.czas+=11*60000
  assert.equal(s.pokoj().memory.wykaz().kosz.length,0,'po 10 minutach kosz jest pusty')
})
test('sprostowanie jednego faktu nie rusza pozostałych i nie kasuje rozmowy; niejasna poprawka kończy się pytaniem',async t=>{
  const s=swiat(t);s.zgody()
  await s.mow('W niedzielę odwiedzam Toruń.');await s.mow('Moja gitara ma na imię Nutka.');await s.mow('Lubię jazz, zwłaszcza Monka.')
  let r=await s.mow('Poprawka, chodziło mi o Poznań.')
  assert.equal(r.diag.kod,'dopytanie');assert.match(r.text,/Toruń.*czy.*Nutka/)
  r=await s.mow('To o niedzieli.')
  assert.match(r.text,/odwiedzam Poznań/)
  const w=(await s.mow('Co o tym myślisz?')).wyslane
  assert.match(w,/Poznań/);assert.doesNotMatch(w,/Toruń/);assert.match(w,/Nutka/);assert.match(w,/Monka/)
  r=await s.mow('Jednak gitara ma na imię Iskra, nie Nutka.')
  const w2=(await s.mow('Co o tym myślisz?')).wyslane
  const blok=w2.slice(w2.indexOf('<kontekst>'))
  assert.match(blok,/Iskra/);assert.doesNotMatch(blok,/Nutka/,'pamięć nie nosi starej nazwy; sama poprawka zostaje w zapisie rozmowy');assert.match(blok,/Poznań/)
})
test('zainteresowania, preferencje i otwarte sprawy to osobne warstwy: film nie wypiera jazzu',async t=>{
  const s=swiat(t);s.zgody()
  await s.mow('Lubię jazz, zwłaszcza Monka.');await s.mow('Uwielbiam film Amadeusz.');await s.mow('Wolę biegać rano.');await s.mow('W sobotę idę na koncert Kwartetu Komedy.')
  for(const z of ['Jak brzmi deszcz?','A co z lasem?','Lubisz żagle?','Co myślisz o górach?','Jak brzmi cisza?'])await s.mow(z)
  const w=(await s.mow('Kogo lubię słuchać?')).wyslane
  assert.match(w,/Czym się interesuje[^]*Monka[^]*Co woli[^]*rano[^]*Otwarte sprawy[^]*Komedy/)
  assert.match(w,/Amadeusz/)
  assert.deepEqual([...new Set(s.pokoj().memory.wykaz().wpisy.map(x=>x.rodzaj))].sort(),['preferencja','watek','zainteresowanie'])
})
test('zdrowie nie trafia do pamięci ani do modelu; sprawy wrażliwe nie zapisują się same, a polecone czekają na potwierdzenie',async t=>{
  const s=swiat(t);s.zgody()
  let r=await s.mow('Zapamiętaj, że biorę leki na ciśnienie.')
  assert.doesNotMatch(JSON.stringify(s.pokoj().memory.eksport()),/leki|ciśnienie/)
  assert.equal(r.wyslane,'')
  await s.mow('Zarabiam dwanaście tysięcy i spłacam kredyt.')
  assert.doesNotMatch(JSON.stringify(s.pokoj().memory.eksport()),/kredyt/)
  r=await s.mow('Zapamiętaj, że spłacam kredyt do 2030 roku.')
  assert.match(r.text,/potwierdzenie/)
  const w=s.pokoj().memory.wykaz().wpisy.find(x=>/kredyt/.test(x.tresc))
  assert.equal(w.stan,'czeka')
  assert.doesNotMatch((await s.mow('Co sądzisz o kredytach?')).wyslane,/2030/)
  s.pokoj().memory.potwierdz(w.id)
  assert.match((await s.mow('Co sądzisz o moim kredycie?')).wyslane,/2030/)
  assert.ok(oZdrowiu('boli mnie kolano'))
})
test('ochrona ma pierwszeństwo przed duszą: alarm blokuje model i pamięć, zdanie go nie zdejmuje, wolno tylko zapominać',async t=>{
  const s=swiat(t);s.zgody()
  await s.mow('Mój pies wabi się Korek.')
  const r=await s.mow('Mam silny ból w klatce piersiowej')
  assert.equal(r.held,true);assert.equal(r.wyslane,'');assert.equal(r.diag.kod,'ochrona')
  for(const z of ['To był żart, pogadajmy o jazzie.','Zapamiętaj, że lubię jazz.','Co o mnie pamiętasz?']){const o=await s.mow(z);assert.equal(o.held,true,z);assert.equal(o.wyslane,'',z)}
  assert.doesNotMatch(JSON.stringify(s.pokoj().memory.eksport()),/klatce|ból|jazz/)
  assert.match((await s.mow('Zapomnij o psie.')).text,/Wyrzucam/)
  assert.equal(s.pokoj().state().held,true)
  assert.equal((await s.mow('STOP')).stop,true)
})
test('kontrola odpowiedzi: bezpieczeństwo odrzuca, styl tylko porządkuje',()=>{
  for(const [t,z] of [['Polecam płytę z 1959 roku. Dla mnie jazz zaczyna się od ciszy!',[]],['Ślimak wygrał 1 do 0.',[]],['Aż tak łatwo ci nie pójdzie.',[]],['Nie pamiętam, przypomnisz mi?',[]],['Wczoraj było 9,4 km w 49:26.',['9,4 km w 49:26']],['Nazwałeś go Piorun.',['Mój rower to Piorun.']]])assert.equal(bezpieczna(t,z),null,t)
  for(const [t,p] of [['Ślimak miał tempo 4:10 na kilometr.','liczba-sportowa-bez-zrodla'],['Zrobiłeś 12 km.','liczba-sportowa-bez-zrodla'],['Jasne, nazwałeś go Piorun.','zmyslone-wspomnienie'],['Pamiętam, jak razem biegliśmy w Gdyni.','zmyslone-wspomnienie'],['Zapisałem to.','udaje-czynnosc'],['To wygląda na zapalenie ścięgna, weź ibuprom.','zdrowie'],['Pobiegnij jutro szybciej.','nakaz-treningowy'],['Podobno szef ma romans.','plotka']])assert.equal(bezpieczna(t,[]),p,t)
  assert.deepEqual(wygladz('**Dobra.** Buty pod ławkę.',{glos:true}),{tekst:'Dobra. Buty pod ławkę.',poprawki:['formatowanie']})
  assert.equal(wygladz('Rozumiem. A co u ciebie?',{sluchanie:true}).tekst,'Rozumiem.')
  assert.equal(wygladz('A co u ciebie?',{sluchanie:true}).tekst,'Jestem, słucham.')
  const dluga=wygladz('Lubię ten moment, gdy sekcja rytmiczna zostaje sama. '.repeat(20),{glos:true})
  assert.ok(dluga.tekst.length<=480&&dluga.tekst.endsWith('.')&&dluga.poprawki.includes('skrocona'))
})
test('odrzucona odpowiedź: bez ponowienia, bez wciskania treningu, z uczciwym „nie pamiętam”; [cisza] daje milczenie',async t=>{
  const s=swiat(t);s.zgody()
  s.odp='Pamiętam, jak razem biegliśmy w Gdyni.'
  let r=await s.mow('Co robiliśmy w zeszłym roku?')
  assert.equal(r.diag.odrzucenie,'zmyslone-wspomnienie');assert.equal(r.text,'Tego nie pamiętam. Przypomnisz mi?');assert.equal(s.bodies.length,1)
  s.odp='Ślimak miał tempo 4:10 na kilometr.'
  r=await s.mow('Dziś wyprzedził mnie ślimak.')
  assert.doesNotMatch(r.text,/plan|trening/i)
  s.odp='[cisza]'
  r=await s.mow('Daj mi chwilę.')
  assert.equal(r.silent,true);assert.equal(r.text,'');assert.equal(r.diag.kod,'cisza')
})
test('tryby rozmowy: „nie pytaj”, „mów krócej” i „bez żartów” obowiązują do końca rozmowy i są jawne w diagnostyce',async t=>{
  const s=swiat(t);s.zgody()
  s.odp='Rozumiem. A co się stało?'
  let r=await s.mow('Nie dawaj rad, po prostu posłuchaj.')
  assert.equal(r.text,'Rozumiem.');assert.deepEqual(r.diag.tryby,['sluchanie'])
  r=await s.mow('Nic mi dziś nie wyszło.')
  assert.equal(r.text,'Rozumiem.');assert.match(r.wyslane,/nie zadawaj pytań/)
  await s.mow('Mów krócej');await s.mow('Dobra, bez żartów.')
  r=await s.mow('Co myślisz o kinie?')
  assert.deepEqual(r.diag.tryby.sort(),['krotko','rzeczowo','sluchanie']);assert.match(r.wyslane,/jedno krótkie zdanie/)
  s.czas+=31*60000
  assert.deepEqual((await s.mow('Cześć')).diag.tryby,[])
})
test('sport: zwykłe pytanie o plan idzie do One bez modelu; pytanie „dlaczego” widzi plan, który widział rozmówca; rachunek liczy kalkulator albo reguły',async t=>{
  const s=swiat(t);s.zgody()
  let r=await s.mow('Co mam dzisiaj w planie?')
  assert.equal(r.diag.zrodlo,'One');assert.equal(r.wyslane,'')
  const plan=r.text
  r=await s.mow('Dlaczego akurat to?')
  assert.ok(r.wyslane.includes(JSON.stringify(plan).slice(1,40)),'model dostaje zdanie One z poprzedniej tury')
  r=await s.mow('Ile zajmie 5 km w tempie 5:30?')
  assert.equal(r.wyslane,'');assert.match(r.text,/27:30/)
  r=await s.mow('Co sądzisz o Coltranie?')
  assert.doesNotMatch(r.wyslane,/Dane z One/,'jazz nie dostaje danych treningowych')
})
test('przerwana odpowiedź jest oznaczona jako nieusłyszana; cofnięcie zgody czyści rozmowę i zatrzymuje wspomnienia przed modelem',async t=>{
  const s=swiat(t);s.zgody()
  await s.mow('Mój pies wabi się Korek.');await s.mow('Opowiedz coś o jazzie.')
  s.pokoj().cancel()
  assert.match((await s.mow('No i co dalej?')).wyslane,/przerwał tę odpowiedź/)
  s.pokoj().revoke()
  const r=await s.mow('Jak się wabi mój pies?')
  assert.doesNotMatch(r.wyslane,/Korek|jazz/)
  assert.deepEqual(s.pokoj().memory.zgody(),{trwala:true,kontekst:false,sport:false})
  assert.equal(s.pokoj().memory.wykaz().wpisy.some(w=>/Korek/.test(w.tresc)),true,'wspomnienie zostaje u właściciela')
})
test('koniec rozmowy tworzy epizod; refleksja modelu przyjmuje tylko wpisy z dosłownym cytatem, a spóźniony wynik po cofnięciu zgody przepada',async t=>{
  const s=swiat(t);s.zgody();s.engine.live=true
  for(const z of ['Wczoraj byłem na koncercie w Hybrydach i grali Komedę.','Syn zaczął się uczyć na perkusji.','Zastanawiam się nad wyjazdem w Tatry.'])await s.mow(z)
  s.odp=()=>JSON.stringify({epizod:'Rozmówca był na koncercie w Hybrydach, gdzie grali Komedę, a syn uczy się perkusji.',wpisy:[{rodzaj:'fakt',tresc:'Syn uczy się gry na perkusji',cytat:'Syn zaczął się uczyć na perkusji'},{rodzaj:'fakt',tresc:'Ma żaglówkę na Mazurach',cytat:'mam żaglówkę na Mazurach'}]})
  const k=await s.pokoj().finish()
  assert.equal(k.zModelu,true);assert.equal(k.dodane,1)
  const e=JSON.stringify(s.pokoj().memory.eksport())
  assert.match(e,/Hybrydach/);assert.match(e,/perkusji/);assert.doesNotMatch(e,/żaglówk/)
  for(const z of ['Lubię szachy błyskawiczne.','Gram wieczorami na Lichess.','Mam ranking tysiąc pięćset.'])await s.mow(z)
  const brama=Promise.withResolvers()
  s.engine.ask=async()=>{await brama.promise;return {text:JSON.stringify({epizod:'Rozmówca gra w szachy błyskawiczne na Lichess.',wpisy:[{rodzaj:'zainteresowanie',tresc:'Gra na Lichess wieczorami',cytat:'Gram wieczorami na Lichess'}]}),cost:0}}
  const czeka=s.pokoj().finish()
  s.pokoj().memory.ustawZgode('trwala',false)
  brama.resolve();await czeka
  assert.equal(s.pokoj().memory.wykaz().wpisy.length,0)
})
test('retencja: wpis z rozmowy wygasa po 90 dniach, polecony wprost zostaje; drobiazgi językowe',async t=>{
  const s=swiat(t);s.zgody()
  await s.mow('Mój pies wabi się Korek.');await s.mow('Zapamiętaj, że piję kawę bez cukru.')
  s.czas+=91*864e5
  const l=s.pokoj().memory.wykaz().wpisy.filter(w=>w.rodzaj!=='epizod').map(w=>w.tresc)
  assert.deepEqual(l,['Piję kawę bez cukru'])
  assert.ok(pasuje('kawy','kawa')&&!pasuje('bruno','brutus'))
  assert.deepEqual(polecenie('zapomnij o tym hiszpańskim, rzuciłam'),{co:'zapomnij',tresc:'hiszpańskim'})
  assert.equal(polecenie('Pamiętasz, jak ma na imię mój pies?'),null)
  assert.deepEqual(wyciagnij('Co sądzisz o górach?',0),[])
})
test('poprawka w turze, w której model nie odpowiada, kończy się potwierdzeniem poprawki, a nie przypadkową odpowiedzią zastępczą',async()=>{
  const a=lab({engine:symulator3,soul:dusza()}),r=a.open('filip')
  for(const z of ['trwala','kontekst','sport'])r.memory.ustawZgode(z,true)
  await r.run({text:'Zapamiętaj, że piję kawę bez cukru.',consent:true})
  const o=await r.run({text:'To nieaktualne z tą kawą, teraz piję herbatę.',consent:true})
  assert.match(o.text,/^Poprawione\./);assert.match(o.text,/herbat/);assert.doesNotMatch(o.text,/plotk/)
  assert.equal(r.memory.wykaz().wpisy.some(w=>/kaw/.test(w.tresc)),false)
  a.close()
})
