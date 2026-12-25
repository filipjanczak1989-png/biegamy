// Próba Astry Cloud (Universe 4, 614023d0), bez zmian w treści. Wyprawy, rozjazdy, klub, suma po usunięciu, komentarze i profile grafiki.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {szlakiOne} from './szlaki.mjs'
import {kierunki,profil} from './world/atlas.mjs'
const k={org:'a',konto:'x',rola:'zawodnik'}
const z={n:6,droga:[0,1],tryb:'rower',naped:'symulator',format:'trening',bez:true,t:404}
test('1 • przełęcze, rozjazdy i izolacja zapisu',()=>{
 const db=new DatabaseSync(':memory:'),a=szlakiOne(db)
 for(let i=0;i<6;i++){
   assert.equal(profil(i).length,81)
   assert.ok(kierunki(i).every(j=>kierunki(j).includes(i)))
 }
 a(k,{op:'etap',z})
 assert.deepEqual(szlakiOne(db)(k,{op:'stan'}).etap,z)
 assert.equal(a({...k,org:'b'},{op:'stan'}).etap,undefined)
 assert.throws(()=>a(k,{op:'etap',z:{...z,droga:[0,3]}}))
 db.close()
})
import {prowadz} from './world/atlas.mjs'
test('2 • odcinki, odpoczynek, rekord i ostatni duch',()=>{
 const p=prowadz([{rodzaj:'Bieg',metry:50,powtorzenia:2,postojSek:10}])
 assert.equal(p(50,15).nazwa,'Postój')
 assert.equal(p(50,25).nazwa,'Bieg')
 assert.equal(p(100,50).nazwa,'Odcinki ukończone')
 const db=new DatabaseSync(':memory:'),a=szlakiOne(db)
 const q={op:'duch',klucz:'iten/rower/symulator/true',slad:Array.from({length:161},(_,i)=>i)}
 a(k,q);a(k,{...q,slad:q.slad.map(i=>2*i)})
 assert.equal(a(k,{op:'stan'}).duchy[0].czas,160)
 assert.equal(a({...k,konto:'y'},{op:'stan'}).duchy.length,0)
 assert.throws(()=>a(k,{...q,slad:[0]}))
 db.close()
})
import {sezon} from './heritage/sezony.mjs'
test('3 • dni bez World, dobrowolny klub, wycofanie',()=>{
 const utc=Date.parse('2026-03-30T12:00Z'),x={utc,aktywna:true,zrodlo:'gps'}
 assert.equal(sezon([x,x,{...x,utc:utc-86400000,zrodlo:'world'}],utc,'2026-03-30').xp,10)
 const a=szlakiOne(new DatabaseSync(':memory:')),q={op:'klub',klub:'KLUB',ramka:'miedz'}
 a(k,q)
 assert.equal(a({...k,konto:'y'},q).zespol,2)
 assert.equal(a({...k,org:'b'},q).zespol,1)
 a(k,{...q,klub:''})
 assert.equal(a({...k,konto:'y'},q).zespol,1)
})
import {mostUlic,sumaPoUsunieciu} from './heritage/miasto-one.mjs'
test('4 • rola i zgoda, jedna suma po usunięciu, bez World',()=>{
 const db=new DatabaseSync(':memory:'),{suma,odlacz}=sumaPoUsunieciu(db)
 const utc=Date.parse('2026-03-30T12:00Z'),okno={start:'2026-03-28',koniec:'2026-03-31',limitM:5000,celM:15000,wystartowala:true,zamknieta:false}
 const zmiany=['gps','world'].map(zrodlo=>({id:zrodlo,typ:'Spokojny',wersja:1,aktywna:true,metry:3000,zrodlo,utc}))
 let tak=true
 const g={kontekst:()=>({rewizja:1,stan:'aktywne'}),moze:()=>({ok:true})}
 const a=mostUlic(g,{sesja:s=>({...k,rola:s,rewizja:1,wygasa:utc+10}),zegar:()=>utc,zgoda:()=>tak,dziennik:{odczyt:()=>({...k,zmiany,sprawdzAktualnosc(){}})}})
 assert.throws(()=>a({org:'a',uchwyt:'trener'},'akcja'))
 const m=a({org:'a',uchwyt:'zawodnik',akcja:'las'},'akcja')
 tak=false;assert.throws(m.sprawdzAktualnosc);tak=true
 db.exec("CREATE TABLE zapisy(k TEXT); INSERT INTO zapisy VALUES('x'); BEGIN")
 const odl=()=>odlacz({org:'a',id:'las',okno,zatwierdzone:true},m,()=>db.prepare('DELETE FROM zapisy').run().changes,utc)
 assert.ok(odl());assert.equal(odl(),false)
 db.exec('COMMIT')
 assert.equal(suma('a','las').metry,3000)
 db.close()
})
import {komentarzWorld} from './czeslaw/lokalne.mjs'
test('5 • autentyczny kontrakt komentarza World',()=>{
 assert.match(komentarzWorld({zdarzenie:'postep',metry:1000,sekundy:300}),/5:00 min/)
 assert.equal(komentarzWorld({zdarzenie:'meta',metry:-1,sekundy:3}),null)
})
import {arena} from './arena.mjs'
test('6 • arena dwóch studiów, odmowa i unieważnienie sesji',()=>{
 let teraz=100
 const osoby={t:{...k,rola:'trener'},x:k,y:{...k,org:'b'},b:{...k,org:'b',rola:'trener'}}
 const sala=arena(id=>osoby[id],()=>teraz)
 const call=(id,op,kod,m)=>sala({id},{op,kod,m,zgoda:true})
 assert.throws(()=>call('x','otworz'))
 const {kod}=call('t','otworz')
 assert.throws(()=>call('y','widok',kod))
 call('b','studio',kod)
 for(const i of ['x','y'])call(i,'startuje',kod)
 call('t','start',kod)
 assert.throws(()=>call('y','ruch',kod,1))
 teraz+=10000
 assert.deepEqual(call('y','ruch',kod,36).studia,[0,36])
 delete osoby.y
 assert.equal(call('t','widok',kod).tor.length,1)
 call('t','zamknij',kod)
 assert.throws(()=>call('x','widok',kod))
})
import {profile,gra} from './world/gra.mjs'
test('7 • pięć profili i próg 500 ms',()=>{
 assert.deepEqual(Object.keys(profile),['Potato','Low','Medium','High','Ultra'])
 const g=gra()
 g.akcja('start');g.krok(.5,4)
 assert.equal(g.s.m,2)
 assert.equal(g.krok(.50001,4),'przerwa')
 assert.equal(g.s.m,2)
})
test('3 • kosmetyka sprawdza próg także na serwerze',()=>{
 const db=new DatabaseSync(':memory:'),q={op:'klub',klub:'',ramka:'zloto'}
 assert.throws(()=>szlakiOne(db)(k,q))
 assert.equal(szlakiOne(db,()=>3)(k,q).ramka,'zloto')
 db.close()
})
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('2 • plik SQLite po ponownym otwarciu, poprawa jednego odcinka, klub i wycofanie',t=>{
 const dir=mkdtempSync(join(tmpdir(),'atlas-v3-'))
 const plik=join(dir,'stan.db')
 let db=new DatabaseSync(plik),a=szlakiOne(db)
 t.after(()=>{db.close();rmSync(dir,{recursive:true})})
 const q={op:'duch',klucz:'iten/rower/symulator/false',slad:Array.from({length:161},(_,i)=>i)}
 a(k,q)
 a(k,{op:'etap',z})
 db.close()
 db=new DatabaseSync(plik)
 a=szlakiOne(db)
 const d=a(k,{...q,slad:q.slad.map(i=>i<=40?i/2:20+2*(i-40))})
 assert.deepEqual(d.duchy[0].odcinki,[20,40,40,40])
 assert.equal(d.duchy[0].czas,160)
 assert.equal(JSON.parse(d.duchy[0].slad).at(-1),260)
 assert.deepEqual(d.etap,z)
 const klub={op:'klub',klub:'KLUB',ramka:'miedz'}
 a(k,klub)
 const inny={...k,konto:'ukryty'}
 assert.equal(a(inny,klub).ranking.length,1)
 assert.equal(a(inny,{op:'stan'}).duchy.length,0)
 a(k,{...klub,klub:''})
 assert.equal(a(inny,{op:'stan'}).ranking.length,0)
})
