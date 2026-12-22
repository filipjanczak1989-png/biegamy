// Próba hostingu na tym komputerze: prawdziwy Caddy z konfiguracją z repozytorium, prawdziwy gospodarz One, próbny
// wydawca logowania, szyfrowane lustro kopii. Zamiast certyfikatu publicznego działa lokalny urząd Caddy.
// Wymaga programów caddy, age, age-keygen i rsync. Żadnego połączenia poza ten komputer.
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import {once} from 'node:events'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gospodarz} from './gospodarz.mjs'
import {czytajRejestr,odtworz,plikiW,spisKopii} from './kopie.mjs'
import {wydawcaProbny} from '../convergence/wydawca-probny.mjs'
import {genesis} from '../genesis/genesis.mjs'

for(const p of ['caddy','age','age-keygen','rsync'])try{execFileSync('which',[p],{stdio:'ignore'})}catch{console.error('Brak programu '+p);process.exit(2)}
const tu=import.meta.dirname,dir=mkdtempSync(join(tmpdir(),'hosting-proba-')),zostan=process.argv.includes('--zostan')
const wolny=async()=>{const s=net.createServer().listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;s.close();await once(s,'close');return p}
const kroki=[],krok=async(nazwa,fn)=>{await fn();kroki.push(nazwa);console.log('ok  '+nazwa)}
const [hs,h]=[await wolny(),await wolny()],domena='localhost:'+hs,strona='https://'+domena
const osoba={email:'ania@example.test',haslo:'proba-hasla-1',nazwa:'Ania Znikająca',rola:'zawodnik'}
const wydawca=wydawcaProbny([osoba],{dozwolone:o=>o===strona}),adres=await wydawca.start()
const usluga=await gospodarz({tryb:'proba',katalog:join(dir,'bazy'),kopie:join(dir,'kopie'),logowanie:{wydawca:adres,klucz:wydawca.kluczPubliczny},commit:'f'.repeat(40),pisz(){}})
// Ten sam plik, który trafi na serwer. Zmieniamy wyłącznie porty, magazyn i urząd certyfikacji.
const caddyfile=join(dir,'Caddyfile')
writeFileSync(caddyfile,readFileSync(join(tu,'Caddyfile'),'utf8').replace('admin off','admin off\n\tlocal_certs\n\tskip_install_trust\n\thttp_port '+h+'\n\thttps_port '+hs+'\n\tstorage file_system '+join(dir,'caddy'))
  .replaceAll('127.0.0.1:8191','127.0.0.1:'+usluga.port).replaceAll('127.0.0.1:8192','127.0.0.1:'+usluga.zdrowie))
