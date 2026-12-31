// KOP-01 i RC XXXVI: cały katalog baz wraca ze starszego obrazu, bez oficjalnego odtwarzania. Decyzje osób, zmiana trenera i alarmy idą dalej tam, gdzie były.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {cpSync,existsSync,mkdirSync,mkdtempSync,readdirSync,renameSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {swiat,wyjasnij} from './convergence/swiat-fit.mjs'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {obokDanych,PAMIEC_SWIADKA} from './swiadek.mjs'

const katalog=t=>{const k=mkdtempSync(join(tmpdir(),'swiadek-'));t.after(()=>rmSync(k,{recursive:true,force:true}));mkdirSync(join(k,'dane'));return k}
const DZIS='2026-07-06',BOL='Mam silny ból w klatce piersiowej',PLAN='Co mam dziś w planie?',ZAKRESY=['plan','treningi','odczucia','bol']
const opcje=dir=>({teraz:Date.parse(DZIS+'T16:00Z'),zakresy:ZAKRESY,srodowisko:{beta:'Zamknięta Beta',katalogProby:dir}})
const czat=(x,s,tekst)=>x.s.ok('czeslaw',{miejsce:'ogolne',tekst},s)
const plan=(x,trener,cel='ania')=>x.s.post('tydzienPlanu',{cel,od:DZIS},trener)

test('cofnięty cały katalog danych: zgody, zmiana trenera, nowy alarm i zamknięty alarm zostają takie, jak przed cofnięciem',async t=>{
  const k=katalog(t),dane=join(k,'dane'),obraz=join(k,'obraz')
  const x=await swiat(t,opcje(dane)),{s}=x
  const trener=await x.wejdz('piotr','trener')
  for(const cel of ['ania','ela'])await s.ok('zlecBieg',{cel,id:null,data:DZIS,typ:'Interwały',metry:6200,wersja:0},trener)
  await czat(x,await x.wejdz('ania'),BOL)
  await s.stop()
  cpSync(dane,obraz,{recursive:true})
  x.g=await s.start(x.zasiej)
  // Po obrazie: Ania zamyka swój alarm, Ela zgłasza nowy, Ela cofa zgody, a Ania przechodzi do Toli.
  await wyjasnij(s,await x.wejdz('ania'))
  await czat(x,await x.wejdz('ela'),BOL)
  x.g.cofnijZgody('ela',{org:'bm',odbiorca:'piotr',zakresy:ZAKRESY})
  x.g.zmienTrenera('ewa',{org:'bm',zawodnik:'ania',z:'piotr',na:'tola'})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'tola',zakresy:ZAKRESY,tekst:'proba-zgody'})
  const stan=async()=>({ania:(await s.ok('czeslawStart',{miejsce:'ogolne'},await x.wejdz('ania'))).wyjasnienie?.nr.split('-')[0]??null,ela:(await s.ok('czeslawStart',{miejsce:'ogolne'},await x.wejdz('ela'))).wyjasnienie?.nr.split('-')[0]??null,
    piotr:[(await plan(x,await x.wejdz('piotr','trener'))).s,(await plan(x,await x.wejdz('piotr','trener'),'ela')).s],tola:(await plan(x,await x.wejdz('tola','trener'))).s,
    planEli:/Interwały/.test((await czat(x,await x.wejdz('ela'),PLAN)).tresc),planAni:/Interwały/.test((await czat(x,await x.wejdz('ania'),PLAN)).tresc)})
  const przed=await stan(),dziennik=x.g.stan()
  assert.deepEqual(przed,{ania:null,ela:'112',piotr:[403,403],tola:200,planEli:false,planAni:false})
  await s.stop()
  rmSync(dane,{recursive:true})
  cpSync(obraz,dane,{recursive:true})
  x.g=await s.start(x.zasiej)
  assert.ok(x.g.swiadek.przywrocone>0)
  assert.deepEqual(x.g.stan(),dziennik,'ten sam łańcuch, wpis po wpisie')
  assert.equal(x.g.sprawdz().ok,true)
  x.g.odtworz()
  assert.deepEqual(await stan(),przed)
  // Kontrpróba: ten sam obraz bez świadka pokazuje stan sprzed zmian, czyli błąd z 1.4.6.
  const g=genesis(join(obraz,'genesis.sqlite'))
  t.after(()=>g.zamknij())
  assert.equal(g.moze({konto:'piotr',org:'bm',rola:'trener',akcja:'podopieczny.plan',cel:'ela',zakres:'plan'}).ok,true)
})

