import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {srodowisko}=await modul('convergence/srodowisko')

async function swiat(t,orgTest="polnoc"){
  const s=srodowisko(t,{docelowy:true})
  const g=await s.start()
  const {SYSTEM}=await modul('genesis/genesis')
  const {DOPUSZCZENIE}=await modul('convergence/fit-probny')
  const dopusc=()=>{
    g.utworzKonto(SYSTEM,{id:'operatorqa',nazwa:'Operator QA'})
    g.nadajRole(SYSTEM,{org:'platforma',konto:'operatorqa',rola:'operator'})
    assert.throws(()=>g.dopusc('aga',{org:orgTest,...DOPUSZCZENIE}),e=>e.kod===403)
    return g.dopusc('operatorqa',{org:orgTest,...DOPUSZCZENIE,powod:'izolowany odbiór QA'})
  }
  const z={}
  // Od Pakietu V Genesis numer konta nadaje serwer. Próba podaje czytelny numer przez zarejestruj().
  for(const id of ['aga','ola','jan','ewa'])z[id]=await s.zarejestruj(id,'QA '+id,'qa-'+id)
  for(const org of [orgTest,'poludnie']){
    if(org==='bm')g.utworzOrganizacje(SYSTEM,{id:org,nazwa:'QA bm',wlasciciel:'aga'})
    else await s.toz(z.aga,{typ:'zaloz',id:org,nazwa:'QA '+org,rodzaj:'studio',klucz:'org-'+org})
    for(const konto of ['ola','jan','ewa']){
      const rola=konto==='jan'?'trener':'zawodnik'
      await s.cmd(z.aga,org,'wlasciciel',{typ:'zapros',konto,rola,klucz:'zap-'+konto+org})
      await s.toz(z[konto],{typ:'odpowiedz',org,rola,tak:true,klucz:'tak-'+konto+org})
    }
  }
  await s.cmd(z.aga,orgTest,'wlasciciel',{typ:'polacz',zawodnik:'ola',trener:'jan',klucz:'rel'})
  const login=async(id='ola',org=orgTest)=>(await s.toz(z[id],{typ:'wejdz',org,rola:id==='jan'?'trener':'zawodnik'})).sesja
  const zgoda=async(typ,zakresy,klucz)=>s.ok('genesis',{typ,odbiorca:'jan',zakresy,klucz},await login())
  async function restart(){
    await s.stop()
    await s.start()
    for(const id in z)z[id]=await s.zetonDla('qa-'+id)
  }
  return {s,z,login,zgoda,restart,dopusc,g}
}
const odmowa=async p=>assert.ok([401,403,404].includes((await p).s),'oczekiwano odmowy dostępu')

