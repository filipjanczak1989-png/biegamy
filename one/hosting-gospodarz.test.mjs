import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {generateKeyPairSync,randomBytes} from 'node:crypto'
import http from 'node:http'
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {wydawcaProbny,totp,nowySekret} from './convergence/wydawca-probny.mjs'
import {okrazenia,zlecenie,plik,zatwierdzenie} from './convergence/fit-probny.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {gospodarz,BETA_DOZWOLONA} from './hosting/gospodarz.mjs'
import {trybFit} from './hosting/decyzje.mjs'
import {bezNowychUwag,biezace,cofnij,wdroz} from './hosting/wydania.mjs'
import {oPowrocie} from './hosting/vps/obsluga.mjs'
import {czytajRejestr,plikiW,sprawdzKopie,spisKopii,zapiszRejestr} from './hosting/kopie.mjs'
import {nadzor} from './hosting/nadzor.mjs'
import {dopisz,dzien,glowa,odcisk,pusty} from './hosting/usuniecia.mjs'

const kod=k=>e=>e.kod===k
const katalogi=t=>{
  const dir=mkdtempSync(join(tmpdir(),'hosting-')),kolejno=[]
  // Sprzątamy od końca, a katalog na samym końcu: na Windows otwartej bazy nie da się usunąć.
  t.after(async()=>{for(const f of kolejno.reverse())await f();rmSync(dir,{recursive:true,force:true})})
  t.after=f=>void kolejno.push(f)
  return {dir,bazy:join(dir,'bazy'),kopie:join(dir,'kopie')}
}
const osoby=[{email:'ania@example.test',haslo:'haslo-ani-1',nazwa:'Ania Znikająca',rola:'zawodnik'},{email:'wiola@example.test',haslo:'haslo-wioli-2',nazwa:'Wiola',rola:'trener',totp:nowySekret()}]
async function dowod(w,adres,o){
  const zapytaj=async(sciezka,tresc,z)=>(await fetch(adres+sciezka,{method:'POST',headers:{apikey:w.kluczPubliczny,'content-type':'application/json',...(z?{authorization:'Bearer '+z}:{})},body:JSON.stringify(tresc)})).json()
  const s=await zapytaj('/token?grant_type=password',{email:o.email,password:o.haslo})
  if(!o.totp)return s.access_token
  const [f]=s.user.factors,c=await zapytaj('/factors/'+f.id+'/challenge',{},s.access_token)
  return (await zapytaj('/factors/'+f.id+'/verify',{challenge_id:c.id,code:totp(o.totp,Date.now())},s.access_token)).access_token
}
const wejscie=async(port,q)=>{
  const adres='http://127.0.0.1:'+port,r=await fetch(adres+'/v1',{method:'POST',headers:{origin:adres,'content-type':'application/json'},body:JSON.stringify({typ:'wejscie',q})})
  return {s:r.status,j:await r.json().catch(()=>null)}
}

test('gospodarz: tryb docelowy bez dróg laboratoryjnych, usunięcie konta sprząta też kopie, zdrowie bez danych osób',{skip:process.platform==='win32'&&'próba zabiera serwerowi katalog baz w trakcie pracy, a serwer stoi tylko na Linuksie'},async t=>{
  const {bazy,kopie}=katalogi(t),w=wydawcaProbny(osoby),adres=await w.start(),dziennik=[]
  t.after(()=>w.zamknij())
  const kluczKopii=randomBytes(32).toString('hex'),klucz=Buffer.from(kluczKopii,'hex')
  const opcje={tryb:'proba',katalog:bazy,kopie,kluczKopii,logowanie:{wydawca:adres,klucz:w.kluczPubliczny},commit:'a'.repeat(40),pisz:x=>dziennik.push(x)}
  let u=await gospodarz(opcje)
  t.after(()=>u.stop())
  const d=(await wejscie(u.port,{typ:'dostawcy'})).j
  assert.deepEqual([d.laboratorium,d.dostawcy],[false,[{nazwa:'biegamy',laboratoryjny:false,publiczne:{wydawca:adres,klucz:w.kluczPubliczny}}]])
  const demo=await fetch('http://127.0.0.1:'+u.port+'/v1',{method:'POST',headers:{origin:'http://127.0.0.1:'+u.port,'content-type':'application/json'},body:JSON.stringify({typ:'demo',q:{konto:'demo'}})})
  assert.equal(demo.status,403)
  const [ania]=osoby,nowa=(await wejscie(u.port,{typ:'zarejestruj',dostawca:'biegamy',dowod:await dowod(w,adres,ania),nazwa:'Ania Znikająca'})).j
  assert.match(nowa.konto,/^k[a-z2-9]{12}$/)
  assert.ok(u.kopia())
  const stan=async(sciezka,naglowki={})=>{const r=await fetch('http://127.0.0.1:'+u.zdrowie+sciezka,{headers:naglowki});return [r.status,await r.text()]}
  assert.deepEqual(await stan('/zdrowie'),[200,'{"stan":"ok"}'])
  const [s200,szczegoly]=await stan('/szczegoly')
  assert.equal(s200,200)
  assert.equal(JSON.parse(szczegoly).commit,'a'.repeat(40))
  assert.equal((await stan('/szczegoly',{'x-forwarded-for':'203.0.113.5'}))[0],404,'szczegóły nie wychodzą przez pośrednika')
  assert.equal((await stan('/inne'))[0],404)
  const usuniete=await wejscie(u.port,{typ:'usunKonto',zeton:nowa.zeton,konto:nowa.konto,dostawca:'biegamy',dowod:await dowod(w,adres,ania),potwierdzenie:'USUŃ KONTO',klucz:'u'})
  assert.deepEqual([usuniete.s,usuniete.j],[200,{usuniete:true,gotowe:true}])
  assert.equal((await stan('/zdrowie'))[0],503,'kopie czekają na czyszczenie, nadzór to widzi')
  await u.oczyszczone()
  assert.equal((await stan('/zdrowie'))[0],200)
  for(const k of spisKopii(kopie)){
    assert.ok(sprawdzKopie(k.katalog,{klucz}).ok,'oczyszczona kopia ma podpis serwera')
    for(const f of readdirSync(k.katalog))assert.ok(!readFileSync(join(k.katalog,f)).includes('Ania'),k.nazwa+'/'+f)
  }
  const wszystko=JSON.stringify(dziennik)
  for(const co of ['Ania',ania.email,ania.haslo,nowa.konto,nowa.zeton])assert.ok(!wszystko.includes(co),'dziennik usługi: '+co)
  assert.ok(['start','kopia-gotowa','konto-usuniete','kopie-oczyszczone'].every(co=>dziennik.some(x=>x.co===co)))
  // Wniosek złożony poza One: operator wykonuje polecenie w innym procesie, a serwer pracuje dalej.
  const druga=(await wejscie(u.port,{typ:'zarejestruj',dostawca:'biegamy',dowod:await dowod(w,adres,ania),nazwa:'Ania Znikająca'})).j
  const polecenie=(...a)=>spawnSync(process.execPath,['--no-warnings',join(import.meta.dirname,'hosting','polecenie.mjs'),...a],{encoding:'utf8',env:{...process.env,TZ:'Europe/Warsaw',BIEGAMY_ONE_KLUCZ_KOPII:kluczKopii}})
  assert.equal(polecenie('usun',bazy,druga.konto,'decyzja-uzytkownika').status,1,'operator nie podszywa się pod decyzję osoby')
  assert.equal(polecenie('usun',bazy,druga.konto,'decyzja-operatora').status,0)
  assert.equal((await wejscie(u.port,{typ:'ja',zeton:druga.zeton})).s,401,'dostęp znika od razu')
  u.odswiez()
  await u.oczyszczone()
  assert.equal(u.sprawdz().zalegleUsuniecia,0)
  assert.ok(!Object.values(plikiW(bazy)).some(p=>readFileSync(p).includes('Ania')))
  // Osoba usunęła konto w BiegaMy.run, więc do One już nie wejdzie. Obsługa zna tylko jej identyfikator stamtąd.
  const z=await dowod(w,adres,ania),uuid=JSON.parse(Buffer.from(z.split('.')[1],'base64url')).sub
  const trzecia=(await wejscie(u.port,{typ:'zarejestruj',dostawca:'biegamy',dowod:z,nazwa:'Ania Znikająca'})).j
  assert.match(polecenie('usun',bazy,'11111111-2222-4333-8444-555555555555','konto-macierzyste').stderr,/nie ma profilu One/)
  assert.equal(polecenie('usun',bazy,uuid.toUpperCase(),'konto-macierzyste').status,0)
  assert.equal((await wejscie(u.port,{typ:'ja',zeton:trzecia.zeton})).s,401)
  u.odswiez()
  await u.oczyszczone()
  assert.ok(!Object.values(plikiW(bazy)).some(p=>readFileSync(p).includes('Ania')))
  const wiola=(await wejscie(u.port,{typ:'zarejestruj',dostawca:'biegamy',dowod:await dowod(w,adres,osoby[1]),nazwa:'Wiola'})).j
  assert.equal(polecenie('operator',bazy,wiola.konto).status,0)
  assert.match(polecenie('operator',bazy,wiola.konto).stderr,/Operator już jest/)
  assert.match(polecenie('usun',bazy,wiola.konto,'decyzja-operatora').stderr,/Ostatni operator/)
  assert.equal(polecenie('cos').status,2)
  // Odtworzenie poleceniem: ze świadkiem bazy są gotowe, bez niego lądują w kwarantannie, której serwer nie otworzy.
  const ostatnia=spisKopii(kopie).at(-1).katalog,swiadek=JSON.parse(polecenie('swiadek',kopie).stdout),nowe=bazy+'-nowe',noweKopie=kopie+'-nowe'
  assert.match(swiadek,/^3:[0-9a-f]{64}$/)
  assert.match(polecenie('odtworz',ostatnia,nowe,kopie,noweKopie,'nie wiem').stderr,/liczba:skrót/)
  assert.equal(polecenie('odtworz',ostatnia,nowe,kopie,noweKopie).status,2,'świadek jest obowiązkowy')
  assert.equal(JSON.parse(polecenie('odtworz',ostatnia,nowe,kopie,noweKopie,swiadek).stdout).kwarantanna,false)
  assert.equal(JSON.parse(polecenie('swiadek',noweKopie).stdout),swiadek,'rejestr przeniesiony na nowy serwer')
  // Pierwotne bazy przepadły i nikt nie zna świadka: bazy lądują w kwarantannie, a świadek ją kończy.
  const bezSwiadka=bazy+'-bez',odlaczone=join(kopie+'-dysk','kopia')
  cpSync(ostatnia,odlaczone,{recursive:true})
  renameSync(bazy,bazy+'-utracone')
  assert.equal(JSON.parse(polecenie('odtworz',odlaczone,bezSwiadka,noweKopie,noweKopie,'bez-swiadka').stdout).kwarantanna,true)
  assert.deepEqual(readdirSync(bezSwiadka),['kwarantanna'])
  assert.match(polecenie('zwolnij',bezSwiadka,noweKopie,'bez-swiadka').stderr,/oświadczenie/)
  assert.equal(JSON.parse(polecenie('zwolnij',bezSwiadka,noweKopie,swiadek).stdout).podstawa,'świadek')
  renameSync(bazy+'-utracone',bazy)
  const puste=kopie+'-puste'
  assert.match(polecenie('odtworz',ostatnia,nowe+'3',puste,puste,swiadek).stderr,/Brak rejestru/)
  // Ten sam serwer ma starszy rejestr niż druga lokalizacja: przyjmuje nowszy. Wykluczającego się nie przyjmie.
  const starsze=kopie+'-starsze',obce=kopie+'-obce'
  assert.deepEqual(JSON.parse(polecenie('przygotuj',nowe+'4',starsze).stdout),{ponowioneUsuniecia:0,swiadek:'0:'+'0'.repeat(64)})
  assert.equal(JSON.parse(polecenie('odtworz',ostatnia,nowe+'4',kopie,starsze,swiadek).stdout).kwarantanna,false)
  assert.equal(JSON.parse(polecenie('swiadek',starsze).stdout),swiadek)
  zapiszRejestr(obce,[{konto:'kobcyobcyobc2',czas:Date.now()}],{klucz})
  assert.match(polecenie('odtworz',ostatnia,nowe+'5',kopie,obce,swiadek).stderr,/wyklucza się/)
  assert.ok(!existsSync(nowe+'5'))
  assert.match(polecenie('przygotuj',nowe+'4',kopie+'-bez-rejestru').stderr,/nie ma rejestru usunięć/,'bazy z kontami nie dostaną nowego, pustego rejestru')
  // Restart: te same dane, świeża kopia nie jest robiona bez potrzeby.
  const kopii=spisKopii(kopie).length
  await u.stop()
  u=await gospodarz(opcje)
  assert.equal(spisKopii(kopie).length,kopii)
  assert.equal(u.g.usuniecia((await import('./genesis/genesis.mjs')).SYSTEM).length,3)
  // Kopia za stara albo nieaktualne klucze: nadzór przestaje mówić "ok".
  const stary=await gospodarz({...opcje,katalog:bazy+'2',kopie:kopie+'2',progi:{kopia:-1}})
  assert.deepEqual([stary.sprawdz().stan,stary.sprawdz().uwagi],['uwaga',['kopia zapasowa jest za stara']])
  await stary.stop()
})

