import {dokumentSerii} from './seria-sqlite.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {appendFileSync,cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'
import {POTWIERDZENIE} from './convergence/tozsamosc.mjs'
import {daneOsobowe,pozostalosci} from './convergence/dane-osobowe.mjs'
import {WERSJA_MAPY} from './convergence/mapa-danych.mjs'
import {wydawcaProbny} from './convergence/wydawca-probny.mjs'
import {gospodarz} from './hosting/gospodarz.mjs'
import {BAZY,czytajRejestr,oczyscKopie,odtworz,plikiW,przedStartem,spisKopii,sprawdzKopie,trzebaOczyscic,wKwarantannie,zapiszRejestr,zrobKopie,zwolnij} from './hosting/kopie.mjs'
import {nazwaRejestru,potwierdzStart,potwierdzonyStart,stanLustra} from './hosting/lustro.mjs'
import {glowa,odcisk} from './hosting/usuniecia.mjs'
import {cofnij} from './hosting/wydania.mjs'

// OPERATION ZERO GHOSTS. Usunięte konto nie wraca żadną drogą, a gdy nie da się tego wykluczyć, bazy pozostają zamknięte.
// Pierwszy test powtarza atak z raportu Astry Cloud (78097651, one/black-box/usuwanie.mjs): ta sama osoba, zdjęcie, odznaki, plan,
// rezerwacja, komentarze, dwie sesje, kopia sprzed usunięcia i trzy rejestry. Jej plik pozostaje bez zmian i działa osobno.
const kod=k=>e=>e.kod===k,A='kaaaaaaaaaaa2',B='kbbbbbbbbbbb2',ORG='las'
const K={wl:'kwwwwwwwwwww2',tr:'kttttttttttt2',a:A,b:B,mod:'kmmmmmmmmmmm2'}
const JPEG=readFileSync(new URL('widoki/konta.jpg',import.meta.url))
const TRESCI=['Osoba Usuwana','Wpis osoby usuwanej','Komentarz osoby usuwanej','Profil osoby usuwanej']
const bajty=katalog=>Buffer.concat(readdirSync(katalog,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>readFileSync(join(f.parentPath,f.name))))
// Bazę zawsze zamykamy: na Windows otwartej nie da się usunąć.
const sql=(plik,q)=>{const db=new DatabaseSync(plik);try{db.exec(q)}finally{db.close()}}
async function swiat(t){
  // Świadek tam, gdzie trzyma go serwer: przy kopiach (hosting/kopie.mjs).
  const kopie=mkdtempSync(join(tmpdir(),'duchy-')),s=srodowisko(t,{docelowy:true,swiadekProby:join(kopie,'ochrona')}),x={s,z:{},g:await s.start(),kopie}
  t.after(()=>rmSync(x.kopie,{recursive:true,force:true}))
  x.pliki={genesis:join(s.katalog,'genesis.sqlite'),...s.pliki}
  for(const id in K)x.z[id]=await s.zarejestruj(K[id],id==='a'?'Osoba Usuwana':'Osoba '+id,'sub-'+id)
  x.login=async id=>(await s.toz(x.z[id],{typ:'wejdz',org:ORG,rola:id==='wl'?'wlasciciel':id==='tr'?'trener':'zawodnik'})).sesja
  const wl=q=>s.cmd(x.z.wl,ORG,'wlasciciel',q)
  await s.toz(x.z.wl,{typ:'zaloz',id:ORG,nazwa:'Studio Las',rodzaj:'studio',klucz:'org'})
  for(const id of ['a','b','mod','tr']){
    const rola=id==='tr'?'trener':'zawodnik'
    await wl({typ:'zapros',konto:K[id],rola,klucz:'zap-'+id})
    await s.toz(x.z[id],{typ:'odpowiedz',org:ORG,rola,tak:true,klucz:'tak-'+id})
  }
  await wl({typ:'wyznaczModeratora',konto:K.mod,zakres:'zdjecia',klucz:'mod'})
  await wl({typ:'polacz',zawodnik:A,trener:K.tr,klucz:'para'})
  await s.ok('genesis',{typ:'udziel',odbiorca:K.tr,zakresy:['plan','treningi'],klucz:'zgoda'},await x.login('a'))
  const jutro=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(Date.now()+86400000)
  await s.ok('zlecBieg',{cel:A,data:jutro,typ:'Spokojny bieg',metry:8000,id:null,wersja:0},await x.login('tr'))
  const w=await x.login('wl')
  await s.ok('rezerwuj',{zajecia:await s.termin(w,[A]),klient:A},w)
  x.sesje={a:await x.login('a'),druga:await x.login('a'),b:await x.login('b'),mod:await x.login('mod')}
  for(const id of ['a','b']){
    const k=x.sesje[id]
    await s.ok('importuj',{},k)
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},k)
    await s.her(k,{typ:'profil',nazwa:id==='a'?'Profil osoby usuwanej':'Profil zostaje',widok:'publiczny',klucz:'profil'})
    assert.ok((await s.her(k,{typ:'sport'})).historia.length,'odznaki naliczone')
    x['wpis'+id]=(await s.her(k,{typ:'post',tresc:id==='a'?'Wpis osoby usuwanej':'Wpis zostaje',widok:'publiczny',klucz:'post'})).wpisy.find(p=>p.autor===K[id]||/usuwanej|zostaje/.test(p.tresc)&&p.tresc.includes(id==='a'?'usuwanej':'zostaje')).id
  }
  x.foto=async(id,klucz='zdj',sesja=x.sesje.a)=>fetch(s.adres()+'/v1/foto',{method:'POST',headers:{origin:s.adres(),'content-type':'application/json'},
    body:JSON.stringify({typ:'heritage',sesja,rewizja:(await s.ok('kontekst',{},sesja)).rewizja,q:{typ:'dodajFoto',jpeg:JPEG.toString('base64'),id,klucz}})})
  assert.equal((await x.foto(x.wpisa)).status,200)
  const [z]=(await s.her(x.sesje.mod,{typ:'kolejka'})).zdjecia
  await s.her(x.sesje.mod,{typ:'ocenFoto',id:z.id,tak:true})
  assert.ok((await s.her(x.sesje.b,{typ:'pokazFoto',id:x.wpisa,mini:true})).jpeg)
  const db=new DatabaseSync(s.pliki.heritage,{readOnly:true}),{obraz}=db.prepare('SELECT obraz FROM hv_media WHERE autor=?').get(A)
  db.close()
  odlamki=[.2,.35,.5,.65,.8].map(u=>Buffer.from(obraz).subarray(Math.floor(obraz.length*u),Math.floor(obraz.length*u)+40))
  await s.her(x.sesje.a,{typ:'komentarz',id:x.wpisb,tresc:'Komentarz osoby usuwanej',klucz:'kom'})
  await s.her(x.sesje.b,{typ:'komentarz',id:x.wpisa,tresc:'Odpowiedź drugiej osoby',klucz:'kom'})
  assert.ok((await s.ok('skrzynka',{},x.sesje.a)).zdarzenia.length)
  x.osoba=(typ,id,extra={})=>s.wejscie({typ,zeton:x.z[id],konto:K[id],dostawca:'test',dowod:s.dowod('sub-'+id),...extra})
  x.usun=(id,klucz='koniec')=>x.osoba('usunKonto',id,{klucz,potwierdzenie:POTWIERDZENIE})
  x.rejestruj=()=>zapiszRejestr(x.kopie,x.g.usuniecia(SYSTEM))
  return x
}
// Czego po usunięciu nie ma prawa być w żadnym pliku: treści osoby i fragmentów zapisanego zdjęcia.
let odlamki=[]
const slad=b=>TRESCI.filter(t=>b.includes(t)).concat(odlamki.some(o=>b.includes(o))?['zdjęcie']:[])
const stan=(katalog,konto=A)=>{const g=genesis(plikiW(katalog).genesis);try{return g.kontekst(konto).stan}finally{g.zamknij()}}
// Prawdziwy gospodarz na tych bazach. Loguje próbny wydawca, więc wystarczy, że usługa wstanie albo odmówi.
async function probaStartu(t,katalog,kopie,opcje={}){
  const w=wydawcaProbny([]),logowanie={wydawca:await w.start(),klucz:w.kluczPubliczny}
  t.after(()=>w.zamknij())
  try{
    const u=await gospodarz({tryb:'proba',katalog,kopie,logowanie,pisz(){},...opcje})
    try{return {ok:true,wynik:opcje.zbadaj?await opcje.zbadaj(u):null}}finally{await u.stop()}
  }catch(e){return {ok:false,kod:e.kod,powod:e.message,czekaj:e.czekaj}}
}

