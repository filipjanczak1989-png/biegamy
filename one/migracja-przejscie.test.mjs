import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn,spawnSync} from 'node:child_process'
import {createSocket} from 'node:dgram'
import {Resolver} from 'node:dns/promises'
import {once} from 'node:events'
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import net from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {runInNewContext} from 'node:vm'
import {wydawcaProbny} from './convergence/wydawca-probny.mjs'
import {gospodarz} from './hosting/gospodarz.mjs'
import {PRODUKCJA} from './hosting/decyzje.mjs'
import {DO_ONE,TRYBY,ZOSTAJE,stronaGlowna} from './hosting/przejscie/strona.mjs'

// Stary adres BiegaMy.run w dniu przejścia. Telefon i przeglądarkę sprawdza one/hosting/przejscie/proba-pwa.py.
const REPO=join(import.meta.dirname,'..'),PRZEJSCIE=join(import.meta.dirname,'hosting/przejscie'),bezCaddy=spawnSync('caddy',['version']).status!==0&&'brak programu caddy'
const szablon=readFileSync(join(import.meta.dirname,'hosting/Caddyfile'),'utf8')
const korzen=mkdtempSync(join(tmpdir(),'przejscie-'))
process.env.KORZEN=korzen
const {adresyDomeny,caddyfile,gdzie,konfiguracja,przelaczStrone,stronaTeraz,trybStrony}=await import('./hosting/vps/obsluga.mjs')
test.after(()=>rmSync(korzen,{recursive:true,force:true}))
async function uslugaOne(t,origin){
  const osoba={email:'ola@example.test',haslo:'haslo-oli',nazwa:'Ola',rola:'zawodnik'},w=wydawcaProbny([osoba],{dozwolone:o=>o===origin}),wydawca=await w.start(),dir=mkdtempSync(join(tmpdir(),'przejscie-one-'))
  const u=await gospodarz({tryb:'proba',beta:'Zamknięta Beta',katalog:join(dir,'bazy'),kopie:join(dir,'kopie'),logowanie:{wydawca,klucz:w.kluczPubliczny},pisz(){}})
  t.after(async()=>{await u.stop();await w.zamknij();rmSync(dir,{recursive:true,force:true})})
  return u
}

test('każda strona starej aplikacji ma swoje miejsce: ekran osoby albo strona, która zostaje',()=>{
  const strony=readdirSync(REPO).filter(n=>n.endsWith('.html')).map(n=>'/'+n.slice(0,-5)).sort()
  assert.deepEqual([...DO_ONE,...ZOSTAJE].sort(),strony)
  assert.ok(ZOSTAJE.includes('/index'),'strona konta: rejestracja i nowe hasło')
  // Trwałego przekierowania przeglądarka nie zapomni, więc po powrocie nikt nie trafiłby do starej aplikacji.
  for(const tryb of TRYBY)assert.doesNotMatch(stronaGlowna(caddyfile(szablon,[{domena:'x.example.com',port:1,zdrowie:2}],'a@example.com').split('\n}\n').at(-2)+'\n}\n',{domena:'x.example.com',tryb,stara:'/a',przejscie:'/b'}),/redir[^\n]*(301|permanent)/,tryb)
})

test('zmiana logowania albo zegarków nie gubi tego, co wpisano w konfiguracji ręcznie',()=>{
  const {etc}=gdzie('test'),p=join(etc,'konfiguracja.json'),reczne={offline:false,wylaczone:['world'],strona:{tresc:'/etc/biegamy-one/test/tresci'}}
  mkdirSync(etc,{recursive:true})
  konfiguracja('test',{domena:'test.example.com',logowanie:{wydawca:'https://a.example.com/auth/v1'}})
  writeFileSync(p,JSON.stringify({...JSON.parse(readFileSync(p,'utf8')),...reczne}))
  const k=konfiguracja('test',{domena:'test.example.com',zegarek:true})
  assert.deepEqual([k.offline,k.wylaczone,k.strona,k.zegarek,k.logowanie.wydawca],[false,reczne.wylaczone,reczne.strona,true,'https://a.example.com/auth/v1'])
  assert.deepEqual(JSON.parse(readFileSync(p,'utf8')),k)
  rmSync(etc,{recursive:true})
})

