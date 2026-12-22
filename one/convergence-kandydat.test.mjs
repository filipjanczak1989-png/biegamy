import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {BRAMKI,MUTACJE,BLOKADY,ZRODLA,doWznowienia,ocen,testy,wSkladzie,werdykt} from './convergence/kandydat.mjs'

const podsumowanie=(w={})=>Object.entries({tests:5400,suites:0,pass:5398,fail:0,cancelled:0,skipped:2,todo:0,...w}).map(([n,v])=>'ℹ '+n+' '+v).join('\n')

test('bramka kandydata wymaga dowodu: puste wyjście, przerwanie, brak programu i kod błędu to niezaliczenie',()=>{
  for(const b of [...BRAMKI,...MUTACJE]){
    assert.equal(ocen(b,{status:0,stdout:'',stderr:''}).ok,false,b.nazwa+': kod 0 bez dowodu')
    assert.equal(ocen(b,{status:0,stdout:'OK\nzaliczony\n',stderr:''}).ok,false,b.nazwa+': samo słowo OK')
  }
  const b={nazwa:'próba',dowod:()=>({ok:true,wynik:'dowód'})}
  assert.deepEqual(ocen(b,{status:0,stdout:'',stderr:''}),{nazwa:'próba',ok:true,wynik:'dowód'})
  assert.equal(ocen(b,{status:1,stdout:'',stderr:''}).ok,false)
  assert.equal(ocen(b,{status:null,signal:'SIGTERM',stdout:'',stderr:''}).powod,'przerwano: SIGTERM')
  assert.equal(ocen(b,spawnSync('/nie/ma/takiego/programu',[],{encoding:'utf8'})).ok,false)
})

test('regresja: liczy się próg, każdy błąd i każde pominięcie z nazwy',()=>{
  const log='﹣ migracja gry (0.2ms) # brak pliku\n'+podsumowanie({skipped:1,pass:5399})
  assert.deepEqual(testy(log,5300),{ok:true,wynik:'5399/5400, pominięte 1',pominiete:['migracja gry']})
  for(const zle of [{fail:1,pass:5397},{cancelled:1,pass:5397},{todo:1},{tests:5200,pass:5198},{pass:5000}])
    assert.equal(testy(podsumowanie(zle),5300).ok,false,JSON.stringify(zle))
  assert.equal(testy(podsumowanie().replace('ℹ fail 0\n',''),5300).ok,false,'urwane podsumowanie')
})

test('scenariusz 20 kroków: częściowy może być wyłącznie krok 11, każda inna ocena zatrzymuje kandydata',()=>{
  const b=BRAMKI.find(x=>x.nazwa.startsWith('20 kroków'))
  const log=(zmien=x=>x)=>Array.from({length:20},(_,i)=>zmien(String(i+1).padStart(2)+(i===10?'. częściowy     Krok':'. zaliczony     Krok'),i)).join('\n')
  assert.equal(ocen(b,{status:0,stdout:log(),stderr:''}).ok,true)
  for(const na of ['częściowy','NIEZALICZONY'])assert.equal(ocen(b,{status:0,stdout:log((x,i)=>i===7?x.replace('zaliczony',na):x),stderr:''}).ok,false,na)
  for(const na of ['zaliczony','NIEZALICZONY'])assert.equal(ocen(b,{status:0,stdout:log((x,i)=>i===10?x.replace('częściowy',na):x),stderr:''}).ok,false,'krok 11: '+na)
  assert.equal(ocen(b,{status:0,stdout:log().split('\n').slice(1).join('\n'),stderr:''}).ok,false,'brak kroku')
})

test('wznowienie: tylko ten sam commit i Node, tylko zaliczone bramki, których log nadal zawiera dowód',()=>{
  const lista=[{nazwa:'a',dowod:l=>({ok:l.includes('DOWÓD'),wynik:'x'})},{nazwa:'b',dowod:l=>({ok:l.includes('DOWÓD'),wynik:'x'})}],tu={commit:'c1',node:'24'}
  const stan=(zm={})=>({commit:'c1',node:'24',bramki:[{nazwa:'a',ok:true,sekundy:5,zakonczono:'t'},{nazwa:'b',ok:false,sekundy:1}],...zm}),log=()=>'DOWÓD'
  assert.deepEqual(doWznowienia(stan(),tu,lista,log).map(w=>[w.nazwa,w.ok,w.sekundy,w.zakonczono]),[['a',true,5,'t']],'niezaliczona bramka biegnie jeszcze raz')
  for(const [opis,s,t,l] of [['inny commit',stan({commit:'c2'}),tu,log],['inny Node',stan({node:'25'}),tu,log],['brak stanu',null,tu,log],['brak commita',stan({commit:''}),{commit:'',node:'24'},log],
    ['log bez dowodu',stan(),tu,()=>'nic'],['brak logu',stan(),tu,()=>null],['brak listy',stan({bramki:undefined}),tu,log]])assert.deepEqual(doWznowienia(s,t,lista,l),[],opis)
})