// Logowanie usuniętej osoby na odtworzonych bazach, przez prawdziwy serwer HTTP. 200 oznacza powrót konta.
async function wejscia(t,katalog,osoby=['a','b']){
  const r=srodowisko(t,{docelowy:true})
  for(const n of BAZY)cpSync(join(katalog,n+'.sqlite'),join(r.katalog,n+'.sqlite'))
  const g=await r.start(),w=[]
  for(const id of osoby)w.push([g.kontekst(K[id]).stan,(await r.wejscie({typ:'zaloguj',dostawca:'test',dowod:r.dowod('sub-'+id)})).s])
  assert.ok(g.sprawdz().ok)
  await r.stop()
  return w
}
const pusty=k=>!existsSync(k)||!readdirSync(k).length

test('dokładny atak z raportów: kopia sprzed usunięcia i rejestr aktualny, pominięty, pusty oraz prawdziwy starszy',async t=>{
  const x=await swiat(t),{s,kopie}=x,osobne=n=>join(kopie,'rejestr-'+n)
  // Eksport po naliczeniu odznak. Przed poprawką: 503.
  const kopia=await x.osoba('kopiaDanych','a')
  assert.equal(kopia.s,200)
  const sekcje=kopia.j.dane.map(d=>d.sekcja)
  for(const n of ['Przyznane odznaki','Oceny odznak','Zdjęcia','Decyzje moderacji o Twoich treściach'])assert.ok(sekcje.includes(n),n)
  assert.ok(JSON.stringify(kopia.j).includes('jpeg_base64')&&!JSON.stringify(kopia.j).includes('Wpis zostaje'))
  const daleka=join(kopie,'odlaczona','kopia')
  cpSync(zrobKopie({pliki:x.pliki,cel:kopie}).katalog,daleka,{recursive:true})
  assert.deepEqual(slad(bajty(daleka)),[...TRESCI,'zdjęcie'],'kopia sprzed usunięcia naprawdę zawiera osobę')
  // Dwie osoby usuwają konto po kolei. Rejestr po pierwszym usunięciu jest prawdziwy, ale już nieaktualny.
  assert.deepEqual((await x.usun('mod')).j,{usuniete:true,gotowe:true})
  zapiszRejestr(osobne('starszy'),x.g.usuniecia(SYSTEM))
  assert.deepEqual((await x.usun('a')).j,{usuniete:true,gotowe:true})
  zapiszRejestr(osobne('aktualny'),x.g.usuniecia(SYSTEM))
  assert.deepEqual([pozostalosci(x.pliki,A),slad(bajty(s.katalog))],[[],[]])
  const starszy=czytajRejestr(osobne('starszy')),aktualny=czytajRejestr(osobne('aktualny')),swiadek=glowa(aktualny)
  assert.deepEqual([starszy.length,aktualny.length],[1,2])
  const warianty=[['aktualny',{rejestr:aktualny}],['pominięty',{}],['pusty',{rejestr:[]}],['starszy',{rejestr:starszy}]]
  await s.stop()
  // Wartość, której nie rozumiemy, to też brak pewności.
  const dziwne=[...[{},'rejestr',7,[null],[{}],[{konto:A}],[{odcisk:'x',dzien:'wczoraj'}]].map(rejestr=>({rejestr})),
    ...['1:abc',{},true,{numer:-1,skrot:'0'.repeat(64)},{numer:2,skrot:'zz'}].map(dowod=>({rejestr:aktualny,dowod}))]
  for(const q of dziwne){
    const cel=join(kopie,'dziwne')
    assert.throws(()=>odtworz({kopia:daleka,cel,...q}),e=>e.kod===409,JSON.stringify(q))
    assert.ok(pusty(cel))
  }
  // 1. Pierwotne bazy istnieją. Same mówią, kto usunął konto po wykonaniu kopii, więc żaden argument nie zaszkodzi.
  for(const [nazwa,q] of warianty){
    const cel=join(kopie,'zywe-'+nazwa),w=odtworz({kopia:daleka,cel,...q})
    assert.deepEqual([w.ponowioneUsuniecia,w.kwarantanna,pozostalosci(plikiW(cel),A),slad(bajty(cel))],[2,false,[],[]],nazwa)
    assert.deepEqual(await wejscia(t,cel,['a','mod','b']),[['usuniete',401],['usuniete',401],['aktywne',200]],nazwa)
    assert.ok(bajty(cel).includes('Wpis zostaje'),'dane drugiej osoby są całe')
  }
  // Ktoś wgrał starą kopię ręcznie w miejsce pierwotnych baz. Takie bazy niczego nie dowodzą, choć są z nią w pełni zgodne.
  for(const n of BAZY)cpSync(join(daleka,n+'.sqlite'),join(s.katalog,n+'.sqlite'))
  for(const [nazwa,q] of warianty){
    const cel=join(kopie,'cofniete-'+nazwa)
    assert.throws(()=>odtworz({kopia:daleka,cel,...q}),e=>e.kod===409&&/rejestr/.test(e.message),nazwa)
    assert.ok(pusty(cel))
  }
  // W tym miejscu stoją bazy innego serwera, z dłuższym dziennikiem. O usunięciach z tego serwera nic nie wiedzą.
  rmSync(x.pliki.genesis)
  const obce=genesis(x.pliki.genesis)
  for(let i=0;i<120;i++)obce.utworzKonto(SYSTEM,{id:'obce'+i,nazwa:'Obce '+i})
  obce.zamknij()
  for(const [nazwa,q] of warianty){
    const cel=join(kopie,'obce-'+nazwa)
    assert.throws(()=>odtworz({kopia:daleka,cel,...q}),e=>e.kod===409&&/rejestr/.test(e.message),nazwa)
    assert.ok(pusty(cel))
  }
  // 2. Pierwotne bazy przepadły razem z serwerem. Bez świadka odmowa w każdym wariancie, także z aktualnym rejestrem: skąd to wiadomo?
  rmSync(s.katalog,{recursive:true});mkdirSync(s.katalog)
  for(const [nazwa,q] of warianty){
    const cel=join(kopie,'bez-'+nazwa)
    assert.throws(()=>odtworz({kopia:daleka,cel,...q}),e=>e.kod===409&&/rejestr/.test(e.message),nazwa)
    assert.ok(pusty(cel),nazwa+': żadna baza nie została wgrana')
    assert.throws(()=>odtworz({kopia:daleka,cel,...q,kwarantanna:'tak'}),e=>e.kod===409,'kwarantanna tylko na wyraźne true')
    if(nazwa!=='aktualny')assert.throws(()=>odtworz({kopia:daleka,cel,...q,dowod:swiadek}),e=>e.kod===409&&/rejestr/i.test(e.message),nazwa+' ze świadkiem')
    assert.ok(pusty(cel))
  }
  const cel=join(kopie,'po-awarii')
  assert.equal(odtworz({kopia:daleka,cel,rejestr:aktualny,dowod:swiadek}).ponowioneUsuniecia,2)
  assert.deepEqual([await wejscia(t,cel,['a','mod','b']),slad(bajty(cel))],[[['usuniete',401],['usuniete',401],['aktywne',200]],[]])
})