test('cofnięta zgoda na dane o zdrowiu przy pracującym serwerze: najpierw wpis poza bazami, potem czyste bazy i kopie, a dziennik usługi milczy o tym, kogo i czego dotyczy',async t=>{
  const {bazy,kopie}=katalogi(t),w=wydawcaProbny(osoby),adres=await w.start(),dziennik=[]
  t.after(()=>w.zamknij())
  const kluczKopii=randomBytes(32).toString('hex'),klucz=Buffer.from(kluczKopii,'hex')
  const opcje={tryb:'proba',zDokumentami:true,katalog:bazy,kopie,kluczKopii,logowanie:{wydawca:adres,klucz:w.kluczPubliczny},pisz:x=>dziennik.push(x)}
  let u=await gospodarz(opcje)
  t.after(()=>u.stop())
  const {regulamin}=(await wejscie(u.port,{typ:'dostawcy'})).j,wiola=(await wejscie(u.port,{typ:'zarejestruj',dostawca:'biegamy',dowod:await dowod(w,adres,osoby[1]),nazwa:'Wiola',regulamin})).j
  const ania=(await wejscie(u.port,{typ:'zarejestruj',dostawca:'biegamy',dowod:await dowod(w,adres,osoby[0]),nazwa:'Ania',regulamin})).j
  u.g.utworzOrganizacje(SYSTEM,{id:'las',nazwa:'Las',wlasciciel:wiola.konto})
  u.g.nadajRole(SYSTEM,{org:'las',konto:ania.konto,rola:'zawodnik'})
  const v1=async(typ,q,sesja)=>{
    const o='http://127.0.0.1:'+u.port,pytaj=async tresc=>{const r=await fetch(o+'/v1',{method:'POST',headers:{origin:o,'content-type':'application/json'},body:JSON.stringify(tresc)});return {s:r.status,j:await r.json().catch(()=>null)}}
    return pytaj({typ,q,sesja,rewizja:(await pytaj({typ:'kontekst',q:{},sesja})).j.rewizja})
  }
  const wejdz=async()=>(await wejscie(u.port,{typ:'wejdz',zeton:ania.zeton,org:'las',rola:'zawodnik'})).j.sesja,data=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
  const produkt=async()=>v1('kuchnia',{title:'TAJNY-PRODUKT',kcal:100,bialko:10,tluszcz:5,wegle:20,data,wersja:0},await wejdz())
  assert.equal((await produkt()).s,428)
  const {kategorie}=(await wejscie(u.port,{typ:'zdrowie',zeton:ania.zeton})).j,{kategoria,wersja}=kategorie.find(k=>k.kategoria==='zywienie')
  assert.equal((await wejscie(u.port,{typ:'udzielZdrowie',zeton:ania.zeton,kategoria,wersja,klucz:'z'})).s,200)
  assert.equal((await produkt()).s,200)
  assert.ok(u.kopia())
  const maja=co=>[...Object.values(plikiW(bazy)),...spisKopii(kopie).flatMap(k=>Object.values(plikiW(k.katalog)))].filter(p=>readFileSync(p).includes(co)).length,stan=()=>fetch('http://127.0.0.1:'+u.zdrowie+'/zdrowie').then(r=>r.status)
  assert.equal(maja('TAJNY-PRODUKT'),2)
  const r=await wejscie(u.port,{typ:'cofnijZdrowie',zeton:ania.zeton,kategoria,klucz:'c'})
  assert.deepEqual([r.s,r.j,czytajRejestr(kopie,{klucz}).map(x=>x.odcisk)],[200,{gotowe:true},[odcisk(ania.konto+'/zywienie/1',klucz)]])
  assert.equal(await stan(),503,'kopie czekają na czyszczenie, nadzór to widzi')
  await u.oczyszczone()
  assert.deepEqual([await stan(),maja('TAJNY-PRODUKT'),u.sprawdz().zalegleUsuniecia],[200,0,0])
  assert.ok(spisKopii(kopie).every(k=>sprawdzKopie(k.katalog,{klucz}).ok))
  // Osoba nie może się zalogować i pisze do obsługi. Polecenie działa z innego procesu i tylko w stronę cofnięcia.
  const {wersja:odczucia}=kategorie.find(k=>k.kategoria==='odczucia'),polecenie=(...a)=>spawnSync(process.execPath,['--no-warnings',join(import.meta.dirname,'hosting','polecenie.mjs'),'cofnij-zgode',bazy,...a],{encoding:'utf8',env:{...process.env,TZ:'Europe/Warsaw',BIEGAMY_ONE_KLUCZ_KOPII:kluczKopii}})
  assert.equal((await wejscie(u.port,{typ:'udzielZdrowie',zeton:ania.zeton,kategoria:'odczucia',wersja:odczucia})).s,200)
  assert.match(polecenie(ania.konto,'plan').stderr,/Podaj rodzaj danych: tetno, odczucia, zywienie/)
  assert.match(polecenie('kniematakiego2','odczucia').stderr,/Nie ma takiego konta/)
  assert.equal(polecenie(ania.konto,'odczucia').status,0)
  assert.match(polecenie(ania.konto,'odczucia').stderr,/już cofnięta/)
  // TEST-12: kopia przez chwilę nie do odczytania. Dziennik podaje powód, a druga próba kończy czyszczenie bez czekania na następną okazję.
  const [{katalog}]=spisKopii(kopie),manifest=readdirSync(katalog).find(n=>n.endsWith('.json')),nieudane=()=>dziennik.find(x=>x.co==='kopie-oczyszczone'&&x.bledy)
  renameSync(join(katalog,manifest),join(bazy,'odlozony'))
  u.odswiez()
  for(let i=0;i<200&&!nieudane();i++)await new Promise(r=>setTimeout(r,50))
  renameSync(join(bazy,'odlozony'),join(katalog,manifest))
  assert.ok(nieudane().powod&&nieudane().proba===1)
  await u.oczyszczone()
  assert.deepEqual([await stan(),u.sprawdz().uwagi],[200,[]],'gdy nadzór ma uwagi, próba mówi jakie')
  assert.deepEqual([u.g.zdrowie(ania.konto).odczucia.stan,u.sprawdz().zalegleUsuniecia,czytajRejestr(kopie,{klucz}).length],['cofnieta',0,2])
  const opis=JSON.stringify(dziennik)
  assert.ok(dziennik.some(x=>x.co==='dane-o-zdrowiu-usuniete')&&!dziennik.some(x=>x.co==='konto-usuniete'))
  for(const co of ['Ania',ania.konto,'zywienie','ywienie','TAJNY'])assert.ok(!opis.includes(co),'dziennik usługi: '+co)
  await u.stop()
  u=await gospodarz(opcje)
  assert.ok(!dziennik.some(x=>x.co==='usuniecia-ponowione'),'po restarcie nie ma czego ponawiać')
  assert.deepEqual([u.g.zdrowie(ania.konto).zywienie.stan,czytajRejestr(kopie,{klucz}).length],['cofnieta',2])
})