test('zestaw mutacji w dwóch częściach zalicza się tylko wtedy, gdy części pokrywają całość',()=>{
  const [pierwsza,druga]=MUTACJE.filter(m=>m.nazwa.startsWith('mutacje Convergence'))
  assert.deepEqual([pierwsza,druga].map(m=>m.polecenie.at(-1)),['1-90','91-9999'])
  const log=(n,calosc)=>({status:0,stdout:'Wykryto wszystkie '+n+(calosc?' z wybranych (całość: '+calosc+')':''),stderr:''})
  assert.deepEqual([ocen(pierwsza,log(90,164)).ok,ocen(druga,log(74,164)).ok],[true,true])
  for(const [b,n,c] of [[pierwsza,89,164],[pierwsza,90,90],[pierwsza,164,undefined],[druga,73,164],[druga,90,164],[druga,0,90]])assert.equal(ocen(b,log(n,c)).ok,false,n+' z '+c)
  assert.equal(ocen(druga,{status:1,stdout:'Niewykryte mutacje: 1',stderr:''}).ok,false)
})

test('werdykt: kandydat tylko z kompletem, wydania nie ogłasza nigdy',()=>{
  const komplet=()=>({czyste:true,zrodla:ZRODLA.map(z=>({sha:z.sha,ok:true})),bramki:BRAMKI.map(b=>({nazwa:b.nazwa,ok:true}))})
  assert.deepEqual(werdykt(komplet()),{kandydat:true,wydanie:false,brak:[],blokady:BLOKADY.map(b=>b.id)})
  assert.equal(werdykt({...komplet(),czyste:false}).kandydat,false)
  for(const pole of ['zrodla','bramki'])for(const i of komplet()[pole].keys()){
    const bez=komplet(),zly=komplet()
    bez[pole].splice(i,1)
    zly[pole][i].ok=false
    for(const r of [bez,zly])assert.deepEqual([werdykt(r).kandydat,werdykt(r).wydanie,werdykt(r).brak.length],[false,false,1],pole+' '+i)
  }
  assert.equal(werdykt(komplet(),[...BRAMKI,...MUTACJE]).kandydat,false,'zamówione mutacje też muszą przejść')
  assert.equal(werdykt({}).kandydat,false)
})

test('skład: źródło musi być w historii, a brak Cloud Lab trzeba umieć wykazać',()=>{
  const [zrodlo]=ZRODLA,obcy=ZRODLA.find(z=>z.obcy)
  assert.ok(obcy&&ZRODLA.every(z=>/^[0-9a-f]{40}$/.test(z.sha)))
  for(const plytkie of [false,true])assert.deepEqual([0,1,128,null].map(s=>wSkladzie(zrodlo,s,plytkie)),[true,false,false,false])
  assert.deepEqual([0,1,128,null].map(s=>wSkladzie(obcy,s,false)),[false,true,true,false])
  assert.deepEqual([0,1,128,null].map(s=>wSkladzie(obcy,s,true)),[false,true,false,false],'płytka kopia nie dowodzi braku')
})

test('każda blokada ma właściciela i opis zamknięcia w dokumencie',()=>{
  const opis=readFileSync(new URL('./convergence/KANDYDAT-BETA.md',import.meta.url),'utf8')
  assert.ok(BLOKADY.length&&new Set(BLOKADY.map(b=>b.id)).size===BLOKADY.length)
  for(const {id,opis:co,kto} of BLOKADY)assert.ok(co&&kto&&opis.includes('| '+id+' |'),id)
  assert.equal(opis.match(/^\| B\d+ \|/gm).length,BLOKADY.length,'dokument i program mają tę samą listę')
})
