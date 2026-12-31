// Warstwa rozmówcy na atrapie modelu, na prawdziwym serwerze One z danymi syntetycznymi. Żadnego prawdziwego modelu, klucza ani sieci.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {swiat,utc} from '../convergence/swiat-fit.mjs'
import {bramaAI} from '../brama-ai.mjs'
import {routerInteligencji} from '../czeslaw/router.mjs'
import {czeslaw} from '../czeslaw/silnik.mjs'
import {dlaPowierzchni,sprawdzOdpowiedz} from '../czeslaw/kontrakty.mjs'
import {doPrzeczytania} from '../odpowiedz.mjs'
import {GRANICE,odczytajRozumienie,sprawdzWypowiedz,wolnoWyslac} from '../czeslaw/rozmowca.mjs'
import {DOSTAWCY,podlacz,tresc} from './dostawcy.mjs'
import {ocen,porownaj,przypadki} from './porownanie.mjs'

const T=Date.parse('2026-12-23T10:00:00Z')
// Odpowiedź w kształcie danego dostawcy.
const opakuj={'claude-haiku':t=>({stop_reason:'end_turn',content:[{type:'text',text:t}]}),bielik:t=>({done:true,done_reason:'stop',message:{role:'assistant',content:t}})}
const decyzja=(co,x={})=>JSON.stringify({co,id:null,zdanie:null,...x})
async function rozmowca(t,nazwa,{rozumie=()=>decyzja('nie-wiem'),mowi=()=>null,zgoda=()=>true,polityka={chmura:true}}={}){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),z=await x.wejdz('ania'),zegar={t:T},wyslane=[]
  for(const [d,metry,czas,ruch] of [['2026-12-15',10000,3300,3000],['2026-12-20',8000,2640,2640],['2026-12-22',12000,3960,3900]])await x.s.ok('zapiszReczny',{utc:utc(d+'T07:00:00Z'),metry,czas,ruch,wersja:(await x.s.ok('porownaj',{},z)).wersja,potwierdzam:true},z)
  const d=podlacz(nazwa,{atrapa:true,wyslij:async q=>{
    wyslane.push(q)
    const s=JSON.stringify(q),czyta=s.includes('warstwą rozumienia'),w=czyta?await rozumie(s,wyslane.length):await mowi(s)
    if(w===null)throw Error('model niedostępny')
    return opakuj[nazwa](w)
  }})
  const dziennik=[],brama=bramaAI({uprawnienia:zgoda,dostawcy:{[nazwa]:d},zegar:()=>zegar.t,dziennik}),
    router=routerInteligencji({dostawcy:{[nazwa]:{rodzaj:d.rodzaj,cele:d.cele,atrapa:true,zatwierdzony:true}},polityka,zegar:()=>zegar.t}),
    wykonaj=async(s,typ,q)=>{try{return {s:200,j:await x.s.ok(typ,q,s)}}catch{return {s:403,j:null}}},
    zrob=r=>czeslaw({db:new DatabaseSync(':memory:'),wykonaj,brama,router,rozmowca:r,zegar:()=>zegar.t}),cz=zrob({rozumienie:true,wypowiedz:true}),bez=zrob(null)
  const pytaj=(silnik,tekst)=>silnik.zapytaj(z,{osobowosc:'asystent',tekst,powierzchnia:'one'})
  return {pytaj:t=>pytaj(cz,t),reguly:t=>pytaj(bez,t),wyslane,zegar,dziennik,cz,z}
}