test('sesje i dowody wydane przed usunięciem nie działają po usunięciu, restarcie ani po odtworzeniu',async t=>{
  const x=await swiat(t),{s,kopie}=x,k=zrobKopie({pliki:x.pliki,cel:kopie}),staryZeton=x.z.a,dowod=s.dowod('sub-a'),dowod2=s.dowod('sub-a')
  const kody=async()=>[...await Promise.all([x.sesje.a,x.sesje.druga].map(async id=>(await s.surowe('kontekst',{},id)).s)),(await s.wejscie({typ:'ja',zeton:staryZeton})).s,
    (await s.wejscie({typ:'wejdz',zeton:staryZeton,org:ORG,rola:'zawodnik'})).s]
  assert.deepEqual(await kody(),[200,200,200,200])
  await x.usun('a')
  assert.deepEqual(await kody(),[401,401,401,401])
  assert.equal((await s.wejscie({typ:'zaloguj',dostawca:'test',dowod})).s,401,'dowód wydany przed usunięciem')
  await s.stop()
  await s.start()
  assert.deepEqual(await kody(),[401,401,401,401])
  // Ten sam serwer dostaje bazy odtworzone ze starszej kopii.
  await s.stop()
  const cel=join(kopie,'odtworzone')
  odtworz({kopia:k.katalog,cel})
  for(const n of BAZY)cpSync(join(cel,n+'.sqlite'),join(s.katalog,n+'.sqlite'))
  await s.start()
  assert.deepEqual(await kody(),[401,401,401,401])
  assert.equal((await s.wejscie({typ:'zaloguj',dostawca:'test',dowod:dowod2})).s,401)
  // Powrót tej samej osoby to zupełnie nowe konto. Stary numer i dane nie wracają.
  const nowe=await s.wejscie({typ:'zarejestruj',dostawca:'test',dowod:s.dowod('sub-a'),nazwa:'Nowe Konto'})
  assert.equal(nowe.s,200)
  assert.notEqual(nowe.j.konto,A)
  assert.deepEqual((await s.toz(nowe.j.zeton,{typ:'ja'})).role,[])
})

test('kwarantanna na żądanie: bazy leżą osobno i żadna droga do nich nie prowadzi',async t=>{
  const x=await swiat(t),{s,kopie}=x,poza=mkdtempSync(join(tmpdir(),'poza-')),kopia=join(poza,'dysk','kopia'),cel=join(poza,'cel'),nowe=join(poza,'nowe-kopie')
  t.after(()=>rmSync(poza,{recursive:true,force:true}))
  cpSync(zrobKopie({pliki:x.pliki,cel:kopie}).katalog,kopia,{recursive:true})
  assert.equal((await x.usun('a')).s,200)
  x.rejestruj()
  const aktualny=czytajRejestr(kopie),swiadek=glowa(aktualny)
  await s.stop()
  rmSync(s.katalog,{recursive:true});mkdirSync(s.katalog)
  assert.equal(odtworz({kopia,cel,rejestr:[],kwarantanna:true}).kwarantanna,true)
  assert.deepEqual(readdirSync(cel),['kwarantanna'],'pod właściwymi nazwami nie ma żadnej bazy')
  assert.ok(wKwarantannie(cel))
  zapiszRejestr(nowe,[])
  assert.match((await probaStartu(t,cel,nowe)).powod,/kwarantannie/)
  assert.deepEqual(readdirSync(cel),['kwarantanna'],'odmowa startu nie tworzy obok pustych baz')
  const polecenie=(...a)=>spawnSync(process.execPath,['--no-warnings',join(import.meta.dirname,'hosting','polecenie.mjs'),...a],{encoding:'utf8'})
  for(const a of [['kopia',cel,nowe],['usun',cel,B,'decyzja-operatora'],['operator',cel,B]])assert.match(polecenie(...a).stderr,/kwarantannie/,a[0])
  assert.throws(()=>odtworz({kopia,cel,rejestr:aktualny,dowod:swiadek}),e=>/już bazy/.test(e.message))
  assert.throws(()=>zwolnij({katalog:cel,kopie:nowe,dowod:swiadek}),e=>/Brakuje usunięć/.test(e.message))
  for(const oswiadczenie of [undefined,'','tak','   krótkie   '])assert.throws(()=>zwolnij({katalog:cel,kopie:nowe,oswiadczenie}),kod(409))
  assert.ok(wKwarantannie(cel))
  // Odnaleziony aktualny rejestr: usunięcie najpierw, wyjście z kwarantanny potem.
  assert.deepEqual(zwolnij({katalog:cel,kopie,dowod:swiadek}),{ponowioneUsuniecia:1,podstawa:'świadek'})
  assert.deepEqual([readdirSync(cel).sort(),wKwarantannie(cel),slad(bajty(cel))],[BAZY.map(n=>n+'.sqlite').sort(),null,[]])
  assert.deepEqual(await wejscia(t,cel),[['usuniete',401],['aktywne',200]])
  // Rejestr z innego serwera albo podmieniony: nie zgadza się z tym obok kopii.
  zapiszRejestr(join(poza,'dysk'),[{konto:B,czas:Date.now()}])
  assert.throws(()=>odtworz({kopia,cel:join(poza,'cel2'),rejestr:aktualny,dowod:swiadek}),e=>e.kod===409&&/wykluczają/.test(e.message))
  // Decyzja człowieka bez świadka zostaje zapisana.
  const cel3=join(poza,'cel3'),dysk2=join(poza,'dysk2','kopia'),tresc='Filip: w skrzynce nie ma żadnego wniosku o usunięcie po 21.12.'
  cpSync(kopia,dysk2,{recursive:true})
  odtworz({kopia:dysk2,cel:cel3,rejestr:[],kwarantanna:true})
  assert.equal(zwolnij({katalog:cel3,kopie:nowe,oswiadczenie:tresc}).podstawa,'oświadczenie')
  assert.equal(JSON.parse(readFileSync(join(nowe,'oswiadczenia.jsonl'),'utf8')).oswiadczenie,tresc)
})

