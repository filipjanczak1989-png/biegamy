import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {srodowisko} from './convergence/srodowisko.mjs'

// Decyzja z 22.12.2026: moderują wyznaczone osoby z ograniczonymi uprawnieniami. Genesis mówi, kto jest wyznaczony
// i w jakim zakresie, a kolejka i decyzje należą do Heritage.
test('moderacja: kolejkę otwiera wyznaczenie, a nie rola, i nic więcej za nim nie idzie',async t=>{
  const s=srodowisko(t,{docelowy:true})
  await s.start()
  const z={},one={}
  for(const id of ['wiola','ania','ela','ola','ula'])z[id]=await s.zarejestruj(id,'Konto '+id)
  await s.toz(z.wiola,{typ:'zaloz',id:'las',nazwa:'Las',rodzaj:'klub',klucz:'o'})
  const wejdz=async(id,rola='zawodnik')=>one[id]=(await s.toz(z[id],{typ:'wejdz',org:'las',rola})).sesja
  const wl=q=>s.cmd(z.wiola,'las','wlasciciel',q)
  for(const id of ['ania','ela','ola','ula']){
    await wl({typ:'zapros',konto:id,rola:'zawodnik',klucz:'z-'+id})
    await s.toz(z[id],{typ:'odpowiedz',org:'las',rola:'zawodnik',tak:true,klucz:'o-'+id})
    await wejdz(id)
    await s.ok('importuj',{},one[id])
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},one[id])
    await s.her(one[id],{typ:'profil',nazwa:'Profil '+id,widok:'publiczny',klucz:'p-'+id})
  }
  await wejdz('wiola','wlasciciel')
  await s.her(one.ela,{typ:'post',tresc:'Treść zgłoszona',widok:'publiczny',klucz:'w'})
  const wpis=(await s.her(one.ania,{typ:'stan'})).wpisy[0]
  await s.her(one.ania,{typ:'zglos',id:wpis.id,powod:'spam',klucz:'g'})
  const kolejka=async id=>(await s.post('heritage',{typ:'kolejka'},one[id]))
  for(const id of ['wiola','ania','ola'])assert.deepEqual([(await kolejka(id)).s,(await s.her(one[id],{typ:'uprawnienia'}))],[403,{moderacja:false}],id)
  // Wyznacza właściciel. Nikt inny, także wyznaczona osoba, nie rozszerza listy.
  assert.equal((await s.wejscie({typ:'polecenie',zeton:z.ania,org:'las',rola:'zawodnik',q:{typ:'wyznaczModeratora',konto:'ania',zakres:'wszystko',klucz:'m0'}})).s,403)
  assert.equal((await s.wejscie({typ:'polecenie',zeton:z.wiola,org:'las',rola:'wlasciciel',q:{typ:'wyznaczModeratora',konto:'ola',klucz:'m1'}})).s,400,'zakresu nie zgadujemy')
  await wl({typ:'wyznaczModeratora',konto:'ola',zakres:'wszystko',klucz:'m1'})
  assert.deepEqual((await wl({typ:'moderatorzy'})).map(m=>[m.konto,m.nazwa,m.zakres]),[['ola','Konto ola','wszystko']])
  assert.equal((await s.post('wlasne',{},one.ola)).s,401,'zmiana uprawnień wymaga nowej sesji')
  await wejdz('ola')
  const lista=(await kolejka('ola')).j
  assert.deepEqual(lista.zgloszenia.map(x=>[x.tresc,x.powody]),[['Treść zgłoszona','spam']])
  assert.ok(!JSON.stringify(lista).includes('ania'),'moderator nie widzi, kto zgłosił')
  assert.equal((await kolejka('wiola')).s,403,'właścicielka bez wyznaczenia nadal nie moderuje')
  for(const [typ,q] of [['studio',{}],['plan',{}],['raportSerii',{cel:'ela'}]])assert.notEqual((await s.post(typ,q,one.ola)).s,200,typ)
  for(const q of [{typ:'czlonkowie'},{typ:'moderatorzy'},{typ:'wyznaczModeratora',konto:'ula',zakres:'zdjecia',klucz:'m2'}])assert.equal((await s.wejscie({typ:'polecenie',zeton:z.ola,org:'las',rola:'zawodnik',q})).s,403,q.typ)
  await s.her(one.ola,{typ:'decyzja',id:wpis.id,komentarz:null,ukryty:true,powod:'reklama',nr:0,wersja:0})
  assert.deepEqual((await s.her(one.ania,{typ:'stan'})).wpisy,[],'decyzja działa')
  // Moderator nie ocenia własnych treści.
  await s.her(one.ola,{typ:'post',tresc:'Wpis moderatorki',widok:'publiczny',klucz:'w2'})
  const wlasny=(await s.her(one.ania,{typ:'stan'})).wpisy[0]
  await s.her(one.ania,{typ:'zglos',id:wlasny.id,powod:'inne',klucz:'g2'})
  assert.deepEqual((await kolejka('ola')).j.zgloszenia.map(x=>x.tresc),['Treść zgłoszona'])
  // Rezygnacja i odejście zamykają kolejkę od razu.
  await s.cmd(z.ola,'las','zawodnik',{typ:'odwolajModeratora',konto:'ola',powod:'rezygnacja',klucz:'m3'})
  await wejdz('ola')
  assert.equal((await kolejka('ola')).s,403)
  await wl({typ:'wyznaczModeratora',konto:'ula',zakres:'wszystko',klucz:'m4'})
  await wejdz('ula')
  assert.equal((await kolejka('ula')).s,200)
  await s.toz(z.ula,{typ:'polecenie',org:'las',rola:'zawodnik',q:{typ:'opusc',klucz:'x'}})
  assert.equal((await kolejka('ula')).s,401)
  assert.deepEqual(await wl({typ:'moderatorzy'}),[])
})

