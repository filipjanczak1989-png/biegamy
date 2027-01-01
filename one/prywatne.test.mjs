import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import http from 'node:http'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {totp} from './convergence/wydawca-probny.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {spisKopii,sprawdzKopie} from './hosting/kopie.mjs'
import {czytajKonta,noweOdzyskanie,wydawcaPrywatny} from './prywatne/konta.mjs'
import {kluczKopii} from './prywatne/klucz.mjs'
import {macierzQr} from './prywatne/qr.mjs'
import {uklad,uruchom} from './prywatne/start.mjs'

const DZIEN=86400000,kod=k=>e=>e.kod===k
const miejsce=t=>{const d=mkdtempSync(join(tmpdir(),'prywatne-')),po=[];t.after(async()=>{for(const f of po.reverse())await f();rmSync(d,{recursive:true,force:true})});t.po=f=>po.push(f);return d}
// Przeglądarka jednej osoby: rozmawia z wydawcą i z One tak samo jak ekran.
function osoba(s,w){
  const k={klucz:w.kluczPubliczny},o={
    async konto(sciezka,{metoda='POST',tresc,zeton,naglowki={}}={}){const r=await fetch(s.adresLogowania+sciezka,{method:metoda,headers:{apikey:k.klucz,'content-type':'application/json',origin:s.adres,...(zeton?{authorization:'Bearer '+zeton}:{}),...naglowki},...(tresc?{body:JSON.stringify(tresc)}:{})});return {s:r.status,j:await r.json().catch(()=>null)}},
    async v1(typ,q={},sesja){const r=await fetch(s.adres+'/v1',{method:'POST',headers:{origin:s.adres,'content-type':'application/json'},body:JSON.stringify({typ,q,...(sesja??{})})});return {s:r.status,j:await r.json().catch(()=>null)}},
    async zaloz(nazwa,haslo){const r=await o.konto('/konta',{tresc:{nazwa,haslo}});assert.equal(r.s,200,JSON.stringify(r.j));Object.assign(o,{login:r.j.login,haslo,odzyskanie:r.j.kod,nazwa});return o.wejdz(true)},
    async zeton(){
      const r=await o.konto('/token?grant_type=password',{tresc:{email:o.login,password:o.haslo}})
      assert.equal(r.s,200,JSON.stringify(r.j))
      let j=r.j
      if(o.sekret){const c=await o.konto('/factors/'+j.user.factors[0].id+'/challenge',{tresc:{},zeton:j.access_token}),v=await o.konto('/factors/'+j.user.factors[0].id+'/verify',{tresc:{challenge_id:c.j.id,code:totp(o.sekret,s.zegar())},zeton:j.access_token});assert.equal(v.s,200,JSON.stringify(v.j));j=v.j}
      return j.access_token
    },
    async wejdz(nowa=false,rola='zawodnik'){
      const dowod=o.ostatni=await o.zeton(),w=await o.v1('wejscie',nowa?{typ:'zarejestruj',dostawca:'biegamy',dowod,nazwa:o.nazwa}:{typ:'zaloguj',dostawca:'biegamy',dowod})
      assert.equal(w.s,200);Object.assign(o,{id:w.j.konto,tozsamosc:w.j.zeton})
      return o.rola(rola)
    },
    async rola(rola){const r=await o.v1('wejscie',{typ:'wejdz',zeton:o.tozsamosc,org:'dom',rola});assert.equal(r.s,200,rola);o.sesja={sesja:r.j.sesja};return o},
    async surowo(typ,q={}){const k=await o.v1('kontekst',{},o.sesja);return o.v1(typ,q,{...o.sesja,rewizja:k.j?.rewizja})},
    async ok(typ,q={}){const r=await o.surowo(typ,q);assert.equal(r.s,200,o.nazwa+' '+typ+' '+JSON.stringify(r.j));return r.j},
    gen:q=>o.v1('wejscie',{typ:'polecenie',zeton:o.tozsamosc,org:'dom',rola:o.jakoTrener?'trener':'zawodnik',q}),
    dom:async q=>{const r=await o.v1('wejscie',{zeton:o.tozsamosc,...q});assert.equal(r.s,200,JSON.stringify(q));return r.j},
    async telefon(){const z=await o.zeton(),f=(await o.konto('/factors',{tresc:{factor_type:'totp',friendly_name:'Telefon'},zeton:z})).j,c=(await o.konto('/factors/'+f.id+'/challenge',{tresc:{},zeton:z})).j,v=await o.konto('/factors/'+f.id+'/verify',{tresc:{challenge_id:c.id,code:totp(f.totp.secret,s.zegar())},zeton:z});assert.equal(v.s,200);o.sekret=f.totp.secret}
  }
  return o
}
async function domowy(t,{dom=miejsce(t),start=Date.parse('2026-12-29T17:00:00Z'),...opcje}={}){
  let s=null
  // Dziennik i kalendarz czytają zegar komputera, więc przesuwamy cały zegar, a nie tylko logowanie.
  t.mock.timers.enable({apis:['Date'],now:start})
  const zegar=()=>Date.now(),swiat={dom,zegar,log:[],minelo(ms){t.mock.timers.setTime(Date.now()+ms)},na(ms){t.mock.timers.setTime(ms)},
    async wstan(){s=await uruchom(dom,{port:0,portLogowania:0,zegar,commit:'proba',pisz:x=>swiat.log.push(x),...opcje});Object.assign(swiat,{adres:s.adres,adresLogowania:s.adresLogowania,s});return swiat},
    async stop(){const x=s;s=null;if(x)await x.stop()},osoba:()=>osoba(swiat,s.wydawca)}
  t.po(()=>swiat.stop())
  return swiat.wstan()
}
const wpis=(o,utc,metry,czas,wersja=0)=>o.ok('zapiszReczny',{utc,metry,czas,wersja,potwierdzam:true})
const treningi=async(o,cel)=>(await o.ok('treningi',cel?{cel}:{})).wpisy

