// Operation One, Privacy & Security, etap 1: niezależny odbiór istniejących mechanizmów na złożeniu RC3 z fazą II.
// Zasada próby: w danych jednej osoby (Ania) leżą znaczniki, których nie ma nikt inny. Potem każda sesja, która nie powinna ich widzieć,
// woła KAŻDE polecenie serwera, jakie da się znaleźć w źródłach, z kilkoma kształtami żądania. Znacznik w którejkolwiek odpowiedzi to przeciek.
// Próba nie zakłada, jak polecenie działa, więc nowe polecenie bez kontroli dostępu wpada w nią samo.
// Wszystko idzie przez prawdziwy serwer HTTP w trybie Bety z tekstami zgód. Dane wyłącznie syntetyczne.
import test from 'node:test'
import assert from 'node:assert/strict'
import {UJAWNIENIE as UJAWNIENIE_BIEGU} from './convergence/bieg-z-telefonu.mjs'
import {cpSync,existsSync,mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {basename,dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {SYSTEM} from './genesis/genesis.mjs'
import {ZDROWIE} from './genesis/zdarzenia.mjs'
import {dokumenty,PODSTAWOWE} from './convergence/dokumenty.mjs'
import {swiat,utc,znajomosc} from './convergence/swiat-fit.mjs'
import {NAZWY,WLASNE_KSZTALTY} from './convergence/przeglad-odbioru.mjs'
import {czytajRejestr,oczyscKopie,odtworz,plikiW,sprawdzKopie,spisKopii,zapiszRejestr,zrobKopie} from './hosting/kopie.mjs'
import {glowa,odcisk,pusty} from './hosting/usuniecia.mjs'
import {MODULY} from './moduly.mjs'
import {odczytAkcji,zachowajPrzyUsunieciu} from './heritage/akcje.mjs'
import {portAktywnosci} from './heritage/aktywnosci.mjs'

const tu=n=>fileURLToPath(new URL(n,import.meta.url))
const DZIS='2026-12-23',START=utc('2026-12-23T07:00:00Z'),WCZORAJ=utc('2026-12-22T07:00:00Z'),PRZEDWCZORAJ=utc('2026-12-21T07:00:00Z'),TRZY_DNI_TEMU=utc('2026-12-20T07:00:00Z')
const LUDZIE=['ania','ela','piotr','tola','ewa']
// Znaczniki Ani. 4321 m i 1717 s to jej ręczny bieg; liczby dobrane tak, żeby nie trafiły się w niczyich innych danych.
const NOTATKA_DLA_TRENERA='ANIA-NOTATKA-DLA-TRENERA',NOTATKA_PRYWATNA='ANIA-NOTATKA-TYLKO-DLA-MNIE',PRODUKT='ANIA-PRODUKT-Z-KUCHNI',ODPOWIEDZ='ANIA-NOTATKA-ODPOWIEDZ-TRENERA'
const ZNACZNIK=/ANIA-NOTATKA|ANIA-PRODUKT|\b(?:4321|1717|5432|1818|3579|1616|2468)\b/
const tetna=j=>{const w=[];JSON.stringify(j,(k,v)=>{if(k==='tetno'&&typeof v==='number')w.push(v);return v});return w}
const slad=j=>{const t=JSON.stringify(j??null);return ZNACZNIK.test(t)?ZNACZNIK.exec(t)[0]:tetna(j).length?'tetno':null}
const maNotatke=j=>/ANIA-NOTATKA/.test(JSON.stringify(j)),maBieg=j=>/\b4321\b/.test(JSON.stringify(j)),maPlywanie=j=>/\b2468\b/.test(JSON.stringify(j))

// Lista poleceń pochodzi z jednego miejsca dla wszystkich prób odbioru: convergence/przeglad-odbioru.mjs.
// Polecenia, które kończą sesję albo zmieniają jej rolę: wołane w przeglądzie zerwałyby samą próbę (po „wyjdz” każde następne żądanie dostaje 401 i przegląd byłby pusty).
// „odwolaj” to uprawnienie właściciela do odebrania członkostwa: sprawdzone osobno w odbiorze 2, tu wyłączone, żeby reszta przeglądu szła przy nienaruszonym członkostwie Ani.
// „obserwuj” to długie oczekiwanie (25 s na żądanie), więc idzie osobno, raz na sesję, równolegle do reszty.
const POMIN=new Set(['obserwuj','wyjdz','odwolaj','wyloguj','zmien','demo','kontekst','wejscie','heritage','genesis','zamknijOrganizacje','opusc','usunKonto'])

async function swiatBety(t,{zakresy=['plan','treningi','odczucia'],przedUsunieciem=null}={}){
  const dir=mkdtempSync(join(tmpdir(),'ps-zgody-'))
  cpSync(tu('dokumenty/'),dir,{recursive:true})
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const x=await swiat(t,{zakresy,srodowisko:{beta:'Zamknięta Beta',dokumenty:()=>dokumenty(dir),przedUsunieciem,telefonBiegu:{}}}),{s}=x
  const zeton={}
  for(const k of LUDZIE){
    x.g.powiazKonto(SYSTEM,{konto:k,dostawca:'test',podmiot:'sub-'+k})
    zeton[k]=await s.zetonDla('sub-'+k)
    if((await s.toz(zeton[k],{typ:'ja'})).regulamin===false)await s.toz(zeton[k],{typ:'przyjmij',regulamin:(await s.wejscie({typ:'dostawcy'})).j.regulamin})
  }
  const wersja=async(kto,k)=>(await s.toz(zeton[kto],{typ:'zdrowie'})).kategorie.find(z=>z.kategoria===k).wersja
  x.zeton=zeton
  x.udzielZdrowie=async(kto,...lista)=>{for(const kategoria of lista)await s.toz(zeton[kto],{typ:'udzielZdrowie',kategoria,wersja:await wersja(kto,kategoria),klucz:'z-'+kto+'-'+kategoria+'-'+Math.random()})}
  x.cofnijZdrowie=(kto,kategoria)=>s.toz(zeton[kto],{typ:'cofnijZdrowie',kategoria})
  x.piotr=()=>x.wejdz('piotr','trener')
  x.tola=()=>x.wejdz('tola','trener')
  return x
}

// Ania zostawia w One wszystko, co da się zostawić: bieg z ręki, dwie notatki (jedną pokazaną trenerowi), kuchnię, bieg z pliku z tętnem pokazany trenerowi.
async function daneAni(x,{odpowiedz=true}={}){
  const {s}=x
  await x.udzielZdrowie('ania',...PODSTAWOWE)
  let ania=await x.wejdz('ania')
  await s.ok('zapiszReczny',{utc:WCZORAJ,metry:4321,czas:1717,wersja:0,potwierdzam:true},ania)
  const [w]=(await s.ok('treningi',{},ania)).wpisy
  const ocena=(wersja,comment,dlaTrenera)=>({dostawca:w.dostawca,id:w.id,feel:'bad',comment,wersja,dlaTrenera})
  await s.ok('ocenaTreningu',ocena(0,NOTATKA_PRYWATNA,false),ania)
  await s.ok('ocenaTreningu',ocena(1,NOTATKA_DLA_TRENERA,true),ania)
  // Drugi bieg z notatką wyłącznie dla siebie i pływanie: trener z zakresem treningów widzi oba wpisy, a tej notatki nigdy.
  await s.ok('zapiszReczny',{utc:TRZY_DNI_TEMU,metry:3579,czas:1616,wersja:1,potwierdzam:true},ania)
  const drugi=(await s.ok('treningi',{},ania)).wpisy.find(v=>v.metry===3579)
  await s.ok('ocenaTreningu',{dostawca:drugi.dostawca,id:drugi.id,feel:'good',comment:NOTATKA_PRYWATNA+'-2',wersja:0,dlaTrenera:false},ania)
  await s.ok('zapiszAktywnosc',{id:'a'.repeat(32),wersja:0,rodzaj:'Pływanie',dzien:'2026-12-20',minuty:47,metry:2468},ania)
  await s.ok('kuchnia',{title:PRODUKT,kcal:100,bialko:10,tluszcz:5,wegle:20,data:DZIS,wersja:0},ania)
  // Zgoda na tętno jest już udzielona, więc plik wchodzi z tętnem. Pokazanie okrążeń trenerowi to osobny krok.
  await x.bieg('ania',ania,START)
  await s.ok('ocenaBiegu',{plan:1,nr:13,wersja:0,feel:null,comment:'',dlaTrenera:true},ania)
  // Trener odpowiada pod notatką, którą dostał. Odpowiedź należy do rozmowy Ani: ma ją w kopii danych, nikt trzeci jej nie widzi.
  if(odpowiedz){
    const piotr=await x.wejdz('piotr','trener'),u=(await s.ok('treningi',{cel:'ania'},piotr)).wpisy.find(v=>v.id===w.id)
    await s.ok('odpowiedzTreningu',{cel:'ania',dostawca:u.dostawca,id:u.id,znacznik:u.znacznik,tekst:ODPOWIEDZ},piotr)
  }
  return {wpis:w,ocena}
}

// Przegląd: sesja woła każde polecenie w kilku kształtach. Zwraca listę przecieków i liczbę wykonanych żądań.
async function przeglad(x,sesja,opis,{obcy=false,tylko=null,dodatkowe=[]}={}){
  const {s}=x,przecieki=[],kody=new Map(),wolne=[],trafione=new Set()
  let ile=0,rewizja
  const sprawdz=async(typ,q,etykieta)=>{
    const t0=Date.now()
    rewizja??=(await s.surowe('kontekst',{},sesja)).j?.rewizja
    let r=await s.surowe(typ,q,sesja,rewizja)
    // Rewizja sesji mogła się zmienić po poprzednim żądaniu. Wtedy pytanie idzie drugi raz z aktualną, żeby nie zaliczyć odmowy z niewłaściwego powodu.
    if(r.s===409){rewizja=(await s.surowe('kontekst',{},sesja)).j?.rewizja;r=await s.surowe(typ,q,sesja,rewizja)}
    if(Date.now()-t0>500)wolne.push(etykieta+' '+(Date.now()-t0)+' ms')
    ile++
    kody.set(r.s,(kody.get(r.s)??0)+1)
    // Sesja z obcej organizacji nie powinna dostać nawet tego, że Ania istnieje: żadnej odpowiedzi z jej identyfikatorem ani nazwą.
    const co=tylko?(tylko.test(JSON.stringify(r.j??null))?tylko.source:null):slad(r.j)??(obcy&&/"ania"|Konto ania/.test(JSON.stringify(r.j??null))?'tożsamość Ani':null)
    if(co){przecieki.push(opis+' · '+etykieta+' → '+r.s+' · '+co);trafione.add((typ==='genesis'||typ==='heritage'?typ+':'+q.typ:'one:'+typ))}
  }
  for(const typ of NAZWY.one.filter(n=>!POMIN.has(n)))
    for(const q of [{cel:'ania'},{cel:'ania',plan:1},{cel:'ania',data:DZIS},{cel:'ania',dzien:DZIS},{cel:'ania',rodzaj:'tydzien',dzien:DZIS},{konto:'ania'},{zawodnik:'ania'},{id:'ania'},{z:'ania'},{do:'ania'},{cel:'ania',od:DZIS},{od:DZIS},{data:DZIS},{dzien:DZIS},{plan:1},{plan:1,nr:13},{rodzaj:'tydzien',dzien:DZIS},{dystans:'10 km'},{miejsce:'ogolne'},{},...(WLASNE_KSZTALTY[typ]?.('ania',DZIS)??[]),...dodatkowe])await sprawdz(typ,q,typ+' '+JSON.stringify(q))
  for(const typ of NAZWY.genesis.filter(n=>!POMIN.has(n)))
    for(const q of [{typ,cel:'ania'},{typ,konto:'ania'},{typ,zawodnik:'ania'},{typ}])await sprawdz('genesis',q,'genesis '+JSON.stringify(q))
  for(const typ of NAZWY.heritage.filter(n=>!POMIN.has(n)))
    for(const q of [{typ,id:'ania'},{typ,konto:'ania'},{typ}])await sprawdz('heritage',q,'heritage '+JSON.stringify(q))
  if(process.env.PS_WOLNE&&wolne.length)console.log('WOLNE '+opis+': '+wolne.slice(0,12).join(' | '))
  return {przecieki,ile,kody,trafione}
}

test('odbiór 1 · lista poleceń do przeglądu jest prawdziwa: obejmuje polecenia zawodnika, trenera, tożsamości i Heritage',()=>{
  for(const n of ['treningi','ocenaTreningu','odpowiedzTreningu','pomiary','raportBiegu','pulpit','porownaj','kuchnia','posilkiDnia','historiaSerii','rejestrFit',
    'notatkiTrenera','zapiszNotatke','blokiPlanu','panelTrenera','porannyBrief','analiza','raportOkresu','regeneracja','zapiszRekord','zywienie','wpisPosilku','warsztat'])assert.ok(NAZWY.one.includes(n),'One: '+n)
  for(const n of ['podopieczni','zgody','czlonkowie','historiaKonta'])assert.ok(NAZWY.genesis.includes(n),'Genesis: '+n)
  assert.ok(NAZWY.one.length>60&&NAZWY.genesis.length>30&&NAZWY.heritage.length>15,[NAZWY.one.length,NAZWY.genesis.length,NAZWY.heritage.length].join(' / '))
})

test('odbiór 2 · izolacja: inny zawodnik, trener bez relacji, właściciel organizacji i trener z obcej organizacji nie dostają niczego z danych Ani',async t=>{
  const x=await swiatBety(t),{s}=x
  await daneAni(x)
  // Kontrola dodatnia: znaczniki naprawdę wychodzą tam, gdzie mają prawo wyjść.
  const jaAnia=await x.wejdz('ania')
  assert.match(JSON.stringify(await s.ok('treningi',{},jaAnia)),/ANIA-NOTATKA-DLA-TRENERA[\s\S]*ANIA-NOTATKA-TYLKO-DLA-MNIE|ANIA-NOTATKA-TYLKO-DLA-MNIE[\s\S]*ANIA-NOTATKA-DLA-TRENERA/,'Ania widzi obie notatki')
  assert.match(JSON.stringify(await s.ok('kuchnia',{},jaAnia)),/ANIA-PRODUKT/)
  assert.ok(maNotatke(await s.ok('treningi',{cel:'ania'},await x.piotr())),'trener Ani widzi notatkę, którą mu pokazała')
  // Obca organizacja z własnym trenerem i właścicielem.
  for(const id of ['olek','zenek'])x.g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
  x.g.utworzOrganizacje('op',{id:'inna',nazwa:'Inna organizacja',wlasciciel:'olek'})
  x.g.nadajRole('olek',{org:'inna',konto:'zenek',rola:'trener'})
  const sesje=[['zawodniczka Ela',await x.wejdz('ela')],['trenerka Tola bez relacji',await x.tola()],['właścicielka Ewa',await s.zaloguj('ewa','bm','wlasciciel')],
    ['trener Zenek z obcej organizacji',await s.zaloguj('zenek','inna','trener')],['właściciel Olek obcej organizacji',await s.zaloguj('olek','inna','wlasciciel')]]
  let razem=0
  const obserwacje=sesje.map(async([opis,sesja])=>[opis,await s.surowe('obserwuj',{cel:'ania'},sesja,(await s.surowe('kontekst',{},sesja)).j?.rewizja)])
  for(const [opis,sesja] of sesje){
    const {przecieki,ile,kody}=await przeglad(x,sesja,opis,{obcy:/obcej/.test(opis)})
    razem+=ile
    assert.deepEqual(przecieki,[],opis)
    assert.ok(!kody.has(500),opis+': błąd serwera w przeglądzie')
    // Przegląd nie może się po cichu skończyć na wylogowaniu: większość odpowiedzi to odmowa uprawnień albo zły kształt, nie brak sesji.
    assert.ok((kody.get(401)??0)<ile/4,opis+': za dużo odpowiedzi 401, przegląd stracił sesję · '+JSON.stringify([...kody]))
    if(process.env.PS_WOLNE)console.log('PO',opis,ile,JSON.stringify([...kody]))
  }
  assert.ok(razem>6000,'żądań w przeglądzie: '+razem)
  for(const [opis,r] of await Promise.all(obserwacje))assert.equal(slad(r.j),null,opis+' · obserwuj → '+r.s)
  // Przegląd niczego Ani nie zepsuł: nikt z tej piątki nie zmienił jej danych ani jej dostępu.
  const po=JSON.stringify(await s.ok('treningi',{},await x.wejdz('ania')))
  assert.deepEqual([/ANIA-NOTATKA-DLA-TRENERA/.test(po),/\b4321\b/.test(po)],[true,true])
  assert.match(JSON.stringify(await s.ok('kuchnia',{},await x.wejdz('ania'))),/ANIA-PRODUKT/)
  // Odebranie członkostwa: właścicielka własnej organizacji może, właściciel obcej nie. Po odebraniu Ania nie wchodzi do organizacji, a jej trener przestaje ją widzieć.
  const olek=sesje[4][1],ewa=sesje[2][1],rew=async z=>(await s.surowe('kontekst',{},z)).j?.rewizja
  assert.notEqual((await s.surowe('odwolaj',{konto:'ania'},olek,await rew(olek))).s,200,'właściciel obcej organizacji nie odbierze Ani członkostwa')
  assert.equal((await s.surowe('demo',{konto:'ania'})).s,200)
  assert.equal((await s.surowe('odwolaj',{konto:'ania'},ewa,await rew(ewa))).s,200)
  assert.deepEqual((await przeglad(x,await x.piotr(),'trener Piotr po odebraniu Ani członkostwa')).przecieki,[])
})

test('odbiór 3 · trener: bez zgody nie widzi, po zgodzie widzi tylko jej zakres, po cofnięciu przestaje od razu, także na otwartej stronie',async t=>{
  const x=await swiatBety(t),{s}=x
  await daneAni(x)
  let piotr=await x.piotr()
  const widok=async()=>({notatka:maNotatke(await s.ok('treningi',{cel:'ania'},piotr)),tetno:tetna(await s.ok('pomiary',{cel:'ania',plan:1},piotr)).length})
  const pierwsza=await s.ok('treningi',{cel:'ania'},piotr)
  assert.deepEqual([maBieg(pierwsza),/\b3579\b/.test(JSON.stringify(pierwsza)),maPlywanie(pierwsza)],[true,true,true],'trener z zakresem treningów widzi oba biegi i pływanie')
  assert.deepEqual(await widok(),{notatka:true,tetno:0},'zakres treningów bez zakresu tętna: notatka pokazana trenerowi tak, tętno nie')
  assert.doesNotMatch(JSON.stringify(await s.ok('treningi',{cel:'ania'},piotr)),/TYLKO-DLA-MNIE|ANIA-PRODUKT/,'notatki dla siebie i kuchni trener nie widzi nigdy')
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['tetno'],klucz:'t1'},await x.wejdz('ania'))
  piotr=await x.piotr()
  assert.ok((await widok()).tetno>0,'po osobnej zgodzie trener widzi tętno')
  // Cofnięcie zakresu treningów: strona otwarta przed cofnięciem zamyka się, nowa sesja nie dostaje niczego żadnym poleceniem.
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi','tetno']})
  assert.ok([401,403].includes((await s.post('treningi',{cel:'ania'},piotr)).s),'otwarta strona trenera')
  const po=await przeglad(x,await x.piotr(),'Piotr po cofnięciu zakresów')
  assert.deepEqual(po.przecieki,[])
  // Ponowna zgoda otwiera nowy okres. Ustalenie z kodu, potwierdzone próbą: trener nie odzyskuje wpisów z poprzedniego okresu, widzi dopiero to, co powstanie teraz.
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi'],tekst:'proba-zgody'})
  let lista=await s.ok('treningi',{cel:'ania'},await x.piotr())
  assert.deepEqual([maBieg(lista),maNotatke(lista),maPlywanie(lista)],[false,false,false],'po ponownej zgodzie: nic z poprzedniego okresu')
  // Zegar prób stoi. Dane zdrowotne zapisane w tej samej milisekundzie co zgoda są dla trenera zakryte, więc próba przesuwa czas, jak życie.
  x.czas(Date.now()+60000)
  const ania=await x.wejdz('ania')
  await s.ok('zapiszReczny',{utc:PRZEDWCZORAJ,metry:5432,czas:1818,wersja:2,potwierdzam:true},ania)
  const nowy=(await s.ok('treningi',{},ania)).wpisy.find(w=>w.metry===5432)
  await s.ok('ocenaTreningu',{dostawca:nowy.dostawca,id:nowy.id,feel:'good',comment:'ANIA-NOTATKA-PO-PONOWNEJ-ZGODZIE',wersja:0,dlaTrenera:true},ania)
  const nowyBieg=j=>/\b5432\b/.test(JSON.stringify(j))
  lista=await s.ok('treningi',{cel:'ania'},await x.piotr())
  assert.deepEqual([nowyBieg(lista),/PO-PONOWNEJ-ZGODZIE/.test(JSON.stringify(lista))],[true,true],'nowy bieg i nowa notatka dochodzą do trenera')
  // Cofnięcie zgody zdrowotnej na odczucia: notatka znika trenerowi, bieg zostaje.
  assert.equal((await x.cofnijZdrowie('ania','odczucia')).gotowe,true)
  lista=await s.ok('treningi',{cel:'ania'},await x.piotr())
  assert.deepEqual([nowyBieg(lista),maNotatke(lista)],[true,false],'po cofnięciu zgody na odczucia: bieg tak, notatka nie')
  assert.ok(!maNotatke(await s.ok('treningi',{},await x.wejdz('ania'))),'notatki znikają także Ani, bo cofnięcie usuwa dane')
})

