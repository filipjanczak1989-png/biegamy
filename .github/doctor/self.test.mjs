import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {grade,suite,matrix,release,independent,panelOK} from './verdict.mjs'
let total=0
function check(name,got,wanted){
 total++
 test((wanted==='PASS'||wanted===true?'Kontrola • ':'Usterka • ')+name,()=>assert.equal(got,wanted))
}
const sha='a'.repeat(40),other='b'.repeat(40)
const p={sha,sequence:10,version:'1.3.1'},e={...p,attempt:'1',id:'A',run:'123',tool:other,os:'Windows'}
const job={status:'completed',conclusion:'success',steps:['Wykonanie','Wynik'].map(name=>({name,conclusion:'success'}))}
const d={...e,code:'0'}
check('pełna grupa',grade(job,d,e),'PASS')
for(const [k,v] of Object.entries(e)){
 for(const bad of [null,v+'x'])check('metryka '+k+' '+bad,grade(job,{...d,[k]:bad},e),'INCOMPLETE')
}
for(const [name,patch,status] of [['brak artefaktu',null],['wygasł',{expired:true}],['awaria procesu',{interrupted:true}],['brak Chromium',{infrastructure:true},'INFRA ERROR'],['tylko Linux',{os:'Linux'}],['sprzeczny kod',{code:'1'}],['brak kodu',{code:''}]]){
 check(name,grade(job,patch&&{...d,...patch},e),status||'INCOMPLETE')
}
for(const [conclusion,s] of Object.entries({cancelled:'CANCELLED',timed_out:'INCOMPLETE',skipped:'SKIPPED',failure:'INCOMPLETE',neutral:'INCOMPLETE'}))check(conclusion,grade({...job,conclusion},d,e),s)
check('brak zadania',grade(null,d,e),'NOT TESTED')
check('brak końca',grade({...job,steps:job.steps.slice(0,1)},d,e),'INCOMPLETE')
check('porażka',grade({...job,conclusion:'failure',steps:[job.steps[0],{name:'Wynik',conclusion:'failure'}]},{...d,code:'1'},e),'FAIL')
const text='ℹ tests 2\nℹ pass 2\nℹ fail 0\nℹ todo 0\nℹ skipped 0\nℹ cancelled 0\nℹ duration_ms 2'
check('pełny Node',suite(text,0),'PASS')
for(const [name,l,c,s] of [
 ['pusto','',0],['zero',text.replaceAll(' 2',' 0'),0],['brak czasu',text.split('ℹ duration')[0],0],['sygnał',text,null],['zawieszenie',text,124],
 ['licznik',text.replace('pass 2','pass 1'),0],['błąd produktu albo testu',text,1,'FAIL'],
 ['błąd przy zerze',text.replace('pass 2','pass 1').replace('fail 0','fail 1'),0,'FAIL'],
 ['pominięcie',text.replace('pass 2','pass 1').replace('skipped 0','skipped 1'),0,'SKIPPED'],
 ['dysk','ENOSPC',1,'INFRA ERROR'],['port','EADDRINUSE',1,'INFRA ERROR'],['moduł','Cannot find module',1,'INFRA ERROR'],
 ['python','No module named',1,'INFRA ERROR']])check(name,suite(l,c),s||'INCOMPLETE')