test('moderacja: zakres „tylko zdjęcia" nie otwiera zgłoszeń, a zmiana zakresu działa po nowym wejściu',async t=>{
  const s=srodowisko(t,{docelowy:true})
  await s.start()
  const z={}
  for(const id of ['wiola','ania','ola'])z[id]=await s.zarejestruj(id,'Konto '+id)
  await s.toz(z.wiola,{typ:'zaloz',id:'las',nazwa:'Las',rodzaj:'klub',klucz:'o'})
  const wl=q=>s.cmd(z.wiola,'las','wlasciciel',q)
  const wejdz=async id=>(await s.toz(z[id],{typ:'wejdz',org:'las',rola:'zawodnik'})).sesja
  for(const id of ['ania','ola']){
    await wl({typ:'zapros',konto:id,rola:'zawodnik',klucz:'z-'+id})
    await s.toz(z[id],{typ:'odpowiedz',org:'las',rola:'zawodnik',tak:true,klucz:'o-'+id})
  }
  const ania=await wejdz('ania')
  await s.ok('importuj',{},ania)
  await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},ania)
  await s.her(ania,{typ:'profil',nazwa:'Ania',widok:'publiczny',klucz:'p'})
  await s.her(ania,{typ:'post',tresc:'Wpis ze zdjęciem',widok:'publiczny',klucz:'w'})
  const wpis=(await s.her(ania,{typ:'stan'})).wpisy[0]
  const jpeg=readFileSync(new URL('widoki/konta.jpg',import.meta.url)).toString('base64')
  const foto=async klucz=>{
    const rewizja=(await s.ok('kontekst',{},ania)).rewizja
    const r=await fetch(s.adres()+'/v1/foto',{method:'POST',headers:{origin:s.adres(),'content-type':'application/json'},body:JSON.stringify({typ:'heritage',q:{typ:'dodajFoto',jpeg,id:wpis.id,klucz},sesja:ania,rewizja})})
    assert.equal(r.status,200)
  }
  await foto('f1')
  // Ola musi mieć profil, żeby zgłosić wpis. Zgłasza przed wyznaczeniem.
  const przed=await wejdz('ola')
  await s.ok('importuj',{},przed)
  await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},przed)
  await s.her(przed,{typ:'profil',nazwa:'Ola',widok:'publiczny',klucz:'p'})
  await s.her(przed,{typ:'zglos',id:wpis.id,powod:'spam',klucz:'g'})
  await wl({typ:'wyznaczModeratora',konto:'ola',zakres:'zdjecia',klucz:'m1'})
  let ola=await wejdz('ola')
  let k=await s.her(ola,{typ:'kolejka'})
  assert.deepEqual([k.zdjecia.length,k.zgloszenia],[1,[]],'zgłoszenia są poza zakresem i nie znikają po cichu z kolejki innych')
  const decyzja={typ:'decyzja',id:wpis.id,komentarz:null,ukryty:true,powod:'reklama',nr:0,wersja:wpis.rewizja??0}
  assert.equal((await s.post('heritage',decyzja,ola)).s,403,'ukrycie wpisu wymaga szerszego zakresu')
  await s.her(ola,{typ:'ocenFoto',id:k.zdjecia[0].id,tak:true})
  await wl({typ:'wyznaczModeratora',konto:'ola',zakres:'wszystko',klucz:'m2'})
  assert.equal((await s.post('heritage',{typ:'kolejka'},ola)).s,401)
  ola=await wejdz('ola')
  k=await s.her(ola,{typ:'kolejka'})
  assert.deepEqual([k.zdjecia.length,k.zgloszenia.map(x=>x.tresc)],[0,['Wpis ze zdjęciem']])
  await wl({typ:'wyznaczModeratora',konto:'ola',zakres:'zdjecia',klucz:'m3'})
  ola=await wejdz('ola')
  assert.equal((await s.post('heritage',decyzja,ola)).s,403,'zawężenie działa')
})

