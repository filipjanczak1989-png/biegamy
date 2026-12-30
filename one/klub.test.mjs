import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
function proba(t){
  const dir=mkdtempSync(join(tmpdir(),'one-klub-'))
  const plik=join(dir,'klub.db')
  let k=klub(plik)
  t.after(()=>{k.zamknij();rmSync(dir,{recursive:true})})
  const p=platforma(dane,()=>Date.parse('2026-01-01T10:00Z'))
  const a=p.otworz('b2','bm','zawodnik')
  const c=p.otworz('demo','bm','trener')
  const b=p.otworz('demo','bm','zawodnik')
  const obcy=p.otworz('f1','fit','zawodnik')
  return {p,a,b,c,obcy,api:(s,typ,q={},platform=p)=>k.wykonaj(platform,s,typ,q),restart(){k.zamknij();k=klub(plik)}}
}
test('posiłki zachowują dzień i konto po restarcie i ponowieniu',t=>{
  const {a,b,c,obcy,api,restart}=proba(t)
  const q={pora:0,kcal:300,klucz:'a'.repeat(32),data:'2026-01-01'}
  assert.equal(api(a,'posilek',q).powtorzenie,false)
  restart()
  assert.equal(api(a,'posilek',q).powtorzenie,true)
  assert.equal(api(a,'dzien').kcal,300)
  for(const s of [b,obcy])assert.equal(api(s,'dzien').kcal,0)
  assert.throws(()=>api(c,'dzien',{cel:'b2'}),{kod:403})
  for(const z of [{kcal:301},{kcal:NaN},{konto:'demo'},{data:'2025-12-31'}]){
    assert.throws(()=>api(a,'posilek',{...q,...z}))
  }
})
test('obie strony rozmowy wymagają nadal aktywnego przypisania',t=>{
  const {a,b,c,api,p}=proba(t)
  api(a,'wiadomosc',{klucz:'1'.repeat(32),wybor:1})
  assert.equal(api(c,'skrzynka',{cel:'b2'}).wiadomosci[0].wlasna,false)
  api(c,'wiadomosc',{cel:'b2',klucz:'2'.repeat(32),wybor:2})
  assert.equal(api(a,'skrzynka').wiadomosci.length,2)
  assert.equal(api(b,'skrzynka').wiadomosci.length,0)
  p.wykonaj(a,'zgoda',{tak:false})
  assert.throws(()=>api(c,'skrzynka',{cel:'b2'}),{kod:403})
  assert.throws(()=>api(a,'skrzynka'),{kod:403})
})
test('plan, ręczne potwierdzenia, raport, decyzja o publikacji, zmiana planu',t=>{
  const {p,a,b,c,obcy,api}=proba(t)
  const zmien=(wersja,trening)=>{
    p.wykonaj(c,'szkic',{cel:'b2',z:'b2',dzien:0,wersja,wersjaZ:wersja,trening})
    p.wykonaj(c,'zatwierdz',{cel:'b2',wersja:wersja+1})
  }
  zmien(1,'Mobilność')
  const q={dzien:0,tydzien:'2025-12-29',wersja:3}
  assert.throws(()=>api(a,'publikacja',q),{kod:409})
  const przed=p.wykonaj(a,'wlasne')
  for(let i=0;i<16;i++)p.wykonaj(a,'krok',{...q,plan:3,wersja:i})
  assert.equal(p.wykonaj(c,'raportSerii',{cel:'b2'}).serie[0],16)
  assert.equal(api(a,'dzien').wykonane,1)
  assert.equal(api(a,'dzien').doAkcji,false)
  assert.deepEqual(p.wykonaj(a,'wlasne'),przed)
  assert.equal(api(b,'tablica').length,0)
  api(a,'publikacja',q)
  assert.ok(api(a,'publikacja',q).powtorzenie)
  assert.deepEqual(api(b,'tablica'),[{moja:false,dzien:0}])
  assert.equal(api(obcy,'tablica').length,0)
  zmien(3,'Rytmy')
  assert.equal(api(b,'tablica').length,0)
  assert.equal(api(a,'dzien').wykonane,0)
})
test('tylko autor wycofuje wpis, stara publikacja po restarcie nie przywraca widoczności',t=>{
  const {p,a,b,c,api,restart}=proba(t)
  p.wykonaj(c,'szkic',{cel:'b2',z:'b2',dzien:0,wersja:1,wersjaZ:1,trening:'Mobilność'})
  p.wykonaj(c,'zatwierdz',{cel:'b2',wersja:2})
  const q={dzien:0,tydzien:'2025-12-29',wersja:3}
  for(let i=0;i<16;i++)p.wykonaj(a,'krok',{...q,plan:3,wersja:i})
  assert.throws(()=>api(a,'wycofaj',q),{kod:409})
  api(a,'publikacja',q)
  assert.throws(()=>api(b,'wycofaj',{...q,konto:'b2'}))
  assert.throws(()=>api(c,'wycofaj',{...q,cel:'b2'}))
  assert.equal(api(b,'tablica').length,1)
  const {nr}=api(b,'wpisyGrupy')[0]
  assert.throws(()=>api(a,'reakcja',{nr}),{kod:403})
  assert.throws(()=>api(b,'wsparcie',{nr}),{kod:409})
  const obcy=p.otworz('f1','fit','zawodnik')
  assert.throws(()=>api(obcy,'reakcja',{nr}),{kod:403})
  for(const typ of ['reakcja','wsparcie']){
    assert.ok(!api(b,typ,{nr}).powtorzenie)
    restart()
    assert.ok(api(b,typ,{nr}).powtorzenie)
  }
  assert.equal(api(a,'wpisyGrupy')[0].wsparcie,1)
  assert.equal(api(a,'wpisyGrupy')[0].reakcje,1)
  api(a,'wycofaj',q)
  restart()
  assert.deepEqual(api(b,'wpisyGrupy'),[])
  assert.throws(()=>api(b,'wsparcie',{nr}),{kod:403})
  assert.ok(api(a,'wycofaj',q).powtorzenie)
  assert.throws(()=>api(a,'publikacja',q),{kod:409})
  assert.deepEqual(api(b,'tablica'),[])
  assert.deepEqual(api(a,'tablica'),[{moja:true,dzien:0,wycofany:true}])
  assert.equal(api(a,'dzien').wykonane,1)
  assert.equal(api(a,'dzien').wyzwanie.opis,globalThis.BM_CEGIELKI.wyzwanieDnia('2026-01-01').opis)
})
test('odczyt należy do odbiorcy i nie usuwa nowszego powiadomienia',t=>{
  const {p,api,a,b,c,obcy,restart}=proba(t)
  assert.deepEqual(api(obcy,'powiadomienia'),{dostepne:false})
  assert.throws(()=>api(obcy,'wiadomosc',{klucz:'a'.repeat(32),wybor:1}),{kod:403})
  const wyslij=litera=>api(c,'wiadomosc',{cel:'b2',klucz:litera.repeat(32),wybor:2})
  wyslij('a')
  const {nr}=api(a,'skrzynka').wiadomosci[0]
  wyslij('b')
  const potwierdzenia=()=>api(c,'skrzynka',{cel:'b2'}).wiadomosci.map(m=>m.przeczytana)
  assert.deepEqual(potwierdzenia(),[false,false])
  assert.throws(()=>api(c,'przeczytano',{cel:'b2',nr}),{kod:409})
  assert.throws(()=>api(b,'przeczytano',{nr}),{kod:409})
  assert.equal(api(a,'powiadomienia').nowe,2)
  api(a,'przeczytano',{nr})
  restart()
  assert.deepEqual(potwierdzenia(),[false,true])
  assert.ok(api(a,'przeczytano',{nr}).powtorzenie)
  assert.equal(api(a,'powiadomienia').nowe,1)
  assert.equal(api(b,'powiadomienia').nowe,0)
  p.wykonaj(a,'zgoda',{tak:false})
  assert.deepEqual(api(a,'powiadomienia'),{dostepne:false})
  assert.throws(()=>api(c,'powiadomienia',{cel:'b2'}),{kod:403})
})
test('zmiana trenera izoluje także wcześniejsze wiadomości zawodnika',t=>{
  const {api,a}=proba(t)
  api(a,'wiadomosc',{klucz:'b'.repeat(32),wybor:0})
  const d=structuredClone(dane)
  d.konta.push({id:'drugi',role:[{org:'bm',rola:'trener',miejsca:['a']}]})
  d.organizacje[0].osoby[1].trener='drugi'
  const inna=platforma(d)
  const s=inna.otworz('drugi','bm','trener')
  assert.deepEqual(api(s,'skrzynka',{cel:'b2'},inna).wiadomosci,[])
  api(s,'wiadomosc',{cel:'b2',klucz:'c'.repeat(32),wybor:1},inna)
  assert.equal(api(a,'skrzynka').wiadomosci.length,1)
})
test('okno 30 wiadomości nie oznacza starszych jako przeczytanych',t=>{
  const {api,a,c}=proba(t)
  for(let i=1;i<=31;i++){
    api(c,'wiadomosc',{cel:'b2',klucz:i.toString(16).padStart(32,'0'),wybor:1})
  }
  assert.equal(api(a,'powiadomienia').nowe,31)
  const {wiadomosci}=api(a,'skrzynka')
  assert.equal(wiadomosci.length,30)
  assert.equal(wiadomosci.at(-1).nr,2)
  assert.throws(()=>api(a,'przeczytano',{nr:1}),{kod:409})
  for(const w of wiadomosci)api(a,'przeczytano',{nr:w.nr})
  assert.equal(api(a,'powiadomienia').nowe,1,'niewidoczna wiadomość nadal czeka')
})