const zalozone=(plik,sw,ile=3)=>{const g=genesis(plik,{swiadek:sw});for(let i=0;i<ile;i++)if(!g.spis(SYSTEM).konta.includes('os'+i))g.utworzKonto(SYSTEM,{id:'os'+i,nazwa:'Osoba '+i});return g}

test('świadek, który zaginął, i baza, która poszła inną drogą, zatrzymują start. Zwykły restart, praca bez świadka i powrót do niego przechodzą',t=>{
  const k=katalog(t),dane=join(k,'dane'),plik=join(dane,'genesis.sqlite'),sw=obokDanych(dane)
  zalozone(plik,sw).zamknij()
  let g=genesis(plik,{swiadek:sw})
  assert.equal(g.swiadek.przywrocone,0)
  // Świadek zna decyzję od razu po zatwierdzeniu, a nie dopiero przy porządnym zamknięciu serwera.
  g.utworzKonto(SYSTEM,{id:'zaraz',nazwa:'Zaraz'})
  assert.equal(g.swiadek.zalega(),false)
  g.zamknij()
  // Wpisy z polecenia obsługi albo ze starszego wydania, które świadka nie zna.
  g=genesis(plik);g.utworzKonto(SYSTEM,{id:'bez',nazwa:'Bez świadka'});g.zamknij()
  g=genesis(plik,{swiadek:sw})
  assert.equal(g.swiadek.zalega(),false)
  g.zamknij()
  renameSync(sw,sw+'-x')
  assert.throws(()=>genesis(plik,{swiadek:sw}),e=>e.kod===503&&/świadka/.test(e.message))
  renameSync(sw+'-x',sw)
  // Ten sam stary obraz, na którym ktoś zdążył już coś zapisać.
  cpSync(dane,join(k,'inny'),{recursive:true})
  g=genesis(plik,{swiadek:sw});g.utworzKonto(SYSTEM,{id:'tu',nazwa:'Tu'});g.zamknij()
  const drugi=join(k,'inny','genesis.sqlite')
  g=genesis(drugi);g.utworzKonto(SYSTEM,{id:'tam',nazwa:'Tam'});g.zamknij()
  assert.throws(()=>genesis(drugi,{swiadek:sw}),e=>e.kod===503&&/różnymi drogami/.test(e.message))
  // Odmowa niczego nie zmieniła.
  g=genesis(plik,{swiadek:sw})
  assert.ok(g.spis(SYSTEM).konta.includes('tu')&&!g.spis(SYSTEM).konta.includes('tam'))
  g.zamknij()
})

test('konto usunięte po obrazie nie wraca, jego dane idą do ponownego czyszczenia, a świadek nie trzyma jego nazwy',t=>{
  const k=katalog(t),dane=join(k,'dane'),plik=join(dane,'genesis.sqlite'),sw=obokDanych(dane)
  let g=zalozone(plik,sw)
  g.udzielZdrowie?.('os1',{kategoria:'bol',wersja:'0'.repeat(16)})
  g.zamknij()
  cpSync(dane,join(k,'obraz'),{recursive:true})
  g=genesis(plik,{swiadek:sw})
  g.usunKonto(SYSTEM,{konto:'os0',powod:'decyzja-operatora'})
  g.odnotujWyczyszczenie(SYSTEM,{konto:'os0',mapa:1})
  assert.deepEqual(g.doWyczyszczenia(SYSTEM,{mapa:1}),[])
  g.zamknij()
  const db=new DatabaseSync(join(sw,readdirSync(sw).find(n=>n.endsWith('-decyzje.sqlite'))))
  assert.equal(db.prepare("SELECT count(*) n FROM decyzje WHERE tresci LIKE '%Osoba 0%'").get().n,0)
  assert.equal(db.prepare("SELECT count(*) n FROM decyzje WHERE tresci LIKE '%Osoba 1%'").get().n,1)
  db.close()
  rmSync(dane,{recursive:true})
  cpSync(join(k,'obraz'),dane,{recursive:true})
  g=genesis(plik,{swiadek:sw})
  t.after(()=>g.zamknij())
  assert.equal(g.usuniete('os0'),true)
  assert.deepEqual(g.doWyczyszczenia(SYSTEM,{mapa:1}),['os0'],'dane wróciły z obrazem, więc czyścimy jeszcze raz')
  assert.equal(g.sprawdz().ok,true)
})

