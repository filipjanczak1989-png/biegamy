// Router inteligencji (Operation Wiesław Intelligence, etap 6): warstwy, koszty, limity, opóźnienia, awarie i bezpieczne przełączanie.
// Wyłącznie atrapy i kontrolowany zegar. Żaden prawdziwy model nie jest wołany ani nawet możliwy do zarejestrowania.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import {routerInteligencji,WARSTWY} from './czeslaw/router.mjs'
import {czeslaw} from './czeslaw/silnik.mjs'

const lokalny=(o={})=>({rodzaj:'model-lokalny',cele:['czeslaw'],atrapa:true,koszt:0,opoznienie:800,...o})
const chmura=(o={})=>({rodzaj:'chmura',cele:['czeslaw'],atrapa:true,zatwierdzony:true,koszt:2,opoznienie:1500,...o})
const uklad=(dostawcy,polityka={})=>{let t=Date.parse('2026-12-23T10:00:00Z');const r=routerInteligencji({dostawcy,polityka,zegar:()=>t});return {r,czas:ms=>{t+=ms}}}
const powody=(r,cel='czeslaw',o)=>Object.fromEntries(r.plan(cel,o).map(p=>[p.nazwa,p.przyjety?'tak':p.powod]))

test('rejestr: tylko znane warstwy, modele wyłącznie jako atrapy, warstwy lokalne bez kosztu',()=>{
  assert.deepEqual([...WARSTWY],['reguly','analityka','model-lokalny','chmura'])
  for(const zly of [{x:{rodzaj:'magia',cele:[]}},{x:{rodzaj:'chmura',cele:['czeslaw'],zatwierdzony:true}},{x:{rodzaj:'model-lokalny',cele:['czeslaw']}},{x:{rodzaj:'reguly',cele:['czeslaw'],koszt:1}},
    {x:lokalny({koszt:-1})},{x:lokalny({opoznienie:NaN})},{x:{rodzaj:'chmura',atrapa:true}}])assert.throws(()=>routerInteligencji({dostawcy:zly}),e=>e.kod===500,JSON.stringify(zly))
  const {r}=uklad({reguly:{rodzaj:'reguly',cele:['czeslaw','asystent-studia']},one:{rodzaj:'analityka',cele:['czeslaw']},llm:lokalny(),gpt:chmura()})
  assert.deepEqual(r.opis().map(d=>d.nazwa+':'+d.warstwa),['reguly:reguly','one:analityka','llm:model-lokalny','gpt:chmura'])
})

test('kolejność i polityka: najpierw warstwy lokalne, potem model lokalny; chmura jest wyłączona, dopóki polityka i zatwierdzenie nie mówią inaczej',()=>{
  const dostawcy={reguly:{rodzaj:'reguly',cele:['czeslaw']},one:{rodzaj:'analityka',cele:['czeslaw']},llm:lokalny(),tani:chmura({koszt:1}),drogi:chmura({koszt:5}),obcy:chmura({zatwierdzony:false}),studio:lokalny({cele:['asystent-studia']})}
  let {r}=uklad(dostawcy)
  assert.deepEqual(powody(r),{reguly:'tak',one:'tak',llm:'tak',tani:'chmura-wylaczona',drogi:'chmura-wylaczona',obcy:'chmura-wylaczona'})
  assert.deepEqual(r.dla('czeslaw'),['llm'],'silnik dostaje tylko modele; reguły i analitykę obsługuje sam, wcześniej')
  assert.deepEqual([r.dla('asystent-studia'),r.dla('nieznany')],[['studio'],[]])
  // Chmura włączona, ale bez zgody na eskalację: po modelu lokalnym router nie sięga do chmury.
  ;({r}=uklad(dostawcy,{chmura:true,budzetDzienny:10}))
  assert.deepEqual(powody(r),{reguly:'tak',one:'tak',llm:'tak',tani:'bez-eskalacji-do-chmury',drogi:'bez-eskalacji-do-chmury',obcy:'niezatwierdzony'})
  // Z eskalacją: tańszy przed droższym, niezatwierdzony nigdy.
  ;({r}=uklad(dostawcy,{chmura:true,eskalacja:true,budzetDzienny:10}))
  assert.deepEqual(r.dla('czeslaw'),['llm','tani','drogi'])
  // Bez modelu lokalnego chmura nie jest eskalacją, tylko jedyną warstwą modeli.
  const {llm,...bezLokalnego}=dostawcy
  assert.deepEqual(uklad(bezLokalnego,{chmura:true,budzetDzienny:10}).r.dla('czeslaw'),['tani','drogi'])
})