test('drugi składnik: rola z dostępem do cudzych danych nie otwiera się samym hasłem',async t=>{
  const s=srodowisko(t,{docelowy:true})
  await s.start()
  await s.zarejestruj('wiola','Wiola')
  const zaloguj=async poziom=>(await s.wejscie({typ:'zaloguj',dostawca:'test',dowod:s.dowod('sub-wiola',{poziom})})).j.zeton
  const haslo=await zaloguj('aal1'),kod=await zaloguj('aal2')
  await s.toz(haslo,{typ:'zaloz',id:'las',nazwa:'Las',rodzaj:'studio',klucz:'o'})
  await s.cmd(kod,'las','wlasciciel',{typ:'nadaj',konto:'wiola',rola:'trener',klucz:'t'})
  for(const rola of ['wlasciciel','trener'])assert.deepEqual([(await s.wejscie({typ:'wejdz',zeton:haslo,org:'las',rola})).s,(await s.wejscie({typ:'wejdz',zeton:kod,org:'las',rola})).s],[403,200],rola)
  assert.equal((await s.wejscie({typ:'polecenie',zeton:haslo,org:'las',rola:'wlasciciel',q:{typ:'czlonkowie'}})).s,403)
  await s.cmd(kod,'las','wlasciciel',{typ:'nadaj',konto:'wiola',rola:'zawodnik',klucz:'n'})
  // Zawodnikowi wystarcza hasło, ale takiej sesji nie da się przełączyć w rolę trenera wewnątrz One.
  for(const [poziom,oczekiwane] of [['aal1',403],['aal2',200]]){
    const {sesja}=await s.toz(await zaloguj(poziom),{typ:'wejdz',org:'las',rola:'zawodnik'})
    assert.equal((await s.post('zmien',{org:'las',rola:'trener'},sesja)).s,oczekiwane,poziom)
  }
})
