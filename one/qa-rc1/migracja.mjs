import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {spawnSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
const modul=n=>import(pathToFileURL(join(process.cwd(),'one',n+'.mjs')))
const {archiwum}=await modul('heritage/przeniesienie')
const {wyzwania}=await modul('odznaki')
const konta=['a','b'].map(org=>({uid:'ola',org,athlete:'z',proba:true}))
const zdarzenia=konta.flatMap(k=>{
  const wpis=(rodzaj,nr,d,autor='z')=>({...k,id:rodzaj+'-'+nr,rodzaj,autor,
    widocznosc:rodzaj==='tablica'?'grupa':'prywatny',dane:{czas:Date.UTC(2026,1,nr),klucz:rodzaj,nr,...d}})
  return [
    ...['publikacja','reakcja','wsparcie','wycofanie'].map((stan,i)=>wpis('tablica',i+1,{stan,zasieg:'grupa'},i===1||i===2?'inna':'z')),
    ...['przyznana','unieważniona','przyznana'].map((status,i)=>wpis('próba',i+1,{status,id:'pierwszy_krok',wersja:i+1,zrodlo:'import'},'system')),
    wpis('wyzwanie',1,{...wyzwania[0],klucz:wyzwania[0].id}),
    wpis('world',1,{stan:'archiwum',zrodlo:'symulacja',zaliczono:false})
  ]
})
const z={konta,zdarzenia}
if(process.argv[2]==='--przerwij-qa'){
  const a=archiwum(process.argv[3])
  a.przenies('qa',z,n=>{if(n===11)process.exit(79)})
}else test('QA04 pełna zgodność obu organizacji, awaria, wznowienie, kopia, rollback',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'qa-mig-')),cel=join(dir,'cel.db'),kopia=join(dir,'kopia.db')
  const proces=spawnSync(process.execPath,[process.argv[1],'--przerwij-qa',cel],{timeout:20000})
  assert.equal(proces.status,79,proces.stderr.toString())
  const a=archiwum(cel)
  try{
    assert.equal(a.porownaj(z).brak.length,18)
    a.schemat(2)
    assert.equal(a.przenies('qa',z),18)
    assert.equal(a.przenies('qa',{konta,zdarzenia:zdarzenia.toReversed()}),0)
    const bledne=structuredClone(z)
    bledne.zdarzenia[2].autor='z'
    assert.throws(()=>a.przenies('qa',bledne))
    assert.equal(a.porownaj(bledne).inne.length,1)
    await a.kopia(kopia)
    a.schemat(1)
    assert.deepEqual(a.porownaj(z),{brak:[],nadmiar:[],inne:[]})
    assert.equal(a.cofnij('qa'),18)
    assert.equal(a.cofnij('qa'),0)
    assert.equal(a.porownaj(z).brak.length,18)
  }finally{a.zamknij()}
  // Porównanie niezależne od raportu migratora, po ponownym otwarciu pliku.
  const db=new DatabaseSync(kopia,{readOnly:true})
  try{
    assert.equal(db.prepare('pragma integrity_check').get().integrity_check,'ok')
    const klucz=x=>JSON.stringify([x.org,x.uid,x.rodzaj,x.id])
    const dane=db.prepare('select dane from archiwum').all().map(w=>JSON.parse(w.dane))
    assert.equal(dane.length,18)
    const oczekiwane=new Map(zdarzenia.map(x=>[klucz(x),x]))
    for(const w of dane){
      assert.deepEqual(w,oczekiwane.get(klucz(w)))
      oczekiwane.delete(klucz(w))
    }
    assert.equal(oczekiwane.size,0)
  }finally{db.close()}
})
