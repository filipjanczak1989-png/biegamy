import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {sprawdz,zweryfikuj,zgodne} from './kontrakt.mjs'
import {aplikacja} from '../../convergence/aplikacja.mjs'
import vm from 'node:vm'
const a={...JSON.parse(readFileSync(new URL('przyklad.json',import.meta.url))),build:'a'.repeat(64)}
const hash=t=>createHash('sha256').update(t).digest('hex')
const files=Object.fromEntries(['/panel.mjs','/styl.css','/mobile.css','/mobile.mjs','/kontrakt.mjs'].map(x=>[x,hash('plik')]))
const b={...a,build:'b'.repeat(64),version:'1.0.1',sequence:2,files}
for(const [n,p] of Object.entries({
 'bez zatwierdzenia':{approved:false},'obcy kanał':{channel:'beta'},'błędna wersja':{version:'1.0.'},
 'stary schemat':{schema:0},'brak zmian':{changes:[]},'niezgodne API':{api:2},
 'zmienione pliki pod tą samą sekwencją':{sequence:1},'stara odpowiedź':{sequence:1,build:a.build,version:a.version},
 'cofnięcie bez zgody':{version:a.version},'brak CSS':{files:{...files,'/styl.css':undefined}},
 'uszkodzona suma':{files:{...files,'/panel.mjs':'x'}},'obcy adres':{files:{...files,'https://other.invalid/main.js':hash('x')}},
 'przejście poza katalog':{files:{...files,'/../panel.mjs':hash('a')}},'próba włączenia API':{files:{...files,'/v1':hash('a')}},
 'brak plików':{files:null},'ujemna kolejność':{sequence:-3},'brak tożsamości kompilacji':{build:null},
 'błędna zgoda na powrót':{rollback:'tak'}
}))test(n,()=>assert.throws(()=>sprawdz({...b,...p},n==='stara odpowiedź'?b:a)))
test('zatwierdzony powrót wymaga wyższej sekwencji',()=>{
 assert.equal(sprawdz({...b,version:a.version,sequence:3,rollback:true},b).version,a.version)
 assert.ok(!zgodne(b,2))
})
function plik(t='plik',typ='text/css',status=200){return new Response(t,{status,headers:{'Content-Type':typ}})}
for(const [n,f] of Object.entries({
 'stary CSS i nowy JS':()=>plik('stary'),'zamiast CSS strona logowania':()=>plik('plik','text/html'),
 'błąd 503':()=>plik('','text/css',503),'urwane pobranie':()=>{throw new TypeError()},
 'przekroczenie czasu':()=>{throw new DOMException('','TimeoutError')},
 'utrata miejsca':()=>{throw new DOMException('','QuotaExceededError')}
}))test(n,async()=>{
 const pobierz=x=>x.endsWith('styl.css')?f():plik('plik',x.endsWith('css')?'text/css':'text/javascript')
 await assert.rejects(zweryfikuj(b,pobierz))
 await zweryfikuj(b,x=>plik('plik',x.endsWith('css')?'text/css':'text/javascript'))
})
test('Alpha nie przejmuje kart podczas instalacji i przepuszcza prywatne odpowiedzi poza cache',async()=>{
 const app=aplikacja('Laboratorium')
 app.przygotuj({alpha:true})
 const ev={},dane=new Map(),skip=()=>assert.fail('wymuszenie aktywacji')
 const self={location:{origin:'https://test.invalid'},addEventListener:(k,f)=>ev[k]=f,skipWaiting:skip}
 vm.runInNewContext(app.plik('/one-sw.js').tresc,{self,setTimeout:skip,crypto,URL,Response,
  fetch:async x=>new Response(app.plik(x).tresc),caches:{open:async()=>({put:(u,r)=>dane.set(u,r)})}})
 let gotowe
 ev.install({waitUntil:p=>gotowe=p})
 await gotowe
 assert.equal(dane.size,5)
 assert.equal(app.planBezInternetu,true)
 assert.match(app.plik('/bez-internetu').tresc,/data-alpha-offline/)
 const bezZgody=aplikacja('Laboratorium',{strona:()=>''})
 bezZgody.przygotuj({alpha:true})
 assert.equal(bezZgody.planBezInternetu,false)
 for(const path of ['/v1','/v1/foto','/alpha/release','/genesis','/panel.mjs','/alpha/v/1/styl.css']){
  for(const method of ['GET','POST'])ev.fetch({request:{method,url:self.location.origin+path,mode:'cors'},respondWith:skip})
 }
})
test('kanał Git odrzuca utratę tożsamości i nieznaną migrację',()=>{
 const database={read:'director-iii',write:'director-iii',migration:'none'}
 const git={...a,database,sha:'a'.repeat(40)}
 const nowy={...b,database,sha:'b'.repeat(40)}
 assert.equal(sprawdz(nowy,git).sha,nowy.sha)
 for(const m of [b,{...nowy,sha:'abc'},{...nowy,database:{...database,write:'v2'}},{...nowy,database:{...database,migration:'down'}}])
   assert.throws(()=>sprawdz(m,git))
})
import {kolejnosc} from './kontrakt.mjs'
import {stanPL,glosPL} from './glos-telefon.mjs'
test('C pamięta ostatnią kontrolę w profilu, powrót tylko z większą sekwencją',()=>{
 let v
 const store={getItem:()=>v,setItem:(_,s)=>{v=s}}
 const m={...b,sha:'a'.repeat(40)}
 kolejnosc(m,store)
 assert.throws(()=>kolejnosc({...m,sequence:1},store))
 assert.throws(()=>kolejnosc({...m,build:'e'.repeat(64)},store))
 kolejnosc({...m,sequence:3,rollback:true,version:a.version},store)
})
test('Voice PL • serwis sieciowy, sam interfejs i obcy język nie dają zgody',async()=>{
 const glosy=[{localService:false,lang:'pl-PL',voiceURI:'sieć'},{localService:true,lang:'en',voiceURI:'en'}]
 assert.equal(glosPL(glosy),undefined)
 const a=await stanPL({SpeechRecognition:class {}})
 assert.deepEqual(a,{offline:'niepotwierdzone',mikrofon:false,chmura:false,lektor:false})
 class S{get processLocally(){return true}static async available(q){return q.processLocally?'available':'unavailable'}}
 const b=await stanPL({SpeechRecognition:S,speechSynthesis:{getVoices:()=>[{localService:true,lang:'pl-PL',voiceURI:'pl'}]}})
 assert.ok(b.lektor&&!b.mikrofon&&!b.chmura)
 assert.match(b.offline,/wymaga próby/)
})
test('C • po pierwszej awarii przerywa cały transfer, ponowienie ma osobny sygnał',async()=>{
 const sygnaly=[]
 await assert.rejects(zweryfikuj(b,async(p,signal)=>{
   sygnaly.push(signal)
   if(p.endsWith('panel.mjs'))throw Error('przerwa')
   return new Promise((ok,blad)=>signal.addEventListener('abort',()=>blad(Error('przerwano')),{once:true}))
 }),/przerwa/)
 assert.equal(sygnaly.length,5)
 assert.ok(sygnaly.every(s=>s.aborted))
 await zweryfikuj(b,(p,s)=>{
   assert.ok(!s.aborted)
   return plik('plik',p.endsWith('css')?'text/css':'text/javascript')
 })
})
test('Brak postępu, anulowanie, HTTP 503 i pełna ponowna kontrola',async()=>{
 const cisza=(url,signal)=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)))
 await assert.rejects(zweryfikuj(b,cisza,undefined,{limit:30}),/Brak postępu/)
 const c=new AbortController()
 const w=zweryfikuj(b,cisza,undefined,{signal:c.signal})
 c.abort()
 await assert.rejects(w,/Anulowano/)
 await assert.rejects(zweryfikuj(b,async()=>({status:503})),/503/)
 const r=await zweryfikuj(b,p=>plik('plik',p.endsWith('css')?'text/css':'text/javascript'))
 assert.equal(r.pliki,5)
})

