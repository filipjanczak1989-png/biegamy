// Brama telefonów na prawdziwym HTTPS i na żywym laboratorium. Zamiast telefonu pyta zwykły klient, który widzi dokładnie to, co telefon.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {request} from 'node:https'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {adresNasluchu} from './brama.mjs'
import {certyfikatProbny,maOpenssl} from './certyfikat-probny.mjs'
const KORZEN=fileURLToPath(new URL('../../',import.meta.url))

test('poza ten komputer brama wychodzi tylko na jawnie wskazany adres domowy',()=>{
  assert.deepEqual(adresNasluchu(),{adres:'127.0.0.1',port:0})
  assert.deepEqual(adresNasluchu({adres:'192.168.1.20',port:8443},'192.168.1.20'),{adres:'192.168.1.20',port:8443})
  for(const [n,zgoda] of [[{adres:'192.168.1.20'},undefined],[{adres:'192.168.1.20'},'192.168.1.21'],[{adres:'0.0.0.0'},'0.0.0.0'],[{adres:'83.12.4.5'},'83.12.4.5'],[{adres:'127.0.0.1',port:80}]])assert.throws(()=>adresNasluchu(n,zgoda))
})
// Studio powstaje osobno, z własnym limitem. Na wolniejszym komputerze z Windows trwa to ponad cztery minuty (pomiar Astry Lokalnej na 37527cd3: 259 s),
// a mierzymy bramę, nie budowę historii.
let katalog,dir,tlsDir
const bezNarzedzi=!maOpenssl()&&'brak openssl'
test('przygotowanie: osobne studio i certyfikat na czas próby',{skip:bezNarzedzi,timeout:600000},()=>{
  katalog=mkdtempSync(join(tmpdir(),'brama-'))
  dir=join(katalog,'studio')
  tlsDir=certyfikatProbny(join(katalog,'tls'))
  const b=spawnSync(process.execPath,['--no-warnings','--import=./one/product-first/para.mjs',join(KORZEN,'one/zywe/zbuduj.mjs'),dir,'--director'],{cwd:KORZEN,encoding:'utf8',timeout:540000})
  assert.equal(b.status,0,b.stderr||String(b.error))
})
test.after(()=>{if(katalog)rmSync(katalog,{recursive:true,force:true})})
test('dwa telefony, dwie osoby: żadnych haseł, obce konto odcięte, odwołanie i ponowne uruchomienie',{skip:bezNarzedzi,timeout:120000},async t=>{
  const stare={argv:process.argv.slice(),alpha:process.env.BM_ONE_ALPHA}
  process.argv.push('--director')
  // Numer Git jest tu zmyślony: próba dotyczy bramy, a nie dopuszczenia wydania.
  process.env.BM_ONE_ALPHA=join(katalog,'wydanie.json')
  writeFileSync(process.env.BM_ONE_ALPHA,JSON.stringify({...JSON.parse(readFileSync(join(KORZEN,'one/alpha/mobile/wydanie.json'),'utf8')),sha:'a'.repeat(40)}))
  t.after(()=>{process.argv.splice(0,process.argv.length,...stare.argv);if(stare.alpha===undefined)delete process.env.BM_ONE_ALPHA;else process.env.BM_ONE_ALPHA=stare.alpha})
  // Kasia jest w obsadzie Director (product-first/para.mjs), tak jak w BiegaMy Centrum.
  await import('../product-first/para.mjs')
  process.env.BM_WIESLAW='1'
  const {brama}=await import('./brama.mjs'),konta=JSON.parse(readFileSync(join(dir,'konta.json'),'utf8'))
  let br=await brama({dom:'localhost',dir,tlsDir})
  t.after(()=>br?.zamknij())
  const wszystko=[]
  const wyslij=(sciezka,{dane,znak='',origin=br.origin,naglowki={}}={})=>new Promise((ok,zle)=>{
    const q=request({...br.opcje,path:sciezka,method:dane===undefined?'GET':'POST',headers:{...br.opcje.headers,...(dane===undefined?{}:{'content-type':'application/json',origin}),cookie:znak,...naglowki}},r=>{
      let s='';r.on('data',d=>s+=d);r.on('end',()=>{wszystko.push(JSON.stringify(r.headers)+s);ok({status:r.statusCode,naglowki:r.headers,s,json:()=>JSON.parse(s)})})
    });q.on('error',zle);q.end(dane===undefined?undefined:JSON.stringify(dane))
  })
  const v1=(znak,typ,q={},reszta={})=>wyslij('/v1',{znak,dane:{typ,q,...reszta}})
  // Bez połączenia: strona łączenia, opis aplikacji i ikona. Nic więcej.
  assert.deepEqual([(await wyslij('/',{naglowki:{'sec-fetch-mode':'navigate'}})).naglowki.location,(await wyslij('/')).status,(await wyslij('/konta.json')).status],['/para',403,403])
  assert.deepEqual((await v1('','wejscie',{typ:'dostawcy'})).json(),{odlaczony:true})
  for(const a of ['/para','/para.js','/aplikacja.webmanifest','/ikona-192.png','/ikona-ios.png'])assert.equal((await wyslij(a)).status,200,a)
  assert.equal((await wyslij('/para',{dane:{kod:'x'},origin:'https://obca.example'})).status,403)
  const telefon=async id=>{
    const kod=br.zapros(id),r=await wyslij('/para',{dane:{kod},naglowki:{'user-agent':'Mozilla/5.0 (Linux; Android 15)'}})
    assert.equal(r.status,200)
    assert.match(r.naglowki['set-cookie'][0],/^__Host-OneLab=[\w-]{43}; Max-Age=2592000; Secure; HttpOnly; SameSite=Strict; Path=\/$/)
    assert.equal((await wyslij('/para',{dane:{kod}})).status,403,'kod działa raz')
    return {znak:r.naglowki['set-cookie'][0].split(';')[0],profil:r.json()}
  }
  const f=await telefon('filip'),k=await telefon('kasia')
  assert.deepEqual([f.profil.nazwa,k.profil.nazwa],['Filip','Kasia'])
  const wejdz=async(x,id)=>{
    const d=(await v1(x.znak,'wejscie',{typ:'dostawcy'})).json()
    assert.equal(d.osobyProbne,undefined)
    assert.deepEqual(d.dostawcy.map(p=>[p.nazwa,p.publiczne]),[['telefon',{parowanie:true}]])
    const {dowod}=(await wyslij('/para/dowod',{znak:x.znak,dane:{}})).json(),s=(await v1(x.znak,'wejscie',{typ:'zaloguj',dostawca:'telefon',dowod})).json()
    assert.equal(s.konto,id)
    assert.equal((await v1(x.znak,'wejscie',{typ:'zaloguj',dostawca:'telefon',dowod})).status,401,'dowód działa raz')
    return s.zeton
  }
  const zf=await wejdz(f,'filip'),zk=await wejdz(k,'kasia')
  assert.deepEqual([(await v1(f.znak,'wejscie',{typ:'ja',zeton:zf})).json().nazwa,(await v1(k.znak,'wejscie',{typ:'ja',zeton:zk})).json().nazwa],['Filip','Kasia'])
  // Obce konto: Kasia nie dostanie roli Filipa, a jego adres i hasło nie mają dokąd pójść.
  const {org}=f.profil.wejscia[0]
  assert.equal((await v1(k.znak,'wejscie',{typ:'wejdz',zeton:zk,org,rola:'trener'})).status,403)
  const jaFilip=konta.find(x=>x.konto==='filip')
  for(const a of ['/auth/v1/token?grant_type=password','/auth/v1/token?grant_type=refresh_token','/auth/v1/user'])
    assert.equal((await wyslij(a,{znak:k.znak,dane:{email:jaFilip.email,password:jaFilip.haslo}})).status,403,a)
  assert.equal((await wyslij('/auth/v1/user',{znak:k.znak})).status,403)
  assert.equal((await wyslij('/para/dowod',{dane:{}})).status,403)
  // Rozmowa z Wiesławem i własny dzień działają przez bramę na obu telefonach.
  for(const [x,z,rola] of [[f,zf,'zawodnik'],[k,zk,'zawodnik']]){
    const {sesja}=(await v1(x.znak,'wejscie',{typ:'wejdz',zeton:z,org,rola})).json(),{rewizja}=(await v1(x.znak,'kontekst',{},{sesja})).json()
    const o=await v1(x.znak,'czeslaw',{tekst:'Co mam dziś w planie?',miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},{sesja,rewizja})
    assert.equal(o.status,200)
    assert.ok(o.json().tresc.length>5)
  }
  // Pliki wydania wolno trzymać w pamięci przeglądarki, odpowiedzi o osobie nie.
  const wydanie=(await wyslij('/alpha/release',{znak:f.znak})).json(),plik=await wyslij('/alpha/v/'+wydanie.build+'/mobile.mjs',{znak:f.znak})
  assert.match(plik.naglowki['cache-control'],/immutable/)
  assert.match((await wyslij('/',{znak:f.znak})).naglowki['cache-control'],/no-store/)
  assert.match((await wyslij('/',{znak:f.znak})).naglowki['permissions-policy'],/microphone=\(self\)/)
  // Dyktowanie na telefonie: adres podpisuje brama, tylko na stronie sparowanego telefonu, dokładnie swoim adresem z portem.
  const strona=(await wyslij('/',{znak:f.znak})).s
  assert.equal(strona.match(/data-glos-origin="([^"]*)"/)?.[1],br.origin)
  assert.match(strona,/<main>/)
  for(const a of ['/para','/genesis'])assert.doesNotMatch((await wyslij(a,{znak:f.znak})).s,/data-glos-origin/,a)
  assert.match((await wyslij('/mowa.mjs',{znak:f.znak})).s,/adapterPL/)
  assert.equal((await wyslij('/mowa.mjs')).status,403,'bez parowania nie ma modułu dyktowania')
  // Drugi telefon Filipa. Odwołanie zgubionego nie rusza pozostałych.
  const f2=await telefon('filip')
  assert.equal(br.telefony().length,3)
  assert.equal(br.odwolaj(br.telefony()[0].nr),true)
  assert.deepEqual((await v1(f.znak,'wejscie',{typ:'ja',zeton:zf})).json(),{odlaczony:true})
  assert.equal((await v1(f2.znak,'wejscie',{typ:'dostawcy'})).status,200)
  assert.equal((await v1(k.znak,'wejscie',{typ:'ja',zeton:zk})).status,200)
  // Ponowne uruchomienie: telefony zostają, a sesję otwiera nowy dowód bez kodu.
  await br.zamknij()
  br=await brama({dom:'localhost',dir,tlsDir})
  assert.equal((await v1(f.znak,'wejscie',{typ:'dostawcy'})).status,403)
  await wejdz(f2,'filip')
  const nowyK=await wejdz(k,'kasia')
  // Kasia odłącza telefon sama. Dalej nie wejdzie nawet z żywą sesją.
  assert.match((await wyslij('/para/odlacz',{znak:k.znak,dane:{}})).naglowki['set-cookie'][0],/Max-Age=0/)
  assert.deepEqual((await v1(k.znak,'wejscie',{typ:'ja',zeton:nowyK})).json(),{odlaczony:true})
  // W niczym, co wyszło przez bramę, nie ma haseł, sekretów, adresów ani kodów.
  const calosc=wszystko.join('\n')
  for(const x of konta)for(const tajne of [x.haslo,x.totp,x.email])assert.ok(!calosc.includes(tajne),x.konto)
  assert.doesNotMatch(calosc,/osobyProbne|"haslo"|"totp"|"kod":"\d{6}"/)
})
