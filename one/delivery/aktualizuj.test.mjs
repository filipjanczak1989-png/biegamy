// Aktualizacja stoi na jednej obietnicy: nic nie znika i nic nie jest nadpisywane. Prawdziwy Git w pustym repozytorium, z atrapą wydania.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {aktualizuj} from './aktualizuj.mjs'
import {NODE} from './gotowosc.mjs'

function pracownia(){
  const dom=mkdtempSync(join(tmpdir(),'bm-aktualizuj-')),repo=join(dom,'zdalne'),centrum=join(dom,'centrum-ii')
  const git=(dir,...a)=>execFileSync('git',['-c','user.name=Test','-c','user.email=test@example.invalid','-c','commit.gpgsign=false',...a],{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()
  const pisz=(dir,n,t)=>{mkdirSync(join(dir,n,'..'),{recursive:true});writeFileSync(join(dir,n),t)}
  mkdirSync(repo)
  git(repo,'init','-q','-b','main')
  pisz(repo,'.gitignore','one/zywe-lokalne*\none/zainstalowane\n')
  pisz(repo,'one/instaluj.mjs',"import {writeFileSync} from 'node:fs'\nwriteFileSync('one/zainstalowane','tak')\n")
  pisz(repo,'one/zywe/start.mjs',"import {mkdirSync,writeFileSync,appendFileSync} from 'node:fs'\nconst k='one/zywe-lokalne'+(process.argv.includes('--flagship')?'-flagship':'')\nmkdirSync(k,{recursive:true})\nwriteFileSync(k+'/stan.json','{}')\nappendFileSync(k+'/budowy.txt','x')\n")
  git(repo,'add','-A');git(repo,'commit','-q','-m','stare')
  const stare=git(repo,'rev-parse','HEAD')
  execFileSync('git',['clone','-q',repo,centrum])
  // Poprzednie wydanie stoi obok i ma swoje bazy.
  git(centrum,'worktree','add','--detach',join(dom,'wspolne-stare'),stare)
  pisz(join(dom,'wspolne-stare'),'one/zywe-lokalne/klub.sqlite','DANE POPRZEDNIEGO WYDANIA')
  pisz(repo,'assets/ui/odznaki/proba.webp','grafika')
  pisz(repo,'one/nowe.txt','nowe');git(repo,'add','-A');git(repo,'commit','-q','-m','nowe')
  const nowe=git(repo,'rev-parse','HEAD'),lista=[]
  return {dom,git,pisz,nowe,cel:join(dom,'wspolne-nowe'),lista,rusz:(o={})=>aktualizuj({centrum,sha:nowe,folder:'wspolne-nowe',dawneSha:stare,dawnyFolder:'wspolne-stare',zrodlo:repo,galaz:'main',node:NODE,pisz:t=>lista.push(t),...o})}
}

test('świeże wydanie: pobrane, postawione obok, zbudowane, a bazy poprzedniego takie same co do bajtu',()=>{
  const p=pracownia(),proba=p.rusz({sprawdz:true})
  assert.deepEqual([proba.jest,proba.gotowe,proba.powrot],[false,false,true])
  assert.equal(existsSync(p.cel),false,'--sprawdz niczego nie stawia')
  const w=p.rusz()
  assert.deepEqual([w.jest,w.gotowe,w.powrot],[false,true,true])
  assert.equal(p.git(p.cel,'rev-parse','HEAD'),p.nowe)
  assert.equal(p.git(p.cel,'status','--porcelain','--untracked-files=all'),'')
  assert.equal(readFileSync(join(p.dom,'wspolne-stare/one/zywe-lokalne/klub.sqlite'),'utf8'),'DANE POPRZEDNIEGO WYDANIA')
  assert.equal(p.rusz({sprawdz:true}).gotowe,true)
  assert.equal(existsSync(join(p.cel,'one/zywe-lokalne-flagship')),false)
  p.rusz({flagship:true})
  assert.ok(existsSync(join(p.cel,'one/zywe-lokalne-flagship/stan.json')))
})

test('druga aktualizacja nie zaczyna od nowa, a zmieniony albo obcy folder zostaje nietknięty',()=>{
  const p=pracownia()
  p.rusz();p.rusz()
  assert.equal(readFileSync(join(p.cel,'one/zywe-lokalne/budowy.txt'),'utf8'),'xx','to samo studio, a nie nowe')
  p.pisz(p.cel,'one/nowe.txt','poprawka człowieka')
  assert.throws(()=>p.rusz(),/zmienione pliki.*Nie nadpisuję/)
  assert.equal(readFileSync(join(p.cel,'one/nowe.txt'),'utf8'),'poprawka człowieka')
  p.git(p.cel,'checkout','-q','--','.')
  p.git(p.cel,'checkout','-q','--detach','HEAD~1')
  assert.throws(()=>p.rusz(),/inny numer wydania/)
})

test('zatrzymuje się z jasnym powodem: brak numeru, inny Node, wydania nie ma na gałęzi, bazy ruszone w trakcie',()=>{
  const p=pracownia()
  assert.throws(()=>p.rusz({sha:'0'.repeat(40)}),/nie ma jeszcze wpisanego numeru/)
  assert.throws(()=>p.rusz({node:'v22.1.0'}),/Potrzebny jest Node v24/)
  assert.throws(()=>p.rusz({sha:'a'.repeat(40)}),/GitHub nie oddał wydania aaaaaaaa/)
  assert.equal(existsSync(p.cel),false)
  // Ktoś ma otwarte poprzednie okno i jego baza rośnie w czasie aktualizacji.
  assert.throws(()=>p.rusz({pisz:t=>{if(t.includes('składniki'))p.pisz(join(p.dom,'wspolne-stare'),'one/zywe-lokalne/klub.sqlite','INNE DANE')}}),/zmieniły się w trakcie/)
})

test('rzadka kopia z samym One otrzymuje również grafiki bez zmiany SHA',()=>{
  const {rusz,git,cel,nowe}=pracownia()
  rusz()
  git(cel,'sparse-checkout','set','--cone','one')
  const plik=join(cel,'assets/ui/odznaki/proba.webp')
  assert.equal(existsSync(plik),false)
  rusz()
  assert.equal(readFileSync(plik,'utf8'),'grafika')
  assert.equal(git(cel,'rev-parse','HEAD'),nowe)
})
