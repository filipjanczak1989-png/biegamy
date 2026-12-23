// Uruchomić spoza czystej kopii kandydata, z jej katalogu głównego.
import test,{mock,after} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=process.env.KANDYDAT
function sprawdz(){
  assert.match(sha??'',/^[a-f0-9]{40}$/)
  assert.equal(git('rev-parse','HEAD'),sha)
  assert.equal(git('status','--porcelain'),'')
}
sprawdz()
after(sprawdz)
const dane=JSON.parse(readFileSync(new URL('scenariusze.json',import.meta.url)))
const one=plik=>import(pathToFileURL(process.cwd()+'/one/'+plik+'.mjs'))
const {scena,ath,TERAZ,DOBA}=await one('migracja/swiat-probny')
const {uid}=await one('migracja/stara-probna')
const {wczytaj,otworzOne}=await one('migracja/wczytaj')
const {plikiW}=await one('hosting/kopie')
const {licznik}=await one('migracja/licznik')
const {wspolny}=await one('heritage/wspolny')
const T=TERAZ+DOBA
mock.timers.enable({apis:['Date'],now:T})
console.log('Rekonstrukcje RC3',sha,process.version,process.env.TZ)
assert.equal(process.env.TZ,'Europe/Warsaw')

async function przygotuj(t,koniec){
  const s=scena()
  t.after(()=>s.zamknij())
  if(koniec){
    assert.match(koniec,/^\d{4}-\d\d-\d\d$/)
    s.pg.zapytaj("update public.akcje set koniec='"+koniec+"' where slug='dla-fabianka'")
  }
  const katalog=s.nowy()
  await wczytaj({paczka:s.eksportuj(T).paczka,katalog,wlasciciel:ath('trener'),zegar:()=>T})
  function baza(sql,...args){
    const db=new DatabaseSync(plikiW(katalog).klub,{readOnly:true})
    try{return db.prepare(sql).all(...args)}finally{db.close()}
  }
  const {konto}=baza('select konto from dawne_osoby where zrodlo=?',ath('ala'))[0]
  async function sesja(ms,fn){
    const o=otworzOne(katalog,{zegar:()=>ms,dopuszczona:()=>true})
    try{
      const id=o.p.otworz(konto,'biegamy','zawodnik')
      try{return await fn(o,id)}finally{o.p.zamknij(id)}
    }finally{o.zamknij()}
  }
  return {s,katalog,baza,sesja}
}

for(const przypadek of ['K1','K2','K3'])test(przypadek,async t=>{
  const {gpx,zegarek,km,oczekiwane}=dane[przypadek]
  const {s,katalog,sesja}=await przygotuj(t)
  const czas=1800,metry=5000
  await sesja(T,(o,id)=>o.uslugi.importy.gpx(o.p,id,{
    lapy:[[(Date.parse(gpx)-Date.UTC(1989,11,31))/1000,czas*1000,null,metry*100,null,null,null,null,null]],
    wersja:o.p.wykonaj(id,'porownaj',{}).wersja,potwierdzam:true
  }))
  const stan=()=>s.pg.zapytaj(`select count(*)::int as biegi, coalesce(sum(distance_km),0)::numeric as km
    from public.training_logs where athlete_id='${ath('ala')}' and logged_at >= '2026-12-20 00:00+01' and logged_at < '2026-12-22 00:00+01'`)[0]
  const suma=()=>Number(s.pg.zapytaj("select public.akcja_km_okna(id,start,'2026-12-23'::date) as km from public.akcje where slug='dla-fabianka'")[0].km)
  const przed=stan(),bazowe=suma()
  assert.ok(Number.isFinite(km))
  const start=new Date(zegarek).toISOString()
  s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type)
    values('${uid(740001)}','${ath('ala')}','Spokojny',${km},'30:00','${start}','${start}','intervals','intervals','i9400001','Run')`)
  const {raport,sql}=licznik({paczka:s.eksportuj(T).paczka,katalog,zegar:()=>T})
  s.pg.zapytaj(sql)
  const po=stan(),wynik=suma()
  s.pg.zapytaj(sql)
  assert.deepEqual(stan(),po,'ponowienie SQL nie może dopisać biegu')
  assert.equal(suma(),wynik)
  const faktyczne={biegi:po.biegi-przed.biegi,km:+(wynik-bazowe).toFixed(2),dopisaneKm:raport.dopisaneKm}
  if(przypadek==='K3')faktyczne.doDecyzji=raport.doDecyzji.podobne.length
  console.log(przypadek,JSON.stringify({oczekiwane,faktyczne,kmWierszy:+(po.km-przed.km).toFixed(2),juzLiczone:raport.juzLiczone}))
  assert.deepEqual(faktyczne,oczekiwane,przypadek+' • rozliczenie po wykonaniu SQL')
})

// Rejestrator tekstu widoku. Wybiera akcję, nie oblicza etykiety ani kilometrów.
async function opis(m){
  const tekst=[]
  const el=(_,tag,t='')=>{
    if(tag==='p')tekst.push(t)
    return {setAttribute(){},replaceChildren(){},append(){}}
  }
  const lista=(_,nazwa,opcje)=>{
    const i=nazwa==='Wybierz akcję'?m.historiaAkcji.findIndex(a=>a.skrot==='dla-fabianka'):0
    return {selectedIndex:i,value:opcje[i][0]}
  }
  await wspolny('Miasto Dobra',{root:{},el,lista,api:async (typ,q)=>{
    assert.equal(typ,'heritage')
    assert.equal(q.typ,'akcje')
    return m
  }})
  const linie=tekst.filter(t=>t.includes(' · cel '))
  assert.equal(linie.length,1)
  return linie[0]
}
test('H1',async t=>{
  const {koniec,odczytPo}=dane.H1
  const {baza,sesja}=await przygotuj(t,koniec)
  const zapis=()=>baza("select dane from dawne_wydarzenia where rodzaj='akcja' and json_extract(dane,'$.skrot')='dla-fabianka'")
  const przed=zapis()
  assert.equal(przed.length,1)
  async function odczyt(ms){
    mock.timers.setTime(ms)
    assert.equal(Date.now(),ms)
    const m=await sesja(ms,(o,id)=>o.spolecznosc({id,rewizja:o.p.kontekst(id).rewizja},{typ:'akcje'}))
    const a=m.historiaAkcji.find(a=>a.skrot==='dla-fabianka')
    assert.equal(a.do,koniec)
    return {naDzien:a.naDzien,metry:a.metry,stan:a.stan,link:!!a.naZywo,opis:await opis(m)}
  }
  assert.ok(new Date(Date.parse(odczytPo)).toLocaleDateString("sv-SE",{timeZone:"Europe/Warsaw"})>koniec)
  const pierwszy=await odczyt(T),drugi=await odczyt(Date.parse(odczytPo))
  assert.deepEqual(zapis(),przed)
  assert.equal(drugi.naDzien,pierwszy.naDzien)
  assert.equal(drugi.metry,pierwszy.metry)
  assert.ok(pierwszy.naDzien<koniec)
  console.log('H1',JSON.stringify({pierwszy,drugi,niezmienionaBaza:true}))
  assert.equal(drugi.opis,pierwszy.opis,'H1 • upływ czasu bez nowego importu nie zmienia opisu migawki')
})