test('porcje liczą skład na 100 g, starszy wpis daje tylko energię',t=>{
  const {a,b,api,restart}=proba(t)
  const data='2026-01-01'
  const q={pora:0,gramy:150,bialko:6,tluszcz:8,wegle:26,kcal:200,klucz:'a'.repeat(32),data}
  api(a,'posilek',{data,kcal:350,pora:1,klucz:'b'.repeat(32)})
  assert.equal(api(a,'dzien').makro,null)
  api(a,'porcja',q)
  restart()
  assert.equal(api(a,'porcja',q).powtorzenie,true)
  for(const z of [{tluszcz:7},{wegle:90},{gramy:-5},{gramy:0},{bialko:null}]){
    assert.throws(()=>api(a,'porcja',{...q,...z}))
  }
  const d=api(a,'dzien')
  assert.deepEqual(d.makro,[9,12,39])
  assert.equal(d.porcje,1)
  assert.equal(d.kcal,650)
  assert.equal(api(b,'dzien').makro,null)
})

test('World nie zasila akcji, archiwum próby nie odżywa po restarcie',t=>{
  const {p,a,b,api,restart}=proba(t)
  assert.equal(api(a,'probaAkcji').stan,'brak')
  assert.throws(()=>api(a,'zamknijProbe'),{kod:409})
  const q={kanal:'a'.repeat(32),nr:1,zrodlo:'symulacja',metry:120,punkty:20}
  p.wykonaj(a,'wynikGry',q)
  assert.equal(api(a,'probaAkcji').zaliczono,false)
  assert.throws(()=>api(a,'zamknijProbe',{zrodlo:'gps'}))
  const wynik=api(a,'zamknijProbe')
  assert.equal(wynik.stan,'archiwum')
  restart()
  p.wykonaj(a,'wynikGry',{...q,nr:2,zrodlo:'gra'})
  assert.deepEqual(api(a,'zamknijProbe'),wynik)
  assert.equal(api(b,'probaAkcji').stan,'brak')
})

