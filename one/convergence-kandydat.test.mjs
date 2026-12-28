import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {BRAMKI,MUTACJE,BLOKADY,STOPNIE,USTALENIA,ZRODLA,doWznowienia,ocen,testy,wSkladzie,werdykt} from './convergence/kandydat.mjs'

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
  // Odłożony test przechodzi tylko wtedy, gdy jest znanym ustaleniem odbioru. Ani nowy, ani zamieniony, ani brakujący nie prześlizgnie się po liczbie.
  const u=[{proba:'odbiór 7'}],wiersz=n=>'✖ '+n+' (12.5ms) # DECYZJA: opis\n',dziennik=(...n)=>n.map(wiersz).join('')+podsumowanie({todo:n.length,pass:5398-n.length})+'\n'+n.map(wiersz).join('')
  assert.deepEqual([testy(dziennik('odbiór 7 · zakres'),5300,u).ok,testy(dziennik('odbiór 7 · zakres'),5300,u).wynik],[true,'5397/5400, pominięte 2, otwarte ustalenia 1'])
  for(const zly of [dziennik('inny test'),dziennik('odbiór 7 · zakres','inny test'),dziennik('odbiór 77 · inny'),podsumowanie()])assert.equal(testy(zly,5300,u).ok,false)
  assert.equal(testy(dziennik('odbiór 7 · zakres'),5300).ok,false)
  const zrodlo=readFileSync(new URL('privacy-odbior.test.mjs',import.meta.url),'utf8')
  for(const {proba} of USTALENIA)assert.match(zrodlo,new RegExp("test\\('"+proba+" · [^\\n]*\\{todo:"))
})

test('scenariusze 20 i 15 kroków przechodzą tylko w komplecie, krok częściowy zatrzymuje kandydata',()=>{
  for(const ile of [20,15]){
    const b=BRAMKI.find(x=>x.nazwa.startsWith(ile+' kroków'))
    const log=(zmien=x=>x)=>[...Array.from({length:ile},(_,i)=>zmien(String(i+1).padStart(2)+'. zaliczony     Krok',i)),podsumowanie({tests:1,pass:1,skipped:0})].join('\n')
    assert.equal(ocen(b,{status:0,stdout:log(),stderr:''}).ok,true)
    for(const na of ['częściowy','NIEZALICZONY'])for(const nr of [0,ile-1])
      assert.equal(ocen(b,{status:0,stdout:log((x,i)=>i===nr?x.replace('zaliczony',na):x),stderr:''}).ok,false,na+' '+nr)
    assert.equal(ocen(b,{status:0,stdout:log().split('\n').slice(1).join('\n'),stderr:''}).ok,false,'brak kroku')
    assert.equal(ocen(b,{status:0,stdout:log().replace('ℹ fail 0','ℹ fail 1'),stderr:''}).ok,false,'test, który nie przeszedł')
  }
})

test('bramka commita obejmuje wszystko od ostatniego niezależnego odbioru i nie przepuszcza blokady',()=>{
  const [b]=BRAMKI,zakres=ZRODLA.find(z=>z.nazwa.startsWith('Zero Ghosts')).sha+'..HEAD'
  assert.deepEqual(b.polecenie.slice(-4),['tools/bramka-commit.js','--ci','--zakres',zakres])
  const ok=(koniec,{status=0,z=zakres}={})=>ocen(b,{status,stdout:'  BRAMKA — zakres '+z+'   [CI: blokuja tylko sekrety i anon]   (197 plików, 10616 dodanych linii)\n'+koniec,stderr:''}).ok
  assert.deepEqual([ok('  ✅ Same ostrzeżenia — przechodzi.'),ok('  ✅ Nic do zgłoszenia.')],[true,true])
  assert.deepEqual([ok('  ✖  BLOKADA\n  ✅ Nic do zgłoszenia.'),ok('  ✅ Nic do zgłoszenia.',{z:'HEAD~1..HEAD'}),ok(''),ok('  ✅ Nic do zgłoszenia.',{status:1})],[false,false,false,false])
})