test('koszty: dzienny budżet zatrzymuje płatnych dostawców, a nowy dzień go odnawia; budżet zero oznacza brak chmury',()=>{
  const {r,czas}=uklad({tani:chmura({koszt:2}),drogi:chmura({koszt:5})},{chmura:true,budzetDzienny:6})
  assert.deepEqual(r.dla('czeslaw'),['tani','drogi'])
  r.zglos('tani',{ok:true,ms:900})
  assert.deepEqual([r.stan().wydaneDzis,powody(r)],[2,{tani:'tak',drogi:'budzet-dzienny'}])
  r.zglos('tani',{ok:true}); r.zglos('tani',{ok:true})
  assert.deepEqual([r.stan().wydaneDzis,r.dla('czeslaw')],[6,[]])
  // Nieudane wywołanie nie kosztuje.
  czas(86400000)
  assert.deepEqual([r.stan().wydaneDzis,r.dla('czeslaw')],[0,['tani','drogi']])
  r.zglos('drogi',{ok:false})
  assert.equal(r.stan().wydaneDzis,0)
  assert.deepEqual(uklad({tani:chmura()},{chmura:true}).r.dla('czeslaw'),[],'bez budżetu płatny dostawca nie jest wołany')
})

test('limity i opóźnienia: limit minutowy i dzienny, budżet czasu odpowiedzi liczony z ostatnich pomiarów',()=>{
  const {r,czas}=uklad({llm:lokalny({limit:{naMinute:2,naDzien:3},opoznienie:800}),wolny:lokalny({opoznienie:4000})})
  assert.deepEqual(r.dla('czeslaw',{budzetMs:1000}),['llm'],'wolny dostawca nie mieści się w budżecie czasu')
  assert.equal(powody(r,'czeslaw',{budzetMs:1000}).wolny,'za-wolny')
  r.zglos('llm',{ok:true,ms:700}); r.zglos('llm',{ok:true,ms:700})
  assert.equal(powody(r).llm,'limit-minutowy')
  czas(61000)
  assert.equal(powody(r).llm,'tak')
  r.zglos('llm',{ok:true,ms:700})
  czas(61000)
  assert.equal(powody(r).llm,'limit-dzienny')
  czas(86400000)
  assert.equal(powody(r).llm,'tak')
  // Dostawca, który zwolnił, wypada z budżetu czasu na podstawie pomiarów, a nie deklaracji.
  for(let i=0;i<12;i++){czas(61000);r.zglos('wolny',{ok:true,ms:300})}
  assert.ok(r.stan().dostawcy.find(d=>d.nazwa==='wolny').sredniaMs<1000)
  assert.equal(powody(r,'czeslaw',{budzetMs:1000}).wolny,'tak')
})

test('awarie: trzy porażki z rzędu odcinają dostawcę na minutę, potem jedna próba; sukces zeruje licznik',()=>{
  const {r,czas}=uklad({a:lokalny({opoznienie:100}),b:lokalny({opoznienie:200})})
  assert.deepEqual(r.dla('czeslaw'),['a','b'])
  r.zglos('a',{ok:false}); r.zglos('a',{ok:false})
  assert.deepEqual(r.dla('czeslaw'),['a','b'],'dwie porażki to jeszcze nie awaria')
  r.zglos('a',{ok:true,ms:100}); r.zglos('a',{ok:false}); r.zglos('a',{ok:false})
  assert.deepEqual(r.dla('czeslaw'),['a','b'],'sukces zeruje licznik')
  r.zglos('a',{ok:false})
  assert.deepEqual([r.dla('czeslaw'),powody(r).a],[['b'],'przerwa-po-awariach'])
  czas(59999)
  assert.deepEqual(r.dla('czeslaw'),['b'])
  czas(1)
  assert.deepEqual(r.dla('czeslaw'),['a','b'],'po przerwie jedna próba')
  r.zglos('a',{ok:false})
  assert.deepEqual(r.dla('czeslaw'),['b'],'nieudana próba odcina od razu, bez kolejnych trzech porażek')
  r.zglos('nieznany',{ok:false})
})

