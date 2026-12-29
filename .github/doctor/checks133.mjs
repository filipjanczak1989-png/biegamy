// Uruchomić z czystej kopii produktu zgodnej z podanym SHA.
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=git('rev-parse','HEAD')
assert.equal(sha,process.argv[2]||'50cdf1ccb0f2f9414a4f47531252896050dcc9ca')
assert.equal(git('status','--porcelain'),'')
console.log(sha)
const load=name=>import(pathToFileURL(process.cwd()+'/one/'+name+'.mjs'))
const {zDziennika,prognozy,punkty,profil}=await load('forma')
const {zestaw}=await load('rekordy')
const {komunikatTreningowy}=await load('czeslaw/kontrakty')
const {wierszeTreningow,NAGLOWKI}=await load('eksport')
const col=name=>{const i=NAGLOWKI.treningi.indexOf(name);assert.ok(i>=0);return i}
const pace=col('Tempo (min/km)')
const {dziennik}=await load('dziennik')
const dzien='2026-01-01',base={grupa:'bieg',dzien,rodzaj:'Spokojny',czas:7199}
for(const metry of [4999,5000,5100,5101,21096,21097,21098,21519,21520]){
 test('RCII-01 • granica '+metry+' m',()=>{
  const nazwa=metry<10000?'5 km':'półmaraton',czas=metry<10000?1500:base.czas
  const a=zDziennika([{...base,metry,czas}])[nazwa]
  const b=zestaw([{metry,setne:czas*100,dzien,zrodlo:'trening'}],dzien).find(x=>x.nazwa===nazwa)
  const prog=prognozy(a?[{...a,dystans:nazwa,skad:'dziennik'}]:[],dzien).filter(x=>x.od!==null)
  console.log(metry,Boolean(a),Boolean(b),'prognozy',prog.map(x=>x.dystans))
  assert.equal(Boolean(a),Boolean(b))
 })
}
for(const sekundy of [1497,1498,1499,1500]){
 test('RCII-02 • tempo w komunikacie i CSV '+sekundy+' s',()=>{
  const z={zrodlo:'sala',metry:5000,sekundy,cel:{tempo:300}}
  const postep=komunikatTreningowy({...z,zdarzenie:'postep'}).tekst
  const meta=komunikatTreningowy({...z,zdarzenie:'meta'}).tekst
  const tempo=wierszeTreningow([{...base,metry:z.metry,czas:sekundy}])[0][pace]
  console.log(postep,meta,'CSV',tempo)
  assert.equal(tempo,sekundy===1497?'4:59':'5:00')
  assert.ok(meta.includes(' '+tempo+' min/km'))
  assert.ok(postep.startsWith('Tempo '+tempo+','))
 })
}
test('RCII-03 • dwa znaczenia tempa i obciążenie',()=>{
 const d=dziennik().otworz('bm','demo')
 const t={id:'syntetyczny',utc:Date.parse('2025-12-31T23:10:00Z'),strefa:'Europe/Warsaw',metry:5000,czas:1670,ruch:1500}
 assert.equal(d.port('gps','zegarek')(t),'zapisano')
 const w={...base,...t},raport=d.raport(dzien),csv=wierszeTreningow([w])[0]
 const lista=['2025-12-29','2025-12-30','2026-01-01'].map(dzien=>({...w,dzien}))
 const profilowe=profil(lista,'2026-01-05').tempoSpokojne.tempo
 console.log('Raport',raport.tempo,'profil',profilowe,'CSV',csv[pace],'punkty ruch/całość',punkty(w),punkty({...w,ruch:null}))
 assert.equal(raport.tempo,300)
 assert.equal(profilowe,300)
 assert.equal(csv[pace],'5:00')
})
test('RCII-04 • czas po eksporcie',()=>{
 const czasy=[7199,7200].map(czas=>wierszeTreningow([{...base,czas,metry:21097}])[0][col('Czas (min)')])
 console.log('CSV min',czasy)
 assert.deepEqual(czasy.map(t=>Math.round(t*60)),[7199,7200])
})
const {daneProbne,uid,OSOBY}=await load('migracja/stara-probna')
const {przeklad}=await load('migracja/przeklad')
const {zdanie}=await load('convergence/widok-historii')
for(const [kind,sender,body] of [
 ['tekst','coach','Dziś odpoczynek'],
 ['audio','coach','<div class="voice-msg"><button class="voice-play">syntetyczny</button><span class="voice-duration">15s</span></div>'],
 ['audio','athlete','<div class="voice-msg"><button class="voice-play">syntetyczny</button><span class="voice-duration">5s</span></div>'],
 ['zdjęcia','coach','<img src="syntetyczny/a.jpg"><img src="syntetyczny/b.jpg">']
])test('RCII-05 • historia '+sender+' '+kind,()=>{
 const dane=daneProbne(),id=uid(OSOBY.ala),m=dane.messages.find(w=>w.athlete_id===id)
 Object.assign(m,{sender,body})
 const x=przeklad({dane,manifest:{wykonano:'2026-12-22T12:00:00Z'},wyliczenia:{akcje:[],wklady:[]}})
 const wpis=x.historia.get(id).find(w=>w.rodzaj==='wiadomosc'&&w.id===String(m.id))
 const text=zdanie('wiadomosc',wpis.dane).reszta.join(' ')
 console.log(kind,sender,'surowy znacznik',text.includes('<'))
 assert.ok(text.trim().length>0)
 if(kind==='tekst')assert.equal(text,body)
 assert.doesNotMatch(text,/<(div|button|img)\b/)
})
