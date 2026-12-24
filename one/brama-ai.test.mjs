// Brama AI dla One: fundament sprawdzany na lokalnych atrapach. Żadnego zewnętrznego modelu, żadnych prawdziwych danych.
import test from 'node:test'
import assert from 'node:assert/strict'
import {cpSync,mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {bramaAI,uprawnieniaZGenesis,CELE,ZAKAZANE_POLA} from './brama-ai.mjs'
import {zgodyZdrowotne} from './convergence/zdrowie.mjs'
import {dokumenty} from './convergence/dokumenty.mjs'
import {swiat} from './convergence/swiat-fit.mjs'
import {ZDROWIE} from './genesis/zdarzenia.mjs'

const tu=n=>fileURLToPath(new URL(n,import.meta.url))
const ANIA={konto:'ania',org:'bm',rola:'zawodnik'},PIOTR={konto:'piotr',org:'bm',rola:'trener'}
const bieg=(o={})=>({dzien:'2026-12-23',rodzaj:'Spokojny',metry:8000,czas:2700,...o})
// Atrapa modelu: pamięta, co dostała, i odpowiada stałym zdaniem. przed: krok wykonywany, kiedy „model pracuje”.
function atrapa({przed=()=>{},odpowiedz='Spokojny tydzień, bez zastrzeżeń.'}={}){
  const dostala=[]
  return {dostala,lokalny:true,model:'atrapa-1',wywolaj:async(cel,rekordy)=>{dostala.push({cel,rekordy});await przed();return odpowiedz}}
}
function uklad({zgody=new Set(),model=atrapa()}={}){
  const pytania=[]
  const uprawnienia=q=>{pytania.push(q);return zgody.has(q.podmiot+'/'+q.cel+'/'+(q.kategoria??''))}
  const dziennik=[],brama=bramaAI({uprawnienia,dostawcy:{atrapa:model},zegar:()=>1798045200000,dziennik})
  return {brama,model,pytania,zgody,dziennik}
}
const odmowa=(kod,powod)=>e=>e.kod===kod&&e.powod===powod
const q=(o={})=>({kto:ANIA,podmiot:'ania',cel:'analiza-treningu',dostawca:'atrapa',dane:[bieg()],...o})

test('domyślna odmowa: bez wyraźnego „tak” nic nie trafia do modelu, a nieznany cel i nieznany dostawca odpadają',async()=>{
  const x=uklad()
  await assert.rejects(x.brama.wywolaj(q()),odmowa(403,'brak-zgody'))
  await assert.rejects(x.brama.wywolaj(q({cel:'cokolwiek'})),odmowa(400,'nieznany-cel'))
  await assert.rejects(x.brama.wywolaj(q({dostawca:'chmura'})),odmowa(403,'nieznany-dostawca'))
  await assert.rejects(x.brama.wywolaj(q({kto:{konto:'ania',org:'bm'}})),odmowa(400,'brak-tozsamosci'))
  await assert.rejects(x.brama.wywolaj(q({dane:'tekst'})),odmowa(400,'zle-dane'))
  assert.equal(x.model.dostala.length,0,'model nie dostał niczego')
  // Uprawnienia, które odpowiadają czymś innym niż true, to nadal odmowa.
  for(const odp of [1,'tak',{},undefined,Promise.resolve(true)]){
    const b=bramaAI({uprawnienia:()=>odp,dostawcy:{atrapa:atrapa()}})
    await assert.rejects(b.wywolaj(q()),odmowa(403,'brak-zgody'),String(odp))
  }
  // Brama nie powstanie bez uprawnień ani z dostawcą, który nie jest lokalną atrapą.
  assert.throws(()=>bramaAI({dostawcy:{atrapa:atrapa()}}))
  for(const zly of [{model:'x',wywolaj:async()=>'x'},{lokalny:false,model:'x',wywolaj:async()=>'x'},{lokalny:'tak',model:'x',wywolaj:async()=>'x'},{lokalny:true,model:'x'}])
    assert.throws(()=>bramaAI({uprawnienia:()=>true,dostawcy:{chmura:zly}}),'dostawca: '+JSON.stringify(zly))
})

test('minimalizacja: do modelu idzie tylko lista pól celu, bez numeru konta, nazwy i tego, czego cel nie potrzebuje',async()=>{
  const x=uklad({zgody:new Set(['ania/analiza-treningu/'])})
  const w=await x.brama.wywolaj(q({dane:[bieg({konto:'ania',nazwa:'Anna Kowalska',email:'a@example.test',feel:'bad',notatka:'TAJNA-NOTATKA',tetno:171,uwagaTrenera:'TAJNA-UWAGA',ruch:null})]}))
  assert.deepEqual(x.model.dostala,[{cel:'analiza-treningu',rekordy:[{dzien:'2026-12-23',rodzaj:'Spokojny',metry:8000,czas:2700}]}])
  assert.ok(Object.isFrozen(x.model.dostala[0].rekordy)&&Object.isFrozen(x.model.dostala[0].rekordy[0]),'atrapa nie dopisze niczego do przekazanych danych')
  assert.equal(w.tresc,'Spokojny tydzień, bez zastrzeżeń.')
  assert.equal(x.dziennik.at(-1).odrzuconychPol,7)
  // Zły kształt dozwolonego pola zatrzymuje całość, zamiast przepuścić coś nieprzewidzianego.
  for(const zle of [{metry:'8 km'},{dzien:'wczoraj'},{rodzaj:'x'.repeat(41)},{czas:-1},{rodzaj:{a:1}}])
    await assert.rejects(x.brama.wywolaj(q({dane:[bieg(zle)]})),odmowa(400,'zly-ksztalt'),JSON.stringify(zle))
  await assert.rejects(x.brama.wywolaj(q({dane:[null]})),odmowa(400,'zly-rekord'))
  await assert.rejects(x.brama.wywolaj(q({dane:Array(401).fill(bieg())})),odmowa(400,'zle-dane'))
  assert.equal(x.model.dostala.length,1)
})

test('lista celów: każdy ma zamknięty wzór pól, kategorie z Genesis i żadnego pola, po którym da się wskazać człowieka',()=>{
  assert.ok(Object.isFrozen(CELE)&&Object.keys(CELE).length>=5)
  for(const [cel,c] of Object.entries(CELE)){
    assert.ok(Array.isArray(c.kategorie)&&c.kategorie.every(k=>ZDROWIE.includes(k)),cel+': kategorie')
    const pola=Object.keys(c.rekord)
    assert.ok(pola.length>0&&pola.every(p=>typeof c.rekord[p]==='function'),cel+': wzór')
    for(const p of pola)assert.ok(!ZAKAZANE_POLA.includes(p),cel+': pole '+p)
  }
  // Pole o zdrowiu wymaga celu, który deklaruje jego kategorię.
  const zdrowotne={feel:'odczucia',notatka:'odczucia',tetno:'tetno',obraz:'zywienie'}
  for(const [cel,c] of Object.entries(CELE))for(const [pole,kat] of Object.entries(zdrowotne))
    if(Object.hasOwn(c.rekord,pole))assert.ok(c.kategorie.includes(kat),cel+' niesie '+pole+' bez kategorii '+kat)
})

test('zakres przed każdym wywołaniem: osobne pytanie o cel i o każdą kategorię zdrowia, bez pamiętania poprzedniej odpowiedzi',async()=>{
  const cel='analiza-treningu-z-odczuciami',x=uklad({zgody:new Set(['ania/'+cel+'/','ania/'+cel+'/odczucia'])})
  const dane=[bieg({feel:'bad',notatka:'Ciężko'})]
  await x.brama.wywolaj(q({cel,dane}))
  assert.deepEqual(x.pytania.map(p=>p.kategoria),[null,'odczucia',null,'odczucia'],'przed wywołaniem i po odpowiedzi modelu')
  assert.ok(x.pytania.every(p=>p.konto==='ania'&&p.podmiot==='ania'&&p.cel===cel&&p.rola==='zawodnik'&&p.org==='bm'))
  // Sama zgoda na cel bez zgody na kategorię: odmowa, model nic nie dostaje.
  x.zgody.delete('ania/'+cel+'/odczucia')
  await assert.rejects(x.brama.wywolaj(q({cel,dane})),odmowa(403,'brak-zgody'))
  // Zgoda cofnięta między dwoma wywołaniami działa od razu.
  x.zgody.add('ania/'+cel+'/odczucia')
  await x.brama.wywolaj(q({cel,dane}))
  x.zgody.clear()
  await assert.rejects(x.brama.wywolaj(q({cel,dane})),odmowa(403,'brak-zgody'))
  assert.equal(x.model.dostala.length,2)
})

test('cudze dane: rekord innej osoby zatrzymuje całe wywołanie, a zgoda jednej osoby nie otwiera danych drugiej',async()=>{
  const x=uklad({zgody:new Set(['ania/analiza-treningu/'])})
  await assert.rejects(x.brama.wywolaj(q({dane:[bieg({konto:'ania'}),bieg({konto:'ela',metry:6789})]})),odmowa(403,'cudze-dane'))
  await assert.rejects(x.brama.wywolaj(q({podmiot:'ela',dane:[bieg({metry:6789})]})),odmowa(403,'brak-zgody'))
  await assert.rejects(x.brama.wywolaj(q({kto:PIOTR,podmiot:'ela',dane:[bieg({metry:6789})]})),odmowa(403,'brak-zgody'))
  assert.equal(x.model.dostala.length,0)
})

test('dziennik: cel, dostawca, wynik i liczby. Nigdy numer konta, treść przekazanych danych ani odpowiedź modelu',async()=>{
  const cel='analiza-treningu-z-odczuciami',x=uklad({zgody:new Set(['ania/'+cel+'/','ania/'+cel+'/odczucia']),model:atrapa({odpowiedz:'ODPOWIEDZ-MODELU o Ani'})})
  await x.brama.wywolaj(q({cel,dane:[bieg({feel:'bad',notatka:'TAJNA-NOTATKA-ANI',metry:4321})]}))
  await assert.rejects(x.brama.wywolaj(q({cel,podmiot:'ela',dane:[bieg({notatka:'TAJNA-NOTATKA-ELI'})]})))
  await assert.rejects(x.brama.wywolaj(q({cel:'<script>ania</script>'})))
  await assert.rejects(x.brama.wywolaj(q({dostawca:'ania-prywatny'})))
  await assert.rejects(x.brama.wywolaj(q({cel,dane:[bieg({konto:'ela'})]})))
  const zapis=JSON.stringify(x.brama.dziennik())
  for(const co of ['ania','ela','piotr','TAJNA','ODPOWIEDZ','4321','bad','Spokojny','2026-12-23'])assert.ok(!zapis.includes(co),'w dzienniku jest: '+co)
  assert.deepEqual(x.brama.dziennik().map(w=>[w.cel,w.dostawca,w.wynik]),[[cel,'atrapa','ok'],[cel,'atrapa','odmowa:brak-zgody'],['nieznany','atrapa','odmowa:nieznany-cel'],
    ['analiza-treningu','nieznany','odmowa:nieznany-dostawca'],[cel,'atrapa','odmowa:cudze-dane']])
  assert.deepEqual(Object.keys(x.brama.dziennik()[0]).sort(),['cel','czas','dostawca','odrzuconychPol','rekordow','wynik','znakow'])
  assert.ok(x.brama.dziennik().every(Object.isFrozen))
})

test('cofnięcie zgody w trakcie pracy modelu: odpowiedź przepada i nie trafia do nikogo',async()=>{
  const zgody=new Set(['ania/analiza-treningu/'])
  const model=atrapa({przed:async()=>{zgody.clear()},odpowiedz:'ODPOWIEDZ-PO-COFNIECIU'})
  const x=uklad({zgody,model})
  await assert.rejects(x.brama.wywolaj(q()),odmowa(409,'zgoda-cofnieta-w-trakcie'))
  assert.equal(model.dostala.length,1,'model zdążył dostać dane, na które w chwili wysłania była zgoda')
  assert.deepEqual(x.brama.dziennik().map(w=>w.wynik),['odmowa:zgoda-cofnieta-w-trakcie'])
  assert.ok(!JSON.stringify(x.brama.dziennik()).includes('ODPOWIEDZ'))
  // Awaria i zła odpowiedź modelu też niczego nie zwracają.
  for(const [zly,powod] of [[{lokalny:true,model:'m',wywolaj:async()=>{throw new Error('TAJNY-BLAD ania')}},'blad-dostawcy'],[{lokalny:true,model:'m',wywolaj:async()=>({tekst:'x'})},'zla-odpowiedz'],[{lokalny:true,model:'m',wywolaj:async()=>''},'zla-odpowiedz']]){
    const dziennik=[],b=bramaAI({uprawnienia:()=>true,dostawcy:{atrapa:zly},dziennik})
    await assert.rejects(b.wywolaj(q()),odmowa(502,powod))
    assert.ok(!JSON.stringify(dziennik).includes('TAJNY'))
  }
})

test('oznaczenie: każdy wynik niesie znacznik treści wygenerowanej z celem, dostawcą i modelem, i nie da się go zdjąć',async()=>{
  const x=uklad({zgody:new Set(['ania/plan/'])}),w=await x.brama.wywolaj(q({cel:'plan'}))
  assert.deepEqual(w.ai,{wygenerowane:true,cel:'plan',dostawca:'atrapa',model:'atrapa-1',czas:1798045200000})
  assert.ok(Object.isFrozen(w)&&Object.isFrozen(w.ai))
  assert.throws(()=>{'use strict';w.ai.wygenerowane=false})
  assert.deepEqual(Object.keys(w).sort(),['ai','tresc'])
})

test('uprawnienia z Genesis: bez zgody na AI brama jest zamknięta dla każdego, a z nią obowiązują zgody zdrowotne i zakresy trenera',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'ai-zgody-'))
  cpSync(tu('dokumenty/'),dir,{recursive:true})
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const d=dokumenty(dir),x=await swiat(t,{zakresy:['plan','treningi'],srodowisko:{beta:'Zamknięta Beta',dokumenty:()=>d}})
  const zdrowie=zgodyZdrowotne(x.g,d.zdrowie),ai=new Set()
  const model=atrapa(),otwarta=bramaAI({uprawnienia:uprawnieniaZGenesis({g:x.g,zdrowie,zgodaAI:(konto,cel)=>ai.has(konto+'/'+cel)}),dostawcy:{atrapa:model}})
  const domyslna=bramaAI({uprawnienia:uprawnieniaZGenesis({g:x.g,zdrowie}),dostawcy:{atrapa:model}})
  const wynik=async(b,o)=>{try{await b.wywolaj(q(o));return 'ok'}catch(e){return e.powod}}
  const odczucia={cel:'analiza-treningu-z-odczuciami',dane:[bieg({feel:'bad',notatka:'Ciężko'})]}
  // Dziś w Genesis nie ma zgody na AI, więc domyślne uprawnienia odmawiają wszystkim, także osobie we własnej sprawie.
  for(const o of [{},{kto:PIOTR},odczucia])assert.equal(await wynik(domyslna,o),'brak-zgody')
  // Z samą zgodą na AI: własne treningi tak, odczucia nie, bo osoba nie zgodziła się na ich przechowywanie.
  ai.add('ania/analiza-treningu');ai.add('ania/analiza-treningu-z-odczuciami')
  assert.deepEqual([await wynik(otwarta,{}),await wynik(otwarta,odczucia)],['ok','brak-zgody'])
  x.g.udzielZdrowie('ania',{kategoria:'odczucia',wersja:d.zdrowie.kategorie.odczucia.wersja})
  assert.equal(await wynik(otwarta,odczucia),'ok')
  // Trener: treningi ma w zakresie, odczuć nie. Zgoda zdrowotna osoby i jej zgoda na AI nie zastępują zakresu dla trenera.
  assert.deepEqual([await wynik(otwarta,{kto:PIOTR}),await wynik(otwarta,{kto:PIOTR,...odczucia})],['ok','brak-zgody'])
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['odczucia'],tekst:'proba-zgody'})
  assert.equal(await wynik(otwarta,{kto:PIOTR,...odczucia}),'ok')
  // Cudza osoba, trener bez relacji, inna rola i zawodnik pytający o kogoś innego.
  assert.equal(await wynik(otwarta,{kto:PIOTR,podmiot:'ela'}),'brak-zgody','Ela nie zgodziła się na AI')
  ai.add('ela/analiza-treningu')
  assert.deepEqual([await wynik(otwarta,{kto:{konto:'tola',org:'bm',rola:'trener'}}),await wynik(otwarta,{kto:{konto:'ewa',org:'bm',rola:'wlasciciel'}}),
    await wynik(otwarta,{kto:{konto:'ela',org:'bm',rola:'zawodnik'}})],['brak-zgody','brak-zgody','brak-zgody'])
  // Cofnięcie zakresu trenera i zgody zdrowotnej zamyka bramę od razu.
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['odczucia']})
  assert.equal(await wynik(otwarta,{kto:PIOTR,...odczucia}),'brak-zgody')
  x.g.cofnijZdrowie('ania',{kategoria:'odczucia'})
  assert.equal(await wynik(otwarta,odczucia),'brak-zgody')
})