test('awaria w trakcie odtwarzania i w trakcie wyjścia z kwarantanny nie zostawia otwartych danych',async t=>{
  const x=await swiat(t),{kopie}=x,k=zrobKopie({pliki:x.pliki,cel:kopie})
  await x.usun('a')
  x.rejestruj()
  // Proces ginie zaraz po skopiowaniu baz, przed ponowieniem usunięć: zostaje tylko kwarantanna.
  const cel=join(kopie,'przerwane')
  mkdirSync(join(cel,'kwarantanna'),{recursive:true})
  for(const n of BAZY)cpSync(join(k.katalog,n+'.sqlite'),join(cel,'kwarantanna',n+'.sqlite'))
  assert.match((await probaStartu(t,cel,kopie)).powod,/kwarantannie/)
  writeFileSync(join(cel,'kwarantanna','opis.json'),JSON.stringify({powod:'odtwarzanie w toku'}))
  assert.match((await probaStartu(t,cel,kopie)).powod,/odtwarzanie w toku/)
  assert.equal(zwolnij({katalog:cel,kopie,dowod:glowa(czytajRejestr(kopie))}).ponowioneUsuniecia,1)
  // Proces ginie w połowie przenoszenia sprawdzonych baz: start je domyka.
  mkdirSync(join(cel,'kwarantanna'))
  renameSync(join(cel,'heritage.sqlite'),join(cel,'kwarantanna','heritage.sqlite'))
  writeFileSync(join(cel,'kwarantanna','opis.json'),JSON.stringify({powod:'odtwarzanie w toku',etap:'przenoszenie'}))
  assert.equal(przedStartem({katalog:cel,kopie}),0)
  assert.deepEqual([wKwarantannie(cel),readdirSync(cel).length,slad(bajty(cel))],[null,6,[]])
  // Drugie odtwarzanie w to samo miejsce odpada i nie rusza pracy pierwszego, bez względu na to, jak daleko ono zaszło.
  const wspolny=join(kopie,'wspolny'),dowod=glowa(czytajRejestr(kopie)),drugie=()=>assert.throws(()=>odtworz({kopia:k.katalog,cel:wspolny,dowod}),e=>e.kod===409&&/już bazy/.test(e.message))
  mkdirSync(join(wspolny,'kwarantanna'),{recursive:true})
  writeFileSync(join(wspolny,'kwarantanna','genesis.sqlite'),'praca pierwszego')
  drugie()
  assert.deepEqual(readdirSync(join(wspolny,'kwarantanna')),['genesis.sqlite'])
  rmSync(wspolny,{recursive:true})
  odtworz({kopia:k.katalog,cel:wspolny,dowod})
  drugie()
  assert.deepEqual([readdirSync(wspolny).length,wKwarantannie(wspolny)],[7,null])
  // Uszkodzona kopia i błąd w trakcie ponawiania: katalog docelowy zostaje pusty.
  const zla=join(kopie,'zla')
  cpSync(k.katalog,zla,{recursive:true})
  appendFileSync(join(zla,'klub.sqlite'),'x')
  assert.throws(()=>odtworz({kopia:zla,cel:join(kopie,'cel-zla')}),kod(409))
  const nieznana=join(kopie,'nieznana'),h=join(nieznana,'heritage.sqlite'),m=JSON.parse(readFileSync(join(k.katalog,'manifest.json'),'utf8'))
  cpSync(k.katalog,nieznana,{recursive:true})
  sql(h,'CREATE TABLE cos_nowego(konto TEXT)')
  Object.assign(m.bazy.heritage,{sha256:createHash('sha256').update(readFileSync(h)).digest('hex'),bajty:readFileSync(h).length})
  writeFileSync(join(nieznana,'manifest.json'),JSON.stringify(m))
  assert.throws(()=>odtworz({kopia:nieznana,cel:join(kopie,'cel-nieznana')}),e=>e.kod===503&&/Mapa danych nie zna/.test(e.message))
  for(const c of ['cel-zla','cel-nieznana'])assert.ok(pusty(join(kopie,c)),c)
})

test('pliki wgrane ręcznie, z pominięciem odtworzenia: usunięcia wracają przed otwarciem portu',async t=>{
  const x=await swiat(t),{kopie}=x,k=zrobKopie({pliki:x.pliki,cel:kopie}),reczne=join(kopie,'reczne')
  await x.usun('a')
  x.rejestruj()
  mkdirSync(reczne)
  for(const n of BAZY)cpSync(join(k.katalog,n+'.sqlite'),join(reczne,n+'.sqlite'))
  assert.equal(stan(reczne),'aktywne')
  assert.match((await probaStartu(t,reczne,join(kopie,'puste'))).powod,/nie ma rejestru usunięć/)
  const w=await probaStartu(t,reczne,kopie,{zbadaj:async u=>{await u.oczyszczone();return u.g.kontekst(A).stan}})
  assert.deepEqual([w.ok,w.wynik,slad(bajty(reczne))],[true,'usuniete',[]])
  // Przy okazji startu z zachowanych kopii też znika osoba, którą usunięto po ich wykonaniu.
  for(const c of spisKopii(kopie))assert.deepEqual([sprawdzKopie(c.katalog).ok,slad(bajty(c.katalog))],[true,[]])
  // Uszkodzony rejestr nie jest traktowany jak pusty.
  appendFileSync(join(kopie,'usuniecia.json'),'x')
  assert.match((await probaStartu(t,reczne,kopie)).powod,/uszkodzony/)
})

