import {wierszeTreningow} from './one/eksport.mjs'
import {cpSync} from 'node:fs'
test('one finished session across clients, retry, edit, withdrawal and cold restore',async t=>{
 const x=await swiat(t),{s}=x,first=await x.wejdz('ola'),l=await x.polacz(first),b=bieg()
 const read=async(stage,session,expected)=>{
  const j=await x.dziennik(session)
  console.log('STATE',stage,j.wersja,j.raport.metry)
  assert.equal(j.raport.metry,expected)
  return j
 }
 await read('pending',first,0)
 await x.wyslij(l,b) // discard the entire first receipt
 const second=await x.wejdz('ola')
 await read('unknown-verified-by-B',second,10000)
 assert.equal((await x.wyslij(l,b)).stan,'zapisany')
 await read('other-account',await x.wejdz('ewa'),0)
 const change=(operacja,wersja,fields={})=>s.ok('koryguj',{operacja,dostawca:'telefon',id:b.sesja,wersja,...fields},second)
 await change('dystans',1,{metry:9901})
 await x.wyslij(l,b)
 const j=await read('correction',second,9901)
 const active=await s.ok('treningi',{},second)
 const rows=wierszeTreningow(active.wpisy)
 assert.equal(rows.length,1);assert.equal(rows[0][3],9.901)
 await change('wycofaj',j.wersja)
 await x.wyslij(l,b)
 const withdrawn=await read('no-resurrection',second,0)
 await change('przywroc',withdrawn.wersja)
 await read('restore',second,9901)
 await s.stop()
 const copy=process.env.d+'/cold-'+randomUUID()
 cpSync(s.katalog,copy,{recursive:true})
 const r=srodowisko(t,{docelowy:true,katalogProby:copy,swiadekProby:copy+'/swiadek-one',telefonBiegu:{zegar:Date.now}})
 await r.start()
 const login=await r.zetonDla('sub-ola')
 const u=(await r.toz(login,{typ:'wejdz',org:'studio',rola:'zawodnik'})).sesja
 const saved=await r.ok('treningi',{},u)
 assert.equal(saved.wpisy.length,1);assert.equal(saved.wpisy[0].metry,9901)
 console.log('RESTORE',saved.wpisy.length,saved.wpisy[0].metry)
})
