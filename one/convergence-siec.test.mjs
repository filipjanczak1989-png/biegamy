import {warianty} from './convergence/warianty.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import net from 'node:net'
import {once} from 'node:events'
import {existsSync,readFileSync,writeFileSync,chmodSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {posrednik,klasyfikuj,izolowane} from './convergence/siec.mjs'
import {serwer} from './serwer.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'

// Scalenie gałęzi One i Heritage zostawiło ekran, który ładował moduł niepodawany przez samo One. Każdy ekran gasł, a testy usług
// przechodziły. Idziemy po importach od strony głównej, tak jak przeglądarka.
async function moduly(adres,start,dynamiczne){
  const zrobione=new Map(),kolejka=[start]
  while(kolejka.length){
    const sciezka=kolejka.pop()
    if(zrobione.has(sciezka))continue
    const r=await fetch(adres+sciezka),tekst=await r.text()
    zrobione.set(sciezka,r.status)
    if(r.status!==200)continue
    const wzory=[/(?:^|[;\n])\s*(?:import|export)\s*(?:[^'";()]*?\sfrom\s*)?['"]([^'"]+)['"]/g,...(dynamiczne?[/\bimport\(['"]([^'"]+)['"]\)/g]:[])]
    for(const w of wzory)for(const [,cel] of tekst.matchAll(w))if(/^[./]/.test(cel))kolejka.push(new URL(cel,adres+sciezka).pathname)
  }
  return zrobione
}
const tylkoLinux=process.platform==='win32'&&'izolacja prób przeglądarki korzysta z powłoki i procesów Linuksa'
test('każdy moduł, który ładują ekrany, jest podawany: samo One i wspólna aplikacja',async t=>{
  const samo=serwer().listen(0,'127.0.0.1')
  t.after(()=>{samo.closeAllConnections();samo.close()})
  await once(samo,'listening')
  const s=srodowisko(t)
  await s.start()
  const zle=w=>[...w].filter(([,kod])=>kod!==200).map(([p,kod])=>p+' '+kod)
  const bez=await moduly('http://127.0.0.1:'+samo.address().port,'/panel.mjs',false)
  for(const m of ['/widok.mjs'])for(const [p,kod] of await moduly('http://127.0.0.1:'+samo.address().port,m,false))bez.set(p,kod)
  const wspolna=await moduly(s.adres(),'/panel.mjs',true)
  // Trzy moduły ładuje wyłącznie strona zapisana w aplikacji na telefonie (data-lokalnie), nigdy strona z serwera. Plan bez internetu istnieje
  // tylko tam, gdzie One ma nazwę środowiska (data-beta, convergence/PWA.md). Tam musi być podawany razem z całą resztą.
  // Skaner widzi warunkowe importy głosu Director i ochrony niezapisanego biegu. Bez nazwy środowiska muszą odmawiać, a w Becie ochrona działa.
  const lokalne=['/szkic.mjs','/mowa.mjs','/telefon.mjs','/lokalnie.mjs','/asysta.mjs']
  // Te dwa moduły istnieją wyłącznie na prywatnym serwerze (prywatne/serwer.mjs). Gdzie indziej muszą odmawiać, a tam dochodzi reszta ich importów.
  const serwerowe=['/na-serwerze.mjs','/wieslaw-sport.mjs'],bezSerwera=m=>{for(const p of serwerowe)if(m.has(p)){assert.equal(m.get(p),403,p);m.delete(p)}}
  bezSerwera(wspolna)
  for(const p of [...lokalne,'/bez-internetu.mjs']){assert.equal(wspolna.get(p),403,p);wspolna.delete(p)}
  const b=srodowisko(t,{beta:'Zamknięta Beta'}),beta=new Map()
  await b.start()
  for(const m of ['/panel.mjs','/genesis.mjs','/pwa.mjs','/zapas/strona.mjs'])for(const [p,kod] of await moduly(b.adres(),m,true))beta.set(p,kod)
  assert.equal(beta.get('/szkic.mjs'),200)
  for(const p of lokalne.slice(1)){assert.equal(beta.get(p),403,p);beta.delete(p)}
  bezSerwera(beta)
  const c=srodowisko(t,{beta:'Prywatny serwer'}),prywatny=new Map()
  await c.start()
  for(const m of ['/panel.mjs','/genesis.mjs','/pwa.mjs','/zapas/strona.mjs'])for(const [p,kod] of await moduly(c.adres(),m,true))prywatny.set(p,kod)
  for(const p of lokalne.slice(1)){assert.equal(prywatny.get(p),403,p);prywatny.delete(p)}
  assert.deepEqual(zle(prywatny),[])
  assert.ok([...serwerowe,'/czeslaw/okresy.mjs','/czeslaw/rozpoznanie.mjs'].every(p=>prywatny.has(p)),'próba doszła do modułów serwera')
  assert.deepEqual([zle(bez),zle(wspolna),zle(beta)],[[],[],[]])
  assert.ok(beta.has('/bez-internetu.mjs')&&beta.has('/zapas/plan.mjs')&&beta.has('/logowanie.mjs'))
  assert.ok(bez.has('/heritage/ciaglosc.mjs')&&wspolna.has('/heritage/wspolny.mjs')&&wspolna.size>bez.size,'próba naprawdę doszła do ekranów')
})

test('pośrednik izolacji blokuje i zapisuje każde żądanie, CONNECT i zwykłe',async t=>{
  const p=await posrednik()
  t.after(()=>p.zamknij())
  const zapytaj=(opcje)=>new Promise(ok=>{
    const r=http.request({host:'127.0.0.1',port:p.port,...opcje})
    r.on('response',res=>{res.resume();ok(res.statusCode)})
    r.on('connect',res=>ok(res.statusCode))
    r.on('error',()=>ok(0))
    r.end()
  })
  assert.equal(await zapytaj({method:'GET',path:'http://przyklad.test/dane?x=1'}),403)
  assert.equal(await zapytaj({method:'CONNECT',path:'afqojgkaveykxbltxzwm.supabase.co:443'}),403)
  assert.deepEqual(p.zadania,[{metoda:'GET',host:'przyklad.test'},{metoda:'CONNECT',host:'afqojgkaveykxbltxzwm.supabase.co'}])
})

test('przeglądarka, która zrywa połączenie z pośrednikiem, nie kończy całego odbioru',async t=>{
  const p=await posrednik(),polacz=async()=>{
    const s=net.connect(p.port,'127.0.0.1')
    await once(s,'connect')
    s.write('CONNECT accounts.google.com:443 HTTP/1.1\r\nHost: accounts.google.com\r\n\r\n')
    return s
  }
  t.after(()=>p.zamknij())
  for(let i=0;i<20;i++){
    const s=await polacz()
    if(i%2)await once(s,'data')
    s.resetAndDestroy()
  }
  await new Promise(r=>setTimeout(r,100))
  // Połączenie zerwane w chwili zapisu może zginąć, zanim system odda je serwerowi (tak robi Windows). Zapisane są na pewno te, na które przyszła odpowiedź.
  assert.ok(p.zadania.length>=10&&p.zadania.length<=20,String(p.zadania.length))
  const s=await polacz()
  assert.match(String((await once(s,'data'))[0]),/^HTTP\/1\.1 403/,'po dwudziestu zerwanych połączeniach pośrednik odpowiada następnemu')
  s.destroy()
})

test('klasyfikacja hostów: produkcja i CDN są nieoczekiwane, lista dozwolonych jest jawna',()=>{
  assert.equal(klasyfikuj('afqojgkaveykxbltxzwm.supabase.co'),'nieoczekiwany')
  assert.equal(klasyfikuj('cdn.jsdelivr.net'),'nieoczekiwany')
  assert.equal(klasyfikuj('biegamy.run'),'nieoczekiwany')
  assert.equal(klasyfikuj('redirector.gvt1.com'),'przegladarka')
  assert.equal(klasyfikuj('appassets.androidplatform.net'),'wirtualny')
  assert.equal(klasyfikuj('cdn.jsdelivr.net',['cdn.jsdelivr.net']),'dozwolony')
  assert.equal(klasyfikuj('zlygoogle.com.example'),'nieoczekiwany')
})

test('polecenie pod izolacją: ruch na zewnątrz jest odnotowany, lokalny omija pośrednika',{skip:tylkoLinux},async t=>{
  const lokalny=http.createServer((q,r)=>r.end('ok')).listen(0,'127.0.0.1')
  await once(lokalny,'listening')
  const dir=mkdtempSync(join(tmpdir(),'siec-test-'))
  t.after(()=>{lokalny.close();rmSync(dir,{recursive:true,force:true})})
  // Atrapa przeglądarki: pobiera adres lokalny bezpośrednio, a zewnętrzny przez wskazanego pośrednika.
  writeFileSync(join(dir,'klient.cjs'),`const http=require('node:http')
    if(process.argv.includes('--no-sandbox')!==(process.getuid()===0))process.exit(7)
    const p=process.argv.find(a=>a.startsWith('--proxy-server=')).split(':').at(-1),lok=process.argv.at(-1)
    http.get('http://127.0.0.1:'+lok+'/',r=>{r.resume()
      const q=http.request({host:'127.0.0.1',port:p,method:'CONNECT',path:'cdn.jsdelivr.net:443'})
      q.on('connect',()=>process.exit(0));q.end()})`)
  const atrapa=join(dir,'chrome.sh')
  writeFileSync(atrapa,'#!/bin/sh\nexec "'+process.execPath+'" "'+join(dir,'klient.cjs')+'" "$@"\n')
  chmodSync(atrapa,0o755)
  const w=await izolowane(['sh','-c','"$BM_CHROMIUM" '+lokalny.address().port],{chrome:atrapa})
  assert.equal(w.kod,0)
  assert.deepEqual(w.nieoczekiwane,[{host:'cdn.jsdelivr.net',ile:1,rodzaj:'nieoczekiwany'}])
  // Próby w Pythonie (Heritage) szukają przeglądarki po nazwie w PATH i dostają to samo opakowanie.
  const poNazwie=await izolowane(['sh','-c','chromium '+lokalny.address().port],{chrome:atrapa})
  assert.equal(poNazwie.kod,0)
  assert.deepEqual(poNazwie.nieoczekiwane,[{host:'cdn.jsdelivr.net',ile:1,rodzaj:'nieoczekiwany'}])
  // Próba w Pythonie, która wczytuje sąsiedni skrypt, niczego nie zostawia w badanej kopii.
  writeFileSync(join(dir,'sasiad.py'),'x=1\n')
  writeFileSync(join(dir,'proba.py'),'import sasiad\n')
  assert.equal((await izolowane(['python3',join(dir,'proba.py')],{chrome:atrapa})).kod,0)
  assert.ok(!existsSync(join(dir,'__pycache__')))
})

test('lista prób pod izolacją obejmuje One, Heritage i Control Center',()=>{
  const proby=readFileSync(new URL('./convergence/proby.mjs',import.meta.url),'utf8')+readFileSync(new URL('./convergence/warianty.mjs',import.meta.url),'utf8')
  for(const wzor of ["['--world']","['heritage']","['control-center']","['fit']","['beta-relacje']","['beta-foto']","one/heritage/proba.py","one/convergence/proba.py","one/convergence/proba-fit.py","one/heritage/izolacja-beta.py"])assert.ok(proby.includes(wzor),wzor)
  for(const n of ['proba.py','proba-fit.py'])assert.match(readFileSync(new URL('./convergence/'+n,import.meta.url),'utf8'),/executable_path=os\.environ\.get\('BM_CHROMIUM'\)/)
  assert.match(readFileSync(new URL('./heritage/proba.py',import.meta.url),'utf8'),/shutil\.which\('chromium'\)/,'próba Heritage nadal szuka przeglądarki po nazwie')
  // Bramka wymaga dokładnie tylu czystych prób, ile jest na liście, a każda nazwa prowadzi do pliku, który istnieje.
  const bramka=84 // pełną listę nazw sprawdza convergence-kandydat.test.mjs
  assert.deepEqual([warianty.length,new Set(warianty.map(w=>w.join(' '))).size],[bramka,bramka])
  for(const [,plik] of proby.matchAll(/'(one\/[^']+\.py)'/g))assert.ok(existsSync(new URL('../'+plik,import.meta.url)),plik)
})

test('kopia oryginalnego wejścia podawana próbie nie zawiera wskazówek połączeń',()=>{
  const zrodlo=readFileSync(new URL('../index.html',import.meta.url),'utf8')
  const wzor=/<link\b[^>]*\brel=["'](?:preconnect|dns-prefetch|preload|prefetch)["'][^>]*>/gi
  const hosty=[...zrodlo.matchAll(wzor)].map(m=>m[0].match(/href=["']https?:\/\/([^"'/]+)/)?.[1]).filter(Boolean)
  assert.deepEqual(hosty.sort(),['afqojgkaveykxbltxzwm.supabase.co','cdn.jsdelivr.net'],'źródło żądań z poprzedniego odbioru')
  assert.ok(!wzor.test(zrodlo.replace(wzor,'')))
  assert.match(readFileSync(new URL('./oryginal.mjs',import.meta.url),'utf8'),/preconnect\|dns-prefetch\|preload\|prefetch/)
})

test('zawieszona próba kończy się błędem po limicie razem z procesami potomnymi',{skip:tylkoLinux},async t=>{
  const dir=mkdtempSync(join(tmpdir(),'siec-limit-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const pid=join(dir,'pid'),zyje=()=>{
    // Proces zombie nie działa, ale nadal odpowiada na sygnał 0, dlatego pytamy o stan.
    try{return !/^State:\s*Z/m.test(readFileSync('/proc/'+readFileSync(pid,'utf8').trim()+'/status','utf8'))}catch{return false}
  }
  const start=Date.now()
  const w=await izolowane(['sh','-c','sleep 60 & echo $! > "'+pid+'"; wait'],{chrome:'/bin/true',limit:700})
  assert.deepEqual([w.kod,w.przerwana],[null,true],'limit czasu nigdy nie jest kodem 0')
  assert.ok(Date.now()-start<20000)
  for(let i=0;i<40&&zyje();i++)await new Promise(r=>setTimeout(r,50))
  assert.equal(zyje(),false,'proces potomny nie zostaje w tle')
  // Zwykłe zakończenie też sprząta to, co polecenie zostawiło w swojej grupie.
  const ok=await izolowane(['sh','-c','sleep 60 & echo $! > "'+pid+'"; exit 0'],{chrome:'/bin/true'})
  assert.deepEqual([ok.kod,ok.przerwana],[0,false])
  for(let i=0;i<40&&zyje();i++)await new Promise(r=>setTimeout(r,50))
  assert.equal(zyje(),false)
})

test('izolacja zamyka także przeglądarkę oddzieloną przez Playwright od grupy próby',{skip:tylkoLinux},async t=>{
  const dir=mkdtempSync(join(tmpdir(),'osobna-grupa-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const browser=join(dir,'test.sh'),gotowy=join(dir,'jest'),zamkniety=join(dir,'stop')
  writeFileSync(browser,`#!/bin/sh
trap 'touch "${zamkniety}"; exit 0' TERM
touch "${gotowy}"
for i in $(seq 1 200);do sleep 0.05;done
`,{mode:0o700})
  const w=await izolowane(['sh','-c',`setsid "$BM_CHROMIUM" </dev/null >/dev/null 2>&1 & while ! test -f "${gotowy}";do sleep 0.05;done`],{chrome:browser,limit:5000})
  assert.equal(w.kod,0)
  for(let i=0;i<40&&!existsSync(zamkniety);i++)await new Promise(r=>setTimeout(r,50))
  assert.ok(existsSync(zamkniety))
})