test('cały serwer cofnięty do starego obrazu: druga lokalizacja nie pozwala go otworzyć',{skip:process.platform==='win32'&&'druga lokalizacja działa tylko na serwerze z Linuksem'},async t=>{
  const x=await swiat(t),{kopie}=x,klucz='ab'.repeat(32),bk=Buffer.from(klucz,'hex'),poza=mkdtempSync(join(tmpdir(),'poza-')),robocze=join(poza,'robocze'),cel=join(poza,'druga'),obraz=join(poza,'obraz'),bazy=join(poza,'bazy'),kp=join(poza,'kopie')
  t.after(()=>rmSync(poza,{recursive:true,force:true}))
  const wyslano=()=>{mkdirSync(join(cel,'rejestr'),{recursive:true});writeFileSync(join(cel,'rejestr',nazwaRejestru(glowa(czytajRejestr(kp,{klucz:bk})),bk)),'zaszyfrowane')}
  mkdirSync(bazy)
  for(const n of BAZY)sql(x.pliki[n],"VACUUM INTO '"+join(bazy,n+'.sqlite')+"'")
  zapiszRejestr(kp,[],{klucz:bk})
  const opcje=o=>({kluczKopii:klucz,lustro:join(robocze,'stan.json'),rozruch:'rozruch-1',...o}),potwierdz=rozruch=>potwierdzStart({kopie:kp,robocze,cel,klucz:bk,rozruch})
  // Nikt jeszcze nie potwierdził rejestru po tym uruchomieniu maszyny.
  const bez=await probaStartu(t,bazy,kp,opcje())
  assert.deepEqual([bez.ok,bez.czekaj],[false,true])
  await assert.rejects(potwierdz('rozruch-1'),e=>e.kod===503&&/nie odpowiada/.test(e.message),'brak katalogu to brak wiedzy')
  assert.equal((await potwierdzStart({kopie:kp,robocze,cel,klucz:bk,rozruch:'rozruch-1',pierwszy:true})).wynik,'zgodny')
  const w=await probaStartu(t,bazy,kp,opcje({zbadaj:u=>{wyslano();return u.port>0}}))
  assert.deepEqual([w.ok,w.powod],[true,undefined])
  // Dostawca zapamiętuje obraz całej maszyny: bazy, rejestr i stan lustra. Potem osoba usuwa konto.
  for(const [n,k] of [['bazy',bazy],['kopie',kp],['robocze',robocze]])cpSync(k,join(obraz,n),{recursive:true})
  await probaStartu(t,bazy,kp,opcje({zbadaj:async u=>{u.g.usunKonto(SYSTEM,{konto:A,powod:'decyzja-operatora'});u.odswiez();await u.oczyszczone();wyslano()}}))
  assert.equal(stan(bazy),'usuniete')
  for(const [n,k] of [['bazy',bazy],['kopie',kp],['robocze',robocze]]){rmSync(k,{recursive:true});cpSync(join(obraz,n),k,{recursive:true})}
  assert.equal(stan(bazy),'aktywne','obraz przywrócił konto razem ze starym rejestrem')
  // Nowe uruchomienie maszyny. Potwierdzenie z obrazu dotyczy poprzedniego.
  assert.equal((await probaStartu(t,bazy,kp,opcje({rozruch:'rozruch-2'}))).czekaj,true)
  assert.deepEqual(await potwierdz('rozruch-2').then(p=>[p.wynik,p.zdalny]),['starszy',1])
  const cofniety=await probaStartu(t,bazy,kp,opcje({rozruch:'rozruch-2'}))
  assert.deepEqual([cofniety.ok,cofniety.czekaj],[false,false])
  assert.match(cofniety.powod,/Dane są cofnięte/)
  // Na cofniętym serwerze konto usuwa ktoś inny. Liczba wpisów znów się zgadza, ale to inny rejestr.
  const zPlikow=genesis(plikiW(bazy).genesis)
  zPlikow.usunKonto(SYSTEM,{konto:K.mod,powod:'decyzja-operatora'})
  zapiszRejestr(kp,zPlikow.usuniecia(SYSTEM),{klucz:bk})
  zPlikow.zamknij()
  assert.equal(glowa(czytajRejestr(kp,{klucz:bk})).numer,1)
  assert.equal((await potwierdz('rozruch-2')).wynik,'starszy')
  // Druga lokalizacja nie odpowiada: nadal zamknięte. Zapis z poprzedniego uruchomienia nic nie daje.
  await assert.rejects(potwierdzStart({kopie:kp,robocze,cel:join(poza,'nie-ma'),klucz:bk,rozruch:'rozruch-3'}),/nie odpowiada/)
  assert.equal(potwierdzonyStart(stanLustra(join(robocze,'stan.json')),czytajRejestr(kp,{klucz:bk}),{rozruch:'rozruch-3'}).ok,false)
})

