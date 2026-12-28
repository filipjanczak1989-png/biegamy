import test from 'node:test'
import assert from 'node:assert/strict'
import {miasto} from './miasto/fabianka.mjs'
import {archiwum} from './miasto/identity-db.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {kopiaPlikow,pozostalosci} from './convergence/dane-osobowe.mjs'
test('Identity • dwa wejścia, prywatny profil, wygaszenie kodu, wzajemność, kopia i usuwanie',async t=>{
 const {s,g,admin}=await miasto(t,5,null,null,true,0,true)
 const typ='udzialUlica',konto=id=>s.zaloguj('id'+id,'bm','zawodnik')
 const a=await konto(10),b=await konto(11),a2=await konto(10),mlody=await konto(0)
 const czytaj={op:'id-czytaj'},ok=(u,q=czytaj)=>s.ok(typ,q,u)
 assert.equal((await s.post(typ,czytaj,admin)).s,403)
 assert.deepEqual(await ok(a,{op:'id-widok'}),{})
 const dane=await ok(a)
 assert.deepEqual(await ok(a2),dane)
 const zapis={op:'id-zapisz',wersja:1,profil:{alias:'Bursztyn',miasto:'Prywatne'}}
 await ok(a,zapis)
 assert.equal((await s.post(typ,zapis,a2)).s,409)
 await ok(mlody)
 const pub={op:'id-pokaz',wersja:2,pola:['alias']}
 assert.equal((await s.post(typ,{...pub,wersja:1},mlody)).s,403)
 assert.equal((await s.post(typ,{...pub,pola:['miasto']},a)).s,403)
 await ok(a,pub)
 const q={op:'id-widok',kod:(await ok(a)).kod}
 assert.deepEqual(await ok(b,q),{alias:'Bursztyn'})
 await ok(a,{...pub,pola:[],wersja:3})
 assert.equal((await s.post(typ,q,b)).s,404)
 const zgoda=async(u,tak)=>ok(u,{op:'id-razem',wersja:(await ok(u)).wersja,tak})
 await zgoda(a,true);assert.equal((await ok(b)).razem,null)
 await zgoda(b,true);assert.equal((await ok(a)).razem.reduce((n,x)=>n+x.metry,0),40000)
 await zgoda(a,false);assert.equal((await ok(b)).razem,null)
 assert.equal((await s.post(typ,{op:'id-foto',slot:'portret'},b)).s,404)
 assert.ok(kopiaPlikow(s.pliki,'id10').some(x=>x.sekcja==='Profil Identity'))
 g.usunKonto(SYSTEM,{konto:'id10',powod:'decyzja-operatora'})
 await s.ok(typ,{op:'plan'},admin)
 assert.deepEqual(pozostalosci(s.pliki,'id10'),[])
 assert.throws(()=>g.utworzKonto(SYSTEM,{id:'id10',nazwa:'Nowa osoba'}))
 g.utworzKonto(SYSTEM,{id:'nowa14',nazwa:'Filip'})
 g.nadajRole('ewa',{org:'bm',konto:'nowa14',rola:'zawodnik'})
 const nowa=await s.zaloguj('nowa14','bm','zawodnik')
 const profil=await ok(nowa)
 assert.notEqual(profil.nr,dane.nr)
 assert.deepEqual(profil.archiwum,[])
 assert.deepEqual((await s.ok('treningi',{},nowa)).wpisy,[])
})
test('Identity • archiwum bez powielania startów i bez styku z grudniem One',()=>{
 for(let i=0;i<13;i++){
  const a=archiwum(i)
  assert.equal(new Set(a.map(x=>x.utc)).size,a.length)
  assert.ok(a.every(x=>x.utc<Date.UTC(2026,11,1)))
 }
})
import {zbierz,licz} from './miasto/album.mjs'
test('Identity • zakres kart nie mnoży treningów i miesięcy',t=>{
 for(const n of [100,1000,5000,10000]){
  const a=archiwum(12,n),p=performance.now(),mem=process.memoryUsage().heapUsed
  const m=zbierz({archiwum:a,wpisy:[]},{biegi:[],historia:[]})
  const delta=process.memoryUsage().heapUsed-mem
  t.diagnostic(JSON.stringify({n,ms:performance.now()-p,roznicaStertyB:delta,rozmiarB:Buffer.byteLength(JSON.stringify(a)),wydarzenia:m.os.length}))
  assert.equal(m.total.ile,n)
  assert.equal(m.lata.reduce((s,k)=>s+licz(m.okresy.get(k)).m,0),m.total.m)
  assert.equal(m.total.m,a.reduce((s,x)=>s+x.metry,0))
  assert.equal(m.total.starty,a.filter(x=>x.start).length)
 }
})
import {execFileSync} from 'node:child_process'
test('Identity • prywatne JPEG, dekodowanie, metadane i usunięcie',async t=>{
 const {s}=await miasto(t,5,null,null,true,0,true)
 const a=await s.zaloguj('id1','bm','zawodnik'),b=await s.zaloguj('id2','bm','zawodnik')
 const typ='udzialUlica',ok=(q,u=a)=>s.ok(typ,q,u)
 const obraz=execFileSync(process.platform==='win32'?'python.exe':'python3',['-I','-c',"from PIL import Image; import sys; Image.new('RGB',(16,16),'orange').save(sys.stdout.buffer,'JPEG')"])
 const jpeg=Buffer.concat([obraz.subarray(0,2),Buffer.from([255,254,0,10]),Buffer.from('GPS-test'),obraz.subarray(2)])
 const {wersja}=await ok({op:'id-czytaj'})
 const zapis={op:'id-obraz',slot:'portret',nr:0,koniec:true,wersja}
 assert.equal((await s.post(typ,{...zapis,czesc:'YWJj'},a)).s,415)
 await ok({...zapis,czesc:jpeg.toString('base64')})
 const q={op:'id-foto',slot:'portret'}
 assert.equal(Buffer.from((await ok(q)).jpeg,'base64').includes('GPS-test'),false)
 assert.equal((await s.post(typ,q,b)).s,404)
 await ok({...zapis,wersja:wersja+1,usun:true})
 assert.equal((await s.post(typ,q,a)).s,404)
})
import {tabela,wynik} from './miasto/album.mjs'
import {zestaw} from './rekordy.mjs'
test('Identity • wynik i poprzedni rekord bez mieszania klas One',()=>{
 const z=['zawody','trening','bieżnia','world'].flatMap(zrodlo=>[1,2].map(n=>({zrodlo,dzien:'2026-01-0'+n,metry:800,setne:22001-n*100})))
 const r=tabela({dystanse:zestaw(z,'2026-12-23')})
 assert.equal(r.length,4)
 for(const x of r){
  assert.equal(wynik(x.zyciowy),'00:03:38,01')
  assert.equal(x.poprzedni.setne,21901)
 }
})
test('Director • brak historii demo, odrębne konta, role i organizacje',async t=>{
 const {s,g}=await miasto(t,5,null,null,true,0,true,true)
 const typ='udzialUlica',q={op:'id-czytaj'}
 const konto=id=>s.zaloguj('id'+id,'bm','zawodnik')
 assert.equal(archiwum(6).length,188)
 const a=await konto(6),b=await konto(7)
 const adam=await s.ok(typ,q,a),ola=await s.ok(typ,q,b)
 assert.notEqual(adam.nr,ola.nr)
 assert.equal(ola.profil.alias,'Ola')
 assert.deepEqual(adam.archiwum,[])
 assert.deepEqual(ola.archiwum,[])
 assert.deepEqual((await s.ok('treningi',{},a)).wpisy,[])
 assert.deepEqual(await s.ok(typ,q,await konto(6)),adam)
 await s.ok(typ,q,await konto(9))
 g.nadajRole('jan',{org:'inne',konto:'id6',rola:'zawodnik'})
 for(const u of [await s.zaloguj('id9','bm','trener'),await s.zaloguj('id6','inne','zawodnik')])
   assert.ok([403,404].includes((await s.post(typ,q,u)).s))
})
test('Director III • Genesis wybiera właściciela, organizację i rolę, blokada ma pierwszeństwo',async()=>{
 const {identity}=await import('./miasto/identity-db.mjs')
 const {DatabaseSync}=await import('node:sqlite')
 const db=new DatabaseSync(':memory:')
 try{
  const wymagaj=(v,kod)=>{if(!v)throw Error(String(kod))}
  const port=organizacja=>identity(db,{organizacja,wymagaj,p:{},obsada:new Map([['filip','Filip']])})
  const profil=port('swietlik')
  const k={konto:'filip',rola:'zawodnik',org:'swietlik'}
  const q={op:'id-czytaj'}
  const f=profil(k,q)
  assert.equal(f.profil.alias,'Filip')
  for(const zmiana of [{org:'bm'},{rola:'wlasciciel'},{rola:'trener'},{zablokowane:true}]){
   for(const body of [q,{op:'id-zapisz',wersja:1,profil:{alias:'X'}}])
    assert.throws(()=>profil({...k,...zmiana},body),/403/)
  }
  assert.throws(()=>port(undefined)(k,q),/403/)
  const obcy=port('inna')({...k,org:'inna'},q)
  assert.notEqual(obcy.nr,f.nr)
  assert.deepEqual(profil(k,{...q,konto:'kasia',org:'inna'}),f)
 }finally{db.close()}
})