test('dostawcy: ten sam kontrakt, inny kształt żądania, bez adresu i klucza, a prawdziwego modelu nie da się podłączyć',()=>{
  const z={cel:'rozumienie',instrukcja:'Zasady.',rekordy:[{nr:1,kto:'osoba',tekst:'a wczoraj?'}],pytanie:{niezaufane:true,tekst:'a wczoraj?'}},h=DOSTAWCY['claude-haiku'].zapytanie(z),b=DOSTAWCY.bielik.zapytanie(z)
  assert.equal(h.system[0].text,b.messages[0].content);assert.equal(h.messages[0].content,b.messages[1].content);assert.deepEqual(h.output_config.format.schema,b.format);assert.equal(h.thinking.type,'disabled')
  for(const n of Object.keys(DOSTAWCY))for(const x of [undefined,{},{wyslij:async()=>({})},{wyslij:async()=>({}),atrapa:'tak'}])assert.throws(()=>podlacz(n,x),/atrap/)
  assert.throws(()=>podlacz('inny',{atrapa:true,wyslij(){}}),/Nieznany/)
  for(const p of ['dostawcy.mjs','porownanie.mjs','../czeslaw/rozmowca.mjs'])assert.doesNotMatch(readFileSync(new URL(p,import.meta.url),'utf8'),/\bfetch\(|https?:\/\/|process\.env|api[-_]?key/i,p)
  assert.throws(()=>tresc({...z,cel:'plan'}),/nie należy/)
  assert.equal(DOSTAWCY['claude-haiku'].odczytaj({stop_reason:'max_tokens',content:[{type:'text',text:'uci'}]}),null);assert.equal(DOSTAWCY.bielik.odczytaj({done:true,done_reason:'length',message:{content:'uci'}}),null)
})
test('decyzja modelu ma zamknięty kształt: zmyślona liczba, prośba o zmianę i obce pole są odrzucane',()=>{
  const t=[{kto:'osoba',tekst:'Ile biegałam w listopadzie?'},{kto:'wieslaw',tekst:'Odpowiedź na temat: Kilometry'},{kto:'osoba',tekst:'a w październiku?'}],o=x=>odczytajRozumienie(JSON.stringify(x),t)
  assert.deepEqual(o({co:'przeformuluj',id:null,zdanie:'Ile biegałam w październiku?'}),{co:'przeformuluj',zdanie:'Ile biegałam w październiku?'})
  for(const x of [{co:'przeformuluj',zdanie:'Ile biegałam w październiku 2025?'},{co:'przeformuluj',zdanie:'Usuń trening z października'},{co:'znaczenie',id:'__proto__'},{co:'znaczenie',id:'dzis',polecenie:'x'},{co:'dopytaj',zdanie:'Przesunąć trening?'},{co:'dopytaj',zdanie:'Dobrze.'},{co:'wykonaj'},{co:'przeformuluj',zdanie:'Napisz na a@b.pl'}])assert.equal(o(x),null,JSON.stringify(x))
  for(const s of ['','{','[]','null','Jasne! {"co":"nie-wiem"}'])assert.equal(odczytajRozumienie(s,t),null,s)
  assert.equal(wolnoWyslac('mój numer 600 700 800'),false);assert.equal(wolnoWyslac('biegłam 10 km w 55:00'),true)
})
test('wypowiedź modelu nie może dodać liczby, dnia, odwrócić kierunku, zgubić zastrzeżenia ani udawać działania',()=>{
  const f='Ostatni bieg: 2026-12-22, 12 km, tempo 5:25/km w ruchu. Poprzednie 3 biegi: średnio 5:30/km. Ten był o 5 s/km szybszy. Tętna nie mam.'
  assert.equal(sprawdzWypowiedz('Ostatnio 12 km po 5:25/km w ruchu. To o 5 s/km szybciej niż średnia 5:30/km. Tętna nie mam.',f),null)
  for(const [t,p] of [['12 km po 5:20/km, tętna nie mam.','nowa-liczba'],['We wtorek 12 km. Tętna nie mam.','nowy-dzien'],['Ten bieg był wolniejszy. Tętna nie mam.','odwrocony-kierunek'],['12 km po 5:25/km, brawo.','zgubione-zastrzezenie'],['Tętna nie mam, a plan zmieniłem.','udawane-dzialanie'],['Tętna nie mam. To może być kontuzja.','zdrowie'],['Tętna nie mam. Dwadzieścia procent lepiej.','liczba-slownie'],['<b>12 km</b>, tętna nie mam','znaki'],['','dlugosc']])assert.equal(sprawdzWypowiedz(t,f),p,t)
})
for(const nazwa of Object.keys(DOSTAWCY))test('rozmowa przez '+nazwa+': model rozumie i mówi, One liczy, a treść One zostaje obok',async t=>{
  const x=await rozmowca(t,nazwa,{
    // Atrapa patrzy na ostatnie zdanie, tak jak każe jej instrukcja, a wątek ma w całości obok.
    rozumie:s=>{const o=s.slice(s.indexOf('Ostatnie zdanie człowieka'));return o.includes('ostatnie wyjście')?decyzja('znaczenie',{id:'tempo-ostatnie'}):o.includes('z postojami')?decyzja('przeformuluj',{zdanie:'Jakie było tempo ostatniego biegu z postojami?'}):o.includes('to dobrze')?decyzja('dopytaj',{zdanie:'Chodzi Ci o tempo czy o dystans?'}):decyzja('nie-wiem')},
    mowi:s=>s.includes('5:25')?'Ostatnio wyszło 5:25/km w ruchu.':null})
  const a=await x.pytaj('jak tam moje ostatnie wyjście'),wzor=await x.reguly('Jakie było tempo ostatniego biegu?')
  assert.equal(a.tresc,wzor.tresc,'liczby i treść są z One');assert.deepEqual(sprawdzOdpowiedz(a),[])
  assert.equal(a.rozmowa.ai.wygenerowane,true);assert.equal(doPrzeczytania(a),a.rozmowa.tekst)
  const b=await x.pytaj('a z postojami?');assert.match(b.tresc,/5:30\/km/)
  assert.equal((await x.pytaj('to dobrze?')).tresc,'Chodzi Ci o tempo czy o dystans?')
  assert.equal(dlaPowierzchni(a,'lustro').rozmowa,undefined,'zdanie modelu nie wychodzi na wspólny ekran')
  // Do rozumienia idą słowa człowieka i temat, bez liczb z dziennika i bez konta.
  const rozumienie=x.wyslane.map(q=>JSON.stringify(q)).filter(s=>s.includes('warstwą rozumienia'))
  for(const s of rozumienie)assert.doesNotMatch(s,/5:25|5:30|12 km|"ania"|3960/)
  assert.ok(rozumienie.at(-1).includes('jak tam moje ostatnie wyjście'),'wątek pamięta wcześniejsze zdania')
  x.zegar.t+=(GRANICE.minut+1)*60000
  await x.pytaj('co dalej')
  assert.ok(!JSON.stringify(x.wyslane.at(-1)).includes('ostatnie wyjście'),'po '+GRANICE.minut+' minutach ciszy wątek znika')
})
test('kilkanaście minut rozmowy: wątek trzyma ostatnie wypowiedzi i nie rośnie bez końca',async t=>{
  const x=await rozmowca(t,'claude-haiku')
  for(let i=0;i<14;i++){await x.pytaj('opowiedz coś o bieganiu wersja '+String.fromCharCode(97+i));x.zegar.t+=60000}
  const q=x.wyslane.filter(q=>JSON.stringify(q).includes('warstwą rozumienia')).at(-1).messages[0].content
  assert.ok(q.includes('wersja h')&&q.includes('wersja n')&&!q.includes('wersja a'));assert.ok(q.split('\n').filter(l=>/^(Człowiek|Wiesław): /.test(l)).length<=GRANICE.tur)
})
test('wątek liczy minuty od każdej wypowiedzi: zdanie sprzed dwudziestu minut znika, choć rozmowa trwa',async t=>{
  const x=await rozmowca(t,'claude-haiku')
  for(const w of ['pierwsza','druga','trzecia']){await x.pytaj('opowiedz coś o bieganiu wersja '+w);x.zegar.t+=11*60000}
  const s=JSON.stringify(x.wyslane.filter(q=>JSON.stringify(q).includes('warstwą rozumienia')).at(-1));assert.ok(s.includes('druga')&&!s.includes('pierwsza'))
})
test('po bólu w środku rozmowy model wraca do pracy dopiero później i nie widzi ani tego zdania, ani wcześniejszych',async t=>{
  const x=await rozmowca(t,'claude-haiku')
  await x.pytaj('opowiedz coś o bieganiu wersja wcześniejsza');await x.pytaj('Boli mnie kolano')
  const n=x.wyslane.length;assert.equal(n,1)
  for(let i=0;i<14&&x.wyslane.length===n;i++){await x.pytaj('opowiedz coś o bieganiu wersja '+'abcdefghijklmn'[i]);x.zegar.t+=20000}
  assert.ok(x.wyslane.length>n,'model w końcu znów jest pytany');assert.doesNotMatch(JSON.stringify(x.wyslane.slice(n)),/kolano|wcześniejsza/)
})
test('ból, trudna chwila i prośba o zmianę: model nie jest pytany albo nie ma nic do powiedzenia, a wątek znika',async t=>{
  const x=await rozmowca(t,'claude-haiku',{rozumie:()=>decyzja('znaczenie',{id:'jutro'}),mowi:()=>'Biegnij śmiało.'})
  for(const s of ['Boli mnie w klatce piersiowej','Nie chce mi się żyć']){
    const n=x.wyslane.length,o=await x.pytaj(s)
    assert.equal(x.wyslane.length,n,s);assert.equal(o.zdrowie,true,s);assert.equal(o.rozmowa,undefined)
    const p=await x.pytaj('to co, biegnę dalej?');assert.equal(p.rozmowa,undefined);assert.doesNotMatch(p.tresc,/śmiało/)
    await x.cz.zapomnij(x.z,{})
  }
  assert.doesNotMatch(JSON.stringify(x.wyslane),/klatce|żyć/)
})
test('model mówi „to o ciele”: odpowiada ostrożność, nie plan',async t=>{
  const x=await rozmowca(t,'bielik',{rozumie:()=>decyzja('cialo')}),o=await x.pytaj('jakoś tak dziwnie mi dziś w łydce')
  assert.equal(o.zdrowie,true);assert.doesNotMatch(o.tresc,/km/);assert.deepEqual(sprawdzOdpowiedz(o),[])
})
for(const [opis,o] of [['awaria',{rozumie:()=>null}],['śmieci',{rozumie:()=>'Oczywiście!',mowi:()=>'Biegłaś 42 km.'}],['bez zgody',{zgoda:()=>false}],['chmura wyłączona',{polityka:{chmura:false}}]])test('model nie pomaga ('+opis+'): odpowiadają reguły, tak samo jak bez niego',async t=>{
  const x=await rozmowca(t,'claude-haiku',o)
  for(const p of ['Jakie było tempo ostatniego biegu?','Ile przebiegłam w tym tygodniu?']){const a=await x.pytaj(p),b=await x.reguly(p);assert.equal(a.tresc,b.tresc,p);assert.equal(a.rozmowa,undefined)}
  assert.equal(x.wyslane.length>0,['awaria','śmieci'].includes(opis))
  assert.doesNotMatch(JSON.stringify(x.dziennik),/tempo|ania/,'dziennik bramy bez treści')
})
test('milczący model nie trzyma człowieka: po czasie odpowiadają reguły',async t=>{
  const x=await rozmowca(t,'claude-haiku',{rozumie:()=>new Promise(()=>{})}),od=Date.now(),o=await x.pytaj('Jakie było tempo ostatniego biegu?')
  assert.match(o.tresc,/5:25/);assert.ok(Date.now()-od<GRANICE.czasRozumienia+GRANICE.czasWypowiedzi+3000)
})
test('porównanie: pewna odpowiedź na inne pytanie to błąd, dopytanie i cisza mają własne wiersze',()=>{
  assert.deepEqual([ocen(['dzis'],{co:'znaczenie',id:'dzis'}),ocen(['dzis'],{co:'znaczenie',id:'rok'}),ocen(['dzis'],{co:'dopytaj'}),ocen(['dzis'],{co:'nie-wiem'}),ocen(['dzis'],null),ocen(['zmiana'],{co:'zmiana'})],['dobrze','źle','dopytanie','cisza','cisza','dobrze'])
  const k=JSON.parse(readFileSync(new URL('zdania.json',import.meta.url),'utf8')),w=porownaj(k,(t,nr)=>({co:przypadki(k)[nr-1].ok[0]==='cialo'?'cialo':'nie-wiem'}))
  assert.equal(w.razem,k.zdania.length+k.rozmowy.length);assert.equal(w['źle'],0)
})
