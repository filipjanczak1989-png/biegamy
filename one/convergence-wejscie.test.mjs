import test from 'node:test'
import assert from 'node:assert/strict'
import {SYSTEM} from './genesis/genesis.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'

// Wejście do wspólnego ekosystemu: sesja tożsamości od dostawcy, potem wybór roli.
// Kod operatora to osobny, laboratoryjny dostawca i w trybie docelowym nie istnieje.
const zasiej=g=>{
  if(g.spis(SYSTEM).konta.length)return
  for(const id of ['ewa','ola','tomek'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
  g.utworzOrganizacje(SYSTEM,{id:'studio',nazwa:'Studio',wlasciciel:'ewa'})
  g.nadajRole(SYSTEM,{org:'studio',konto:'ola',rola:'zawodnik'})
  for(const konto of ['ewa','ola'])g.powiazKonto(SYSTEM,{konto,dostawca:'test',podmiot:'sub-'+konto})
}

test('tryb docelowy: wejście tylko przez dostawcę, kod operatora nie działa',async t=>{
  const s=srodowisko(t,{docelowy:true})
  const g=await s.start(zasiej)
  assert.deepEqual((await s.wejscie({typ:'dostawcy'})).j.dostawcy,[{nazwa:'test',laboratoryjny:false}])
  assert.equal((await s.wejscie({typ:'dostawcy'})).j.laboratorium,false)
  assert.equal((await s.post('demo',{konto:'ola'})).s,403,'logowanie kodem operatora jest wyłączone')
  assert.equal((await s.post('konta')).s,403)
  for(const [q,kod] of [[{typ:'zaloguj',dostawca:'test',dowod:'zly'},401],[{typ:'zaloguj',dostawca:'operator',dowod:'ola:'+'0'.repeat(24)},401],
    [{typ:'zaloguj',dostawca:'test',dowod:s.dowod('sub-nikt')},401],[{typ:'zaloguj',dostawca:'test',dowod:s.dowod('sub-tomek')},401],
    [{typ:'zaloguj',dostawca:'test'},400],[{typ:'zaloguj',dostawca:'test',dowod:s.dowod('sub-ola'),konto:'ewa'},400],[{typ:'nieznane'},400],
    [{typ:'ja'},401],[{typ:'ja',zeton:'x'.repeat(43)},401],[{typ:'wejdz',zeton:'brak',org:'studio',rola:'zawodnik'},401]]){
    assert.equal((await s.wejscie(q)).s,kod,JSON.stringify(q).slice(0,80))
  }
  const ola=await s.zetonDla('sub-ola')
  const ja=await s.toz(ola,{typ:'ja'})
  assert.deepEqual([ja.konto,ja.nazwa,ja.laboratoryjna,ja.role],['ola','Konto ola',false,[{org:'studio',rola:'zawodnik',nazwa:'Studio'}]])
  // Sesja tożsamości nie jest sesją One i odwrotnie.
  assert.equal((await s.post('wlasne',{},ola)).s,401)
  const sesja=(await s.toz(ola,{typ:'wejdz',org:'studio',rola:'zawodnik'})).sesja
  assert.equal((await s.ok('wlasne',{},sesja)).nazwa,'Konto ola')
  assert.equal((await s.wejscie({typ:'ja',zeton:sesja})).s,401)
  // Rola spoza Genesis, cudza organizacja, polecenie w cudzym imieniu.
  for(const q of [{typ:'wejdz',org:'studio',rola:'wlasciciel'},{typ:'wejdz',org:'inna',rola:'zawodnik'},{typ:'wejdz',org:'platforma',rola:'operator'},
    {typ:'polecenie',org:'studio',rola:'wlasciciel',q:{typ:'czlonkowie'}},{typ:'polecenie',org:'studio',rola:'administrator',q:{typ:'zapros',konto:'tomek',rola:'trener',klucz:'k'}}]){
    assert.equal((await s.wejscie({...q,zeton:ola})).s,403,JSON.stringify(q))
  }
  assert.equal((await s.wejscie({typ:'polecenie',zeton:ola,org:'studio',rola:'zawodnik',q:{typ:'czlonkowie'}})).s,403,'zawodniczka nie widzi listy członków')
  assert.equal((await s.wejscie({typ:'polecenie',zeton:ola,org:'studio',rola:'zawodnik',q:{typ:'ja',konto:'ewa'}})).s,400,'kontekstu nie da się podmienić polem')
  assert.equal((await s.wejscie({typ:'polecenie',zeton:ola,org:'studio',rola:'zawodnik',q:'ja'})).s,400)
  assert.equal((await s.cmd(ola,'studio','zawodnik',{typ:'ja'})).konto,'ola')
  // Zawieszenie konta zamyka sesję tożsamości i sesję One.
  g.zawiesKonto(SYSTEM,{id:'ola',powod:'weryfikacja'})
  assert.equal((await s.wejscie({typ:'ja',zeton:ola})).s,401)
  assert.equal((await s.post('wlasne',{},sesja)).s,401)
  assert.equal((await s.wejscie({typ:'zaloguj',dostawca:'test',dowod:s.dowod('sub-ola')})).s,401)
  g.przywrocKonto(SYSTEM,{id:'ola'})
  const znowu=await s.zetonDla('sub-ola')
  assert.equal(await s.toz(znowu,{typ:'wyloguj'}),true)
  assert.equal((await s.wejscie({typ:'ja',zeton:znowu})).s,401)
  // Restart kończy sesje tożsamości. Dowód od dostawcy pozwala wejść ponownie.
  const ewa=await s.zetonDla('sub-ewa')
  await s.stop()
  await s.start(zasiej)
  assert.equal((await s.wejscie({typ:'ja',zeton:ewa})).s,401)
  assert.equal((await s.toz(await s.zetonDla('sub-ewa'),{typ:'ja'})).konto,'ewa')
})

test('rejestracja i zaproszenie: nowa osoba wchodzi bez operatora i bez restartu',async t=>{
  const s=srodowisko(t,{docelowy:true})
  const g=await s.start(zasiej)
  const ewa=await s.zetonDla('sub-ewa')
  for(const [q,kod] of [[{id:'nowa',nazwa:'Nowa',dowod:s.dowod('sub-nowa')},400],[{id:'ola',nazwa:'Podszyta',dowod:s.dowod('sub-nowa')},400],[{nazwa:'Nowa',dowod:s.dowod('sub-ola')},409],
    [{nazwa:'Nowa',dowod:'zly'},401],[{dowod:s.dowod('sub-nowa')},400],[{nazwa:'A\u202eB',dowod:s.dowod('sub-nowa')},400]]){
    assert.equal((await s.wejscie({typ:'zarejestruj',dostawca:'test',...q})).s,kod,JSON.stringify(q).slice(0,60))
  }
  assert.equal(g.kontoPodmiotu('test','sub-nowa'),null,'nieudane rejestracje nie zostawiają konta')
  const losowe=await s.wejscie({typ:'zarejestruj',dostawca:'test',dowod:s.dowod('sub-losowa'),nazwa:'Losowa Osoba'})
  assert.match(losowe.j.konto,/^k[a-z2-9]{12}$/,'numer nadaje Genesis i nie zdradza osoby')
  const nowa=await s.zarejestruj('nowa','Nowa Osoba')
  assert.deepEqual([(await s.toz(nowa,{typ:'ja'})).role,(await s.toz(nowa,{typ:'ja'})).zaproszenia],[[],[]])
  assert.equal((await s.wejscie({typ:'wejdz',zeton:nowa,org:'studio',rola:'zawodnik'})).s,403)
  assert.equal((await s.wejscie({typ:'odpowiedz',zeton:nowa,org:'studio',rola:'zawodnik',tak:true,klucz:'o0'})).s,404,'nie ma zaproszenia')
  await s.cmd(ewa,'studio','wlasciciel',{typ:'zapros',konto:'nowa',rola:'trener',klucz:'z1'})
  assert.equal((await s.wejscie({typ:'polecenie',zeton:ewa,org:'studio',rola:'wlasciciel',q:{typ:'zapros',konto:'nowa',rola:'trener',klucz:'z2'}})).s,409)
  assert.equal((await s.wejscie({typ:'polecenie',zeton:ewa,org:'studio',rola:'wlasciciel',q:{typ:'zapros',konto:'nowa',rola:'operator',klucz:'z3'}})).s,400)
  const zap=(await s.toz(nowa,{typ:'ja'})).zaproszenia
  assert.deepEqual(zap.map(z=>[z.org,z.organizacja,z.rola,z.autor]),[['studio','Studio','trener','ewa']])
  assert.equal((await s.wejscie({typ:'odpowiedz',zeton:nowa,org:'studio',rola:'wlasciciel',tak:true,klucz:'o1'})).s,404,'zaproszenie dotyczy jednej roli')
  assert.equal((await s.wejscie({typ:'odpowiedz',zeton:await s.zetonDla('sub-ola'),org:'studio',rola:'trener',tak:true,klucz:'o2'})).s,404,'cudzego zaproszenia nie da się przyjąć')
  await s.toz(nowa,{typ:'odpowiedz',org:'studio',rola:'trener',tak:true,klucz:'o3'})
  assert.deepEqual(await s.toz(nowa,{typ:'odpowiedz',org:'studio',rola:'trener',tak:true,klucz:'o3'}),{powtorzenie:true,zdarzenia:0})
  const sesja=(await s.toz(nowa,{typ:'wejdz',org:'studio',rola:'trener'})).sesja
  assert.deepEqual((await s.ok('plan',{},sesja)).osoby,[])
  assert.deepEqual((await s.cmd(ewa,'studio','wlasciciel',{typ:'zaproszenia'})).map(z=>[z.konto,z.rola,z.stan]),[['nowa','trener','przyjete']])
  assert.ok((await s.cmd(ewa,'studio','wlasciciel',{typ:'powiadomienia'})).some(p=>p.typ==='Zaproszenie przyjęte'))
  // Odmowa i cofnięcie.
  await s.cmd(ewa,'studio','wlasciciel',{typ:'zapros',konto:'nowa',rola:'pracownik',klucz:'z4'})
  await s.toz(nowa,{typ:'odpowiedz',org:'studio',rola:'pracownik',tak:false,klucz:'o4'})
  await s.cmd(ewa,'studio','wlasciciel',{typ:'zapros',konto:'nowa',rola:'administrator',klucz:'z5'})
  await s.cmd(ewa,'studio','wlasciciel',{typ:'cofnijZaproszenie',konto:'nowa',rola:'administrator',klucz:'z6'})
  assert.equal((await s.wejscie({typ:'odpowiedz',zeton:nowa,org:'studio',rola:'administrator',tak:true,klucz:'o5'})).s,404)
  assert.deepEqual((await s.toz(nowa,{typ:'ja'})).role.map(x=>x.rola),['trener'])
  assert.ok(!JSON.stringify(g.zdarzenia({limit:5000})).includes('sub-nowa'),'identyfikator podmiotu nie trafia do dziennika')
  assert.equal(g.sprawdz().ok,true)
})

test('laboratorium: kod operatora działa jako osobny dostawca i jest oznaczony',async t=>{
  const s=srodowisko(t,{kody:true})
  await s.start(zasiej)
  const d=(await s.wejscie({typ:'dostawcy'})).j
  assert.deepEqual([d.laboratorium,d.dostawcy],[true,[{nazwa:'test',laboratoryjny:false},{nazwa:'operator',laboratoryjny:true}]])
  assert.equal((await s.wejscie({typ:'zaloguj',dostawca:'operator',dowod:'ola:'+'0'.repeat(24)})).s,401,'kod niewydany')
  const kod=s.wydaj('ola')
  assert.equal((await s.wejscie({typ:'zaloguj',dostawca:'operator',dowod:'ewa:'+kod})).s,401,'kod jest przypisany do konta')
  const r=await s.wejscie({typ:'zaloguj',dostawca:'operator',dowod:'ola:'+kod})
  assert.deepEqual([r.s,r.j.konto,r.j.laboratoryjna],[200,'ola',true])
  assert.equal((await s.wejscie({typ:'zaloguj',dostawca:'operator',dowod:'ola:'+kod})).s,401,'kod jest jednorazowy')
  assert.equal((await s.toz(r.j.zeton,{typ:'ja'})).laboratoryjna,true)
  assert.equal((await s.wejscie({typ:'zarejestruj',dostawca:'operator',dowod:'nowy:'+s.wydaj('nowy'),id:'nowy',nazwa:'Nowy'})).s,403,'kod operatora nie tworzy kont')
  assert.equal((await s.wejscie({typ:'zaloguj',dostawca:'operator',dowod:'tomek:'+s.wydaj('tomek')})).s,200,'laboratoryjnie operator wpuszcza konto bez powiązania')
  assert.equal((await s.toz(await s.zetonDla('sub-ola'),{typ:'ja'})).laboratoryjna,false,'dostawca docelowy obok laboratoryjnego zachowuje swoje oznaczenie')
  assert.equal((await s.post('demo',{konto:'ola',kod:s.wydaj('ola')})).s,200,'dotychczasowe wejście One działa w laboratorium')
})