test('potwierdzenie z drugiej lokalizacji traci ważność, a pracujący serwer zamyka się, gdy dane okażą się cofnięte',{skip:process.platform==='win32'&&'druga lokalizacja działa tylko na serwerze z Linuksem'},async t=>{
  const x=await swiat(t),{kopie}=x,klucz='cd'.repeat(32),bk=Buffer.from(klucz,'hex'),poza=mkdtempSync(join(tmpdir(),'poza-')),robocze=join(poza,'robocze'),cel=join(poza,'druga'),bazy=join(poza,'bazy'),kp=join(poza,'kopie'),dziennik=[]
  t.after(()=>rmSync(poza,{recursive:true,force:true}))
  mkdirSync(bazy)
  for(const n of BAZY)sql(x.pliki[n],"VACUUM INTO '"+join(bazy,n+'.sqlite')+"'")
  zapiszRejestr(kp,[],{klucz:bk})
  const potwierdz=o=>potwierdzStart({kopie:kp,robocze,cel,klucz:bk,rozruch:'r1',...o}),opcje=o=>({kluczKopii:klucz,lustro:join(robocze,'stan.json'),rozruch:'r1',pisz:w=>dziennik.push(w.co),...o})
  // Kontener wraca do starego obrazu bez nowego rozruchu jądra. Zostaje potwierdzenie sprzed kilku godzin.
  await potwierdz({pierwszy:true,zegar:()=>Date.now()-4*3600000})
  const stare=await probaStartu(t,bazy,kp,opcje())
  assert.deepEqual([stare.ok,stare.czekaj],[false,true])
  assert.match(stare.powod,/nieaktualne/)
  await potwierdz({pierwszy:true})
  // Rejestr podmieniony na starszy już po potwierdzeniu.
  const pelny=join(poza,'pelny')
  zapiszRejestr(pelny,[{konto:B,czas:Date.now()}],{klucz:bk})
  const stanPelny=join(poza,'stan-pelny')
  await potwierdzStart({kopie:pelny,robocze:stanPelny,cel,klucz:bk,rozruch:'r1',pierwszy:true})
  const podmieniony=await probaStartu(t,bazy,kp,opcje({lustro:join(stanPelny,'stan.json')}))
  assert.deepEqual([podmieniony.ok,podmieniony.czekaj],[false,false])
  const w=await probaStartu(t,bazy,kp,opcje({zbadaj:async u=>{
    const zdrowie=()=>fetch('http://127.0.0.1:'+u.zdrowie+'/zdrowie').then(r=>r.status,()=>null)
    u.odswiez()
    assert.equal(await zdrowie(),200)
    // Pusty katalog niczego nie potwierdza, a plik bez podpisu tego serwera nie zatrzyma One.
    const daleki=(g,k)=>writeFileSync(join(cel,'rejestr',nazwaRejestru(g,k)),'zaszyfrowane'),obca={numer:1,skrot:'a'.repeat(64)}
    mkdirSync(join(cel,'rejestr'),{recursive:true})
    await assert.rejects(potwierdz(),e=>e.kod===503&&/nie ma żadnego rejestru/.test(e.message))
    for(const k of [null,Buffer.alloc(32)])daleki(obca,k)
    await assert.rejects(potwierdz(),e=>e.kod===503)
    daleki(glowa(czytajRejestr(kp,{klucz:bk})),bk)
    assert.equal((await potwierdz()).wynik,'zgodny')
    u.odswiez()
    assert.equal(await zdrowie(),200)
    // Druga lokalizacja zna usunięcie, o którym ten serwer nic nie wie.
    daleki(obca,bk)
    assert.equal((await potwierdz()).wynik,'starszy')
    u.odswiez()
    // Bez własnej granicy czasu serwer, który się nie zamyka, dawał tylko limit testu zamiast odpowiedzi.
    assert.match(await Promise.race([u.koniec,new Promise(ok=>setTimeout(ok,5000,'serwer działa dalej').unref())]),/Dane są cofnięte/)
    return [await zdrowie(),await fetch('http://127.0.0.1:'+u.port+'/').then(()=>true,()=>null)]
  }}))
  assert.deepEqual([w.ok,w.powod,w.wynik,dziennik.includes('dane-cofniete')],[true,undefined,[null,null],true])
  assert.equal((await probaStartu(t,bazy,kp,opcje())).ok,false,'ponowny start też jest zamknięty')
})

test('usunięcie przerwane w połowie jest w rejestrze, zanim zacznie się czyszczenie',async t=>{
  const x=await swiat(t),{s,kopie}=x,k=zrobKopie({pliki:x.pliki,cel:kopie})
  await s.stop()
  // Nieznana tabela zatrzymuje czyszczenie, tak jak odznaki przed poprawką.
  const db=new DatabaseSync(x.pliki.heritage)
  db.exec("CREATE TABLE cos_nowego(konto TEXT)")
  const g=genesis(x.pliki.genesis),uwagi=[],o=daneOsobowe(g,{pliki:x.pliki,zarejestruj:()=>zapiszRejestr(kopie,g.usuniecia(SYSTEM)),zglos:u=>uwagi.push(u)})
  g.usunKonto(SYSTEM,{konto:A,powod:'decyzja-operatora'})
  assert.equal(o.dokoncz(()=>{}),0)
  assert.deepEqual([o.zalegle(),o.gotowe(A),uwagi.length],[1,false,1])
  const cel=join(kopie,'po-przerwaniu')
  assert.equal(odtworz({kopia:k.katalog,cel,dowod:glowa(czytajRejestr(kopie))}).ponowioneUsuniecia,1)
  assert.deepEqual([stan(cel),slad(bajty(cel))],['usuniete',[]],'starsza kopia nie wskrzesza konta, choć czyszczenie jeszcze trwa')
  // Rejestr niedostępny: dane i tak znikają, ale usunięcie nie udaje skończonego.
  db.exec('DROP TABLE cos_nowego')
  db.close()
  const bez=daneOsobowe(g,{pliki:x.pliki,zarejestruj:()=>{throw Error('dysk pełny')},zglos:u=>uwagi.push(u)})
  assert.equal(bez.dokoncz(()=>{}),0)
  assert.deepEqual([pozostalosci(x.pliki,A),bez.zalegle(),uwagi.at(-1)],[[],1,'Czyszczenie danych wstrzymane: dysk pełny'])
  assert.equal(daneOsobowe(g,{pliki:x.pliki,zarejestruj:()=>zapiszRejestr(kopie,g.usuniecia(SYSTEM))}).dokoncz(()=>{}),1)
  g.zamknij()
})

test('zatrzymanie serwera między usunięciem a rejestrem i kopiami: start nadrabia wszystko',async t=>{
  const x=await swiat(t),{s,kopie}=x
  zapiszRejestr(kopie,[])
  zrobKopie({pliki:x.pliki,cel:kopie})
  zrobKopie({pliki:x.pliki,cel:kopie})
  await s.stop()
  // Usunięcie przyszło poleceniem przy wyłączonym serwerze. Rejestr i kopie jeszcze o nim nie wiedzą.
  const g=genesis(x.pliki.genesis)
  g.usunKonto(SYSTEM,{konto:A,powod:'decyzja-operatora'})
  g.zamknij()
  assert.deepEqual([glowa(czytajRejestr(kopie)).numer,trzebaOczyscic({cel:kopie,rejestr:czytajRejestr(kopie)})],[0,false])
  const w=await probaStartu(t,s.katalog,kopie,{zbadaj:async u=>{await u.oczyszczone();return u.sprawdz().uwagi}})
  assert.deepEqual([w.ok,w.wynik,glowa(czytajRejestr(kopie)).numer,trzebaOczyscic({cel:kopie,rejestr:czytajRejestr(kopie)})],[true,[],1,false])
  assert.deepEqual(slad(bajty(kopie)),[])
  assert.deepEqual(slad(bajty(s.katalog)),[])
  // Ktoś podłożył starszy rejestr, a bazy są aktualne. Start uzupełnia go z baz od razu, nie dopiero przy następnej kopii.
  rmSync(join(kopie,'usuniecia.json'))
  zapiszRejestr(kopie,[])
  assert.equal((await probaStartu(t,s.katalog,kopie,{zbadaj:()=>glowa(czytajRejestr(kopie)).numer})).wynik,1)
})