// Kontrola nowych integracji. Żaden plik One nie może sam rozmawiać z modelem: ani adresem dostawcy, ani jego biblioteką.
// Kto chce podłączyć model, musi przejść przez bramę, a brama dziś przyjmuje tylko lokalne atrapy.
const DOSTAWCY_AI=/api\.openai\.com|openai\.azure\.com|api\.anthropic\.com|generativelanguage\.googleapis\.com|aiplatform\.googleapis\.com|api\.mistral\.ai|api\.groq\.com|openrouter\.ai|api\.x\.ai|api\.deepseek\.com|api\.cohere\.|api\.together\.xyz|api\.perplexity\.ai|api\.replicate\.com|huggingface\.co\/api|bedrock-runtime|from ['"](?:openai|@anthropic-ai\/sdk|@google\/generative-ai|@mistralai\/[^'"]+|groq-sdk|cohere-ai|ollama|replicate)['"]|:11434\b/
const zrodla=()=>readdirSync(tu('./'),{recursive:true}).filter(n=>/\.(mjs|js|html|py)$/.test(n)&&!/(^|\/)node_modules\//.test(n)&&!/(^|\/)next-lokalny\//.test(n))
test('kontrola integracji: w One nie ma adresu ani biblioteki żadnego dostawcy modeli, a brama zna tylko lokalne atrapy',()=>{
  const pliki=zrodla()
  assert.ok(pliki.length>150,'plików do kontroli: '+pliki.length)
  const trafienia=pliki.filter(n=>n!=='brama-ai.test.mjs'&&DOSTAWCY_AI.test(readFileSync(tu(n),'utf8')))
  assert.deepEqual(trafienia,[],'pliki rozmawiające z modelem poza bramą')
  // Sama kontrola działa: wzorzec łapie to, co ma łapać.
  for(const probka of ["fetch('https://api.openai.com/v1/chat/completions')","import Anthropic from '@anthropic-ai/sdk'","fetch('http://localhost:11434/api/generate')","https://generativelanguage.googleapis.com/v1beta"])assert.ok(DOSTAWCY_AI.test(probka),probka)
  // Brama nie ma w sobie sieci: nie woła fetch, nie otwiera połączeń, nie czyta zmiennych środowiska z kluczami.
  assert.doesNotMatch(readFileSync(tu('brama-ai.mjs'),'utf8'),/\bfetch\(|node:https?|node:net|process\.env|XMLHttpRequest|WebSocket/)
  // Dopóki nie ma decyzji i tekstu zgody, bramy nie woła nic poza próbami.
  const wolajacy=pliki.filter(n=>!n.endsWith('.test.mjs')&&n!=='brama-ai.mjs'&&/brama-ai\.mjs/.test(readFileSync(tu(n),'utf8')))
  assert.deepEqual(wolajacy,[],'brama podłączona do produktu bez odbioru')
})
