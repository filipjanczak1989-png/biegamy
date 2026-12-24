import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {TAJNE,staraBaza} from './migracja/stara-probna.mjs'
import {DOBA,ath} from './migracja/swiat-probny.mjs'

const pomin=jestPostgres?false:'brak Postgresa na tym komputerze'
const POLECENIE=join(import.meta.dirname,'migracja','polecenie.mjs')
test('polecenia przejścia: cały dzień przejścia z wiersza poleceń, z falą, kopią i drogą powrotną',{skip:pomin},t=>{
  const dir=mkdtempSync(join(tmpdir(),'przejscie-polecenia-')),pg=staraBaza({teraz:Date.now()-3*DOBA})
  t.after(()=>{pg.zamknij();rmSync(dir,{recursive:true,force:true})})
  const srodowisko={PATH:process.env.PATH,TZ:'Europe/Warsaw',...pg.polaczenie},w=n=>join(dir,n)
  const uruchom=(...a)=>{const r=spawnSync(process.execPath,['--no-warnings',POLECENIE,...a],{encoding:'utf8',env:srodowisko});assert.ok(!(r.stdout+r.stderr).includes(TAJNE));return {kod:r.status,tekst:r.stdout,blad:r.stderr}}
  const dobrze=(...a)=>{const r=uruchom(...a);assert.equal(r.kod,0,a[0]+': '+r.tekst+r.blad);return r.tekst}
  assert.match(uruchom().blad,/^Użycie:/)
  assert.match(uruchom('wczytaj',w('p')).blad,/^Użycie:/,'brak argumentów niczego nie zaczyna')
  assert.match(dobrze('rola'),/create role one_eksport/)
  assert.match(dobrze('sprawdz'),/^Baza syntetyczna\n[\s\S]*Mapa zna każdą tabelę i kolumnę/)
  assert.match(dobrze('eksport',w('paczka')),/^Paczka gotowa, suma [0-9a-f]{64}$/m)
  assert.match(uruchom('eksport',w('paczka')).blad,/musi być pusty/)
  assert.match(dobrze('paczka',w('paczka')),/Paczka cała.*dane syntetyczne/)
  // Pierwsza fala z pliku, potem wszyscy.
  writeFileSync(w('fala.txt'),[ath('trener'),ath('ala'),''].join('\n'))
  writeFileSync(w('zla.txt'),'ala@example.test\n')
  assert.match(uruchom('wczytaj',w('paczka'),w('one'),w('kopie'),'--fala',w('zla.txt')).blad,/numer z tabeli athletes/)
  assert.match(uruchom('wczytaj',w('paczka'),w('one'),w('kopie'),'--fala',w('fala.txt')).blad,/Wskaż właściciela organizacji/)
  const fala=dobrze('wczytaj',w('paczka'),w('one'),w('kopie'),'--fala',w('fala.txt'),'--wlasciciel',ath('trener'))
  assert.match(fala,/Nowe osoby 2[\s\S]*ROZLICZENIE: ZGODNE\nOsoby w One: 2\./)
  const reszta=dobrze('wczytaj',w('paczka'),w('one'),w('kopie'))
  assert.match(reszta,/^Kopia sprzed wczytania: \S+\nNowe osoby [1-9]\d*,[\s\S]*ROZLICZENIE: ZGODNE/)
  assert.match(dobrze('wczytaj',w('paczka'),w('one'),w('kopie')),/Nowe osoby 0, biegi w dziennikach 0/)
  assert.match(dobrze('rozlicz',w('paczka'),w('one')),/^ROZLICZENIE: ZGODNE/)
  assert.equal(readdirSync(w('kopie')).filter(n=>statSync(join(w('kopie'),n)).isDirectory()).length,2,'kopia przed każdym wczytaniem do baz, w których są już ludzie')
  // Licznik akcji: w One nie ma jeszcze nic własnego, więc plik nie powstaje.
  assert.match(dobrze('licznik',w('paczka'),w('one'),w('licznik.sql')),/^Akcja dla-fabianka, licznik w starej bazie: [1-9][\d\s\u00a0,]* km\nTylko w One: treningów 0,[\s\S]*Licznik ma już wszystko/)
  assert.equal(existsSync(w('licznik.sql')),false)
  // Spacer wpisany w One z ręki: plik dalej nie powstaje, ale polecenie nie mówi już, że licznik ma wszystko.
  const klub=new DatabaseSync(join(w('one'),'klub.sqlite'))
  klub.prepare("INSERT INTO aktywnosci SELECT 'biegamy',konto,?,1,'Spacer',?,3600,4200,NULL,1,NULL,0 FROM dawne_osoby WHERE zrodlo=?").run('a'.repeat(32),new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),ath('ala'))
  klub.close()
  const reka=dobrze('licznik',w('paczka'),w('one'),w('licznik.sql'))
  assert.match(reka,/\nSpacery wpisane w One z ręki: 1 u osób 1, razem 4,2 km\. Ten plik ich nie dopisuje[\s\S]*\nNie ma czego dopisać\.$/m)
  assert.ok(!reka.includes('wszystko'))
  assert.equal(existsSync(w('licznik.sql')),false)
  assert.match(uruchom('licznik',w('paczka'),w('one'),w('licznik.sql'),'--akcja','inna').blad,/Nie ma takiej akcji/)
  // Droga powrotna to plik. Baza zmienia się dopiero, gdy ktoś go uruchomi.
  assert.match(dobrze('powrot',w('paczka'),w('one'),w('powrot.sql')),/Nic nie zostało wykonane/)
  assert.equal(statSync(w('powrot.sql')).mode&0o777,0o600)
  assert.match(uruchom('powrot',w('paczka'),w('one'),w('powrot.sql')).blad,/Plik już istnieje/)
  pg.zapytaj(readFileSync(w('powrot.sql'),'utf8'))
  // Uszkodzona paczka i niezgodne bazy kończą się kodem błędu.
  writeFileSync(join(w('paczka'),'dane','training_logs.ndjson'),'')
  assert.equal(uruchom('paczka',w('paczka')).kod,1)
  assert.match(uruchom('rozlicz',w('paczka'),w('one')).blad,/Paczka nie przeszła sprawdzenia/)
  // Bez znacznika syntetycznej bazy nic nie wychodzi. Zgoda dyrektora to osobny commit.
  pg.zapytaj('drop table one_proba.syntetyczna;select 1')
  assert.match(dobrze('sprawdz'),/^PRAWDZIWA baza/)
  assert.match(uruchom('eksport',w('druga')).blad,/czekają na zgodę dyrektora/)
  assert.equal(existsSync(w('druga')),false)
  delete srodowisko.PGHOST
  assert.match(uruchom('sprawdz').blad,/PGHOST/)
})