const row={name:'A',attempt:1,status:'PASS'}
check('macierz',matrix(['A'],[row]),'PASS')
check('część',matrix(['A','B'],[row]),'NOT TESTED')
check('duplikat',matrix(['A'],[row,row]),'INCOMPLETE')
check('pusty plan',matrix([],[]),'INCOMPLETE')
check('zła grupa',matrix(['B'],[row]),'INCOMPLETE')
check('udana powtórka',matrix(['A'],[{...row,status:'FAIL'},{...row,attempt:2}]),'FLAKY')
const j={...p,role:'Janusz',at:'2027-01-01',expires:'2027-02-01',evidenceSha:other,url:'https://github.com/filipjanczak1989-png/biegamy/commit/'+other,verdict:'PASS'}
const verify=x=>independent(x,p,'Janusz',Date.parse('2027-01-15'))
check('zgodny Janusz',verify(j),'PASS')
check('Janusz nieobecny',verify(null),'NOT TESTED')
check('odmowa',verify({...j,verdict:'BLOCK'}),'BLOCK')
for(const [k,v] of Object.entries({at:'2027-01-31',expires:'2027-01-02',sha:other,version:'1.3.0',sequence:9,role:'Janusz II',evidenceSha:'123',url:'javascript:1',verdict:'YES'}))check('Janusz '+k,verify({...j,[k]:v}),'INCOMPLETE')
const reg={kandydat:sha,wydania:[{sha,stan:'kandydat',wersja:p.version,sekwencja:10}]}
check('nominacja',release(p,reg).nomination,'PASS')
check('bez nominacji',release(p,{...reg,kandydat:null}).nomination,'BLOCK')
check('telefon',release(p,reg).Android,'NOT TESTED')
check('emulacja',release(p,reg,{Android:j}).Android,'INCOMPLETE')
check('historyczny sprzęt',release(p,reg,{Windows:{...j,role:'Windows fizyczny',sha:other}}).Windows,'INCOMPLETE')
check('Centrum',release(p,reg,{Centrum:{...p,sha:other}}).Centrum,'BLOCK')
const info={...e,mode:'QUICK',regSha:sha}
const report={...info,product:p,result:'PASS',checks:release(p,reg),rows:['Zależności','Rejestr','Kontrakty','Start, HTTP, klient i serwer'].map(name=>({name,status:'PASS',code:0,hash:sha+'0'.repeat(24)}))}
check('spójny panel',panelOK(report,info),true)
for(const [k,v] of Object.entries({rows:[],result:'FAIL',checks:{},product:{...p,sequence:9},run:'0',regSha:other,mode:'FULL'}))check('panel '+k,panelOK({...report,[k]:v},info),false)
for(const [name,js] of [['awaria','process.exit(2)'],['brak serwera','throw Error("start")'],['zawieszenie','setInterval(()=>{},1000)']]){
 const r=spawnSync(process.execPath,['-e',js],{timeout:500,encoding:'utf8'})
 check(name+' proces',suite(r.stdout,r.status),'INCOMPLETE')
}
assert(total>=50)
import {executions} from './unique.mjs'
const original={id:1,name:'Linux',started_at:'a',completed_at:'b',conclusion:'failure',run_attempt:1}
const copy={...original,id:2,run_attempt:2}
check('kopie GitHub',executions([copy,original]).length,1)
check('prawdziwa powtórka',executions([original,{...copy,started_at:'c',completed_at:'d'}]).length,2)
import {readFileSync} from 'node:fs'
const workflow=readFileSync(new URL('../workflows/one-pa3-09.yml',import.meta.url),'utf8')
const mutationGuard=new RegExp(workflow.match(/grep -Eq '([^']+NIEROZSTRZYGNIĘTA[^']+)'/)[1],'m')
check('42 • tekst źródłowy bez przerwania',!mutationGuard.test("42 wykryta przez „bramka kandydata” kandydat.mjs r.signal?'przerwano: '+r.signal:"),true)
check('rzeczywisty sygnał',mutationGuard.test('NIEZALICZONY mutacje · brak dowodu · przerwano: SIGTERM · 123 s'),true)
check('sam timeout',mutationGuard.test('42 NIEROZSTRZYGNIĘTA (tylko limit czasu)'),true)
import {januszIII} from './verdict.mjs'
const v={product:sha,janusz:other,verdict:'BLOCK',scope:[['Laboratorium','BLOCK']]}
check('Decyzja PA3',januszIII(v,sha,other).state,'BLOCK')
check('Historyczny PA3',januszIII(v,other,other).state,'NOT TESTED')
check('Sprzeczny PA3',januszIII({...v,verdict:'PASS'},sha,other).state,'INCOMPLETE')
check('Brak zakresu',januszIII({...v,scope:[]},sha,other).state,'INCOMPLETE')
check('Poprawny pełny zakres',januszIII({...v,verdict:'PASS',scope:[['Laboratorium','PASS']]},sha,other).state,'PASS')
import {missing} from './coverage.mjs'
const names=Array.from({length:62},(_,i)=>'a'+i)
check('pełna lista Chromium',missing(names,names).length,0)
check('dwie poza listą',missing(names,names.slice(0,60)).join(','),'a60,a61')
test('Niepełny lub sprzeczny plan',()=>{
 assert.throws(()=>missing(names,[]))
 assert.throws(()=>missing(names,[...names,names[0]]))
 assert.throws(()=>missing(names,names.slice(1)))
 assert.throws(()=>missing(names.slice(0,58),names.slice(0,58)))
})
import {stateCheck} from './verdict.mjs'
const stable='RC2-12 normal STABLE',end='SIEC wynik polecenia 0 · nieoczekiwane hosty 0'
for(const [description,body,code,status] of [
 ['pełny',stable,0,'PASS'],['utrata','RC2-12 normal STATE_LOSS',1,'FAIL'],
 ['przeładowanie','RC2-12 normal RELOAD',0,'FAIL'],['zamknięcie','RC2-12 normal CLOSED',1,'FAIL'],
 ['brak','',0,'INCOMPLETE'],['zła próba','RC2-12 reload RELOAD',0,'INCOMPLETE'],
 ['sprzeczny',stable+'\nRC2-12 normal RELOAD',0,'INCOMPLETE'],['zły kod',stable,1,'FAIL']
])test('RC2-12 '+description,()=>assert.equal(stateCheck(body+'\n'+end,code),status))
test('RC2-12 bez potwierdzenia izolacji',()=>assert.equal(stateCheck(stable,0),'INCOMPLETE'))
