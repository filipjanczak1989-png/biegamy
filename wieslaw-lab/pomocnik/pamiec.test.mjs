// Cały cykl życia informacji przy prawdziwym One: co Wiesław pamięta, co idzie do modelu i co po usunięciu nie ma prawa wrócić.
// „Do modelu” znaczy tu: dosłownie w żądaniu, które model próbny dostał. Nazwa Hortensja nie występuje nigdzie indziej.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {swiatPomocnika,modelProbny,az,czekaj,BEZ_ONE as skip} from './swiat.mjs'
const FAKT='Zapamiętaj, że moja siostra ma na imię Hortensja.',PYTANIE='Pamiętasz, jak ma na imię moja siostra?',ZGODY={wlaczony:true,model:true,trwala:true,kontekst:true}
async function proba(t,zgody=ZGODY,o={}){
  const m=modelProbny(),w=await swiatPomocnika(t,{model:m,...o});w.m=m;w.a=await w.x.wejdz('ania');await w.ustaw(w.a,zgody)
  w.pam=()=>w.x.s.ok('czeslawPomocnikPamiec',{},w.a);w.wie=async(tekst=PYTANIE)=>{const n=m.zadania.length;await w.pyta(w.a,tekst);const j=JSON.stringify(m.zadania.slice(n));if(process.env.POKAZ&&/Hortensj/.test(j))console.log(tekst,j.match(/.{160}Hortensj.{120}/)?.[0]);return /Hortensj/.test(j)}
  w.dysk=()=>readdirSync(join(w.dir,'dane'),{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).some(f=>readFileSync(join(f.parentPath,f.name)).includes('Hortensj'))
  return w
}
const ma=p=>/Hortensj/.test(JSON.stringify(p))

test('bez zgody na pamięć: działa w tej rozmowie, nie leży na dysku i nie przeżywa restartu',{skip},async t=>{
  const w=await proba(t,{wlaczony:true,model:true});await w.pyta(w.a,'Moja siostra Hortensja gra na wiolonczeli.');assert.equal(await w.wie(),true,'ta sama rozmowa')
  assert.equal(w.dysk(),false);await w.stop();await w.start();assert.equal(await w.wie(),false);assert.equal(ma(await w.pam()),false)
})
test('za zgodą: wpis jest w wykazie zwykłym słowem, przeżywa restart usługi i trafia do modelu',{skip},async t=>{
  const w=await proba(t);await w.pyta(w.a,FAKT);const p=await w.pam();assert.equal(p.wpisy.length,1);assert.deepEqual([p.wpisy[0].rodzaj,p.wpisy[0].doModelu,p.podsumowanie],['O Tobie',true,'Pamiętam 1 rzecz. Każdą możesz usunąć.'])
  await w.stop();await w.start();assert.equal(ma(await w.pam()),true);assert.equal(await w.wie(),true)
})
test('zgoda włączona później nie działa wstecz; powiedziane bez zgody na model nie idzie do niego nigdy samo',{skip},async t=>{
  const w=await proba(t,{wlaczony:true});await w.pyta(w.a,'Moja siostra Hortensja gra na wiolonczeli.')
  await w.ustaw(w.a,{model:true,trwala:true,kontekst:true});assert.equal((await w.pam()).wpisy.length,0);assert.equal(await w.wie(),false)
})
test('cofnięcie zgody: pamięć trwała idzie do kosza, a cofnięcie przekazywania zatrzymuje wspomnienia, choć wpis zostaje u właściciela',{skip},async t=>{
  const w=await proba(t);await w.pyta(w.a,FAKT);await w.ustaw(w.a,{kontekst:false});assert.equal(await w.wie(),false);const p=await w.pam();assert.deepEqual([p.wpisy.length,p.wpisy[0].doModelu],[1,false])
  await w.ustaw(w.a,{kontekst:true,trwala:false});const q=await w.pam();assert.equal(q.wpisy.length,0);assert.equal(await w.wie(),false)
})
test('zmiana zdania: poprawka zastępuje, stara wartość nie idzie do modelu jako aktualna',{skip},async t=>{
  const w=await proba(t);await w.pyta(w.a,FAKT);await w.pyta(w.a,'Popraw: moja siostra ma na imię Melania.');const p=await w.pam();assert.match(JSON.stringify(p.wpisy.filter(x=>x.aktualne)),/Melani/);assert.doesNotMatch(JSON.stringify(p.wpisy.filter(x=>x.aktualne)),/Hortensj/)
})
test('usunięcie jednego wspomnienia: nie wraca historią, streszczeniem ani dopowiedzeniem, także po restarcie; reszta zostaje',{skip},async t=>{
  const w=await proba(t);await w.pyta(w.a,FAKT);await w.pyta(w.a,'Zapamiętaj, że lubię jazz.');assert.equal(await w.wie(),true)
  const id=(await w.pam()).wpisy.find(ma).id;assert.deepEqual(await w.x.s.ok('czeslawPomocnikPamiecUsun',{id,potwierdzam:true},w.a),{usunieto:true,czeka:false})
  for(const q of [PYTANIE,'A siostra?','O czym rozmawialiśmy?'])assert.equal(await w.wie(q),false,q)
  assert.match(JSON.stringify((await w.pam()).wpisy),/jazz/);await w.stop();assert.equal(w.dysk(),false,'ani na dysku');await w.start();assert.equal(await w.wie(),false);assert.equal(ma(await w.pam()),false)
})
test('zapomnienie słowem idzie do kosza na dziesięć minut: do modelu nie wraca, a człowiek może je cofnąć',{skip},async t=>{
  const w=await proba(t);await w.pyta(w.a,FAKT);await w.pyta(w.a,'Zapomnij o mojej siostrze.');const p=await w.pam();assert.deepEqual([p.wpisy.length,p.kosz.length],[0,1]);assert.equal(await w.wie(),false)
  assert.equal((await w.x.s.ok('czeslawPomocnikPamiec',{przywroc:p.kosz[0].id},w.a)).wpisy.length,1);assert.equal(await w.wie(),true)
})
test('usunięcie całej pamięci i rozmowy: nic nie zostaje w wykazie, w rozmowie ani w modelu; przy martwym procesie wykona się przed następnym słowem',{skip},async t=>{
  const w=await proba(t);await w.pyta(w.a,FAKT);await w.stop()
  assert.deepEqual(await w.x.s.ok('czeslawPomocnikPamiecUsun',{wszystko:true,potwierdzam:true},w.a),{usunieto:false,czeka:true});assert.equal((await w.stan(w.a)).usuwanie,true)
  await w.start();assert.equal(await w.wie(),false);assert.equal(ma(await w.pam()),false);assert.equal((await w.stan(w.a)).usuwanie,false)
})
test('„Usuń rozmowę” na ekranie One usuwa też rozmowę u pomocnika, a wspomnienia zostawia',{skip},async t=>{
  const w=await proba(t);await w.pyta(w.a,'Zapamiętaj, że lubię jazz.');await w.pyta(w.a,'Moja siostra Hortensja gra na wiolonczeli.')
  const r=await w.x.s.ok('czeslawZapomnij',{potwierdzam:true},w.a);assert.equal(r.pomocnik,'usunieto')
  const n=w.m.zadania.length;await w.pyta(w.a,'Co u Ciebie?');assert.doesNotMatch(JSON.stringify(w.m.zadania.slice(n)),/wiolonczel/);assert.match(JSON.stringify((await w.pam()).wpisy),/jazz/)
})
test('druga karta usuwa wspomnienie, gdy pierwsza czeka na odpowiedź: tura przepada, wynik modelu nie jest pokazany ani zapamiętany',{skip},async t=>{
  let pusc=null,czekajacy=false;const m=modelProbny(()=>czekajacy?new Promise(r=>{pusc=()=>r({text:'Twoja siostra to Hortensja.',cost:.00001})}):'Dobrze, słucham.'),w=await swiatPomocnika(t,{model:m}),a=await w.x.wejdz('ania');await w.ustaw(a,ZGODY);await w.pyta(a,FAKT)
  const id=(await w.x.s.ok('czeslawPomocnikPamiec',{},a)).wpisy[0].id;czekajacy=true;const p=w.pyta(a,PYTANIE);await az(()=>pusc);await w.x.s.ok('czeslawPomocnikPamiecUsun',{id,potwierdzam:true},a);pusc();const r=await p
  assert.doesNotMatch(JSON.stringify(r),/Hortensj/);czekajacy=false;const n=m.zadania.length;await w.pyta(a,PYTANIE);assert.doesNotMatch(JSON.stringify(m.zadania.slice(n)),/Hortensj/)
})
test('zmiana telefonu: nowe logowanie tej samej osoby widzi tę samą pamięć, a usunięcie na jednym obowiązuje na obu',{skip},async t=>{
  const w=await proba(t);await w.pyta(w.a,FAKT);const stara=w.a;w.a=await w.x.wejdz('ania');assert.notEqual(w.a,stara);assert.equal(ma(await w.pam()),true);assert.equal(await w.wie(),true);await w.x.s.ok('czeslawPomocnikPamiecUsun',{wszystko:true,potwierdzam:true},stara);assert.equal(await w.wie(),false,'usunięcie na jednym telefonie obowiązuje na drugim')
})
test('dane sportowe: do modelu idą tylko za osobną zgodą, a po jej cofnięciu liczby nie wracają historią',{skip},async t=>{
  const w=await proba(t,{wlaczony:true,model:true},{dziennik:true});w.a=w.ania;await w.ustaw(w.a,{wlaczony:true,model:true})
  const n0=w.m.zadania.length;await w.pyta(w.a,'Ile przebiegłem w zeszłym tygodniu?');await w.pyta(w.a,'I co o tym myślisz?');assert.doesNotMatch(JSON.stringify(w.m.zadania.slice(n0)),/35,55|5:21/,'bez zgody')
  await w.ustaw(w.a,{sport:true});await w.pyta(w.a,'Ile przebiegłem w zeszłym tygodniu?');await w.pyta(w.a,'I co o tym myślisz?')
  await w.ustaw(w.a,{sport:false});const n=w.m.zadania.length;await w.pyta(w.a,'I co o tym myślisz?');await w.pyta(w.a,'Co u Ciebie?');assert.doesNotMatch(JSON.stringify(w.m.zadania.slice(n)),/35,55|5:21/)
})
test('wykaz nie zdradza niczego przy wyłączonej usłudze: jawna odmowa zamiast pustej listy',{skip},async t=>{
  const w=await proba(t);await w.pyta(w.a,FAKT);await w.stop();assert.equal(await w.x.st('czeslawPomocnikPamiec',{},w.a),503);assert.equal(await w.x.st('czeslawPomocnikUstaw',{trwala:false},w.a),503)
})