test('konta: hasła nie ma na dysku, kod odzyskania działa raz, a miejsc jest dokładnie dwa',async t=>{
  const d=miejsce(t),plik=join(d,'konta.json')
  let teraz=Date.parse('2027-01-01T10:00:00Z')
  const w=wydawcaPrywatny(plik,{zegar:()=>teraz,dozwolone:o=>o==='http://one'}),adres=await w.start();t.po(()=>w.zamknij())
  const q=async(sciezka,tresc,{metoda='POST',zeton,...n}={})=>{const r=await fetch(adres+sciezka,{method:metoda,headers:{apikey:w.kluczPubliczny,'content-type':'application/json',...(zeton?{authorization:'Bearer '+zeton}:{}),...n},...(tresc?{body:JSON.stringify(tresc)}:{})});return {s:r.status,j:await r.json().catch(()=>null)}}
  assert.equal((await q('/konta',{nazwa:'Ola',haslo:'krotkie'})).s,400)
  assert.equal((await q('/konta',{nazwa:' ',haslo:'dostatecznie dlugie'})).s,400)
  const HASLO='Żółta łódź 2027',a=(await q('/konta',{nazwa:'Ola',haslo:HASLO})).j
  assert.match(a.kod,/^([a-z2-9]{4}-){4}[a-z2-9]{4}$/)
  assert.equal((await q('/konta',{nazwa:'ola',haslo:HASLO})).s,409,'dwie osoby o tej samej nazwie łatwo pomylić')
  // Kliknięcia naraz nie założą trzeciego konta.
  const naraz=await Promise.all(['Jan','Ewa','Kaz'].map(nazwa=>q('/konta',{nazwa,haslo:HASLO})))
  assert.deepEqual(naraz.map(x=>x.s).sort(),[200,409,409])
  const surowe=readFileSync(plik,'utf8')
  for(const tajne of [HASLO,a.kod,a.kod.replaceAll('-','')])assert.ok(!surowe.includes(tajne),'w pliku kont leży tajemnica')
  const lista=(await q('/konta',null,{metoda:'GET'})).j
  assert.deepEqual([lista.konta.map(k=>Object.keys(k).sort().join()),lista.miejsca],[['id,login,nazwa','id,login,nazwa'],0],'ekran wyboru zna tylko imiona')
  const zaloguj=haslo=>q('/token?grant_type=password',{email:a.login,password:haslo})
  assert.equal((await zaloguj(HASLO)).s,200)
  assert.equal((await zaloguj(HASLO.normalize('NFD'))).s,200,'polskie litery zapisane inaczej to to samo hasło')
  for(let i=0;i<5;i++)assert.equal((await zaloguj('zle haslo '+i)).s,400)
  assert.equal((await zaloguj(HASLO)).s,429)
  teraz+=31000
  const s=(await zaloguj(HASLO)).j
  // Otwarta strona nie wystarczy do zmiany hasła.
  assert.equal((await q('/user',{obecne:'nie to haslo',password:'nowe haslo 123'},{metoda:'PUT',zeton:s.access_token})).s,403)
  const drugie=(await zaloguj(HASLO)).j
  assert.equal((await q('/user',{obecne:HASLO,password:'nowe haslo 123'},{metoda:'PUT',zeton:s.access_token})).s,200)
  assert.equal((await q('/user',null,{metoda:'GET',zeton:drugie.access_token})).s,403,'pozostałe sesje padają')
  assert.equal((await q('/user',null,{metoda:'GET',zeton:s.access_token})).s,200)
  const r=await q('/odzyskaj',{konto:a.id,kod:a.kod.toUpperCase().replaceAll('-',' '),haslo:'odzyskane haslo'})
  assert.equal(r.s,200)
  assert.equal((await q('/odzyskaj',{konto:a.id,kod:a.kod,haslo:'odzyskane haslo 2'})).s,403,'zużyty kod')
  assert.equal((await q('/user',null,{metoda:'GET',zeton:s.access_token})).s,403)
  assert.equal((await zaloguj('odzyskane haslo')).s,200)
  // Nowy kod wydany przy komputerze działa po ponownym starcie, a właściciel widzi ślad.
  await w.zamknij()
  const k=await noweOdzyskanie(plik,a.id,{zegar:()=>teraz}),w2=wydawcaPrywatny(plik,{zegar:()=>teraz}),adres2=await w2.start();t.po(()=>w2.zamknij())
  const r2=await fetch(adres2+'/odzyskaj',{method:'POST',headers:{apikey:w2.kluczPubliczny},body:JSON.stringify({konto:a.id,kod:k.kod,haslo:'trzecie haslo 3'})})
  assert.equal(r2.status,200)
  assert.ok(czytajKonta(plik).konta.find(x=>x.id===a.id).zdarzenia.some(z=>z.co==='kod-wydany-przy-komputerze'))
  // Przerwany zapis: poprzedni plik wciąż otwiera konta. Zepsute oba zatrzymują start zdaniem dla człowieka.
  writeFileSync(plik,'{"format":"bi')
  assert.equal(czytajKonta(plik).konta.length,2)
  writeFileSync(plik+'.poprzedni','')
  assert.throws(()=>czytajKonta(plik),/uszkodzony. Przywróć dane z kopii/)
})