test('Dzień korzysta z tego samego planu i celu, bez odczytu przez trenera',t=>{
  const {p,a,b,c,api}=proba(t)
  const d=api(a,'dzien')
  const w=p.wykonaj(a,'wlasne')
  assert.deepEqual(d.tydzien.plan,w.plan)
  assert.equal(d.plan,'Odpoczynek')
  assert.equal(d.tydzien.indeks,3)
  assert.equal(d.tydzien.cel,w.cel)
  assert.deepEqual(d.tydzien.metry,[5200,6800])
  assert.notDeepEqual(api(b,'dzien').tydzien.metry,d.tydzien.metry)
  assert.deepEqual(d.tydzien.serie,p.wykonaj(a,'seria').serie)
  assert.throws(()=>api(c,'dzien',{cel:'b2'}))
  p.wykonaj(a,'zgoda',{tak:false})
  assert.equal(api(a,'dzien').tydzien.zgoda,false)
  assert.equal(api(a,'powiadomienia').dostepne,false)
})

test('Archiwum posiłków po restarcie wymaga własnego konta i poprawnej daty',t=>{
  const {a,b,c,api,restart,obcy}=proba(t)
  const data='2026-01-01'
  const q={pora:1,gramy:150,bialko:6,tluszcz:8,wegle:26,kcal:200,klucz:'a'.repeat(32),data}
  api(a,'porcja',q)
  restart()
  assert.equal(api(a,'porcja',q).powtorzenie,true)
  const odczyt=(s,q)=>api(s,'posilkiDnia',q)
  assert.deepEqual(odczyt(a,{data}).makro,[9,12,39])
  assert.equal(odczyt(a,{data}).kcal,300)
  for(const s of [b,obcy])assert.deepEqual(odczyt(s,{data}).lista,[])
  assert.throws(()=>odczyt(c,{cel:'b2',data}),{kod:403})
  for(const z of [{cel:'b2',data},{data:'2025-02-29'},{data:'2026-01-02'},{data:'2026-1-1'},{}])assert.throws(()=>odczyt(a,z))
  assert.deepEqual(odczyt(a,{data:'2024-02-29'}).lista,[])
})

