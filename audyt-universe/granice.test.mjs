import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from '../one/arena.mjs'
import {szlakiOne} from '../one/szlaki.mjs'
import {organizator} from '../one/heritage/organizator.mjs'
const k={org:'test',konto:'b2',rola:'zawodnik',rewizja:7}

test('Arena • wygasanie pokoju i brak identyfikatorów w projekcji',()=>{
 let teraz=100
 const a=arena(id=>id==='t'?{...k,rola:'trener',konto:'instruktor'}:k,()=>teraz)
 const {kod}=a({id:'t',rewizja:7},{op:'otworz'})
 assert.throws(()=>a({id:'x',rewizja:6},{op:'widok',kod}))
 assert.throws(()=>a({id:'x',rewizja:7},{op:'startuje',kod}))
 const r=a({id:'x',rewizja:7},{op:'startuje',kod,zgoda:true})
 assert.deepEqual(Object.keys(r.tor[0]).sort(),['czas','m','nr','studio'])
 teraz+=10800001
 assert.throws(()=>a({id:'x',rewizja:7},{op:'widok',kod}))
})
test('Czas i rekordy sektorów są atomowe po błędzie zapisu',()=>{
 const db=new DatabaseSync(':memory:'),a=szlakiOne(db)
 db.exec("CREATE TRIGGER przerwij BEFORE INSERT ON u3_odcinki WHEN NEW.nr=2 BEGIN SELECT RAISE(ABORT,'proba'); END")
 assert.throws(()=>a(k,{op:'duch',klucz:'polska/trening/symulator/false',slad:Array.from({length:161},(_,i)=>i)}),/proba/)
 assert.equal(db.isTransaction,false)
 assert.equal(a(k,{op:'stan'}).duchy.length,0)
 assert.equal(db.prepare('SELECT count(*) n FROM u3_odcinki').get().n,0)
 db.close()
})
test('Ulica • zgoda na nazwę niezależna od agregatu, usunięcie aliasu i zamknięcie',()=>{
 const db=new DatabaseSync(':memory:')
 const utc=Date.parse('2026-03-30T12:00Z')
 const e={org:'test',id:'test',nazwa:'Ulica',wersja:1,publiczna:true,zatwierdzone:true,dystansM:5000,
   okno:{start:'2026-03-28',koniec:'2026-03-31',limitM:5000,celM:20000,wystartowala:true,zamknieta:false},
   druzyny:[],sponsorzy:[{nazwa:'FirmaTestowa',limitGr:7000,groszeKm:30}],
   uczestnicy:['pierwszy','drugi','trzeci'].map(konto=>({konto,publikacja:true,alias:'alias-'+konto}))}
 const o=organizator(db,{katalog:()=>[e],zegar:()=>utc,odczyt:u=>({org:'test',konto:u.konto,zakres:'akcja',
   zmiany:[{id:'a',typ:'Spokojny',wersja:1,metry:5000,aktywna:true,utc,zrodlo:'gps',ext:null}],sprawdzAktualnosc(){}})})
 assert.doesNotMatch(o.strona('test'),/FirmaTestowa|pierwszy/)
 e.uczestnicy[0].tablica=true;e.sponsorzy[0].tablica=true;e.wersja++
 assert.match(o.strona('test'),/alias-pierwszy/)
 assert.match(o.strona('test'),/FirmaTestowa/)
 e.uczestnicy[0].tablica=false;e.wersja++
 assert.doesNotMatch(o.strona('test'),/alias-pierwszy/)
 e.okno.zamknieta=true;e.metryKoncowe=15000;e.wersja++
 o.zamknij('test')
 assert.match(o.strona('test'),/archiwum/)
 e.publiczna=false
 assert.equal(o.strona('test'),null)
 db.close()
})