test('konta: obca strona i obca nazwa komputera nie rozmawiają z logowaniem, a kod z telefonu działa raz',async t=>{
  const d=miejsce(t),teraz=Date.parse('2027-01-01T10:00:00Z'),w=wydawcaPrywatny(join(d,'k.json'),{zegar:()=>teraz,dozwolone:o=>o==='http://127.0.0.1:5'}),adres=await w.start();t.po(()=>w.zamknij())
  const port=new URL(adres).port,surowo=naglowki=>new Promise((ok,nie)=>http.get({host:'127.0.0.1',port,path:'/auth/v1/konta',headers:{apikey:w.kluczPubliczny,...naglowki}},r=>{r.resume();ok(r.statusCode)}).on('error',nie))
  assert.equal(await surowo({}),200)
  assert.equal(await surowo({host:'zly.example.test:'+port}),421,'DNS rebinding')
  assert.equal(await surowo({origin:'https://zly.example.test'}),403)
  assert.equal(await surowo({origin:'http://127.0.0.1:5'}),200)
  const q=async(s,tresc,z)=>(await fetch(adres+s,{method:'POST',headers:{apikey:w.kluczPubliczny,...(z?{authorization:'Bearer '+z}:{})},body:JSON.stringify(tresc)})).json()
  const k=await q('/konta',{nazwa:'Ola',haslo:'dlugie haslo 1'}),z=(await q('/token?grant_type=password',{email:k.login,password:'dlugie haslo 1'})).access_token,f=await q('/factors',{factor_type:'totp',friendly_name:'T'},z)
  const potwierdz=async(kod,zeton)=>{const c=await q('/factors/'+f.id+'/challenge',{},zeton);return q('/factors/'+f.id+'/verify',{challenge_id:c.id,code:kod},zeton)}
  assert.equal((await potwierdz('000000',z)).error_code,'mfa_verification_failed')
  const KOD=totp(f.totp.secret,teraz)
  assert.ok((await potwierdz(KOD,z)).access_token)
  const z2=(await q('/token?grant_type=password',{email:k.login,password:'dlugie haslo 1'})).access_token
  assert.equal((await potwierdz(KOD,z2)).error_code,'mfa_verification_failed','podejrzany kod nie wpuści drugiej osoby')
  // Żeton podpisany przez kogoś innego albo z wymienionym algorytmem jest niczyj.
  const [h,t2,p]=z.split('.'),falsz=Buffer.from(JSON.stringify({alg:'none'})).toString('base64url')
  for(const zly of [falsz+'.'+t2+'.',h+'.'+t2+'.'+p.slice(0,-4)+'AAAA'])assert.equal((await fetch(adres+'/user',{headers:{apikey:w.kluczPubliczny,authorization:'Bearer '+zly}})).status,403)
})

