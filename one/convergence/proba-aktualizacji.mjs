// Próba aktualizacji i powrotu: pliki SQLite zapisane przez poprzedni checkpoint otwiera bieżący kod.
//   node one/convergence/proba-aktualizacji.mjs [poprzedni commit]
// Bez argumentu: Convergence III, kandydat RC1, checkpoint Zero Ghosts odebrany przez Astrę Cloud i nominowany RC2.
// Poprzedni kod pochodzi z historii repozytorium. Brak tego commitu to błąd, nie pominięcie.
// Dane syntetyczne, katalog tymczasowy, wyłącznie 127.0.0.1.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {spawnSync} from 'node:child_process'
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {okrazenia,plik,zatwierdzenie,zlecenie,DOPUSZCZENIE} from './fit-probny.mjs'

const POPRZEDNIE=['ab8b250dd34379470f20c5605ef67dfbc36fe36f','5a5bc2ea0de7ed5e38bf42a8dbe8fa1bb364a4f9','9404d5633fc8573fb57ed703d786f0475c85f24e','a6ebcaa7bc4d451ff2f3b6e4f1a1883d41b1f4da']
const OSOBY=[['ania','bm','tomasz'],['ela','bm','tomasz'],['iga','las','marta']]
const plikProby=fileURLToPath(import.meta.url),glowny=fileURLToPath(new URL('../../',import.meta.url))
const [,,polecenie,korzen,dir]=process.argv
const etapy={zapis,odczyt,powrot}
if(Object.hasOwn(etapy,polecenie??''))await etapy[polecenie]()
else for(const poprzedni of polecenie?[polecenie]:POPRZEDNIE){
  const roboczy=mkdtempSync(join(tmpdir(),'aktualizacja-'))
  try{
    const stary=join(roboczy,'stary'),bazy=join(roboczy,'bazy'),kopia=join(roboczy,'kopia')
    const git=(...args)=>{
      const r=spawnSync('git',args,{windowsHide:true,cwd:glowny,encoding:'utf8',maxBuffer:1e8})
      if(r.status!==0)throw Error('Poprzedni checkpoint niedostępny: '+(r.stderr||r.error))
      return r.stdout.trim()
    }
    const sha=git('rev-parse','--verify',poprzedni+'^{commit}')
    for(const d of [stary,bazy])mkdirSync(d)
    git('archive','--output',join(roboczy,'stary.tar'),sha)
    assert.equal(spawnSync('tar',['-xf',join(roboczy,'stary.tar'),'-C',stary],{windowsHide:true}).status,0)
    const etap=(nazwa,kod,katalog)=>{
      const r=spawnSync(process.execPath,['--no-warnings',plikProby,nazwa,kod,katalog],{windowsHide:true,encoding:'utf8',timeout:120000,env:{...process.env,TZ:'Europe/Warsaw'}})
      if(r.status!==0)throw Error(nazwa+': '+(r.stderr||r.stdout||r.error).slice(0,1500))
      return r.stdout.trim()
    }
    etap('zapis',stary,bazy)
    cpSync(bazy,kopia,{recursive:true})
    etap('odczyt',glowny,bazy)
    assert.equal(etap('powrot',stary,bazy),'odmowa 503','poprzedni kod nie może pisać do nowego schematu')
    assert.equal(etap('powrot',stary,kopia),'otwarta','powrót z kopii sprzed aktualizacji')
    console.log('OK · bazy z '+sha.slice(0,8)+' otwarte bieżącym kodem: dziennik, plan, szkic, zgody, wizyty i karnety studia, odznaki, społeczność, skrzynka i rozmowa o biegu bez zmian, słowa zawodnika dla trenera dopiero po zgodzie na odczucia i ponownym zapisie, niejednoznaczny okres zgody zamknięty, nowy zakres wyłączony, powrót tylko z kopii')
  }finally{rmSync(roboczy,{recursive:true,force:true})}
}

