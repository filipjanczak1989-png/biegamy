import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {czytajFit} from './lapy.mjs'
import {probaFit} from './syntetyczny-fit.mjs'

function proba(t){
  const plik=join(mkdtempSync(join(tmpdir(),'one-rejestr-')),'klub.db')
  let k=klub(plik)
  t.after(()=>k.zamknij())
  const p=platforma(dane)
  const a=p.otworz('b2','bm','zawodnik'),c=p.otworz('demo','bm','trener')
  const lista=(s=a,q={})=>k.terminy.rejestrFit(p,s,q)
  const importuj=q=>k.terminy.importFit(p,a,q)
  const plan=n=>k.terminy.zapisz(p,c,{id:null,wersja:n-1,cel:'b2',data:'2026-03-03',typ:'Interwały',metry:1000,
    odcinki:[{rodzaj:'Interwał',metry:1000,przerwa:0,powtorzenia:1,tempo:null}]})
  const wpis=n=>{
    const w=czytajFit(probaFit())[1]
    w[0]=(Date.parse('2026-03-03T22:30Z')-Date.UTC(1989,11,31))/1000+(n-1)*3600
    return {plan:n,nr:0,lapy:[w],mapa:[1],hash:String(n).padStart(64,'0')}
  }
  return {plik,p,a,c,lista,importuj,wpis,plan,api:()=>k.terminy,restart(){k.zamknij();k=klub(plik)}}
}

test('Dziesięć wpisów FIT • zmiana daty drugiego, konflikt kart, granica dnia i restart',t=>{
  const {p,c,lista,importuj,wpis,plan,restart}=proba(t)
  for(let n=1;n<=10;n++){plan(n);importuj(wpis(n))}
  const przed=lista().wpisy
  assert.equal(new Set(przed.map(x=>x.id)).size,10)
  assert.equal(przed.at(-1).data,'2026-03-03')
  assert.equal(przed.at(-2).data,'2026-03-04')
  assert.deepEqual(lista(p.otworz('demo','bm','zawodnik')).wpisy,[])
  assert.deepEqual(lista(p.otworz('f1','fit','zawodnik')).wpisy,[])
  assert.throws(()=>lista(c),{kod:403})
  const q=wpis(2)
  q.nr=1
  q.lapy[0][0]+=86400
  q.lapy[0][3]=100500
  q.lapy[0][1]=q.lapy[0][2]=211000
  q.hash='a'.repeat(64)
  assert.throws(()=>importuj(q),{kod:409})
  assert.throws(()=>importuj({...q,id:przed[0].id}),{kod:409})
  q.id=przed.at(-2).id
  assert.equal(importuj(q).powtorzenie,false)
  assert.equal(importuj(q).powtorzenie,true)
  assert.throws(()=>importuj({...q,hash:'b'.repeat(64)}),{kod:409})
  restart()
  const po=lista().wpisy
  assert.deepEqual(po.filter(x=>x.id!==q.id),przed.filter(x=>x.id!==q.id))
  const b=po.find(x=>x.id===q.id)
  assert.equal(b.data,'2026-03-05')
  assert.equal(b.metry,1005)
  assert.equal(b.stoper,211)
  assert.equal(b.wersja,2)
  assert.equal(b.plan,2)
  assert.equal(po.length,10)
})

test('Awaria zapisu po dodaniu partii nie zostawia wpisu ani pomiarów',t=>{
  const {plik,plan,importuj,wpis,restart,lista}=proba(t)
  plan(1)
  const db=new DatabaseSync(plik)
  try{
    db.exec("CREATE TABLE naprawa(test INTEGER); CREATE TRIGGER przerwij BEFORE INSERT ON pomiary_biegu WHEN NEW.nr=2 AND NOT EXISTS(SELECT 1 FROM naprawa) BEGIN SELECT RAISE(ABORT,'awaria testowa'); END")
    const q=wpis(1)
    q.lapy.push(wpis(2).lapy[0])
    q.mapa.push(0)
    assert.throws(()=>importuj(q),/awaria testowa/)
    restart()
    for(const tabela of ['partie_fit','pomiary_biegu'])assert.equal(db.prepare('SELECT count(*) n FROM '+tabela).get().n,0)
    assert.deepEqual(lista().wpisy,[])
    db.exec('INSERT INTO naprawa VALUES(1)')
    importuj(q)
    assert.equal(lista().wpisy.length,1)
  }finally{db.close()}
})

test('Wycofanie przypisania blokuje udostępnienie, powtórzenie i odnowienie relacji nie przywracają danych',t=>{
  const {p,a,c,plan,wpis,importuj,api,lista,restart}=proba(t)
  plan(1)
  const q=wpis(1)
  importuj(q)
  const id=lista().wpisy[0].id
  const czytaj=()=>api().pomiary(p,c,{plan:1,cel:'b2'})
  const opublikuj=(nr,wersja)=>api().ocenaBiegu(p,a,{nr,wersja,plan:1,feel:'good',comment:'Po biegu',dlaTrenera:true})
  opublikuj(1,0)
  const {znacznik}=czytaj()
  const cofanie={...q,id,wycofaj:true,nr:1,mapa:[0]}
  assert.throws(()=>importuj({...cofanie,hash:'b'.repeat(64)}),{kod:409})
  importuj(cofanie)
  assert.equal(importuj(cofanie).powtorzenie,true)
  restart()
  assert.equal(lista().wpisy[0].aktywna,false)
  assert.equal(czytaj().plik,undefined)
  assert.throws(()=>opublikuj(2,2),{kod:409})
  assert.throws(()=>api().uwagaBiegu(p,c,{cel:'b2',plan:1,tekst:'Sprawdzam',znacznik}),{kod:403})
  importuj({...q,id,nr:2})
  assert.equal(lista().wpisy[0].id,id)
  assert.equal(czytaj().plik,undefined)
  opublikuj(3,2)
  assert.equal(czytaj().wpisy.length,1)
  p.wykonaj(a,'zgoda',{tak:false})
  assert.throws(czytaj,{kod:403})
  assert.equal(lista().wpisy[0].dostep,false)
  p.wykonaj(a,'zgoda',{tak:true})
  assert.equal(czytaj().plik,undefined)
})