test('zamknięta Beta: samo konto BiegaMy.run nie wystarcza, zaproszenia wydaje obsługa przy pracującym serwerze',async t=>{
  const {bazy,kopie}=katalogi(t),w=wydawcaProbny(osoby),adres=await w.start(),dziennik=[]
  t.after(()=>w.zamknij())
  const opcje={tryb:'proba',katalog:bazy,kopie,logowanie:{wydawca:adres,klucz:w.kluczPubliczny},miejsca:2,pisz:x=>dziennik.push(x)}
  let u=await gospodarz(opcje)
  t.after(()=>u.stop())
  assert.equal((await wejscie(u.port,{typ:'dostawcy'})).j.zaproszenia,true,'strona wie, że ma zapytać o kod')
  const polecenie=(...a)=>{const r=spawnSync(process.execPath,['--no-warnings',join(import.meta.dirname,'hosting','polecenie.mjs'),...a],{encoding:'utf8',env:{...process.env,TZ:'Europe/Warsaw'}});return {kod:r.status,w:r.status?r.stderr.trim():JSON.parse(r.stdout)}}
  const [ania,wiola]=osoby,zaloz=async(osoba,q)=>wejscie(u.port,{typ:'zarejestruj',dostawca:'biegamy',dowod:await dowod(w,adres,osoba),nazwa:'Osoba',...q})
  assert.equal((await zaloz(ania,{})).s,403)
  assert.equal((await zaloz(ania,{kod:'aaaa-bbbb-cccc-dddd'})).s,403)
  // Trzech zaproszeń na dwa miejsca nie ma, i nie powstaje wtedy żadne.
  assert.deepEqual(polecenie('zapros',bazy,'3','2'),{kod:1,w:'Wolnych miejsc: 2. Zajęte: 0, zaproszenia w drodze: 0'})
  for(const zle of ['0','-1','100','dwa'])assert.equal(polecenie('zapros',bazy,zle,'2').kod,1)
  assert.match(polecenie('zapros',bazy,'21','500').w,/Wolnych miejsc: 20/,'granicy z decyzji dyrektora nie podniesie argument')
  const {kody:[a,b]}=polecenie('zapros',bazy,'2','2').w
  assert.deepEqual(polecenie('zaproszenia',bazy).w,{zajete:0,czekaja:2})
  const pierwsza=await zaloz(ania,{kod:a.toUpperCase()})
  assert.equal(pierwsza.s,200)
  assert.equal((await zaloz(wiola,{kod:a})).s,403,'kod działa raz')
  // Restart niczego nie otwiera, a wejście istniejącego konta nie wymaga kodu.
  await u.stop()
  u=await gospodarz(opcje)
  const zaloguj=async osoba=>wejscie(u.port,{typ:'zaloguj',dostawca:'biegamy',dowod:await dowod(w,adres,osoba)})
  assert.deepEqual([(await zaloguj(ania)).j.konto,(await zaloz(wiola,{})).s],[pierwsza.j.konto,403])
  assert.equal(polecenie('cofnij-zaproszenie',bazy,b).kod,0)
  assert.equal((await zaloz(wiola,{kod:b})).s,403,'cofnięte')
  const druga=await zaloz(wiola,{kod:polecenie('zapros',bazy,'1','2').w.kody[0]})
  assert.equal(druga.s,200)
  assert.equal(polecenie('zapros',bazy,'1','2').kod,1,'komplet')
  // Operator nie zajmuje miejsca testera.
  assert.equal(polecenie('operator',bazy,druga.j.konto).kod,0)
  assert.equal(polecenie('zapros',bazy,'1','2').kod,0)
  for(const x of [a,b])for(const p of Object.values(plikiW(bazy)))assert.ok(!readFileSync(p).includes(x)&&!readFileSync(p).includes(x.replaceAll('-','')))
  assert.ok(!JSON.stringify(dziennik).includes(a))
})