async function serwerProby(){
  const m=p=>import(pathToFileURL(join(korzen,'one',p)).href)
  const [{serwer},{klub},{archiwum},{seriaSQLite},{dane},{genesis,SYSTEM},{tozsamosc},{przydzialProfili},{wygaszanie},{pakietyOrganizacji},{sesje,dostawcaTestowy}]=
    await Promise.all(['serwer.mjs','klub.mjs','archiwum.mjs','seria-sqlite.mjs','dane.mjs','genesis/genesis.mjs','convergence/tozsamosc.mjs',
      'convergence/profile.mjs','convergence/wygaszanie.mjs','convergence/pakiety.mjs','genesis/uwierzytelnienie.mjs'].map(m))
  // Bramkę FIT otwiera decyzja operatora. Kod sprzed tego kontraktu pomija nadmiarowe ustawienie, a Convergence III mostu nie miało.
  const {decyzjaImportu}=existsSync(join(korzen,'one/genesis/most-fit.mjs'))?await m('genesis/most-fit.mjs'):{}
  const s={SYSTEM}
  let http,origin
  s.start=async()=>{
    const g=s.g=genesis(join(dir,'genesis.sqlite'))
    const heritage=new DatabaseSync(join(dir,'heritage.sqlite')),uslugi=klub(join(dir,'klub.sqlite'),{dopuszczona:k=>decyzjaImportu(g,k).ok})
    const zapis=archiwum(join(dir,'proba.sqlite')),serie=seriaSQLite(join(dir,'serie.sqlite'))
    http=serwer(zapis,serie,undefined,undefined,uslugi,null,heritage,tozsamosc(g,dane,{numer:przydzialProfili(heritage),wygaszanie:wygaszanie(),
      pakiety:pakietyOrganizacji(heritage,dane.katalog),uwierzytelnienie:sesje(g,{dostawcy:[dostawcaTestowy()],laboratorium:true})}))
    http.once('close',()=>{heritage.close();serie.zamknij();zapis.zamknij();g.zamknij()})
    http.listen(0,'127.0.0.1')
    await once(http,'listening')
    origin='http://127.0.0.1:'+http.address().port
  }
  s.stop=async()=>{
    http.closeAllConnections()
    http.close()
    await once(http,'close')
  }
  const wyslij=async(typ,q,sesja,rewizja)=>{
    const r=await fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})})
    return {s:r.status,j:await r.json().catch(()=>null)}
  }
  s.post=async(typ,q,sesja)=>wyslij(typ,q,sesja,sesja?(await wyslij('kontekst',{},sesja)).j?.rewizja:undefined)
  s.ok=async(...a)=>{
    const r=await s.post(...a)
    assert.equal(r.s,200,a[0]+' '+JSON.stringify(a[1])+' → '+r.s)
    return r.j
  }
  s.her=(sesja,q)=>s.ok('heritage',q,sesja)
  s.zaloguj=async(konto,org,rola)=>{
    const id=await s.ok('demo',{konto}),k=await s.ok('kontekst',{},id)
    return k.org===org&&k.rola===rola?id:s.ok('zmien',{org,rola},id)
  }
  return s
}

// Tylko to, co widzi człowiek: zawodnik i jego trener. Numery i treści muszą przetrwać aktualizację bez zmian.
async function widok(s){
  const w={}
  for(const [konto,org,trener] of OSOBY){
    const id=await s.zaloguj(konto,org,'zawodnik')
    const sport=(await s.post('heritage',{typ:'sport'},id)).j,stan=await s.her(id,{typ:'stan'}),wlasne=await s.ok('wlasne',{},id)
    w[konto]={
      zgody:(await s.ok('genesis',{typ:'zgody'},id)).trenerzy,
      role:(await s.ok('genesis',{typ:'ja'},id)).role,
      dziennik:(await s.ok('porownaj',{},id)).wpisy.map(({id,dostawca,metry,czas,dzien})=>({id,dostawca,metry,czas,dzien})),
      biegi:(await s.ok('historiaSerii',{},id)).biegi.plan,
      profil:{nazwa:wlasne.nazwa,plan:wlasne.plan},
      odznaki:sport?.historia?.map(h=>h.id+' '+h.stan).sort()??null,
      spelnione:sport?.spelnione?.slice().sort()??null,
      cele:stan.cele,
      wpisy:stan.wpisy.map(x=>[x.id,x.autor,x.tresc,x.widok,x.komentarze.map(k=>k.tresc)]),
      skrzynka:(await s.ok('skrzynka',{},id)).zdarzenia.map(z=>[z.nr,z.typ,z.nowa]),
      fit:(await s.ok('rejestrFit',{},id)).wpisy.map(({id,metry,plan,wersja,aktywna})=>({id,metry,plan,wersja,aktywna})),
      uwagiTrenera:(await s.ok('sygnaly',{},id)).ile
    }
    const r=await s.post('pomiary',{cel:konto,plan:1},await s.zaloguj(trener,org,'trener'))
    w[konto].rozmowa=r.s===200?[r.j.ocena?.comment??null,r.j.uwagi.map(u=>u.tekst)]:r.s
  }
  const osoby=(await s.ok('plan',{},await s.zaloguj('tomasz','bm','trener'))).osoby
  // Studio założone na przykładowym grafiku: zapisy, obecności i karnet mają zostać takie, jakie były.
  const {zajecia,klienci}=await s.ok('studio',{},await s.zaloguj('marta','las','wlasciciel'))
  const studio=[zajecia.map(z=>[z.id,z.nazwa,z.lista,z.obecni]),klienci.map(k=>[k.id,k.wejscia])]
  return JSON.parse(JSON.stringify({studio,osoby:w,trener:osoby.map(a=>[a.id,a.wersja]),szkice:Object.fromEntries(osoby.map(a=>[a.id,a.szkic?.z??null]))}))
}