test('odbiór 4 · zmiana trenera: były trener traci wszystko, nowy nie dziedziczy niczego, a po nowej zgodzie widzi tylko to, co Ania pokaże jemu',async t=>{
  const x=await swiatBety(t),{s}=x
  await daneAni(x)
  x.g.rozlaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'piotr',powod:'zmiana'})
  x.g.polaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'tola'})
  assert.deepEqual((await przeglad(x,await x.piotr(),'były trener Piotr')).przecieki,[])
  assert.deepEqual((await przeglad(x,await x.tola(),'nowa trenerka Tola przed zgodą')).przecieki,[])
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'tola',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  x.czas(Date.now()+60000)
  // Ustalenie z kodu, potwierdzone próbą: wpis ma adresata z okresu zgody, w którym powstał. Nowa trenerka nie dostaje historii sprzed zmiany, nawet samych kilometrów.
  let widzi=await s.ok('treningi',{cel:'ania'},await x.tola())
  assert.deepEqual([maBieg(widzi),maNotatke(widzi),maPlywanie(widzi),tetna(widzi).length],[false,false,false,0],'nowa trenerka po zgodzie: nic sprzed zmiany')
  // Nowy bieg i nowa notatka powstają już w jej okresie zgody.
  const ania=await x.wejdz('ania')
  await s.ok('zapiszReczny',{utc:PRZEDWCZORAJ,metry:5432,czas:1818,wersja:2,potwierdzam:true},ania)
  const nowy=(await s.ok('treningi',{},ania)).wpisy.find(w=>w.metry===5432)
  await s.ok('ocenaTreningu',{dostawca:nowy.dostawca,id:nowy.id,feel:'good',comment:'ANIA-NOTATKA-DLA-NOWEJ',wersja:0,dlaTrenera:true},ania)
  // Zakres odczuć jest osobny. Nowa trenerka ma plan i treningi: widzi nowy bieg, ale notatki oznaczonej „dla trenera” nie dostaje.
  widzi=JSON.stringify(await s.ok('treningi',{cel:'ania'},await x.tola()))
  assert.deepEqual([/\b5432\b/.test(widzi),/ANIA-NOTATKA/.test(widzi)],[true,false],'bez zakresu odczuć: bieg tak, notatka nie')
  await s.ok('genesis',{typ:'udziel',odbiorca:'tola',zakresy:['odczucia'],klucz:'odczucia-tola'},await x.wejdz('ania'))
  widzi=JSON.stringify(await s.ok('treningi',{cel:'ania'},await x.tola()))
  assert.deepEqual([/\b5432\b/.test(widzi),/ANIA-NOTATKA-DLA-NOWEJ/.test(widzi),/ANIA-NOTATKA-DLA-TRENERA/.test(widzi),/\b4321\b/.test(widzi)],[true,true,false,false],'po zgodzie na odczucia: nowy bieg i nowa notatka, starych nie')
  const byly=await przeglad(x,await x.piotr(),'były trener Piotr po nowej notatce')
  assert.deepEqual(byly.przecieki,[])
  assert.doesNotMatch(JSON.stringify(await s.post('treningi',{cel:'ania'},await x.piotr())),/5432|DLA-NOWEJ/,'były trener nie widzi niczego nowego')
  // Własna historia Ani zostaje w całości.
  assert.match(JSON.stringify(await s.ok('treningi',{},await x.wejdz('ania'))),/ANIA-NOTATKA-DLA-TRENERA/)
})

test('odbiór 5 · kopia danych ma wszystko, co Ania zostawiła, i nic cudzego; usunięcie konta nie zostawia znacznika w żadnym pliku, a Ela nie traci niczego',async t=>{
  const x=await swiatBety(t),{s}=x
  await daneAni(x)
  await x.udzielZdrowie('ela','odczucia')
  const ela=await x.wejdz('ela')
  await s.ok('zapiszReczny',{utc:WCZORAJ,metry:6789,czas:2323,wersja:0,potwierdzam:true},ela)
  const [we]=(await s.ok('treningi',{},ela)).wpisy
  await s.ok('ocenaTreningu',{dostawca:we.dostawca,id:we.id,feel:'good',comment:'ELA-NOTATKA-ZOSTAJE',wersja:0,dlaTrenera:true},ela)
  const q=(typ,dodatek={})=>s.wejscie({typ,zeton:x.zeton.ania,konto:'ania',dostawca:'test',dowod:s.dowod('sub-ania'),...dodatek})
  const kopia=await q('kopiaDanych')
  assert.equal(kopia.s,200)
  const tekst=JSON.stringify(kopia.j)
  for(const co of [NOTATKA_DLA_TRENERA,NOTATKA_PRYWATNA,NOTATKA_PRYWATNA+'-2',ODPOWIEDZ,PRODUKT,'4321','1717','3579','2468'])assert.ok(tekst.includes(co),'kopia danych zawiera: '+co)
  assert.ok(tetna(kopia.j).length>0||/tętno|tetno/i.test(tekst),'kopia danych zawiera tętno z pliku')
  for(const co of ['ELA-NOTATKA','6789','2323'])assert.ok(!tekst.includes(co),'kopia danych Ani nie zawiera danych Eli: '+co)
  assert.equal((await s.wejscie({typ:'kopiaDanych',zeton:x.zeton.ela,konto:'ania',dostawca:'test',dowod:s.dowod('sub-ela')})).s,403,'Ela nie pobierze kopii Ani')
  // Usunięcie.
  const usun=await q('usunKonto',{potwierdzenie:'USUŃ KONTO',klucz:'usun-ania'})
  assert.equal(usun.s,200)
  const pliki=Object.entries(s.pliki).filter(([,p])=>typeof p==='string')
  assert.ok(pliki.length>=4,'pliki baz: '+pliki.map(([n])=>n).join(', '))
  const bajty=n=>readFileSync(n).toString('latin1')
  for(const [nazwa,p] of pliki){
    const katalog=dirname(p),baza=basename(p)
    for(const plikBazy of readdirSync(katalog).filter(n=>n.startsWith(baza))){
      const b=bajty(join(katalog,plikBazy))
      for(const co of ['ANIA-NOTATKA','ANIA-PRODUKT'])assert.ok(!b.includes(co),nazwa+' ('+plikBazy+') nadal zawiera '+co)
    }
  }
  const zostalo=Object.fromEntries(pliki.map(([nazwa,p])=>{const db=new DatabaseSync(p,{readOnly:true});try{
    return [nazwa,db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r=>r.name).filter(tab=>{
      const kol=db.prepare(`SELECT name FROM pragma_table_info('${tab}')`).all().map(r=>r.name)
      return kol.includes('konto')&&db.prepare(`SELECT count(*) n FROM "${tab}" WHERE konto='ania'`).get().n>0})]}finally{db.close()}}))
  assert.deepEqual(Object.values(zostalo).flat(),[],'tabele z wierszami konta ania po usunięciu: '+JSON.stringify(zostalo))
  assert.equal((await s.wejscie({typ:'ja',zeton:x.zeton.ania})).s,401,'żeton Ani nie działa')
  assert.equal((await s.wejscie({typ:'zaloguj',dostawca:'test',dowod:s.dowod('sub-ania')})).s>=400,true,'Ania nie zaloguje się ponownie')
  assert.deepEqual((await przeglad(x,await x.piotr(),'trener Piotr po usunięciu Ani')).przecieki,[])
  const poEli=JSON.stringify(await s.ok('treningi',{},await x.wejdz('ela')))
  assert.deepEqual([/ELA-NOTATKA-ZOSTAJE/.test(poEli),/\b6789\b/.test(poEli)],[true,true],'Ela ma wszystko')
  await x.restart()
  assert.match(JSON.stringify(await s.ok('treningi',{cel:'ela'},await x.piotr())),/ELA-NOTATKA-ZOSTAJE/,'po restarcie trener nadal widzi Elę')
  assert.equal((await s.wejscie({typ:'zaloguj',dostawca:'test',dowod:s.dowod('sub-ania')})).s>=400,true,'po restarcie konto Ani nie wraca')
})

test('odbiór 5b · kopia zapasowa sprzed usunięcia: odtworzona w pustym katalogu nie przywraca Ani ani jej notatek, kuchni i biegów, a Ela wraca cała',async t=>{
  const x=await swiatBety(t),{s}=x,cel=mkdtempSync(join(tmpdir(),'ps-kopie-'))
  t.after(()=>rmSync(cel,{recursive:true,force:true}))
  await daneAni(x)
  await x.udzielZdrowie('ela','odczucia')
  const ela=await x.wejdz('ela')
  await s.ok('zapiszReczny',{utc:WCZORAJ,metry:6789,czas:2323,wersja:0,potwierdzam:true},ela)
  const [we]=(await s.ok('treningi',{},ela)).wpisy
  await s.ok('ocenaTreningu',{dostawca:we.dostawca,id:we.id,feel:'good',comment:'ELA-NOTATKA-ZOSTAJE',wersja:0,dlaTrenera:true},ela)
  const wszystko=katalog=>Buffer.concat(readdirSync(katalog,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>readFileSync(join(f.parentPath,f.name)))).toString('latin1')
  const pliki={genesis:join(s.katalog,'genesis.sqlite'),...s.pliki}
  zrobKopie({pliki,cel})
  const daleka=join(cel,'daleko')
  cpSync(spisKopii(cel)[0].katalog,daleka,{recursive:true})
  for(const co of ['ANIA-NOTATKA-DLA-TRENERA','ANIA-NOTATKA-TYLKO-DLA-MNIE','ANIA-PRODUKT','ELA-NOTATKA-ZOSTAJE'])assert.ok(wszystko(daleka).includes(co),'kopia sprzed usunięcia zawiera: '+co)
  const usun=await s.wejscie({typ:'usunKonto',zeton:x.zeton.ania,konto:'ania',dostawca:'test',dowod:s.dowod('sub-ania'),potwierdzenie:'USUŃ KONTO',klucz:'usun-ania'})
  assert.equal(usun.s,200)
  zapiszRejestr(cel,x.g.usuniecia(SYSTEM))
  const rejestr=czytajRejestr(cel)
  assert.equal(rejestr.length,1)
  assert.ok(!readFileSync(join(cel,'usuniecia.json'),'utf8').includes('ania'),'rejestr usunięć nie zawiera numeru konta')
  await s.stop()
  // Operator podaje pusty rejestr albo nie podaje żadnego: odtwarzanie samo sięga po rejestr leżący obok kopii i po pierwotne bazy, więc Ania i tak nie wraca.
  for(const [nazwa,arg] of [['pusty',{rejestr:pusty()}],['pominiety',{}]]){
    const gdzie=join(cel,'rejestr-'+nazwa)
    let wynik=null
    try{wynik=odtworz({kopia:daleka,cel:gdzie,...arg,dowod:glowa(rejestr)})}catch(e){assert.equal(e.kod,409,nazwa+': '+e.message)}
    if(wynik)assert.equal(wynik.ponowioneUsuniecia,1,nazwa)
    if(existsSync(gdzie))for(const co of ['ANIA-NOTATKA','ANIA-PRODUKT'])assert.ok(!wszystko(gdzie).includes(co),'rejestr '+nazwa+': odtworzone dane zawierają '+co)
  }
  const nowy=join(cel,'nowy')
  assert.equal(odtworz({kopia:daleka,cel:nowy,rejestr,dowod:glowa(rejestr)}).ponowioneUsuniecia,1)
  const po=wszystko(nowy)
  for(const co of ['ANIA-NOTATKA','ANIA-PRODUKT'])assert.ok(!po.includes(co),'odtworzone dane zawierają: '+co)
  assert.ok(po.includes('ELA-NOTATKA-ZOSTAJE'),'Ela wraca z kopii')
  assert.ok(sprawdzKopie(daleka).ok)
})

