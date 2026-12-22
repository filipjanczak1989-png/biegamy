import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,cpSync,rmSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {srodowisko}=await modul('convergence/srodowisko')
const {SYSTEM,genesis}=await modul('genesis/genesis')
const {pozostalosci}=await modul('convergence/dane-osobowe')
const {plikiW,zrobKopie,odtworz,oczyscKopie,czytajRejestr,zapiszRejestr}=await modul('hosting/kopie')
const {POTWIERDZENIE}=await modul('convergence/tozsamosc')
test('B10 • jedna osoba w pięciu bazach, bieżąca i odłączona kopia',async t=>{
  const s=srodowisko(t,{docelowy:true}),g=await s.start(),z={},org='las'
  const k={wl:'kwwwwwwwwwww2',tr:'kttttttttttt2',a:'kaaaaaaaaaaa2',b:'kbbbbbbbbbbb2',mod:'kmmmmmmmmmmm2'}
  for(const id in k)z[id]=await s.zarejestruj(k[id],'QA '+id,'bb-'+id)
  const login=async id=>(await s.toz(z[id],{typ:'wejdz',org,rola:id==='wl'?'wlasciciel':id==='tr'?'trener':'zawodnik'})).sesja
  const wl=q=>s.cmd(z.wl,org,'wlasciciel',q)
  await s.toz(z.wl,{typ:'zaloz',id:org,nazwa:'QA Studio',rodzaj:'studio',klucz:'org'})
  for(const id of ['a','b','mod','tr']){
    const rola=id==='tr'?'trener':'zawodnik'
    await wl({typ:'zapros',konto:k[id],rola,klucz:'zap-'+id})
    await s.toz(z[id],{typ:'odpowiedz',org,rola,tak:true,klucz:'tak-'+id})
  }
  await wl({typ:'wyznaczModeratora',konto:k.mod,zakres:'zdjecia',klucz:'mod'})
  await wl({typ:'polacz',zawodnik:k.a,trener:k.tr,klucz:'para'})
  await s.ok('genesis',{typ:'udziel',odbiorca:k.tr,zakresy:['plan','treningi'],klucz:'zgoda'},await login('a'))
  const jutro=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(Date.now()+86400000)
  await s.ok('zlecBieg',{cel:k.a,data:jutro,typ:'Spokojny bieg',metry:8000,id:null,wersja:0},await login('tr'))
  const w=await login('wl'),studio=await s.ok('studio',{},w)
  assert.ok(studio.zajecia.length)
  await s.ok('rezerwuj',{zajecia:studio.zajecia[0].id,klient:k.a},w)
  const a=await login('a'),b=await login('b'),m=await login('mod'),druga=await login('a')
  async function dodaj(id,nazwa){
    await s.ok('importuj',{},id)
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},id)
    await s.her(id,{typ:'profil',nazwa,widok:'publiczny',klucz:'profil'})
    assert.ok((await s.her(id,{typ:'sport'})).historia.length)
    return (await s.her(id,{typ:'post',tresc:nazwa,widok:'publiczny',klucz:'post'})).wpisy.find(x=>x.tresc===nazwa).id
  }
  const id=await dodaj(a,'QA Usuwana'),inny=await dodaj(b,'QA Zostaje')
  const rewizja=(await s.ok('kontekst',{},a)).rewizja
  const jpeg=readFileSync('one/widoki/konta.jpg').toString('base64')
  const upload=await fetch(s.adres()+'/v1/foto',{method:'POST',headers:{origin:s.adres(),'content-type':'application/json'},
    body:JSON.stringify({typ:'heritage',sesja:a,rewizja,q:{typ:'dodajFoto',jpeg,id,klucz:'zdj'}})})
  assert.equal(upload.status,200)
  const [foto]=(await s.her(m,{typ:'kolejka'})).zdjecia
  await s.her(m,{typ:'ocenFoto',id:foto.id,tak:true})
  const obraz={typ:'pokazFoto',id,mini:true}
  assert.ok((await s.her(b,obraz)).jpeg)
  await s.her(a,{typ:'komentarz',id:inny,tresc:'QA Usun komentarz',klucz:'kom'})
  await s.her(b,{typ:'komentarz',id,tresc:'QA Odpowiedz',klucz:'kom'})
  assert.ok((await s.ok('skrzynka',{},a)).zdarzenia.length)
  const osoba=(typ,id,extra={})=>s.wejscie({typ,zeton:z[id],konto:k[id],dostawca:'test',dowod:s.dowod('bb-'+id),...extra})
  const kopia=await osoba('kopiaDanych','a')
  if(kopia.s!==200){
    const zamkniecie=await osoba('usunKonto','a',{klucz:'koniec',potwierdzenie:POTWIERDZENIE})
    console.log('Eksport HTTP',kopia.s,'usunięcie HTTP',zamkniecie.s,'gotowe',zamkniecie.j.gotowe,
      'dawna sesja HTTP',(await s.surowe('kontekst',{},a)).s)
    const sprawdz=()=>{
      const db=new DatabaseSync(s.pliki.heritage,{readOnly:true})
      try{
        console.log('Zdjęcia z danymi',db.prepare('SELECT count(*) n FROM hv_media WHERE autor=? AND obraz IS NOT NULL').get(k.a).n,
          'odznaki',db.prepare('SELECT count(*) n FROM heritage_medale WHERE konto=?').get(k.a).n)
      }finally{db.close()}
    }
    sprawdz()
    await s.stop();const restart=await s.start()
    sprawdz()
    const {daneOsobowe}=await modul('convergence/dane-osobowe')
    daneOsobowe(restart,{pliki:s.pliki}).kopia(k.b)
  }
  assert.equal(kopia.s,200)
  console.log('Sekcje',kopia.j.dane.map(x=>[x.sekcja,x.wiersze.length]))
  const tekst=JSON.stringify(kopia.j)
  for(const v of ['QA Usuwana','QA Usun komentarz','jpeg_base64','8000'])assert.ok(tekst.includes(v),v)
  assert.ok(!tekst.includes('QA Zostaje'))
  assert.ok(kopia.j.tozsamosc.zgody.length&&kopia.j.tozsamosc.role.length)
  assert.equal((await osoba('kopiaDanych','b',{konto:k.a})).s,403)
  const cel=mkdtempSync(join(tmpdir(),'blackbox-')),pliki={genesis:join(s.katalog,'genesis.sqlite'),...s.pliki}
  t.after(()=>rmSync(cel,{recursive:true,force:true}))
  const przed=zrobKopie({pliki,cel,commit:'bb'})
  const daleka=join(cel,'odlaczona')
  cpSync(przed.katalog,daleka,{recursive:true})
  const q={klucz:'koniec',potwierdzenie:POTWIERDZENIE}
  const r=await osoba('usunKonto','a',q)
  assert.deepEqual(r.j,{usuniete:true,gotowe:true})
  assert.equal((await osoba('usunKonto','a',q)).s,401)
  const rejestr=g.usuniecia(SYSTEM)
  zapiszRejestr(cel,rejestr)
  assert.deepEqual(pozostalosci(s.pliki,k.a),[])
  for(const sesja of [a,druga])assert.equal((await s.surowe('kontekst',{},sesja)).s,401)
  const kontrola=async()=>{
    assert.equal((await s.wejscie({typ:'zaloguj',dostawca:'test',dowod:s.dowod('bb-a')})).s,401)
    const b2=(await s.toz(await s.zetonDla('bb-b'),{typ:'wejdz',org,rola:'zawodnik'})).sesja
    const stan=await s.her(b2,{typ:'stan'})
    assert.ok(!JSON.stringify(stan).includes('QA Usuwana'))
    assert.ok(!JSON.stringify(stan).includes('QA Usun komentarz'))
    assert.ok(stan.wpisy.some(x=>x.id===inny))
    assert.ok((await s.her(b2,{typ:'sport'})).historia.length)
    assert.ok([403,404].includes((await s.post('heritage',obraz,b2)).s))
  }
  await kontrola()
  await s.stop();await s.start();await kontrola()
  assert.equal(oczyscKopie({cel,konta:[k.a]}).bledy.length,0)
  for(const wariant of ['aktualny','brak','stary'])await t.test('Odtworzenie · rejestr '+wariant,()=>{
    const gdzie=join(cel,wariant)
    const wejscie=wariant==='brak'?{}:{rejestr:wariant==='stary'?[]:czytajRejestr(cel)}
    const wynik=odtworz({kopia:daleka,cel:gdzie,...wejscie})
    const pl=plikiW(gdzie),baza=genesis(pl.genesis)
    try{
      const stan=baza.kontekst(k.a).stan
      console.log(wariant,wynik.ponowioneUsuniecia,stan,'ślady',pozostalosci(pl,k.a).length)
      assert.ok(baza.sprawdz().ok)
      assert.equal(baza.kontekst(k.b).stan,'aktywne')
      assert.equal(stan,'usuniete','Odtworzenie nie może reaktywować usuniętego konta')
      assert.deepEqual(pozostalosci(pl,k.a),[])
    }finally{baza.zamknij()}
  })
})
