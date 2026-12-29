import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {blokada} from '../update.mjs'
const one=f=>readFileSync(new URL('../../../../../one/'+f,import.meta.url),'utf8')
test('One sprawdza blokadę przed pobraniem i przed nawigacją',()=>{
 const code=one('alpha/mobile/mobile.mjs')
 assert.match(code,/new Event\('one-przed-aktualizacja',\{cancelable:true\}\)/)
 assert.equal(code.match(/await gotowe\(signal\)/g)?.length,2)
})
test('Po utracie widoku blokuj od pierwszej chwili. Stara odpowiedź nie zwalnia treningu',async()=>{
 const win=new EventTarget()
 const mozna=()=>win.dispatchEvent(new Event('one-przed-aktualizacja',{cancelable:true}))
 let x=blokada(win)
 assert.ok(!mozna())
 await x.odtworz(async()=>({v:1,ok:true,stan:'brak'}))
 assert.ok(mozna())
 x.zmiana('trwa')
 assert.ok(!mozna())
 x.zamknij()
 x=blokada(win)
 await x.odtworz(async()=>({v:1,ok:true,stan:'pauza'}))
 assert.ok(!mozna())
 const d=Promise.withResolvers(),pending=x.odtworz(()=>d.promise)
 x.zmiana('trwa')
 d.resolve({v:1,ok:true,stan:'brak'})
 await pending
 assert.ok(!mozna())
 for(const s of ['przerwana','pauza',null]){x.zmiana(s);assert.ok(!mozna())}
 await x.odtworz(async()=>{throw Error()})
 assert.ok(!mozna())
 x.zmiana('zakonczona')
 assert.ok(mozna())
})
test('Panel.kt blokuje lokalne TTF i WebP obecne w pakiet.mjs',()=>{
 const panel=one('android/app/src/main/java/run/biegamy/one/lab/Panel.kt')
 const pakiet=one('android/pakiet.mjs')
 for(const ext of ['ttf','webp']){
   assert.ok(pakiet.includes('.'+ext))
   assert.ok(!panel.includes('"'+ext+'" ->'))
 }
})
