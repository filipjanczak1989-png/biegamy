import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,existsSync,rmSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {srodowisko}=await modul('convergence/srodowisko')
const {SYSTEM}=await modul('genesis/genesis')
const {zrobKopie,odtworz,plikiW,czytajRejestr,zapiszRejestr}=await modul('hosting/kopie')
const {POTWIERDZENIE}=await modul('convergence/tozsamosc')

async function konta(t){
  const s=srodowisko(t,{docelowy:true}),g=await s.start()
  const z={}
  for(const id of ['aga','ola','jan','ewa'])z[id]=await s.zarejestruj(id,'QA '+id,'qa-'+id)
  const osoba=(id,typ)=>s.wejscie({konto:id,typ,zeton:z[id],dostawca:'test',dowod:s.dowod('qa-'+id),
    ...(typ==='usunKonto'?{klucz:'koniec-'+id,potwierdzenie:POTWIERDZENIE}:{})})
  return {s,g,z,osoba}
}

// Nie korzystaj z mapy eksportu do sprawdzania, czy usunięto dane poza mapą.
function policz(s){
  const db=new DatabaseSync(s.pliki.heritage,{readOnly:true})
  try{
    const n=sql=>db.prepare('SELECT count(*) n FROM '+sql).get('ola').n
    return {zdjecia:n('hv_media WHERE autor=? AND (obraz IS NOT NULL OR mini IS NOT NULL OR hash IS NOT NULL)'),
      medale:n('heritage_medale WHERE konto=?'),oceny:n('heritage_oceny WHERE konto=?')}
  }finally{db.close()}
}
test('ZG1 • eksport i usunięcie fizycznych danych po przyznaniu odznak',async t=>{
  const {s,z,osoba}=await konta(t)
  const org='las'
  await s.toz(z.aga,{typ:'zaloz',id:org,nazwa:'QA Las',rodzaj:'klub',klucz:'org'})
  await s.cmd(z.aga,org,'wlasciciel',{typ:'zapros',konto:'ola',rola:'zawodnik',klucz:'zap'})
  await s.toz(z.ola,{typ:'odpowiedz',org,rola:'zawodnik',tak:true,klucz:'tak'})
  const login=async()=>(await s.toz(z.ola,{typ:'wejdz',org,rola:'zawodnik'})).sesja
  const a=await login(),b=await login()
  await s.ok('importuj',{},a)
  await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},a)
  await s.her(a,{typ:'profil',nazwa:'QA Ola',widok:'publiczny',klucz:'p'})
  const sport=await s.her(a,{typ:'sport'})
  assert.ok(sport.historia.length)
  const {id}=(await s.her(a,{typ:'post',tresc:'QA Fotografia',widok:'publiczny',klucz:'post'})).wpisy[0]
  const rewizja=(await s.ok('kontekst',{},a)).rewizja
  const jpeg=readFileSync('one/widoki/konta.jpg').toString('base64')
  const upload=await fetch(s.adres()+'/v1/foto',{method:'POST',headers:{origin:s.adres(),'content-type':'application/json'},
    body:JSON.stringify({typ:'heritage',sesja:a,rewizja,q:{typ:'dodajFoto',jpeg,id,klucz:'zdj'}})})
  assert.equal(upload.status,200)
  const przed=policz(s)
  assert.ok(Object.values(przed).every(n=>n>0))
  console.log('Przed',przed)
  await t.test('Eksport z plikiem i identyfikatorem zdobytej odznaki',async()=>{
    const r=await osoba('ola','kopiaDanych')
    assert.equal(r.s,200)
    const tekst=JSON.stringify(r.j.dane)
    for(const v of ['QA Fotografia','jpeg_base64',sport.historia[0].id])assert.ok(v&&tekst.includes(v),v)
  })
  const r=await osoba('ola','usunKonto')
  await t.test('Potwierdzenie zakończenia',()=>{
    assert.equal(r.s,200)
    assert.deepEqual(r.j,{usuniete:true,gotowe:true})
  })
  const kontrola=async etap=>{
    await t.test(etap+' • obie stare sesje i świeży dowód odrzucone',async()=>{
      const kody=await Promise.all([a,b].map(async id=>(await s.surowe('kontekst',{},id)).s))
      assert.deepEqual(kody,[401,401])
      assert.equal((await s.wejscie({typ:'zaloguj',dostawca:'test',dowod:s.dowod('qa-ola')})).s,401)
      assert.ok(await s.zetonDla('qa-jan'))
    })
    await t.test(etap+' • brak zdjęcia, miniatury, skrótu i odznak',()=>{
      assert.deepEqual(policz(s),{zdjecia:0,medale:0,oceny:0})
    })
  }
  await kontrola('Po usunięciu')
  await s.stop();await s.start()
  await kontrola('Po restarcie')
})

// Niezależny od eksportu oraz inicjalizacji galerii. Starszy rejestr jest prawdziwy i niepusty.
test('ZG2 • odłączona kopia i ponowne logowanie',async t=>{
  const {s,g,osoba}=await konta(t)
  const dir=mkdtempSync(join(tmpdir(),'zg-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const kopia=zrobKopie({pliki:plikiW(s.katalog),cel:dir,commit:'a'.repeat(40)}).katalog
  for(const id of ['ewa','ola']){
    const r=await osoba(id,'usunKonto')
    assert.deepEqual([r.s,r.j.gotowe],[200,true])
    zapiszRejestr(join(dir,id),g.usuniecia(SYSTEM))
  }
  const stary=czytajRejestr(join(dir,'ewa')),aktualny=czytajRejestr(join(dir,'ola'))
  assert.deepEqual([stary.length,aktualny.length],[1,2])
  await s.stop()
  for(const [nazwa,opcje] of Object.entries({aktualny:{rejestr:aktualny},brak:{},pusty:{rejestr:[]},stary:{rejestr:stary}})){
    await t.test(nazwa,async u=>{
      const r=srodowisko(u,{docelowy:true})
      try{await odtworz({kopia,cel:r.katalog,...opcje})}
      catch(e){
        // Tylko jawna odmowa dotycząca rejestru bez zainstalowanych baz jest bezpieczna.
        assert.notEqual(nazwa,'aktualny')
        assert.match(e.message,/rejestr|usunięć|usunięcia/i)
        assert.ok([403,409,503].includes(e.kod))
        assert.ok(!Object.values(plikiW(r.katalog)).some(p=>existsSync(p)))
        return
      }
      const baza=await r.start()
      assert.ok(baza.sprawdz().ok)
      assert.ok(await r.zetonDla('qa-jan'))
      const wynik=[]
      for(const id of ['ewa','ola']){
        const q=await r.wejscie({typ:'zaloguj',dostawca:'test',dowod:r.dowod('qa-'+id)})
        wynik.push([baza.kontekst(id).stan,q.s])
      }
      console.log(nazwa,wynik)
      assert.deepEqual(wynik,[['usuniete',401],['usuniete',401]])
    })
  }
})