test('poza laboratorium nie ma zmyślonych biegów ani ekranów, które mówią o danych testowych',async t=>{
  const {bazy,kopie}=katalogi(t),w=wydawcaProbny(osoby),adres=await w.start(),[ania,wiola]=osoby
  t.after(()=>w.zamknij())
  const opcje={tryb:'proba',katalog:bazy,kopie,logowanie:{wydawca:adres,klucz:w.kluczPubliczny},pisz(){}}
  async function sprawdz(u,nowe,nazwa){
    const host='http://127.0.0.1:'+u.port
    const osoba=async(typ,o)=>(await wejscie(u.port,{typ,dostawca:'biegamy',dowod:await dowod(w,adres,o),...(typ==='zarejestruj'?{nazwa:o.nazwa}:{})})).j
    const a=await osoba(nowe?'zarejestruj':'zaloguj',ania)
    if(nowe){
      const b=await osoba('zarejestruj',wiola)
      for(const q of [{typ:'zaloz',id:'las',nazwa:'Las',rodzaj:'studio',klucz:'o'},{typ:'polecenie',org:'las',rola:'wlasciciel',q:{typ:'zapros',konto:a.konto,rola:'zawodnik',klucz:'z'}}])
        assert.equal((await wejscie(u.port,{...q,zeton:b.zeton})).s,200,q.typ)
      assert.equal((await wejscie(u.port,{typ:'odpowiedz',zeton:a.zeton,org:'las',rola:'zawodnik',tak:true,klucz:'z'})).s,200)
    }
    const {sesja}=(await wejscie(u.port,{typ:'wejdz',zeton:a.zeton,org:'las',rola:'zawodnik'})).j
    const post=async(typ,q={},rewizja=0)=>{const r=await fetch(host+'/v1',{method:'POST',headers:{origin:host,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})});return {s:r.status,j:await r.json().catch(()=>null)}}
    const {rewizja}=(await post('kontekst')).j,strona=await (await fetch(host+'/')).text()
    // Instalacja na telefonie tylko poza laboratorium: manifest, ikona i odnośnik na obu stronach.
    const konto=await (await fetch(host+'/genesis')).text(),pwa=await Promise.all(['/aplikacja.webmanifest','/ikona-512.png'].map(async x=>{const r=await fetch(host+x);return (r.headers.get('content-type')??'brak').split(';')[0]+' '+r.status}))
    assert.deepEqual([pwa,strona.includes('rel="manifest"'),konto.includes('rel="manifest"')],nazwa?[['application/manifest+json 200','image/png 200'],true,true]:[['brak 403','brak 403'],false,false])
    // Rozmowa z Wiesławem istnieje tylko w laboratorium (moduly.mjs). Serwer jej nie zna, nawet gdy strona wygląda jak próba.
    assert.deepEqual([strona.includes('data-czeslaw'),[400,403,404,503].includes((await post('czeslawStart',{miejsce:'ogolne'},rewizja)).s)],[false,true])
    return [(await post('importuj',{},rewizja)).s,(await post('porownaj',{},rewizja)).j.wpisy.length,...['data-beta','<span>Zamknięta Beta</span>','Dane testowe','Panel testowy','<a href="/genesis#konto">Moje konto</a></header>'].map(x=>strona.includes(x))]
  }
  let u=await gospodarz({...opcje,beta:'Zamknięta Beta'})
  assert.deepEqual(await sprawdz(u,true,'Beta').finally(()=>u.stop()),[403,0,true,true,false,false,true])
  u=await gospodarz(opcje)
  assert.deepEqual(await sprawdz(u,false).finally(()=>u.stop()),[200,1,false,false,true,true,true])
})

test('operator przy pracującym serwerze: dopuszczenie do FIT, zawieszenie konta i drugi operator',async t=>{
  const {bazy,kopie}=katalogi(t),w=wydawcaProbny(osoby),adres=await w.start(),[ania,wiola]=osoby
  t.after(()=>w.zamknij())
  const opcje={tryb:'proba',katalog:bazy,kopie,logowanie:{wydawca:adres,klucz:w.kluczPubliczny},pisz(){}}
  const polecenie=(...a)=>{const r=spawnSync(process.execPath,['--no-warnings',join(import.meta.dirname,'hosting','polecenie.mjs'),...a],{encoding:'utf8',env:{...process.env,TZ:'Europe/Warsaw'}});return {kod:r.status,blad:r.stderr.trim(),w:r.status?null:JSON.parse(r.stdout)}}
  let u=await gospodarz(opcje)
  t.after(()=>u.stop())
  const ok=async q=>{const r=await wejscie(u.port,q);assert.equal(r.s,200,JSON.stringify(q)+' → '+r.s);return r.j}
  const osoba=async(typ,o)=>ok({typ,dostawca:'biegamy',dowod:await dowod(w,adres,o),...(typ==='zarejestruj'?{nazwa:o.nazwa}:{})})
  let a=await osoba('zarejestruj',ania),b=await osoba('zarejestruj',wiola)
  const jako=(z,org,rola)=>ok({typ:'wejdz',zeton:z.zeton,org,rola}).then(x=>x.sesja)
  async function post(sesja,typ,q={}){
    const host='http://127.0.0.1:'+u.port,wyslij=async(typ,q,rewizja)=>{const r=await fetch(host+'/v1',{method:'POST',headers:{origin:host,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})});return {s:r.status,j:await r.json().catch(()=>null)}}
    return wyslij(typ,q,(await wyslij('kontekst',{})).j?.rewizja)
  }
  await ok({typ:'zaloz',zeton:b.zeton,id:'las',nazwa:'Las',rodzaj:'trener',klucz:'o'})
  const wl=q=>ok({typ:'polecenie',zeton:b.zeton,org:'las',rola:'wlasciciel',q})
  await wl({typ:'zapros',konto:a.konto,rola:'zawodnik',klucz:'z'})
  await ok({typ:'odpowiedz',zeton:a.zeton,org:'las',rola:'zawodnik',tak:true,klucz:'z'})
  await wl({typ:'polacz',zawodnik:a.konto,trener:b.konto,klucz:'p'})
  let zaw=await jako(a,'las','zawodnik')
  assert.equal((await post(zaw,'genesis',{typ:'udziel',odbiorca:b.konto,zakresy:['plan','treningi'],klucz:'u'})).s,200)
  assert.equal((await post(await jako(b,'las','trener'),'zlecBieg',zlecenie(a.konto,'2026-03-03'))).s,200)
  assert.equal((await post(zaw,'importFit',plik(okrazenia(Date.parse('2026-03-03T08:00:00Z'))))).s,200)
  const [wpis]=(await post(zaw,'rejestrFit')).j.wpisy
  const zatwierdz=async klucz=>(await post(zaw,'heritage',zatwierdzenie(wpis,klucz))).s,dziennik=async()=>(await post(zaw,'porownaj')).j.wpisy.map(x=>x.metry)
  // Organizacja jest widoczna dla operatora i niedopuszczona. Bez jego decyzji nikt niczego nie zatwierdzi. Zamkniętej nie ma na liście.
  await ok({typ:'zaloz',zeton:b.zeton,id:'stara',nazwa:'Stara',rodzaj:'studio',klucz:'s'})
  await ok({typ:'polecenie',zeton:b.zeton,org:'stara',rola:'wlasciciel',q:{typ:'zamknijOrganizacje',klucz:'koniec'}})
  const lista=()=>polecenie('organizacje',bazy).w
  assert.deepEqual(lista(),[{id:'las',nazwa:'Las',osoby:2,fit:null}])
  assert.deepEqual([await zatwierdz('f1'),await dziennik()],[403,[]])
  for(const [args,tresc] of [[['beta','las','test'],/osobnej decyzji dyrektora/],[['inne','las','test'],/test albo beta/],[['test','brak','test'],/Nie znaleziono organizacji/]]){
    const r=polecenie('dopusc-fit',bazy,...args)
    assert.equal(r.kod,1,args.join())
    assert.match(r.blad,tresc)
  }
  assert.deepEqual([lista()[0].fit,await zatwierdz('f1')],[null,403],'odmowy niczego nie otworzyły')
  assert.equal(polecenie('dopusc-fit',bazy,'test','las','pierwsza organizacja').kod,0)
  assert.match(polecenie('dopusc-fit',bazy,'test','las','drugi raz').blad,/już dopuszczona/)
  // Ta sama zgoda w środowisku z prawdziwymi osobami niczego nie otwiera.
  await u.stop()
  u=await gospodarz({...opcje,fit:trybFit('beta')})
  a=await osoba('zaloguj',ania)
  zaw=await jako(a,'las','zawodnik')
  assert.deepEqual([trybFit('beta'),trybFit('test'),trybFit('proba'),lista()[0].fit,await zatwierdz('f1')],['rzeczywisty','syntetyczny','syntetyczny','syntetyczny',403])
  await u.stop()
  u=await gospodarz(opcje)
  a=await osoba('zaloguj',ania)
  zaw=await jako(a,'las','zawodnik')
  assert.deepEqual([await zatwierdz('f1'),await dziennik()],[200,[12000]])
  assert.equal(polecenie('cofnij-fit',bazy,'las','koniec próby').kod,0)
  assert.match(polecenie('cofnij-fit',bazy,'las','koniec próby').blad,/nie jest dopuszczona/)
  assert.deepEqual([await zatwierdz('f1'),await dziennik(),lista()[0].fit],[403,[12000],null],'cofnięcie zostawia historię')
  // Zawieszenie zamyka obie sesje od razu, a niczego nie usuwa.
  assert.equal(polecenie('zawies',bazy,a.konto,'zgubiony telefon').kod,0)
  assert.match(polecenie('zawies',bazy,a.konto,'drugi raz').blad,/aktywnego konta/)
  assert.deepEqual([(await wejscie(u.port,{typ:'ja',zeton:a.zeton})).s,(await post(zaw,'wlasne')).s,(await wejscie(u.port,{typ:'zaloguj',dostawca:'biegamy',dowod:await dowod(w,adres,ania)})).s],[401,401,401])
  assert.equal(polecenie('przywroc',bazy,a.konto).kod,0)
  assert.match(polecenie('przywroc',bazy,a.konto).blad,/zawieszonego konta/)
  a=await osoba('zaloguj',ania)
  zaw=await jako(a,'las','zawodnik')
  assert.deepEqual(await dziennik(),[12000])
  assert.equal(polecenie('operator',bazy,b.konto).kod,0)
  assert.match(polecenie('operator',bazy,a.konto).blad,/Operator już jest/)
  assert.equal(polecenie('operator',bazy,a.konto,'kolejny').kod,0)
  assert.match(polecenie('operator',bazy,a.konto,'kolejny').blad,/już operatorem/)
  assert.match(polecenie('operator',bazy,'knieznanekonto','kolejny').blad,/aktywnego konta/)
})