const caddy=spawn('caddy',['run','--config',caddyfile,'--adapter','caddyfile'],{env:{...process.env,BIEGAMY_ONE_DOMENA:domena,BIEGAMY_ONE_EMAIL:'proba@example.test',HOME:dir,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir},stdio:['ignore','ignore','pipe']})
let dziennikCaddy=''
caddy.stderr.on('data',x=>{dziennikCaddy+=x})
let ca
const zapytaj=(sciezka,{metoda='GET',naglowki={},tresc,klient=https,opcje={}}={})=>new Promise((ok,nie)=>{
  const r=klient.request({host:'localhost',port:klient===https?hs:h,path:sciezka,method:metoda,headers:{host:klient===https?domena:'localhost:'+h,...naglowki},...(klient===https?{ca}:{}),...opcje},o=>{
    let t='';o.on('data',x=>{t+=x});o.on('end',()=>ok({s:o.statusCode,n:o.headers,t}))})
  r.on('error',nie)
  r.end(tresc)
})
const one=(typ,q={},sesja,rewizja)=>zapytaj('/v1',{metoda:'POST',naglowki:{origin:strona,'content-type':'application/json'},tresc:JSON.stringify({typ,q,sesja,rewizja})}).then(r=>({s:r.s,j:JSON.parse(r.t||'null')}))
const dowod=async()=>(await (await fetch(adres+'/token?grant_type=password',{method:'POST',headers:{apikey:wydawca.kluczPubliczny,'content-type':'application/json'},body:JSON.stringify({email:osoba.email,password:osoba.haslo})})).json()).access_token
let kodWyjscia=1
try{
  const korzen=join(dir,'caddy','pki','authorities','local','root.crt')
  for(let i=0;i<100&&!existsSync(korzen);i++)await new Promise(r=>setTimeout(r,100))
  ca=readFileSync(korzen)
  for(let i=0;i<100;i++)try{await zapytaj('/zdrowie');break}catch{await new Promise(r=>setTimeout(r,100))}

  await krok('HTTPS: One odpowiada, nagłówki bezpieczeństwa obu warstw, bez nazwy serwera',async()=>{
    const r=await zapytaj('/genesis')
    assert.equal(r.s,200)
    assert.match(r.t,/Genesis Control Center/)
    assert.equal(r.n['strict-transport-security'],'max-age=31536000')
    assert.match(r.n['content-security-policy'],new RegExp("default-src 'self'.*connect-src 'self' "+adres.replace('/auth/v1','')))
    assert.deepEqual([r.n['x-content-type-options'],r.n['referrer-policy'],r.n.server],['nosniff','no-referrer',undefined])
  })
  await krok('Certyfikat jest naprawdę sprawdzany, a stary TLS odrzucany',async()=>{
    await assert.rejects(zapytaj('/',{opcje:{ca:undefined}}),/certificate/i)
    await assert.rejects(zapytaj('/',{opcje:{maxVersion:'TLSv1.1',minVersion:'TLSv1',ciphers:'ALL:@SECLEVEL=0'}}))
  })
  await krok('HTTP tylko przekierowuje na HTTPS',async()=>{
    const r=await zapytaj('/genesis',{klient:http})
    // Na serwerze HTTPS działa na porcie 443, więc przekierowanie nie podaje portu.
    assert.equal(r.s,308)
    assert.match(r.n.location,/^https:\/\/localhost(:\d+)?\/genesis$/)
  })
  await krok('Zapis z obcej strony, bez Origin i inną metodą jest odrzucany przed One',async()=>{
    for(const origin of ['https://zla.example.test','http://'+domena,'https://localhost','null',undefined])
      assert.equal((await zapytaj('/v1',{metoda:'POST',naglowki:{...(origin?{origin}:{}),'content-type':'application/json'},tresc:'{"typ":"czyKod"}'})).s,403,String(origin))
    for(const metoda of ['PUT','DELETE','OPTIONS'])assert.equal((await zapytaj('/v1',{metoda})).s,405,metoda)
    // Wprost do One, z pominięciem pośrednika, też nie da się wejść z prawdziwym adresem publicznym.
    const r=await fetch('http://127.0.0.1:'+usluga.port+'/v1',{method:'POST',headers:{origin:strona,'content-type':'application/json'},body:'{"typ":"czyKod"}'})
    assert.equal(r.status,403)
  })
  await krok('Zdrowie jest publiczne jednym słowem, szczegóły nie wychodzą na zewnątrz',async()=>{
    const z=await zapytaj('/zdrowie')
    assert.deepEqual([z.s,z.t],[200,'{"stan":"ok"}'])
    assert.notEqual((await zapytaj('/szczegoly')).s,200)
  })
  let konto,zeton
  await krok('Konto BiegaMy.run: pierwsze wejście i praca przez HTTPS',async()=>{
    assert.equal((await one('czyKod')).j,'konto')
    const r=await one('wejscie',{typ:'zarejestruj',dostawca:'biegamy',dowod:await dowod(),nazwa:osoba.nazwa})
    assert.equal(r.s,200)
    konto=r.j.konto
    zeton=r.j.zeton
    assert.equal((await one('wejscie',{typ:'zaloz',zeton,id:'las',nazwa:'Las',rodzaj:'studio',klucz:'o'})).s,200)
    // One przerywa takie żądanie po 4 kB, a pośrednik zgłasza to jako 413 albo 502.
    assert.ok([413,502].includes((await zapytaj('/v1',{metoda:'POST',naglowki:{origin:strona,'content-type':'application/json'},tresc:'{"x":"'+'a'.repeat(3<<20)+'"}'})).s))
    assert.equal((await one('czyKod')).s,200,'usługa działa dalej')
  })
  const tozsamosc=join(dir,'klucz-prywatny.txt'),wysylka=join(dir,'wysylka'),daleko=join(dir,'druga-lokalizacja')
  execFileSync('age-keygen',['-o',tozsamosc],{stdio:'ignore'})
  const odbiorca=/public key: (\S+)/.exec(readFileSync(tozsamosc,'utf8'))[1]
  const lustro=()=>execFileSync('sh',[join(tu,'druga-lokalizacja.sh'),join(dir,'kopie'),wysylka,odbiorca,daleko+'/'])
  const rozpakuj=(plik,cel)=>{mkdirSync(cel,{recursive:true});execFileSync('sh',['-c','age -d -i "$0" "$1" | tar -C "$2" -xf -',tozsamosc,join(daleko,plik),cel])}
  await krok('Druga lokalizacja: kopie zaszyfrowane, odtwarzalne po utracie serwera',async()=>{
    assert.ok(usluga.kopia('reczna'))
    lustro()
    const pliki=readdirSync(daleko)
    assert.equal(pliki.filter(n=>n.endsWith('.tar.age')).length,spisKopii(join(dir,'kopie')).length)
    for(const n of pliki)assert.ok(!readFileSync(join(daleko,n)).includes('Ania'),'zaszyfrowane: '+n)
    const ostatnia=pliki.filter(n=>n.startsWith('kopia-')).sort().at(-1)
    rozpakuj(ostatnia,join(dir,'odebrane'))
    odtworz({kopia:join(dir,'odebrane',ostatnia.replace('.tar.age','')),cel:join(dir,'nowy-serwer')})
    const g=genesis(plikiW(join(dir,'nowy-serwer')).genesis)
    assert.equal(g.kontekst(konto).nazwa,osoba.nazwa)
    g.zamknij()
  })
  await krok('Usunięcie konta przez HTTPS czyści także drugą lokalizację',async()=>{
    assert.equal((await one('wejscie',{typ:'polecenie',zeton,org:'las',rola:'wlasciciel',q:{typ:'zamknijOrganizacje',klucz:'x'}})).s,403,'samo hasło nie otwiera roli właściciela')
    usluga.g.zamknijOrganizacje(konto,{org:'las'})
    const r=await one('wejscie',{typ:'usunKonto',zeton,konto,dostawca:'biegamy',dowod:await dowod(),potwierdzenie:'USUŃ KONTO',klucz:'u'})
    assert.deepEqual([r.s,r.j],[200,{usuniete:true,gotowe:true}])
    await usluga.oczyszczone()
    lustro()
    const pliki=readdirSync(daleko).filter(n=>n.startsWith('kopia-'))
    assert.equal(pliki.length,spisKopii(join(dir,'kopie')).length)
    for(const n of pliki){
      const cel=join(dir,'po-'+n)
      rozpakuj(n,cel)
      const k=join(cel,n.replace('.tar.age',''))
      for(const f of readdirSync(k))assert.ok(!readFileSync(join(k,f)).includes('Ania'),n+'/'+f)
    }
    assert.deepEqual(czytajRejestr(join(dir,'kopie')).map(u=>u.konto),[konto])
  })
  if(zostan){
    console.log(JSON.stringify({strona,wydawca:adres,osoba}))
    await once(process.stdin.resume(),'end')
  }
  await krok('Zatrzymana usługa: czytelna odmowa, dziennik pośrednika bez adresów IP i nagłówków osób',async()=>{
    assert.ok(!dziennikCaddy.includes('/genesis'),'udane żądania nie są zapisywane')
    await usluga.stop()
    assert.deepEqual([(await zapytaj('/genesis')).s,(await zapytaj('/zdrowie')).s],[502,502],'nadzór zewnętrzny zobaczy awarię')
    await new Promise(r=>setTimeout(r,200))
    assert.ok(dziennikCaddy.includes('/genesis')&&dziennikCaddy.includes('refused'),'awaria zostawia ślad dla obsługi')
    for(const co of ['remote_ip','remote_port','headers','Ania',konto])assert.ok(!dziennikCaddy.includes(co),co)
  })
  console.log('Hosting: '+kroki.length+' z '+kroki.length+' kroków, bez połączeń poza ten komputer.')
  kodWyjscia=0
}catch(e){console.error(e)}
finally{
  caddy.kill('SIGTERM')
  await once(caddy,'exit')
  await usluga.stop()
  await wydawca.zamknij()
  rmSync(dir,{recursive:true,force:true})
  process.exit(kodWyjscia)
}