test('Historia rozmowy • kursor zachowuje starsze wpisy po nadejściu nowego i restarcie',t=>{
  const {a,b,c,api,restart}=proba(t)
  const wyslij=i=>api(c,'wiadomosc',{cel:'b2',klucz:i.toString(16).padStart(32,'0'),wybor:1})
  for(let i=1;i<=61;i++)wyslij(i)
  const {przed}=api(a,'skrzynka')
  assert.equal(przed,32)
  wyslij(62)
  const druga=api(a,'skrzynka',{przed})
  assert.deepEqual(druga.wiadomosci.map(x=>x.nr),Array.from({length:30},(_,i)=>31-i))
  const koniec={przed:druga.przed}
  assert.deepEqual(api(b,'skrzynka',koniec).wiadomosci,[])
  assert.throws(()=>api(b,'przeczytano',{...koniec,nr:1}),{kod:409})
  assert.throws(()=>api(a,'skrzynka',{przed:0}),{kod:400})
  assert.equal(api(a,'przeczytano',{...koniec,nr:1}).powtorzenie,false)
  restart()
  assert.equal(api(a,'przeczytano',{...koniec,nr:1}).powtorzenie,true)
  assert.equal(api(a,'skrzynka',koniec).wiadomosci[0].nowa,false)
  assert.equal(api(a,'powiadomienia').nowe,61,'licznik widzi całą rozmowę, nie tylko ostatnią stronę')
})

test('Tekst prywatny • powtórzenie, zmiana treści, izolacja, restart i cofnięcie zgody',t=>{
  const {p,api,a,b,c,restart}=proba(t)
  const q={klucz:'a'.repeat(32),tekst:'Dwa zdania.\n<svg> Łódź'}
  for(const tekst of ['', ' ', 'x'.repeat(1001),null,'a\0b'])assert.throws(()=>api(a,'wiadomosc',{...q,tekst}),{kod:400})
  assert.equal(api(a,'wiadomosc',q).powtorzenie,false)
  restart()
  assert.equal(api(a,'wiadomosc',q).powtorzenie,true)
  assert.throws(()=>api(a,'wiadomosc',{...q,tekst:'inna'}),{kod:409})
  const [m]=api(c,'skrzynka',{cel:'b2'}).wiadomosci
  assert.equal(m.tekst,q.tekst)
  assert.equal(api(b,'skrzynka').wiadomosci.length,0)
  assert.deepEqual(api(c,'powiadomienia',{cel:'b2'}),{dostepne:true,nowe:1})
  p.wykonaj(a,'zgoda',{tak:false})
  assert.throws(()=>api(c,'wiadomosc',{...q,cel:'b2'}),{kod:403})
  p.wykonaj(a,'zgoda',{tak:true})
  assert.equal(api(c,'skrzynka',{cel:'b2'}).wiadomosci.length,0)
})
