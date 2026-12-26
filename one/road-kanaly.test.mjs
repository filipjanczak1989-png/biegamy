import test from 'node:test'
import assert from 'node:assert/strict'
import {kanaly,suma,opis,dopusc} from './convergence/kanaly.mjs'
test('Centrum • przypięcie niezależne od manifestu i paczki, powrót tylko do wskazanej wersji',()=>{
 const a='a'.repeat(40),b='b'.repeat(40),plik=Buffer.from('próba')
 const baza={czyste:true,wydanie:b,node:'24.12.0',moduly:[{id:'one'}],dostawy:[{nazwa:'GC III',sha:a}],skladniki:{brak:[],zmienione:[],rozbieznosci:0}}
 assert.throws(()=>opis({...baza,czyste:false},plik))
 const m=opis(baza,plik)
 for(const kanal of kanaly){
  const wpis={...m,kanal,zatwierdzenie:'APPROVED',odbior:'PASS'},json=JSON.stringify(wpis)
  const p={obecny:a,node:baza.node,kanal,zaufanyManifest:suma(json)}
  assert.equal(dopusc(json,plik,p),['ALPHA','BETA CANDIDATE','BETA'].includes(kanal))
  for(const z of [{obecny:b},{node:'24.0.0'},{kanal:'inny'},{zaufanyManifest:null}]){
    assert.equal(dopusc(json,plik,{...p,...z}),false)
  }
  for(const z of [{zatwierdzenie:'PENDING'},{odbior:'FAIL'},{baza:{...m.baza,migracje:['nowa']}},{powrot:b}]){
    const j=JSON.stringify({...wpis,...z})
    assert.equal(dopusc(j,plik,{...p,zaufanyManifest:suma(j)}),false)
  }
  assert.equal(dopusc(json,Buffer.from('inna'),p),false)
  assert.equal(dopusc(json+' ',plik,p),false)
 }
})

import {swiat} from './convergence/swiat-fit.mjs'
import {wylaczeniaCore} from './convergence/kanaly.mjs'
test('Profil Core • zamknięte polecenia i ekrany, plan dostępny, powrót dopiero po zmianie konfiguracji',async t=>{
  let wylaczone=wylaczeniaCore
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',wylaczone:()=>wylaczone}})
  for(const on of [false,true,false]){
    if(on||wylaczone.length===0){
      wylaczone=on?[]:wylaczeniaCore
      await x.restart()
    }
    const a=await x.wejdz('ania')
    assert.equal(await x.st('tydzienPlanu',{},a),200)
    assert.equal((await fetch(x.s.adres()+'/world/index.html')).status,on?200:503)
    assert.equal(await x.st('czeslawStart',{miejsce:'ogolne'},a),on?200:503)
    if(!on){
      for(const nazwa of ['bulwar.mjs','soul.mjs','soul-city.mjs','kronika.mjs','siec.mjs','soul.css','sieci.css']){
        const r=await fetch(x.s.adres()+'/miasto/'+nazwa)
        assert.equal(r.status,['siec.mjs','soul.css','sieci.css'].includes(nazwa)?403:200,nazwa)
        await r.text()
      }
    }
    if(!on)for(const n of ['studioOs','atlas','arena','udzialUlica','wynikGry'])assert.equal(await x.st(n,{},a),503,n)
  }
})
