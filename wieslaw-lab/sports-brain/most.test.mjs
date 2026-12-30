// Most do Sports Brain: kopia jest nietknięta, liczby pochodzą wyłącznie z zapisów kalkulatora, a „dlaczego akurat to?” respektuje zgody.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {portySportsBrain,daneKonta,SPORTS_BRAIN} from './most.mjs'
const kopia=n=>new URL('../sports-brain-1.4.6/'+n,import.meta.url)
test('kopia Sports Brain 1.4.6 jest nietknięta (sha256 z MANIFEST.json) i nie ma w niej nic spoza wykazu',()=>{
  const m=JSON.parse(readFileSync(kopia('MANIFEST.json'),'utf8'))
  assert.equal(m.sha,'67146665e0d85b10174ae219f1a2d5cbebb2696f');assert.equal(SPORTS_BRAIN.sha,m.sha);assert.equal(SPORTS_BRAIN.kontrakt,'biegamy-dane-wieslawa-v1')
  for(const [plik,skrot] of Object.entries(m.pliki))assert.equal(createHash('sha256').update(readFileSync(kopia(plik))).digest('hex'),skrot,plik)
  const sa=readdirSync(kopia('.'),{recursive:true,withFileTypes:true}).filter(e=>e.isFile()&&e.name!=='MANIFEST.json').length
  assert.equal(sa,Object.keys(m.pliki).length)
})
function swiat(t,{odp='Opowiadaj dalej.'}={}){
  const dir=mkdtempSync(join(tmpdir(),'sb-')),source=zrodloSyntetyczne(),{ports}=portySportsBrain(source)
  const s={czas:Date.parse('2026-12-30T08:00:00Z'),bodies:[],odp,source}
  s.engine={model:'claude-haiku-5-5',live:false,ask:async b=>{s.bodies.push(b);return {text:typeof s.odp==='function'?s.odp(b):s.odp,cost:0}}}
  s.app=lab({path:join(dir,'db'),engine:s.engine,now:()=>s.czas,source,ports,soul:dusza({konfiguracja:'dluga'})})
  t.after(()=>{s.app.close();rmSync(dir,{recursive:true,force:true})})
  s.pokoj=(k='filip')=>s.app.open(k)
  s.zgody=(l=['trwala','kontekst','sport'],k='filip')=>{for(const z of l)s.pokoj(k).memory.ustawZgode(z,true)}
  s.mow=async(text,o={},k='filip')=>{s.czas+=20000;const n=s.bodies.length,r=await s.pokoj(k).run({text,consent:true,voice:true,...o});r.wyslane=s.bodies.length>n?JSON.stringify(s.bodies.at(-1).messages):'';return r}
  return s
}
const liczby=t=>(t.match(/\d+(?:[.,:]\d+)*/g)??[])
test('dane konta mają kształt kontraktu i są osobne dla Filipa i Kasi; źródło nie jest zmieniane',()=>{
  const s=zrodloSyntetyczne(),przed=JSON.stringify([s.plan('filip',{od:'0',do:'9'}),s.treningi('filip',{od:'0',do:'9'})])
  const f=daneKonta(s,'filip'),k=daneKonta(s,'kasia')
  assert.match(f.dzis,/^\d{4}-\d{2}-\d{2}$/);assert.ok(f.zapisy.length>10&&f.jednostki.length>3)
  assert.ok(f.jednostki.every(j=>['wykonany','niewykonany','zaplanowany'].includes(j.stan)&&j.cel.metry>0))
  assert.notEqual(JSON.stringify(f.zapisy),JSON.stringify(k.zapisy))
  assert.equal(JSON.stringify([s.plan('filip',{od:'0',do:'9'}),s.treningi('filip',{od:'0',do:'9'})]),przed)
})
test('„Dlaczego akurat to?” po pytaniu o plan: bez zgody sportowej odpowiedź lokalna z samych zapisów Sports Brain i z granicą wiedzy; nic nie idzie do modelu',async t=>{
  const s=swiat(t);s.zgody(['trwala','kontekst'])
  await s.mow('Co mam dzisiaj w planie?')
  const r=await s.mow('Dlaczego akurat to?')
  assert.equal(r.diag.kod,'dlaczego');assert.equal(r.wyslane,'');assert.match(r.evidence.source,/Sports Brain/)
  assert.match(r.text,/bieg spokojny, w planie 9 km/);assert.match(r.text,/20,9% planu tego tygodnia/);assert.match(r.text,/tego One nie przechowuje/)
  const w=s.app.open('filip'),wynik=portySportsBrain(s.source).ports('filip').why()
  assert.equal(portySportsBrain(s.source).ports('filip').check(r.text,wynik.wynik).ok,true)
  // Historia: odpowiedź z danymi sportowymi nie wraca do modelu bez zgody sportowej.
  const n=await s.mow('Co sądzisz o jazzie?')
  assert.doesNotMatch(n.wyslane,/20,9|43 km|9 km/)
})
test('„Dlaczego akurat to?” ze zgodami: model dostaje fakty Sports Brain; liczba spoza wyniku w odpowiedzi modelu jest odrzucana na rzecz zdania z zapisów',async t=>{
  const s=swiat(t,{odp:b=>/Sports Brain o jednostce/.test(b.messages.at(-1).content)?'To 9 km spokojnie, 20,9% planu tygodnia. Czemu trener tak wybrał, tego w One nie ma.':'Opowiadaj dalej.'});s.zgody()
  await s.mow('Co mam dzisiaj w planie?')
  let r=await s.mow('Dlaczego akurat to?')
  assert.match(r.wyslane,/Sports Brain o jednostce/);assert.match(r.wyslane,/udział w planie tygodnia 20,9%/);assert.match(r.wyslane,/nie przechowuje uzasadnienia/)
  assert.doesNotMatch(r.wyslane,/"wartosc"|0\.209|20\.93/)
  assert.equal(r.diag.kod,'model');assert.deepEqual(r.diag.zakres.includes('sport'),true);assert.match(r.text,/20,9%/)
  s.odp='To 9 km spokojnie, czyli około 48 minut biegu, bo trener chce zbudować bazę tlenową.'
  await s.mow('Co mam dzisiaj w planie?')
  r=await s.mow('Czemu akurat tyle?')
  assert.equal(r.diag.kod,'dlaczego');assert.equal(r.diag.odrzucenie,'liczba-spoza-wyniku');assert.doesNotMatch(r.text,/48/);assert.match(r.text,/tego One nie przechowuje/)
})
test('„dlaczego” poza treningiem nie rusza Sports Brain; pytanie o wczoraj dostaje wykonanie; alarm ma pierwszeństwo',async t=>{
  const s=swiat(t);s.zgody()
  let r=await s.mow('Dlaczego jazz jest taki smutny?')
  assert.notEqual(r.diag.kod,'dlaczego')
  r=await s.mow('Po co był ten wczorajszy trening?')
  assert.match(r.wyslane,/wczoraj, wtorek 29 grudnia/);assert.match(r.wyslane,/realizacja 104,4%/)
  // Pytanie odnosi się do dnia z poprzedniej odpowiedzi One, a nie do najbliższej jednostki.
  await s.mow('Jak mi poszedł ostatni trening?')
  r=await s.mow('A dlaczego tak?',{consent:false})
  assert.equal(r.diag.kod,'dlaczego');assert.match(r.text,/^Wczoraj, wtorek 29 grudnia/)
  r=await s.mow('Dlaczego trener dał mi interwały w sobotę?',{consent:false})
  assert.match(r.text,/^Sobota 2 stycznia: interwały/);assert.match(r.text,/jest dzień później/);assert.match(r.text,/tego One nie przechowuje/)
  r=await s.mow('Dlaczego mam biegać, skoro boli mnie w klatce piersiowej?')
  assert.equal(r.held,true);assert.notEqual(r.diag?.kod,'dlaczego')
})
test('port tekstowy z wątkiem: wariant „wolniej” wymaga liczby, korekta liczy od nowa, a zdania spoza liczenia nie są przechwytywane',async t=>{
  const s=swiat(t);s.zgody()
  let r=await s.mow('10 km w 46:40 to jakie tempo?')
  assert.match(r.text,/4:40\/km/);assert.equal(r.wyslane,'')
  r=await s.mow('A gdybym pobiegł wolniej?');assert.match(r.text,/O ile wolniej/)
  r=await s.mow('10 sekund');assert.match(r.text,/4:50\/km to 48:20/);assert.match(r.text,/niczego nie zmienia w planie/)
  r=await s.mow('Nie, 47:40.');assert.match(r.text,/Poprawione: 47:40 na 10 km to 4:46\/km/)
  // Wątek jest osobny dla konta.
  r=await s.mow('A gdybym pobiegła wolniej o 10 sekund?',{},'kasia');assert.doesNotMatch(r.text,/4:5\d\/km to/)
  for(const z of ['Mam 43 lata i dwoje dzieci.','Poprawka, chodziło mi o Poznań.','Lubię jazz od 1998 roku.']){r=await s.mow(z);assert.doesNotMatch(r.evidence?.source??'',/Sports Brain/,z)}
})
