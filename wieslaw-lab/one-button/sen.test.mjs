// Uśpienie komputera (zgłoszenie Astry III, runda X). Zegary: „stoi” to komputer, na którym performance.now nie rośnie we śnie, „idzie” rośnie.
// Widok nie podaje zegara ściennego, tak jak real-vii Astry II: rdzeń ma sobie poradzić sam. Atrapy, bez mikrofonu i modelu. STEROWNIK=<plik> bada inną wersję.
import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {zegarWirtualny,uchoAtrapa,ustaAtrapa} from './atrapy.mjs'
const {rozmowaGlosowa}=await import(process.env.STEROWNIK?pathToFileURL(resolve(process.env.STEROWNIK)):'./sterownik.mjs')
const MIN=60000,GODZ=60*MIN
function uklad(t,{stoi,podajeSciane=false,ucho=uchoAtrapa(),ustawienia={}}){
  const z=zegarWirtualny(1_800_000_000_000);let przespane=0
  t.mock.method(Date,'now',()=>z.teraz()+przespane)
  const zegar={teraz:()=>z.teraz()-1_799_999_000_000+(stoi?0:przespane),za:z.za,...(podajeSciane?{sciana:()=>Date.now()}:{})}
  const usta=ustaAtrapa({zegar:z}),czeka=[],zapisy=[],zdarzenia=[];let anulowane=0
  const s=rozmowaGlosowa({ucho,usta,zegar,ustawienia,pytaj:()=>new Promise((tak,nie)=>czeka.push({tak,nie})),anuluj:()=>{anulowane++},stopTreningu:()=>({text:'STOP'}),naZapis:x=>zapisy.push(x),naZdarzenie:x=>zdarzenia.push(x)})
  return {s,z,ucho,usta,czeka,zapisy,sen:ms=>{przespane+=ms},anulowane:()=>anulowane,
    async start(){s.kliknij();await z.plyn(10);assert.equal(s.stan().stan,'slucham')},
    async pyta(t='Co mam jutro w planie?'){ucho.slychac(t,{koncowy:true});await z.plyn(2500);assert.equal(s.stan().stan,'przetwarzam')},
    async cisza(){await z.plyn(30000);assert.equal(s.stan().stan,'wstrzymana');assert.ok(['uspienie','bezczynnosc'].includes(s.stan().powod),s.stan().powod);assert.equal(ucho.aktywne(),false,'mikrofon');assert.ok(!usta.mowi(),'lektor')}}
}
const STARA='Odpowiedź sprzed snu.'
for(const stoi of [true,false])for(const ms of [2*MIN,8*GODZ]){
  const n=(stoi?'performance.now stoi':'oba zegary idą')+', sen '+ms/MIN+' min: '
  test(n+'nasłuch',async t=>{const x=uklad(t,{stoi});await x.start();x.sen(ms);await x.cisza()})
  test(n+'słowo złapane zaraz po obudzeniu nie rusza tury',async t=>{const x=uklad(t,{stoi});await x.start();x.sen(ms);x.ucho.slychac('Dawaj plan na jutro',{koncowy:true});assert.equal(x.s.stan().stan,'wstrzymana');await x.cisza();assert.equal(x.czeka.length,0)})
  test(n+'odpowiedź przychodzi od razu po obudzeniu, przed zegarem czuwania',async t=>{
    const x=uklad(t,{stoi});await x.start();await x.pyta();x.sen(ms);x.czeka[0].tak({text:STARA});await new Promise(r=>setImmediate(r));assert.equal(x.s.stan().stan,'wstrzymana','przed jakimkolwiek zegarem');await x.cisza()
    assert.ok(!x.zapisy.some(w=>w.tekst===STARA));assert.ok(x.anulowane()>0)
  })
  test(n+'błąd połączenia po obudzeniu nie mówi i nie słucha',async t=>{const x=uklad(t,{stoi});await x.start();await x.pyta();x.sen(ms);x.czeka[0].nie(Error('sieć'));await x.cisza()})
  test(n+'odczyt odpowiedzi',async t=>{const x=uklad(t,{stoi});await x.start();await x.pyta();x.czeka[0].tak({text:'Długa odpowiedź. '.repeat(20)});await x.z.plyn(500);assert.ok(x.usta.mowi());x.sen(ms);await x.cisza()})
  test(n+'pisanie: stara odpowiedź nie jest czytana ani pokazywana',async t=>{
    const x=uklad(t,{stoi});x.s.napisz('Co mam jutro?');await x.z.plyn(100);x.sen(ms);x.czeka[0].tak({text:STARA});await x.z.plyn(5000)
    assert.ok(!x.usta.mowi(),'lektor');assert.ok(!x.zapisy.some(w=>w.tekst===STARA));assert.ok(x.zapisy.at(-1).przepadla);assert.equal(x.ucho.aktywne(),false)
  })
  test(n+'pisanie: lektor w połowie odpowiedzi milknie',async t=>{
    const x=uklad(t,{stoi});x.s.napisz('Co mam jutro?');await x.z.plyn(10);x.czeka[0].tak({text:'Długa odpowiedź. '.repeat(30)});await x.z.plyn(500);assert.ok(x.usta.mowi());x.sen(ms);await x.z.plyn(2100);assert.ok(!x.usta.mowi(),'lektor')
  })
  test(n+'ochrona zgłoszona przed snem zostaje na ekranie, bez głosu',async t=>{
    for(const pisane of [false,true]){
      const x=uklad(t,{stoi});if(pisane){x.s.napisz('Ucisk w klatce');await x.z.plyn(10)}else{await x.start();await x.pyta('Ucisk w klatce')}
      x.sen(ms);x.czeka[0].tak({text:'Zadzwoń pod 112.',held:true});await x.z.plyn(5000)
      assert.ok(x.zapisy.some(w=>w.ochrona&&w.tekst.includes('112')));assert.ok(!x.usta.mowi(),'lektor');assert.equal(x.ucho.aktywne(),false);t.mock.restoreAll()
    }
  })
  test(n+'dopiero kliknięcie otwiera jedną nową turę',async t=>{
    const x=uklad(t,{stoi});await x.start();x.sen(ms);await x.cisza();await x.z.plyn(10*MIN);assert.equal(x.ucho.aktywne(),false)
    await x.start();await x.pyta();assert.equal(x.czeka.length,1)
  })
}
test('sen w trakcie zgody na mikrofon: mikrofon nie otwiera się sam',async t=>{
  for(const etap of ['sprawdz','zajmij']){
    const u=uchoAtrapa();let pusc;const x=uklad(t,{stoi:true,ucho:{...u,[etap]:()=>new Promise(r=>{pusc=()=>r(etap==='sprawdz'?{kod:'available'}:true)})}})
    x.s.kliknij();await x.z.plyn(10);x.sen(GODZ);pusc();await x.cisza();t.mock.restoreAll()
  }
})
test('zwykła rozmowa, krótka przerwa i cofnięty zegar nie wstrzymują',async t=>{
  for(const ms of [0,30000,-GODZ]){const x=uklad(t,{stoi:true});await x.start();x.sen(ms);await x.pyta();x.czeka[0].tak({text:'Jutro spokojnie.'});await x.z.plyn(200);assert.ok(x.zapisy.some(w=>w.tekst==='Jutro spokojnie.'),String(ms));t.mock.restoreAll()}
})
test('STOP działa po obudzeniu, zanim cokolwiek innego się odezwie',async t=>{const x=uklad(t,{stoi:true});await x.start();x.sen(GODZ);x.s.stop();await x.z.plyn(100);assert.ok(x.zapisy.some(w=>w.stop));assert.equal(x.ucho.aktywne(),false)})
test('we śnie zegar ścienny cofnięto (zmiana czasu, synchronizacja): wystarcza drugi zegar',async t=>{
  const x=uklad(t,{stoi:false});let m=0;t.mock.restoreAll();const z=x.z,stare=z.teraz;t.mock.method(Date,'now',()=>stare()-m)
  await x.start();x.sen(GODZ);m=GODZ;await x.z.plyn(2100);assert.equal(x.s.stan().powod,'uspienie');await x.cisza()
})
