import {test} from 'node:test'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {symulacja} from './symulacja.mjs'
test('Symulacja 93 dni: Filip i Kasia, dziennik, analiza, trendy, raporty i dane Wiesława zgodne z kalkulatorem',async t=>{
  const w=await symulacja(t)
  if(process.env.ESC_ZAPIS)writeFileSync(process.env.ESC_ZAPIS,JSON.stringify({sprawdzen:w.wiersze.length,zgodnych:w.wiersze.filter(x=>x.zgodne).length,zdarzenia:w.zdarzenia,liczby:w.liczby,niezgodne:w.wiersze.filter(x=>!x.zgodne).map(x=>({nazwa:x.nazwa,miara:x.miara,oczekiwane:x.oczekiwane.slice(0,600),wynik:x.wynik.slice(0,600)}))},null,1)+'\n')
  assert.deepEqual(w.wiersze.filter(x=>!x.zgodne).map(x=>x.nazwa+' | '+x.miara+' | oczekiwane '+x.oczekiwane.slice(0,300)+' | wynik '+x.wynik.slice(0,300)),[])
  assert.ok(w.wiersze.length>=60)
  for(const o of Object.values(w.zdarzenia))for(const k of ['biegi zapisane','aktywności poza biegiem','korekty dystansu','korekty czasu','wycofania','wycofania z przywróceniem','powtórzenia rozpoznane','restarty serwera'])assert.ok(o[k]>0,k)
})
