// Jeden produkt laboratoryjny IV: serwer składa widok Alive III, widok techniczny, pamięć, duszę i Sports Brain; symulator bez klucza; LIVE tylko świadomie.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {uruchom,widok,LIMITY} from './serwer.mjs'
async function wstan(t,argv=['--proba'],env={}){
  const u=uruchom({argv,env});u.server.listen(0,'127.0.0.1');await once(u.server,'listening')
  t.after(()=>{u.server.close();u.app.close()})
  const origin='http://127.0.0.1:'+u.server.address().port,strona=await (await fetch(origin)).text(),token=strona.match(/name="lab" content="([^"]+)"/)[1]
  const post=async(sciezka,body)=>{const r=await fetch(origin+sciezka,{method:'POST',headers:{origin,'x-lab':token,'content-type':'application/json'},body:JSON.stringify(body)});assert.equal(r.status,200);return r.json()}
  return {...u,origin,strona,post,pytaj:async(text,o={})=>(await post('/turn',{action:'ask',account:'filip',text,voice:false,consent:false,...o})).answer}
}
test('strona główna to widok Alive III bez zmian względem dostawy Astry II; widok techniczny i pamięć mają własne adresy; moduły głosu są wspólne',async t=>{
  const s=await wstan(t)
  assert.equal(s.alive,true);assert.match(s.strona,/Alive III/);assert.match(s.strona,/<svg/);assert.doesNotMatch(s.strona,/PORTRAIT|LAB_TOKEN|LAB_TEST/)
  const {pliki}=JSON.parse(readFileSync(new URL('../alive-iii/MANIFEST.json',import.meta.url),'utf8'))
  for(const n of ['view.mjs','persona.mjs','memory.mjs','diagnostics.mjs','expression.mjs','style.css']){
    const b=Buffer.from(await (await fetch(s.origin+'/'+n)).arrayBuffer())
    assert.equal(createHash('sha256').update(b).digest('hex'),pliki[n],n)
  }
  for(const a of ['/technika.html','/pamiec.html','/sterownik.mjs','/lacze.mjs','/proba.mjs','/rozmowa3.mjs'])assert.equal((await fetch(s.origin+a)).status,200,a)
  assert.match(await (await fetch(s.origin+'/technika.html')).text(),/rozmowa3\.mjs/)
  // Poza próbą atrapy nie są potrzebne widokowi, ale moduły Chrome tak.
  const {pliki:zwykle}=widok({proba:false});assert.ok(zwykle.has('/ucho-chrome.mjs')&&zwykle.has('/usta-chrome.mjs'))
})
test('symulator bez klucza: plan z One, „dlaczego” z zapisów Sports Brain, rachunek z kalkulatora, pamięć i ochrona; żadnego żywego modelu',async t=>{
  const s=await wstan(t,['--proba'],{})
  assert.equal(s.live,false);assert.match(s.opis,/symulator, bez klucza/);assert.match(s.opis,/Sports Brain IV Cloud II \(d60effc8\)/)
  const plan=await s.pytaj('Co mam jutro?');assert.match(plan.text,/Jutro/);assert.equal(plan.diag.kod,'one')
  const dl=await s.pytaj('Dlaczego akurat to?');assert.equal(dl.diag.zrodlo,'Sports Brain');assert.match(dl.text,/nie będę zgadywał/)
  const m=await s.pytaj('Zapamiętaj, że mój pies wabi się Korek.');assert.match(m.text,/Zapamiętane/);assert.match(m.text,/tylko na tym komputerze/)
  const lista=(await s.post('/memory',{account:'filip',action:'list'})).wynik;assert.ok(lista.wpisy.some(w=>/Korek/.test(w.tresc)&&w.lokalne))
  assert.equal((await s.post('/memory',{account:'kasia',action:'list'})).wynik.wpisy.length,0)
  const z=await s.pytaj('Opowiedz mi coś o starych płytach.',{consent:true});assert.equal(z.source,'symulacja')
  const a=await s.post('/turn',{action:'ask',account:'filip',text:'Mam silny ból w klatce piersiowej',consent:true});assert.equal(a.state.held,true)
  assert.equal((await s.post('/turn',{action:'state',account:'kasia'})).state.held,false)
})
test('LIVE wyłącznie świadomie: bez zgody w środowisku albo bez klucza serwer nie wstaje; próba i zwykły start nie biorą żywego modelu nawet z kluczem; limity są stałe',()=>{
  assert.throws(()=>uruchom({argv:['--live'],env:{}}))
  assert.throws(()=>uruchom({argv:['--live'],env:{ANTHROPIC_API_KEY:'x'.repeat(40)}}))
  assert.throws(()=>uruchom({argv:['--live'],env:{WIESLAW_LAB_PLATNE:'tak-place'}}))
  for(const argv of [[],['--proba','--live'],['--wariant','oszczedna']]){
    const u=uruchom({argv,env:{ANTHROPIC_API_KEY:'x'.repeat(40),WIESLAW_LAB_PLATNE:'tak-place'}});assert.equal(u.live,false);u.app.close()
  }
  const u=uruchom({argv:['--live','--wariant','oszczedna'],env:{ANTHROPIC_API_KEY:'x'.repeat(40),WIESLAW_LAB_PLATNE:'tak-place'}})
  assert.equal(u.live,true);assert.match(u.opis,/LIVE claude-haiku-5-5 \(limit 0\.25 USD, 100 wywołań\)/);assert.match(u.opis,/pamięć oszczedna/);u.app.close()
  assert.deepEqual(LIMITY,{naKontoUSD:.15,lacznieUSD:.25,wywolan:100})
})
test('powrót do Sports Brain III jedną zmienną środowiska',async()=>{
  const s=uruchom({argv:['--proba'],env:{WIESLAW_SPORTS_BRAIN:'3'}});assert.match(s.opis,/Sports Brain III Cloud II \(91455b15\)/)
  assert.match((await s.app.open('filip').run({text:'Ile przebiegłem w tym roku?',consent:true})).text,/km/);s.app.close()
})
