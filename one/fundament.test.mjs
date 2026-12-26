import test from 'node:test'
import assert from 'node:assert/strict'
import {kontekstPytania,sprawdz} from './czeslaw/kontekst.mjs'
import {edukacja,wiedza} from './czeslaw/wiedza.mjs'
import {symulacja} from './fundament/atrapy.mjs'
const dzis='2026-12-23'
const ctx=kontekstPytania(async n=>n==='cel-tygodnia'?{metry:30000,wersja:3}:null,dzis)
test('Wiedza publiczna i granice',()=>{
 assert.equal(new Set(wiedza.map(w=>w.dzial)).size,18)
 for(const x of wiedza){
  assert.ok(Object.values(x).every(Boolean)&&x.zrodla.every(z=>/^https:\/\/pubmed.ncbi.nlm.nih.gov\/\d+\/$/.test(z)))
  assert.equal(edukacja('Rozwiń',x.id).id,x.id)
 }
 assert.equal(edukacja('Wyjaśnij mój ból po interwałach'),null)
})
test('Fakt bez tekstu użytkownika i bez prawa do wykonania',async()=>{
 const f=await ctx.fakt('cel')
 for(const d of [{wartosc:67000},{jednostka:'km'},{id:'plan'},{id:'ostatni'},{dzien:'2026-02-30'},{teza:'jesteś zdrowy'},{zapisano:true}]){
   assert.equal(sprawdz(f,{...f,...d}).ok,false)
 }
 assert.equal(sprawdz(await ctx.fakt('plan'),f).ok,false)
 assert.equal(await kontekstPytania(async()=>({metry:-1}),dzis).fakt('cel'),null)
 assert.equal(await ctx.fakt('constructor'),null)
 assert.equal(await ctx.fakt('ostatni'),null)
})
test('Ten sam router, pięć wariantów i izolowane usterki',async()=>{
 for(const t of ['lokalny','serwer','zewnetrzny','reguly','offline']){
   const w=await symulacja(t).pytaj(ctx,'cel')
   assert.match(w.tresc,/30 km/)
   assert.equal(w.tryb,t==='offline'?'reguly':t)
 }
 for(const a of ['siec','opoznienie','niedostepny','odpowiedz','budzet']){
   const s=symulacja('serwer',a),w=await s.pytaj(ctx,'cel')
   assert.equal(w.tryb,'reguly')
   assert.doesNotMatch(w.tresc,/67/)
   assert.equal(s.router.stan().dostawcy[0].wolanDzis,a==='budzet'?0:1)
 }
 for(const a of ['uprawnienia','narzedzie'])assert.equal((await symulacja('lokalny',a).pytaj(ctx,'cel')).ok,false)
})