test('wznowienie: tylko ten sam commit i Node, tylko zaliczone bramki, których log nadal zawiera dowód',()=>{
  const lista=[{nazwa:'a',dowod:l=>({ok:l.includes('DOWÓD'),wynik:'x'})},{nazwa:'b',dowod:l=>({ok:l.includes('DOWÓD'),wynik:'x'})}],tu={commit:'c1',node:'24'}
  const stan=(zm={})=>({commit:'c1',node:'24',bramki:[{nazwa:'a',ok:true,sekundy:5,zakonczono:'t'},{nazwa:'b',ok:false,sekundy:1}],...zm}),log=()=>'DOWÓD'
  assert.deepEqual(doWznowienia(stan(),tu,lista,log).map(w=>[w.nazwa,w.ok,w.sekundy,w.zakonczono]),[['a',true,5,'t']],'niezaliczona bramka biegnie jeszcze raz')
  for(const [opis,s,t,l] of [['inny commit',stan({commit:'c2'}),tu,log],['inny Node',stan({node:'25'}),tu,log],['brak stanu',null,tu,log],['brak commita',stan({commit:''}),{commit:'',node:'24'},log],
    ['log bez dowodu',stan(),tu,()=>'nic'],['brak logu',stan(),tu,()=>null],['brak listy',stan({bramki:undefined}),tu,log]])assert.deepEqual(doWznowienia(s,t,lista,l),[],opis)
})

test('zestaw mutacji w częściach zalicza się tylko wtedy, gdy części pokrywają całość bez luk',()=>{
  const czesci=MUTACJE.filter(m=>m.nazwa.startsWith('mutacje Convergence')),zakresy=czesci.map(m=>m.polecenie.at(-1).split('-').map(Number))
  assert.deepEqual(czesci.map(m=>m.nazwa.at(-1)),czesci.map((_,i)=>String(i+1)))
  zakresy.forEach(([od],i)=>assert.equal(od,i?zakresy[i-1][1]+1:1))
  assert.equal(zakresy.at(-1)[1],9999)
  const log=(n,calosc)=>({status:0,stdout:'Wykryto wszystkie '+n+(calosc?' z wybranych (całość: '+calosc+')':''),stderr:''})
  const ile=([od,po],calosc)=>Math.min(po,calosc)-od+1,calosc=zakresy.at(-1)[0]+64
  czesci.forEach((c,i)=>{
    const n=ile(zakresy[i],calosc)
    assert.equal(ocen(c,log(n,calosc)).ok,true,c.nazwa)
    for(const [m,z] of [[n-1,calosc],[n+1,calosc],[n,undefined],[0,calosc],[n,zakresy[i][0]]])assert.equal(ocen(c,log(m,z)).ok,false,c.nazwa+' '+m+' z '+z)
    assert.equal(ocen(c,{status:1,stdout:'Niewykryte mutacje: 1',stderr:''}).ok,false)
  })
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
  assert.deepEqual(BLOKADY.map(b=>b.id),Array.from({length:15},(_,i)=>'B'+(i+1)),'żadna blokada nie znika z macierzy')
  for(const {id,opis:co,kto,stopien} of BLOKADY){
    const wiersz=opis.split('\n').filter(l=>l.startsWith('| '+id+' |'))
    assert.ok(co&&kto&&STOPNIE.includes(stopien)&&wiersz.length===1&&wiersz[0].includes('| '+stopien+' |'),id+' w dokumencie ma ten sam stopień co w programie')
  }
  assert.equal(opis.match(/^\| B\d+ \|/gm).length,BLOKADY.length,'dokument i program mają tę samą listę')
})

test('Chromium wymaga dowodu każdej próby raz, także po podziale',async()=>{
  const {nazwyProb}=await import('./convergence/warianty.mjs')
  const {pozaOdbiorem}=await import('./moduly.mjs')
  const czesci=BRAMKI.filter(b=>b.nazwa.startsWith('Chromium pod izolacją'))
  assert.deepEqual(czesci.flatMap(b=>b.polecenie.slice(3)),nazwyProb.filter(n=>!pozaOdbiorem().proby.includes(n)))
  for(const b of czesci){
    const l=b.polecenie.slice(3),koniec='Wszystkie próby czyste: '+l.length
    const wpisy=l.map(n=>'PROBA '+n.padEnd(18)+' kod 0 · nieoczekiwane brak · inne brak')
    const ok=w=>b.dowod([...w,koniec].join('\n')).ok
    assert.ok(ok(wpisy))
    assert.ok(!ok(wpisy.slice(1)))
    assert.ok(!ok([...wpisy,wpisy[0]]))
    assert.ok(!ok([wpisy.at(-1),...wpisy.slice(1)]))
    assert.ok(!ok([wpisy[0].replace('kod 0','kod 1'),...wpisy.slice(1)]))
    assert.ok(!ok([wpisy[0].replace('brak','obcy'),...wpisy.slice(1)]))
  }
})