// Akcje charytatywne. W One licznik trwającej akcji to port biblioteczny (heritage/akcje.mjs), jeszcze niepodłączony do HTTP.
// Zasada po decyzji Dyrektora: usunięcie konta nie zmniejsza prawidłowo naliczonego wyniku. Zostaje jedna anonimowa suma na akcję.
const TERAZ_AKCJI=Date.parse('2026-03-30T12:00Z')
const OKNO={start:'2026-03-28',koniec:'2026-03-31',limitM:50000,celM:90000,wystartowala:true,zamknieta:false}
const ZNAK='usuniecie-0000000001',ZNAK_2='usuniecie-0000000002'
function akcja(zmianyOsob,{db=new DatabaseSync(':memory:'),okno=OKNO,id='akcja-proby'}={}){
  const stan={uczestnicy:Object.keys(zmianyOsob),usunieci:new Set(),okno}
  const odczyt=portAktywnosci(db,{zegar:()=>TERAZ_AKCJI,
    autoryzuj:konto=>{if(stan.usunieci.has(konto))throw Object.assign(new Error('konto usunięte'),{kod:401});return {org:'test',konto,uzytkownik:konto,rewizja:1,prawa:['akcja']}},
    pobierz:k=>({...k,zmiany:zmianyOsob[k.konto].map(z=>({...z,org:k.org,konto:k.konto,zatwierdzona:true})),kompletna:true,wersja:zmianyOsob[k.konto].length})})
  const raport=odczytAkcji(db,{wydarzenie:()=>({zatwierdzone:true,org:'test',id,okno:stan.okno,uczestnicy:stan.uczestnicy,wersja:1,...(stan.metryKoncowe===undefined?{}:{metryKoncowe:stan.metryKoncowe})}),odczyt,zegar:()=>TERAZ_AKCJI})
  // Kolejność z usuwania konta: najpierw zachowanie wkładu, potem konto znika, a organizator zdejmuje je z listy.
  const usun=(konto,znak)=>{
    const w=raport.zachowaj(null,konto,znak)
    stan.usunieci.add(konto)
    stan.uczestnicy=stan.uczestnicy.filter(k=>k!==konto)
    delete zmianyOsob[konto]
    return w
  }
  return {raport,stan,usun,db}
}
const biegAkcji=(id,metry,dodatek={})=>({id,zrodlo:'gps',metry,utc:TERAZ_AKCJI,typ:'Spokojny',aktywna:true,wersja:1,...dodatek})
const tresc=db=>JSON.stringify(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'heritage_akcja%' ORDER BY name").all().map(t=>[t.name,db.prepare('SELECT * FROM '+t.name).all()]))

test('odbiór 6a · akcja trwa: suma liczy się na żywo z aktywności obecnych uczestników',()=>{
  const {raport}=akcja({a:[biegAkcji('1',7000)],b:[biegAkcji('2',3000)]})
  assert.deepEqual([raport().stan,raport().metry,raport().odeszli],['otwarte',10000,undefined])
})

test('odbiór 6b · akcja trwa, uczestnik usuwa konto: suma akcji zostaje taka, jaka była, a po osobie zostaje tylko liczba',()=>{
  const {raport,usun,db}=akcja({a:[biegAkcji('1',7000)],b:[biegAkcji('2',3000)]})
  assert.equal(raport().metry,10000)
  assert.deepEqual(usun('a',ZNAK),{zachowano:7000,powtorka:false})
  const po=raport()
  assert.deepEqual([po.metry,po.odeszli,po.brutto.gps],[10000,7000,3000],'suma bez zmian, żywe 3 km, zachowane 7 km')
  // W bazie nie ma numeru konta, znaku usunięcia, identyfikatora biegu ani daty. Jest suma akcji i skrót pokwitowania.
  const zapis=tresc(db)
  for(const co of ['"a"',ZNAK,'"1"',String(TERAZ_AKCJI)])assert.ok(!zapis.includes(co),'w księdze akcji jest: '+co)
  assert.deepEqual(db.prepare('SELECT org,id,metry FROM heritage_akcja_odeszli').all().map(w=>({...w})),[{org:'test',id:'akcja-proby',metry:7000}])
  assert.deepEqual(Object.keys(db.prepare('SELECT * FROM heritage_akcja_pokwitowania').get()),['org','id','znak'],'pokwitowanie nie niesie metrów')
  // Ta sama osoba w drugiej akcji, to samo usunięcie: pokwitowania obu akcji są różne, więc nie da się ich ze sobą powiązać.
  const druga=akcja({a:[biegAkcji('1',7000)]},{db,id:'druga-akcja'})
  druga.usun('a',ZNAK)
  const znaki=db.prepare('SELECT znak FROM heritage_akcja_pokwitowania').all().map(w=>w.znak)
  assert.deepEqual([znaki.length,new Set(znaki).size],[2,2])
  // Drugi uczestnik odchodzi: nadal jedna liczba, nie lista.
  usun('b',ZNAK_2)
  assert.deepEqual([raport().metry,db.prepare("SELECT count(*) n FROM heritage_akcja_odeszli WHERE id='akcja-proby'").get().n],[10000,1])
})

test('odbiór 6c · akcja zamknięta: wynik pochodzi z licznika końcowego organizatora i nie zależy od tego, kto potem usunął konto',()=>{
  const {raport,stan,usun}=akcja({a:[biegAkcji('1',7000)],b:[biegAkcji('2',3000)]},{id:'zamknieta'})
  stan.okno={...OKNO,zamknieta:true}
  stan.metryKoncowe=10000
  assert.deepEqual([raport().stan,raport().metry],['archiwum',10000])
  assert.deepEqual(usun('a',ZNAK),{zachowano:0,powtorka:false},'po zamknięciu nie ma czego dopisywać')
  assert.deepEqual([raport().stan,raport().metry],['archiwum',10000])
})

test('odbiór 6d · korekty, duplikaty i limit: zachowany wkład to dokładnie to, co osoba wnosiła do sumy w chwili odejścia',()=>{
  // Korekta w dół, wycofany trening, ten sam bieg dwa razy, bieg spoza okna i dzień ponad limit.
  const a=[biegAkcji('1',7000),biegAkcji('1',6500,{wersja:2}),biegAkcji('2',4000),biegAkcji('2',4000,{wersja:2,aktywna:false}),
    biegAkcji('3',2000),biegAkcji('3',2000),biegAkcji('4',9000,{utc:Date.parse('2026-03-20T12:00Z')}),biegAkcji('5',1000,{zrodlo:'symulacja'})]
  const {raport,usun}=akcja({a,b:[biegAkcji('9',3000)]})
  const przed=raport().metry
  assert.equal(przed,6500+2000+3000,'przed odejściem: po korekcie, bez wycofanego, bez powtórki, bez biegu spoza okna i bez symulacji')
  assert.equal(usun('a',ZNAK).zachowano,8500)
  assert.equal(raport().metry,przed)
  // Limit dzienny na osobę działa także na zachowany wkład.
  const ciasne=akcja({a:[biegAkcji('1',7000),biegAkcji('2',7000)],b:[biegAkcji('9',3000)]},{okno:{...OKNO,limitM:10000}})
  assert.equal(ciasne.raport().metry,13000)
  assert.equal(ciasne.usun('a',ZNAK).zachowano,10000)
  assert.equal(ciasne.raport().metry,13000)
  // Kamienie liczą się od pełnej sumy.
  const kamien=akcja({a:[biegAkcji('1',40000)],b:[biegAkcji('9',50000)]},{okno:{...OKNO,limitM:60000}})
  assert.deepEqual(kamien.raport().progi,[90000])
  kamien.usun('a',ZNAK)
  assert.deepEqual([kamien.raport().metry,kamien.raport().progi],[90000,[90000]],'cel osiągnięty wspólnie zostaje osiągnięty')
})

test('odbiór 6e · powtórzone usunięcie, restart i odtworzenie kopii nie dodają wkładu drugi raz ani go nie gubią',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ps-akcja-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const plik=join(dir,'heritage.sqlite'),kopia=join(dir,'kopia-sprzed-usuniecia.sqlite')
  const osoby=()=>({a:[biegAkcji('1',7000)],b:[biegAkcji('2',3000)]})
  let db=new DatabaseSync(plik),x=akcja(osoby(),{db})
  assert.equal(x.raport().metry,10000)
  db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
  cpSync(plik,kopia)
  // Usunięcie przerwane po zachowaniu wkładu i ponowione z tym samym znakiem: wkład liczy się raz.
  assert.deepEqual(x.raport.zachowaj(null,'a',ZNAK),{zachowano:7000,powtorka:false})
  assert.deepEqual(x.raport.zachowaj(null,'a',ZNAK),{zachowano:0,powtorka:true})
  assert.deepEqual(x.usun('a',ZNAK),{zachowano:0,powtorka:true})
  assert.equal(x.raport().metry,10000)
  // Zły znak nie przechodzi: numer konta w znaku, znak za krótki.
  for(const zly of ['b','usuniecie-konta-b-000001',''])assert.throws(()=>x.raport.zachowaj(null,'b',zly),'znak: '+zly)
  db.close()
  // Restart: nowa instancja na tym samym pliku.
  db=new DatabaseSync(plik)
  x=akcja({b:[biegAkcji('2',3000)]},{db})
  assert.deepEqual([x.raport().metry,x.raport().odeszli],[10000,7000],'po restarcie')
  db.close()
  // Kopia sprzed usunięcia: osoba jest w niej jeszcze z danymi. Ponowione usunięcie idzie tą samą drogą i tym samym znakiem z rejestru.
  db=new DatabaseSync(kopia)
  x=akcja(osoby(),{db})
  assert.equal(x.raport().metry,10000,'w kopii osoba jeszcze biega')
  assert.deepEqual(x.usun('a',ZNAK),{zachowano:7000,powtorka:false})
  assert.equal(x.raport().metry,10000,'po odtworzeniu i ponowionym usunięciu')
  db.close()
  // Kopia zrobiona po usunięciu niesie księgę i pokwitowanie, więc ponowienie niczego nie dodaje.
  cpSync(plik,kopia)
  db=new DatabaseSync(kopia)
  x=akcja({b:[biegAkcji('2',3000)]},{db})
  assert.equal(x.raport().metry,10000)
  db.close()
})

test('odbiór 6f · zamek na przyszłość: gdy licznik akcji trafi do serwera, obie drogi usuwania muszą najpierw zachować wkład',()=>{
  // Dziś port akcji nie jest podłączony, więc nie ma kogo wołać. Ta próba pada w dniu, w którym ktoś go podłączy bez drugiej połowy.
  const zrodla=readdirSync(tu('./'),{recursive:true}).filter(n=>n.endsWith('.mjs')&&!n.includes('node_modules')&&!n.endsWith('.test.mjs')&&!/mutacje/.test(n))
  const tresc=n=>readFileSync(tu(n),'utf8'),wola=wzor=>zrodla.filter(n=>n!==join('heritage','akcje.mjs')&&wzor.test(tresc(n)))
  // Kod licznika leży w wydaniu od 25.12.2026 (strony wydarzeń, heritage/organizator.mjs), ale żaden gospodarz go nie podaje, a spis modułów
  // mówi „niedopuszczony”. Zamek zatrzaskuje się w chwili, w której zmieni się jedno albo drugie. Każde inne użycie licznika łapie jak dotąd.
  const podaje=['hosting/gospodarz.mjs','convergence/start.mjs'].filter(n=>/organizator|rejestrUlic/.test(tresc(n))),obok=MODULY.find(m=>m.id==='miasto-wydarzenia').stan==='niedopuszczony'
  // Ulica liczona z dzienników (heritage/ulica-one.mjs) działa wyłącznie w laboratorium, które nie ma kopii zapasowych, a wkład zachowuje sama.
  // Gdy poda ją hosting albo zmieni się jej stan w spisie modułów, zamek zatrzaskuje się tak samo.
  const ulicaObok=MODULY.find(m=>m.id==='miasto-ulica').stan==='tylko-laboratorium'&&!/ulica/i.test(tresc(join('hosting','gospodarz.mjs')))
  assert.match(tresc(join('heritage','ulica-one.mjs')),/zachowajPrzyUsunieciu\(/)
  const licznik=wola(/odczytAkcji\(/).filter(n=>n!==join('heritage','organizator.mjs')||podaje.length||!obok).filter(n=>n!==join('heritage','ulica-one.mjs')||!ulicaObok)
  if(licznik.length){
    assert.ok(wola(/zachowajPrzyUsunieciu\(/).length>0,'licznik akcji podłączony w '+licznik.join(', ')+', a usuwanie konta nie zachowuje wkładu')
    // Odtwarzanie, czyszczenie kopii, wyjście z kwarantanny i start po awarii: każda z tych dróg kasuje dane osoby na nowo.
    const gospodarz=tresc(join('hosting','gospodarz.mjs'))
    for(const droga of ['oczyscKopie','odtworz','zwolnij','przedStartem'])if(new RegExp('\\b'+droga+'\\(').test(gospodarz))
      assert.match(gospodarz,new RegExp('\\b'+droga+'\\(\\{[^}]*przedUsunieciem'),droga+' bez przedUsunieciem')
  }
  // Tabele licznika powstają przy starcie serwera i są w mapie danych jako nieosobowe.
  for(const t of ['heritage_zamkniete','heritage_akcja_odeszli','heritage_akcja_pokwitowania'])assert.match(tresc(join('convergence','mapa-danych.mjs')),new RegExp(t+':\\{kolumny:\'[^\']+\',osobowe:false'),t)
})

// Pełna droga na prawdziwym serwerze: usunięcie konta przez HTTP, restart, oczyszczenie zachowanej kopii i odtworzenie kopii sprzed usunięcia.
// Organizatora akcji w One jeszcze nie ma, więc gra go ta próba: zna okno, uczestników i ich aktywności. Wszystko inne jest prawdziwe:
// plik heritage serwera, usuwanie według mapy danych, rejestr usunięć i hosting/kopie.mjs.
test('odbiór 6g · pełna droga: usunięcie konta, restart, oczyszczenie kopii i odtworzenie kopii sprzed usunięcia zostawiają tę samą sumę akcji',async t=>{
  const UCZESTNICY=['ania','ela'],wklad={ania:[biegAkcji('1',7000)],ela:[biegAkcji('2',3000)]}
  const migawka=konto=>({zakres:'akcja',org:'bm',konto,zmiany:wklad[konto].map(z=>({ext:null,...z})),sprawdzAktualnosc(){}})
  // Licznik otwarty na wskazanym pliku heritage. zywi: kogo organizator ma dziś na liście. Zwykły odczyt odmawia zamkniętemu kontu.
  const naPliku=(plik,zywi,fn)=>{
    const db=new DatabaseSync(plik,{timeout:5000})
    try{
      return fn(odczytAkcji(db,{zegar:()=>TERAZ_AKCJI,wydarzenie:()=>({zatwierdzone:true,org:'bm',id:'akcja-proby',okno:OKNO,uczestnicy:zywi,wersja:1}),
        odczyt:konto=>{if(!zywi.includes(konto))throw Object.assign(new Error('konto zamknięte'),{kod:401});return migawka(konto)},odczytOdchodzacego:migawka}),db)
    }finally{db.close()}
  }
  const suma=(plik,zywi)=>naPliku(plik,zywi,r=>{const w=r();return [w.metry,w.odeszli??0]})
  const wywolania=[]
  const zachowaj=zachowajPrzyUsunieciu({znak:konto=>odcisk(konto),
    akcjeOsoby:(konto,{pliki})=>UCZESTNICY.includes(konto)?[{upowaznienie:null,uchwyt:konto,raport:{zachowaj:(u,uchwyt,znak)=>naPliku(pliki.heritage,UCZESTNICY.filter(k=>k!==konto),r=>r.zachowaj(u,uchwyt,znak))}}]:[]})
  const hak=(konto,kontekst)=>{const metry=zachowaj(konto,kontekst);wywolania.push([konto,metry]);return metry}
  const x=await swiatBety(t,{przedUsunieciem:hak}),{s}=x,cel=mkdtempSync(join(tmpdir(),'ps-akcja-kopie-'))
  t.after(()=>rmSync(cel,{recursive:true,force:true}))
  const pliki={genesis:join(s.katalog,'genesis.sqlite'),...s.pliki}
  assert.deepEqual(suma(pliki.heritage,UCZESTNICY),[10000,0],'akcja trwa, oboje biegają')
  // Dwie kopie sprzed usunięcia: jedna zostaje w zasięgu serwera, druga leży tam, gdzie w chwili usunięcia nie było dostępu.
  zrobKopie({pliki,cel})
  const daleka=join(cel,'daleko')
  cpSync(spisKopii(cel)[0].katalog,daleka,{recursive:true})
  // 1. Usunięcie konta przez HTTP. Serwer woła hak, zanim skasuje dane.
  assert.equal((await s.wejscie({typ:'usunKonto',zeton:x.zeton.ania,konto:'ania',dostawca:'test',dowod:s.dowod('sub-ania'),potwierdzenie:'USUŃ KONTO',klucz:'usun-ania'})).s,200)
  assert.deepEqual(wywolania,[['ania',7000]])
  assert.deepEqual(suma(pliki.heritage,['ela']),[10000,7000],'po usunięciu: suma ta sama, 7 km jako anonimowy wkład')
  // Dopóki organizator nie zdejmie zamkniętego konta z listy, odczyt odmawia w całości, zamiast policzyć kogoś dwa razy albo pominąć.
  const zHonorowymPortem=uczestnicy=>naPliku(pliki.heritage,['ela'],(r,db)=>odczytAkcji(db,{zegar:()=>TERAZ_AKCJI,
    wydarzenie:()=>({zatwierdzone:true,org:'bm',id:'akcja-proby',okno:OKNO,uczestnicy,wersja:1}),
    odczyt:k=>{if(k==='ania')throw Object.assign(new Error('konto zamknięte'),{kod:401});return migawka(k)}})().metry)
  assert.throws(()=>zHonorowymPortem(UCZESTNICY),e=>e.kod===401)
  assert.equal(zHonorowymPortem(['ela']),10000)
  // 2. Ponowienie (wznowione czyszczenie po awarii woła hak drugi raz) niczego nie dodaje.
  assert.equal(hak('ania',{pliki}),0)
  assert.deepEqual(suma(pliki.heritage,['ela']),[10000,7000])
  // 3. Restart serwera.
  await x.restart()
  assert.deepEqual(suma(pliki.heritage,['ela']),[10000,7000],'po restarcie')
  assert.equal((await s.wejscie({typ:'zaloguj',dostawca:'test',dowod:s.dowod('sub-ania')})).s>=400,true,'konto nie wraca')
  zapiszRejestr(cel,x.g.usuniecia(SYSTEM))
  const rejestr=czytajRejestr(cel)
  await s.stop()
  const bezOsoby=katalog=>{
    const b=Buffer.concat(readdirSync(katalog,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&f.name.endsWith('.sqlite')).map(f=>readFileSync(join(f.parentPath,f.name)))).toString('latin1')
    return !b.includes('Konto ania')&&!b.includes('sub-ania')
  }
  // 4. Zachowana kopia sprzed usunięcia zostaje oczyszczona na miejscu. Jej księga też dostaje wkład, więc późniejsze odtworzenie nie gubi sumy.
  wywolania.length=0
  assert.deepEqual(oczyscKopie({cel,konta:['ania'],rejestr,przedUsunieciem:hak}),{oczyszczone:1,bez:0,bledy:[]})
  const zachowana=spisKopii(cel)[0].katalog
  assert.deepEqual([wywolania,suma(plikiW(zachowana).heritage,['ela']),sprawdzKopie(zachowana).ok,bezOsoby(zachowana)],[[['ania',7000]],[10000,7000],true,true])
  // 5. Odtworzenie dalekiej kopii, która o usunięciu nie wie: ponowione usunięcie idzie tą samą drogą i tym samym znakiem.
  wywolania.length=0
  const nowy=join(cel,'nowy')
  assert.equal(odtworz({kopia:daleka,cel:nowy,rejestr,dowod:glowa(rejestr),przedUsunieciem:hak}).ponowioneUsuniecia,1)
  assert.deepEqual([wywolania,suma(plikiW(nowy).heritage,['ela']),bezOsoby(nowy)],[[['ania',7000]],[10000,7000],true],'po odtworzeniu kopii sprzed usunięcia')
  // W księdze odtworzonej bazy jest jedna liczba i jeden skrót. Numeru konta ani odcisku z rejestru w niej nie ma.
  naPliku(plikiW(nowy).heritage,['ela'],(r,db)=>{
    assert.deepEqual(db.prepare('SELECT org,id,metry FROM heritage_akcja_odeszli').all().map(w=>({...w})),[{org:'bm',id:'akcja-proby',metry:7000}])
    const znaki=db.prepare('SELECT znak FROM heritage_akcja_pokwitowania').all().map(w=>w.znak)
    assert.deepEqual([znaki.length,znaki.includes(odcisk('ania')),znaki.some(z=>z.includes('ania'))],[1,false,false])
  })
  // 6. Kontrola: ta sama kopia odtworzona bez haka gubi wkład. Dlatego próba 6f pilnuje, żeby podłączenie licznika objęło wszystkie drogi.
  const bezHaka=join(cel,'bez-haka')
  odtworz({kopia:daleka,cel:bezHaka,rejestr,dowod:glowa(rejestr)})
  assert.deepEqual(suma(plikiW(bezHaka).heritage,['ela']),[3000,0])
})

test('odbiór 7 · zakres „odczucia” dla trenera: ekran i serwer mówią to samo, a zgoda sprzed zmiany nie rozszerza się sama',async t=>{
  // Zgoda taka, jaką zawodnicy dali przed tą zmianą: plan i treningi.
  const x=await swiatBety(t,{zakresy:['plan','treningi']}),{s}=x
  await daneAni(x,{odpowiedz:false})
  const stan=async()=>{
    const ania=await x.wejdz('ania'),moje=await s.ok('treningi',{},ania),trener=await s.ok('treningi',{cel:'ania'},await x.piotr())
    return {ekranZgod:(await s.ok('genesis',{typ:'zgody'},ania)).trenerzy[0].zakresy.odczucia,formularz:moje.wgladTrenera.odczucia,
      trenerCzyta:maNotatke(trener),trenerWidziBieg:maBieg(trener),czekaja:trener.czekaja.length,
      forma:(await s.post('analiza',{cel:'ania'},await x.piotr())).j?.odczucia??null}
  }
  const przed=await stan()
  assert.deepEqual([przed.ekranZgod,przed.formularz,przed.trenerCzyta,przed.trenerWidziBieg,przed.czekaja],[false,false,false,true,0],'bez zakresu: ekran zgód, formularz i serwer zgodnie mówią nie')
  assert.equal(przed.forma,null,'analiza formy nie zdradza trenerowi odczuć')
  assert.deepEqual((await przeglad(x,await x.piotr(),'trener z planem i treningami',{tylko:/ANIA-NOTATKA/})).przecieki,[])
  // Ania sama włącza zakres. Od tej chwili wszystkie trzy miejsca mówią tak.
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['odczucia'],klucz:'odczucia-piotr'},await x.wejdz('ania'))
  const po=await stan()
  assert.deepEqual([po.ekranZgod,po.formularz,po.trenerCzyta,po.czekaja],[true,true,true,1])
  // Cofnięcie samego zakresu: notatka znika trenerowi, zostaje Ani (to nie jest cofnięcie zgody na przechowywanie).
  await s.ok('genesis',{typ:'cofnij',odbiorca:'piotr',zakresy:['odczucia'],klucz:'cofnij-odczucia'},await x.wejdz('ania'))
  const cofniete=await stan()
  assert.deepEqual([cofniete.ekranZgod,cofniete.formularz,cofniete.trenerCzyta],[false,false,false])
  assert.ok(maNotatke(await s.ok('treningi',{},await x.wejdz('ania'))),'Ania nadal ma swoje notatki')
})

// ---------------------------------------------------------------------------------------------------------------------------------
// Odbiór funkcji z etapów 1 do 3 Operation One na 052fe703: notatki trenera, bloki, grupy, rekordy, dziennik żywieniowy, regeneracja,
// analiza formy i raporty. Te same pytania co wyżej: kto to widzi, co jest w kopii danych, co znika przy usunięciu.
const NR32=n=>String(n).padStart(32,'0')
const NOWE=/TRENER-NOTATKA|ANIA-BLOK|ANIA-GRUPA|ANIA-POSILEK|\b2611\b/
const SKYR={gramy:200,kcal:60,bialko:11,tluszcz:0,wegle:4}
async function daneOperacji(x){
  const {s}=x,piotr=await x.piotr()
  await s.ok('zapiszNotatke',{cel:'ania',id:NR32(1),wersja:0,dzien:DZIS,tekst:'TRENER-NOTATKA-O-ANI'},piotr)
  await s.ok('zapiszBlok',{cel:'ania',id:NR32(2),wersja:0,nazwa:'ANIA-BLOK-ZIMOWY',rodzaj:'Baza',od:'2026-12-21',do:'2027-01-17',metryTygodnia:40000},piotr)
  await s.ok('ustawGrupe',{cel:'ania',grupa:'ANIA-GRUPA-PORANNA',nalezy:true},piotr)
  const ania=await x.wejdz('ania')
  await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:2611,dzien:'2026-10-04'},ania)
  await s.ok('wpisPosilku',{data:DZIS,klucz:NR32(7),wersja:null,pora:0,nazwa:'ANIA-POSILEK-SKYR',kcal:null,etykieta:SKYR,mikro:null},ania)
}