test('inny program czyta bazy przy pracującym serwerze: zapis czeka na niego i zostaje po restarcie',async t=>{
  const {bazy,kopie}=katalogi(t),w=wydawcaProbny(osoby),adres=await w.start(),[ania,wiola]=osoby
  t.after(()=>w.zamknij())
  const opcje={tryb:'proba',katalog:bazy,kopie,logowanie:{wydawca:adres,klucz:w.kluczPubliczny},pisz(){}}
  let u=await gospodarz(opcje)
  t.after(()=>u.stop())
  const ok=async q=>{const r=await wejscie(u.port,q);assert.equal(r.s,200,q.typ+' → '+r.s);return r.j}
  const osoba=async(typ,o)=>ok({typ,dostawca:'biegamy',dowod:await dowod(w,adres,o),...(typ==='zarejestruj'?{nazwa:o.nazwa}:{})})
  const a=await osoba('zarejestruj',ania),b=await osoba('zarejestruj',wiola)
  await ok({typ:'zaloz',zeton:b.zeton,id:'las',nazwa:'Las',rodzaj:'studio',klucz:'o'})
  await ok({typ:'polecenie',zeton:b.zeton,org:'las',rola:'wlasciciel',q:{typ:'zapros',konto:a.konto,rola:'zawodnik',klucz:'z'}})
  await ok({typ:'odpowiedz',zeton:a.zeton,org:'las',rola:'zawodnik',tak:true,klucz:'z'})
  async function zawodnik(z){
    const {sesja}=await ok({typ:'wejdz',zeton:z.zeton,org:'las',rola:'zawodnik'}),host='http://127.0.0.1:'+u.port
    const wyslij=async(typ,q,rewizja)=>{const r=await fetch(host+'/v1',{method:'POST',headers:{origin:host,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})});return {s:r.status,j:await r.json().catch(()=>null)}}
    const {rewizja}=(await wyslij('kontekst',{})).j
    return (typ,q={})=>wyslij(typ,q,rewizja)
  }
  // Osobny proces trzyma odczyt pliku, tak jak ręczna kopia albo podgląd bazy. Kończy, gdy zapis już na niego czeka.
  async function czytelnik(plik,ms){
    const p=spawn(process.execPath,['--no-warnings','-e',`const d=new (require('node:sqlite').DatabaseSync)(${JSON.stringify(plik)},{readOnly:true});d.exec('BEGIN');d.prepare('SELECT count(*) FROM sqlite_master').get();console.log('czyta');setTimeout(()=>{d.exec('COMMIT');d.close()},${ms})`],{stdio:['ignore','pipe','inherit']})
    const koniec=once(p,'exit')
    await once(p.stdout,'data')
    return {trwa:()=>p.exitCode===null,koniec}
  }
  const z=await zawodnik(a),pliki=plikiW(bazy),profil={typ:'profil',nazwa:'Ania z lasu',widok:'publiczny',klucz:'profil'}
  const {data}=(await z('dzien')).j
  const porcja={pora:0,gramy:150,bialko:6,tluszcz:8,wegle:26,kcal:200,klucz:'a'.repeat(32),data}
  for(const [plik,typ,q] of [['heritage','heritage',profil],['klub','porcja',porcja]]){
    const c=await czytelnik(pliki[plik],600),od=Date.now()
    assert.equal((await z(typ,q)).s,200,'zapis w pliku '+plik)
    assert.ok(Date.now()-od>200,'zapis w pliku '+plik+' naprawdę czekał')
    await c.koniec
  }
  await u.stop()
  u=await gospodarz(opcje)
  const po=await zawodnik(await osoba('zaloguj',ania))
  assert.ok((await po('heritage',{typ:'strona'})).j.osoby.some(x=>x.nazwa==='Ania z lasu'))
  assert.equal((await po('porcja',porcja)).j.powtorzenie,true)
})

test('gospodarz nie startuje poza uzgodnionymi warunkami',async t=>{
  const {bazy,kopie}=katalogi(t),pisz=()=>{},w=wydawcaProbny(osoby),adres=await w.start()
  t.after(()=>w.zamknij())
  const opcje={tryb:'proba',katalog:bazy,kopie,logowanie:{wydawca:adres},pisz}
  assert.equal(BETA_DOZWOLONA,false,'otwarcie Bety wymaga osobnej zgody i osobnego commita')
  await assert.rejects(gospodarz({...opcje,tryb:'beta',logowanie:{wydawca:'https://logowanie.example.test/auth/v1'}}),e=>e.kod===503&&e.message==='Tryb beta czeka na zgodę dyrektora')
  await assert.rejects(gospodarz({...opcje,tryb:'demo'}),kod(503))
  await assert.rejects(gospodarz({...opcje,wylaczone:['wrold']}),e=>e.kod===503&&/Nieznany moduł w konfiguracji: wrold/.test(e.message))
  await assert.rejects(gospodarz({...opcje,logowanie:{wydawca:'https://logowanie.example.test/auth/v1'}}),kod(503),'próba nie łączy się z niczym poza tym komputerem')
  // Wydawca ze wspólnym sekretem albo bez kluczy: serwer nie udaje, że logowanie działa.
  for(const klucze of [{keys:[]},{keys:[{kty:'oct',alg:'HS256',kid:'h',k:'AAAA'}]},{keys:[{...generateKeyPairSync('ec',{namedCurve:'P-256'}).privateKey.export({format:'jwk'}),alg:'ES256',kid:'p'}]}]){
    const zly=http.createServer((req,res)=>res.end(JSON.stringify(klucze))).listen(0,'127.0.0.1')
    await once(zly,'listening')
    await assert.rejects(gospodarz({...opcje,logowanie:{wydawca:'http://127.0.0.1:'+zly.address().port+'/auth/v1',sprawdzanie:'klucz'}}),kod(503))
    zly.close()
  }
  // Pytanie do wydawcy wymaga klucza publikowalnego i żywego wydawcy.
  for(const logowanie of [{wydawca:adres},{wydawca:adres,klucz:'inny-klucz'},{wydawca:adres,klucz:'sb_secret_wklejony'},{wydawca:adres,klucz:w.kluczPubliczny,sprawdzanie:'ufaj'},
    {wydawca:'http://127.0.0.1:1/auth/v1',klucz:w.kluczPubliczny}])await assert.rejects(gospodarz({...opcje,logowanie}),kod(503),JSON.stringify(logowanie))
  assert.ok(!existsSync(join(bazy,'genesis.sqlite')),'odmowa startu nie zostawia pustych baz')
  // Środowisko testowe: osobny projekt, nigdy produkcyjny, z kluczem kopii i drugą lokalizacją.
  const proj=ref=>({wydawca:'https://'+ref+'.supabase.co/auth/v1',klucz:'sb_publishable_x'}),test=o=>gospodarz({...opcje,tryb:'test',kluczKopii:'0'.repeat(64),lustro:join(bazy,'stan.json'),...o})
  for(const ref of ['afqojgkaveykxbltxzwm','AFQOJGKAVEYKXBLTXZWM'])await assert.rejects(test({logowanie:proj(ref)}),e=>/produkcyjnym/.test(e.message))
  for(const [brak,re] of [[{kluczKopii:null},/druga lokalizacja/],[{lustro:null},/druga lokalizacja/],[{kluczKopii:'krótki'},/64 znaki/],[{miejsca:null},/od 1 do 20 miejsc/],[{miejsca:21},/od 1 do 20 miejsc/],[{miejsca:0},/od 1 do 20 miejsc/]])
    await assert.rejects(test({logowanie:proj('abcdefghijklmnopqrst'),...brak}),e=>e.kod===503&&re.test(e.message))
  await assert.rejects(test({logowanie:{wydawca:adres,klucz:w.kluczPubliczny}}),kod(503),'poza laboratorium tylko https')
  await assert.rejects(test({logowanie:proj('abcdefghijklmnopqrst'),beta:null}),e=>/Zmyślone biegi/.test(e.message))
  await assert.rejects(gospodarz({...opcje,kluczKopii:'krótki',logowanie:{wydawca:adres,klucz:w.kluczPubliczny}}),e=>e.kod===503&&/64 znaki/.test(e.message))
})

