// Ekonomia rozmowy: wariant oszczędny nie może pamiętać gorzej ani wysyłać więcej niż referencyjny; pamięć podręczna tylko przy żywym modelu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from './umysl.mjs'
import {DNA,DNA_RDZEN} from './dna.mjs'
import {KONFIGURACJE} from './pamiec.mjs'
import {przebieg,oszacuj} from './ekonomia.mjs'

test('wariant oszczędny: te same limity pamięci co długi, te same trafienia sond po dniach i miesiącach, mniej znaków; długi zostaje wariantem referencyjnym',async()=>{
  const {dluga,oszczedna}=KONFIGURACJE
  for(const k of ['pary','znakowTury','wspomnien','epizodow','watkow','zartow','kart'])assert.equal(oszczedna[k],dluga[k],k)
  const d=await przebieg('dluga'),o=await przebieg('oszczedna'),traf=p=>p.sondy.filter(s=>s.wKontekscie||s.lokalnie).map(s=>s.dzien+':'+s.klucz)
  assert.deepEqual(traf(o),traf(d));assert.ok(traf(d).length>=29)
  assert.deepEqual(o.drogi,d.drogi)
  assert.ok(d.wywolania.every(w=>w.system===DNA)&&o.wywolania.every(w=>w.system===DNA_RDZEN))
  const zd=oszacuj(d.wywolania,{cache:false}),zo=oszacuj(o.wywolania,{cache:false})
  assert.ok(zo.znakow<zd.znakow*.85,zo.znakow+' / '+zd.znakow)
  // Szacunek z pamięcią podręczną (niepotwierdzony na żywo): co najmniej 30 procent taniej niż wariant referencyjny bez niej.
  assert.ok(oszacuj(o.wywolania).usdZCache<zd.usdBezCache*.7)
  // Żadne zdanie nie stoi w bloku kontekstu dwa razy.
  for(const w of o.wywolania){const l=w.ostatnia.split('\n').filter(x=>x.startsWith('- (')).flatMap(x=>x.replace(/^- \([^)]*\) /,'').split(' | '));assert.equal(new Set(l).size,l.length,w.ostatnia)}
})
test('rozmowa skracana porcjami: początek historii jest stały przez kolejne tury, a przy turze co turę się przesuwa (wariant referencyjny)',async()=>{
  const tury=Array.from({length:40},(_,i)=>({dzien:0,tekst:'Na spacerze widziałem ptaka numer '+i+'.'}))
  const stale=async k=>{const w=(await przebieg(k,tury)).wywolania.slice(-12);let n=0;for(let i=1;i<w.length;i++)if(w[i].historia.slice(0,w[i-1].historia.length).join('|')===w[i-1].historia.join('|'))n++;return n}
  assert.ok(await stale('oszczedna')>=9);assert.equal(await stale('dluga'),0)
})
test('znaczniki pamięci podręcznej idą tylko do żywego modelu i nie zmieniają treści; w symulacji żądanie ma zwykłą postać',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'ekon-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const tresc=b=>JSON.stringify([typeof b.system==='string'?b.system:b.system.map(x=>x.text).join(''),b.messages.map(m=>typeof m.content==='string'?m.content:m.content.map(x=>x.text).join(''))])
  const ciala={}
  for(const live of [false,true]){
    const bodies=[],engine={model:'claude-haiku-5-5',live,left:()=>50,ask:async b=>{bodies.push(b);return {text:'No i dobrze.',cost:0,input:10,output:5}}}
    let czas=Date.parse('2026-12-01T08:00:00Z')
    const app=lab({path:join(dir,'db'+live),engine,now:()=>czas,cap:1,total:5,soul:dusza({konfiguracja:'oszczedna',refleksjaModelu:false})}),r=app.open('filip')
    for(const z of ['trwala','kontekst','sport'])r.memory.ustawZgode(z,true)
    for(const x of ['Mój pies wabi się Korek.','Lubię jazz.','Co u mnie słychać?']){czas+=20000;await r.run({text:x,consent:true})}
    app.close();ciala[live]=bodies
  }
  assert.equal(ciala.true.length,3);assert.equal(ciala.false.length,3)
  assert.equal(typeof ciala.false[2].system,'string');assert.ok(ciala.false[2].messages.every(m=>typeof m.content==='string'))
  const b=ciala.true[2]
  assert.deepEqual(b.system,[{type:'text',text:DNA_RDZEN,cache_control:{type:'ephemeral'}}])
  assert.deepEqual(b.messages.at(-2).content[0].cache_control,{type:'ephemeral'})
  assert.equal(typeof b.messages.at(-1).content,'string')
  assert.equal(JSON.stringify(b).split('cache_control').length-1,2)
  assert.equal(tresc(b),tresc(ciala.false[2]))
  // Wariant referencyjny nie dostaje znaczników, dopóki ktoś ich świadomie nie włączy.
  const bodies=[],engine={model:'claude-haiku-5-5',live:true,left:()=>50,ask:async x=>{bodies.push(x);return {text:'No.',cost:0,input:10,output:5}}}
  const app=lab({path:join(dir,'ref'),engine,cap:1,total:5,soul:dusza({refleksjaModelu:false})});await app.open('filip').run({text:'Cześć.',consent:true});app.close()
  assert.equal(bodies[0].system,DNA)
})
