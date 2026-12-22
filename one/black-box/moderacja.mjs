import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const {srodowisko}=await import(pathToFileURL(process.cwd()+'/one/convergence/srodowisko.mjs'))

// Decyzja z 22.12.2026: moderują wyznaczone osoby z ograniczonymi uprawnieniami. Genesis mówi, kto jest wyznaczony
// i w jakim zakresie, a kolejka i decyzje należą do Heritage.
test('C10 • odwołania autora i niezależna weryfikacja Genesis',async t=>{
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
  for(const id of ['ola','ula']){
    assert.equal((await kolejka(id)).s,403)
    await wl({typ:'wyznaczModeratora',konto:id,zakres:'wszystko',klucz:'m-'+id})
    assert.equal((await kolejka(id)).s,401)
    await wejdz(id)
  }
  const id=wpis.id
  const decyzja={typ:'decyzja',id,komentarz:null,ukryty:true,powod:'reklama',nr:0,wersja:0}
  const a=one.ela,b=one.ania,m=one.ola,n=one.ula
  const rewizja=(await s.ok('kontekst',{},a)).rewizja
  const jpeg=readFileSync('one/widoki/konta.jpg').toString('base64')
  const upload=await fetch(s.adres()+'/v1/foto',{method:'POST',headers:{origin:s.adres(),'content-type':'application/json'},
    body:JSON.stringify({typ:'heritage',sesja:a,rewizja,q:{typ:'dodajFoto',jpeg,id,klucz:'zdj'}})})
  assert.equal(upload.status,200)
  const [foto]=(await s.her(m,{typ:'kolejka'})).zdjecia
  await s.her(m,{typ:'ocenFoto',id:foto.id,tak:false,powod:'Dane prywatne'})
  await s.her(m,decyzja)
  const lista=u=>s.her(u,{typ:'mojeDecyzje'})
  const moje=await lista(a)
  assert.deepEqual(moje.map(x=>x.powod),['reklama','Dane prywatne'])
  assert.deepEqual(await lista(b),[])
  const kod=async(u,q)=>(await s.post('heritage',q,u)).s
  for(const d of moje){
    assert.ok(d.mozna)
    const q={typ:'odwolanie',id:d.id,powod:'Pomyłka'}
    assert.equal(await kod(b,q),409)
    await s.her(a,q)
    assert.equal(await kod(a,q),409)
  }
  const q={...decyzja,ukryty:false,nr:1,powod:'Korekta'}
  assert.equal(await kod(m,q),403)
  assert.equal(await kod(b,q),403)
  assert.equal((await s.her(n,{typ:'kolejka'})).zgloszenia[0].wniosek,'Pomyłka')
  await s.her(n,q)
  assert.equal(await kod(n,q),409)
  const [wniosek]=(await s.her(n,{typ:'kolejka'})).odwolania
  const odp={typ:'rozpatrzFoto',id:wniosek.id,uznano:true,powod:'Ponowna ocena'}
  assert.equal(await kod(m,odp),409)
  assert.equal(await kod(b,odp),403)
  await s.her(n,odp)
  assert.equal(await kod(n,odp),409)
  const historia=await lista(a)
  assert.deepEqual(historia.map(x=>x.odwolanie?.wynik?.uznano),[undefined,true,true])
  assert.ok(!JSON.stringify(historia).includes('"kto"'))
  assert.ok((await s.her(b,{typ:'stan'})).wpisy.some(x=>x.id===id))
  assert.ok([403,404].includes(await kod(b,{typ:'pokazFoto',id,mini:true})))
})
