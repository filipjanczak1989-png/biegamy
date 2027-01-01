import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {daneWydania,stanProsty} from './prosto.mjs'

function dom(){
  const d=mkdtempSync(join(tmpdir(),'prosto-')),s=join(d,'studio')
  mkdirSync(join(s,'diagnostyka'),{recursive:true})
  writeFileSync(join(s,'stan.json'),'{}');writeFileSync(join(s,'diagnostyka','a.jsonl'),'x')
  const db=new DatabaseSync(join(s,'klub.sqlite'));db.exec('CREATE TABLE biegi(metry INTEGER);INSERT INTO biegi VALUES(5000)');db.close()
  return d
}
const biegi=d=>{const db=new DatabaseSync(join(d,'studio','klub.sqlite'),{readOnly:true});try{return db.prepare('SELECT metry FROM biegi').all().map(x=>x.metry)}finally{db.close()}}
const dopisz=(d,m)=>{const db=new DatabaseSync(join(d,'studio','klub.sqlite'));db.prepare('INSERT INTO biegi VALUES(?)').run(m);db.close()}

test('kopia przed startem powstaje tylko po zmianie, a powrót zostawia obecne dane obok',()=>{
  const d=dom();let t=Date.now()+1000
  const k=daneWydania(d,{teraz:()=>t})
  assert.equal(k.stan().kopia,null);assert.ok(k.gdyTrzeba());assert.equal(k.stan().kopia,t)
  assert.equal(k.gdyTrzeba(),null,'bez zmian drugiej kopii nie ma')
  dopisz(d,10000);t+=60000;k.przywroc()
  assert.deepEqual(biegi(d),[5000])
  const obok=readdirSync(d).find(n=>n.startsWith('studio-przed-'));assert.ok(obok)
  const db=new DatabaseSync(join(d,obok,'klub.sqlite'),{readOnly:true});assert.equal(db.prepare('SELECT count(*) n FROM biegi').get().n,2);db.close()
})
test('zmieniona, niepełna i przerwana kopia nie jest „ostatnią sprawdzoną”, a dane zostają',()=>{
  const d=dom();let t=Date.parse('2027-01-01T10:00:00Z');const k=daneWydania(d,{teraz:()=>t}),n=k.kopia()
  t+=60000;mkdirSync(join(d,'kopie','20270101-100100','studio'),{recursive:true})
  assert.equal(k.stan().kopia,Date.parse('2027-01-01T10:00:00Z'),'katalog bez kopia.json to przerwana kopia')
  writeFileSync(join(d,'kopie',n,'studio','stan.json'),'{"x":1}')
  assert.throws(()=>k.przywroc(),e=>e.code==='KOPIA');assert.deepEqual(biegi(d),[5000])
  const pusty=daneWydania(mkdtempSync(join(tmpdir(),'prosto-')));assert.throws(()=>pusty.kopia(),e=>e.code==='KOPIA');assert.throws(()=>pusty.przywroc(),e=>e.code==='KOPIA');assert.equal(pusty.gdyTrzeba(),null)
})
test('uszkodzonej bazy nie nazywamy sprawdzoną kopią',()=>{
  const d=dom();writeFileSync(join(d,'studio','genesis.sqlite'),Buffer.concat([readFileSync(join(d,'studio','klub.sqlite')).subarray(0,4096),Buffer.alloc(4096,7)]))
  const k=daneWydania(d);assert.throws(()=>k.kopia());assert.equal(k.stan().kopia,null)
})
test('zostaje dziesięć ostatnich kopii',()=>{
  const d=dom();let t=Date.parse('2027-01-01T10:00:00Z');const k=daneWydania(d,{teraz:()=>t})
  for(let i=0;i<13;i++){k.kopia();t+=60000}
  assert.equal(readdirSync(join(d,'kopie')).length,10);assert.ok(!existsSync(join(d,'kopie','20270101-100000')))
})
test('karta: nominowana to nie dopuszczona, a o Wiesławie w starszej wersji mówimy przed powrotem',()=>{
  const info={sha:'a',kandydat:'b',lista:[{sha:'b',wersja:'1.4.7',stan:'kandydat'},{sha:'a',wersja:'1.4.6',stan:'odrzucone'}]}
  const s=stanProsty({info,gotowy:false,dziala:false,dane:null})
  assert.deepEqual([s.nominowana,s.zainstalowana,s.dopuszczona,s.wczesniej],['1.4.7',null,null,{wersja:'1.4.6',stan:'odrzucone',wieslaw:true}])
  assert.equal(stanProsty({info:{...info,lista:[info.lista[0],{sha:'a',wersja:'1.4.10',stan:'dopuszczone'}]},gotowy:true}).wczesniej.wieslaw,false)
  assert.deepEqual(stanProsty({info:null,gotowy:false}).nominowana,null)
})
