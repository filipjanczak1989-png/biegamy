// Próba hostingu na tym komputerze: prawdziwy Caddy z konfiguracją z repozytorium, prawdziwy gospodarz One, próbny
// wydawca logowania, szyfrowana druga lokalizacja i świadek usunięć. Zamiast certyfikatu publicznego działa lokalny urząd Caddy.
// Wymaga programów caddy, age, age-keygen i rsync. Żadnego połączenia poza ten komputer.
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import {once} from 'node:events'
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gospodarz} from './gospodarz.mjs'
import {BAZY,czytajRejestr,odtworz,plikiW,spisKopii} from './kopie.mjs'
import {lustro,najnowszyRejestr,potwierdzStart} from './lustro.mjs'
import {zNapisu} from './usuniecia.mjs'
import {wydawcaProbny} from '../convergence/wydawca-probny.mjs'
import {intervalsProbny} from '../convergence/intervals-probny.mjs'
import {genesis} from '../genesis/genesis.mjs'

for(const p of ['caddy','age','age-keygen','rsync'])try{execFileSync('which',[p],{stdio:'ignore'})}catch{console.error('Brak programu '+p);process.exit(2)}
const tu=import.meta.dirname,dir=mkdtempSync(join(tmpdir(),'hosting-proba-')),zostan=process.argv.includes('--zostan')
const wolny=async()=>{const s=net.createServer().listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;s.close();await once(s,'close');return p}
const kroki=[],krok=async(nazwa,fn)=>{await fn();kroki.push(nazwa);console.log('ok  '+nazwa)}
const [hs,h]=[await wolny(),await wolny()],domena='localhost:'+hs,strona='https://'+domena
const osoba={email:'ania@example.test',haslo:'proba-hasla-1',nazwa:'Ania Znikająca',rola:'zawodnik'}
const wydawca=wydawcaProbny([osoba],{dozwolone:o=>o===strona}),adres=await wydawca.start()
// Trzecie miejsce: odbiera skrót rejestru usunięć i jego zaszyfrowaną treść, tak jak skrzynka pocztowa Filipa.
const listy=[],skrzynka=http.createServer((q,o)=>{let b='';q.on('data',d=>{b+=d}).on('end',()=>{listy.push(b);o.writeHead(200).end()})}).listen(0,'127.0.0.1')
await once(skrzynka,'listening')
const tozsamosc=join(dir,'klucz-prywatny.txt'),kopie=join(dir,'kopie'),robocze=join(dir,'lustro'),cel=join(dir,'druga-lokalizacja'),daleko=join(cel,'kopie'),klucz=randomBytes(32)
execFileSync('age-keygen',['-o',tozsamosc],{stdio:'ignore'})
const odbiorca=/public key: (\S+)/.exec(readFileSync(tozsamosc,'utf8'))[1]
const druga={kopie,robocze,odbiorca,cel,swiadek:'http://127.0.0.1:'+skrzynka.address().port+'/',klucz,laboratorium:true}
const icu=intervalsProbny()
await icu.start()
const zegarek={klient:icu.klient,sekret:icu.sekret,sekretWebhooka:'sekret-powiadomien-proby',powrot:strona+'/zegarek',klucz:randomBytes(32),adresy:icu.adresy()}
const host={tryb:'proba',zegarek,katalog:join(dir,'bazy'),kopie,kluczKopii:klucz.toString('hex'),lustro:join(robocze,'stan.json'),logowanie:{wydawca:adres,klucz:wydawca.kluczPubliczny},commit:'f'.repeat(40),pisz(){}}
// Pierwszy start czeka na drugą lokalizację. Dopiero jej świadome ustawienie otwiera bazy.
const wczesnie=await gospodarz(host).catch(e=>e)
await potwierdzStart({...druga,pierwszy:true})
let usluga=await gospodarz(host)
const {port,zdrowie}=usluga
// Ten sam plik, który trafi na serwer. Zmieniamy wyłącznie porty, magazyn i urząd certyfikacji.
const caddyfile=join(dir,'Caddyfile')
writeFileSync(caddyfile,readFileSync(join(tu,'Caddyfile'),'utf8').replace('admin off','admin off\n\tlocal_certs\n\tskip_install_trust\n\thttp_port '+h+'\n\thttps_port '+hs+'\n\tstorage file_system '+join(dir,'caddy'))
  .replaceAll('127.0.0.1:8191','127.0.0.1:'+port).replaceAll('127.0.0.1:8192','127.0.0.1:'+zdrowie))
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
    assert.match(r.t,/<title>Moje konto · BiegaMy One<\/title>/)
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
  await krok('Kalendarz i World: polityka wymienia adres publiczny, a skrypty dochodzą do ramki bez własnego adresu',async()=>{
    // Strona głosowa należy do opcjonalnego Wiesława. Hosting podstawowego One jej nie podaje.
    assert.equal((await zapytaj('/podcast.html')).s,503)
    for(const sciezka of ['/tydzien.html','/world/index.html']){
      const r=await zapytaj(sciezka),polityka=r.n['content-security-policy']
      assert.equal(r.s,200,sciezka)
      for(const co of ['script-src','style-src','img-src'])assert.ok(polityka.includes(co+' '+strona),sciezka+' '+polityka)
      assert.ok(!polityka.includes('http://127.0.0.1'),polityka)
    }
    const dostep=async origin=>(await zapytaj('/world/start.mjs',{naglowki:origin?{origin}:{}})).n['access-control-allow-origin']
    assert.deepEqual([await dostep('null'),await dostep('https://zla.example.test'),await dostep()],['null',undefined,undefined])
    // Zdjęcie do granicy One mieści się też w granicy pośrednika. Odmawia One, bo sesji nie ma, a nie pośrednik z powodu rozmiaru.
    const zdjecie=await zapytaj('/v1/foto',{metoda:'POST',naglowki:{origin:strona,'content-type':'application/json'},tresc:JSON.stringify({typ:'heritage',sesja:'brak',rewizja:0,q:{typ:'dodajFoto',id:'x',klucz:'x',jpeg:'A'.repeat(1390000)}})})
    assert.equal(zdjecie.s,401)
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
  await krok('Zegarek: powrót ze zgody i powiadomienia intervals.icu przechodzą przez pośrednika, obce nie',async()=>{
    const powrot=await zapytaj('/zegarek?code=KOD-Z-ADRESU&state=ZNAK-Z-ADRESU')
    assert.equal(powrot.s,200)
    assert.match(powrot.t,/Zegarek/)
    const wyslij=(tresc,sciezka='/v1/zegarek')=>zapytaj(sciezka,{metoda:'POST',naglowki:{'content-type':'application/json'},tresc:JSON.stringify(tresc)})
    assert.deepEqual([(await wyslij({secret:'zly',events:[]})).s,(await wyslij({secret:zegarek.sekretWebhooka,events:[]})).t],[401,'{"przyjete":0}'])
    for(const obok of ['/v1','/v1/zegarek/','/v1/zegarekx','/v1/foto'])assert.equal((await wyslij({secret:zegarek.sekretWebhooka,events:[]},obok)).s,403,obok)
    assert.equal((await one('wejscie',{typ:'polecenie',zeton,org:'las',rola:'wlasciciel',q:{typ:'nadaj',konto,rola:'zawodnik',klucz:'z'}})).s,403)
    usluga.g.nadajRole(konto,{org:'las',konto,rola:'zawodnik'})
    icu.dodaj('i5',Date.now()-86400000,10000,3000)
    const {sesja}=(await one('wejscie',{typ:'wejdz',zeton,org:'las',rola:'zawodnik'})).j,rew=(await one('kontekst',{},sesja)).j.rewizja
    const zeg=async q=>{const w=await one('zegarek',q,sesja,rew);assert.equal(w.s,200,JSON.stringify(q));return w.j}
    const znak=new URL((await zeg({typ:'polacz',ujawnienie:(await zeg({typ:'stan'})).ujawnienie.wersja})).adres).searchParams.get('state')
    await zeg({typ:'powrot',kod:icu.wydaj('i5'),stan:znak})
    await usluga.zegarek.gotowe()
    assert.equal((await zeg({typ:'stan'})).liczby.wDzienniku,1)
    assert.deepEqual(usluga.sprawdz().zegarek,{odwolania:0,wygasle:0})
  })
  await krok('Pierwszy start czeka na drugą lokalizację, zamiast otworzyć bazy bez niej',async()=>{
    assert.deepEqual([wczesnie.kod,wczesnie.czekaj],[503,true])
    assert.equal((await zapytaj('/zdrowie')).s,200)
  })
  const wyslij=async()=>assert.deepEqual((await lustro(druga)).bledy,[])
  const rozpakuj=(plik,dokad)=>{mkdirSync(dokad,{recursive:true});execFileSync('sh',['-c','age -d -i "$0" "$1" | tar -C "$2" -xf -',tozsamosc,plik,dokad]);return join(dokad,readdirSync(dokad).find(n=>n.startsWith('kopia-')&&!n.endsWith('.age')))}
  const rejestrZDaleka=dokad=>{mkdirSync(dokad,{recursive:true});execFileSync('age',['-d','-i',tozsamosc,'-o',join(dokad,'usuniecia.json'),join(cel,'rejestr',najnowszyRejestr(join(cel,'rejestr')))]);return czytajRejestr(dokad,{klucz})}
  const wszystkieZDaleka=()=>['kopie','rejestr'].flatMap(k=>readdirSync(join(cel,k)).map(n=>join(cel,k,n)))
  let sprzed,starszy
  await krok('Druga lokalizacja i świadek: kopie i rejestr zaszyfrowane, odtwarzalne po utracie serwera',async()=>{
    assert.ok(usluga.kopia('reczna'))
    await wyslij()
    const pliki=readdirSync(daleko)
    assert.equal(pliki.length,spisKopii(kopie).length)
    for(const p of wszystkieZDaleka())for(const co of ['Ania',konto])assert.ok(!readFileSync(p).includes(co),'zaszyfrowane: '+p)
    for(const co of ['Ania',konto])assert.ok(!listy.join().includes(co))
    sprzed=rozpakuj(join(daleko,pliki.sort().at(-1)),join(dir,'odebrane'))
    starszy=rejestrZDaleka(join(dir,'rejestr-1'))
    odtworz({kopia:sprzed,cel:join(dir,'nowy-serwer'),rejestr:starszy,dowod:zNapisu(listy.at(-1)),klucz})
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
    await usluga.zegarek.tura()
    assert.equal(icu.zetony.size,0,'dostęp do zegarka odwołany w intervals.icu')
    await wyslij()
    assert.equal(usluga.sprawdz().lustro.potwierdzonych,1)
    const pliki=readdirSync(daleko)
    assert.equal(pliki.length,spisKopii(kopie).length)
    for(const n of pliki){
      const k=rozpakuj(join(daleko,n),join(dir,'po-'+n))
      for(const f of readdirSync(k))assert.ok(!readFileSync(join(k,f)).includes('Ania'),n+'/'+f)
    }
    assert.match(listy.at(-1),/^1:[0-9a-f]{64}\n/)
    for(const co of ['Ania',konto])assert.ok(!readFileSync(join(kopie,'usuniecia.json')).includes(co),'rejestr bez numeru konta')
  })
  if(zostan){
    console.log(JSON.stringify({strona,wydawca:adres,osoba}))
    await once(process.stdin.resume(),'end')
  }
  await krok('Zatrzymana usługa: czytelna odmowa, dziennik pośrednika bez adresów IP i nagłówków osób',async()=>{
    assert.ok(!dziennikCaddy.includes('/genesis'),'udane żądania nie są zapisywane')
    await usluga.stop()
    assert.deepEqual([(await zapytaj('/genesis')).s,(await zapytaj('/zdrowie')).s],[502,502],'nadzór zewnętrzny zobaczy awarię')
    assert.equal((await zapytaj('/zegarek?code=KOD-W-AWARII&state=ZNAK-W-AWARII')).s,502)
    await new Promise(r=>setTimeout(r,200))
    assert.ok(dziennikCaddy.includes('/genesis')&&dziennikCaddy.includes('refused'),'awaria zostawia ślad dla obsługi')
    for(const co of ['remote_ip','remote_port','headers','Ania',konto,'KOD-','ZNAK-'])assert.ok(!dziennikCaddy.includes(co),co)
  })
  await krok('Utrata serwera: stara kopia nie wskrzesza konta, a bez pewności One pozostaje zamknięte także przez HTTPS',async()=>{
    // Pierwotne bazy i katalog kopii przepadły. Zostaje kopia sprzed usunięcia, druga lokalizacja i świadek.
    for(const n of ['bazy','kopie','lustro'])renameSync(join(dir,n),join(dir,'utracone-'+n))
    const rejestr=rejestrZDaleka(join(dir,'rejestr-2')),swiadek=zNapisu(listy.at(-1))
    const otworz=()=>gospodarz({...host,port,zdrowie})
    const zamkniete=async()=>assert.deepEqual([(await one('czyKod')).s,(await zapytaj('/zdrowie')).s],[502,502])
    for(const q of [{rejestr:starszy},{rejestr:starszy,dowod:swiadek},{rejestr},{rejestr:[]},{}])assert.throws(()=>odtworz({kopia:sprzed,cel:host.katalog,klucz,...q}),e=>e.kod===409&&/rejestr/i.test(e.message))
    assert.deepEqual(existsSync(host.katalog)?readdirSync(host.katalog):[],[],'odmowa niczego nie wgrywa')
    await zamkniete()
    // Ktoś wgrywa stare pliki ręcznie razem ze starym rejestrem. Druga lokalizacja zna usunięcie i nie pozwala otworzyć baz.
    mkdirSync(host.katalog,{recursive:true})
    for(const n of BAZY)cpSync(join(sprzed,n+'.sqlite'),join(host.katalog,n+'.sqlite'))
    cpSync(join(dir,'rejestr-1'),kopie,{recursive:true})
    await assert.rejects(otworz(),e=>e.kod===503&&e.czekaj===true)
    assert.equal((await potwierdzStart(druga)).wynik,'starszy')
    await assert.rejects(otworz(),e=>e.kod===503&&e.czekaj===false&&/cofnięte/.test(e.message))
    await zamkniete()
    // Właściwa droga: najnowszy rejestr z drugiej lokalizacji i świadek z trzeciego miejsca.
    rmSync(host.katalog,{recursive:true})
    rmSync(kopie,{recursive:true})
    assert.equal(odtworz({kopia:sprzed,cel:host.katalog,rejestr,dowod:swiadek,klucz}).ponowioneUsuniecia,1)
    cpSync(join(dir,'rejestr-2'),kopie,{recursive:true})
    assert.equal((await potwierdzStart(druga)).wynik,'zgodny')
    usluga=await otworz()
    assert.equal(usluga.g.kontekst(konto).stan,'usuniete')
    for(const q of [{typ:'ja',zeton},{typ:'zaloguj',dostawca:'biegamy',dowod:await dowod()}])assert.equal((await one('wejscie',q)).s,401,q.typ)
    for(const f of BAZY)assert.ok(!readFileSync(join(host.katalog,f+'.sqlite')).includes('Ania'),f)
    await usluga.stop()
  })
  console.log('Hosting: '+kroki.length+' z '+kroki.length+' kroków, bez połączeń poza ten komputer.')
  kodWyjscia=0
}catch(e){console.error(e)}
finally{
  caddy.kill('SIGTERM')
  await once(caddy,'exit')
  await usluga.stop()
  await wydawca.zamknij()
  await icu.zamknij()
  skrzynka.close()
  rmSync(dir,{recursive:true,force:true})
  process.exit(kodWyjscia)
}