test('przykładowy plik logowania: konta z BiegaMy.run i strona konta, która działa w obu trybach',()=>{
  const p=JSON.parse(readFileSync(join(PRZEJSCIE,'logowanie-beta.przyklad.json'),'utf8'))
  assert.equal(new URL(p.wydawca).hostname.split('.')[0],PRODUKCJA)
  for(const a of [p.zmianaHasla,p.noweKonto])assert.ok(ZOSTAJE.includes(new URL(a).pathname.replace('.html','')),a)
})

test('One nie zna żadnego adresu starej aplikacji, więc nie zasłoni jej stron ani plików',async t=>{
  const u=await uslugaOne(t),swoje=new Set(),adres='http://127.0.0.1:'+u.port
  const stare=[...ZOSTAJE.flatMap(n=>[n,n+'.html']),...readdirSync(REPO,{withFileTypes:true}).filter(f=>f.isFile()&&!f.name.startsWith('.')&&!f.name.endsWith('.md')).map(f=>'/'+f.name),
    ...['js','css','vendor'].flatMap(k=>existsSync(join(REPO,k))?readdirSync(join(REPO,k),{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>'/'+join(f.parentPath,f.name).slice(REPO.length+1)):[])]
  assert.ok(stare.length>100)
  for(const p of stare){
    const r=await fetch(adres+encodeURI(p),{redirect:'manual'}),tresc=Buffer.from(await r.arrayBuffer())
    // Wspólny moduł może podać One, jeśli to dokładnie ten sam plik.
    if(![403,404].includes(r.status)&&!(existsSync(join(REPO,p))&&tresc.equals(readFileSync(join(REPO,p)))))swoje.add(p)
  }
  assert.deepEqual([...swoje],[])
})

test('plik Caddy: bez strony głównej taki jak dotąd, oba tryby przechodzą kontrolę, a nieznany szablon zatrzymuje',{skip:bezCaddy},()=>{
  const strony=[{domena:'one.example.com',port:8191,zdrowie:8192}],g={domena:'example.com',stara:'/srv/stara',przejscie:'/srv/przejscie'},plik=join(korzen,'kontrola')
  const sam=caddyfile(szablon,strony,'a@example.com')
  for(const tryb of TRYBY){
    const razem=caddyfile(szablon,strony,'a@example.com',{...g,tryb})
    assert.ok(razem.startsWith(sam),'strona Bety zostaje bez zmian')
    writeFileSync(plik,razem)
    execFileSync('caddy',['validate','--config',plik,'--adapter','caddyfile'],{stdio:'pipe'})
  }
  const jeden=caddyfile(szablon,strony,'a@example.com',{...g,tryb:'one'}).slice(sam.length)
  for(const x of ['example.com {','127.0.0.1:8191','not header Origin https://example.com','handle /sw.js','@brak status 403 404'])assert.ok(jeden.includes(x),x)
  for(const zle of [{...g},{...g,tryb:'obie'},{...g,tryb:'one',stara:'/srv; rm'},{...g,tryb:'one',przejscie:undefined}])assert.throws(()=>caddyfile(szablon,strony,'a@example.com',zle))
  const zWww=caddyfile(szablon,strony,'a@example.com',{...g,tryb:'stara',www:true})
  assert.match(zWww,/\nwww\.example\.com \{\n\tredir https:\/\/example\.com\{uri\} 302\n\}\n$/)
  assert.throws(()=>caddyfile(szablon.replace('respond @zapis_obcy 403','respond @zapis_obcy 404'),strony,'a@example.com',{...g,tryb:'one'}),/Nieznany szablon/)
})

test('adres domeny pytamy u jej własnych serwerów nazw, także gdy www jest tylko inną nazwą',async t=>{
  // Najmniejszy serwer DNS na tym komputerze. Odpowiada z tabeli, a na resztę mówi, że rekordu nie ma.
  const TYPY={1:'A',2:'NS',5:'CNAME',28:'AAAA'},pytania=[],nazwa=n=>Buffer.concat([...n.split('.').map(c=>Buffer.concat([Buffer.from([c.length]),Buffer.from(c)])),Buffer.from([0])])
  const strefa={'example.com NS':['ns1.example.net'],'ns1.example.net A':['127.0.0.1'],'example.com A':['192.0.2.1'],'example.com AAAA':['2001:db8:0:0:0:0:0:9'],'www.example.com CNAME':['example.com'],'inne.example.com A':['198.51.100.9']}
  const dane=(typ,w)=>typ==='A'?Buffer.from(w.split('.').map(Number)):typ==='AAAA'?Buffer.from(w.split(':').flatMap(x=>[parseInt(x,16)>>8,parseInt(x,16)&255])):nazwa(w)
  const s=createSocket('udp4').on('message',(m,od)=>{
    let i=12;const czesci=[]
    while(m[i]){czesci.push(m.toString('latin1',i+1,i+1+m[i]));i+=m[i]+1}
    const typ=TYPY[m.readUInt16BE(i+1)],q=czesci.join('.').toLowerCase()+' '+typ,odp=strefa[q]??[],glowa=Buffer.from(m.subarray(0,12))
    pytania.push(q)
    glowa.writeUInt16BE(0x8580,2);glowa.writeUInt16BE(1,4);glowa.writeUInt16BE(odp.length,6);glowa.writeUInt32BE(0,8)
    const rekord=w=>{const d=dane(typ,w),g=Buffer.alloc(12);g.writeUInt16BE(0xc00c,0);g.writeUInt16BE(m.readUInt16BE(i+1),2);g.writeUInt16BE(1,4);g.writeUInt32BE(60,6);g.writeUInt16BE(d.length,10);return Buffer.concat([g,d])}
    s.send(Buffer.concat([glowa,m.subarray(12,i+5),...odp.map(rekord)]),od.port,od.address)
  })
  s.bind(0,'127.0.0.1')
  await once(s,'listening')
  t.after(()=>s.close())
  const {port}=s.address(),zwykly=new Resolver({timeout:1000,tries:1}),o={zwykly,port}
  zwykly.setServers(['127.0.0.1:'+port])
  assert.deepEqual((await adresyDomeny('example.com','example.com',o)).sort(),['192.0.2.1','2001:db8::9'])
  assert.deepEqual((await adresyDomeny('www.example.com','example.com',o)).sort(),['192.0.2.1','2001:db8::9'])
  assert.deepEqual(await adresyDomeny('inne.example.com','example.com',o),['198.51.100.9'])
  assert.deepEqual(await adresyDomeny('nie-ma.example.com','example.com',o),[])
  await assert.rejects(adresyDomeny('obca.example.org','obca.example.org',o))
  assert.ok(pytania.includes('ns1.example.net A'))
})

test('następca service workera: druga prośba o wpuszczenie, sprzątanie dawnych pamięci bez radia i żadnego przechwytywania żądań',async()=>{
  const zd={},prosby=[],usuniete=[],zegary=[]
  runInNewContext(readFileSync(join(PRZEJSCIE,'sw.js'),'utf8'),{setTimeout:(f,ms)=>zegary.push([f,ms]),
    caches:{keys:async()=>['biegamy-v12-static','biegamy-v12-storage','biegamy-radio-v1','inna'],delete:async n=>usuniete.push(n)},
    self:{addEventListener:(n,f)=>{zd[n]=f},skipWaiting:()=>prosby.push('wpuść'),clients:{claim:async()=>prosby.push('przejmuję')}}})
  zd.install({})
  assert.deepEqual([prosby.length,zegary.length,zegary[0]?.[1]>=2000],[1,1,true])
  zegary[0][0]()
  let praca
  zd.activate({waitUntil:x=>{praca=x}})
  await praca
  assert.deepEqual([prosby,usuniete,zd.fetch],[['wpuść','wpuść','przejmuję'],['biegamy-v12-static','biegamy-v12-storage'],undefined])
})

test('stara aplikacja na serwerze składa się z tych samych plików co na GitHub Pages',()=>{
  const wykluczone=t=>[...t.matchAll(/--exclude '([^']+)'/g)].map(m=>m[1]).sort(),deploy=readFileSync(join(REPO,'.github/workflows/deploy.yml'),'utf8'),serwer=readFileSync(join(import.meta.dirname,'hosting/vps/biegamy-one'),'utf8')
  assert.deepEqual(wykluczone(serwer),wykluczone(deploy))
  assert.ok(wykluczone(deploy).length>=8)
  for(const t of [deploy,serwer])assert.match(t,/tools\/wersjonuj-zasoby\.js/)
})

test('przełączenie sprawdza prawdziwą odpowiedź, a gdy strona nie wstanie, wraca poprzednia',{skip:bezCaddy,timeout:120000},async t=>{
  const wolny=async()=>{const s=net.createServer().listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;s.close();await once(s,'close');return p}
  const [hs,h]=[await wolny(),await wolny()],domena='localhost',u=await uslugaOne(t,'https://localhost:'+hs)
  const etc=join(korzen,'etc/biegamy-one'),stara=join(korzen,'opt/biegamy-one/stara/biezaca'),przejscie=join(korzen,'opt/biegamy-one/beta/biezace/one/hosting/przejscie'),plik=join(korzen,'etc/caddy/Caddyfile')
  for(const k of [join(etc,'beta'),stara,przejscie,join(korzen,'etc/caddy')])mkdirSync(k,{recursive:true})
  writeFileSync(join(etc,'beta/konfiguracja.json'),JSON.stringify({domena:'one.localhost',port:8191,zdrowie:8192}))
  writeFileSync(join(etc,'beta/zegarek.json'),JSON.stringify({klient:'1',powrot:'https://one.localhost/zegarek'}))
  for(const n of ['sw.js','manifest.json','404.html'])cpSync(join(REPO,n),join(stara,n))
  writeFileSync(join(stara,'index.html'),'<!doctype html><title>Stara aplikacja</title>')
  cpSync(PRZEJSCIE,przejscie,{recursive:true})
  await assert.rejects(przelaczStrone('one',{}),/Najpierw: biegamy-one strona przygotuj/)
  writeFileSync(join(etc,'strona.json'),JSON.stringify({domena,tryb:'przygotowana',www:false,stara,przejscie}))
  let caddy=null,restarty=[],zepsuj=false,kolejka=[['198.51.100.9']],www=['198.51.100.9']
  const zatrzymaj=async()=>{if(caddy){const k=once(caddy,'exit');caddy.kill('SIGKILL');await k;caddy=null}}
  t.after(zatrzymaj)
  // Zastępczy systemctl: Caddy na wolnych portach i z własnym urzędem certyfikatów. Reszta pliku jest dokładnie ta, którą dostałby serwer.
  const system=(co,co2)=>{
    restarty.push(co+' '+co2)
    if(co2!=='caddy')return
    caddy?.kill('SIGKILL')
    writeFileSync(plik+'.proba',readFileSync(plik,'utf8').replace('admin off','admin off\n\tlocal_certs\n\tskip_install_trust\n\thttp_port '+h+'\n\thttps_port '+hs+'\n\tstorage file_system '+join(korzen,'caddy'))
      .replaceAll('127.0.0.1:8191','127.0.0.1:'+(zepsuj?1:u.port)).replaceAll('127.0.0.1:8192','127.0.0.1:'+(zepsuj?1:u.zdrowie)))
    caddy=spawn('caddy',['run','--config',plik+'.proba','--adapter','caddyfile'],{env:{PATH:process.env.PATH,HOME:korzen},stdio:'ignore'})
  }
  const urzad=join(korzen,'caddy/pki/authorities/local/root.crt'),adres={port:hs,get ca(){return existsSync(urzad)?readFileSync(urzad):undefined}},o={system,adres,limit:20000,dns:{moje:['192.0.2.1'],co:20,ile:400,adresy:async nazwa=>nazwa.startsWith('www.')?www:kolejka.length>1?kolejka.shift():kolejka[0]}}
  writeFileSync(plik,caddyfile(szablon,[JSON.parse(readFileSync(join(etc,'beta/konfiguracja.json'),'utf8'))],'a@example.com'))
  // Pierwszy raz: One dopiero po starej aplikacji, a ta czeka na DNS. Zapomniany rekord IPv6 też zatrzymuje, bo część osób trafiałaby gdzie indziej.
  await assert.rejects(przelaczStrone('one',o),/Najpierw: biegamy-one strona stara/)
  const przed=readFileSync(plik,'utf8')
  await assert.rejects(przelaczStrone('stara',o),/nie wskazuje na ten serwer/)
  assert.deepEqual([readFileSync(plik,'utf8')===przed,restarty.length],[true,0])
  const mowi=[]
  kolejka=[['198.51.100.9'],[],['192.0.2.1','2001:db8::9'],['192.0.2.1']]
  assert.deepEqual(await przelaczStrone('stara',{...o,pisz:x=>mowi.push(x)}),{wynik:'przelaczone',domena,tryb:'stara'})
  assert.deepEqual([mowi.length,mowi[2]?.includes('2001:db8::9'),stronaTeraz().www],[3,true,false])
  assert.equal(await trybStrony(stronaTeraz(),adres),'stara')
  assert.deepEqual(await przelaczStrone('one',o),{wynik:'przelaczone',domena,tryb:'one'})
  const powrotZegarka=()=>JSON.parse(readFileSync(join(etc,'beta/zegarek.json'),'utf8')).powrot
  assert.deepEqual([await trybStrony(stronaTeraz(),adres),stronaTeraz().tryb,powrotZegarka()],['one','one','https://localhost/zegarek'])
  assert.deepEqual(await przelaczStrone('stara',o),{wynik:'przelaczone',domena,tryb:'stara'})
  assert.equal(powrotZegarka(),'https://one.localhost/zegarek')
  // www dochodzi, gdy też wskaże na ten serwer, a chwilowy brak odpowiedzi DNS go nie zabiera.
  www=['192.0.2.1']
  await przelaczStrone('stara',o)
  www=[]
  await przelaczStrone('stara',o)
  assert.ok(stronaTeraz().www&&readFileSync(plik,'utf8').includes('\nwww.localhost {\n'))
  // One nie odpowiada: ludzie zostają na starej aplikacji, a polecenie mówi dlaczego.
  zepsuj=true
  const uwagi=[],w=await przelaczStrone('one',{...o,limit:4000,pisz:x=>uwagi.push(x)})
  assert.deepEqual([w.wynik,w.tryb,stronaTeraz().tryb,uwagi.length],['wycofane','stara','stara',1])
  for(let i=0;i<40&&await trybStrony(stronaTeraz(),adres).catch(()=>null)!=='stara';i++)await new Promise(r=>setTimeout(r,250))
  assert.equal(await trybStrony(stronaTeraz(),adres),'stara')
  assert.equal(readFileSync(plik,'utf8').includes('@dawne'),false)
  assert.deepEqual(restarty.filter(x=>x!=='restart caddy'),['restart biegamy-one@beta','restart biegamy-one@beta'])
  // Pierwsze przełączenie bez certyfikatu: domena wskazuje już tutaj, więc strona zostaje w Caddy i czeka, zamiast zniknąć.
  writeFileSync(join(etc,'strona.json'),JSON.stringify({domena,tryb:'przygotowana',www:false,stara,przejscie}))
  const pierwszy=await przelaczStrone('stara',{...o,limit:50,system(){},adres:{port:1},dns:{...o.dns,adresy:async()=>['192.0.2.1']}})
  assert.deepEqual([pierwszy.wynik,stronaTeraz().tryb,readFileSync(plik,'utf8').includes('\nlocalhost {\n')],['czeka','stara',true])
})