test('kod QR: macierz zgodna z odczytem niezależnego czytnika (OpenCV 5.0, 01.01.2027)',()=>{
  const skrot=x=>createHash('sha256').update(JSON.stringify(macierzQr(x))).digest('hex').slice(0,16)
  assert.deepEqual(['a','x'.repeat(200),'otpauth://totp/BiegaMy:Filip?secret=ABCDEFGHIJKLMNOPQRSTUVWXYZ234567&issuer=BiegaMy'].map(skrot),['a91c7118cfcf951c','c3c9b539c309d070','6fbf466477a263ae'])
  assert.throws(()=>macierzQr('x'.repeat(300)),/Za długi/)
})

test('dwie osoby: osobne dane, trener tylko za zgodą, wszystko po ponownym starcie i z kopii',async t=>{
  const s=await domowy(t),f=await s.osoba().zaloz('Marek','sosnowy las 77'),k=await s.osoba().zaloz('Julia','biały brzeg 12'),T=s.zegar()
  assert.notEqual(f.id,k.id)
  await wpis(f,T-DZIEN,5000,1500);await wpis(k,T-2*DZIEN,7000,2500)
  assert.deepEqual([(await treningi(f)).map(w=>w.metry),(await treningi(k)).map(w=>w.metry)],[[5000],[7000]])
  // Każde polecenie z cudzym numerem odpada, a zawodnik nie zostaje trenerem sam z siebie.
  for(const typ of ['treningi','tydzienPlanu','teczka','analiza'])assert.ok([400,403].includes((await f.surowo(typ,{cel:k.id,...(typ==='teczka'?{rodzaj:'sprzet'}:{})})).s),typ)
  assert.equal((await f.v1('wejscie',{typ:'wejdz',zeton:f.tozsamosc,org:'dom',rola:'trener'})).s,403)
  assert.equal((await f.v1('wejscie',{typ:'domOdpowiedz',zeton:f.tozsamosc,od:k.id,tak:true})).s,404,'bez prośby nie ma relacji')
  assert.equal((await k.v1('wejscie',{typ:'domPopros',zeton:k.tozsamosc,kogo:k.id})).s,404)
  // Lista domowników: same imiona i numery, tylko z własną sesją. Prośbę widzi wyłącznie ten, do kogo jest.
  assert.equal((await f.v1('wejscie',{typ:'dom',zeton:'x'.repeat(43)})).s,401)
  assert.deepEqual(await f.dom({typ:'dom'}),{osoby:[{konto:k.id,nazwa:'Julia'}],trener:null,prosisz:[],prosza:[],prowadzisz:[]})
  await k.dom({typ:'domPopros',kogo:f.id})
  assert.deepEqual((await f.dom({typ:'dom'})).prosza.map(o=>o.nazwa),['Julia'])
  await f.dom({typ:'domOdpowiedz',od:k.id,tak:true})
  assert.equal((await f.v1('wejscie',{typ:'wejdz',zeton:f.tozsamosc,org:'dom',rola:'trener'})).s,403,'rola trenera czeka na kod z telefonu')
  await f.telefon();s.minelo(31000);await f.wejdz(false,'trener')
  assert.equal((await f.surowo('treningi',{cel:k.id})).s,403,'relacja bez zgody niczego nie odsłania')
  const zgoda=async(typ,zakresy)=>{const r=await k.gen({typ,odbiorca:f.id,zakresy,klucz:typ+zakresy+s.zegar()});assert.equal(r.s,200,JSON.stringify(r.j));await k.rola('zawodnik');await f.rola('trener')}
  await zgoda('udziel',['treningi'])
  assert.deepEqual((await treningi(f,k.id)).map(w=>w.metry),[],'bieg sprzed zgody zostaje u zawodniczki')
  s.minelo(3600000);await k.wejdz();s.minelo(31000);await f.wejdz(false,'trener')
  await wpis(k,s.zegar()-2800000,8000,2700,(await k.ok('porownaj')).wersja)
  assert.deepEqual((await treningi(f,k.id)).map(w=>w.metry),[8000])
  await zgoda('cofnij',['treningi'])
  assert.equal((await f.surowo('treningi',{cel:k.id})).s,403)
  assert.deepEqual((await treningi(k)).map(w=>w.metry).sort(),[7000,8000],'własna historia zostaje')
  const kopia=s.s.kopia('proba');assert.ok(kopia)
  await s.stop();await s.wstan()
  assert.equal((await k.v1('wejscie',{typ:'ja',zeton:k.tozsamosc})).s,401,'po zatrzymaniu trzeba się zalogować')
  const k2=Object.assign(s.osoba(),{login:k.login,haslo:k.haslo,nazwa:'Julia'});await k2.wejdz()
  assert.deepEqual((await treningi(k2)).map(w=>w.metry).sort(),[7000,8000])
  assert.ok(sprawdzKopie(kopia.katalog,{klucz:Buffer.from(kluczKopii(s.dom),'hex')}).ok)
  // Usunięcie konta: dane znikają z baz, kopii i pliku kont, a miejsce wraca.
  const dowod=await k2.zeton(),u=await k2.v1('wejscie',{typ:'usunKonto',zeton:k2.tozsamosc,konto:k2.id,dostawca:'biegamy',dowod,potwierdzenie:'USUŃ KONTO',klucz:'u'})
  assert.deepEqual([u.s,u.j],[200,{usuniete:true,gotowe:true}])
  assert.equal((await k2.konto('/user',{metoda:'DELETE',tresc:{obecne:k.haslo},zeton:dowod})).s,204)
  await s.s.oczyszczone()
  const pliki=x=>readdirSync(x,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>join(e.parentPath,e.name))
  for(const p of pliki(s.dom))assert.ok(!readFileSync(p).includes('Julia'),p)
  assert.equal((await k2.konto('/konta',{metoda:'GET'})).j.miejsca,1)
})

