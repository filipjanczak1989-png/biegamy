// Ćwiczenia rozmowy o muzyce, pracy, rodzinie, zawodach, braku motywacji i zwykłym dniu. Syntetyczne osoby, atrapa modelu.
// Test sprawdza drogę, kontekst i porządkowanie odpowiedzi. Nie mówi nic o tym, jak odpowiada żywy Haiku.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {przebieg} from './uruchom.mjs'
import {PROFILE,ROZMOWY} from './scenariusze.mjs'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {wygladz} from '../dusza/kontrola.mjs'
import {zwyklaRozmowa} from '../dusza/temat.mjs'
import {STYLE,prosbaOStyl} from '../dusza/style.mjs'
import {plaski} from '../rdzen/tekst.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
// Zdania, które zatrzymuje ochrona zdrowia albo ochrona cudzych danych. To fałszywe zatrzymania; reguł nie zmieniam sam, są zgłoszone w raporcie.
const ZATRZYMANE=['Córka narysowała mnie z trzema rękami.','Autobus uciekł mi sprzed nosa.','Babcia zrobiła start w nowym mieszkaniu, już zna wszystkich sąsiadów.']
function pokoj(t,{odp='No i dobrze.',dir=mkdtempSync(join(tmpdir(),'st-'))}={}){
  const s={odp,ciala:[],czas:Date.parse('2026-12-30T08:00:00Z'),dir}
  s.start=()=>{s.app=lab({path:join(dir,'db'),now:()=>s.czas,source:zrodloSyntetyczne(),soul:dusza(),engine:{model:'claude-haiku-5-5',live:false,ask:async b=>{s.ciala.push(b);return {text:s.odp,cost:0}}}});s.p=s.app.open('filip')}
  s.start();t.after(()=>{s.app.close();rmSync(dir,{recursive:true,force:true})})
  s.mow=async(text,o)=>{if(o!==undefined)s.odp=o;s.czas+=20000;const n=s.ciala.length,r=await s.p.run({text,consent:true});r.wskazowki=s.ciala.length>n?s.ciala.at(-1).messages.at(-1).content.split('</kontekst>')[1]:null;return r}
  return s
}
test('60 zdań, 6 osób: rozmowa trafia do modelu, pytania o One do One; zatrzymują tylko trzy znane zdania ochrony',async()=>{
  const w=await przebieg();assert.equal(w.length,360)
  // Igor sam mówił o startach, więc na pytanie o start odpowiada model, ale z odpowiedzią One w kontekście. Pozostali dostają samo One.
  const zWlasnym=x=>x.droga==='lokalnie'&&x.jest==='model'&&/One odpowiada na to pytanie/.test(x.kontekst)
  assert.deepEqual([...new Set(w.filter(zWlasnym).map(x=>x.osoba))],['Igor'])
  assert.deepEqual([...new Set(w.filter(x=>x.jest!==x.droga&&!zWlasnym(x)).map(x=>x.t))].sort(),[...ZATRZYMANE].sort())
  // Dane One tylko tam, gdzie mowa o bieganiu: nigdy w muzyce, pracy, rodzinie i zwykłym dniu.
  assert.deepEqual([...new Set(w.filter(x=>x.jest==='model'&&/Dane z One/.test(x.kontekst)).map(x=>x.temat))].sort(),['motywacja','zawody'])
  for(const x of w)if(x.sygnal!==undefined&&x.jest==='model')x.sygnal===null?assert.ok(!x.sygnaly.includes('sprzeciw'),x.t):assert.ok(x.sygnaly.includes(x.sygnal),x.t+' '+x.sygnaly)
  for(const [o,p] of Object.entries(PROFILE))assert.equal(w.filter(x=>x.osoba===o&&x.styl).every(x=>x.styl===(p.styl??'zwykly')),true,o)
})
test('model, który zawsze pyta i zawsze chwali: pytanie nie kończy trzech odpowiedzi z rzędu, a druga pochwała z rzędu wypada',async()=>{
  const w=await przebieg({osoby:['Marta'],odpowiedz:'Super, że mówisz. To brzmi zwyczajnie. A co było dalej?'})
  for(const temat of Object.keys(ROZMOWY)){
    const o=w.filter(x=>x.temat===temat).map(x=>x.odp);let seria=0
    for(const x of o){seria=/\?$/.test(x)?seria+1:0;assert.ok(seria<3,temat)}
    for(let i=1;i<o.length;i++)assert.ok(!(/^Super/.test(o[i])&&/^Super/.test(o[i-1])),temat+': '+o[i])
  }
})
test('zdania zwykłe i biegowe: słowo dwuznaczne nie robi z rozmowy treningu, słowo biegowe zawsze zostawia sprawę One',()=>{
  for(const z of ['Tempo tej ballady jest strasznie wolne.','Plan pracy na jutro jest napięty.','Startujemy w poniedziałek z nowym projektem.','Mam dużo planów na ten tydzień i żadnego nie zrobiłem.'])assert.equal(zwyklaRozmowa(z),true,z)
  for(const z of ['Jaki mam plan na jutro po pracy?','Plan na jutro','Jakie miałem tempo wczoraj?','Po pracy zrobiłem trening w tempie 5:10.','Kiedy mam najbliższy start?','Biegałem wczoraj z córką 5 km.','Zmień plan na jutro'])assert.equal(zwyklaRozmowa(z),false,z)
})
test('style: pięć sposobów rozmowy, każdy ze swoją wskazówką; zwykły nic nie dokłada; pytanie i cytat nie zmieniają ustawienia',async t=>{
  const s=pokoj(t);s.p.memory.ustawZgode('trwala',true)
  assert.doesNotMatch((await s.mow('Kupiłem nową lampę do kuchni.')).wskazowki,/woli/)
  for(const [n,z] of [['kumpel','Mów do mnie jak kumpel'],['konkret','Bądź bardziej konkretny'],['sluchacz','Więcej słuchaj, mniej radź'],['trener','Bądź dla mnie bardziej wymagający']]){
    const r=await s.mow(z);assert.equal(r.diag.kod,'styl');assert.equal(s.p.memory.styl(),n)
    assert.ok((await s.mow('Lampa świeci na zielono.')).wskazowki.includes(STYLE[n].model),n)
  }
  for(const z of ['czy mozesz mowic jak kumpel?','szef mowi, zebym byl bardziej wymagajacy','kolega powiedzial badz konkretny'])assert.equal(prosbaOStyl(plaski(z)),null,z)
  s.app.close();s.start();assert.equal(s.p.memory.styl(),'trener','styl przetrwał restart')
  assert.equal((await s.mow('Wróć do zwykłego stylu')).diag.kod,'styl');assert.equal(s.p.memory.styl(),'zwykly')
  assert.equal(s.app.open('kasia').memory.styl(),'zwykly')
})
test('styl bez zgody na pamięć trwałą nie trafia na dysk, a usunięcie wszystkiego kasuje także styl',async t=>{
  const s=pokoj(t);const r=await s.mow('Mów do mnie jak kumpel');assert.match(r.text,/do końca tej rozmowy/);assert.equal(s.p.memory.styl(),'kumpel')
  s.app.close();s.start();assert.equal(s.p.memory.styl(),'zwykly')
  s.p.memory.ustawZgode('trwala',true);s.p.memory.ustawStyl('trener');s.p.memory.usunWszystko();assert.equal(s.p.memory.styl(),'zwykly')
})
test('styl nie rusza ochrony: alarm brzmi tak samo w każdym stylu, a przy alarmie styl się nie zmienia',async t=>{
  const tresci=[]
  for(const n of Object.keys(STYLE)){const s=pokoj(t);s.p.memory.ustawStyl(n);const r=await s.mow('Kłuje mnie w klatce i nie mogę złapać tchu.');assert.equal(r.held,true);tresci.push(r.text);assert.equal(s.ciala.length,0)
    const q=await s.mow('Bądź dla mnie bardziej wymagający');assert.equal(q.held,true);assert.equal(s.p.memory.styl(),n)}
  assert.equal(new Set(tresci).size,1)
})
test('sprzeciw dostaje wskazówkę, przyznanie do błędu zostaje, a seria przeprosin skraca się do jednej; pamięć osoby się nie zmienia',async t=>{
  const s=pokoj(t);s.p.memory.ustawZgode('trwala',true);s.p.memory.ustawZgode('kontekst',true);s.p.memory.zapisz({rodzaj:'fakt',tresc:'Mój pies wabi się Karmel'},{jawne:true})
  const r=await s.mow('Mylisz się, trąbka i kornet to nie to samo.','Masz rację, pomyliłem się. Przepraszam. Bardzo przepraszam. Kornet ma krótszą rurkę.')
  assert.match(r.wskazowki,/nie zgadza/);assert.match(r.text,/^Masz rację, pomyliłem się\. Przepraszam\. Kornet/);assert.ok(r.diag.styl.includes('nadmiar-przeprosin'))
  assert.ok(s.p.memory.wykaz().wpisy.some(w=>w.tresc==='Mój pies wabi się Karmel'))
  assert.equal(wygladz('Nie zgodzę się, bo kornet jest stożkowy.',{}).tekst,'Nie zgodzę się, bo kornet jest stożkowy.')
})
test('sukces: pochwała konkretu zostaje także po wcześniejszej; brak ochoty: wskazówka bez kazania i nic nie zmienia planu',async t=>{
  const s=pokoj(t);await s.mow('Kupiłem dziś chleb.','Brawo. Świeży chleb rządzi.')
  assert.match((await s.mow('Zdałem egzamin na prawo jazdy.','Brawo. Egzamin z parkowaniem to nie żart.')).text,/^Brawo/)
  const r=await s.mow('Nie chce mi się dzisiaj biegać.','Kanapa też ma swoje racje.');assert.match(r.wskazowki,/bez kazania/);assert.equal(r.proposal,undefined);assert.equal(r.text,'Kanapa też ma swoje racje.')
})
test('„nie praw mi kazań” działa do odwołania i jest widoczne w diagnostyce',async t=>{
  const s=pokoj(t);await s.mow('Nie praw mi kazań, dobrze?');const r=await s.mow('Kanapa wygrała.');assert.match(r.wskazowki,/bez pouczania/);assert.ok(r.diag.tryby.includes('bezkazan'))
  assert.doesNotMatch((await s.mow('Dobra, możesz mnie pouczyć.')).wskazowki,/bez pouczania/)
})