async function zapis(){
  const s=await serwerProby()
  await s.start()
  const {g,SYSTEM}=s
  for(const id of ['tomasz','marta','ania','ela','iga','op'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
  g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
  for(const [id,wlasciciel,osoby] of [['bm','tomasz',['ania','ela']],['las','marta',['iga']]]){
    g.utworzOrganizacje('op',{id,nazwa:'Organizacja '+id,wlasciciel})
    g.nadajRole(wlasciciel,{org:id,konto:wlasciciel,rola:'trener'})
    for(const konto of osoby){
      g.nadajRole(wlasciciel,{org:id,konto,rola:'zawodnik'})
      g.polaczZTrenerem(wlasciciel,{org:id,zawodnik:konto,trener:wlasciciel})
    }
  }
  const ania=await s.zaloguj('ania','bm','zawodnik'),ela=await s.zaloguj('ela','bm','zawodnik'),iga=await s.zaloguj('iga','las','zawodnik')
  for(const [sesja,odbiorca,zakresy] of [[ania,'tomasz',['plan','treningi']],[ela,'tomasz',['plan']],[iga,'marta',['plan','treningi']]])
    await s.ok('genesis',{typ:'udziel',odbiorca,zakresy,klucz:'z1'},sesja)
  const trener=await s.zaloguj('tomasz','bm','trener'),marta=await s.zaloguj('marta','las','trener')
  const osoba=async id=>(await s.ok('plan',{},trener)).osoby.find(a=>a.id===id)
  const szkic=async(id,dzien)=>{
    const {wersja}=await osoba(id)
    await s.ok('szkic',{cel:id,z:id,wersja,wersjaZ:wersja,dzien,trening:'Długi bieg'},trener)
  }
  await s.ok('zlecBieg',zlecenie('ania','2026-03-03'),trener)
  await szkic('ania',0)
  await s.ok('zatwierdz',{cel:'ania',wersja:(await osoba('ania')).wersja},trener)
  await szkic('ela',1)
  // Plik FIT przypisany do planu, zanim istniała bramka zatwierdzania.
  await s.ok('zlecBieg',zlecenie('iga','2026-03-03'),marta)
  for(const [cel,sesja,jejTrener] of [['ania',ania,trener],['iga',iga,marta]]){
    await s.ok('importFit',plik(okrazenia(Date.parse('2026-03-03T17:00:00Z'))),sesja)
    await s.ok('ocenaBiegu',{plan:1,nr:13,wersja:0,feel:'great',comment:'Dobry bieg',dlaTrenera:true},sesja)
    const {znacznik}=await s.ok('pomiary',{cel,plan:1},jejTrener)
    await s.ok('uwagaBiegu',{cel,plan:1,znacznik,tekst:'Równe tempo'},jejTrener)
  }
  // Iga cofnęła i ponowiła samą zgodę na treningi. Convergence III nie zaczynało przez to nowego okresu.
  for(const typ of ['cofnij','udziel'])await s.ok('genesis',{typ,odbiorca:'marta',zakresy:['treningi'],klucz:'z-'+typ},await s.zaloguj('iga','las','zawodnik'))
  const wlascicielka=await s.zaloguj('marta','las','wlasciciel')
  let termin='wieczor'
  // Do Zero Ghosts nowe studio dostawało przykładowy grafik. Od RC2 jest puste i właścicielka układa własny.
  if(!(await s.ok('studio',{},wlascicielka)).zajecia.some(z=>z.id===termin)){
    const dzis=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(Date.now())
    const {zajecia}=await s.ok('noweZajecia',{nazwa:'Stabilizacja',godzina:'18:00',limit:6,miejsce:'a'},wlascicielka)
    await s.ok('cyklGrafiku',{wzor:zajecia,od:dzis,tygodnie:1,wyjatki:[]},wlascicielka)
    await s.ok('przyznajWejscia',{klient:'iga',ile:4,wejscia:0},wlascicielka)
    termin=zajecia+'-'+dzis
  }
  for(const typ of ['rezerwuj','obecnosc'])await s.ok(typ,{zajecia:termin,klient:'iga'},wlascicielka)
  await s.ok('importuj',{},ela)
  await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},ela)
  await s.ok('koryguj',{wersja:2,dostawca:'telefon',operacja:'dystans',metry:5200},ela)
  for(const [sesja,nazwa] of [[ania,'Ania'],[ela,'Ela']])await s.her(sesja,{typ:'profil',nazwa,widok:'publiczny',klucz:'p'})
  await s.her(ela,{typ:'zapros',id:'ania',klucz:'z'})
  await s.her(ania,{typ:'akceptuj',id:'ela',klucz:'a'})
  await s.her(ania,{typ:'cele',sekundy:3000,dni:2,klucz:'c'})
  const sport=await s.her(ela,{typ:'sport'})
  await s.her(ela,{typ:'udostepnij',id:sport.biegi[0].id,wersja:sport.wersja,widok:'znajomi',pola:'dystans',klucz:'u',zgoda:true})
  await s.her(ela,{typ:'komentarz',id:(await s.her(ania,{typ:'stan'})).wpisy[0].id,tresc:'Dziękuję',klucz:'k'})
  const w=await widok(s)
  const rozmowa=['Dobry bieg',['Równe tempo']]
  assert.deepEqual([w.studio[0].filter(z=>z[3].length).map(z=>[z[0],z[3]]),w.studio[1]],[[[termin,['iga']]],[['iga',3]]])
  assert.deepEqual([w.szkice.ela,w.osoby.ania.fit.length,w.osoby.ela.dziennik.length,w.osoby.ania.wpisy.length,w.osoby.ania.rozmowa,w.osoby.ania.uwagiTrenera],
    ['ela',1,1,1,rozmowa,1],'próba musi mieć co przenosić')
  // Convergence III zostawiało rozmowę po cofnięciu i ponowieniu zgody. RC1 zamyka ją od razu.
  assert.ok([JSON.stringify(rozmowa),'[null,[]]'].includes(JSON.stringify(w.osoby.iga.rozmowa)))
  writeFileSync(join(dir,'przed.json'),JSON.stringify({w,genesis:g.stan()}))
  await s.stop()
}