test('silnik z routerem inteligencji: przejście do następnego dostawcy po awarii, odmowa bramy nie liczy się jako awaria, bez routera działa lokalnie',async()=>{
  const odp={kontekst:{konto:'ania',org:'bm',rola:'zawodnik'},treningi:{wpisy:[{dzien:'2026-12-22',grupa:'bieg',rodzaj:'Spokojny',metry:8000,czas:2760}],tydzien:{od:'2026-12-21',grupy:{bieg:{ile:1,metry:8000}}}}}
  const wykonaj=async(s,typ)=>odp[typ]?{s:200,j:structuredClone(odp[typ])}:{s:403,j:null}
  const wolani=[]
  let zachowanie={a:'awaria',b:'ok'}
  const brama={dlaSesji:()=>({wywolaj:async({dostawca})=>{wolani.push(dostawca);if(zachowanie[dostawca]==='awaria')throw Object.assign(Error('x'),{powod:'dostawca-nie-odpowiada'});if(zachowanie[dostawca]==='odmowa')throw Object.assign(Error('x'),{powod:'brak-zgody'});return {tresc:'Odpowiedź od '+dostawca,ai:{oznaczenie:'wygenerowane'}}}})}
  let t=Date.parse('2026-12-23T10:00:00Z')
  const router=routerInteligencji({dostawcy:{a:lokalny({opoznienie:100}),b:lokalny({opoznienie:200})},zegar:()=>t})
  const cz=czeslaw({db:new DatabaseSync(':memory:'),wykonaj,brama,router,zegar:()=>t}),pytaj=()=>cz.zapytaj('s',{osobowosc:'asystent',tekst:'Czy powinnam zmienić buty?'})
  // a zawodzi, b odpowiada. Po trzech takich pytaniach router przestaje próbować a.
  for(let i=0;i<3;i++)assert.deepEqual(await pytaj(),{tresc:'Odpowiedź od b',zrodlo:'model',ai:{oznaczenie:'wygenerowane'}})
  assert.deepEqual(wolani,['a','b','a','b','a','b'])
  // Udane wywołania są zgłaszane: router zna ich liczbę i zmierzony czas.
  const b=router.stan().dostawcy.find(d=>d.nazwa==='b')
  assert.deepEqual([b.wolanDzis,b.sredniaMs,b.awarie],[3,0,0])
  wolani.length=0
  assert.equal((await pytaj()).tresc,'Odpowiedź od b')
  assert.deepEqual(wolani,['b'],'odcięty dostawca nie jest wołany')
  // Odmowa bramy kończy pytanie odpowiedzią „nie wiem” i nie obciąża dostawcy.
  zachowanie={a:'ok',b:'odmowa'}
  wolani.length=0
  assert.equal((await pytaj()).zrodlo,'brak')
  assert.equal(router.stan().dostawcy.find(d=>d.nazwa==='b').awarie,0)
  // Bez routera i bez bramy: pytanie spoza reguł dostaje uczciwe „nie wiem”, a pytanie z reguł odpowiedź lokalną.
  const sam=czeslaw({db:new DatabaseSync(':memory:'),wykonaj})
  assert.equal((await sam.zapytaj('s',{osobowosc:'asystent',tekst:'Czy powinnam zmienić buty?'})).zrodlo,'brak')
  assert.equal((await sam.zapytaj('s',{osobowosc:'asystent',tekst:'Jak wyglądał ostatni trening?'})).zrodlo,'lokalna')
})

test('kontrola budowy: w katalogu Wiesława nie ma adresów sieciowych, kluczy ani bibliotek dostawców modeli',()=>{
  const katalog=new URL('./czeslaw/',import.meta.url)
  for(const n of readdirSync(katalog).filter(n=>n.endsWith('.mjs'))){
    const kod=readFileSync(new URL(n,katalog),'utf8')
    assert.doesNotMatch(kod,/https?:\/\/|api[_-]?key|Authorization|Bearer |openai|anthropic|googleapis|from 'node:(http|https|net|tls|dgram|child_process)'|\bfetch\(/i,n)
  }
})