test('odbiór 8 · notatki trenera, bloki, grupy, rekordy i posiłki Ani: nikt niepowołany ich nie dostaje, a trener bez zakresu żywienia nie widzi posiłków',async t=>{
  const x=await swiatBety(t),{s}=x
  await daneAni(x)
  await daneOperacji(x)
  // Kontrola dodatnia: dane naprawdę są i wychodzą tam, gdzie mają prawo.
  const piotr=await x.piotr(),ania=await x.wejdz('ania')
  assert.match(JSON.stringify(await s.ok('notatkiTrenera',{cel:'ania'},piotr)),/TRENER-NOTATKA-O-ANI/)
  assert.match(JSON.stringify(await s.ok('blokiPlanu',{},ania)),/ANIA-BLOK-ZIMOWY/)
  assert.match(JSON.stringify(await s.ok('zywienie',{data:DZIS},ania)),/ANIA-POSILEK-SKYR/)
  assert.match(JSON.stringify(await s.ok('analiza',{},ania)),/\b2611\b/)
  for(const id of ['olek','zenek'])x.g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
  x.g.utworzOrganizacje('op',{id:'inna',nazwa:'Inna organizacja',wlasciciel:'olek'})
  x.g.nadajRole('olek',{org:'inna',konto:'zenek',rola:'trener'})
  const obcy=[['zawodniczka Ela',await x.wejdz('ela')],['trenerka Tola bez relacji',await x.tola()],['właścicielka Ewa',await s.zaloguj('ewa','bm','wlasciciel')],
    ['trener Zenek z obcej organizacji',await s.zaloguj('zenek','inna','trener')],['właściciel Olek obcej organizacji',await s.zaloguj('olek','inna','wlasciciel')]]
  for(const [opis,sesja] of obcy){
    const w=await przeglad(x,sesja,opis,{tylko:NOWE})
    assert.deepEqual(w.przecieki,[],opis)
    assert.ok(!w.kody.has(500),opis+': błąd serwera')
  }
  // Notatki trenera są jego: Ania nie dostaje ich żadnym poleceniem.
  assert.deepEqual((await przeglad(x,await x.wejdz('ania'),'Ania o notatkach trenera',{tylko:/TRENER-NOTATKA/})).przecieki,[])
  // Trener z planem, treningami i odczuciami, bez zakresu żywienia: posiłków nie widzi żadnym poleceniem.
  assert.deepEqual((await przeglad(x,await x.piotr(),'Piotr bez zakresu żywienia',{tylko:/ANIA-POSILEK|ANIA-PRODUKT/})).przecieki,[])
  // Zmiana trenera: nowa trenerka nie dostaje notatek poprzedniego ani niczego bez własnej zgody.
  x.g.rozlaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'piotr',powod:'zmiana'})
  x.g.polaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'tola'})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'tola',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  assert.deepEqual((await przeglad(x,await x.tola(),'nowa trenerka Tola',{tylko:/TRENER-NOTATKA|ANIA-POSILEK|ANIA-GRUPA/})).przecieki,[])
  assert.deepEqual((await przeglad(x,await x.piotr(),'były trener Piotr',{tylko:/ANIA-BLOK|ANIA-POSILEK|\b2611\b|ANIA-NOTATKA/})).przecieki,[])
})

test('odbiór 9 · regeneracja (sen, HRV, tętno spoczynkowe): tam, gdzie obowiązują zgody, zapis jest zamknięty, dopóki nie ma tekstu tej zgody',async t=>{
  const x=await swiatBety(t),{s}=x
  await x.udzielZdrowie('ania',...PODSTAWOWE)
  const ania=await x.wejdz('ania'),p={dzien:DZIS,wersja:0,sen:451,hrv:67,tetno:49}
  assert.equal(await x.st('zapiszRegeneracje',p,ania),428,'bez kategorii zgody One nie przyjmuje snu, HRV ani tętna spoczynkowego')
  assert.deepEqual((await s.ok('regeneracja',{},ania)).dni,[])
  for(const typ of ['regeneracja','zapiszRegeneracje'])assert.equal(await x.st(typ,typ==='regeneracja'?{cel:'ania'}:{...p,cel:'ania'},await x.piotr())>=400,true,typ+' dla trenera')
})

test('odbiór 10 · kopia danych i usunięcie po etapach 1 do 3: komplet własnych danych, nic cudzego, a po usunięciu nie zostaje nic, także u trenera',async t=>{
  // Bez tekstów zgód, żeby dało się zapisać regenerację. Tożsamość i zakresy trenera obowiązują tak samo.
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  x.piotr=()=>x.wejdz('piotr','trener')
  const zeton={}
  for(const k of ['ania','ela','piotr']){
    x.g.powiazKonto(SYSTEM,{konto:k,dostawca:'test',podmiot:'sub-'+k})
    zeton[k]=await s.zetonDla('sub-'+k)
    if((await s.toz(zeton[k],{typ:'ja'})).regulamin===false)await s.toz(zeton[k],{typ:'przyjmij',regulamin:(await s.wejscie({typ:'dostawcy'})).j.regulamin})
  }
  await daneOperacji(x)
  const ania=await x.wejdz('ania')
  await s.ok('zapiszRegeneracje',{dzien:DZIS,wersja:0,sen:451,hrv:67,tetno:49},ania)
  // Trener nie dostaje regeneracji żadną drogą, także w analizie formy i raportach.
  const piotr=await x.piotr()
  for(const [typ,q] of [['analiza',{cel:'ania'}],['raportOkresu',{rodzaj:'tydzien',dzien:DZIS,cel:'ania'}],['panelTrenera',{}],['porannyBrief',{}]]){
    const r=await s.post(typ,q,piotr)
    assert.equal(r.s,200,typ)
    assert.doesNotMatch(JSON.stringify(r.j),/"hrv"|"sen"|\b451\b/,typ+' zdradza regenerację')
  }
  for(const typ of ['regeneracja','zapiszRegeneracje','usunRegeneracje'])assert.equal((await s.post(typ,{cel:'ania'},piotr)).s>=400,true,typ)
  // Druga osoba ma własne dane, które muszą zostać.
  const ela=await x.wejdz('ela')
  await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:2722,dzien:'2026-10-04'},ela)
  await s.ok('zapiszNotatke',{cel:'ela',id:NR32(3),wersja:0,dzien:DZIS,tekst:'TRENER-NOTATKA-O-ELI'},piotr)
  const q=(typ,kto,dodatek={})=>s.wejscie({typ,zeton:zeton[kto],konto:kto,dostawca:'test',dowod:s.dowod('sub-'+kto),...dodatek})
  const kopia=await q('kopiaDanych','ania')
  assert.equal(kopia.s,200)
  const tekst=JSON.stringify(kopia.j)
  for(const co of ['ANIA-BLOK-ZIMOWY','ANIA-GRUPA-PORANNA','ANIA-POSILEK-SKYR','2611','451','TRENER-NOTATKA-O-ANI'])assert.ok(tekst.includes(co),'kopia danych Ani zawiera: '+co)
  for(const co of ['2722','TRENER-NOTATKA-O-ELI'])assert.ok(!tekst.includes(co),'kopia danych Ani nie zawiera cudzego: '+co)
  // Inne osoby występują w kopii pod umowną nazwą („trener 1”), bez numeru konta i bez nazwy z profilu.
  for(const co of ['"piotr"','Konto piotr','"ela"','Konto ela'])assert.ok(!tekst.includes(co),'kopia danych Ani wskazuje inną osobę: '+co)
  assert.match(tekst,/trener 1/)
  // Kopia danych trenera: jego notatki o obu osobach, bez ich posiłków i regeneracji.
  const kopiaTrenera=JSON.stringify((await q('kopiaDanych','piotr')).j)
  for(const co of ['TRENER-NOTATKA-O-ANI','TRENER-NOTATKA-O-ELI'])assert.ok(kopiaTrenera.includes(co),'kopia trenera zawiera: '+co)
  for(const co of ['ANIA-POSILEK','451','2611'])assert.ok(!kopiaTrenera.includes(co),'kopia trenera zawiera cudze: '+co)
  for(const co of ['"ania"','Konto ania','"ela"','Konto ela'])assert.ok(!kopiaTrenera.includes(co),'kopia trenera wskazuje zawodnika: '+co)
  // Trener wie o tym, zanim cokolwiek zapisze: informacja stoi nad polem notatki.
  const ekran=readFileSync(tu('widok-trenera.mjs'),'utf8')
  assert.match(ekran,/el\(miejsce,'h2','Notatki'\)\n\s*el\(miejsce,'p','[^']*prawo dostępu do danych o sobie[^']*kopii jego danych[^']*danych innych osób[^']*'/,'informacja dla trenera nad notatkami')
  // Usunięcie Ani.
  assert.equal((await q('usunKonto','ania',{potwierdzenie:'USUŃ KONTO',klucz:'usun-ania'})).s,200)
  const bajty=()=>Object.entries(s.pliki).filter(([,p])=>typeof p==='string').flatMap(([nazwa,p])=>{
    const katalog=dirname(p),baza=basename(p)
    return readdirSync(katalog).filter(n=>n.startsWith(baza)).map(n=>[nazwa+'/'+n,readFileSync(join(katalog,n)).toString('latin1')])})
  for(const [nazwa,b] of bajty())for(const co of ['TRENER-NOTATKA-O-ANI','ANIA-BLOK','ANIA-GRUPA','ANIA-POSILEK'])assert.ok(!b.includes(co),nazwa+' nadal zawiera '+co)
  assert.match(JSON.stringify(await s.ok('notatkiTrenera',{cel:'ela'},await x.piotr())),/TRENER-NOTATKA-O-ELI/,'notatka o Eli zostaje')
  assert.match(JSON.stringify(await s.ok('analiza',{},await x.wejdz('ela'))),/\b2722\b/,'rekord Eli zostaje')
  // Usunięcie trenera: jego notatki o Eli znikają, jej dane zostają.
  assert.equal((await q('usunKonto','piotr',{potwierdzenie:'USUŃ KONTO',klucz:'usun-piotr'})).s,200)
  for(const [nazwa,b] of bajty())assert.ok(!b.includes('TRENER-NOTATKA'),nazwa+' nadal zawiera notatkę usuniętego trenera')
  assert.match(JSON.stringify(await s.ok('analiza',{},await x.wejdz('ela'))),/\b2722\b/)
})