async function odczyt(){
  const {w:przed,genesis}=JSON.parse(readFileSync(join(dir,'przed.json'),'utf8'))
  const s=await serwerProby()
  await s.start()
  const po=await widok(s)
  // Zgoda nigdy niecofnięta: wszystko zostaje. Poprzedni zapis nie zna numeru okresu, więc po cofnięciu i ponowieniu
  // zgody nie da się ustalić, z którego okresu jest rozmowa. Wtedy zamyka się, a nie zgaduje.
  const iga={...przed.osoby.iga,rozmowa:[null,[]],uwagiTrenera:0}
  // Słowa zawodniczki wymagają dziś osobnego zakresu „odczucia”, a dawna zgoda sama się nie rozszerza. Trener widzi swoją uwagę, a jej słowa zobaczy,
  // gdy ona włączy ten zakres i zapisze je jeszcze raz.
  const ania0={...przed.osoby.ania,rozmowa:['',przed.osoby.ania.rozmowa[1]]}
  // Zakres, którego poprzedni kod nie znał, pojawia się wyłączony: aktualizacja niczego nikomu nie udziela.
  for(const [id,o] of Object.entries(po.osoby))for(const [i,z] of o.zgody.entries()){
    const znane=przed.osoby[id].zgody[i].zakresy
    assert.deepEqual(Object.entries(z.zakresy).filter(([n])=>!Object.hasOwn(znane,n)),[['regeneracja',false],['bol',false]])
    delete z.zakresy.regeneracja
    delete z.zakresy.bol
  }
  // Pięć odznak włączonych 31.12.2026 należy się także za dawne zdarzenia (tu: zaproszenie do kręgu). Każda daje jedno powiadomienie i nie rusza żadnej wcześniejszej.
  for(const [id,o] of Object.entries(po.osoby)){
    const nowe=(o.spelnione??[]).filter(b=>!(przed.osoby[id].spelnione??[]).includes(b)),dawne=new Set(przed.osoby[id].skrzynka.map(z=>z[0]))
    assert.deepEqual(nowe.filter(b=>!['pierwszy_start','stary_druh','pliszka','coach_whisperer','spam_friend'].includes(b)),[],id)
    assert.deepEqual(o.skrzynka.filter(z=>!dawne.has(z[0])).map(z=>z.slice(1)),nowe.map(()=>['Zdobyta odznaka',true]),id)
    if(!nowe.length)continue
    o.spelnione=o.spelnione.filter(b=>!nowe.includes(b));o.odznaki=o.odznaki.filter(b=>!nowe.includes(b.split(' ')[0]));o.skrzynka=o.skrzynka.filter(z=>dawne.has(z[0]))
  }
  assert.deepEqual(po,{...przed,osoby:{...przed.osoby,ania:ania0,iga}})
  assert.deepEqual(JSON.parse(JSON.stringify(s.g.stan())),genesis)
  assert.ok(s.g.sprawdz().ok)
  await s.ok('genesis',{typ:'udziel',odbiorca:'tomasz',zakresy:['odczucia'],klucz:'odczucia'},await s.zaloguj('ania','bm','zawodnik'))
  const uTrenera=async()=>{
    const {ocena,uwagi}=await s.ok('pomiary',{cel:'ania',plan:1},await s.zaloguj('tomasz','bm','trener'))
    return [ocena.comment,uwagi.map(u=>u.tekst)]
  }
  assert.deepEqual(await uTrenera(),ania0.rozmowa,'pierwsze nadanie zakresu odsłoniło słowa sprzed zgody')
  // Aktualizacja niczego nie zgubiła: zawodniczka ma swoje słowa u siebie i świadomie pokazuje je ponownym zapisem.
  const uAni=await s.zaloguj('ania','bm','zawodnik'),{nr,ocena:{feel,comment,wersja}}=await s.ok('pomiary',{plan:1},uAni)
  await s.ok('ocenaBiegu',{plan:1,nr,wersja,feel,comment,dlaTrenera:true},uAni)
  // Uwaga trenera należy do poprzedniej wersji oceny. U zawodniczki zostaje, a trener przy nowej wersji zaczyna od nowa.
  const [slowa,uwagiTrenera]=przed.osoby.ania.rozmowa
  assert.deepEqual([await uTrenera(),(await s.ok('pomiary',{plan:1},uAni)).uwagi.map(u=>u.tekst)],[[slowa,[]],uwagiTrenera],'aktualizacja niczego nie zgubiła')
  // Aktualizacja niczego nie dopuszcza. Import sprzed aktualizacji można zatwierdzić dopiero po decyzji operatora.
  const q=zatwierdzenie(po.osoby.ania.fit[0],'f1')
  let ania=await s.zaloguj('ania','bm','zawodnik')
  assert.equal((await s.post('heritage',q,ania)).s,403)
  s.g.dopusc('op',{org:'bm',...DOPUSZCZENIE})
  ania=await s.zaloguj('ania','bm','zawodnik')
  assert.deepEqual(await s.her(ania,q),{stan:'zatwierdzona',dziennik:1})
  await s.stop()
  await s.start()
  ania=await s.zaloguj('ania','bm','zawodnik')
  assert.deepEqual((await s.ok('porownaj',{},ania)).wpisy.map(w=>[w.dostawca,w.metry]),[['fit',12000]])
  assert.ok(s.g.sprawdz().ok)
  await s.stop()
}

async function powrot(){
  const s=await serwerProby()
  try{await s.start()}
  catch(e){return console.log('odmowa '+e.kod)}
  await s.stop()
  console.log('otwarta')
}
