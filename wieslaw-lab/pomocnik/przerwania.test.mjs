// Przerwania w połowie: wyłączenie, cofnięcie zgody i przerwanie, gdy odpowiedź jest w drodze albo właśnie jest czytana. Prawdziwe One, model próbny.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiatPomocnika,modelProbny,az,BEZ_ONE as skip} from './swiat.mjs'
import {zegarWirtualny,uchoAtrapa,ustaAtrapa} from '../one-button/atrapy.mjs'
import {rozmowaGlosowa} from '../one-button/sterownik.mjs'
import {ustaZeStanem,pilnujUrzadzen} from './glos.mjs'
const POZNO='Spóźniona odpowiedź o kinie.'
async function wPolowie(t,czyn){
  let pusc=null;const m=modelProbny((b,s,n)=>n===1?new Promise(r=>{pusc=()=>r({text:POZNO,cost:.00002})}):'Dobrze, słucham.'),w=await swiatPomocnika(t,{model:m}),a=await w.x.wejdz('ania');w.m=m
  await w.ustaw(a,{wlaczony:true,model:true,trwala:true,kontekst:true});const p=w.pyta(a,'Byłem wczoraj z córką w kinie.');await az(()=>pusc);await czyn(w,a);pusc();return {w,a,r:await p}
}
test('wyłączenie w połowie odpowiedzi: tekst modelu nie dochodzi, odpowiada One, a po ponownym włączeniu nic starego nie wraca',{skip},async t=>{
  const {w,a,r}=await wPolowie(t,(w,a)=>w.ustaw(a,{wlaczony:false}));assert.ok(r.tresc);assert.ok(!r.tresc.includes(POZNO));assert.equal((await w.stan(a)).wlaczony,false)
  await w.ustaw(a,{wlaczony:true,model:true});const n=w.m.zadania.length;await w.pyta(a,'Co u Ciebie?');assert.doesNotMatch(JSON.stringify(w.m.zadania.slice(n)),/Spóźniona|w kinie/)
})
test('cofnięcie zgody na model w połowie odpowiedzi: wynik przepada, następne słowo do modelu nie idzie',{skip},async t=>{
  const {w,a,r}=await wPolowie(t,(w,a)=>w.ustaw(a,{model:false}));assert.ok(!r.tresc.includes(POZNO));const n=w.m.zadania.length;await w.pyta(a,'Co u Ciebie?');assert.equal(w.m.zadania.length,n)
})
test('przerwanie w połowie: jest potwierdzone, a rozmowa idzie dalej bez przerwanej odpowiedzi',{skip},async t=>{
  const {w,a,r}=await wPolowie(t,async(w,a)=>assert.equal((await w.x.s.ok('czeslawPomocnikPrzerwij',{},a)).przerwano,true));assert.ok(!r.tresc.includes(POZNO));const n=w.m.zadania.length;assert.ok((await w.pyta(a,'Co u Ciebie?')).tresc);const z=JSON.stringify(w.m.zadania.slice(n).map(x=>x.messages));if(process.env.POKAZ)console.log(z);assert.doesNotMatch(z,/Spóźniona/)
})
test('koszt przerwanej odpowiedzi jest policzony: wyłączenie nie gubi rachunku',{skip},async t=>{
  const {w}=await wPolowie(t,(w,a)=>w.ustaw(a,{wlaczony:false}));await az(()=>w.u.kasa.stan().rozmowaUSD>=.00002);assert.equal(w.m.zadania.length,1)
})
function glos(t){
  const z=zegarWirtualny(1_800_000_000_000);let sen=0;t.mock.method(Date,'now',()=>z.teraz()+sen);const l=[],u=ustaZeStanem(ustaAtrapa({zegar:z}),x=>l.push(x)),ucho=uchoAtrapa(),s=rozmowaGlosowa({ucho,usta:u,zegar:z,ustawienia:{tryb:'pisze-glos'},pytaj:async()=>({text:'Długa odpowiedź. '.repeat(30)}),stopTreningu:()=>({text:'STOP'})})
  return {z,u,l,ucho,s,sen:ms=>{sen+=ms},async czyta(){s.napisz('Co mam jutro?');await z.plyn(800);assert.equal(u.stan().ruchUst,true)}}
}
test('wyłączenie i cofnięcie zgody w połowie odczytu: lektor i usta milkną od razu, mikrofon się nie otwiera',async t=>{
  const x=glos(t);await x.czyta();x.s.uniewaznij();assert.equal(x.u.stan().ruchUst,false);const n=x.l.length;await x.z.plyn(60000);assert.equal(x.l.length,n,'żadnego zdarzenia po wyłączeniu');assert.equal(x.ucho.aktywne(),false)
})
test('dwie minuty i dziesięć godzin snu w połowie odczytu, bez zdarzenia freeze: usta stoją, stary tekst nie wraca, mikrofon zamknięty',async t=>{
  for(const ms of [120000,36e6]){t.mock.restoreAll();const x=glos(t);await x.czyta();x.sen(ms);await x.z.plyn(2100);assert.equal(x.u.stan().ruchUst,false,String(ms));await x.z.plyn(60000);assert.equal(x.u.stan().ruchUst,false);assert.equal(x.ucho.aktywne(),false)}
})
test('odłączenie słuchawek w połowie odczytu: cisza od razu i nic nie wraca; podłączenie nowych nie przerywa',async t=>{
  const x=glos(t),e=new EventTarget();let l=[{kind:'audiooutput',deviceId:'',groupId:'a'},{kind:'audioinput',deviceId:'',groupId:'a'}];e.enumerateDevices=async()=>l;const tik=()=>new Promise(setImmediate),odepnij=pilnujUrzadzen(e,x.s);await tik();await x.czyta()
  l=[...l,{kind:'audiooutput',deviceId:'',groupId:'b'}];e.dispatchEvent(new Event('devicechange'));await tik();assert.equal(x.u.stan().ruchUst,true)
  l=l.slice(0,2);e.dispatchEvent(new Event('devicechange'));await tik();assert.equal(x.u.stan().ruchUst,false);const n=x.l.length;await x.z.plyn(60000);assert.equal(x.l.length,n);assert.equal(x.ucho.aktywne(),false)
  odepnij();assert.doesNotThrow(()=>pilnujUrzadzen(null,x.s)())
})