test('świadek pamięta tyle co rejestr usunięć. Baza starsza od jego pamięci nie wstaje, a zajęty świadek nie zatrzymuje decyzji',async t=>{
  const k=katalog(t),dane=join(k,'dane'),plik=join(dane,'genesis.sqlite'),sw=obokDanych(dane)
  let teraz=Date.parse('2026-01-01T10:00Z')
  const otworz=()=>genesis(plik,{swiadek:sw,zegar:()=>teraz})
  let g=otworz();g.utworzKonto(SYSTEM,{id:'a',nazwa:'A'});g.zamknij()
  cpSync(dane,join(k,'obraz'),{recursive:true})
  g=otworz();teraz+=86400000;g.utworzKonto(SYSTEM,{id:'b',nazwa:'B'});teraz+=(PAMIEC_SWIADKA+2)*86400000;g.utworzKonto(SYSTEM,{id:'c',nazwa:'C'})
  const zamek=new DatabaseSync(g.swiadek.katalog+'/'+g.swiadek.id+'-decyzje.sqlite')
  zamek.exec('BEGIN IMMEDIATE')
  g.utworzKonto(SYSTEM,{id:'d',nazwa:'D'})
  assert.equal(g.swiadek.zalega(),true)
  zamek.exec('ROLLBACK');zamek.close()
  g.dogonSwiadka()
  assert.equal(g.swiadek.zalega(),false)
  g.zamknij()
  rmSync(dane,{recursive:true})
  cpSync(join(k,'obraz'),dane,{recursive:true})
  assert.throws(otworz,e=>e.kod===503&&/starsze niż pamięć/.test(e.message))
  assert.ok(existsSync(plik))
})

test('kopia odtworzona bez świadka: ogon z rejestru usunięć ustępuje ciągowi od świadka. Usunięcie, którego świadek nie zna, zatrzymuje start',t=>{
  const k=katalog(t),dane=join(k,'dane'),plik=join(dane,'genesis.sqlite'),sw=obokDanych(dane)
  zalozone(plik,sw).zamknij()
  cpSync(dane,join(k,'obraz'),{recursive:true})
  let g=genesis(plik,{swiadek:sw})
  g.usunKonto(SYSTEM,{konto:'os0',powod:'decyzja-operatora'})
  g.utworzKonto(SYSTEM,{id:'nowa',nazwa:'Nowa'})
  const koniec=g.stan()
  g.zamknij()
  const zObrazu=()=>{rmSync(dane,{recursive:true});cpSync(join(k,'obraz'),dane,{recursive:true})}
  // Rejestr usunięć zna usunięcie os0, ale nie wie o nowym koncie.
  zObrazu()
  g=genesis(plik);g.usunKonto(SYSTEM,{konto:'os0',powod:'odtworzenie-kopii'});g.zamknij()
  g=genesis(plik,{swiadek:sw})
  assert.deepEqual([g.stan(),g.usuniete('os0'),g.spis(SYSTEM).konta.includes('nowa'),g.sprawdz().ok],[koniec,true,true,true])
  g.odtworz()
  g.zamknij()
  // Rejestr zna usunięcie, o którym świadek nie słyszał. Odcięcie tego ogona przywróciłoby konto.
  zObrazu()
  g=genesis(plik);g.usunKonto(SYSTEM,{konto:'os1',powod:'odtworzenie-kopii'});g.zamknij()
  assert.throws(()=>genesis(plik,{swiadek:sw}),e=>e.kod===503&&/różnymi drogami/.test(e.message))
  // Osoba zdążyła coś zrobić na odtworzonej kopii. Tego też nie wolno po cichu wyrzucić.
  zObrazu()
  g=genesis(plik);g.usunKonto('os1',{konto:'os1',powod:'decyzja-uzytkownika'});g.zamknij()
  assert.throws(()=>genesis(plik,{swiadek:sw}),e=>e.kod===503)
  // To samo usunięcie zna i świadek, ale na kopii zrobiła je sama osoba, a nie rejestr. Skoro ktoś na niej pracował, rozstrzyga człowiek.
  zObrazu()
  g=genesis(plik);g.usunKonto('os0',{konto:'os0',powod:'decyzja-uzytkownika'});g.zamknij()
  assert.throws(()=>genesis(plik,{swiadek:sw}),e=>e.kod===503)
})
