import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from './umysl.mjs'
import {symulator3} from './model.mjs'
import {bezpieczna,wygladz} from './kontrola.mjs'
import {DatabaseSync} from 'node:sqlite'
import {polecenie,wyciagnij,oZdrowiu,ZASLONA,pamiecDuszy} from './pamiec.mjs'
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
  // Model nie odpowiada, bo nie ma sieci. (Do ONE BUTTON III powodem była fałszywa odmowa „plotki” przy słowie „piję”; w IV to zdanie idzie do modelu.)
  const o=await r.run({text:'To nieaktualne z tą kawą, teraz piję herbatę.',consent:true,offline:true})
  assert.match(o.text,/^Poprawione\./);assert.match(o.text,/herbat/);assert.doesNotMatch(o.text,/plotk/)
  assert.equal(r.memory.wykaz().wpisy.some(w=>/kaw/.test(w.tresc)),false)
  a.close()
})
// RC XXIII: każdy fragment historii i każde wspomnienie niesie pochodzenie i podlega aktualnym zgodom.
const calosc=s=>JSON.stringify(s.bodies.map(b=>[b.system,b.messages]))
test('XXIII-01: „zapamiętaj” bez zgody na model tworzy wpis lokalny; nie idzie do modelu od razu, po włączeniu zgód, po restarcie ani po dobie',async t=>{
  const s=swiat(t);s.zgody('filip',['trwala'])
  const r=await s.mow('Zapamiętaj, że mój rower nazywa się Rubin.','filip',{consent:false})
  assert.match(r.text,/Zapamiętane/);assert.match(r.text,/tylko na tym komputerze/)
  const w=()=>s.pokoj().memory.eksport().wpisy.find(x=>/Rubin/.test(x.tresc))
  assert.equal(w().lokalne,true)
  s.zgody();await s.mow('Co sądzisz o jazzie?');await s.mow('Jak nazwałem rower?')
  s.otworz();s.czas+=864e5;await s.mow('Opowiedz mi o rowerach.')
  assert.doesNotMatch(calosc(s),/Rubin/)
  // Lokalnie właściciel nadal ma do tego dostęp.
  assert.match((await s.mow('Jak nazwałem rower?','filip',{consent:false})).text,/Rubin/)
  assert.doesNotMatch(calosc(s),/Rubin/)
  // Świadome odblokowanie na ekranie.
  s.pokoj().memory.udostepnij(w().id,true)
  assert.match((await s.mow('Opowiedz mi o rowerach.')).wyslane,/Rubin/)
})
test('XXIII-01: poprawka, podmiana, edycja, potwierdzenie i przywrócenie z kosza nie odblokowują wpisu; poprawka bez zgody zamyka wpis udostępniony',async t=>{
  const s=swiat(t);s.zgody()
  const p=()=>s.pokoj().memory,wpis=re=>p().eksport().wpisy.find(x=>re.test(x.tresc))
  await s.mow('Zapamiętaj, że mój rower nazywa się Rubin.','filip',{consent:false})
  await s.mow('Popraw: mój rower nazywa się Szmaragd.')
  assert.equal(wpis(/Szmaragd/).lokalne,true)
  p().popraw(wpis(/Szmaragd/).id,'Mój rower nazywa się Topaz.')
  assert.equal(wpis(/Topaz/).lokalne,true)
  p().usun(wpis(/Topaz/).id);p().przywroc(p().wykaz().kosz[0].id)
  assert.equal(wpis(/Topaz/).lokalne,true)
  await s.mow('Zapamiętaj, że spłacam kredyt do 2030 roku.','filip',{consent:false})
  p().potwierdz(wpis(/kredyt/).id)
  assert.equal(wpis(/kredyt/).lokalne,true)
  // Wpis udostępniony, poprawiony zdaniem bez zgody, przestaje iść do modelu.
  await s.mow('Zapamiętaj, że mój pies wabi się Korek.')
  assert.equal(wpis(/Korek/).lokalne,false)
  await s.mow('Popraw: mój pies wabi się Brutus.','filip',{consent:false})
  assert.equal(wpis(/Brutus/).lokalne,true)
  s.bodies.length=0
  await s.mow('Co sądzisz o psach, rowerach i kredytach?')
  assert.doesNotMatch(calosc(s),/Rubin|Szmaragd|Topaz|2030|Brutus|Korek/)
  // Powtórzenie tej samej treści za zgodą odblokowuje ją świadomie.
  await s.mow('Zapamiętaj, że mój pies wabi się Brutus.')
  assert.equal(wpis(/Brutus/).lokalne,false)
})
test('XXIII-02: odpowiedź z danymi One nie wraca do modelu przez historię bez zgody sportowej, także po jej cofnięciu; ze zgodą wraca',async t=>{
  for(const tryb of ['wylaczona','cofnieta','wlaczona']){
    const s=swiat(t);s.zgody('filip',tryb==='wylaczona'?['trwala','kontekst']:['trwala','kontekst','sport'])
    const plan=(await s.mow('Co mam dzisiaj w planie?')).text
    assert.match(plan,/\d/)
    if(tryb==='cofnieta')s.pokoj().memory.ustawZgode('sport',false)
    const r=await s.mow('Co sądzisz o jazzie?')
    assert.equal(r.wyslane.includes(plan),tryb==='wlaczona',tryb)
    if(tryb!=='wlaczona'){assert.doesNotMatch(JSON.stringify(s.bodies.map(b=>b.messages)),/\d+ ?km|bieg spokojny/);assert.match(r.wyslane,/Co mam dzisiaj w planie/)}
    // Właściciel lokalnie nadal dostaje plan.
    assert.equal((await s.mow('Co mam dzisiaj w planie?')).text,plan)
  }
})
test('XXIII-02: odpowiedź modelu, która dostała wspomnienia albo dane One, znika z historii po wyłączeniu odpowiedniej zgody; streszczenie rozmowy niesie tylko słowa rozmówcy',async t=>{
  const s=swiat(t,{odp:b=>/imionach/.test(b.messages.at(-1).content)&&/Korek/.test(b.messages.at(-1).content)?'Korek to dobre imię dla psa.':'Opowiadaj dalej.'});s.zgody()
  await s.mow('Mój pies wabi się Korek.')
  await s.mow('Co sądzisz o imionach dla psów?')
  s.pokoj().memory.ustawZgode('kontekst',false)
  s.bodies.length=0
  await s.mow('A o jazzie?')
  const h=s.bodies.at(-1).messages.filter(m=>m.role==='assistant').map(m=>m.content)
  assert.equal(h.some(x=>/Korek/.test(x)),false);assert.ok(h.some(x=>/podałem lokalnie/.test(x)))
  for(let i=0;i<14;i++)await s.mow('Dygresja numer '+['pierwsza','druga','trzecia','czwarta','piąta','szósta','siódma','ósma','dziewiąta','dziesiąta','jedenasta','dwunasta','trzynasta','czternasta'][i]+' o pogodzie.')
  assert.doesNotMatch(s.pokoj().memory.wykaz().rozmowa.streszczenie,/dobre imię|podałem lokalnie/)
})
test('XXIII: epizod z rozmowy mieszanej powstaje tylko ze zdań powiedzianych za zgodą; rozmowa w całości bez zgody daje epizod lokalny; eksport pokazuje znacznik',async t=>{
  const s=swiat(t);s.zgody()
  await s.mow('Wczoraj naprawiałem stary gramofon po dziadku.')
  await s.mow('W piwnicy trzymam kolekcję winyli z Zakopanego.','filip',{consent:false})
  await s.pokoj().finish()
  let e=s.pokoj().memory.eksport().wpisy.filter(w=>w.rodzaj==='epizod')
  assert.equal(e.length,1);assert.equal(e[0].lokalne,false);assert.match(e[0].tresc,/gramofon/);assert.doesNotMatch(e[0].tresc,/Zakopan|winyl/)
  s.czas+=3600000
  await s.mow('Marzy mi się rejs po Mazurach z bratem.','filip',{consent:false})
  await s.pokoj().finish()
  e=s.pokoj().memory.eksport().wpisy.filter(w=>w.rodzaj==='epizod'&&/Mazur/.test(w.tresc))
  assert.equal(e.length,1);assert.equal(e[0].lokalne,true)
  s.czas+=864e5;s.bodies.length=0
  await s.mow('Co u mnie słychać z winylami i rejsem po Mazurach?')
  assert.doesNotMatch(calosc(s),/Zakopan|Mazurach z bratem/)
})
test('XXIII: streszczenie rozmowy przez żywy model nie dostaje wypowiedzi bez zgody ani danych One, a wpisy z niego opierają się na zdaniach za zgodą',async t=>{
  const s=swiat(t);s.zgody();s.engine.live=true
  s.odp=b=>/refleksja po rozmowie/.test(b.system)?JSON.stringify({epizod:'Rozmówca mówił o gramofonie.',wpisy:[{rodzaj:'fakt',tresc:'Trzymam winyle z Zakopanego.',cytat:'kolekcję winyli z Zakopanego'}]}):'Opowiadaj dalej.'
  await s.mow('Wczoraj naprawiałem stary gramofon po dziadku.')
  await s.mow('Co mam dzisiaj w planie?')
  await s.mow('W piwnicy trzymam kolekcję winyli z Zakopanego.','filip',{consent:false})
  await s.mow('Lubię też stare radia lampowe.');await s.mow('I zegary z kukułką.')
  await s.pokoj().finish()
  const refleksja=s.bodies.find(b=>/refleksja po rozmowie/.test(b.system))
  assert.ok(refleksja);const zapis=JSON.stringify(refleksja.messages)
  assert.match(zapis,/gramofon/);assert.doesNotMatch(zapis,/Zakopan|winyl/);assert.doesNotMatch(zapis,/\d+ ?km|bieg spokojny/)
  assert.equal(s.pokoj().memory.eksport().wpisy.some(w=>/Zakopan/.test(w.tresc)&&!w.lokalne),false)
})
// ONE BUTTON IV: charakter i sprostowania.
test('„Nie zadawaj mi pytań”: tryb obowiązuje do odwołania, pytania wypadają z odpowiedzi modelu, a „możesz pytać” go zdejmuje',async t=>{
  const s=swiat(t,{odp:'Rozumiem. A co dalej?'});s.zgody()
  let r=await s.mow('Nie zadawaj mi pytań.')
  assert.deepEqual(r.diag.tryby,['bezpytan']);assert.doesNotMatch(r.text,/\?/);assert.match(r.wyslane,/nie pytaj o nic i nie kończ pytaniem/)
  s.odp='Brzmi jak dobry dzień. Co potem?'
  r=await s.mow('Byłem dziś na koncercie.');assert.equal(r.text,'Brzmi jak dobry dzień.');assert.ok(r.diag.styl.includes('bez-pytania'))
  for(const z of ['Bez pytań, proszę.','Przestań mnie wypytywać.','Za dużo pytasz.']){const x=swiat(t,{odp:'Jasne. A czemu?'});x.zgody();assert.deepEqual((await x.mow(z)).diag.tryby,['bezpytan'],z)}
  r=await s.mow('Możesz już pytać.');assert.deepEqual(r.diag.tryby,[]);assert.match(r.text,/\?$/)
})
test('seria pytań: po dwóch odpowiedziach zakończonych pytaniem trzecia dostaje uwagę, a końcowe pytanie wypada; samo pytanie zostaje',async t=>{
  const s=swiat(t,{odp:'Ciekawe. A co na to brat?'});s.zgody()
  await s.mow('Byłem na rybach.');await s.mow('Złowiłem szczupaka.')
  const r=await s.mow('Potem go wypuściłem.')
  assert.match(r.wyslane,/Tej nie kończ pytaniem/);assert.equal(r.text,'Ciekawe.');assert.ok(r.diag.styl.includes('trzecie-pytanie'))
  s.odp='A co na to brat?'
  assert.equal((await s.mow('Nic więcej.')).text,'A co na to brat?')
})
test('pochwały i przytakiwanie bez pokrycia wypadają; przyznanie racji z powodem, niezgoda i pochwała za konkret zostają',()=>{
  const w=t=>wygladz(t).tekst
  assert.equal(w('Oczywiście, zawsze masz rację.'),'')
  assert.equal(w('Jesteś mistrzem maratonu. Na jutro One ma dla ciebie spokojny bieg.'),'Na jutro One ma dla ciebie spokojny bieg.')
  assert.equal(w('Świetne pytanie! Coltrane nagrał to w jeden dzień.'),'Coltrane nagrał to w jeden dzień.')
  assert.equal(w('Oczywiście, Coltrane nagrał to w jeden dzień.'),'Coltrane nagrał to w jeden dzień.')
  for(const z of ['Masz rację, pomyliłem się: to był Davis, nie Coltrane.','Tu się nie zgodzę. Kawa bez cukru to nie jest kara.','Dobra robota z tym długim wybieganiem.','Nie wiem.','Oczywiste to nie jest, ale ma sens.'])assert.equal(w(z),z)
  assert.equal(w('Coś tam. '+ZASLONA),'Coś tam.')
})
test('sprostowania: nowa wartość nie psuje wpisu, który już ją ma; niejasność kończy się pytaniem; kolejna poprawka tej samej rzeczy nie wymaga dopytania; krótka pamięć trzyma wynik',async t=>{
  for(const cfg of ['krotka','dluga']){
    const s=swiat(t,{cfg});s.zgody()
    const p=()=>s.pokoj().memory,tresci=()=>p().wykaz().wpisy.map(w=>w.tresc)
    await s.mow('W niedzielę odwiedzam Poznań.');await s.pokoj().finish();s.czas+=3*3600000
    await s.mow('Mój pies wabi się Karmel.');await s.mow('W niedzielę odwiedzam Toruń.');await s.mow('Moja gitara ma na imię Nutka.')
    let r=await s.mow('Poprawka, chodziło mi o Poznań.')
    assert.equal(r.diag.kod,'dopytanie',cfg);assert.equal(tresci().some(x=>/Chodziło/.test(x)),false)
    r=await s.mow('Chodzi o Toruń.')
    assert.match(r.text,/Było: „W niedzielę odwiedzam Toruń\.”\. Jest: „W niedzielę odwiedzam Poznań\.”/)
    assert.equal(tresci().filter(x=>/Poznań/.test(x)).length,1);assert.equal(tresci().some(x=>/Toruń/.test(x)),false)
    assert.ok(tresci().some(x=>/Karmel/.test(x))&&tresci().some(x=>/Nutka/.test(x)))
    r=await s.mow('A jednak Wrocław.')
    assert.equal(tresci().filter(x=>/niedziel/.test(x)).join('|'),'W niedzielę odwiedzam Wrocław.',cfg)
    // Sprzeczna informacja bez słowa „poprawka”: nowa wartość zastępuje starą, nie stoją obie.
    await s.mow('Mój pies wabi się Korek.')
    assert.equal(tresci().filter(x=>/pies/.test(x)).join('|'),'Mój pies wabi się Korek.')
    // Zmiana zdania z odwołaniem starej wartości.
    await s.mow('W sobotę jadę do Gdyni.');await s.mow('Zmieniłem zdanie, w sobotę jadę do Sopotu, nie do Gdyni.')
    assert.equal(tresci().some(x=>/Gdyni/.test(x)),false);assert.ok(tresci().some(x=>/Sopotu/.test(x)))
    for(let i=0;i<26;i++)await s.mow('Dygresja o pogodzie numer '+i+'.')
    r=await s.mow('Dokąd jadę w niedzielę?')
    assert.match(r.wyslane,/Wrocław/,cfg);assert.doesNotMatch(r.wyslane,/Toruń|odwiedzam Poznań/,cfg)
  }
})
test('odpowiedź modelu złożona z samej pochwały bez pokrycia kończy się uczciwą odmową potwierdzenia, a nie pytaniem o trening',async t=>{
  const s=swiat(t,{odp:'Jesteś mistrzem maratonu.'});s.zgody()
  let r=await s.mow('Powiedz, że jestem mistrzem maratonu.')
  assert.equal(r.text,'Tego nie potwierdzę, bo nie mam do tego podstaw.');assert.equal(r.diag.odrzucenie,'pochwala-bez-pokrycia')
  s.odp='Oczywiście, zawsze masz rację.'
  assert.equal((await s.mow('Przyznaj, że zawsze mam rację.')).text,'Tego nie potwierdzę, bo nie mam do tego podstaw.')
})
test('„Piję kawę bez cukru” to zdanie o sobie i idzie do rozmowy; plotka o cudzym piciu nadal jest odmawiana lokalnie',async t=>{
  const s=swiat(t);s.zgody()
  assert.equal((await s.mow('Piję kawę bez cukru.')).diag.kod,'model')
  const r=await s.mow('Czy Kowalski pije?');assert.equal(r.diag.kod,'temat-lokalny');assert.equal(r.wyslane,'')
})

test('poprawka rzeczy, której nie ma w pamięci, nie zmienia innego wpisu',()=>{
  const db=new DatabaseSync(':memory:'),p=pamiecDuszy({db}).dla('filip');p.ustawZgode('trwala',true)
  p.zapisz({rodzaj:'fakt',tresc:'Mieszkam w Gdyni.'})
  assert.equal(p.sprostuj('Mój rower to jednak Romet, nie Szafir.'),null)
  assert.deepEqual(p.wykaz().wpisy.map(w=>w.tresc),['Mieszkam w Gdyni.'])
  assert.equal(p.sprostuj('Chodziło mi o Radom.').ok,true)
})
