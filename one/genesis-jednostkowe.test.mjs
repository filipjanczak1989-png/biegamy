import test from 'node:test'
import assert from 'node:assert/strict'
import {genesis,SYSTEM,AKCJE} from './genesis/genesis.mjs'
import {TYPY,ROLE,ZAKRESY,kanon,sprawdzKoperte,etykieta,idKonta} from './genesis/zdarzenia.mjs'
import {MAPA,MODULY,zrodlo,mozePisac,mozeCzytac,doDecyzji,doWygaszenia} from './genesis/zrodla.mjs'

const t0=Date.parse('2026-12-21T12:00:00Z')
function swiat(){
  let czas=t0
  const g=genesis(':memory:',{zegar:()=>czas++})
  for(const id of ['ola','tomek','ewa','adam','iza','op'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
  g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
  g.utworzOrganizacje(SYSTEM,{id:'studio',nazwa:'Studio próbne',wlasciciel:'ewa'})
  g.utworzOrganizacje(SYSTEM,{id:'klub',nazwa:'Klub próbny',wlasciciel:'adam'})
  g.nadajRole('ewa',{org:'studio',konto:'ola',rola:'zawodnik'})
  g.nadajRole('ewa',{org:'studio',konto:'tomek',rola:'trener'})
  g.polaczZTrenerem('ewa',{org:'studio',zawodnik:'ola',trener:'tomek'})
  return g
}
const kod=k=>e=>e.kod===k
const czyta=(g,zakres='treningi',konto='tomek',cel='ola',org='studio')=>g.moze({konto,org,rola:'trener',akcja:'podopieczny.czytaj',cel,zakres}).ok

test('jedno konto łączy wiele ról i organizacji, kontekst je wylicza',()=>{
  const g=swiat()
  g.nadajRole('adam',{org:'klub',konto:'ola',rola:'trener'})
  g.nadajRole('ewa',{org:'studio',konto:'ola',rola:'pracownik'})
  assert.deepEqual(g.kontekst('ola').role,[{org:'klub',rola:'trener'},{org:'studio',rola:'pracownik'},{org:'studio',rola:'zawodnik'}])
  assert.throws(()=>g.nadajRole('ewa',{org:'studio',konto:'ola',rola:'zawodnik'}),kod(409))
  assert.throws(()=>g.utworzKonto(SYSTEM,{id:'ola',nazwa:'Druga'}),kod(409))
  for(const id of ['system','platforma','Ola','a b','',null,'x'.repeat(49)])assert.throws(()=>g.utworzKonto(SYSTEM,{id,nazwa:'N'}),kod(400))
  for(const nazwa of ['','   ','Admin\u202egro','\u200b\u200b','x'.repeat(49)])assert.throws(()=>g.utworzKonto(SYSTEM,{id:'nowe',nazwa}),kod(400))
})

test('zarządzanie rolami: bez samowolnego awansu, administrator bez ról uprzywilejowanych, ostatni właściciel zostaje',()=>{
  const g=swiat()
  assert.throws(()=>g.nadajRole('ola',{org:'studio',konto:'ola',rola:'trener'}),kod(403))
  assert.throws(()=>g.nadajRole('tomek',{org:'studio',konto:'iza',rola:'zawodnik'}),kod(403))
  assert.throws(()=>g.nadajRole('adam',{org:'studio',konto:'adam',rola:'wlasciciel'}),kod(403))
  assert.throws(()=>g.utworzKonto('ewa',{id:'x1',nazwa:'X'}),kod(403))
  g.nadajRole('ewa',{org:'studio',konto:'iza',rola:'administrator'})
  g.nadajRole('iza',{org:'studio',konto:'adam',rola:'pracownik'})
  for(const rola of ['wlasciciel','administrator'])assert.throws(()=>g.nadajRole('iza',{org:'studio',konto:'adam',rola}),kod(403))
  assert.throws(()=>g.odbierzRole('iza',{org:'studio',konto:'ewa',rola:'wlasciciel',powod:'przejęcie'}),kod(403))
  assert.throws(()=>g.nadajRole('ewa',{org:'platforma',konto:'ewa',rola:'operator'}),kod(403))
  assert.throws(()=>g.nadajRole('ewa',{org:'studio',konto:'ola',rola:'operator'}),kod(400))
  assert.throws(()=>g.odbierzRole('ewa',{org:'studio',konto:'ewa',rola:'wlasciciel',powod:'odejście'}),kod(409))
  assert.throws(()=>g.odbierzRole('op',{org:'platforma',konto:'op',rola:'operator',powod:'odejście'}),kod(409))
  g.nadajRole('ewa',{org:'studio',konto:'adam',rola:'wlasciciel'})
  g.odbierzRole('ewa',{org:'studio',konto:'ewa',rola:'wlasciciel',powod:'odejście'})
  assert.throws(()=>g.nadajRole('ewa',{org:'studio',konto:'iza',rola:'trener'}),kod(403))
  g.nadajRole('op',{org:'klub',konto:'iza',rola:'zawodnik'})
})

test('trener widzi dane tylko przy aktywnej relacji i zgodzie na dany zakres',()=>{
  const g=swiat()
  assert.equal(czyta(g),false)
  assert.equal(g.moze({konto:'tomek',rola:'trener',org:'studio',akcja:'podopieczny.czytaj',cel:'ola',zakres:'treningi'}).powod,'brak zgody')
  assert.throws(()=>g.udzielZgody('tomek',{org:'studio',odbiorca:'tomek',zakresy:['treningi'],tekst:'zgoda-v1'}),kod(403))
  assert.throws(()=>g.udzielZgody('ewa',{org:'studio',odbiorca:'tomek',zakresy:['treningi'],tekst:'zgoda-v1'}),kod(403))
  assert.throws(()=>g.udzielZgody(SYSTEM,{org:'studio',odbiorca:'tomek',zakresy:['treningi'],tekst:'zgoda-v1'}),kod(403))
  assert.throws(()=>g.udzielZgody('ola',{org:'studio',odbiorca:'ewa',zakresy:['treningi'],tekst:'zgoda-v1'}),kod(403))
  for(const zakresy of [[],['wszystko'],['plan','plan'],'plan'])assert.throws(()=>g.udzielZgody('ola',{org:'studio',odbiorca:'tomek',zakresy,tekst:'zgoda-v1'}),kod(400))
  g.udzielZgody('ola',{org:'studio',odbiorca:'tomek',zakresy:['treningi','plan'],tekst:'zgoda-v1'})
  assert.equal(czyta(g),true)
  assert.equal(czyta(g,'tetno'),false)
  assert.equal(czyta(g,'zywienie'),false)
  assert.equal(g.moze({konto:'tomek',rola:'trener',org:'studio',akcja:'podopieczny.plan',cel:'ola'}).ok,true)
  assert.deepEqual(g.podopieczni('tomek','studio','treningi'),['ola'])
  assert.deepEqual(g.podopieczni('tomek','studio','tetno'),[])
  assert.equal(czyta(g,'treningi','tomek','ola','klub'),false)
  for(const konto of ['ewa','adam','iza','op'])assert.equal(czyta(g,'treningi',konto),false)
  assert.equal(g.moze({konto:'ewa',rola:'wlasciciel',org:'studio',akcja:'studio.klienci'}).ok,true)
  assert.equal(g.moze({konto:'ola',rola:'zawodnik',org:'studio',akcja:'wlasne.czytaj',cel:'tomek'}).ok,false)
  assert.equal(g.moze({konto:'ola',rola:'zawodnik',org:'studio',akcja:'wlasne.czytaj'}).ok,true)
  for(const zle of [{akcja:'wszystko'},{org:'../x'},{konto:{}}]){
    assert.equal(g.moze({konto:'tomek',rola:'trener',org:'studio',akcja:'podopieczny.czytaj',cel:'ola',zakres:'treningi',...zle}).ok,false)
  }
})

test('zgody są wersjonowane: cofnięcie i ponowienie tworzą kolejne wersje, historia jest pełna',()=>{
  const g=swiat()
  const q={org:'studio',odbiorca:'tomek',zakresy:['treningi']}
  g.udzielZgody('ola',{...q,tekst:'zgoda-v1'})
  assert.throws(()=>g.udzielZgody('ola',{...q,tekst:'zgoda-v1'}),kod(409))
  g.udzielZgody('ola',{...q,tekst:'zgoda-v2'})
  g.cofnijZgody('ola',q)
  assert.equal(czyta(g),false)
  assert.throws(()=>g.cofnijZgody('ola',q),kod(404))
  assert.throws(()=>g.cofnijZgody('tomek',q),kod(404))
  g.udzielZgody('ola',{...q,tekst:'zgoda-v2'})
  assert.equal(czyta(g),true)
  assert.deepEqual(g.zgody('ola',{org:'studio',zawodnik:'ola'}).map(z=>[z.wersja,z.stan,z.tekst]),
    [[1,'udzielona','zgoda-v1'],[2,'udzielona','zgoda-v2'],[3,'cofnieta','zgoda-v2'],[4,'udzielona','zgoda-v2']])
  assert.throws(()=>g.zgody('tomek',{org:'studio',zawodnik:'ola'}),kod(403))
  assert.throws(()=>g.zgody('ewa',{org:'studio',zawodnik:'ola'}),kod(403))
})

test('koniec relacji, utrata roli i zawieszenie konta odcinają dostęp i podnoszą rewizję obu stron',()=>{
  const g=swiat()
  const zgoda=()=>g.udzielZgody('ola',{org:'studio',odbiorca:'tomek',zakresy:['treningi','tetno'],tekst:'zgoda-v1'})
  const rew=()=>[g.kontekst('ola').rewizja,g.kontekst('tomek').rewizja]
  zgoda()
  let [a,b]=rew()
  g.rozlaczZTrenerem('tomek',{org:'studio',zawodnik:'ola',trener:'tomek',powod:'koniec współpracy'})
  assert.equal(czyta(g),false)
  assert.ok(rew()[0]>a&&rew()[1]>b)
  assert.deepEqual(g.zgody('ola',{org:'studio',zawodnik:'ola'}).filter(z=>z.wersja===2).map(z=>z.stan),['cofnieta','cofnieta'])
  g.polaczZTrenerem('ewa',{org:'studio',zawodnik:'ola',trener:'tomek'})
  assert.equal(czyta(g),false,'nowa relacja nie wskrzesza dawnej zgody')
  zgoda()
  assert.equal(czyta(g),true)
  g.odbierzRole('ewa',{org:'studio',konto:'tomek',rola:'trener',powod:'zmiana grafiku'})
  assert.equal(czyta(g),false)
  assert.throws(()=>zgoda(),kod(403))
  g.nadajRole('ewa',{org:'studio',konto:'tomek',rola:'trener'})
  assert.equal(czyta(g),false,'przywrócona rola nie przywraca relacji ani zgody')
  g.polaczZTrenerem('ewa',{org:'studio',zawodnik:'ola',trener:'tomek'})
  zgoda()
  ;[a,b]=rew()
  g.zawiesKonto('op',{id:'tomek',powod:'weryfikacja'})
  assert.equal(czyta(g),false)
  assert.deepEqual(g.kontekst('tomek').role,[])
  assert.ok(rew()[1]>b)
  assert.throws(()=>g.nadajRole('tomek',{org:'studio',konto:'iza',rola:'zawodnik'}),kod(403))
  assert.throws(()=>g.zawiesKonto('op',{id:'op',powod:'pomyłka'}),kod(403))
  g.przywrocKonto('op',{id:'tomek'})
  assert.equal(czyta(g),true,'zawieszenie nie kasuje zgód zawodnika')
  g.odbierzRole('ola',{org:'studio',konto:'ola',rola:'zawodnik',powod:'rezygnacja'})
  assert.equal(czyta(g),false)
  assert.deepEqual(g.podopieczni('tomek','studio','treningi'),[])
})

test('historia członkostwa pokazuje każdą zmianę z autorem i powodem, tylko uprawnionym',()=>{
  const g=swiat()
  g.odbierzRole('ewa',{org:'studio',konto:'tomek',rola:'trener',powod:'urlop'})
  g.nadajRole('ewa',{org:'studio',konto:'tomek',rola:'trener'})
  const h=g.historiaCzlonkostwa('ewa',{org:'studio',konto:'tomek'})
  assert.deepEqual(h.map(x=>[x.typ,x.rola,x.powod,x.autor]),[['czlonkostwo.nadane','trener',null,'ewa'],
    ['czlonkostwo.odebrane','trener','urlop','ewa'],['czlonkostwo.nadane','trener',null,'ewa']])
  assert.deepEqual(g.historiaCzlonkostwa('tomek',{org:'studio',konto:'tomek'}),h)
  assert.throws(()=>g.historiaCzlonkostwa('ola',{org:'studio',konto:'tomek'}),kod(403))
  assert.throws(()=>g.historiaCzlonkostwa('adam',{org:'studio',konto:'tomek'}),kod(403))
  assert.throws(()=>g.czlonkowie('ola','studio'),kod(403))
  assert.deepEqual(g.czlonkowie('ewa','studio').map(c=>c.konto+':'+c.rola),['ewa:wlasciciel','ola:zawodnik','tomek:trener'])
})

test('klucz ponowienia: ta sama operacja jest obojętna, inna treść pod tym kluczem to 409',()=>{
  const g=swiat()
  const q={org:'studio',odbiorca:'tomek',zakresy:['plan'],tekst:'zgoda-v1'}
  assert.deepEqual(g.udzielZgody('ola',q,'k1'),{powtorzenie:false,zdarzenia:1})
  const nr=g.stan().nr
  assert.deepEqual(g.udzielZgody('ola',q,'k1'),{powtorzenie:true,zdarzenia:0})
  assert.equal(g.stan().nr,nr)
  assert.throws(()=>g.udzielZgody('ola',{...q,zakresy:['tetno']},'k1'),kod(409))
  assert.throws(()=>g.cofnijZgody('ola',{org:'studio',odbiorca:'tomek',zakresy:['plan']},'k1'),kod(409))
  g.cofnijZgody('ola',{org:'studio',odbiorca:'tomek',zakresy:['plan']},'k2')
  assert.deepEqual(g.udzielZgody('ola',q,'k1'),{powtorzenie:true,zdarzenia:0},'ponowienie po cofnięciu nie przywraca zgody')
  assert.equal(czyta(g,'plan'),false)
  g.nadajRole('ewa',{org:'studio',konto:'iza',rola:'zawodnik'},'k1')
  for(const k of ['','a b','x'.repeat(97),5])assert.throws(()=>g.nadajRole('ewa',{org:'studio',konto:'adam',rola:'zawodnik'},k),kod(400))
})

test('kontrakt zdarzeń: zamknięty katalog, stała koperta, kanoniczna postać',()=>{
  assert.equal(TYPY.length,14)
  assert.deepEqual(ROLE.length,7)
  assert.equal(kanon({b:1,a:[{d:2,c:1}]}),'{"a":[{"c":1,"d":2}],"b":1}')
  const z={id:'a'.repeat(64),typ:'czlonkostwo.nadane',schemat:1,org:'studio',podmiot:'ola',autor:'ewa',czas:t0,dane:{rola:'trener'},zadanie:null}
  sprawdzKoperte(z)
  for(const zm of [{typ:'konto.usuniete'},{typ:'__proto__'},{schemat:2},{org:null},{podmiot:'system'},{autor:'Ewa'},{czas:-1},{czas:1.5},
    {dane:{rola:'szef'}},{dane:{rola:'trener',extra:1}},{dane:[]},{id:'x'},{zadanie:'x'},{dodatkowe:1}]){
    assert.throws(()=>sprawdzKoperte({...z,...zm}),kod(400),JSON.stringify(zm))
  }
  assert.equal(etykieta('  Ola  '),'Ola')
  assert.equal(idKonta('system'),false)
  const g=swiat()
  const lista=g.zdarzenia({limit:5000})
  assert.ok(lista.every(e=>TYPY.includes(e.typ)&&e.schemat===1))
  assert.deepEqual(g.zdarzenia({org:'studio',podmiot:'ola'}).map(e=>e.typ),['czlonkostwo.nadane','relacja.utworzona'])
  assert.equal(g.zdarzenia({od:lista.at(-1).nr}).length,0)
  assert.equal(AKCJE.length,13)
  assert.equal(ZAKRESY.length,6)
})

test('mapa źródeł: każda domena ma jednego właściciela zgodnie z decyzją dyrekcji',()=>{
  assert.equal(new Set(MAPA.map(w=>w.domena)).size,MAPA.length)
  for(const w of MAPA){
    assert.equal(MODULY.filter(m=>mozePisac(m,w.domena)).length,1,w.domena)
    assert.ok(mozeCzytac(w.wlasciciel,w.domena)&&w.port)
  }
  const wlasnosc=m=>MAPA.filter(w=>w.wlasciciel===m&&w.stan==='ustalone').map(w=>w.domena)
  assert.deepEqual(wlasnosc('genesis'),['konta','role','organizacje','czlonkostwo','relacje-trenerskie','zgody','autoryzacja','audyt-uprawnien'])
  assert.deepEqual(wlasnosc('one'),['dziennik-aktywnosci','importy','plany-treningowe','coach-pro','skrzynka','cele','studio-os','rezerwacje','karnety'])
  assert.deepEqual(wlasnosc('heritage'),['spolecznosc','profile-spolecznosciowe','znajomi','obserwujacy','odznaki','wyzwania','pojedynki','dobroczynnosc','miasto-dobra'])
  assert.deepEqual(wlasnosc('world'),['wyniki-wirtualne','historia-gry','osiagniecia-gry'])
  assert.equal(mozePisac('heritage','dziennik-aktywnosci'),false)
  assert.equal(mozeCzytac('heritage','dziennik-aktywnosci'),true)
  assert.equal(mozePisac('heritage','skrzynka'),false)
  assert.equal(mozePisac('world','dziennik-aktywnosci'),false)
  assert.equal(mozeCzytac('world','dziennik-aktywnosci'),false)
  assert.equal(mozeCzytac('heritage','zywienie'),false)
  assert.deepEqual(doDecyzji(),['sesje','zywienie','pomiary-fit'])
  assert.deepEqual(doWygaszenia().map(w=>w.domena),['konta','role','czlonkostwo','relacje-trenerskie','zgody','skrzynka','cele','spolecznosc','odznaki','wyzwania','dobroczynnosc'])
  assert.throws(()=>zrodlo('platnosci'),kod(404))
  assert.ok(Object.isFrozen(MAPA)&&Object.isFrozen(MAPA[0])&&Object.isFrozen(MAPA[0].czytaja))
})

test('solo trener świadomie zakłada organizację, zostaje właścicielem i nie widzi danych zawodników bez zgody',()=>{
  const g=swiat()
  assert.throws(()=>g.zalozOrganizacje(SYSTEM,{id:'solo',nazwa:'Solo'}),kod(403))
  assert.throws(()=>g.zalozOrganizacje('iza',{id:'studio',nazwa:'Zajęte'}),kod(409))
  assert.throws(()=>g.zalozOrganizacje('iza',{id:'platforma',nazwa:'P'}),kod(400))
  assert.deepEqual(g.zalozOrganizacje('iza',{id:'solo',nazwa:'Trener Iza',trener:true},'z1'),{powtorzenie:false,zdarzenia:3})
  assert.deepEqual(g.zalozOrganizacje('iza',{id:'solo',nazwa:'Trener Iza',trener:true},'z1'),{powtorzenie:true,zdarzenia:0})
  assert.deepEqual(g.kontekst('iza').role,[{org:'solo',rola:'trener'},{org:'solo',rola:'wlasciciel'}])
  g.zalozOrganizacje('adam',{id:'adam2',nazwa:'Bez roli trenera'})
  assert.deepEqual(g.kontekst('adam').role.filter(r=>r.org==='adam2'),[{org:'adam2',rola:'wlasciciel'}])
  g.nadajRole('iza',{org:'solo',konto:'ola',rola:'zawodnik'})
  g.polaczZTrenerem('iza',{org:'solo',zawodnik:'ola',trener:'iza'})
  assert.equal(czyta(g,'treningi','iza','ola','solo'),false,'właściciel i trener w jednej osobie nadal potrzebuje zgody')
  g.udzielZgody('ola',{org:'solo',odbiorca:'iza',zakresy:['plan'],tekst:'zgoda-v1'})
  assert.equal(g.moze({konto:'iza',rola:'trener',org:'solo',akcja:'podopieczny.plan',cel:'ola'}).ok,true)
  assert.equal(czyta(g,'treningi','iza','ola','solo'),false)
  for(let i=0;i<4;i++)g.zalozOrganizacje('iza',{id:'solo'+i,nazwa:'Kolejna '+i})
  assert.throws(()=>g.zalozOrganizacje('iza',{id:'solo9',nazwa:'Za dużo'}),kod(429))
})

test('zmiana trenera i odejście z organizacji: stare zgody wygasają, nowy trener niczego nie dziedziczy',()=>{
  const g=swiat()
  g.nadajRole('ewa',{org:'studio',konto:'iza',rola:'trener'})
  g.udzielZgody('ola',{org:'studio',odbiorca:'tomek',zakresy:['plan','treningi','tetno'],tekst:'zgoda-v1'})
  assert.throws(()=>g.zmienTrenera('ola',{org:'studio',zawodnik:'ola',z:'tomek',na:'iza'}),kod(403))
  assert.throws(()=>g.zmienTrenera('ewa',{org:'studio',zawodnik:'ola',z:'tomek',na:'adam'}),kod(409))
  assert.throws(()=>g.zmienTrenera('ewa',{org:'studio',zawodnik:'ola',z:'iza',na:'tomek'}),kod(404))
  const rew=['ola','tomek','iza'].map(k=>g.kontekst(k).rewizja)
  g.zmienTrenera('ewa',{org:'studio',zawodnik:'ola',z:'tomek',na:'iza'})
  assert.ok(['ola','tomek','iza'].every((k,i)=>g.kontekst(k).rewizja>rew[i]))
  assert.equal(czyta(g,'treningi','tomek'),false)
  assert.equal(czyta(g,'treningi','iza'),false)
  assert.deepEqual(g.trenerzy('ola',{org:'studio',zawodnik:'ola'}),['iza'])
  assert.deepEqual(g.zgody('ola',{org:'studio',zawodnik:'ola'}).filter(z=>z.odbiorca==='tomek'&&z.wersja===2).map(z=>z.stan),
    ['cofnieta','cofnieta','cofnieta'],'powrót do dawnego trenera nie może ożywić starych zgód')
  g.udzielZgody('ola',{org:'studio',odbiorca:'iza',zakresy:['treningi'],tekst:'zgoda-v1'})
  g.nadajRole('adam',{org:'klub',konto:'ola',rola:'zawodnik'})
  assert.throws(()=>g.opuscOrganizacje('ewa',{org:'studio'}),kod(409))
  assert.throws(()=>g.opuscOrganizacje('adam',{org:'studio'}),kod(404))
  assert.deepEqual(g.opuscOrganizacje('ola',{org:'studio'}),{powtorzenie:false,zdarzenia:3})
  assert.deepEqual(g.kontekst('ola').role,[{org:'klub',rola:'zawodnik'}],'członkostwo w drugiej organizacji zostaje')
  assert.equal(czyta(g,'treningi','iza'),false)
  assert.deepEqual(g.podopieczni('iza','studio','treningi'),[])
  assert.deepEqual(g.historiaCzlonkostwa('ola',{org:'studio',konto:'ola'}).map(h=>[h.typ,h.powod]),
    [['czlonkostwo.nadane',null],['czlonkostwo.odebrane','odejście z organizacji']])
  g.opuscOrganizacje('iza',{org:'studio',powod:'koniec umowy'})
  assert.deepEqual(g.kontekst('iza').role,[])
})
