import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {parowanie,PROB_NA_MINUTE,URZADZEN_NA_OSOBE,URZADZENIE_MS,ZAPROSZENIE_MS} from './parowanie.mjs'

test('jednorazowy kod, upływ, inny profil i koniec ważności urządzenia',()=>{
  let t=0
  const p=parowanie({teraz:()=>t})
  assert.throws(()=>p.zapros('admin'))
  const a=p.zapros('filip')
  assert.match(a,/^[A-Z2-9]{5}-[A-Z2-9]{5}$/)
  assert.throws(()=>p.potwierdz(a,'kasia'))
  assert.throws(()=>p.potwierdz(a,'filip'),'kod po nieudanej próbie nie działa drugi raz')
  const b=p.zapros('kasia')
  t+=ZAPROSZENIE_MS
  assert.throws(()=>p.potwierdz(b,'kasia'))
  t+=60001
  const c=p.zapros('kasia'),s=p.potwierdz(c.toLowerCase().replace('-',' '))
  assert.throws(()=>p.potwierdz(c,'kasia'))
  assert.doesNotThrow(()=>p.wniosek(s,()=>{}))
  const pierwszy=p.zapros('filip'),drugi=p.zapros('filip')
  assert.throws(()=>p.potwierdz(pierwszy),'nowe zaproszenie unieważnia poprzednie')
  assert.doesNotThrow(()=>p.potwierdz(drugi))
  t+=URZADZENIE_MS
  assert.throws(()=>p.wniosek(s,()=>{}))
  assert.deepEqual(p.lista(),[])
})
test('dwa telefony jednej osoby są niezależne: odwołanie jednego nie rusza drugiego ani drugiej osoby',()=>{
  const p=parowanie(),polacz=(id,nazwa)=>p.potwierdz(p.zapros(id),id,{nazwa}),dziala=z=>{try{p.wniosek(z,()=>{});return true}catch{return false}}
  const a=polacz('filip','Android'),b=polacz('filip','iPhone'),k=polacz('kasia','iPhone')
  assert.deepEqual(p.lista().map(u=>[u.id,u.nazwa]),[['filip','Android'],['filip','iPhone'],['kasia','iPhone']])
  assert.doesNotMatch(JSON.stringify(p.lista()),/skrot|[a-f0-9]{64}/)
  assert.equal(p.odwolaj(p.lista()[0].nr),true)
  assert.equal(p.odwolaj('nieznany'),false)
  assert.deepEqual([a,b,k].map(dziala),[false,true,true])
  assert.equal(p.rozlacz(b),true)
  assert.deepEqual([a,b,k].map(dziala),[false,false,true])
  assert.equal(p.wyloguj('kasia'),1)
  assert.equal(dziala(k),false)
  // Najstarszy telefon ustępuje, gdy jest ich za dużo.
  const wiele=Array.from({length:URZADZEN_NA_OSOBE+1},()=>polacz('filip'))
  assert.deepEqual(wiele.map(dziala),[false,...Array(URZADZEN_NA_OSOBE).fill(true)])
})
test('zgadywanie kodu kończy wszystkie zaproszenia',()=>{
  let t=0
  const p=parowanie({teraz:()=>t}),kod=p.zapros('filip')
  for(let i=0;i<PROB_NA_MINUTE;i++){assert.throws(()=>p.potwierdz('AAAAA-AAAAA'));t+=100}
  assert.throws(()=>p.potwierdz(kod))
})
test('telefon zostaje połączony po ponownym uruchomieniu serwera, a w pliku nie ma niczego, czym dałoby się wejść',()=>{
  const plik=join(mkdtempSync(join(tmpdir(),'para-')),'telefony.json'),p=parowanie({plik}),znak=p.potwierdz(p.zapros('kasia')),drugi=p.potwierdz(p.zapros('filip'))
  const zapis=readFileSync(plik,'utf8')
  assert.ok(!zapis.includes(znak)&&!zapis.includes(drugi))
  const po=parowanie({plik})
  assert.equal(po.wniosek(znak,()=>po.osoby([{konto:'kasia'},{konto:'filip'}])[0].konto),'kasia')
  po.wyloguj('kasia')
  const trzeci=parowanie({plik})
  assert.throws(()=>trzeci.wniosek(znak,()=>{}),'odwołanie też przeżywa ponowne uruchomienie')
  assert.doesNotThrow(()=>trzeci.wniosek(drugi,()=>{}))
})
test('dowód wejścia jest tylko dla właściciela telefonu, podpisany i związany z chwilą parowania',()=>{
  let t=1000
  const p=parowanie({teraz:()=>t}),znak=p.potwierdz(p.zapros('kasia'))
  assert.equal(p.dowod(),null,'poza żądaniem telefonu nie ma dowodu')
  t+=3600000
  const d=p.wniosek(znak,()=>p.dowod()),w=p.dostawca.sprawdz(d)
  assert.deepEqual([w.konto,w.poziom,w.kiedy],['kasia','aal2',1000])
  assert.equal(p.dostawca.sprawdz(d.slice(0,-2)+'xx'),null)
  assert.equal(parowanie().dostawca.sprawdz(d),null,'dowód z innego uruchomienia nie działa')
  t+=36*60000
  assert.equal(p.dostawca.sprawdz(d),null)
})
test('przeplatane żądania, odwołanie w trakcie, domyślna odmowa',async()=>{
  const p=parowanie(),konta=['filip','kasia','admin'].map(konto=>({konto}))
  const [a,b]=konta.slice(0,2).map(({konto})=>p.potwierdz(p.zapros(konto),konto))
  assert.deepEqual(p.osoby(konta),[])
  await Promise.all([a,b].map((s,i)=>p.wniosek(s,async()=>{
    await Promise.resolve()
    assert.deepEqual(p.osoby(konta),[konta[i]])
    assert.equal(p.doOne(),s)
    p.wyloguj(konta[i].konto)
    assert.throws(()=>p.doOne())
    assert.deepEqual(p.osoby(konta),[])
    assert.equal(p.dowod(),null)
  })))
})
