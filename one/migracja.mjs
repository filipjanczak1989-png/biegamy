// Tylko fikcyjne dane. Nie ma połączenia, odczytu plików ani zapisu do bazy.
import assert from 'node:assert/strict'
const relacje={
  konta:[],organizacje:[],czlonkostwa:['konta','organizacje'],
  plany:['czlonkostwa'],treningi:['plany'],posilki:['konta'],
  odznaki:['konta'],wydarzenia:[],relacje:['konta','znajomy']
}
function indeks(tabele){
  assert.deepEqual(Object.keys(tabele).sort(),Object.keys(relacje).sort())
  const mapa=new Map()
  for(const [typ,pola] of Object.entries(relacje)){
    const wiersze=tabele[typ]
    const wgId=new Map()
    for(const w of wiersze){
      assert.match(w.id,/^test-\d+$/)
      assert.ok(!wgId.has(w.id),'Powtórzony identyfikator')
      for(const pole of pola){
        const obca=mapa.get(pole==='znajomy'?'konta':pole)
        assert.ok(obca.has(w[pole]),'Brak powiązania')
      }
      wgId.set(w.id,structuredClone(w))
    }
    mapa.set(typ,wgId)
  }
  return mapa
}
export function migracja(zrodlo){
  assert.equal(zrodlo.wersja,1)
  assert.equal(zrodlo.tryb,'syntetyczny')
  const kopia=structuredClone(zrodlo)
  const v2=indeks(kopia.tabele)
  const odtworz=()=>Object.fromEntries([...v2].map(([typ,wiersze])=>[typ,structuredClone([...wiersze.values()])]))
  const sprawdz=()=>{
    const tabele=odtworz()
    indeks(tabele)
    assert.deepEqual(tabele,kopia.tabele)
    return Object.fromEntries(Object.entries(tabele).map(([k,v])=>[k,v.length]))
  }
  return {wersja:2,v2,sprawdz,wycofaj:()=>structuredClone(kopia)}
}
