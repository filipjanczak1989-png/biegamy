import {spawn} from 'node:child_process'
import {mkdtempSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {createInterface} from 'node:readline'
import {probaFit} from './syntetyczny-fit.mjs'
import {czytajFit,kroki,proponuj,probnyHash} from './lapy.mjs'
import {createHash} from 'node:crypto'
let origin
const katalog=mkdtempSync(join(tmpdir(),'one-restart-'))
const start=fileURLToPath(new URL('./start.mjs',import.meta.url))
async function testuj(fn){
  const p=spawn(process.execPath,[start,'--odbior-restart'],{cwd:katalog,windowsHide:true,stdio:['pipe','pipe','inherit']})
  const wyjscie=once(p,'exit')
  const linie=createInterface({input:p.stdout})[Symbol.asyncIterator]()
  async function szukaj(w){
    while(true){
      const x=await linie.next()
      if(x.done)throw Error('Zatrzymany proces')
      if(w.test(x.value))return x.value
    }
  }
  async function login(konto){
    p.stdin.write(konto.toUpperCase()+'\n')
    const kod=(await szukaj(/[a-f0-9]{24}$/)).slice(-24)
    const s=await api('demo',null,{konto,kod})
    assert.equal((await post('demo',null,{konto,kod})).status,401)
    return s
  }
  try{
    const adres=await szukaj(/^http:\/\/127\.0\.0\.1:\d+ /)
    origin=adres.split(' ')[0]
    assert.equal(new URL(origin).origin,origin)
    await fn(login)
  }finally{
    p.stdin.end()
    assert.equal((await wyjscie)[0],0)
  }
}
function post(typ,sesja,q={},rewizja){
  return fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({typ,sesja,q,rewizja}),signal:AbortSignal.timeout(10000)})
}
async function api(...args){
  const r=await post(...args)
  assert.equal(r.status,200,args[0]+' '+r.status)
  return r.json()
}
const gra={kanal:'d'.repeat(32),nr:1,zrodlo:'symulacja',punkty:10,metry:26}
const wieczor={klient:'demo',zajecia:'wieczor'}
const zlecenie={cel:'b2',data:'2026-01-01',typ:'Długi bieg',metry:10000,id:null,wersja:0}
const celeEtapu=[{rodzaj:'Bieg',powtorzenia:1,przerwa:0,tempo:300,tempoDo:320,metry:10000,strefa:2,kadencja:170}]
const odcinek={plan:1,nr:0,etap:1,raz:1,metry:5000,sekundy:1500}
const pierwszyPlan={...zlecenie,odcinki:celeEtapu}
const blok=(metry,powtorzenia=1)=>({rodzaj:'Bieg',metry,powtorzenia,tempo:null,przerwa:0})
const odcinki=[blok(3000),{...blok(1000,6),rodzaj:'Interwał',tempo:205,tempoDo:210,truchtSek:120},blok(2000)]
const trening={...zlecenie,cel:'s1',typ:'Interwały',data:'2026-03-03',metry:11000,odcinki}
const lapy=czytajFit(probaFit())
const hash=createHash('sha256').update(probaFit()).digest('hex')
assert.equal(hash,probnyHash)
const partia={plan:1,nr:0,lapy,hash,mapa:proponuj(lapy,kroki(odcinki))}
let stara,porcja,przepis,wpisFit,uwagaFit
await testuj(async login=>{
  const solo=await login('solo'), zawodnik=await login('s1'), karta=await login('s1')
  await api('zlecBieg',solo,trening,0)
  const kopie=await Promise.all([zawodnik,karta].map(s=>api('importFit',s,partia,0)))
  assert.deepEqual(kopie.map(x=>x.powtorzenie).sort(),[false,true])
  assert.equal((await api('pomiary',zawodnik,{plan:1},0)).nr,13)
  const pierwszy=await api('rejestrFit',karta,{},0)
  assert.equal(pierwszy.wpisy.length,1)
  wpisFit=pierwszy.wpisy[0]
  assert.equal(wpisFit.metry,12000)
  assert.equal(wpisFit.stoper,3398)
  assert.equal(wpisFit.ruch,null)
  assert.equal((await post('rejestrFit',solo,{},0)).status,403)
  const rcp=await login('recepcja')
  const s=stara=await login('b2')
  const w={klient:'b2',zajecia:'rano'}
  await api('rezerwuj',rcp,w)
  const statusy=await Promise.all([post('obecnosc',rcp,w),post('obecnosc',rcp,w)])
  assert.deepEqual(statusy.map(x=>x.status).sort(),[200,409])
  await api('rozpocznij',rcp,{...w,stanowisko:'rower-01'})
  assert.equal((await api('studio',rcp)).stanowiska.filter(x=>x.wolne).length,4)
  const start=(await api('mojeWizyty',s)).wpisy.find(x=>x.nazwa==='Mobilność').start
  const krok={zajecia:'rano',start,krok:1}
  assert.equal((await post('treningWizyty',rcp,krok,0)).status,403)
  assert.equal((await post('treningWizyty',s,{...krok,krok:2},0)).status,409)
  const dwa=await Promise.all([1,2].map(()=>api('treningWizyty',s,krok,0)))
  assert.deepEqual(dwa.map(x=>x.ile),[1,1])
  await api('rezerwuj',rcp,wieczor)
  await api('zwolnij',rcp,wieczor)
  await api('rezerwuj',rcp,{...wieczor,cykl:1})
  const termin={zajecia:'wieczor',cykl:0}
  const rola=await login('demo')
  assert.equal((await api('zlecBieg',rola,pierwszyPlan,0)).ponowienie,false)
  assert.deepEqual((await api('historiaSerii',s,{},0)).biegi.plan[0].odcinki,celeEtapu)
  assert.equal((await post('zlecBieg',rola,zlecenie,0)).status,409)
  assert.equal((await post('pomiar',rola,odcinek,0)).status,403)
  const dwaPomiary=await Promise.all([1,2].map(()=>api('pomiar',s,odcinek,0)))
  assert.deepEqual(dwaPomiary.map(x=>x.powtorzenie).sort(),[false,true])
  const opinia={plan:1,nr:1,wersja:0,feel:'mid',comment:'Po biegu',dlaTrenera:true}
  assert.equal((await post('ocenaBiegu',rola,opinia,0)).status,403)
  const oceny=await Promise.all([1,2].map(()=>api('ocenaBiegu',s,opinia,0)))
  assert.deepEqual(oceny.map(x=>x.nowy).sort(),[false,true])
  assert.equal((await api('powiadomienia',s,{},0)).biegi.nieprzeczytane,1)
  await api('odczytBiegow',s,{wersja:1},0)
  const sesja=await api('zmien',rola,{org:'bm',rola:'zawodnik'})
  await api('zmien',sesja,{org:'bm',rola:'trener'})
  assert.equal((await post('zapiszMnie',sesja,termin,0)).status,401)
  assert.equal((await post('zapiszMnie',rcp,termin,0)).status,403)
  assert.equal((await post('zapiszMnie',s,termin,1)).status,409)
  const para=await Promise.all([post('zapiszMnie',s,termin,0),post('rezerwuj',rcp,{...termin,klient:'b2'})])
  assert.deepEqual(para.map(x=>x.status).sort(),[200,409])
  await api('wypiszMnie',s,termin,0)
  const {data}=await api('dzien',s)
  const q={pora:0,data,kcal:340,klucz:'a'.repeat(32)}
  const r=await Promise.all([api('posilek',s,q),api('posilek',s,q)])
  assert.equal(r.filter(w=>w.powtorzenie).length,1)
  await Promise.all([api('wynikGry',s,gra),api('wynikGry',s,gra)])
  await api('importuj',s)
  await api('rozstrzygnij',s,{wersja:1,decyzja:'duplikat'})
  assert.equal((await api('medale',s,{wersja:2})).nowe.length,4)
})
await testuj(async login=>{
  assert.notEqual((await post('dzien',stara)).status,200)
  const s=await login('b2')
  const rcp=await login('recepcja')
  const w={klient:'b2',zajecia:'rano'}
  assert.equal((await post('obecnosc',rcp,w)).status,409)
  const start=(await api('mojeWizyty',s)).wpisy.find(x=>x.nazwa==='Mobilność').start
  assert.equal((await api('studio',rcp)).stanowiska.find(x=>x.id==='rower-01').wolne,false)
  const plan={zajecia:'rano',start}
  assert.equal((await api('treningWizyty',s,plan,0)).ile,1)
  for(let krok=2;krok<=16;krok++)assert.equal((await api('treningWizyty',s,{...plan,krok},0)).ile,krok)
  await api('zakoncz',rcp,w)
  assert.equal((await post('treningWizyty',s,{...plan,krok:16},0)).status,409)
  assert.equal((await post('obecnosc',rcp,wieczor)).status,409)
  assert.equal((await post('zwolnij',rcp,wieczor)).status,409)
  const nowa={...wieczor,cykl:1}
  const [wejscie,rezygnacja]=await Promise.all([post('obecnosc',rcp,nowa),post('zwolnij',rcp,nowa)])
  assert.deepEqual([wejscie.status,rezygnacja.status].sort(),[200,409])
  const raport=await api('studio',rcp)
  assert.equal(raport.stanowiska.filter(x=>x.wolne).length,5)
  const przyjeto=wejscie.status===200
  assert.equal(raport.klienci.find(k=>k.id==='demo').wejscia,przyjeto?3:4)
  const termin=raport.zajecia.find(z=>z.id==='wieczor')
  assert.equal(termin.obecni.includes('demo'),przyjeto)
  assert.equal(termin.lista.includes('demo'),przyjeto)
  const grafik=await api('mojeWizyty',s,{grafik:true})
  assert.equal(grafik.terminy.find(t=>t.zajecia==='wieczor').cykl,1)
  assert.equal((await post('zapiszMnie',s,{zajecia:'wieczor',cykl:0},0)).status,409)
  const moje=await api('mojeWizyty',s)
  assert.equal(moje.wejscia,3)
  assert.equal(moje.wpisy.length,1)
  assert.ok(moje.wpisy[0].start>0&&moje.wpisy[0].koniec>=moje.wpisy[0].start)
  assert.equal((await post('mojeWizyty',rcp)).status,403)
  assert.equal((await post('mojeWizyty',s,{klient:'demo'})).status,400)
  assert.equal((await api('dzien',s)).kcal,340)
  const trener=await login('demo')
  assert.equal((await api('zlecBieg',trener,pierwszyPlan,0)).ponowienie,true)
  assert.equal((await api('pomiar',s,odcinek,0)).powtorzenie,true)
  assert.equal((await api('pomiary',trener,{cel:'b2',plan:1},0)).wpisy[0].roznica,-5000)
  await api('pomiar',s,{...odcinek,nr:1,sekundy:1601},0)
  const {znacznik}=await api('pomiary',trener,{cel:'b2',plan:1},0)
  const odpowiedz={cel:'b2',plan:1,tekst:'Omówmy tempo.',znacznik}
  assert.equal((await post('uwagaBiegu',s,odpowiedz,0)).status,403)
  const uwagiBiegu=await Promise.all([1,2].map(()=>api('uwagaBiegu',trener,odpowiedz,0)))
  assert.deepEqual(uwagiBiegu.map(x=>x.nowy).sort(),[false,true])
  const solo=await login('solo'), zawodnik=await login('s1')
  assert.equal((await post('pomiary',trener,{cel:'s1',plan:1},0)).status,403)
  assert.ok((await api('importFit',zawodnik,partia,0)).powtorzenie)
  assert.equal((await api('pomiary',solo,{cel:'s1',plan:1},0)).nr,0)
  await api('ocenaBiegu',zawodnik,{nr:13,wersja:0,plan:1,feel:'good',comment:'Po biegu',dlaTrenera:true},0)
  assert.equal((await api('pomiary',solo,{cel:'s1',plan:1},0)).serie[0].tempo,208)
  const daneFit=await api('pomiary',solo,{cel:'s1',plan:1},0)
  uwagaFit={cel:'s1',plan:1,tekst:'Sprawdź ostatnie powtórzenie.',znacznik:daneFit.znacznik}
  assert.equal((await api('uwagaBiegu',solo,uwagaFit,0)).nowy,true)
  assert.equal((await api('uwagaBiegu',solo,uwagaFit,0)).nowy,false)
  assert.equal((await api('sygnaly',zawodnik,{},0)).ile,1)
  await api('zlecBieg',solo,{...trening,id:1,wersja:1,data:'2026-03-10'},0)
  const drugaKarta=await login('b2')
  const sygnal=await api('sygnaly',s,{},0)
  assert.equal(sygnal.ile,1)
  assert.equal(sygnal.lista.length,1)
  assert.deepEqual(sygnal,await api('sygnaly',drugaKarta,{},0))
  assert.equal((await api('powiadomienia',s,{},0)).odpowiedzi,1)
  assert.equal(sygnal.lista[0].odczyt,null)
  assert.deepEqual(Object.keys(sygnal.lista[0]).sort(),['czas','nr','odczyt','odpowiedz','plan'])
  const otworz={odpowiedz:znacznik,plan:1}
  await Promise.all([s,drugaKarta].map(id=>api('otworzUwage',id,otworz,0))).then(w=>{
    assert.deepEqual(w.map(x=>x.nowy).sort(),[false,true])
    assert.ok(w.every(x=>x.tekst===odpowiedz.tekst))
  })
  const {data}=await api('dzien',s)
  const dodaj=q=>api('kuchnia',s,{...q,data},0)
  await dodaj({wersja:0,title:'Płatki',kcal:300,bialko:10,tluszcz:5,wegle:55})
  await dodaj({wersja:1,title:'Jogurt',kcal:100,bialko:5,tluszcz:4,wegle:10})
  przepis={wersja:2,title:'Owsianka',instrukcja:'Wymieszaj.',ingredients:[{id:1,gramy:50}],data}
  const {id,gramy,kcal,bialko,tluszcz,wegle}=(await dodaj(przepis)).przepisy[0]
  porcja={gramy,kcal,bialko,tluszcz,wegle,pora:1,data,klucz:'b'.repeat(32)}
  assert.equal((await post('porcja',trener,porcja,0)).status,403)
  const wyniki=await Promise.all([api('porcja',s,porcja,0),api('porcja',s,porcja,0)])
  assert.equal(wyniki.filter(w=>w.powtorzenie).length,1)
  await dodaj({...przepis,wersja:3,przepisId:id,ingredients:[{id:2,gramy:100}]})
  assert.equal((await api('dzien',s)).kcal,490)
  const h=await api('historiaSerii',s,{},0)
  assert.equal(h.biegi.historia.length,1)
  assert.equal(h.odczytBiegow.nieprzeczytane,0)
  assert.equal((await api('odczytBiegow',s,{wersja:1},0)).powtorzenie,true)
  assert.equal(h.importy.wyniki[0].planned_training_id,'bieg-1')
  assert.equal(h.realizacja[0].wykonanie.procent,50)
  assert.equal(h.realizacja[0].wykonanie.roznica,-5000)
  assert.deepEqual((await api('historiaSerii',trener,{cel:'b2'},0)).realizacja,h.realizacja)
  await api('zlecBieg',trener,{...zlecenie,id:1,wersja:1,metry:10001},0)
  assert.equal((await api('historiaSerii',s,{},0)).importy.wyniki[0].planned_training_id,null)
  assert.equal((await api('powiadomienia',s,{},0)).biegi.nieprzeczytane,1)
  assert.equal((await api('medale',s)).zmiany.length,4)
  assert.equal((await api('medale',s,{wersja:2})).nowe.length,0)
  assert.deepEqual(await api('historiaGry',s),[{zrodlo:'symulacja',punkty:10,metry:26}])
  await api('wynikGry',s,gra)
  assert.equal((await api('historiaGry',s)).length,1)
  assert.equal((await post('wynikGry',s,{...gra,punkty:20})).status,409)
  const inna=await login('f1')
  assert.deepEqual(await api('mojeWizyty',inna),{wejscia:4,wpisy:[]})
  assert.deepEqual(await api('historiaGry',inna),[])
  assert.equal((await api('dzien',inna)).kcal,0)
  assert.deepEqual((await api('medale',inna)).historia,[])
  const wynik=await api('decyzjaBiegu',trener,{cel:'b2',wersja:2,id:1,decyzja:'odwołano'},0)
  assert.equal(wynik.wersja,3)
})
await testuj(async login=>{
  const s=await login('b2')
  const trener=await login('demo')
  const w=(await api('mojeWizyty',s)).wpisy.find(x=>x.nazwa==='Mobilność')
  assert.equal(w.stanowisko,'Rower spinningowy 01')
  const stan=await api('treningWizyty',s,{zajecia:'rano',start:w.start},0)
  assert.equal(stan.ile,16)
  assert.equal(stan.koniec,w.koniec)
  const poEdycji=await api('kuchnia',s,{},0)
  assert.equal(poEdycji.przepisy[0].kcal,100)
  assert.equal((await post('kuchnia',s,przepis,0)).status,409)
  assert.equal((await api('porcja',s,porcja,0)).powtorzenie,true)
  assert.equal((await post('porcja',s,{...porcja,bialko:8},0)).status,409)
  const okres={data:porcja.data}
  const archiwum=await api('posilkiDnia',s,okres,0)
  assert.deepEqual(archiwum.makro,[5,2.5,27.5])
  assert.equal(archiwum.kcal,490)
  assert.equal((await api('tydzienPosilkow',s,okres,0)).kcal,490)
  assert.equal((await post('tydzienPosilkow',trener,okres,0)).status,403)
  const zawodnik=await login('s1')
  assert.equal((await api('pomiary',zawodnik,{plan:1},0)).bilans.przerwy,600)
  assert.equal((await api('pomiary',zawodnik,{plan:2},0)).nr,0)
  assert.equal((await post('importFit',zawodnik,{...partia,plan:2},0)).status,409)
  const poFit=await api('rejestrFit',zawodnik,{},0)
  assert.deepEqual(poFit.wpisy,[{...wpisFit,aktualna:false}])
  const sygnalFit=await api('sygnaly',zawodnik,{},0)
  assert.equal(sygnalFit.ile,1)
  assert.equal(JSON.stringify(sygnalFit).includes(uwagaFit.tekst),false)
  const kluczFit={plan:1,odpowiedz:sygnalFit.lista[0].odpowiedz}
  assert.equal((await api('otworzUwage',zawodnik,kluczFit,0)).tekst,uwagaFit.tekst)
  assert.equal((await api('sygnaly',zawodnik,{},0)).ile,0)
  const staryTrener=await login('solo')
  await api('zgoda',zawodnik,{tak:false},0)
  assert.equal((await post('pomiary',staryTrener,{plan:1,cel:'s1'},0)).status,409)
  assert.equal((await post('uwagaBiegu',staryTrener,uwagaFit,0)).status,409)
  assert.equal((await post('importFit',zawodnik,partia,0)).status,409)
  const obca=await login('f1')
  assert.deepEqual((await api('rejestrFit',obca,{},0)).wpisy,[])
  assert.equal((await api('tydzienPosilkow',obca,okres,0)).kcal,null)
  const decyzja={cel:'b2',wersja:2,id:1,decyzja:'odwołano'}
  assert.equal((await api('decyzjaBiegu',trener,decyzja,0)).ponowienie,true)
  const h=await api('historiaSerii',s,{},0)
  assert.deepEqual(h.biegi.plan,[])
  assert.equal(h.biegi.odwolane[0].metry,10001)
  assert.equal(h.odczytBiegow.nieprzeczytane,2)
  assert.equal((await post('decyzjaBiegu',s,decyzja,0)).status,403)
  await api('decyzjaBiegu',trener,{...decyzja,wersja:3,decyzja:'przywrócono'},0)
  const po=await api('historiaSerii',s,{},0)
  assert.equal(po.biegi.plan[0].metry,10001)
  assert.equal(po.biegi.plan[0].odcinki,undefined)
  assert.deepEqual(po.biegi.historia.at(-1).odcinki,celeEtapu)
  const poRestarcie=await api('sygnaly',s,{},0)
  assert.equal(poRestarcie.ile,0)
  assert.equal(poRestarcie.lista.length,1)
  assert.ok(poRestarcie.lista[0].odczyt>0)
  assert.equal((await api('otworzUwage',s,{plan:1,odpowiedz:poRestarcie.lista[0].odpowiedz},0)).nowy,false)
  assert.deepEqual(await api('sygnaly',s,{},0),poRestarcie)
  const archiwalne=await api('pomiary',s,{plan:1},0)
  assert.deepEqual(archiwalne.historia.map(x=>x.sekundy),[1500,1601])
  assert.equal(archiwalne.wpisy[0].ocena,'Wolniej')
  assert.deepEqual(archiwalne.uwagi.map(x=>x.tekst),['Omówmy tempo.'])
  assert.equal((await api('uwagaBiegu',trener,{cel:'b2',plan:1,tekst:'Omówmy tempo.',znacznik:archiwalne.znacznik},0)).nowy,false)
  assert.deepEqual(archiwalne.ocena,{feel:'mid',comment:'Po biegu',wersja:1,dlaTrenera:true})
  assert.deepEqual(await api('pomiary',trener,{plan:1,cel:'b2'},0),
    {...archiwalne,ocena:{feel:'mid',comment:'Po biegu'}})
  assert.equal((await post('pomiar',s,{...odcinek,nr:2},0)).status,409)
  assert.deepEqual((await api('historiaSerii',trener,{cel:'b2'},0)).biegi.historia,po.biegi.historia)
  assert.deepEqual(po.biegi.historia.map(w=>w.wersja),[4,3,2,1])
  assert.equal(po.realizacja[0].wykonanie,null)
  assert.equal(po.importy.wyniki[0].planned_training_id,null)
})
for(const n of ['proba-lokalna','serie-lokalne','klub-lokalny']){
  assert.ok(statSync(join(katalog,n+'.sqlite')).size>0)
}
console.log('OK: trzy procesy, FIT z dwóch kart i zmiana tygodnia, odwołanie i przywrócenie, jednorazowe kody, stara sesja, posiłek, cztery medale, historia World, wizyta po restarcie, izolacja')
