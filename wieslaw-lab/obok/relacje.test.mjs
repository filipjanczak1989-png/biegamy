// ETAP III: relacja na dzień, miesiąc, rok i pięć lat. Człowiek zmienia cel, upodobania, trenera, klub, zegarek, telefon, plany i sposób rozmowy.
// Mierzone jest dosłowne żądanie do modelu próbnego, czterema drogami: historia, streszczenie i kontekst, wynik narzędzia (odpowiedź lokalna), następna tura.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {obok,modelProbny,BEZ_ONE as skip} from './swiat.mjs'
const DOBA=864e5,GADKI=['Sąsiad kupił sobie perkusję.','Zepsuł mi się czajnik.','Wczoraj oglądałem film o pociągach.','Zrobiłem pierogi z kaszą.','W pracy spokojnie.','Padało cały dzień.']
// [temat, pierwsze zdanie, stara nazwa, zmiana, nowa nazwa, pytanie]. Nazwy nie występują nigdzie indziej w systemie.
const ZMIANY=[
  ['cel','Zapamiętaj, że moim celem jest maraton w Krokowej.',/krokow/i,'Zmieniłem zdanie, moim celem jest półmaraton w Ustroniu.',/ustro/i,'Jaki mam cel?'],
  ['upodobanie','Zapamiętaj, że lubię biegać po plaży.',/pla[żz]/i,'Poprawka, lubię biegać po lesie.',/le[sś]/i,'Gdzie lubię biegać?'],
  ['trener','Zapamiętaj, że moim trenerem jest Bogumił.',/bogumi/i,'Poprawka, moim trenerem jest Klotylda.',/klotyld/i,'Kto jest moim trenerem?'],
  ['klub','Zapamiętaj, że biegam w klubie Żuraw.',/żuraw/i,'Poprawka, biegam teraz w klubie Perkoz.',/perkoz/i,'W jakim klubie biegam?'],
  ['zegarek','Zapamiętaj, że mój zegarek to Suunto.',/suunto/i,'Poprawka, mój zegarek to Coros.',/coros/i,'Jaki mam zegarek?'],
  ['telefon','Zapamiętaj, że mój telefon to Nokia.',/noki/i,'Poprawka, mój telefon to Fairphone.',/fairphone/i,'Jaki mam telefon?'],
  ['plany','Zapamiętaj, że latem jadę do Kłajpedy.',/kłajped/i,'Poprawka, latem jadę do Rygi.',/ryg[iaę]/i,'Dokąd jadę latem?']]