test('kanał wydań: lekki numer zmienia się razem z wydaniem, pliki wersji zostają w pamięci, a wykaz nigdy',async t=>{
 const {mkdtempSync,writeFileSync,rmSync}=await import('node:fs'),{tmpdir}=await import('node:os'),{join}=await import('node:path')
 const dir=mkdtempSync(join(tmpdir(),'one-kanal-')),plik=join(dir,'wydanie.json'),opis=JSON.parse(readFileSync(new URL('przyklad.json',import.meta.url)))
 t.after(()=>rmSync(dir,{recursive:true}))
 writeFileSync(plik,JSON.stringify(opis))
 const {mobilne}=await import('./serwer.mjs'),app=aplikacja('Laboratorium')
 app.przygotuj({alpha:true})
 const k=mobilne(plik,{pliki:new Map([['/panel.mjs','panel.mjs'],['/styl.css','styl.css']]),tresc:()=>'a{}',katalog:'// odznaki',app,moduly:{adres:()=>null},
  publicznie:{plik:()=>({tresc:'b{}'})},skladnik:(q,r)=>r.end('c')})
 const pobierz=url=>{let w={};assert.ok(k.obsluz({method:'GET',url,headers:{}},{writeHead:(kod,h)=>{w={kod,h};return {end:b=>{w.b=b}}}}),url);return w}
 const a=JSON.parse(pobierz('/alpha/release').b),n=pobierz('/alpha/numer')
 assert.deepEqual(JSON.parse(n.b),{build:a.build,sequence:1})
 assert.deepEqual([pobierz('/alpha/release').h['Cache-Control'],n.h['Cache-Control']],['no-store','no-store'])
 assert.match(pobierz('/alpha/v/'+a.build+'/styl.css').h['Cache-Control'],/immutable/)
 writeFileSync(plik,JSON.stringify({...opis,version:'1.0.1',sequence:2}))
 const nowy=JSON.parse(pobierz('/alpha/numer').b)
 assert.deepEqual([nowy.sequence,nowy.build===a.build],[2,false])
 writeFileSync(plik,JSON.stringify({...opis,version:'1.0.2',sequence:1}))
 assert.equal(pobierz('/alpha/numer').kod,503)
})