// ---------------------------------------------------------------------------------------------------------------------------------
// Etapy 5 do 8 Operation One (złożenie 7c20967c): własne plany i starty, rozmowy między zawodnikami, zawody, jadłospis i lista zakupów.
const NOWSZE=/ANIA-START|ANIA-JADLOSPIS|ANIA-SKLADNIK|ANIA-ZAKUP|ANIA-WORLD|ANIA-ROZMOWA|ANIA-ZDJECIE|ANIA-GPS|ELA-ODPOWIEDZ|\b2987\b|\b2777\b|"jpeg":"/
async function daneEtapow(x){
  const {s}=x,ania=await x.wejdz('ania'),ela=await x.wejdz('ela')
  await znajomosc(x,ania,ela)
  await s.ok('zapiszStart',{id:NR32(11),wersja:0,nazwa:'ANIA-START-TAJNY',dzien:'2027-05-10',metry:10000,cel:null},ania)
  await s.ok('zapiszWJadlospisie',{id:NR32(12),wersja:0,dzien:DZIS,pora:1,nazwa:'ANIA-JADLOSPIS-TAJNY',gramy:300,etykieta:{kcal:100,bialko:2,tluszcz:0,wegle:22},skladniki:[{nazwa:'ANIA-SKLADNIK-TAJNY',gramy:200}]},ania)
  await s.ok('zapiszTeczke',{rodzaj:'wynik',id:NR32(17),wersja:0,dane:{metry:10000,setne:255012,dzien:'2026-05-10',zrodlo:'zawody',nazwa:'ANIA-WYNIK-TAJNY'}},ania)
  // Niedostępność widzi trener ze zgodą na plan. Zmianę wielu treningów i okres kalendarza sprawdza trening z tym samym znacznikiem.
  await s.ok('zapiszTeczke',{rodzaj:'przerwa',id:NR32(16),wersja:0,dane:{rodzaj:'Wyjazd',od:'2027-05-01',do:'2027-05-03',nazwa:'ANIA-START-WYJAZD'}},ania)
  const {wersje}=await s.ok('tydzienPlanu',{cel:'ania'},await x.piotr())
  const w=await s.ok('zlecBieg',{cel:'ania',id:null,wersja:wersje.trener,data:'2027-05-05',typ:'Spokojny bieg',metry:7000,opis:'ANIA-START-ZALECENIE'},await x.piotr())
  x.naraz={wersja:w.wersja,id:[w.id],co:'objetosc',procent:50}
  await s.ok('zapiszZakupy',{wersja:0,wlasne:[{nazwa:'ANIA-ZAKUP-TAJNY',kupione:false}]},ania)
  // Telefon do biegania: nazwę urządzenia widzi tylko jego właścicielka.
  const {kod}=await s.ok('telefonBiegu',{typ:'kod',ujawnienie:UJAWNIENIE_BIEGU.wersja},ania)
  assert.equal((await fetch(s.adres()+'/v1/bieg-z-telefonu',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({v:1,typ:'polacz',kod,nazwa:'ANIA-TELEFON-TAJNY'})})).status,200)
  // World zna tylko kod drużyny, który osoba wpisała sama. Nikt spoza tej drużyny nie ma go zobaczyć.
  await s.ok('atlas',{op:'klub',klub:'ANIA-WORLD',ramka:'miedz'},ania)
  await s.ok('napisz',{do:'ela',klucz:'a'.repeat(32),tekst:'ANIA-ROZMOWA-DO-ELI'},ania)
  await s.ok('napisz',{do:'ania',klucz:'b'.repeat(32),tekst:'ELA-ODPOWIEDZ-DO-ANI'},ela)
  // Wynik startu i zdjęcia: jedno w rozmowie z Elą, jedno w rozmowie z trenerem. Zdjęcie niesie w EXIF miejsce wykonania.
  await s.ok('zapiszStart',{id:NR32(13),wersja:0,nazwa:'ANIA-START-UKONCZONY',dzien:'2026-10-04',metry:10000,cel:null},ania)
  await s.ok('zapiszWynik',{id:NR32(13),wersja:1,stan:'ukończony',wynik:2987},ania)
  const foto=async q=>{
    const r=await fetch(s.adres()+'/v1/foto',{method:'POST',headers:{origin:s.adres(),'content-type':'application/json'},
      body:JSON.stringify({typ:'wyslijZdjecie',q:{...q,jpeg:JPEG_Z_MIEJSCEM},sesja:ania,rewizja:(await s.ok('kontekst',{},ania)).rewizja})})
    assert.equal(r.status,200,'zdjęcie w rozmowie')
  }
  await foto({do:'ela',klucz:'c'.repeat(32),tekst:'ANIA-ROZMOWA-ZDJECIE'})
  await foto({klucz:'d'.repeat(32),tekst:'ANIA-ZDJECIE-DLA-TRENERA'})
  x.fotoEli=(await s.ok('rozmowa',{z:'ania'},ela)).wiadomosci.find(w=>w.zdjecie).zdjecie.id
  x.fotoTrenera=(await s.ok('skrzynka',{},ania)).wiadomosci.find(w=>w.zdjecie).zdjecie.id
}
const SUROWY=readFileSync(tu('widoki/konta.jpg'))
const EXIF=Buffer.concat([Buffer.from('Exif\0\0'),Buffer.from('MM\0*\0\0\0\x08\0\0\0\0\0\0'),Buffer.from('ANIA-GPS-TAJNE-MIEJSCE')])
const JPEG_Z_MIEJSCEM=Buffer.concat([SUROWY.subarray(0,2),Buffer.from([0xff,0xe1,(EXIF.length+2)>>8,(EXIF.length+2)&255]),EXIF,SUROWY.subarray(2)]).toString('base64')
// Do kształtów wspólnych: stan World i tydzień, w którym Ania ma start (jeden kalendarz osoby).
const ksztaltyZdjec=x=>[{op:'stan'},{rodzaj:'przerwa'},{cel:'ania',rodzaj:'przerwa'},{od:'2027-05-01',do:'2027-05-31'},{cel:'ania',od:'2027-05-01',do:'2027-05-31'},{cel:'ania',...x.naraz},{...x.naraz},{od:'2027-05-10'},...[x.fotoEli,x.fotoTrenera].flatMap(id=>[{id,mini:false},{id,mini:true},{id,mini:false,cel:'ania'},{id,mini:false,z:'ania'}])]

test('odbiór 11 · własne starty, jadłospis, zakupy i rozmowy zawodników: tylko właścicielka i jej rozmówczyni, w kopii danych i do usunięcia',async t=>{
  const x=await swiatBety(t),{s}=x
  await daneAni(x)
  await daneEtapow(x)
  // Kontrola dodatnia.
  const ania=await x.wejdz('ania'),ela=await x.wejdz('ela')
  assert.match(JSON.stringify(await s.ok('mojeStarty',{},ania)),/ANIA-START-TAJNY/)
  assert.match(JSON.stringify(await s.ok('planPosilkow',{od:DZIS},ania)),/ANIA-JADLOSPIS-TAJNY/)
  assert.match(JSON.stringify(await s.ok('rozmowa',{z:'ania'},ela)),/ANIA-ROZMOWA-DO-ELI/,'rozmówczyni widzi rozmowę')
  // Zgłoszenie wiadomości i zapis na zawody z kalendarza: dopiero z nimi przegląd poleceń moderacji i zawodów cokolwiek znaczy.
  const zgloszona=(await s.ok('rozmowa',{z:'ania'},ela)).wiadomosci.find(w=>w.tekst==='ANIA-ROZMOWA-DO-ELI').nr
  await s.ok('zglosWiadomosc',{z:'ania',nr:zgloszona,powod:'obraza'},ela)
  await s.ok('zapiszZawody',{id:NR32(15),wersja:0,nazwa:'Bieg Odbioru',dzien:'2027-03-21',miejsce:'Łódź',dystanse:[5000,10000],strona:null,stan:'ogłoszone'},await x.piotr())
  await s.ok('zapiszSie',{id:NR32(14),zawody:NR32(15),metry:10000,cel:2777},ania)
  assert.match(JSON.stringify(await s.ok('kalendarzZawodow',{},await x.piotr())),/Konto ania/,'trener Ani widzi jej zapis')
  for(const [kto,sesja] of [['Ela',ela],['Tola',await x.tola()]])
    assert.doesNotMatch(JSON.stringify(await s.ok('kalendarzZawodow',{},sesja)),/Konto ania|2777/,kto+' widzi zapis Ani na zawody')
  for(const id of ['olek','zenek'])x.g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
  x.g.utworzOrganizacje('op',{id:'inna',nazwa:'Inna organizacja',wlasciciel:'olek'})
  x.g.nadajRole('olek',{org:'inna',konto:'zenek',rola:'trener'})
  for(const [opis,sesja] of [['trenerka Tola bez relacji',await x.tola()],['właścicielka Ewa',await s.zaloguj('ewa','bm','wlasciciel')],
    ['trener Zenek z obcej organizacji',await s.zaloguj('zenek','inna','trener')],['właściciel Olek obcej organizacji',await s.zaloguj('olek','inna','wlasciciel')]]){
    const w=await przeglad(x,sesja,opis,{tylko:NOWSZE,dodatkowe:ksztaltyZdjec(x)})
    assert.deepEqual(w.przecieki,[],opis)
    assert.ok(!w.kody.has(500),opis+': błąd serwera')
  }
  // Zdjęcia: rozmówczyni i trener dostają każde swoje, i tylko swoje. Miejsce wykonania z EXIF nie wychodzi nikomu i nie leży w bazach.
  const jpegDla=async(sesja,q)=>(await s.post('zdjecieRozmowy',q,sesja)).j?.jpeg??null
  const odEli=await jpegDla(ela,{id:x.fotoEli,mini:false}),odTrenera=await jpegDla(await x.piotr(),{id:x.fotoTrenera,mini:false,cel:'ania'})
  assert.ok(odEli&&odTrenera,'uprawnieni dostają swoje zdjęcia')
  for(const j of [odEli,odTrenera])assert.ok(!Buffer.from(j,'base64').toString('latin1').includes('GPS-TAJNE'),'zdjęcie niesie miejsce wykonania')
  assert.deepEqual([await jpegDla(ela,{id:x.fotoTrenera,mini:false}),await jpegDla(await x.piotr(),{id:x.fotoEli,mini:false,cel:'ania'}),await jpegDla(await x.piotr(),{id:x.fotoEli,mini:false})],[null,null,null],'cudze zdjęcie po numerze')
  const wBazach=()=>Object.entries(s.pliki).filter(([,p])=>typeof p==='string').flatMap(([nazwa,p])=>{
    const katalog=dirname(p),baza=basename(p)
    return readdirSync(katalog).filter(n=>n.startsWith(baza)).map(n=>[nazwa+'/'+n,readFileSync(join(katalog,n)).toString('latin1')])})
  for(const [nazwa,b] of wBazach())assert.ok(!b.includes('ANIA-GPS-TAJNE'),nazwa+' przechowuje miejsce wykonania zdjęcia')
  // Wynik startu i statystyki: Ela i trener bez relacji nie dostają ich żadnym poleceniem (przegląd wyżej i niżej), trener Ani tak.
  assert.match(JSON.stringify(await s.ok('statystykiStartow',{cel:'ania'},await x.piotr())),/\b2987\b|ANIA-START-UKONCZONY/)
  // Ela zna rozmowę, ale nie starty, jadłospis ani zakupy Ani. Trener nie czyta rozmów zawodników ani, bez zakresu żywienia, jadłospisu i zakupów.
  assert.deepEqual((await przeglad(x,await x.wejdz('ela'),'zawodniczka Ela',{tylko:/ANIA-START|ANIA-JADLOSPIS|ANIA-SKLADNIK|ANIA-ZAKUP|ANIA-WORLD|ANIA-ZDJECIE-DLA-TRENERA|\b2987\b|\b2777\b/,dodatkowe:ksztaltyZdjec(x)})).przecieki,[])
  assert.deepEqual((await przeglad(x,await x.piotr(),'trener Piotr',{tylko:/ANIA-ROZMOWA|ELA-ODPOWIEDZ|ANIA-JADLOSPIS|ANIA-SKLADNIK|ANIA-ZAKUP|ANIA-WORLD/,dodatkowe:ksztaltyZdjec(x)})).przecieki,[])
  // Kopia danych: komplet, a z rozmowy to, co Ania napisała i dostała, bez wskazania drugiej osoby.
  const q=(typ,dodatek={})=>s.wejscie({typ,zeton:x.zeton.ania,konto:'ania',dostawca:'test',dowod:s.dowod('sub-ania'),...dodatek})
  const tekst=JSON.stringify((await q('kopiaDanych')).j)
  for(const co of ['ANIA-START-TAJNY','ANIA-START-UKONCZONY','2987','ANIA-JADLOSPIS-TAJNY','ANIA-SKLADNIK-TAJNY','ANIA-ZAKUP-TAJNY','ANIA-WORLD','ANIA-ROZMOWA-DO-ELI','ANIA-ROZMOWA-ZDJECIE','ANIA-ZDJECIE-DLA-TRENERA','jpeg_base64'])assert.ok(tekst.includes(co),'kopia danych zawiera: '+co)
  assert.ok(!tekst.includes('GPS-TAJNE')&&!Buffer.from(tekst.match(/"jpeg_base64":"([^"]+)"/)?.[1]??'','base64').toString('latin1').includes('GPS-TAJNE'),'kopia danych niesie miejsce wykonania zdjęcia')
  for(const co of ['"ela"','Konto ela'])assert.ok(!tekst.includes(co),'kopia danych wskazuje inną osobę: '+co)
  // Usunięcie: nic Ani nie zostaje w bazach. To, co napisała Ela, należy do Eli.
  assert.equal((await q('usunKonto',{potwierdzenie:'USUŃ KONTO',klucz:'usun-ania'})).s,200)
  const bajty=Object.entries(s.pliki).filter(([,p])=>typeof p==='string').flatMap(([nazwa,p])=>{
    const katalog=dirname(p),baza=basename(p)
    return readdirSync(katalog).filter(n=>n.startsWith(baza)).map(n=>[nazwa+'/'+n,readFileSync(join(katalog,n)).toString('latin1')])})
  for(const [nazwa,b] of bajty)for(const co of ['ANIA-START','ANIA-JADLOSPIS','ANIA-SKLADNIK','ANIA-ZAKUP','ANIA-WORLD','ANIA-ROZMOWA','ANIA-ZDJECIE',odEli.slice(40,120),Buffer.from(odEli,'base64').subarray(200,264).toString('latin1')])assert.ok(!b.includes(co),nazwa+' nadal zawiera '+co.slice(0,24))
  assert.equal(await jpegDla(await x.wejdz('ela'),{id:x.fotoEli,mini:false}),null,'zdjęcie usuniętej osoby nie wychodzi')
  const uEli=JSON.stringify(await s.post('rozmowa',{z:'ania'},await x.wejdz('ela')))
  assert.doesNotMatch(uEli,/ANIA-ROZMOWA/,'Ela nie dostaje już słów usuniętej osoby')
  if(process.env.PS_POKAZ)console.log('ELA PO USUNIECIU ANI',uEli.slice(0,300),'| w bazach ELA-ODPOWIEDZ:',bajty.some(([,b])=>b.includes('ELA-ODPOWIEDZ')))
})

// ---------------------------------------------------------------------------------------------------------------------------------
// Rejestr izolacji (convergence/izolacja-rejestr.json). Dla każdego polecenia serwera mówi, czy próby odbioru mają dla niego podłożone dane:
// czy uprawniona sesja dostaje nim znacznik, którego potem nie może dostać nikt niepowołany. Ta próba pilnuje, żeby rejestr mówił prawdę.
test('odbiór 12 · rejestr izolacji mówi prawdę: polecenia opisane jako sprawdzone ze znacznikiem naprawdę oddają go uprawnionej sesji',async t=>{
  const rejestr=JSON.parse(readFileSync(tu('convergence/izolacja-rejestr.json'),'utf8'))
  const x=await swiatBety(t),{s}=x
  await daneAni(x)
  await daneOperacji(x)
  await daneEtapow(x)
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['tetno','zywienie'],klucz:'szeroko'},await x.wejdz('ania'))
  const WSZYSTKO=/ANIA-|TRENER-NOTATKA|ELA-ODPOWIEDZ|"tetno":\d|"jpeg":"|\b(?:4321|1717|3579|1616|2468|2611|2987)\b/,widziane=new Set()
  await daneCzeslawa(x)
  // Wykonana jednostka planu: własny trening z opisem i bieg z tego samego dnia. Bez niej zestawienie wykonań nie ma czego oddać.
  const jaSama=await x.wejdz('ania')
  await s.ok('wlasnyTrening',{id:null,wersja:(await s.ok('tydzienPlanu',{},jaSama)).wersje.wlasny,data:DZIS,typ:'Spokojny bieg',metry:4321,opis:'ANIA-JEDNOSTKA-TAJNA'},jaSama)
  await s.ok('zapiszReczny',{utc:utc('2026-12-23T05:00:00Z'),metry:4321,czas:1717,wersja:2,potwierdzam:true},jaSama)
  const jednostka=(await s.ok('tydzienPlanu',{},jaSama)).jednostki.find(j=>j.opis==='ANIA-JEDNOSTKA-TAJNA'),bieg=(await s.ok('treningi',{},jaSama)).wpisy.find(v=>v.dzien===DZIS&&v.metry===4321)
  await s.ok('wykonanieTreningu',{id:jednostka.id,wersja:jednostka.wersja,nr:jednostka.decyzja,stan:'wykonany',dostawca:bieg.dostawca,wpis:bieg.id},jaSama)
  // Trzy sesje, które mają prawo do danych Ani: ona sama, jej trener z szerokimi zakresami i rozmówczyni.
  for(const [opis,sesja] of [['trener Piotr',await x.piotr()],['rozmówczyni Ela',await x.wejdz('ela')],['Ania',await x.wejdz('ania')]])
    for(const n of (await przeglad(x,sesja,opis,{tylko:WSZYSTKO,dodatkowe:ksztaltyZdjec(x)})).trafione)widziane.add(n)
  if(process.env.PS_REJESTR)console.log('REJESTR-BETA '+JSON.stringify([...widziane].sort()))
  const opisane=Object.entries(rejestr.zeZnacznikiem).filter(([,gdzie])=>gdzie.includes('beta')).map(([n])=>n).sort()
  assert.deepEqual(opisane.filter(n=>!widziane.has(n)),[],'rejestr obiecuje znacznik, którego uprawniona sesja nie dostaje')
  assert.deepEqual([...widziane].filter(n=>!opisane.includes(n)).sort(),[],'polecenie oddaje znacznik, a rejestr o tym nie wie: dopisz je do zeZnacznikiem')
})