test('Granica strony • nowe wpisy nie duplikują rekordów z poprzedniej strony',t=>{
  const {plan,wpis,importuj,lista,a}=proba(t)
  for(let n=1;n<=21;n++){plan(n);importuj(wpis(n))}
  const {wpisy,przed}=lista()
  assert.equal(wpisy.length,20)
  plan(22);importuj(wpis(22))
  const dalej=lista(a,{przed})
  assert.deepEqual(dalej.wpisy.map(x=>x.plan),[1])
  assert.equal(dalej.przed,null)
  assert.equal(new Set([...wpisy,...dalej.wpisy].map(x=>x.id)).size,21)
  assert.throws(()=>lista(a,{cel:'b2'}),{kod:400})
  assert.throws(()=>lista(a,{przed:['x',-1]}),{kod:400})
})

test('Koniec procesu w trakcie korekty FIT przywraca poprzedni odczyt, ocenę i powiadomienie',t=>{
  const {p,a,c,plik,wpis,plan,importuj,api,lista,restart}=proba(t)
  plan(1)
  const q=wpis(1)
  importuj(q)
  api().ocenaBiegu(p,a,{nr:1,wersja:0,plan:1,feel:'good',comment:'Po biegu',dlaTrenera:true})
  const stan=()=>api().pomiary(p,c,{plan:1,cel:'b2'})
  api().uwagaBiegu(p,c,{cel:'b2',plan:1,tekst:'Sprawdzam',znacznik:stan().znacznik})
  const przed=stan(),wpisy=lista()
  const poprawka={...q,nr:1,id:wpisy.wpisy[0].id,hash:'d'.repeat(64),mapa:[1,0],lapy:[q.lapy[0],wpis(2).lapy[0]]}
  // Funkcja i wyzwalacz istnieją tylko w tym procesie i nowej bazie testu.
  const kod=`
    import {DatabaseSync} from 'node:sqlite'
    import {terminy} from './terminy.mjs'
    import {platforma} from './platforma.mjs'
    import {dane} from './dane.mjs'
    const p=platforma(dane)
    const s=p.otworz('b2','bm','zawodnik')
    const db=new DatabaseSync(process.argv[1])
    const m=terminy(db)
    db.function('przerwij',()=>process.exit(88))
    db.exec('CREATE TEMP TRIGGER przerwij_zapis BEFORE INSERT ON pomiary_biegu WHEN NEW.nr=3 BEGIN SELECT przerwij(); END')
    m.importFit(p,s,JSON.parse(process.argv[2]))
  `
  const dziecko=spawnSync(process.execPath,['--input-type=module','-e',kod,plik,JSON.stringify(poprawka)],
    {cwd:new URL('.',import.meta.url),timeout:20000,encoding:'utf8'})
  assert.ifError(dziecko.error)
  assert.equal(dziecko.status,88,dziecko.stderr)
  restart()
  assert.deepEqual(lista(),wpisy)
  assert.deepEqual(stan(),przed)
  assert.equal(api().sygnaly(p,a),1)
  assert.equal(importuj(poprawka).powtorzenie,false)
  assert.equal(importuj(poprawka).powtorzenie,true)
  assert.equal(api().sygnaly(p,a),0)
  assert.equal(stan().plik,undefined)
  assert.equal(lista().wpisy[0].wersja,2)
})

test('GPX • segment czasowy bez stopera i współrzędnych nie staje się pomiarem tempa',t=>{
  const {wpis,plan,importuj,lista,restart,api,a,p}=proba(t)
  plan(1)
  const q=wpis(1)
  q.format='gpx'
  assert.throws(()=>importuj(q),{kod:400})
  q.lapy[0].fill(null,4)
  q.lapy[0][2]=null
  importuj(q)
  restart()
  const w=lista().wpisy[0]
  assert.equal(w.dostawca,'gpx')
  assert.equal(w.stoper,null)
  assert.equal(w.ruch,null)
  const m=api().pomiary(p,a,{plan:1})
  assert.equal(m.plik.format,'gpx')
  assert.equal(m.wpisy[0].tempo,null)
  assert.equal(m.serie.length,0)
  assert.equal(m.bilans.sekundy,null)
  assert.throws(()=>importuj({...wpis(1),hash:'d'.repeat(64),id:w.id,nr:1}),{kod:409})
})

test('GPX • luka między segmentami nie jest czasem ruchu ani czasem segmentów',t=>{
  const {wpis,plan,importuj,lista,restart}=proba(t)
  plan(1)
  const q=wpis(1),[start]=q.lapy[0]
  q.format='gpx'
  q.lapy=[ [start,60000,null,30000,null,null,null,null,null],
           [start+90,120500,null,70000,null,null,null,null,null] ]
  q.mapa=[1,0]
  importuj(q)
  restart()
  const [w]=lista().wpisy
  assert.deepEqual([w.segmenty,w.czasSegmentow,w.przerwyZapisu,w.metry,w.ruch,w.stoper],[2,180.5,30,1000,null,null])
})