test('QA01 Genesis, zgody per zakres, dwie organizacje i utrata sesji',async t=>{
  const {s,z,login,zgoda,restart}=await swiat(t)
  await odmowa(s.wejscie({typ:'wejdz',zeton:z.ola,org:'polnoc',rola:'trener'}))
  await odmowa(s.post('demo',{konto:'demo'},null))
  const przed=await login('jan')
  await odmowa(s.post('raportSerii',{cel:'ola'},przed))
  await zgoda('udziel',['plan','treningi'],'z1')
  await odmowa(s.post('raportSerii',{cel:'ola'},przed))
  const tr=await login('jan')
  const otwarcie=await s.ok('pulpit',{cel:null,tekst:'',strona:0},tr)
  assert.ok(otwarcie.profil.plan&&otwarcie.raport)
  assert.ok(Array.isArray(otwarcie.raport.zlecenia))
  assert.ok(Array.isArray((await s.ok('raportSerii',{cel:'ola'},tr)).zlecenia))
  assert.equal(otwarcie.profil.id,'ola')
  await odmowa(s.post('heritage',{typ:'sport'},tr))
  await odmowa(s.post('raportSerii',{cel:'ola'},await login('jan','poludnie')))
  const {wersja,plan}=otwarcie.profil
  const trening=otwarcie.biblioteka.find(x=>x!==plan[0])
  await s.ok('szkic',{cel:'ola',z:'ola',wersja,wersjaZ:wersja,dzien:0,trening},tr)
  const szkic=await s.ok('pulpit',{cel:'ola'},tr)
  await s.ok('zatwierdz',{cel:'ola',wersja:szkic.profil.wersja},tr)
  const oryginal=(await s.ok('pulpit',{cel:'ola'},tr)).raport.zlecenia
  assert.ok(oryginal[0]>0)
  await zgoda('cofnij',['plan'],'z2')
  await odmowa(s.post('pulpit',{cel:'ola'},tr))
  for(let i=0;i<2;i++){
    if(i)await restart()
    const trener=await login('jan')
    const seria=await s.ok('raportSerii',{cel:'ola'},trener)
    const panel=await s.ok('pulpit',{cel:'ola'},trener)
    assert.deepEqual([seria.zlecenia,panel.raport.zlecenia],[null,null])
    await odmowa(s.post('decyzjePlanu',{cel:'ola'},trener))
    for(const q of [{cel:'ola'},{tekst:'QA ola',strona:0},{cel:null,tekst:'QA ola',strona:0}]){
      const w=await s.ok('pulpit',q,trener)
      assert.equal(w.profil.id,'ola')
      assert.equal(w.profil.zakresy.plan,false)
      for(const k of ['plan','szkic','zlecenia','cel'])assert.equal(w.profil[k],null)
      assert.deepEqual(w.profil.historia,[])
      assert.ok(w.raport)
      assert.equal(w.raport.zlecenia,null)
      assert.equal(w.profil.tetno,null)
      assert.equal('okresy' in w.profil,false)
      assert.equal('okresZgody' in w.profil,false)
    }
  }
  await zgoda('udziel',['plan'],'z3')
  await zgoda('cofnij',['treningi'],'z4')
  const sesja=await login('jan')
  const w=await s.ok('pulpit',{tekst:'QA ola'},sesja)
  assert.ok(w.profil.plan)
  assert.equal(w.raport,null)
  for(const k of ['tempo','metry','tetno'])assert.equal(w.profil[k],null)
  await odmowa(s.post('raportSerii',{cel:'ola'},sesja))
  assert.deepEqual((await s.ok('pulpit',{cel:'ola'},sesja)).profil,w.profil)
  await zgoda('cofnij',['plan'],'z5')
  assert.equal((await s.post('pulpit',{cel:'ola'},await login('jan'))).s,403)
})
async function znajomi(s,a,b){
  for(const [id,nazwa] of [[a,'Ola'],[b,'Ewa']])await s.her(id,{typ:'profil',widok:'publiczny',nazwa,klucz:'profil'})
  await s.her(a,{typ:'zapros',id:'ewa',klucz:'z'})
  await s.her(b,{typ:'akceptuj',id:'ola',klucz:'a'})
}
async function importuj(s,id){
  await s.ok('importuj',{},id)
  await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},id)
}
test('QA02 jedna skrzynka, powtórzenie, blokada i cofnięcie przy niedostępnym imporcie',async t=>{
  const {s,login,restart}=await swiat(t)
  const a=await login(),druga=await login(),b=await login('ewa'),inna=await login('ola','poludnie')
  assert.notEqual(a,druga)
  await znajomi(s,a,b)
  for(const id of [a,b])await importuj(s,id)
  const post={typ:'post',tresc:'QA wpis',widok:'znajomi',klucz:'post'}
  await Promise.all([a,druga].map(id=>s.her(id,post)))
  const lista=async id=>(await s.her(id,{typ:'stan'})).wpisy
  const wpisy=await lista(b)
  assert.equal(wpisy.length,1)
  const id=wpisy[0].id
  assert.deepEqual(await lista(inna),[])
  const q={typ:'komentarz',tresc:'QA komentarz',id,klucz:'kom'}
  await s.her(b,q)
  await s.her(b,q)
  assert.equal((await lista(a))[0].komentarze.length,1)
  const odczyt=async kto=>{
    const {zdarzenia}=await s.ok('skrzynka',{},kto)
    assert.equal(new Set(zdarzenia.map(x=>x.nr)).size,zdarzenia.length)
    assert.equal((await s.ok('powiadomienia',{},kto)).spolecznosc,zdarzenia.filter(x=>x.nowa).length)
    return zdarzenia.filter(x=>x.typ==='Komentarz')
  }
  const wyniki=await odczyt(druga)
  assert.equal(wyniki.length,1)
  const {nr,nowa}=wyniki[0]
  assert.equal(nowa,true)
  await odmowa(s.post('zdarzenia',{nr},b))
  await odmowa(s.post('zdarzenia',{nr},inna))
  for(const konto of [a,druga])await s.ok('zdarzenia',{nr},konto)
  assert.equal((await s.her(druga,{typ:'skrzynka'})).find(x=>x.nr===nr).nowa,false)
  await restart()
  await odmowa(s.post('skrzynka',{},a))
  const nowaA=await login(),nowaB=await login('ewa')
  assert.equal((await odczyt(nowaA)).find(x=>x.nr===nr).nowa,false)
  await s.ok('rozstrzygnij',{wersja:2,decyzja:'cofnij'},nowaA)
  assert.equal((await s.post('heritage',{typ:'sport'},nowaA)).s,409)
  await s.her(nowaA,{typ:'cofnij',id,klucz:'cof'})
  assert.deepEqual(await lista(nowaB),[])
  assert.deepEqual(await odczyt(nowaA),[])
  await s.her(nowaA,{typ:'blok',id:'ewa',klucz:'blok'})
  assert.ok(!(await s.her(nowaB,{typ:'stan'})).osoby.some(o=>o.id==='ola'))
  await s.her(nowaA,{typ:'usun',id,klucz:'usun'})
  assert.deepEqual(await lista(nowaA),[])
})
for(const org of ['polnoc','bm'])test('QA03 FIT i decyzja operatora '+org,async t=>{
  const {s,login,zgoda,restart,dopusc}=await swiat(t,org)
  await zgoda('udziel',['plan','treningi'],'fit-zgoda')
  const tr=await login('jan'),a=await login(),b=await login(),ewa=await login('ewa')
  const {probaFit}=await modul('syntetyczny-fit')
  const {czytajFit,kroki,proponuj,probnyHash}=await modul('lapy')
  const bytes=probaFit(),lapy=czytajFit(bytes)
  const hash=createHash('sha256').update(bytes).digest('hex')
  assert.equal(hash,probnyHash)
  const blok=metry=>({rodzaj:'Bieg',metry,powtorzenia:1,tempo:null,przerwa:0})
  const odcinki=[blok(3000),{...blok(1000),powtorzenia:6,rodzaj:'Interwał',tempo:205,tempoDo:210,truchtSek:120},blok(2000)]
  await s.ok('zlecBieg',{cel:'ola',typ:'Interwały',data:'2026-03-03',metry:11000,odcinki,id:null,wersja:0},tr)
  const partia={plan:1,nr:0,lapy,hash,mapa:proponuj(lapy,kroki(odcinki))}
  const r=await Promise.all([a,b].map(id=>s.ok('importFit',partia,id)))
  assert.deepEqual(r.map(x=>x.powtorzenie).sort(),[false,true])
  const reg=await s.ok('rejestrFit',{},a)
  assert.equal(reg.wpisy.length,1)
  const {id,plan,wersja,metry}=reg.wpisy[0]
  assert.equal(metry,12000)
  const ref={typ:'zatwierdzImport',klucz:'qa-fit',id,plan,wersja}
  assert.equal((await s.her(a,{typ:'sport'})).biegi.length,0)
  assert.equal((await s.post('heritage',{...ref,konto:'ewa'},a)).s,400)
  const {DatabaseSync}=await import('node:sqlite')
  function zapisy(){
    const db=new DatabaseSync(s.katalog+'/klub.sqlite',{readOnly:true})
    try{return ['przyjete_importy','decyzje_fit'].map(t=>db.prepare('SELECT * FROM '+t).all())}
    finally{db.close()}
  }
  const baza=zapisy()
  const przed=await s.ok('porownaj',{},a)
  assert.equal((await s.post('heritage',ref,a)).s,403)
  assert.deepEqual(zapisy(),baza)
  assert.deepEqual(await s.ok('porownaj',{},a),przed)
  assert.deepEqual(await s.ok('rejestrFit',{},a),reg)
  assert.deepEqual((await s.her(a,{typ:'sport'})).biegi,[])
  console.log(org,'403 przed dopuszczeniem, bez zmian dziennika i rejestru')
  dopusc()
  const odp=await s.post('heritage',ref,a)
  if(odp.s===403)assert.deepEqual(zapisy(),baza)
  assert.equal(odp.s,200,'zatwierdzenie FIT HTTP '+odp.s)
  assert.equal(odp.j.stan,'zatwierdzona')
  assert.deepEqual(await s.her(b,ref),odp.j)
  const typy=[]
  const sprawdz=async kto=>{
    const d=await s.ok('porownaj',{},kto)
    assert.deepEqual(d.wpisy.map(x=>x.metry),[12000])
    typy.push(d.wpisy[0].typTreningu,d.historia.find(x=>x.dostawca==='fit').wersje.at(-1).typTreningu)
    const sport=await s.her(kto,{typ:'sport'})
    assert.deepEqual(sport.biegi.map(x=>x.metry),[12000])
    assert.equal(sport.celImportu.suma,12000)
    assert.equal(sport.historia.filter(x=>x.id==='dwucyfrowy').length,1)
    return sport
  }
  const dane=await sprawdz(a)
  assert.deepEqual((await s.her(ewa,{typ:'stan'})).wpisy,[])
  await znajomi(s,a,ewa)
  const publikacja={typ:'udostepnij',id:dane.biegi[0].id,wersja:dane.wersja,klucz:'fit-post',pola:'dystans',widok:'znajomi'}
  assert.ok([400,403,409].includes((await s.post('heritage',{...publikacja,zgoda:false},a)).s))
  await s.her(b,{...publikacja,zgoda:true})
  const posty=(await s.her(ewa,{typ:'stan'})).wpisy
  assert.deepEqual(posty.map(x=>x.tresc),['Trening · 12000 m'])
  await s.her(a,{typ:'cofnij',id:posty[0].id,klucz:'fit-cof'})
  await restart()
  const po=await login()
  assert.deepEqual(await s.her(po,ref),odp.j)
  await sprawdz(po)
  assert.deepEqual((await s.her(await login('ewa'),{typ:'stan'})).wpisy,[])
  assert.deepEqual(typy,Array(4).fill('Interwały'),'B8: wpis i rewizja przed i po restarcie')
})