test('wycofanie aktualizacji: konto usunięte po aktualizacji nie wraca z danymi sprzed niej',{skip:process.platform==='win32'&&'wydania przełącza dowiązanie, a to działa tylko na serwerze z Linuksem'},async t=>{
  const x=await swiat(t),{s,kopie}=x,sha='c'.repeat(40),baza=join(kopie,'..','baza-'+Date.now())
  t.after(()=>rmSync(baza,{recursive:true,force:true}))
  mkdirSync(join(baza,'wydania',sha),{recursive:true})
  const przed=zrobKopie({pliki:x.pliki,cel:kopie,commit:sha,powod:'przed-aktualizacja'})
  await x.usun('a')
  await s.stop()
  // Nowe wydanie zmieniło budowę jednej z baz, więc stary kod musi dostać dane z kopii.
  sql(x.pliki.heritage,'PRAGMA user_version=77')
  const usluga={stop(){},start(){},stan:async()=>({commit:sha,stan:'ok'})}
  const w=await cofnij({baza,sha,bazy:s.katalog,kopie,usluga,kopia:przed.katalog,zDanymi:true})
  assert.deepEqual([w.wynik,w.bazy.zmienione],['cofniete',['heritage']])
  assert.deepEqual([stan(s.katalog),wKwarantannie(s.katalog),pozostalosci(plikiW(s.katalog),A)],['usuniete',null,[]])
  assert.ok(!slad(bajty(join(s.katalog,'genesis.sqlite','..'))).length)
  // Odłożone nowsze bazy też są czyszczone, gdy ktoś usunie konto później.
  const odlozone=join(kopie,w.bazy.odlozone)
  assert.ok(bajty(odlozone).includes('Wpis zostaje'))
  sql(join(odlozone,'heritage.sqlite'),'PRAGMA user_version=0')
  assert.ok(oczyscKopie({cel:kopie,konta:[B]}).oczyszczone>=2)
  assert.ok(!bajty(odlozone).includes('Wpis zostaje'))
})

test('migracja: stary rejestr, starsza mapa danych i kopia ze starszym dziennikiem',async t=>{
  const x=await swiat(t),{s,kopie}=x,stara=join(kopie,'stara')
  cpSync(zrobKopie({pliki:x.pliki,cel:kopie}).katalog,stara,{recursive:true})
  await x.usun('a')
  await s.stop()
  // Rejestr w postaci z 49e5fcff: jawne numery kont, bez podpisu.
  writeFileSync(join(kopie,'usuniecia.json'),JSON.stringify([{konto:A,czas:Date.now()}]))
  assert.throws(()=>czytajRejestr(kopie),kod(409),'odtworzenie nie przyjmuje rejestru bez skrótu')
  // Osoba usunięta według poprzedniej mapy: jej odznaki zostały, bo mapa ich nie znała.
  const db=new DatabaseSync(x.pliki.heritage),gen=new DatabaseSync(x.pliki.genesis)
  db.prepare("INSERT INTO heritage_medale SELECT org,?,id,nr,czas FROM heritage_medale WHERE konto=? LIMIT 1").run(A,B)
  gen.exec('UPDATE g_usuniecia SET mapa=1')
  db.close();gen.close()
  assert.deepEqual(pozostalosci(x.pliki,A),['heritage.heritage_medale.konto'])
  assert.equal(przedStartem({katalog:s.katalog,kopie}),0)
  assert.equal(glowa(czytajRejestr(kopie)).numer,1)
  assert.ok(!readFileSync(join(kopie,'usuniecia.json')).includes(A)&&readdirSync(kopie).some(n=>n.startsWith('zastapiony-')))
  const w=await probaStartu(t,s.katalog,kopie,{zbadaj:async u=>{await u.oczyszczone();return u.g.usuniecia(SYSTEM)[0].mapa}})
  assert.deepEqual([w.ok,w.wynik,pozostalosci(x.pliki,A)],[true,WERSJA_MAPY,[]])
  // Kopia z dziennikiem w starszej budowie: czego nie umiemy usunąć w całości, tego nie odtwarzamy wcale.
  const baza4=join(stara,'genesis.sqlite'),m=JSON.parse(readFileSync(join(stara,'manifest.json'),'utf8'))
  assert.ok(sprawdzKopie(stara).ok)
  const d4=new DatabaseSync(baza4)
  d4.exec('DROP TABLE g_wstepy; DROP TABLE g_usuniecia; DROP TABLE g_tresci; DROP TABLE g_moderatorzy; UPDATE g_zdarzenia SET schemat=1; PRAGMA user_version=4')
  d4.close()
  Object.assign(m.bazy.genesis,{sha256:createHash('sha256').update(readFileSync(baza4)).digest('hex'),bajty:readFileSync(baza4).length,wersja:4})
  writeFileSync(join(stara,'manifest.json'),JSON.stringify(m))
  const cel=join(kopie,'ze-starszej')
  assert.throws(()=>odtworz({kopia:stara,cel,rejestr:czytajRejestr(kopie)}),e=>e.kod===409&&/budowie/.test(e.message))
  assert.ok(!existsSync(cel),'odmowa nie zostawia plików z danymi')
})

