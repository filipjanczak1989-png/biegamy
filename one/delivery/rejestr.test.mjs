import test from 'node:test'
import assert from 'node:assert/strict'
import {wybierz,potwierdz} from './rejestr.mjs'
const sha='a'.repeat(40), drugi='b'.repeat(40)
const w={sha,wersja:'2.0.0',sekwencja:5,stan:'odrzucone',integrator:'A',galaz:'x'}
const r={schema:1,biezace:sha,kandydat:drugi,wyjatek:'tylko dane przykładowe',wydania:[{...w,sha:drugi,sekwencja:6,stan:'kandydat'},w]}
test('Centrum wybiera bieżące, nie czubek ani kandydata',()=>{
 assert.equal(wybierz(r).sha,sha)
 for(const x of [{...r,biezace:drugi},{...r,wyjatek:''},{...r,wyjatek:true},{...r,wydania:[]},{...r,wydania:[r.wydania[0],{...w,stan:'dopuszczone'}]}])assert.throws(()=>wybierz(x))
})
test('zmiana wydania tylko z niezależnym odbiorem, brak stałej sekwencji',()=>{
 const nowy={...r.wydania[0],stan:'dopuszczone',odbior:{kto:'B',dowod:'raport',wynik:'PASS'}}
 const zmiana={...r,biezace:drugi,kandydat:null,wydania:[nowy,w]}
 assert.equal(wybierz(zmiana).sha,drugi)
 assert.equal(potwierdz(zmiana,{sha:drugi,version:'2.0.0',sequence:6}),true)
})
test('manifest kandydata, obcy SHA i rozbieżności serwera są blokowane',()=>{
 const m={sha,version:'2.0.0',sequence:5}
 assert.equal(potwierdz(r,m),true)
 for(const x of [null,{...m,sha:drugi,sequence:6},{...m,sha:'c'.repeat(40)},{...m,sequence:6},{...m,version:'1.0.0'}])assert.throws(()=>potwierdz(r,x))
})
test('osobne przyciski wskazują różne wydania i nie akceptują podmiany',()=>{
 const k={sha:drugi,version:'2.0.0',sequence:6}
 assert.equal(potwierdz(r,k,true),true)
 assert.throws(()=>potwierdz(r,{...k,sha,sequence:5},true))
 assert.throws(()=>potwierdz({...r,kandydat:null},k,true))
 assert.throws(()=>potwierdz({...r,kandydat:null},null,true))
})
import {execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,copyFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {repo,info,ref} from './rejestr.mjs'

test('lokalny rejestr offline, zmiana podczas sesji, niepełny zapis i powrót',async()=>{
 const cwd=mkdtempSync(join(tmpdir(),'pa3-git-'))
 const git=(...args)=>execFileSync('git',args,{cwd,windowsHide:true,stdio:'pipe'}).toString().trim()
 git('init','-q')
 const plik=join(cwd,'one/delivery/rejestr.mjs')
 mkdirSync(join(cwd,'one/delivery'),{recursive:true})
 mkdirSync(join(cwd,'one/koordynacja'))
 copyFileSync(new URL('./rejestr.mjs',import.meta.url),plik)
 const nazwa='one/koordynacja/wydanie.mjs'
 writeFileSync(join(cwd,nazwa),execFileSync('git',['show',info.rev+':'+nazwa],{cwd:repo,windowsHide:true}))
 const wskaz=dane=>{
   writeFileSync(join(cwd,'one/koordynacja/REJESTR-WYDAN.json'),JSON.stringify(dane))
   git('add','one/koordynacja')
   const rev=git('-c','user.name=Test','-c','user.email=test@example.invalid','commit-tree',git('write-tree'),'-m','test')
   git('update-ref',ref,rev)
   return rev
 }
 const a=wskaz(r)
 const s=await import(pathToFileURL(plik))
 assert.equal(s.stanKanalu(),sha)
 const m={sha,version:'2.0.0',sequence:5}
 assert.equal(s.sprawdzBiezace(m),true)
 wskaz({...r,kandydat:null})
 assert.equal(s.stanKanalu(),'zmiana')
 assert.throws(()=>s.sprawdzBiezace(m))
 assert.equal(s.info.kandydat,drugi)
 wskaz({})
 assert.throws(()=>s.stanKanalu())
 assert.throws(()=>s.sprawdzBiezace(m))
 git('update-ref',ref,a)
 assert.equal(s.sprawdzBiezace(m),true)
})