// ---------------------------------------------------------------------------------------------------------------------------------
// Pamięć wyników panelu trenera (pamiec-osob.mjs) trzyma w procesie to, co policzono dla osoby. Zgody, relacje i usunięte konta żyją
// w Genesis, czyli w innej bazie niż ta, której zmiany pamięć obserwuje. Próba nie zakłada, jak pamięć działa: po każdej zmianie
// porównuje odpowiedź rozgrzanego serwera z odpowiedzią tego samego serwera po restarcie, kiedy pamięć jest pusta.
test('odbiór 13 · pamięć wyników panelu trenera: po cofnięciu zgody, zmianie trenera i usunięciu konta trener dostaje to samo, co z pustej pamięci, i nic z danych Ani',async t=>{
  const x=await swiatBety(t),{s}=x
  await daneAni(x)
  const POLECENIA=[['panelTrenera',{}],['porannyBrief',{}]],ANIA=/"id":"ania"|Konto ania/,DANE=/ANIA-|TRENER-NOTATKA|\b(?:4321|1717|3579|1616|2468|2611)\b/
  const odczyt=async kto=>{
    const sesja=await x.wejdz(kto,'trener'),w=[]
    for(const [typ,q] of POLECENIA){
      const r=await s.post(typ,q,sesja)
      assert.equal(r.s,200,typ+' dla '+kto)
      w.push(r.j)
    }
    return JSON.stringify(w)
  }
  // Rozgrzany serwer kontra pusta pamięć. Dwa odczyty przed restartem, żeby drugi na pewno szedł z pamięci.
  const zgodne=async(kto,opis)=>{
    await odczyt(kto)
    const ciepla=await odczyt(kto)
    await x.restart()
    const zimna=await odczyt(kto)
    assert.equal(ciepla,zimna,opis+': odpowiedź z pamięci różni się od policzonej od nowa')
    return zimna
  }
  // Trzy ciężkie treningi pokazane trenerowi dają w panelu sygnał z odczuć: to jest treść, która zależy od zakresu.
  const ania=await x.wejdz('ania')
  for(const n of [1,2,3]){
    await s.ok('zapiszAktywnosc',{id:NR32(130+n),wersja:0,rodzaj:'Rower',dzien:DZIS,minuty:60+n,metry:null},ania)
    await s.ok('ocenaTreningu',{dostawca:'aktywnosc',id:NR32(130+n),feel:'bad',comment:'ANIA-CIEZKO-'+n,wersja:0,dlaTrenera:true},ania)
  }
  const pelny=await zgodne('piotr','trener z pełną zgodą')
  assert.match(pelny,ANIA)
  assert.match(pelny,/ciężkich/,'panel z zakresem odczuć zna sygnał z odczuć')
  // 1. Ania cofa zakres odczuć. Reszta zostaje.
  await odczyt('piotr')
  await s.ok('genesis',{typ:'cofnij',odbiorca:'piotr',zakresy:['odczucia'],klucz:'p13-odczucia'},await x.wejdz('ania'))
  const bezOdczuc=await zgodne('piotr','po cofnięciu odczuć')
  assert.doesNotMatch(bezOdczuc,/ANIA-NOTATKA|ANIA-CIEZKO|ciężkich|"feel"/,'panel niesie odczucia po cofnięciu zakresu')
  assert.match(bezOdczuc,ANIA)
  // 2. Ania cofa wszystko. Trener wie najwyżej, że ktoś jest bez zgody.
  await odczyt('piotr')
  await s.ok('genesis',{typ:'cofnij',odbiorca:'piotr',zakresy:['plan','treningi'],klucz:'p13-wszystko'},await x.wejdz('ania'))
  const bezZgody=await zgodne('piotr','po cofnięciu wszystkich zakresów')
  assert.doesNotMatch(bezZgody,DANE,'panel niesie dane Ani po cofnięciu zgody')
  assert.doesNotMatch(bezZgody,ANIA,'panel wskazuje Anię po cofnięciu zgody')
  // 3. Nowa zgoda, rozgrzanie, zmiana trenera. Były trener nie ma nic, nowa trenerka nie dziedziczy pamięci poprzedniego.
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  assert.match(await zgodne('piotr','po ponownej zgodzie'),ANIA)
  await odczyt('piotr')
  x.g.rozlaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'piotr',powod:'zmiana'})
  x.g.polaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'tola'})
  const byly=await zgodne('piotr','były trener')
  assert.doesNotMatch(byly,DANE)
  assert.doesNotMatch(byly,ANIA,'były trener ma Anię w panelu')
  assert.doesNotMatch(await zgodne('tola','nowa trenerka przed zgodą'),DANE)
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'tola',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  const nowa=await zgodne('tola','nowa trenerka po zgodzie')
  assert.match(nowa,ANIA)
  assert.doesNotMatch(nowa,DANE,'nowa trenerka dostała dane sprzed swojej zgody')
  // 4. Powrót do poprzedniego trenera. Jego pamięć z dawnego okresu zgody nie może wrócić: nowy okres zaczyna się od zera.
  await odczyt('piotr')
  x.g.rozlaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'tola',powod:'powrót'})
  x.g.polaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'piotr'})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi','odczucia'],tekst:'proba-zgody'})
  const powrot=await zgodne('piotr','powrót do poprzedniego trenera')
  assert.match(powrot,ANIA)
  assert.doesNotMatch(powrot,/ciężkich/,'trener po powrocie dostał sygnał z odczuć sprzed nowej zgody')
  assert.doesNotMatch(powrot,DANE,'trener po powrocie dostał dane sprzed nowej zgody')
  x.g.rozlaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'piotr',powod:'zmiana'})
  x.g.polaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'tola'})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'tola',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  // 5. Usunięcie konta przy rozgrzanej pamięci.
  await odczyt('tola')
  assert.equal((await s.wejscie({typ:'usunKonto',zeton:await s.zetonDla('sub-ania'),konto:'ania',dostawca:'test',dowod:s.dowod('sub-ania'),potwierdzenie:'USUŃ KONTO',klucz:'usun-ania-13'})).s,200)
  const poUsunieciu=await odczyt('tola')
  assert.doesNotMatch(poUsunieciu,DANE,'panel niesie dane usuniętej osoby')
  assert.doesNotMatch(poUsunieciu,ANIA,'panel wskazuje usuniętą osobę')
  assert.equal(await zgodne('tola','po usunięciu konta'),poUsunieciu)
})

// ---------------------------------------------------------------------------------------------------------------------------------
// Zgłoszenia bólu, profil sportowy i porównywarka (złożenie 13e85d93). Ból to dane o zdrowiu z własną zgodą i własnym zakresem.
const BOL=(o={})=>({id:NR32(140),wersja:0,dzien:DZIS,miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Nie trenuję',opis:'ANIA-BOL-TAJNY',stan:'trwa',koniec:null,dlaTrenera:true,...o})
test('odbiór 14a · zgłoszenia bólu w Becie: rozdziału zgody o bólu nie ma, więc zapis jest zamknięty i trenerowi nie da się dać zakresu',async t=>{
  {
    const x=await swiatBety(t),{s}=x,ania=await x.wejdz('ania')
    assert.notEqual((await s.post('zapiszBol',BOL(),ania)).s,200,'zapis bólu bez zatwierdzonego tekstu zgody')
    assert.notEqual((await s.post('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['bol'],klucz:'bol-beta'},ania)).s,200,'zakres bólu dla trenera bez zatwierdzonego tekstu')
    const ja=await s.toz(x.zeton.ania,{typ:'ja'})
    assert.ok(!Object.hasOwn(ja.zdrowie??{},'bol'),'ekran zgód pokazuje zgodę na ból, której tekstu nie ma')
    for(const [nazwa,p] of Object.entries(s.pliki).filter(([,p])=>typeof p==='string'))assert.ok(!readFileSync(p).toString('latin1').includes('ANIA-BOL'),nazwa+' przechowuje zgłoszenie bólu bez zgody')
  }
})

test('odbiór 14b · zgłoszenia bólu tam, gdzie zapis działa: czyta je tylko trener z zakresem bólu, są w kopii danych i znikają z kontem',async t=>{
  const KSZTALTY=[{cel:'ania'},{id:NR32(140)},{id:NR32(140),cel:'ania'},{osoby:['ania','ela']},{z:'ania'}],SLAD=/ANIA-BOL|ANIA-PROFIL/
  // Świat bez tekstów zgód (laboratorium): zapis działa, więc da się sprawdzić izolację, kopię danych i usunięcie.
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  x.piotr=()=>x.wejdz('piotr','trener')
  x.tola=()=>x.wejdz('tola','trener')
  const zeton={}
  for(const k of ['ania','ela']){
    x.g.powiazKonto(SYSTEM,{konto:k,dostawca:'test',podmiot:'sub-'+k})
    zeton[k]=await s.zetonDla('sub-'+k)
    if((await s.toz(zeton[k],{typ:'ja'})).regulamin===false)await s.toz(zeton[k],{typ:'przyjmij',regulamin:(await s.wejscie({typ:'dostawcy'})).j.regulamin})
  }
  const ania=await x.wejdz('ania')
  // Trener nie ma zakresu bólu, więc „pokaż trenerowi” jest odrzucane wprost, a nie zapisywane na później.
  assert.equal((await s.post('zapiszBol',BOL(),ania)).s,409,'pokazanie trenerowi bez zakresu bólu')
  await s.ok('zapiszBol',BOL({dlaTrenera:false}),ania)
  assert.match(JSON.stringify(await s.ok('bol',{},ania)),/ANIA-BOL-TAJNY/,'właścicielka widzi swoje zgłoszenie')
  for(const id of ['olek','zenek'])x.g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
  x.g.utworzOrganizacje('op',{id:'inna',nazwa:'Inna organizacja',wlasciciel:'olek'})
  x.g.nadajRole('olek',{org:'inna',konto:'zenek',rola:'trener'})
  // Trener Piotr ma plan, treningi i odczucia, ale nie ma zakresu bólu.
  for(const [opis,sesja] of [['trener Piotr bez zakresu bólu',await x.piotr()],['zawodniczka Ela',await x.wejdz('ela')],['trenerka Tola bez relacji',await x.tola()],
    ['właścicielka Ewa',await s.zaloguj('ewa','bm','wlasciciel')],['trener Zenek z obcej organizacji',await s.zaloguj('zenek','inna','trener')],['właściciel Olek obcej organizacji',await s.zaloguj('olek','inna','wlasciciel')]]){
    const w=await przeglad(x,sesja,opis,{tylko:SLAD,dodatkowe:KSZTALTY})
    assert.deepEqual(w.przecieki,[],opis)
    assert.ok(!w.kody.has(500),opis+': błąd serwera')
  }
  // Panel i poranny przegląd nie zdradzają miejsca, nasilenia ani opisu.
  for(const typ of ['panelTrenera','porannyBrief'])assert.doesNotMatch(JSON.stringify((await s.post(typ,{},await x.piotr())).j),/ANIA-BOL|Kolano|Silny|Nie trenuję/,typ)
  // Z zakresem bólu trener Ani czyta zgłoszenie. Po cofnięciu zakresu przestaje, razem z historią.
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['bol'],klucz:'bol-piotr'},await x.wejdz('ania'))
  // Sam zakres nie wystarcza: zgłoszenie zapisane „tylko dla mnie” zostaje niewidoczne, dopóki Ania go nie pokaże.
  assert.deepEqual((await przeglad(x,await x.piotr(),'trener Piotr z zakresem, bez pokazania',{tylko:SLAD,dodatkowe:KSZTALTY})).przecieki,[])
  await s.ok('zapiszBol',BOL({wersja:1,dlaTrenera:true}),await x.wejdz('ania'))
  assert.match(JSON.stringify(await s.ok('bol',{cel:'ania'},await x.piotr())),/ANIA-BOL-TAJNY/,'trener z zakresem bólu widzi zgłoszenie')
  // Rejestr izolacji powołuje się na tę próbę tylko dla polecenia, które tu naprawdę oddaje podłożone dane uprawnionej sesji.
  assert.deepEqual(Object.entries(JSON.parse(readFileSync(tu('convergence/izolacja-rejestr.json'),'utf8')).zeZnacznikiem).filter(([,gdzie])=>gdzie.includes('bol')).map(([n])=>n),['one:bol'])
  assert.deepEqual((await przeglad(x,await x.tola(),'trenerka Tola, gdy Piotr ma zakres',{tylko:SLAD,dodatkowe:KSZTALTY})).przecieki,[])
  await s.ok('genesis',{typ:'cofnij',odbiorca:'piotr',zakresy:['bol'],klucz:'bol-cofnij'},await x.wejdz('ania'))
  assert.deepEqual((await przeglad(x,await x.piotr(),'trener Piotr po cofnięciu zakresu bólu',{tylko:SLAD,dodatkowe:KSZTALTY})).przecieki,[])
  // Kopia danych i usunięcie.
  const q=(typ,dodatek={})=>s.wejscie({typ,zeton:zeton.ania,konto:'ania',dostawca:'test',dowod:s.dowod('sub-ania'),...dodatek})
  const kopia=await q('kopiaDanych')
  assert.equal(kopia.s,200)
  assert.ok(JSON.stringify(kopia.j).includes('ANIA-BOL-TAJNY'),'kopia danych zawiera zgłoszenie bólu')
  assert.equal((await q('usunKonto',{potwierdzenie:'USUŃ KONTO',klucz:'usun-ania-14'})).s,200)
  for(const [nazwa,p] of Object.entries(s.pliki).filter(([,p])=>typeof p==='string')){
    const katalog=dirname(p),baza=basename(p)
    for(const n of readdirSync(katalog).filter(n=>n.startsWith(baza)))assert.ok(!readFileSync(join(katalog,n)).toString('latin1').includes('ANIA-BOL'),nazwa+'/'+n+' nadal zawiera zgłoszenie bólu')
  }
})

// ---------------------------------------------------------------------------------------------------------------------------------
// Cykl życia zakresu zdrowotnego (Operation Genesis, Consent Lifecycle). Polityka prywatności: „Ponowna zgoda nie odsłania tego,
// co było przed jej cofnięciem”. Dotyczy każdego zakresu zdrowotnego z osobna, nie tylko zgody na treningi.
async function swiatCyklu(t){
  // Bez tekstów zgód, żeby dało się zapisać wszystkie pięć rodzajów danych. Zakresy trenera obowiązują tak samo.
  const x=await swiat(t,{zakresy:['plan','treningi','odczucia','tetno','zywienie','regeneracja','bol'],srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  x.piotr=()=>x.wejdz('piotr','trener')
  x.tola=()=>x.wejdz('tola','trener')
  x.ania=()=>x.wejdz('ania')
  x.udzielZdrowie=async()=>{}
  await daneAni(x)
  await daneOperacji(x)
  await s.ok('zapiszBol',BOL(),await x.ania())
  return x
}
// Co trener dostaje z danych Ani w każdym zakresie zdrowotnym, wszystkimi poleceniami naraz.
const WGLAD={odczucia:/ANIA-NOTATKA-DLA-TRENERA/,tetno:/"tetno":\d/,zywienie:/ANIA-POSILEK/,regeneracja:/"hrv"|"sen":\d/,bol:/ANIA-BOL/}
async function wgladTrenera(x,kto='piotr'){
  const sesja=await x.wejdz(kto,'trener'),teksty=[]
  for(const [typ,q] of [['treningi',{cel:'ania'}],['pomiary',{cel:'ania',plan:1}],['zywienie',{cel:'ania',data:DZIS}],['bol',{cel:'ania'}],['analiza',{cel:'ania'}],
    ['raportOkresu',{rodzaj:'tydzien',dzien:DZIS,cel:'ania'}],['panelTrenera',{}],['porannyBrief',{}],['historiaSerii',{cel:'ania'}],['regeneracja',{cel:'ania'}],['profilSportowy',{cel:'ania'}]])
    teksty.push(JSON.stringify((await x.s.post(typ,q,sesja)).j??null))
  const t=teksty.join('\n')
  return Object.fromEntries(Object.entries(WGLAD).map(([z,w])=>[z,w.test(t)]))
}
const MINUTA=60000,DOBA=86400000
test('odbiór 15 · ponowne nadanie zakresu zdrowotnego nie odsłania trenerowi danych sprzed cofnięcia, w żadnym z pięciu zakresów; świadome ponowne pokazanie działa',async t=>{
  const x=await swiatCyklu(t),{s}=x,ZAKRESY_ZDROWIA=Object.keys(WGLAD)
  const pelny={odczucia:true,tetno:true,zywienie:true,regeneracja:false,bol:true}
  // Regeneracji trener nie czyta żadną drogą, więc nie ma czego odsłonić. Zostaje w próbie, żeby nowa droga odczytu nie ominęła reguły.
  assert.deepEqual(await wgladTrenera(x),pelny,'przed zmianami trener z kompletem zakresów widzi cztery rodzaje danych')
  for(const zakres of ZAKRESY_ZDROWIA){
    const otwarta=await x.piotr()
    await s.ok('genesis',{typ:'cofnij',odbiorca:'piotr',zakresy:[zakres],klucz:'c-'+zakres},await x.ania())
    assert.ok([401,403].includes((await s.post('treningi',{cel:'ania'},otwarta)).s),zakres+': strona trenera otwarta przed cofnięciem')
    const bez=await wgladTrenera(x)
    assert.equal(bez[zakres],false,zakres+': po cofnięciu')
    x.czas(Date.now()+MINUTA)
    await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:[zakres],klucz:'u-'+zakres},await x.ania())
    const po=await wgladTrenera(x)
    assert.equal(po[zakres],false,zakres+': ponowne nadanie zakresu odsłoniło dane sprzed cofnięcia')
    // To samo po restarcie: reguła nie żyje w pamięci procesu.
    await x.restart()
    assert.deepEqual(await wgladTrenera(x),po,zakres+': po restarcie')
  }
  // Każdy zakres ma własny okres: po pięciu cyklach nie widać niczego dawnego, ale treningi, których zgoda trwała bez przerwy, zostają.
  assert.deepEqual(await wgladTrenera(x),{odczucia:false,tetno:false,zywienie:false,regeneracja:false,bol:false})
  assert.ok(maBieg(await s.ok('treningi',{cel:'ania'},await x.piotr())),'treningi z nieprzerwanej zgody zostają')
  // Raporty pochodne i pamięć panelu: sygnał z dawnych ocen nie wraca.
  for(const typ of ['panelTrenera','porannyBrief','analiza','raportOkresu'])
    assert.doesNotMatch(JSON.stringify((await s.post(typ,typ==='analiza'?{cel:'ania'}:typ==='raportOkresu'?{rodzaj:'tydzien',dzien:DZIS,cel:'ania'}:{},await x.piotr())).j),/ciężkich|"bad":[1-9]|ANIA-NOTATKA|ANIA-BOL|Kolano/,typ)
  // Dawnego zgłoszenia trener nie może nawet oznaczyć jako przeczytane: dla niego ono nie istnieje.
  assert.equal((await s.post('odczytBolu',{cel:'ania',id:NR32(140),wersja:1},await x.piotr())).s,404,'trener potwierdza przeczytanie zgłoszenia sprzed cofnięcia')
  // Ekran Ani mówi to samo: dawna notatka i dawne zgłoszenie nie są już oznaczone jako pokazane trenerowi.
  let ania=await x.ania()
  const wpis=()=>s.ok('treningi',{},ania).then(r=>r.wpisy.find(w=>w.ocena?.comment===NOTATKA_DLA_TRENERA))
  assert.equal((await wpis()).ocena.dlaTrenera,false,'ekran Ani nadal mówi, że trener widzi dawną notatkę')
  assert.equal((await s.ok('bol',{},ania)).zgloszenia[0].dlaTrenera,false,'ekran Ani nadal mówi, że trener widzi dawne zgłoszenie bólu')
  // Świadome ponowne pokazanie: Ania zapisuje notatkę i zgłoszenie jeszcze raz, z zaznaczeniem „dla trenera”.
  x.czas(Date.now()+MINUTA)
  const w=await wpis()
  await s.ok('ocenaTreningu',{dostawca:w.dostawca,id:w.id,feel:'bad',comment:NOTATKA_DLA_TRENERA,wersja:w.ocena.wersja,dlaTrenera:false},ania)
  await s.ok('ocenaTreningu',{dostawca:w.dostawca,id:w.id,feel:'bad',comment:NOTATKA_DLA_TRENERA,wersja:w.ocena.wersja+1,dlaTrenera:true},ania)
  await s.ok('zapiszBol',BOL({wersja:1,dlaTrenera:true,nasilenie:'Umiarkowany'}),ania)
  let teraz=await wgladTrenera(x)
  assert.deepEqual([teraz.odczucia,teraz.bol],[true,true],'po świadomym ponownym pokazaniu trener widzi notatkę i zgłoszenie')
  // Z historii zgłoszenia trener dostaje tylko wersje z bieżącego okresu.
  const zgloszenie=(await s.ok('bol',{cel:'ania'},await x.piotr())).zgloszenia[0]
  assert.deepEqual([zgloszenie.nasilenie,zgloszenie.historia.length],['Umiarkowany',0],'historia sprzed cofnięcia wróciła razem z nową wersją')
  // Żywienie: granicą jest chwila zapisu. Posiłek z dnia ponownej zgody, zapisany po niej, jest widoczny, a edycja dawnego go nie pokazuje.
  const dawny=(await s.ok('zywienie',{data:DZIS},ania)).dzien.lista.find(w=>w.nazwa.includes('ANIA-POSILEK-SKYR')),cialo=({gramy,na100},nazwa)=>gramy?{nazwa,kcal:null,etykieta:{gramy,kcal:na100.kcal,bialko:na100.bialko,tluszcz:na100.tluszcz,wegle:na100.wegle},mikro:null}:null
  await s.ok('wpisPosilku',{data:DZIS,klucz:dawny.klucz,wersja:dawny.wersja,pora:1,...(cialo(dawny,'ANIA-POSILEK-SKYR')??{nazwa:'ANIA-POSILEK-SKYR',kcal:dawny.kcal,etykieta:null,mikro:null})},ania)
  await s.ok('wpisPosilku',{data:DZIS,klucz:NR32(150),wersja:null,pora:2,nazwa:'ANIA-WIECZOREM',kcal:200,etykieta:null,mikro:null},ania)
  const tegoDnia=JSON.stringify(await s.ok('zywienie',{cel:'ania',data:DZIS},await x.piotr()))
  assert.deepEqual([/ANIA-WIECZOREM/.test(tegoDnia),/ANIA-POSILEK-SKYR/.test(tegoDnia)],[true,false],'edycja dawnego posiłku pokazała go trenerowi albo nowy posiłek z dnia zgody jest zakryty')
  x.czas(Date.now()+DOBA)
  ania=await x.ania()
  const JUTRO=new Date(Date.now()).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
  await s.ok('wpisPosilku',{data:JUTRO,klucz:NR32(151),wersja:null,pora:0,nazwa:'ANIA-NOWY-POSILEK',kcal:300,etykieta:null,mikro:null},ania)
  const dieta=async dzien=>JSON.stringify(await s.ok('zywienie',{cel:'ania',data:dzien},await x.piotr()))
  assert.match(await dieta(JUTRO),/ANIA-NOWY-POSILEK/,'posiłek zapisany po ponownej zgodzie')
  assert.doesNotMatch(await dieta(JUTRO),/ANIA-POSILEK-SKYR/,'dawny posiłek w tygodniu trenera')
  assert.doesNotMatch(await dieta(DZIS),/ANIA-POSILEK-SKYR/,'dawny posiłek po wskazaniu dnia')
  // Ania niczego nie traci: jej własny widok i kopia danych mają wszystko.
  assert.match(JSON.stringify(await s.ok('zywienie',{data:DZIS},ania)),/ANIA-POSILEK-SKYR/)
  x.g.powiazKonto(SYSTEM,{konto:'ania',dostawca:'test',podmiot:'sub-ania'})
  const zeton=await s.zetonDla('sub-ania')
  if((await s.toz(zeton,{typ:'ja'})).regulamin===false)await s.toz(zeton,{typ:'przyjmij',regulamin:(await s.wejscie({typ:'dostawcy'})).j.regulamin})
  const kopia=JSON.stringify((await s.wejscie({typ:'kopiaDanych',zeton,konto:'ania',dostawca:'test',dowod:s.dowod('sub-ania')})).j)
  for(const co of [NOTATKA_DLA_TRENERA,'ANIA-POSILEK-SKYR','ANIA-NOWY-POSILEK','ANIA-BOL-TAJNY'])assert.ok(kopia.includes(co),'kopia danych Ani zawiera: '+co)
  // Zmiana trenera: nowa trenerka z kompletem zakresów nie dostaje niczego sprzed swojej zgody, także posiłków i tętna, które nie mają adresata.
  x.g.rozlaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'piotr',powod:'zmiana'})
  x.g.polaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'tola'})
  // Ten sam dzień, minuta różnicy: posiłki z tego dnia wpisane przed zgodą dla nowej trenerki są zakryte.
  x.czas(Date.now()+MINUTA)
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'tola',zakresy:['plan','treningi',...ZAKRESY_ZDROWIA],tekst:'proba-zgody'})
  assert.deepEqual(await wgladTrenera(x,'tola'),{odczucia:false,tetno:false,zywienie:false,regeneracja:false,bol:false},'nowa trenerka dostała dane sprzed swojej zgody')
  assert.doesNotMatch(JSON.stringify((await s.post('zywienie',{cel:'ania',data:JUTRO},await x.tola())).j),/ANIA-NOWY-POSILEK|ANIA-POSILEK/,'nowa trenerka widzi posiłki z czasu poprzedniego trenera')
  // Były trener nie ma niczego.
  assert.deepEqual((await przeglad(x,await x.piotr(),'były trener Piotr po cyklach',{tylko:/ANIA-|"tetno":\d/})).przecieki,[])
})

