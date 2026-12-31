// Most do Sports Brain II: kopia nietknięta, rejestr obok rozmowy, poprawki, pytania uzupełniające, stan wiedzy i kontrola wysyłki według aktualnych zgód.
// Symulator zamiast modelu. Zachowania żywego Haiku na narzędziach Cloud II ten test nie sprawdza.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {portySportsBrain2,SPORTS_BRAIN_2,filtrujHistorie,fragment,POMINIETE} from './most2.mjs'
const kopia=n=>new URL('../sports-brain-2/'+n,import.meta.url)
test('kopia Sports Brain II jest nietknięta (sha256 z MANIFEST.json) i nie ma w niej nic spoza wykazu',()=>{
  const m=JSON.parse(readFileSync(kopia('MANIFEST.json'),'utf8'))
  assert.equal(m.sha,'249da52801bcd8d68c9e78c6779d12c41f0a5a0a');assert.equal(SPORTS_BRAIN_2.sha,m.sha)
  for(const [plik,skrot] of Object.entries(m.pliki))assert.equal(createHash('sha256').update(readFileSync(kopia(plik))).digest('hex'),skrot,plik)
  assert.equal(readdirSync(kopia('.'),{recursive:true,withFileTypes:true}).filter(e=>e.isFile()&&e.name!=='MANIFEST.json').length,Object.keys(m.pliki).length)
})
const port=()=>portySportsBrain2(zrodloSyntetyczne()).ports('filip')
test('rejestr obok rozmowy: obliczenie, wariant z pytaniem uzupełniającym, poprawka i odniesienie do ostatniego wyniku',()=>{
  const p=port()
  const a=p.calc('10 km w 50 minut, jakie tempo?');assert.match(a.tresc,/5:00\/km/);assert.equal(a.obliczenie,'o1')
  const b=p.calc('A gdybym pobiegł trochę wolniej?');assert.equal(b.stan,'dopytaj');assert.match(b.tresc,/o ile wolniej/)
  const c=p.calc('o 10 sekund');assert.equal(c.stan,'policzone');assert.match(c.tresc,/5:10\/km/);assert.match(c.tresc,/nie zmienia planu/)
  const d=p.calc('Nie, 12 km');assert.match(d.tresc,/^Poprawione: .*4:10\/km/)
  const e=p.calc('A na stadionie?');assert.match(e.tresc,/Liczba okrążeń: 30/)
  const r=p.rejestr({model:true,sport:true,zdrowie:true})
  assert.ok(r.wpisy.length>=3)
  assert.ok(r.wpisy.some(w=>w.zastapione),'poprawka zastępuje wcześniejsze obliczenie, a nie stoi obok niego')
  assert.ok(r.wpisy.every(w=>!('argumenty' in w)&&!('watek' in w)),'model nie dostaje wątków ani argumentów')
})
test('pytanie bez punktu odniesienia kończy się pytaniem, a nie zgadywaniem',()=>{
  const p=port();p.calc('10 km w 50 minut, jakie tempo?')
  const o=p.calc('Co muszę poprawić?')
  assert.equal(o.stan,'dopytaj');assert.match(o.tresc,/względem jakiego celu/);assert.doesNotMatch(o.tresc.replace(/o\d/g,''),/\d/)
})
test('odpowiedź głosem jest krótka i nie ma w niej liczby spoza wyniku',()=>{
  const p=port(),t=p.calc('Ile przebiegłem w zeszłym tygodniu?'),g=port().calc('Ile przebiegłem w zeszłym tygodniu?',{glos:true})
  assert.equal(t.zakres,'sport');assert.ok(g.tresc.length<=160,g.tresc);assert.ok(g.tresc.length<t.tresc.length)
  const cyfry=s=>s.match(/\d+(?:[.,:]\d+)*/g)??[]
  for(const c of cyfry(g.tresc))assert.ok(t.tresc.includes(c),'liczba '+c+' jest w pełnym wyniku')
})
test('brak danych jest nazwany: plan bez autora nie jest planem trenera, start bez oznaczenia nie jest startem',()=>{
  const p=port()
  assert.match(p.calc('Czy realizuję plan trenera?').tresc,/nie wiadomo, czy to plan trenera/)
  assert.match(p.calc('Porównaj z moim poprzednim startem').tresc,/nie ma biegu oznaczonego jako start/)
})
test('stan wiedzy: co One ma, czego nie ma; bez liczb z dziennika',()=>{
  const o=port().calc('Jakie masz dane o moich biegach?')
  assert.match(o.tresc,/Mam w One: .*biegi/);assert.match(o.tresc,/Nie mam: .*tętno/);assert.doesNotMatch(o.tresc,/\d/)
  assert.ok(port().stan().brak.length>0)
})
test('„dlaczego akurat to?” zostaje przy dotychczasowej drodze, a plan na jutro przy One',()=>{
  const p=port()
  assert.equal(p.calc('Dlaczego akurat to dzisiaj?'),null);assert.equal(p.calc('Co mam jutro?'),null);assert.equal(p.calc('Jak się masz?'),null)
  assert.match(p.why({przesuniecie:1}).zdanie,/nie będę zgadywał/)
})
test('narzędzia dla modelu: bez zgody sportowej tylko arytmetyka, bez zgody na model nic; wynik idzie jako pakiet przycięty do zgód',()=>{
  const p=port()
  assert.equal(p.narzedzia('Ile przebiegłem w zeszłym tygodniu?',{}).narzedzia.length,0)
  const bez=p.narzedzia('Ile przebiegłem w zeszłym tygodniu?',{model:true}).narzedzia.map(n=>n.name),ze=p.narzedzia('Ile przebiegłem w zeszłym tygodniu?',{model:true,sport:true}).narzedzia.map(n=>n.name)
  assert.ok(!bez.includes('kalkulator_statystyki'));assert.ok(ze.includes('kalkulator_statystyki'));assert.ok(ze.length<20,'dobór według pytania, nie cały zestaw')
  const k=p.krok('kalkulator_tempo',{dystans:{wartosc:10,jednostka:'km'},czas:{minuty:50}},{zgody:{model:true}})
  assert.ok(k.id);assert.match(JSON.stringify(k.pakiet),/5:00\/km/)
})
test('kontrola wysyłki: zapis liczby z obliczenia sportowego nie wychodzi bez aktualnej zgody; po jej nadaniu wychodzi',()=>{
  const p=port(),o=p.calc('Ile przebiegłem w zeszłym tygodniu?'),zapis=/Dystans: ([\d,]+ km)/.exec(o.tresc)[1]
  assert.equal(p.wysylka([{role:'user',content:'Czy '+zapis+' to dużo?'}],{model:true,sport:false}).czyste,false)
  assert.equal(p.wysylka([{role:'user',content:'Czy '+zapis+' to dużo?'}],{model:true,sport:true}).czyste,true)
  assert.equal(p.wysylka([{role:'user',content:'Jak tam?'}],{model:true,sport:false}).czyste,true)
  p.wyczysc();assert.equal(p.wysylka([{role:'user',content:zapis}],{model:true}).czyste,true)
})
test('filtr historii Cloud II: po cofnięciu zgody sportowej stare fragmenty sportowe nie wychodzą, nieoznaczone też nie',()=>{
  const h=[fragment('uzytkownik','Ile przebiegłem?',{zakres:'pytanie'}),fragment('asystent','43,1 km',{zakres:'sport',obliczenie:'o1'}),{rola:'asystent',tresc:'bez oznaczenia'}]
  assert.deepEqual(filtrujHistorie(h,{model:true,sport:true}).historia.map(x=>x.tresc),['Ile przebiegłem?','43,1 km',POMINIETE])
  const po=filtrujHistorie(h,{model:true,sport:false})
  assert.equal(po.pominiete,2);assert.ok(!JSON.stringify(po.historia).includes('43,1'))
  assert.equal(filtrujHistorie(h,{}).historia.length,0)
})
function swiat(t){
  const dir=mkdtempSync(join(tmpdir(),'sb2-')),source=zrodloSyntetyczne(),{ports}=portySportsBrain2(source)
  const s={czas:Date.parse('2026-12-30T08:00:00Z'),bodies:[]}
  s.engine={model:'claude-haiku-5-5',live:false,ask:async b=>{s.bodies.push(b);return {text:'Opowiadaj dalej.',cost:0}}}
  s.app=lab({path:join(dir,'db'),engine:s.engine,now:()=>s.czas,source,ports,soul:dusza({konfiguracja:'dluga'})})
  t.after(()=>{s.app.close();rmSync(dir,{recursive:true,force:true})})
  s.pokoj=()=>s.app.open('filip')
  s.mow=async(text,o={})=>{s.czas+=20000;const n=s.bodies.length,r=await s.pokoj().run({text,consent:true,...o});r.wyslane=s.bodies.length>n?JSON.stringify(s.bodies.at(-1).messages):null;return r}
  return s
}
test('w pokoju: liczby i poprawki odpowiada Sports Brain II lokalnie, bez modelu; usunięcie rozmowy czyści rejestr',async t=>{
  const s=swiat(t)
  const a=await s.mow('10 km w 50 minut, jakie tempo?');assert.match(a.text,/5:00\/km/);assert.equal(a.wyslane,null);assert.match(a.evidence.source,/Sports Brain II/)
  const b=await s.mow('Nie, 12 km');assert.match(b.text,/^Poprawione/);assert.equal(b.wyslane,null)
  s.pokoj().forget()
  const c=await s.mow('A na stadionie?');assert.doesNotMatch(c.text,/Liczba okrążeń: 30/)
})
test('w pokoju: liczba z dziennika przytoczona w pytaniu do modelu nie wychodzi bez zgody sportowej; ze zgodą wychodzi',async t=>{
  const s=swiat(t)
  const a=await s.mow('Ile przebiegłem w zeszłym tygodniu?'),zapis=/Dystans: ([\d,]+ km)/.exec(a.text)[1]
  const b=await s.mow('Słuchaj, a te '+zapis+' to w ogóle sporo jak na amatora, co sądzisz?')
  assert.equal(b.wyslane,null,'model nie został wywołany');assert.equal(b.diag.kod,'wysylka')
  s.pokoj().memory.ustawZgode('sport',true)
  const c=await s.mow('Słuchaj, a te '+zapis+' to w ogóle sporo jak na amatora, co sądzisz?')
  assert.ok(c.wyslane?.includes(zapis),JSON.stringify({kod:c.diag?.kod,w:c.wyslane?.slice(-300)}))
  s.pokoj().memory.ustawZgode('sport',false)
  const d=await s.mow('Opowiedz mi coś o ślimakach.')
  assert.ok(d.wyslane&&!d.wyslane.includes(zapis),'po cofnięciu zgody stara tura z liczbą nie wraca w historii '+JSON.stringify({kod:d.diag?.kod,w:d.wyslane}))
})