test('90 dni: dwie osoby, trener, restarty, zmiana czasu, kopie i cofnięta zgoda, a każdy ekran zgadza się z zeszytem próby',{timeout:600000},async t=>{
  const s=await domowy(t,{start:Date.parse('2027-01-04T17:00:00Z')}),f=await s.osoba().zaloz('Marek','sosnowy las 77'),k=await s.osoba().zaloz('Julia','biały brzeg 12')
  const zeszyt={f:[],k:[]},plan=[],widoczne=[];let zgoda=false,wersjaPlanu=0
  await k.dom({typ:'domPopros',kogo:f.id});await f.dom({typ:'domOdpowiedz',od:k.id,tak:true});await f.telefon()
  const jako=async(o,rola)=>{s.minelo(31000);return o.wejdz(false,rola)}
  const zmiana=async(typ,zakresy)=>{const r=await k.gen({typ,odbiorca:f.id,zakresy,klucz:typ+s.zegar()});assert.equal(r.s,200);zgoda=typ==='udziel'}
  for(let n=0;n<90;n++){
    // Dzień kalendarzowy w Polsce, także w nocy zmiany czasu 28.03.
    const d=new Date(Date.parse('2027-01-04T12:00:00Z')+n*DZIEN).toISOString().slice(0,10),rano=Date.parse(d+'T05:30:00Z')
    s.na(Date.parse(d+'T17:00:00Z'))
    if(n%10===9){await s.stop();await s.wstan()}
    if(n%30===29)assert.ok(s.s.kopia('proba'))
    await jako(k,'zawodnik')
    if(n===1||n===50)await zmiana('udziel',['plan','treningi'])
    if(n===40)await zmiana('cofnij',['plan','treningi'])
    if([1,40,50].includes(n))await k.rola('zawodnik')
    if(n%7===0&&zgoda){
      await jako(f,'trener')
      const w=await f.ok('zlecBieg',{cel:k.id,id:null,wersja:wersjaPlanu,data:d,typ:'Spokojny bieg',metry:6000});wersjaPlanu++;plan.push(w.id)
    }
    for(const [o,l,co] of [[f,zeszyt.f,2],[k,zeszyt.k,3]])if(n%co!==1||n%7===0){
      await jako(o,'zawodnik')
      const metry=4000+(n*137)%6000,czas=Math.round(metry*.33)
      await wpis(o,rano,metry,czas,(await o.ok('porownaj')).wersja);l.push({d,metry})
      if(o===k&&zgoda)widoczne.push(metry)
    }
    if(n===60){f.haslo='nowe haslo marka';const z=await Object.assign({...f},{haslo:'sosnowy las 77'}).konto('/token?grant_type=password',{tresc:{email:f.login,password:'sosnowy las 77'}}),c=z.j;assert.equal(z.s,200);assert.equal((await f.konto('/user',{metoda:'PUT',tresc:{obecne:'sosnowy las 77',password:f.haslo},zeton:c.access_token})).s,200)}
  }
  const suma=l=>l.reduce((a,w)=>a+w.metry,0)
  for(const [o,l] of [[f,zeszyt.f],[k,zeszyt.k]]){
    await jako(o,'zawodnik')
    const r=await o.ok('raportTreningow',{od:'2027-01-04',do:'2027-04-03'})
    assert.deepEqual([r.grupy.bieg.ile,r.grupy.bieg.metry],[l.length,suma(l)],o.nazwa)
    const marzec=l.filter(w=>w.d.startsWith('2027-03')),m=await o.ok('raportTreningow',{od:'2027-03-01',do:'2027-03-31'})
    assert.deepEqual([m.grupy.bieg.ile,m.grupy.bieg.metry],[marzec.length,suma(marzec)],o.nazwa+', miesiąc ze zmianą czasu')
  }
  await jako(f,'trener')
  const t2=await f.ok('raportTreningow',{cel:k.id,od:'2027-01-04',do:'2027-04-03'})
  const odPowrotu=zeszyt.k.filter(w=>w.d>=new Date(Date.parse('2027-01-04T12:00:00Z')+50*DZIEN).toISOString().slice(0,10))
  // Po cofnięciu i ponownej zgodzie trener widzi zapisy od tej zgody. Dawniejszych nie.
  assert.deepEqual([t2.grupy.bieg.ile,t2.grupy.bieg.metry],[odPowrotu.length,suma(odPowrotu)])
  assert.ok(plan.length>8)
  const g=s.s.g.sprawdz();assert.ok(g.ok)
  const kopie=spisKopii(uklad(s.dom).kopie);assert.ok(kopie.length>=3&&kopie.every(x=>sprawdzKopie(x.katalog,{klucz:Buffer.from(kluczKopii(s.dom),'hex')}).ok),String(kopie.length))
  t.diagnostic(JSON.stringify({biegi:zeszyt.f.length+zeszyt.k.length,plan:plan.length,kopie:kopie.length,zdarzenia:g.nr??s.s.g.stan().nr}))
})