test('jednoczesne operacje: zdjęcie w drodze, podwójne usunięcie, eksport i kopia z innego procesu',async t=>{
  const x=await swiat(t),{s,kopie}=x
  x.rejestruj()
  // Zdjęcia do kilku wpisów wysłane tuż przed usunięciem i w jego trakcie.
  const wpisy=[x.wpisa]
  for(let i=0;i<4;i++)wpisy.push((await s.her(x.sesje.a,{typ:'post',tresc:'Wpis osoby usuwanej '+i,widok:'publiczny',klucz:'post-'+i})).wpisy.find(p=>p.tresc.endsWith(' '+i)).id)
  const osobno=spawn(process.execPath,['--no-warnings',join(import.meta.dirname,'hosting','polecenie.mjs'),'kopia',s.katalog,kopie],{stdio:'ignore'}),koniec=once(osobno,'exit')
  const wyniki=await Promise.all([...wpisy.map((id,i)=>x.foto(id,'z'+i).then(r=>r.status,()=>'przerwane')),x.osoba('kopiaDanych','a').then(r=>r.s),x.usun('a','u1').then(r=>r.s),x.usun('a','u2').then(r=>r.s),...wpisy.slice(1).map((id,i)=>x.foto(id,'y'+i).then(r=>r.status,()=>'przerwane'))])
  assert.ok(wyniki.every(w=>[200,400,401,403,404,409,'przerwane'].includes(w)),'bez błędów 5xx: '+wyniki)
  assert.equal(wyniki.slice(wpisy.length+1,wpisy.length+3).filter(w=>w===200).length>=1,true)
  assert.equal((await koniec)[0],0)
  assert.deepEqual(s.zgloszenia,[],'czyszczenie nie czekało na zajętą bazę')
  assert.equal(x.g.usuniecia(SYSTEM).length,1)
  x.rejestruj()
  oczyscKopie({cel:kopie,rejestr:czytajRejestr(kopie)})
  await s.stop()
  assert.deepEqual([pozostalosci(x.pliki,A),slad(bajty(s.katalog)),slad(bajty(kopie))],[[],[],[]])
  // Ośmiu piszących naraz: każdy wpis zostaje, a łańcuch jest jeden.
  const wspolny=join(kopie,'wspolny'),kod_=`import {zapiszRejestr} from ${JSON.stringify(new URL('hosting/kopie.mjs',import.meta.url).href)};for(let i=0;i<6;i++)zapiszRejestr(${JSON.stringify(wspolny)},[{konto:'k'+process.argv[1]+'-'+i,czas:Date.now()}])`
  const piszacy=await Promise.all(Array.from({length:8},async(_,i)=>(await once(spawn(process.execPath,['--no-warnings','--input-type=module','-e',kod_,String(i)],{stdio:'ignore'}),'exit'))[0]))
  assert.deepEqual([piszacy,glowa(czytajRejestr(wspolny)).numer],[Array(8).fill(0),48])
})

test('retencja: rejestr nie zawiera numerów kont, a po terminie zapomina i nie przyjmuje starszych kopii',async t=>{
  const x=await swiat(t),{kopie}=x,D=86400000,t0=Date.now(),klucz=Buffer.alloc(32,7)
  const stara=zrobKopie({pliki:x.pliki,cel:kopie,zegar:()=>t0-120*D,klucz})
  zapiszRejestr(kopie,[{konto:A,czas:t0-100*D}],{klucz,zegar:()=>t0-100*D})
  const widzial=zapiszRejestr(kopie,[{konto:A,czas:t0-100*D},{konto:B,czas:t0-5*D}],{klucz,zegar:()=>t0-5*D})
  const plik=readFileSync(join(kopie,'usuniecia.json'),'utf8')
  for(const co of [A,B,'Osoba','sub-',odcisk(A)])assert.ok(!plik.includes(co),'rejestr zawiera '+co)
  assert.deepEqual(Object.keys(JSON.parse(plik).usuniecia[0]),['odcisk','dzien'],'wpis to odcisk i dzień, bez godziny')
  // Wpis starszy niż 90 dni znika. Łańcuch i świadek nadal się zgadzają, a baza nie dopisuje go z powrotem.
  const g=zapiszRejestr(kopie,[{konto:A,czas:t0-100*D},{konto:B,czas:t0-5*D}],{klucz,zegar:()=>t0})
  const r=czytajRejestr(kopie,{klucz})
  assert.deepEqual([g,g.numer,r.podstawa.numer,r.map(u=>u.odcisk)],[widzial,2,1,[odcisk(B,klucz)]])
  assert.throws(()=>odtworz({kopia:stara.katalog,cel:join(kopie,'cel'),klucz,dowod:widzial}),e=>e.kod===409&&/starsza niż rejestr/.test(e.message))
})

// Znalazła to lokalna Astra (aef87216) już po PASS dla 9404d563: profil osoby, która odeszła z organizacji, czekał w pamięci One i po
// usunięciu konta wracał do migawki przy pierwszym zapisie kogokolwiek innego. Bez nazwy i numeru konta, ale z planem i decyzjami.
test('konto usunięte po odejściu z organizacji: uśpiony profil nie wraca do migawki przy zapisie kogoś innego',async t=>{
  const s=srodowisko(t,{docelowy:true})
  let g=await s.start(g=>{
    g.utworzKonto(SYSTEM,{id:'szef',nazwa:'Szef'})
    g.utworzOrganizacje(SYSTEM,{id:'las',nazwa:'Las',wlasciciel:'szef'})
    for(const id of ['trener','ola','ewa']){
      g.zarejestruj(SYSTEM,{id,nazwa:id,dostawca:'test',podmiot:id})
      g.nadajRole('szef',{org:'las',konto:id,rola:id==='trener'?'trener':'zawodnik'})
    }
    for(const z of ['ola','ewa'])g.polaczZTrenerem('szef',{org:'las',zawodnik:z,trener:'trener'})
  })
  const wejdz=async(id,rola='zawodnik')=>(await s.toz(await s.zetonDla(id),{typ:'wejdz',org:'las',rola})).sesja
  const migawka=()=>{const db=new DatabaseSync(s.pliki.serie,{readOnly:true});try{return dokumentSerii(db)}finally{db.close()}}
  const numer=id=>{const db=new DatabaseSync(s.pliki.heritage,{readOnly:true});try{return db.prepare('SELECT nr FROM one_profile WHERE konto=?').get(id)?.nr}finally{db.close()}}
  await s.ok('genesis',{typ:'udziel',odbiorca:'trener',zakresy:['plan','treningi'],klucz:'z'},await wejdz('ola'))
  const nr=numer('ola')
  assert.ok(migawka().profile.some(p=>p.zakres===nr))
  await s.ok('genesis',{typ:'opusc',klucz:'x'},await wejdz('ola'))
  await s.stop()
  g=await s.start()
  assert.ok(migawka().profile.some(p=>p.zakres===nr),'uśpiony profil czeka na powrót')
  const usun=async id=>{const u=await s.wejscie({typ:'usunKonto',konto:id,zeton:await s.zetonDla(id),dostawca:'test',dowod:s.dowod(id),klucz:'u',potwierdzenie:POTWIERDZENIE});assert.deepEqual([u.s,u.j],[200,{usuniete:true,gotowe:true}])}
  await usun('ola')
  assert.ok(!migawka().profile.some(p=>p.zakres===nr),'po usunięciu profilu nie ma')
  await s.ok('genesis',{typ:'udziel',odbiorca:'trener',zakresy:['plan','treningi'],klucz:'z2'},await wejdz('ewa'))
  assert.ok(!migawka().profile.some(p=>p.zakres===nr),'zapis innej osoby nie wskrzesza usuniętego profilu')
  // Zmiana jednej osoby zapisuje tylko jej profil. Usunięcie następnego konta zapisuje od nowa wszystkie, także te, które czekają w pamięci.
  await usun('ewa')
  assert.ok(!migawka().profile.some(p=>p.zakres===nr),'usunięcie drugiego konta nie wskrzesza pierwszego')
})
