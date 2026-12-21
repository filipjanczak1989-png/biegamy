import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {srodowisko}=await modul('convergence/srodowisko')

async function swiat(t){
  const s=srodowisko(t,{docelowy:true})
  await s.start()
  const z={}
  for(const id of ['aga','ola','jan','ewa']){
    const q={typ:'zarejestruj',dostawca:'test',dowod:s.dowod('qa-'+id),id,nazwa:'QA '+id}
    const r=await s.wejscie(q)
    assert.equal(r.s,200)
    z[id]=r.j.zeton
  }
  for(const org of ['polnoc','poludnie']){
    await s.toz(z.aga,{typ:'zaloz',id:org,nazwa:'QA '+org,rodzaj:'studio',klucz:'org-'+org})
    for(const konto of ['ola','jan','ewa']){
      const rola=konto==='jan'?'trener':'zawodnik'
      await s.cmd(z.aga,org,'wlasciciel',{typ:'zapros',konto,rola,klucz:'zap-'+konto+org})
      await s.toz(z[konto],{typ:'odpowiedz',org,rola,tak:true,klucz:'tak-'+konto+org})
    }
  }
  await s.cmd(z.aga,'polnoc','wlasciciel',{typ:'polacz',zawodnik:'ola',trener:'jan',klucz:'rel'})
  const login=async(id='ola',org='polnoc')=>(await s.toz(z[id],{typ:'wejdz',org,rola:id==='jan'?'trener':'zawodnik'})).sesja
  const zgoda=async(typ,zakresy,klucz)=>s.ok('genesis',{typ,odbiorca:'jan',zakresy,klucz},await login())
  async function restart(){
    await s.stop()
    await s.start()
    for(const id in z)z[id]=await s.zetonDla('qa-'+id)
  }
  return {s,z,login,zgoda,restart}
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
  assert.equal(otwarcie.profil.id,'ola')
  await odmowa(s.post('heritage',{typ:'sport'},tr))
  await odmowa(s.post('raportSerii',{cel:'ola'},await login('jan','poludnie')))
  await zgoda('cofnij',['plan'],'z2')
  await odmowa(s.post('pulpit',{cel:'ola'},tr))
  for(let i=0;i<2;i++){
    if(i)await restart()
    const trener=await login('jan')
    await s.ok('raportSerii',{cel:'ola'},trener)
    await odmowa(s.post('decyzjePlanu',{cel:'ola'},trener))
    await odmowa(s.post('pulpit',{cel:'ola'},trener))
    for(const q of [{tekst:'QA ola',strona:0},{cel:null,tekst:'QA ola',strona:0}]){
      const w=await s.ok('pulpit',q,trener)
      assert.equal(w.profil.id,'ola')
      assert.equal(w.profil.zakresy.plan,false)
      for(const k of ['plan','szkic','zlecenia','cel'])assert.equal(w.profil[k],null)
      assert.deepEqual(w.profil.historia,[])
      assert.ok(w.raport)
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
test('QA03 prawdziwy FIT, dwie karty, dziennik, cel, odznaka, publikacja i restart',async t=>{
  const {s,login,zgoda,restart}=await swiat(t)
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
  const odp=await s.post('heritage',ref,a)
  assert.equal(odp.s,200,'zatwierdzenie FIT HTTP '+odp.s)
  assert.equal(odp.j.stan,'zatwierdzona')
  assert.deepEqual(await s.her(b,ref),odp.j)
  const sprawdz=async kto=>{
    const d=await s.ok('porownaj',{},kto)
    assert.deepEqual(d.wpisy.map(x=>x.metry),[12000])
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
})
