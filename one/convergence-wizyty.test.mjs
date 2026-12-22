import test from 'node:test'
import assert from 'node:assert/strict'
import {SYSTEM} from './genesis/genesis.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'

// Odejście osoby, która ma w studiu rezerwację, miejsce w kolejce albo trwającą wizytę. Historia wizyt jest
// dziennikiem odtwarzanym przy starcie, więc były klient nie może zatrzymać serwera ani blokować miejsca innym.
const ORG='bm'
async function swiat(t){
  const s=srodowisko(t)
  const zasiej=g=>{
    if(g.spis(SYSTEM).konta.length)return
    for(const id of ['ewa','igor','kuba','lena'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
    g.utworzOrganizacje(SYSTEM,{id:ORG,nazwa:'Organizacja syntetyczna',wlasciciel:'ewa'})
    for(const konto of ['igor','kuba','lena'])g.nadajRole('ewa',{org:ORG,konto,rola:'zawodnik'})
  }
  const x={s,g:await s.start(zasiej)}
  x.ewa=()=>s.zaloguj('ewa',ORG,'wlasciciel')
  x.studio=async()=>s.ok('studio',{},await x.ewa())
  x.zajecia=async(id='rano')=>(await x.studio()).zajecia.find(z=>z.id===id)
  // Panel studia wysyła numer cyklu, żeby stare żądanie nie ruszyło nowej rezerwacji.
  // Do kolejki zapisuje się sam zawodnik, resztę robi obsługa.
  x.post=async(typ,klient,dodatek={})=>{
    const cykl=(await x.zajecia()).cykle[klient]??0
    return (await (typ==='czekaj'?s.post(typ,{zajecia:'rano',cykl},await s.zaloguj(klient,ORG,'zawodnik')):
      s.post(typ,{zajecia:'rano',klient,cykl,...dodatek},await x.ewa()))).s
  }
  x.odejdz=konto=>x.g.opuscOrganizacje(konto,{org:ORG})
  x.wroc=konto=>x.g.nadajRole('ewa',{org:ORG,konto,rola:'zawodnik'})
  x.restart=async(zmien=()=>{})=>{await s.stop();x.g=await s.start(zmien)}
  assert.equal((await x.zajecia()).limit,1,'jedno miejsce, więc blokada od razu boli innych')
  return x
}

test('odejście z rezerwacją: serwer wstaje, miejsce się zwalnia, pierwsza osoba z kolejki wchodzi',async t=>{
  for(const wylaczony of [false,true]){
    const x=await swiat(t)
    assert.deepEqual([await x.post('rezerwuj','igor'),await x.post('czekaj','kuba'),await x.post('czekaj','lena')],[200,200,200])
    if(wylaczony)await x.restart(g=>g.opuscOrganizacje('igor',{org:ORG}))
    else x.odejdz('igor')
    const {lista,kolejka}=await x.zajecia()
    assert.deepEqual([lista,kolejka],[['kuba'],['lena']],wylaczony?'odejście przy wyłączonym One':'odejście na żywo')
    await x.restart()
    assert.deepEqual((await x.zajecia()).lista,['kuba'],'ten sam stan po kolejnym restarcie')
    // Powrót nie przywraca rezerwacji, ale pozwala zapisać się od nowa.
    x.wroc('igor')
    assert.deepEqual((await x.zajecia()).lista,['kuba'])
    assert.equal(await x.post('czekaj','igor'),200)
    await x.restart()
    assert.deepEqual((await x.zajecia()).kolejka,['lena','igor'])
  }
})

test('odejście z kolejki: nie zatrzymuje zwolnienia miejsca przez kogoś innego',async t=>{
  const x=await swiat(t)
  for(const [typ,kto] of [['rezerwuj','igor'],['czekaj','kuba'],['czekaj','lena']])assert.equal(await x.post(typ,kto),200)
  x.odejdz('kuba')
  assert.deepEqual((await x.zajecia()).kolejka,['lena'],'oczekujący od razu widzą swoją prawdziwą pozycję')
  assert.equal(await x.post('zwolnij','igor'),200)
  assert.deepEqual((await x.zajecia()).lista,['lena'])
  // Kilka osób naraz, w tym oczekująca i zapisana.
  assert.equal(await x.post('czekaj','igor'),200)
  x.odejdz('lena')
  x.odejdz('igor')
  assert.deepEqual([(await x.zajecia()).lista,(await x.zajecia()).kolejka??[]],[[],[]])
  await x.restart()
  assert.deepEqual((await x.zajecia()).lista,[])
})

test('odejście w trakcie wizyty: stanowisko wraca do użytku, odbyta wizyta zostaje w historii studia',async t=>{
  const x=await swiat(t)
  const [stanowisko]=(await x.studio()).stanowiska
  assert.deepEqual([await x.post('rezerwuj','igor'),await x.post('obecnosc','igor'),await x.post('rozpocznij','igor',{stanowisko:stanowisko.id})],[200,200,200])
  const wolne=async()=>(await x.studio()).stanowiska.find(w=>w.id===stanowisko.id).wolne
  assert.equal(await wolne(),false)
  x.odejdz('igor')
  assert.equal(await wolne(),true)
  assert.deepEqual((await x.zajecia()).obecni,['igor'],'obecność to fakt, liczby studia się nie zmieniają')
  await x.restart()
  assert.deepEqual([await wolne(),(await x.zajecia()).obecni],[true,['igor']])
  // Powrót na żywo i start serwera liczą wykorzystane wejścia tak samo.
  const wejscia=async()=>(await x.studio()).klienci.find(k=>k.id==='igor').wejscia
  x.wroc('igor')
  const poPowrocie=await wejscia()
  await x.restart()
  assert.deepEqual([poPowrocie,await wejscia()],[3,3])
})

test('cofnięty zegar: niedokończona wizyta czeka na zamknięcie, serwer wstaje',async t=>{
  const x=await swiat(t)
  assert.deepEqual([await x.post('rezerwuj','igor'),await x.post('obecnosc','igor'),await x.post('rozpocznij','igor')],[200,200,200])
  const teraz=Date.now
  try{
    await x.restart(g=>{g.opuscOrganizacje('igor',{org:ORG});Date.now=()=>teraz()-60_000})
  }catch(e){
    Date.now=teraz
    throw e
  }
  Date.now=teraz
  await x.restart()
  assert.equal((await x.zajecia()).sesje[0].koniec!==null,true)
})

test('zajęcia, które już się odbyły, pozostają bez zmian po odejściu uczestnika',async t=>{
  const x=await swiat(t),dzien=ms=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(ms),dzis=dzien(Date.now())
  assert.equal((await x.s.post('cyklGrafiku',{wzor:'rano',od:dzis,tygodnie:2,wyjatki:[]},await x.ewa())).s,200)
  const wtedy='rano-'+dzis,potem='rano-'+dzien(Date.now()+7*86400000)
  for(const zajecia of [wtedy,potem])assert.equal((await x.s.post('rezerwuj',{zajecia,klient:'igor',cykl:0},await x.ewa())).s,200)
  const teraz=Date.now
  try{
    // One zapamiętuje zegar przy starcie, więc dwa dni mijają razem z restartem.
    Date.now=()=>teraz()+2*86400000
    await x.restart()
    x.odejdz('igor')
    assert.deepEqual([(await x.zajecia(wtedy)).lista,(await x.zajecia(potem)).lista],[['igor'],[]])
  }finally{Date.now=teraz}
})