test('strony bez konta: adres, treść spoza wydania i wyszukiwarki ustawia serwer, a brak treści nie zatrzymuje One',async t=>{
  const {dir,bazy,kopie}=katalogi(t),w=wydawcaProbny(osoby),adres=await w.start(),dziennik=[],tresc=join(dir,'tresci')
  t.after(()=>w.zamknij())
  const opcje={tryb:'proba',katalog:bazy,kopie,domena:'one.example.test',logowanie:{wydawca:adres,klucz:w.kluczPubliczny},pisz:x=>dziennik.push(x)}
  await assert.rejects(gospodarz({...opcje,strona:{indeksuj:true}}),e=>e.kod===503&&/tylko do Bety/.test(e.message))
  mkdirSync(tresc)
  writeFileSync(join(tresc,'kontakt.json'),readFileSync(join(import.meta.dirname,'tresci/kontakt.json'),'utf8').replace(/"naglowek": "[^"]*"/,'"naglowek": "Treść z serwera"'))
  let u=await gospodarz({...opcje,strona:{tresc}})
  t.after(()=>u.stop())
  const strona=async a=>{const r=await fetch('http://127.0.0.1:'+u.port+a);return [r.status,await r.text()]}
  const [kontakt,witaj,roboty,mapa]=[await strona('/kontakt'),await strona('/witaj'),await strona('/robots.txt'),await strona('/sitemap.xml')]
  assert.match(kontakt[1],/<h1>Treść z serwera<\/h1>/)
  assert.match(kontakt[1],/https:\/\/one\.example\.test\/kontakt/,'adres serwisu bierze się z domeny')
  assert.equal(witaj[0],200,'strona, której nie ma w katalogu, zostaje z wydania')
  assert.deepEqual([/noindex/.test(kontakt[1]),roboty[1],mapa[0]===200],[true,'User-agent: *\nDisallow: /\n',false],'poza Betą strony są zamknięte dla wyszukiwarek')
  await u.stop()
  u=await gospodarz({...opcje,strona:{tresc:join(dir,'nie-ma')}})
  assert.doesNotMatch((await strona('/kontakt'))[1],/Treść z serwera/)
  assert.equal(dziennik.filter(x=>x.co==='tresc-stron').length,1)
})

test('otwarty zamek Bety nie wystarcza: potrzebne są jeszcze zatwierdzone dokumenty, a poza próbą tylko Linux',t=>{
  const {bazy,kopie}=katalogi(t)
  // Osobny proces, w którym zamek jest otwarty tylko w pamięci. Plik w repozytorium pozostaje zamknięty.
  const probuj=(tryb,system='linux')=>spawnSync(process.execPath,['--no-warnings','--input-type=module','-e',`import {registerHooks} from 'node:module'
registerHooks({load(adres,kontekst,dalej){const w=dalej(adres,kontekst);return adres.endsWith('/hosting/decyzje.mjs')?{...w,source:String(w.source).replace('BETA_DOZWOLONA=false','BETA_DOZWOLONA=true')}:w}})
Object.defineProperty(process,'platform',{value:'${system}'})
const {gospodarz,BETA_DOZWOLONA}=await import(${JSON.stringify(pathToFileURL(join(import.meta.dirname,'hosting/gospodarz.mjs')).href)})
await gospodarz({tryb:'${tryb}',katalog:${JSON.stringify(bazy)},kopie:${JSON.stringify(kopie)},kluczKopii:'0'.repeat(64),lustro:'/brak/stan.json',logowanie:{wydawca:'https://abcdefghijklmnopqrst.supabase.co/auth/v1',klucz:'sb_publishable_x'}}).catch(e=>console.log(BETA_DOZWOLONA,e.kod,e.message))`],{encoding:'utf8'}).stdout
  assert.match(probuj('beta'),/^true 503 Beta czeka na zatwierdzony regulamin, politykę prywatności i zgody na dane o zdrowiu\. Miejsc do uzupełnienia: \d+\n$/)
  assert.equal(probuj('test','win32'),'true 503 Poza próbą i trybem prywatnym One działa tylko na Linuksie\n')
  assert.equal(BETA_DOZWOLONA,false)
})

// Instalator używa plików z hosting/vps/systemd, a zestaw Astry Cloud czyta hosting/biegamy-one.service. Zabezpieczenia mają być te same.
test('pliki systemd: jedna usługa, te same zabezpieczenia, a poza One nikt nie dostaje jego uprawnień',()=>{
  const czytaj=n=>readFileSync(join(import.meta.dirname,'hosting',n),'utf8').split('\n').filter(l=>/^[A-Z]\w+=/.test(l))
  const wzor=/^(User|Group|WorkingDirectory|Environment|ExecStart|StateDirectory|Restart|RestartSec|Wants|After|StartLimitIntervalSec|Description|ProtectProc|InaccessiblePaths)=/
  const jeden=czytaj('biegamy-one.service'),szablon=czytaj('vps/systemd/biegamy-one@.service'),bez=l=>l.filter(x=>!wzor.test(x)).sort()
  assert.deepEqual(bez(jeden),bez(szablon))
  assert.ok(bez(szablon).length>=25,'lista zabezpieczeń')
  for(const l of ['NoNewPrivileges=yes','CapabilityBoundingSet=','ProtectSystem=strict','UMask=0077','SystemCallFilter=~@privileged @resources'])assert.ok(szablon.includes(l),l)
  assert.ok(szablon.some(l=>l.startsWith('InaccessiblePaths=')&&l.includes('lustro-ssh')),'usługa nie widzi klucza do drugiej lokalizacji')
  // Druga lokalizacja działa jako root tylko z nazwy: czyta cudze pliki, a pisze wyłącznie u siebie.
  for(const n of ['biegamy-one-lustro@.service','biegamy-one-potwierdzenie@.service']){
    const l=czytaj('vps/systemd/'+n)
    for(const x of ['NoNewPrivileges=yes','CapabilityBoundingSet=CAP_DAC_READ_SEARCH','ProtectSystem=strict','PrivateTmp=yes','SystemCallArchitectures=native'])assert.ok(l.includes(x),n+' '+x)
  }
})

test('zegar serwera cofnięty przed początek rejestru: usunięcie czeka, zamiast po cichu wypaść z rejestru',async t=>{
  const {bazy,kopie}=katalogi(t),w=wydawcaProbny(osoby),adres=await w.start(),D=86400000,start=Date.now(),czas={ms:start}
  t.after(()=>w.zamknij())
  const u=await gospodarz({tryb:'proba',katalog:bazy,kopie,logowanie:{wydawca:adres,klucz:w.kluczPubliczny},zegar:()=>czas.ms,pisz(){}})
  t.after(()=>u.stop())
  for(const id of ['pierwsza','druga','trzecia'])u.g.utworzKonto(SYSTEM,{id,nazwa:'Osoba '+id})
  const usun=konto=>{u.g.usunKonto(SYSTEM,{konto,powod:'decyzja-operatora'});u.odswiez()},wpisy=()=>czytajRejestr(kopie).map(x=>x.odcisk)
  usun('pierwsza')
  assert.deepEqual(wpisy(),[odcisk('pierwsza')])
  // Zegar skacze o sto dni do przodu, rejestr skraca się po terminie, a potem zegar wraca.
  czas.ms=start+100*D
  assert.ok(u.kopia())
  assert.deepEqual(wpisy(),[])
  czas.ms=start+D
  usun('druga')
  assert.ok(!readFileSync(join(bazy,'genesis.sqlite')).includes('Osoba druga'),'dane znikają od razu')
  assert.deepEqual([wpisy(),u.sprawdz().uwagi.filter(x=>/usunięcie/.test(x)).length,u.kopia()],[[],1,null],'bez rejestru usunięcie nie jest skończone, a kopia nie powstaje')
  czas.ms=start+100*D
  u.odswiez()
  assert.deepEqual([wpisy(),czytajRejestr(kopie)[0].dzien],[[odcisk('druga')],dzien(czas.ms)])
  assert.ok(u.kopia())
  await u.oczyszczone()
  assert.deepEqual(u.sprawdz().uwagi.filter(x=>/usunięcie/.test(x)),[])
})

test('nadzór mówi wprost, gdy serwer nie umie przerabiać zdjęć',async t=>{
  const {bazy,kopie}=katalogi(t),w=wydawcaProbny(osoby),adres=await w.start(),PATH=process.env.PATH
  t.after(()=>w.zamknij())
  const u=await gospodarz({tryb:'proba',katalog:bazy,kopie,logowanie:{wydawca:adres,klucz:w.kluczPubliczny},coKopia:300,pisz(){}})
  t.after(()=>{process.env.PATH=PATH;return u.stop()})
  const uwaga=async jest=>{for(let i=0;i<100&&u.sprawdz().uwagi.some(x=>/python3-pil/.test(x))!==jest;i++)await new Promise(r=>setTimeout(r,100));return u.sprawdz().uwagi.some(x=>/python3-pil/.test(x))===jest}
  process.env.PATH='/nie/ma'
  assert.ok(await uwaga(true))
  process.env.PATH=PATH
  assert.ok(await uwaga(false),'po doinstalowaniu uwaga znika sama')
})

test('nadzór: druga lokalizacja i świadek usunięć mają swoje terminy',t=>{
  const {dir}=katalogi(t),H=3600000,czas={ms:1e12},stan={lustro:null,lista:pusty(),zapisano:1e12}
  const n=nadzor({zegar:()=>czas.ms,commit:'x',katalog:dir,kopie:()=>({ostatnia:czas.ms,wynik:'ok',nieoczyszczone:0}),zalegle:()=>0,klucze:()=>({kluczy:1,udane:czas.ms}),dziennik:()=>1,
    lustro:()=>stan.lustro,rejestr:()=>stan,progi:{opoznienie:1e9,miejsce:0}})
  t.after(()=>n.zamknij())
  const uwagi=()=>n.sprawdz().uwagi,pelne=()=>{stan.lustro={swiadek:{...glowa(stan.lista),czas:czas.ms},kopie:{czas:czas.ms,ile:1}}}
  const usun=konto=>{stan.lista=dopisz(stan.lista,[{konto,czas:czas.ms}]);stan.zapisano=czas.ms}
  assert.deepEqual(uwagi(),[],'zaraz po starcie')
  czas.ms+=H
  assert.deepEqual(uwagi(),['druga lokalizacja albo świadek usunięć jeszcze nie działa'])
  pelne()
  assert.deepEqual(uwagi(),[])
  usun('kaaaaaaaaaaaa')
  assert.deepEqual(uwagi(),[],'świadek ma pół godziny')
  czas.ms+=H
  assert.deepEqual(uwagi(),['świadek nie potwierdził ostatnich usunięć kont'])
  assert.ok(!JSON.stringify(n.sprawdz()).includes('kaaaaaaaaaaaa'))
  pelne()
  assert.deepEqual(uwagi(),[])
  czas.ms+=27*H
  assert.deepEqual(uwagi(),['druga lokalizacja jest nieaktualna'])
  pelne()
  stan.lista=dopisz(pusty(),[{konto:'kbbbbbbbbbbbb',czas:czas.ms}])
  assert.deepEqual(uwagi(),['świadek zna usunięcia, których nie ma w rejestrze'])
})

// Wydania próbne to cienkie katalogi, które uruchamiają prawdziwego gospodarza z tego repozytorium.
const tylkoSerwer=process.platform==='win32'&&'wydania przełącza dowiązanie, a to działa tylko na serwerze z Linuksem'
const A='a'.repeat(40),B='b'.repeat(40),C='c'.repeat(40),D='d'.repeat(40)
const sqlite=(plik,zmiana)=>`{const {DatabaseSync}=await import('node:sqlite');const db=new DatabaseSync(k.katalog+'/${plik}.sqlite');db.exec(${JSON.stringify(zmiana)});db.close()}`
async function hosting(t){
  const {dir,bazy,kopie}=katalogi(t),w=wydawcaProbny(osoby),adres=await w.start()
  t.after(()=>w.zamknij())
  const modul=pathToFileURL(join(import.meta.dirname,'hosting','gospodarz.mjs')).href
  const wydanie=(sha,przed='',po='')=>{
    const d=join(dir,'wydania',sha)
    mkdirSync(d,{recursive:true})
    writeFileSync(join(d,'start.mjs'),`import {gospodarz} from ${JSON.stringify(modul)}
const k=JSON.parse(process.argv[2])
${przed}
const u=await gospodarz({...k,commit:${JSON.stringify(sha)},pisz(){}})
${po}
console.log(JSON.stringify({port:u.port,zdrowie:u.zdrowie}))
process.once('SIGTERM',()=>u.stop().then(()=>process.exit(0)))
process.on('message',()=>process.send(u.kopia('na-zadanie')))`)
  }
  const uruchom=async(plik,katalog,cel)=>{
    const p=spawn(process.execPath,['--no-warnings',plik,JSON.stringify({tryb:'proba',katalog,kopie:cel,logowanie:{wydawca:adres,klucz:w.kluczPubliczny}})],{stdio:['ignore','pipe','ignore','ipc']})
    const start=await Promise.race([once(p.stdout,'data').then(([x])=>JSON.parse(x)),once(p,'exit').then(()=>null)])
    return {p,start}
  }
  let zywa=null
  const usluga={
    async start(){zywa=await uruchom(join(dir,'biezace','start.mjs'),bazy,kopie)},
    async stop(){if(zywa?.p.exitCode===null){const k=once(zywa.p,'exit');zywa.p.kill('SIGTERM');await k}zywa=null},
    async stan(){return zywa?.start?(await fetch('http://127.0.0.1:'+zywa.start.zdrowie+'/szczegoly')).json():null},
    async kopia(){const w=once(zywa.p,'message');zywa.p.send('kopia');return (await w)[0]}
  }
  t.after(()=>usluga.stop())
  async function probaNaKopii(sha,katalog,dotad){
    const x=await uruchom(join(dir,'wydania',sha,'start.mjs'),katalog,join(katalog,'kopie'))
    if(!x.start)return false
    const s=await (await fetch('http://127.0.0.1:'+x.start.zdrowie+'/szczegoly')).json(),k=once(x.p,'exit')
    x.p.kill('SIGTERM')
    await k
    return s.commit===sha&&bezNowychUwag(s,dotad)
  }
  const o={baza:dir,bazy,kopie,usluga,probaNaKopii,limit:4000}
  const nazwa=()=>{const db=new DatabaseSync(plikiW(bazy).genesis,{readOnly:true});try{return db.prepare("SELECT nazwa FROM g_konta").all().map(x=>x.nazwa)}finally{db.close()}}
  const zaloz=async()=>(await wejscie(zywa.start.port,{typ:'zarejestruj',dostawca:'biegamy',dowod:await dowod(w,adres,osoby[1]),nazwa:'Wiola'})).s
  return {dir,bazy,kopie,wydanie,usluga,o,nazwa,zaloz,stan:()=>usluga.stan()}
}
test('aktualizacja: próba na kopii, kopia przed zmianą, wycofanie samym przełączeniem kodu',{skip:tylkoSerwer},async t=>{
  const h=await hosting(t)
  h.wydanie(A)
  h.wydanie(B)
  // C psuje się już na kopii danych. D przechodzi próbę, a nie działa na właściwym miejscu.
  h.wydanie(C,"throw Error('zepsute wydanie')")
  h.wydanie(D,`if(!k.katalog.includes('.proba-')){const {DatabaseSync}=await import('node:sqlite');const db=new DatabaseSync(k.katalog+'/genesis.sqlite');db.exec('PRAGMA user_version=99');db.close()}`)
  assert.equal((await wdroz({...h.o,sha:A})).wynik,'wdrozone')
  assert.equal(await h.zaloz(),200)
  const w=await wdroz({...h.o,sha:B})
  assert.deepEqual([w.wynik,biezace(h.dir),(await h.stan())?.commit,h.nazwa()],['wdrozone',B,B,['Wiola']])
  assert.ok(sprawdzKopie(join(h.kopie,w.kopia)).ok)
  await assert.rejects(wdroz({...h.o,sha:B}),kod(409))
  await assert.rejects(wdroz({...h.o,sha:'e'.repeat(40)}),kod(404))
  await assert.rejects(wdroz({...h.o,sha:'../x'}),kod(404))
  // Zepsute wydanie nie dotyka działającej usługi.
  const przed=(await h.stan()).od
  assert.deepEqual(await wdroz({...h.o,sha:C}),{wynik:'odrzucone',dziala:B,powod:'nowe wydanie nie uruchomiło się na kopii danych'})
  assert.equal((await h.stan()).od,przed,'usługa nie była nawet zatrzymana')
  assert.ok(!readdirSync(h.kopie).some(n=>n.startsWith('.proba-')),'kopia próbna nie zostaje na dysku')
  // Kopia zrobiona przez inne wydanie nie służy do cofnięcia do tego.
  await assert.rejects(cofnij({...h.o,sha:C,kopia:join(h.kopie,w.kopia)}),kod(409))
  // Świadome cofnięcie bez zmiany wersji baz: dane zostają, zmienia się tylko kod.
  const c=await cofnij({...h.o,sha:A,kopia:join(h.kopie,w.kopia)})
  assert.deepEqual([c.wynik,c.bazy,(await h.stan())?.commit,h.nazwa()],['cofniete','bez zmian',A,['Wiola']])
  // Awaria po zmianie wersji bazy: automatyczne wycofanie razem z danymi, a nowsze bazy są odłożone.
  const d=await wdroz({...h.o,sha:D})
  assert.deepEqual([d.wynik,d.dziala,d.bazy.zmienione,biezace(h.dir),(await h.stan())?.commit,h.nazwa()],['wycofane',A,['genesis'],A,A,['Wiola']])
  assert.ok(existsSync(join(h.kopie,d.bazy.odlozone,'genesis.sqlite'))&&d.bazy.brakZapisowOd>0)
  assert.deepEqual((await h.stan()).stan,'ok')
})

test('powrót po zmianie budowy baz: najpierw pytanie o zapisy i próba starego wydania, dopiero potem zatrzymanie',{skip:tylkoSerwer},async t=>{
  const h=await hosting(t),wersja=()=>{const db=new DatabaseSync(plikiW(h.bazy).serie,{readOnly:true});try{return db.prepare('PRAGMA user_version').get().user_version}finally{db.close()}}
  h.wydanie(A)
  // B działa i zmienia wersję jednej z baz. A takiej już nie otworzy.
  h.wydanie(B,'',sqlite('serie','PRAGMA user_version=77'))
  assert.equal((await wdroz({...h.o,sha:A})).wynik,'wdrozone')
  const w=await wdroz({...h.o,sha:B}),kopia=join(h.kopie,w.kopia),przed=wersja()
  assert.equal(await h.zaloz(),200)
  assert.deepEqual([w.wynik,przed,h.nazwa()],['wdrozone',77,['Wiola']])
  const {od}=await h.stan(),pytanie=await cofnij({...h.o,sha:A,kopia})
  assert.deepEqual([pytanie.wynik,pytanie.dziala,pytanie.zmienione,pytanie.daneZ],['zgoda',B,['serie'],sprawdzKopie(kopia).manifest.czas])
  assert.match(oPowrocie(pytanie),/Późniejsze zapisy znikną z aplikacji[\s\S]*Nic się jeszcze nie zmieniło[\s\S]*z-danymi/)
  // Zgoda jest, ale stare wydanie nie wstaje na swojej kopii: B pracuje dalej, nikt nie zauważa przerwy.
  h.wydanie(A,"throw Error('uszkodzone na dysku')")
  assert.deepEqual(await cofnij({...h.o,sha:A,kopia,zDanymi:true}),{wynik:'odrzucone',dziala:B,powod:'poprzednie wydanie nie uruchomiło się na kopii danych'})
  assert.deepEqual([(await h.stan()).od,wersja(),h.nazwa()],[od,77,['Wiola']])
  h.wydanie(A)
  const c=await cofnij({...h.o,sha:A,kopia,zDanymi:true})
  assert.deepEqual([c.wynik,c.bazy.zmienione,(await h.stan())?.commit,wersja()!==77,h.nazwa()],['cofniete',['serie'],A,true,['Wiola']],'treningi są z kopii, a konto, zgody i współpraca idą dalej od świadka')
  assert.ok(existsSync(join(h.kopie,c.bazy.odlozone,'genesis.sqlite')),'zapisy z czasu po aktualizacji leżą obok')
  assert.equal(oPowrocie(c),null)
})

test('powrót, gdy nowsze wydanie zapisało wpisy, których stare nie czyta: pytanie, dane sprzed aktualizacji i nigdy wyłączona usługa',{skip:tylkoSerwer},async t=>{
  // Budowa baz bez zmian, inna treść. Tak jest z wizytą opłaconą karnetem Studio OS: wydanie sprzed Studio OS zatrzymuje się na niej przy starcie.
  const h=await hosting(t),wpis=sqlite('heritage','PRAGMA application_id=5')
  const nieCzyta=`{const {DatabaseSync}=await import('node:sqlite'),{existsSync}=await import('node:fs'),p=k.katalog+'/heritage.sqlite'
if(existsSync(p)){const db=new DatabaseSync(p,{readOnly:true}),n=db.prepare('PRAGMA application_id').get().application_id;db.close();if(n===5)throw Error('nieznany wpis')}}`
  h.wydanie(A,nieCzyta)
  h.wydanie(B,'',wpis)
  assert.equal((await wdroz({...h.o,sha:A})).wynik,'wdrozone')
  assert.equal(await h.zaloz(),200)
  const w=await wdroz({...h.o,sha:B}),kopia=join(h.kopie,w.kopia),{od}=await h.stan()
  const pytanie=await cofnij({...h.o,sha:A,kopia})
  assert.deepEqual([pytanie.wynik,pytanie.dziala,pytanie.zmienione,pytanie.daneZ],['zgoda',B,[],sprawdzKopie(kopia).manifest.czas])
  assert.match(oPowrocie(pytanie),/^Poprzednie wydanie nie otworzy obecnych danych[\s\S]*Nic się jeszcze nie zmieniło[\s\S]*z-danymi/)
  assert.equal((await h.stan())?.od,od,'nikt nie zauważył próby')
  // Kopii nie da się zrobić, więc nie ma też próby. Stare wydanie nie wstaje na miejscu, a bez zgody wraca to, które pracowało.
  const bezKopii=await cofnij({...h.o,sha:A,kopia,usluga:{...h.usluga,kopia:async()=>{throw Error('brak miejsca')}}})
  assert.deepEqual([bezKopii.wynik,biezace(h.dir),(await h.stan())?.commit,h.nazwa()],['zgoda',B,B,['Wiola']])
  const c=await cofnij({...h.o,sha:A,kopia,zDanymi:true})
  assert.deepEqual([c.wynik,c.bazy.zmienione,c.bazy.brakZapisowOd,(await h.stan())?.commit,h.nazwa()],['cofniete',[],pytanie.daneZ,A,['Wiola']])
  assert.ok(existsSync(join(h.kopie,c.bazy.odlozone,'heritage.sqlite')))
  // Samoczynne wycofanie: D zdążyło zapisać taki wpis i padło. Stare wydanie dostaje dane sprzed aktualizacji bez niczyjej pomocy.
  h.wydanie(D,`if(!k.katalog.includes('.proba-')){${wpis};throw Error('padło')}`)
  const d=await wdroz({...h.o,sha:D})
  assert.deepEqual([d.wynik,d.dziala,d.bazy.zmienione,biezace(h.dir),(await h.stan())?.commit,h.nazwa()],['wycofane',A,[],A,A,['Wiola']])
})

test('wydanie, którego mapa danych nie zna baz, odpada przy próbie, a powrót na takie bazy mówi, co czeka',{skip:tylkoSerwer},async t=>{
  const h=await hosting(t),obca=sqlite('klub',"ALTER TABLE zdarzenia ADD COLUMN tajne TEXT")
  h.wydanie(A)
  h.wydanie(B,'',obca)
  h.wydanie(C,obca)
  assert.equal((await wdroz({...h.o,sha:A})).wynik,'wdrozone')
  // C dodaje kolumnę, o której nikt nie zdecydował. Pobranie i usunięcie danych przestałyby działać, więc nie wchodzi.
  assert.deepEqual([(await wdroz({...h.o,sha:C})).wynik,(await h.stan())?.commit],['odrzucone',A])
  // B dodaje ją już po starcie, więc sam o niej nie wie. Dla A to kolumna z przyszłości: wersja baz się nie zmieniła, zapisy zostają.
  const w=await wdroz({...h.o,sha:B})
  assert.equal(await h.zaloz(),200)
  const c=await cofnij({...h.o,sha:A,kopia:join(h.kopie,w.kopia)})
  assert.deepEqual([c.wynik,c.bazy,c.uwaga,h.nazwa()],['cofniete','bez zmian','mapa danych nie zna: klub.zdarzenia: inne kolumny niż w mapie danych',['Wiola']])
  assert.match(oPowrocie(c),/Do następnej aktualizacji pobranie danych i usunięcie konta czekają/)
  assert.deepEqual([(await h.stan()).stan,(await h.stan()).uwagi],['uwaga',[c.uwaga]])
})