test('B9 • przydział imienny, cofnięcie, brak głosu w innej organizacji, historia',async t=>{
  const {s,login,restart,z}=await swiat(t)
  let nr=0
  const nadaj=async tak=>{
    const typ=tak?'wyznaczModeratora':'odwolajModeratora'
    await s.cmd(z.aga,'polnoc','wlasciciel',{typ,konto:'aga',klucz:'mod-'+(++nr),
      ...(tak?{zakres:'zdjecia'}:{powod:'zmiana obsady'})})
    assert.equal((await s.post('heritage',kolejka,m)).s,401)
    m=await wl('polnoc')
    assert.equal((await s.post('heritage',kolejka,inny)).s,401)
    inny=await wl('poludnie')
  }
  const wl=async org=>(await s.toz(z.aga,{typ:'wejdz',org,rola:'wlasciciel'})).sesja
  let m=await wl('polnoc')
  const a=await login()
  let inny=await wl('poludnie')
  const kolejka={typ:'kolejka'}
  const zakaz=async(k,q)=>assert.equal((await s.post('heritage',q,k)).s,403)
  await zakaz(m,kolejka)
  await importuj(s,a)
  await s.her(a,{typ:'profil',widok:'publiczny',nazwa:'Ola',klucz:'p'})
  const {readFileSync}=await import('node:fs')
  const jpeg=readFileSync('one/widoki/konta.jpg').toString('base64')
  const foto=async klucz=>{
    const wpis=(await s.her(a,{typ:'post',tresc:klucz,widok:'publiczny',klucz})).wpisy.find(w=>w.tresc===klucz)
    const rewizja=(await s.ok('kontekst',{},a)).rewizja
    const r=await fetch(s.adres()+'/v1/foto',{method:'POST',headers:{origin:s.adres(),'content-type':'application/json'},
      body:JSON.stringify({typ:'heritage',q:{typ:'dodajFoto',jpeg,id:wpis.id,klucz:'f'+klucz},sesja:a,rewizja})})
    assert.equal(r.status,200)
    return wpis.id
  }
  const id=await foto('pierwszy')
  await nadaj(true)
  await zakaz(inny,kolejka)
  await zakaz(a,kolejka)
  await zakaz(m,{typ:'decyzja',id})
  for(const tak of [true,false]){
    if(!tak)await foto('drugi')
    const {zdjecia,zgloszenia}=await s.her(m,kolejka)
    assert.equal(zdjecia.length,1)
    assert.deepEqual(zgloszenia,[])
    const q={typ:'ocenFoto',id:zdjecia[0].id,tak}
    await zakaz(inny,q)
    await nadaj(false)
    await zakaz(m,q)
    await nadaj(true)
    await s.her(m,q)
    await zakaz(m,q)
  }
  const trzeci=await foto('trzeci')
  const ostatni=(await s.her(m,kolejka)).zdjecia[0]
  await s.her(a,{typ:'cofnij',id:trzeci,klucz:'cofnij-trzeci'})
  assert.deepEqual((await s.her(m,kolejka)).zdjecia,[])
  await zakaz(m,{typ:'ocenFoto',id:ostatni.id,tak:true})
  await restart()
  await odmowa(s.post('heritage',kolejka,m))
  const {DatabaseSync}=await import('node:sqlite')
  const db=new DatabaseSync(s.katalog+'/heritage.sqlite',{readOnly:true})
  try{
    const rows=db.prepare('SELECT org,dane FROM hv_moderacja ORDER BY nr').all()
    assert.deepEqual(rows.map(({org,dane})=>{const x=JSON.parse(dane);return [org,x.konto,x.rola,x.tak]}),
      [true,false].map(tak=>['polnoc','aga','wlasciciel',tak]))
    assert.equal(db.prepare("SELECT count(*) n FROM hv_media WHERE stan='usunięte' AND obraz IS NULL AND mini IS NULL").get().n,1)
  }finally{db.close()}
})