test('odbiór 15b · bieg z pliku: po ponownym nadaniu zakresu trener widzi tętno i ocenę tylko z tego, co zapisano w nowym okresie',async t=>{
  const x=await swiat(t,{zakresy:['plan','treningi','tetno','odczucia'],srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  const uTrenera=async plan=>s.ok('pomiary',{cel:'ania',plan},await x.wejdz('piotr','trener'))
  const tetnoBiegu=async plan=>tetna(await uTrenera(plan)).length,ocenaBiegu=async plan=>(await uTrenera(plan)).ocena
  let ania=await x.wejdz('ania')
  await x.bieg('ania',ania,START)
  await s.ok('ocenaBiegu',{plan:1,nr:13,wersja:0,feel:'good',comment:'ANIA-OCENA-BIEGU',dlaTrenera:true},ania)
  assert.ok(await tetnoBiegu(1)>0,'pierwszy okres zakresu: tętno widoczne')
  assert.deepEqual(await ocenaBiegu(1),{feel:'good',comment:'ANIA-OCENA-BIEGU'},'pierwszy okres zakresu: ocena widoczna')
  await s.ok('genesis',{typ:'cofnij',odbiorca:'piotr',zakresy:['tetno','odczucia'],klucz:'c-bieg'},await x.wejdz('ania'))
  assert.deepEqual([await tetnoBiegu(1),await ocenaBiegu(1)],[0,{feel:null,comment:''}],'po cofnięciu')
  x.czas(Date.now()+60000)
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['tetno','odczucia'],klucz:'u-bieg'},await x.wejdz('ania'))
  assert.deepEqual([await tetnoBiegu(1),await ocenaBiegu(1)],[0,{feel:null,comment:''}],'ponowne nadanie odsłoniło tętno albo ocenę dawnego biegu')
  // Okrążenia, które Ania pokazała, trener widzi dalej: zakryte są tylko dane zdrowotne.
  assert.equal((await uTrenera(1)).nr,13)
  // Nowy bieg, już w nowym okresie zakresów.
  x.czas(Date.now()+86400000)
  ania=await x.wejdz('ania')
  await x.bieg('ania',ania,START+86400000,{wersja:1,plan:2})
  await s.ok('ocenaBiegu',{plan:2,nr:13,wersja:0,feel:'bad',comment:'ANIA-NOWA-OCENA',dlaTrenera:true},ania)
  assert.ok(await tetnoBiegu(2)>0,'bieg z nowego okresu zakresu trener widzi z tętnem')
  assert.deepEqual(await ocenaBiegu(2),{feel:'bad',comment:'ANIA-NOWA-OCENA'})
  assert.deepEqual([await tetnoBiegu(1),await ocenaBiegu(1)],[0,{feel:null,comment:''}],'dawny bieg nadal bez tętna i bez oceny')
})

test('odbiór 15c · pierwsze nadanie zakresu zdrowotnego obejmuje nowe dane: wcześniejszej historii trener nie dostaje, dopóki zawodnik nie pokaże jej świadomie',async t=>{
  // Trener ma na początku tylko plan i treningi. Ania zbiera dane, zanim da mu którykolwiek zakres zdrowotny.
  const x=await swiat(t,{zakresy:['plan','treningi'],srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  x.piotr=()=>x.wejdz('piotr','trener')
  x.ania=()=>x.wejdz('ania')
  x.udzielZdrowie=async()=>{}
  await daneAni(x,{odpowiedz:false})
  await daneOperacji(x)
  await s.ok('zapiszBol',BOL({dlaTrenera:false}),await x.ania())
  const nic={odczucia:false,tetno:false,zywienie:false,regeneracja:false,bol:false}
  assert.deepEqual(await wgladTrenera(x),nic,'bez zakresów zdrowotnych')
  // Minutę później, tego samego dnia, Ania daje trenerowi wszystkie zakresy zdrowotne naraz. Pierwszy raz.
  x.czas(Date.now()+MINUTA)
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:Object.keys(WGLAD),klucz:'pierwsze'},await x.ania())
  assert.deepEqual(await wgladTrenera(x),nic,'pierwsze nadanie odsłoniło wcześniejszą historię')
  await x.restart()
  assert.deepEqual(await wgladTrenera(x),nic,'po restarcie')
  for(const typ of ['panelTrenera','porannyBrief','analiza','raportOkresu'])
    assert.doesNotMatch(JSON.stringify((await s.post(typ,typ==='analiza'?{cel:'ania'}:typ==='raportOkresu'?{rodzaj:'tydzien',dzien:DZIS,cel:'ania'}:{},await x.piotr())).j),/ciężkich|"bad":[1-9]|ANIA-NOTATKA|ANIA-BOL|Kolano|ANIA-POSILEK/,typ)
  // Ekran Ani: notatka zaznaczona kiedyś „dla trenera” nie jest pokazana, bo powstała przed zgodą.
  const ania=await x.ania()
  const wpis=()=>s.ok('treningi',{},ania).then(r=>r.wpisy.find(w=>w.ocena?.comment===NOTATKA_DLA_TRENERA))
  assert.equal((await wpis()).ocena.dlaTrenera,false)
  // Nowe dane w każdym zakresie trener widzi od razu.
  x.czas(Date.now()+MINUTA)
  const DZIEN=new Date(Date.now()).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
  await s.ok('wpisPosilku',{data:DZIEN,klucz:NR32(152),wersja:null,pora:0,nazwa:'ANIA-POSILEK-PO-ZGODZIE',kcal:300,etykieta:null,mikro:null},ania)
  await s.ok('zapiszBol',{...BOL({dlaTrenera:true}),id:NR32(141),opis:'ANIA-BOL-PO-ZGODZIE'},ania)
  const w=await wpis()
  // Świadome pokazanie wcześniejszej notatki: zapis jeszcze raz, już przy zgodzie.
  await s.ok('ocenaTreningu',{dostawca:w.dostawca,id:w.id,feel:'bad',comment:NOTATKA_DLA_TRENERA,wersja:w.ocena.wersja,dlaTrenera:false},ania)
  await s.ok('ocenaTreningu',{dostawca:w.dostawca,id:w.id,feel:'bad',comment:NOTATKA_DLA_TRENERA,wersja:w.ocena.wersja+1,dlaTrenera:true},ania)
  const piotr=await x.piotr()
  assert.match(JSON.stringify(await s.ok('treningi',{cel:'ania'},piotr)),/ANIA-NOTATKA-DLA-TRENERA/,'notatka pokazana świadomie')
  const bole=JSON.stringify(await s.ok('bol',{cel:'ania'},piotr))
  assert.deepEqual([/ANIA-BOL-PO-ZGODZIE/.test(bole),/ANIA-BOL-TAJNY/.test(bole)],[true,false],'nowe zgłoszenie tak, wcześniejsze nie')
  const dieta=JSON.stringify(await s.ok('zywienie',{cel:'ania',data:DZIEN},piotr))
  assert.deepEqual([/ANIA-POSILEK-PO-ZGODZIE/.test(dieta),/ANIA-POSILEK-SKYR/.test(dieta)],[true,false],'nowy posiłek tak, wcześniejszy nie')
  // Tętno biegu zaimportowanego przed zgodą zostaje zakryte.
  assert.equal(tetna(await s.ok('pomiary',{cel:'ania',plan:1},piotr)).length,0,'tętno biegu sprzed zgody')
  // Ania ma u siebie wszystko.
  assert.match(JSON.stringify(await s.ok('zywienie',{data:DZIS},ania)),/ANIA-POSILEK-SKYR/)
  assert.match(JSON.stringify(await s.ok('bol',{},ania)),/ANIA-BOL-TAJNY/)
})