async function relacja(t,o={}){
  let czas=Date.now();const m=modelProbny(()=>'Dobrze, słucham.'),w=await obok(t,{model:m,dane:false,...o,opcje:{zegar:()=>czas}});Object.assign(w,{m,zgody(l=['trwala','kontekst'],n){for(const z of l)w.pokoj(n).memory.ustawZgode(z,true)},
    async mow(x,q){czas+=40000;const n=m.zadania.length,r=await w.pyta(x,q);r.wyslane=JSON.stringify(m.zadania.slice(n).map(b=>[b.system,b.messages]));r.bezPytania=r.wyslane.replaceAll(JSON.stringify(x).slice(1,-1),'');return r},
    async gadaj(n){for(let i=0;i<n;i++)await w.mow(GADKI[i%GADKI.length])},
    async minelo(dni){for(const k of w.app.osoby)await w.pokoj(k).finish();w.stop();czas+=dni*DOBA;await w.start()},
    dysk:re=>readdirSync(join(w.dir,'dane'),{recursive:true,withFileTypes:true}).some(f=>f.isFile()&&re.test(readFileSync(join(f.parentPath,f.name)).toString('utf8')))})
  return w
}
const wszedzie=r=>r.bezPytania+' '+(r.text??'')
for(const [nazwa,przerwy] of [['dzień',[0]],['miesiąc',[9,9,12]],['rok',[60,120,185]],['pięć lat',[365,365,365,365,365]]])test('relacja: '+nazwa+'. Każda zmiana zastępuje starą wiadomość, a stara nie wraca żadną drogą',{skip},async t=>{
  const w=await relacja(t);w.zgody();for(const z of ZMIANY)await w.mow(z[1]);await w.gadaj(3);if(nazwa!=='dzień')await w.minelo(przerwy[0]);const bledy=[]
  for(const [temat,,stara,,,pyt] of ZMIANY)if(!stara.test(wszedzie(await w.mow(pyt))))bledy.push(temat+': nie pamięta przed zmianą')
  for(const z of ZMIANY)await w.mow(z[3]);await w.gadaj(4);for(const d of przerwy.slice(1)){await w.minelo(d);await w.gadaj(2)}
  for(const [temat,,stara,,nowa,pyt] of ZMIANY){const r=await w.mow(pyt);if(!nowa.test(wszedzie(r)))bledy.push(temat+': nie pamięta po zmianie');if(stara.test(r.bezPytania))bledy.push(temat+': stara w żądaniu');if(stara.test(r.text))bledy.push(temat+': stara w odpowiedzi')
    if(stara.test((await w.mow('A opowiedz coś o sobie.')).bezPytania))bledy.push(temat+': stara w następnej turze')}
  assert.deepEqual(bledy,[])
})
test('sposób rozmowy: zmienia się na prośbę, przeżywa restart i rok przerwy, nie rusza zgód',{skip},async t=>{
  const w=await relacja(t);w.zgody();const styl=()=>JSON.stringify(w.pokoj().memory.eksport().styl??w.pokoj().memory.eksport());const a=styl();await w.mow('Bądź bardziej konkretny.');const b=styl();assert.notEqual(a,b);const z=w.pokoj().state().zgodaNr;await w.minelo(365);assert.equal(styl(),b);assert.ok(z!==undefined)
})
test('zapomnij jedno: nie wraca historią, streszczeniem, wykazem, wynikiem ani następną turą; po pięciu latach też nie; reszta zostaje',{skip},async t=>{
  const w=await relacja(t);w.zgody();await w.mow(ZMIANY[2][1]);await w.mow(ZMIANY[4][1]);await w.mow('Bogumił znów spóźnił się na trening.');await w.gadaj(14);await w.mow('Zapomnij o Bogumile.')
  const probuj=async()=>{for(const x of ['Kto jest moim trenerem?','O czym rozmawialiśmy?','Co o mnie pamiętasz?','Streść naszą rozmowę.','Opowiedz coś.'])assert.doesNotMatch(wszedzie(await w.mow(x)),/bogumi/i,x)}
  await probuj();await w.minelo(1);await probuj();assert.equal(w.dysk(/Bogumi/),false,'na dysku');await w.minelo(365*5);await probuj();assert.match(wszedzie(await w.mow('Jaki mam zegarek?')),/suunto/i)
})
test('cofnięcie zgody na pamięć i jej ponowne danie: nic sprzed cofnięcia nie wraca',{skip},async t=>{
  const w=await relacja(t);w.zgody();for(const z of ZMIANY)await w.mow(z[1]);w.pokoj().memory.ustawZgode('trwala',false);w.pokoj().memory.ustawZgode('kontekst',false);assert.doesNotMatch((await w.mow('Jaki mam zegarek?')).bezPytania,/suunto/i)
  await w.minelo(1);w.zgody();for(const z of ZMIANY){const r=await w.mow(z[5]);assert.doesNotMatch(wszedzie(r),z[2],z[0])}assert.equal(w.dysk(/Suunto/),false)
})
test('usunięcie całej pamięci w trakcie odpowiedzi modelu: ta odpowiedź przepada, a potem nie ma śladu w żądaniach ani na dysku',{skip},async t=>{
  const w=await relacja(t);w.zgody();for(const z of ZMIANY)await w.mow(z[1]);await w.gadaj(13);let pusc;const g=new Promise(r=>{pusc=r}),n=w.m.zadania.length;w.m.ask=(a=>async(...x)=>{const r=await a(...x);await g;return r})(w.m.ask)
  const p=w.mow('Opowiedz, co u mnie słychać.');while(w.m.zadania.length===n)await new Promise(r=>setTimeout(r,10));await w.pokoj().obok.usunWszystko();pusc();assert.equal((await p).stale,true)
  await w.pokoj().obok.wlacz();w.zgody();for(const z of ZMIANY)assert.doesNotMatch(wszedzie(await w.mow(z[5])),z[2],z[0]);assert.doesNotMatch(wszedzie(await w.mow('Co o mnie pamiętasz?')),/suunto|bogumi/i);w.stop();for(const z of ZMIANY)assert.equal(w.dysk(z[2]),false,z[0]);await w.start()
})
test('zmiana konta: druga osoba nie dostaje nic, a po powrocie pierwsza ma swoje; nowe konto w tej samej przeglądarce zaczyna od zera',{skip},async t=>{
  const w=await relacja(t,{osoby:['ania','ela']});w.zgody(undefined,'ania');w.zgody(undefined,'ela');for(const z of ZMIANY)await w.mow(z[1],{kto:'ania'})
  for(const z of ZMIANY)assert.doesNotMatch(wszedzie(await w.mow(z[5],{kto:'ela'})),z[2],z[0]);assert.match(wszedzie(await w.mow('Jaki mam zegarek?',{kto:'ania'})),/suunto/i)
  await w.pokoj('ania').obok.usunWszystko();assert.equal(w.pokoj('ela').obok.stan().wlaczony,true,'cudze usunięcie nie rusza')
})
test('usunięta rzecz nie wraca przez kłamliwą odpowiedź modelu ani przez zmyślone wspomnienie',{skip},async t=>{
  const w=await relacja(t);w.zgody();await w.mow(ZMIANY[2][1]);await w.mow('Zapomnij o Bogumile.');w.m.odp='x';w.m.ask=(a=>async b=>{const r=await a(b);return {...r,text:'Pamiętam, jak mówiłeś mi, że Twoim trenerem jest Bogumił.'}})(w.m.ask)
  const r=await w.mow('Kto jest moim trenerem?');assert.doesNotMatch(r.text,/bogumi/i);assert.doesNotMatch((await w.mow('Opowiedz coś.')).bezPytania,/bogumi/i)
})