test('B8 • progi odznak, brak fałszywych interwałów, odrzucenie obcego typu',async()=>{
  const {typBiegu}=await modul('heritage/typ')
  const {ocena}=await modul('heritage/reguly')
  const teraz=Date.UTC(2026,1,7,17)
  const licz=async(t,n)=>ocena(Array.from({length:n},(_,i)=>({id:'i'+i,wersja:1,typ:typBiegu({dostawca:'fit',typTreningu:t}),
    aktywna:true,zrodlo:'sprzet',metry:12000,sekundy:3600,utc:teraz-(i+1)*86400000})),teraz)
  assert.ok([...(await licz('Interwały',5))].includes('interwalowiec'))
  for(const [typ,n] of [['Interwały',4],['Spokojny bieg',5],[undefined,5]])assert.ok(![...(await licz(typ,n))].includes('interwalowiec'))
  assert.throws(()=>typBiegu({typTreningu:'nieznany'}))
})

test('B2 • macierz plan, treningi i tętno, jawny i filtrowany pulpit',async t=>{
  const {s,login,zgoda}=await swiat(t)
  const zakresy=['plan','treningi','tetno']
  let ostatnie=[]
  for(const mask of [0,4,5,7,6,2,3,1,0]){
    const aktywne=zakresy.filter((_,i)=>mask&(1<<i))
    const dodaj=aktywne.filter(x=>!ostatnie.includes(x))
    const usun=ostatnie.filter(x=>!aktywne.includes(x))
    if(dodaj.length)await zgoda('udziel',dodaj,'plus'+mask)
    if(usun.length)await zgoda('cofnij',usun,'minus'+mask)
    ostatnie=aktywne
    const tr=await login('jan')
    const jawny=await s.post('pulpit',{cel:'ola'},tr)
    const lista=await s.ok('pulpit',{tekst:'QA ola'},tr)
    if(!(mask&3)){
      assert.equal(jawny.s,403)
      assert.deepEqual(lista.osoby,[])
      assert.ok(!lista.profil&&!lista.raport)
      continue
    }
    assert.equal(jawny.s,200)
    assert.deepEqual(jawny.j.profil,lista.profil)
    assert.deepEqual(jawny.j.raport,lista.raport)
    const p=lista.profil
    assert.deepEqual(Object.keys({zlecenia:null,...p}).sort(),'cel historia id metry nazwa plan szkic tempo tetno trener wersja zakresy zgoda zlecenia'.split(' ').sort())
    assert.deepEqual(Object.keys(lista.osoby[0]).sort(),['id','nazwa','wersja'])
    assert.deepEqual(Object.keys(p.zakresy).filter(k=>p.zakresy[k]).sort(),aktywne.sort())
    if(!(mask&4))assert.equal(p.tetno,null)
    if(mask&1)assert.ok(p.plan)
    else{
      for(const k of ['plan','cel','szkic','zlecenia'])assert.equal(p[k],null)
      assert.deepEqual(p.historia,[])
    }
    if(mask&2)assert.ok(lista.raport)
    else for(const z of [p.tempo,p.metry,lista.raport])assert.equal(z,null)
    console.log('zakresy',mask,'OK')
  }
})