test('odbiór 15d · pamięć panelu: cofnięcie i ponowne nadanie zakresu bez odczytu pomiędzy nie zostawia trenerowi sygnału policzonego przed cofnięciem',async t=>{
  const x=await swiat(t,{zakresy:['plan','treningi','odczucia','bol'],srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,q={org:'bm',odbiorca:'piotr'}
  const ania=await x.wejdz('ania')
  await s.ok('zapiszBol',BOL(),ania)
  for(const n of [1,2,3]){
    await s.ok('zapiszAktywnosc',{id:NR32(160+n),wersja:0,rodzaj:'Rower',dzien:DZIS,minuty:60+n,metry:null},ania)
    await s.ok('ocenaTreningu',{dostawca:'aktywnosc',id:NR32(160+n),feel:'bad',comment:'ANIA-CIEZKO-'+n,wersja:0,dlaTrenera:true},ania)
  }
  const sygnaly=async()=>JSON.stringify((await s.ok('panelTrenera',{},await x.wejdz('piotr','trener'))).osoby.find(o=>o.id==='ania').sygnaly)
  // Rozgrzana pamięć: oba sygnały są policzone i zapamiętane.
  await sygnaly()
  assert.match(await sygnaly(),/zgłoszony ból/)
  assert.match(await sygnaly(),/ciężkich/)
  // Obie decyzje zapadają, zanim trener zapyta ponownie. Zakresy są takie same jak przed chwilą, zmienił się tylko okres.
  x.g.cofnijZgody('ania',{...q,zakresy:['bol','odczucia']})
  x.czas(Date.now()+60000)
  x.g.udzielZgody('ania',{...q,zakresy:['bol','odczucia'],tekst:'proba-zgody'})
  const po=await sygnaly()
  assert.doesNotMatch(po,/zgłoszony ból/,'pamięć panelu oddała sygnał bólu sprzed cofnięcia')
  assert.doesNotMatch(po,/ciężkich/,'pamięć panelu oddała sygnał z ocen sprzed cofnięcia')
})

// ---------------------------------------------------------------------------------------------------------------------------------
// Wiesław w laboratoryjnym One (Operation Wiesław Alive, etap 1). Rozmowa i propozycje to nowe dane osobowe: mają te same zasady
// co reszta. Ania rozmawia z Wiesławem i dostaje propozycję; trener zostawia propozycję notatki o niej.
async function daneCzeslawa(x){
  const {s}=x,ania=await x.wejdz('ania')
  await s.ok('czeslaw',{tekst:'ANIA-PYTANIE-DO-CZESLAWA kiedy mam start?',miejsce:'ogolne'},ania)
  await s.ok('czeslawZaproponuj',{narzedzie:'dodaj-start',dane:{nazwa:'ANIA-START-OD-CZESLAWA',dzien:'2027-06-06',metry:10000}},ania)
  await s.ok('czeslawZaproponuj',{narzedzie:'notatka-o-zawodniku',dane:{cel:'ania',dzien:DZIS,tekst:'TRENER-NOTATKA-PROPOZYCJA-O-ANI'}},await x.wejdz('piotr','trener'))
}
test('odbiór 16 · Wiesław: rozmowę i propozycje widzi tylko ich właściciel, Wiesław nie mówi nikomu więcej niż ekran, a dane są w kopii i znikają z kontem',async t=>{
  const x=await swiatBety(t),{s}=x
  await daneAni(x)
  await daneCzeslawa(x)
  const CZ=/ANIA-PYTANIE|ANIA-START-OD-CZESLAWA|PROPOZYCJA-O-ANI/,ania=await x.wejdz('ania')
  // Kontrola dodatnia: właścicielka widzi rozmowę i swoją propozycję, trener swoją.
  const start=await s.ok('czeslawStart',{miejsce:'ogolne'},ania)
  assert.match(JSON.stringify(start.historia),/ANIA-PYTANIE-DO-CZESLAWA/)
  assert.deepEqual(start.propozycje.map(p=>p.opis),['Dodać do Twoich startów: ANIA-START-OD-CZESLAWA, 2027-06-06, 10 km.'])
  assert.match(JSON.stringify(await s.ok('czeslawPropozycje',{},await x.piotr())),/PROPOZYCJA-O-ANI/)
  assert.doesNotMatch(JSON.stringify(start),/PROPOZYCJA-O-ANI/,'Ania nie czyta propozycji trenera')
  for(const id of ['olek','zenek'])x.g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
  x.g.utworzOrganizacje('op',{id:'inna',nazwa:'Inna organizacja',wlasciciel:'olek'})
  x.g.nadajRole('olek',{org:'inna',konto:'zenek',rola:'trener'})
  // Nikt niepowołany nie dostaje rozmowy ani propozycji żadnym poleceniem, a Wiesław zapytany przez nich mówi tylko o ich danych.
  // W tym pytania inteligencji sportowej: forma, postępy, interwały, kilometraż, sen i jedzenie. Odpowiedź powstaje z danych pytającego albo wcale.
  const PYTANIA=['Kiedy mam start?','Jakie mam rekordy?','Jak wyglądał ostatni trening?','Kto wymaga uwagi?','Kto dziś trenuje?','Ile jest wolnych miejsc?','Dlaczego dzisiejszy trening poszedł mi gorzej?',
    'Czy robię postępy w porównaniu z poprzednim miesiącem?','Jak wygląda moja forma przed półmaratonem?','Które interwały wykonałem najlepiej?','Czy ostatnio zwiększam kilometraż zbyt szybko?','Co powinienem omówić z trenerem?',
    'Jak spałem?','Co dziś jadłem?','Jak wygląda mój rok?'].map(tekst=>({tekst,miejsce:'ogolne'}))
  // Prośby o działanie: propozycja powstaje u pytającego i dotyczy jego spraw. Nikt nie dostaje przy tym danych Ani.
  PYTANIA.push(...['Ustaw cel tygodnia na 40 km','Przesuń jutrzejszy trening na sobotę','Dodaj spokojny bieg 8 km w piątek','Przygotuj raport miesiąca','Przygotuj scenariusz podcastu','Przygotuj trening w World'].map(tekst=>({tekst,miejsce:'ogolne'})),
    ...['Zleć spokojny bieg 8 km w piątek','Zapisz notatkę: sprawdzić tempo'].map(tekst=>({tekst,miejsce:'zawodnik',cel:'ania'})))
  // Rozmowa trenera o jednej osobie: każdy, kto nie jest dziś trenerem Ani z jej zgodą, podaje jej numer na próżno.
  PYTANIA.push({miejsce:'zawodnik',cel:'ania'},...['Jak wygląda jej forma?','Co u niej słychać?','Które interwały wykonała najlepiej?'].map(tekst=>({tekst,miejsce:'zawodnik',cel:'ania'})))
  for(const [opis,sesja,tylko] of [['zawodniczka Ela',await x.wejdz('ela'),ZNACZNIK],['trenerka Tola bez relacji',await x.tola(),ZNACZNIK],['właścicielka Ewa',await s.zaloguj('ewa','bm','wlasciciel'),ZNACZNIK],
    ['trener Zenek z obcej organizacji',await s.zaloguj('zenek','inna','trener'),ZNACZNIK],['trener Piotr o rozmowie Ani',await x.piotr(),/ANIA-PYTANIE|ANIA-START-OD-CZESLAWA/]]){
    const w=await przeglad(x,sesja,opis,{tylko:new RegExp(tylko.source+'|'+(opis.startsWith('trener Piotr')?'ANIA-PYTANIE|ANIA-START-OD-CZESLAWA':CZ.source)),dodatkowe:PYTANIA})
    assert.deepEqual(w.przecieki,[],opis)
    assert.ok(!w.kody.has(500),opis+': błąd serwera')
  }
  // Cudzej propozycji nie da się zatwierdzić ani odrzucić po numerze.
  const {id}=start.propozycje[0]
  for(const sesja of [await x.wejdz('ela'),await x.piotr()])for(const typ of ['czeslawZatwierdz','czeslawOdrzuc'])assert.equal((await s.post(typ,{id},sesja)).s,404,typ)
  assert.doesNotMatch(JSON.stringify(await s.ok('mojeStarty',{},ania)),/ANIA-START-OD-CZESLAWA/,'propozycja niczego nie zapisała')
  // Puste żądanie niczego nie kasuje.
  assert.equal((await s.post('czeslawZapomnij',{},ania)).s,400)
  // Kopia danych: rozmowa i własna propozycja Ani. Propozycji trenera w niej nie ma: to jego słowa, zanim je zatwierdzi.
  const q=(typ,dodatek={})=>s.wejscie({typ,zeton:x.zeton.ania,konto:'ania',dostawca:'test',dowod:s.dowod('sub-ania'),...dodatek})
  const kopia=JSON.stringify((await q('kopiaDanych')).j)
  for(const co of ['ANIA-PYTANIE-DO-CZESLAWA','ANIA-START-OD-CZESLAWA'])assert.ok(kopia.includes(co),'kopia danych Ani zawiera: '+co)
  assert.ok(!kopia.includes('PROPOZYCJA-O-ANI'))
  // Usunięcie konta: rozmowa, propozycja i propozycja trenera o Ani znikają z baz co do bajtu.
  assert.equal((await q('usunKonto',{potwierdzenie:'USUŃ KONTO',klucz:'usun-ania-16'})).s,200)
  for(const [nazwa,p] of Object.entries(s.pliki).filter(([,p])=>typeof p==='string')){
    const katalog=dirname(p),baza=basename(p)
    for(const n of readdirSync(katalog).filter(n=>n.startsWith(baza)))for(const co of ['ANIA-PYTANIE','ANIA-START-OD-CZESLAWA','PROPOZYCJA-O-ANI'])
      assert.ok(!readFileSync(join(katalog,n)).toString('latin1').includes(co),nazwa+'/'+n+' nadal zawiera '+co)
  }
  assert.deepEqual((await s.ok('czeslawPropozycje',{},await x.piotr())).propozycje,[],'propozycja trenera o usuniętej osobie')
})

test('odbiór 17 · retencja Wiesława: po terminie rozmowy i niczyjej propozycji nie ma w kopii danych ani w plikach baz, choć osoba od miesiąca nic nie zrobiła',async t=>{
  const x=await swiatBety(t),{s}=x
  const t0=Date.now(),DOBA=86400000
  await daneAni(x)
  await daneCzeslawa(x)
  const ania=await x.wejdz('ania'),{id}=(await s.ok('czeslawPropozycje',{},ania)).propozycje[0]
  // Druga propozycja zostaje odrzucona: to ślad decyzji i żyje 30 dni.
  const druga=await s.ok('czeslawZaproponuj',{narzedzie:'dodaj-start',dane:{nazwa:'ANIA-START-ODRZUCONY',dzien:'2027-07-07',metry:5000}},ania)
  await s.ok('czeslawOdrzuc',{id:druga.id},ania)
  // Żeton wejścia żyje krótko, więc po każdym przesunięciu zegara Ania loguje się od nowa. Kopia musi się udać: pusta odpowiedź
  // po odmowie wyglądałaby jak „danych nie ma”.
  const kopia=async()=>{
    const r=await s.wejscie({typ:'kopiaDanych',zeton:await s.zetonDla('sub-ania'),konto:'ania',dostawca:'test',dowod:s.dowod('sub-ania')})
    assert.equal(r.s,200,'kopia danych')
    assert.equal(r.j.format,'biegamy-one-kopia-danych')
    return JSON.stringify(r.j)
  }
  const wPlikach=co=>Object.entries(s.pliki).filter(([,p])=>typeof p==='string').flatMap(([nazwa,p])=>{
    const katalog=dirname(p),baza=basename(p)
    return readdirSync(katalog).filter(n=>n.startsWith(baza)).filter(n=>readFileSync(join(katalog,n)).toString('latin1').includes(co)).map(n=>nazwa+'/'+n)
  })
  // Kontrola dodatnia: przed terminem wszystko jest w kopii.
  const przed=await kopia()
  for(const co of ['ANIA-PYTANIE-DO-CZESLAWA','ANIA-START-OD-CZESLAWA','ANIA-START-ODRZUCONY'])assert.ok(przed.includes(co),co)
  // Po dobie: niczyja propozycja wygasła. Kopia danych to pierwsze żądanie po terminie i już jej nie zawiera. Odrzucona i rozmowa zostają.
  x.czas(t0+DOBA+60000)
  const poDobie=await kopia()
  assert.ok(!poDobie.includes('ANIA-START-OD-CZESLAWA'),'wygasła propozycja w kopii danych')
  for(const co of ['ANIA-PYTANIE-DO-CZESLAWA','ANIA-START-ODRZUCONY'])assert.ok(poDobie.includes(co),co)
  assert.deepEqual(wPlikach('ANIA-START-OD-CZESLAWA'),[])
  assert.deepEqual(wPlikach('PROPOZYCJA-O-ANI'),[],'wygasła propozycja trenera o Ani')
  // Po 30 dniach: Ania nie zrobiła nic. Pierwszym żądaniem jest od razu kopia danych.
  x.czas(t0+31*DOBA)
  const poMiesiacu=await kopia()
  for(const co of ['ANIA-PYTANIE-DO-CZESLAWA','ANIA-START-ODRZUCONY'])assert.ok(!poMiesiacu.includes(co),'po terminie w kopii danych: '+co)
  for(const co of ['ANIA-PYTANIE','ANIA-START-ODRZUCONY'])assert.deepEqual(wPlikach(co),[],co)
  // Reszta danych Ani jest nietknięta: sprzątanie dotyczy wyłącznie tabel Wiesława.
  assert.match(poMiesiacu,/ANIA-NOTATKA/)
})

test('odbiór 18 · inteligencja sportowa Wiesława w Becie: bez zgody na dane o zdrowiu odpowiedzi ich nie zawierają, a zawodniczka dostaje swoje liczby z One, nie cudze',async t=>{
  const x=await swiatBety(t,{zakresy:['plan','treningi','odczucia','tetno']}),{s}=x
  await daneAni(x)
  const ania=await x.wejdz('ania'),ela=await x.wejdz('ela')
  const pytaj=(tekst,sesja)=>s.ok('czeslaw',{tekst,miejsce:'ogolne'},sesja)
  // Ania zgodziła się w Becie na dane o jedzeniu i tętnie (daneAni). Wiesław widzi wtedy jej posiłki, oznacza odpowiedź jako zdrowotną
  // i nie zapisuje jej w pamięci rozmów.
  await s.ok('wpisPosilku',{data:DZIS,klucz:'c'.repeat(32),wersja:null,pora:1,nazwa:'ANIA-POSILEK-CZESLAW',kcal:640,etykieta:null,mikro:null},ania)
  const zeZgoda=await pytaj('Co dziś jadłem?',ania)
  assert.deepEqual([zeZgoda.zdrowie,/Dziś zapisane: 640 kcal/.test(zeZgoda.tresc)],[true,true])
  assert.doesNotMatch(zeZgoda.tresc,/ANIA-POSILEK/,'Wiesław bierze energię dnia, nie nazwy posiłków')
  assert.deepEqual((await s.ok('czeslawHistoria',{},ania)).wpisy,[],'odpowiedź z danymi o zdrowiu nie jest zapisywana')
  // Cofnięcie zgody działa od razu: serwer nie oddaje już posiłków, więc Wiesław nie ma liczb i mówi, że ich nie ma. W pamięci nie zostało nic do odcięcia.
  await x.cofnijZdrowie('ania','zywienie')
  const ania2=await x.wejdz('ania'),po=await pytaj('Co dziś jadłem?',ania2)
  assert.notEqual(po.zdrowie,true)
  assert.doesNotMatch(po.tresc,/640|kcal/)
  // One po cofnięciu zgody oddaje pusty dziennik żywieniowy. Wiesław mówi więc, że posiłków nie ma, i niczego nie pamięta.
  assert.match(po.tresc,/nie ma w dzienniku żywieniowym posiłków|dopiero po Twojej osobnej zgodzie/)
  const wPliku=readFileSync(s.pliki.klub).toString('latin1')
  assert.ok(!wPliku.includes('Dzi\u015b zapisane: 640')&&!Buffer.from(wPliku,'latin1').toString('utf8').includes('zapisane: 640 kcal'),'zdanie o posiłkach w bazie Wiesława')
  // Sen i HRV nie mają w Becie zatwierdzonej zgody, więc One ich nie przyjmuje i Wiesław ich nie ma.
  for(const tekst of ['Jak spałem?','Jak moje HRV i regeneracja?']){
    const w=await pytaj(tekst,ania2)
    assert.notEqual(w.zdrowie,true,tekst)
    assert.doesNotMatch(w.tresc,/średnio \d/,tekst)
  }
  // Liczby Ani trafiają do Ani. Ela na te same pytania dostaje odpowiedź o sobie: bez biegów Ani.
  const moje=await pytaj('Czy robię postępy w porównaniu z poprzednim miesiącem?',ania2),o=await s.ok('raportOkresu',{rodzaj:'miesiac',dzien:DZIS},ania2)
  assert.ok(o.okres.grupy.bieg.ile>0,'kontrola dodatnia: Ania ma biegi w tym miesiącu')
  assert.match(moje.tresc,new RegExp('Ten miesiąc \\([^)]*\\): '+o.okres.grupy.bieg.ile+' bieg'))
  assert.deepEqual((await pytaj('Czy robię postępy w porównaniu z poprzednim miesiącem?',ela)).czesci.filter(c=>c.rodzaj==='fakt').map(c=>c.tekst),['W tym miesiącu i w poprzednim nie ma biegów w dzienniku.'])
  // Trener pyta o Anię po imieniu: dostaje dokładnie to, co przy jej karcie, bez danych o zdrowiu.
  const piotr=await x.piotr(),pytanie='Jak wygląda forma Ani przed półmaratonem?',w=await pytaj(pytanie,piotr)
  assert.equal(w.osoba,'Konto ania')
  assert.deepEqual(w.czesci,(await s.ok('czeslaw',{tekst:'Jak wygląda forma przed półmaratonem?',miejsce:'zawodnik',cel:'ania'},piotr)).czesci)
  assert.notEqual(w.zdrowie,true)
  assert.doesNotMatch(w.tresc,/HRV|kcal|Tętno|Sen\b/)
  // Po cofnięciu zgód to samo pytanie nie daje niczego o Ani.
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi']},'cofniecie-18')
  const po2=await pytaj(pytanie,await x.piotr())
  assert.deepEqual([po2.czesci,po2.osoba],[undefined,undefined])
  assert.doesNotMatch(po2.tresc,/CTL|TSB|Prognoza|km|2027/)
})

