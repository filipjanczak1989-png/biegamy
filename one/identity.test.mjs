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
})
test('Identity • archiwum bez powielania startów i bez styku z grudniem One',()=>{
 for(let i=0;i<13;i++){
  const a=archiwum(i)
  assert.equal(new Set(a.map(x=>x.utc)).size,a.length)
  assert.ok(a.every(x=>x.utc<Date.UTC(2026,11,1)))
 }
})
