import test,{after,before} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {plikiW} from './hosting/kopie.mjs'
import {otworzOne,wczytaj} from './migracja/wczytaj.mjs'
import {opis,rozlicz} from './migracja/rozliczenie.mjs'
import {POMIJANE,kartka,policzPomijane,porownaj} from './migracja/porownanie.mjs'
import {TAJNE} from './migracja/stara-probna.mjs'
import {DOBA,MIN,TERAZ,ath,scena} from './migracja/swiat-probny.mjs'

// Reality Check 01: ta sama historia raz wpisana z ręki, a raz ze źródłem Strava. Dane są zmyślone.
const pomin=jestPostgres?false:'brak Postgresa na tym komputerze',H=3600000,NOTATKA='Zmyślona notatka z ręki'
let s,A
const zegar=()=>TERAZ+10*MIN
const id=(grupa,i)=>'7'+grupa+'000000-0000-4000-8000-'+String(i).padStart(12,'0')
const wczytajDo=async(strava,paczka=A.paczka)=>{const k=s.nowy();await wczytaj({paczka,katalog:k,wlasciciel:ath('trener'),zegar,...(strava?{strava}:{})});return k}
const kart=(k,kto)=>{const r=porownaj({paczka:A.paczka,katalog:k,pomijane:policzPomijane(s.pg.polaczenie)});assert.equal(r.niewyjasnione,0);return r.kartki.find(x=>x.osoba===kto)}
const sql=(k,plik,q,...a)=>{const db=new DatabaseSync(plikiW(k)[plik],{readOnly:true});try{return db.prepare(q).all(...a)}finally{db.close()}}
const konto=(k,kto)=>sql(k,'klub','SELECT konto FROM dawne_osoby WHERE zrodlo=?',ath(kto))[0].konto
let reczny,strava
before(async()=>{
  if(pomin)return
  s=scena()
  // Henryk i Grażyna dostają po 50 takich samych treningów: 48 biegów co dwa dni, start na 10 km i rower.
  for(const [grupa,kto,zrodlo] of [['1','henryk',"'manual','app',null"],['2','grazyna',"'strava','strava','s'||"]])
    for(let i=0;i<50;i++){
      const start=i===49,rower=i===48,km=start?10:rower?30:6+i%5,czas=start?'0:41:30':rower?'1:20:00':'0:'+String(33+i%5*5).padStart(2,'0')+':10',kiedy=new Date(TERAZ-(100-2*i)*DOBA-6*H).toISOString()
      s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,heart_rate,feel,comment,calories,splits,strava_link)
        values('${id(grupa,i)}','${ath(kto)}','${start?'Start':rower?'Rower':['Spokojny','Tempo','Wybieganie'][i%3]}',${km},'${czas}','${kiedy}','${kiedy}',${zrodlo+(grupa==='2'?`'${i}'`:'')},148,'good','${NOTATKA} ${i}',420,'[{"km":1,"s":330}]','https://www.strava.com/activities/${i}');select 1`)
    }
  A=s.eksportuj()
  const skrot=kto=>createHash('sha256').update(ath(kto)).digest('hex').slice(0,8)
  reczny=skrot('henryk');strava=skrot('grazyna')
},{timeout:180000})
after(()=>s?.zamknij())

test('ustalenie: ten sam trening z ręki jest w dzienniku, a ze Stravy tylko w historii, i wiadomo co znika',{skip:pomin},async()=>{
  const k=await wczytajDo(),r=kart(k,reczny),x=kart(k,strava)
  // Z ręki: kilometry, forma, rekord i liczba treningów bez zmian.
  assert.deepEqual([r.po.metry,r.po.biegi,r.po.treningi,r.rekordy,r.poza],[r.przed.metry,r.przed.biegi,r.przed.treningi,[],[]])
  assert.equal(r.przed.forma.stan,'policzona')
  assert.deepEqual(r.po.forma,r.przed.forma,'forma dzień po przejściu jest taka sama')
  // Ze Stravy: 50 treningów i wszystkie ich kilometry poza dziennikiem, rekord i forma znikają.
  const [poza]=x.poza
  assert.deepEqual([poza.powod,poza.treningi,poza.zrodla],['ze-stravy',50,{Strava:50}])
  assert.equal(x.przed.metry-x.po.metry,poza.metry)
  assert.ok(poza.metry>390000)
  assert.deepEqual(x.rekordy.find(z=>z.dystans==='10 km'),{dystans:'10 km',przed:2490,po:null})
  assert.equal(x.przed.forma.stan,'policzona')
  assert.notEqual(x.po.forma.stan,'policzona')
  assert.match(kartka(x),/50 × dane ze Stravy[^\n]+Strava 50/)
  assert.ok(rozlicz({paczka:A.paczka,katalog:k}).ok,'rozliczenie samo tego nie pokaże: każdy rekord ma swój los')
})

test('rodzaj biegu przechodzi razem z biegiem, a poprawka w One zaczyna się od wersji zero',{skip:pomin},async()=>{
  const k=await wczytajDo(),r=kart(k,reczny)
  assert.equal(r.po.bezRodzaju,0)
  const rodzaje=sql(k,'klub','SELECT rodzaj,wersja,count(*) n FROM rodzaje_biegow WHERE konto=? GROUP BY 1,2 ORDER BY 1',konto(k,'henryk')).map(w=>[w.rodzaj,w.wersja,w.n])
  assert.deepEqual(rodzaje.map(w=>w.slice(0,2)),[['Długi',0],['Spokojny',0],['Start',0],['Tempo',0]])
  // Zmiana w One wygrywa i nie cofa jej kolejne wczytanie.
  const o=otworzOne(k,{zegar}),kto=konto(k,'henryk'),ses=o.p.otworz(kto,'biegamy','zawodnik')
  o.uslugi.aktywnosci.rodzajBiegu(o.p,ses,{dostawca:'biegamy',id:id('1',0),rodzaj:'Podbiegi',wersja:0})
  o.p.zamknij(ses);o.zamknij()
  await wczytaj({paczka:A.paczka,katalog:k,wlasciciel:ath('trener'),zegar})
  assert.deepEqual(sql(k,'klub','SELECT rodzaj,wersja FROM rodzaje_biegow WHERE konto=? AND wpis=?',kto,id('1',0)).map(w=>[w.rodzaj,w.wersja]),[['Podbiegi',1]])
})

test('wariant prywatny: Strava liczy się osobie tak jak wpis z ręki, a trener jej nie widzi także po zgodzie',{skip:pomin},async()=>{
  const k=await wczytajDo('prywatnie'),kto=konto(k,'grazyna')
  // Grażyna ma w starej aplikacji trenerkę bez udokumentowanej zgody, więc jej treningi czekają na jedną odpowiedź.
  assert.deepEqual(kart(k,strava).poza.map(p=>[p.powod,p.treningi]),[['czeka',50]])
  const p=otworzOne(k,{zegar}),g=p.p.otworz(kto,'biegamy','zawodnik')
  await p.historia.polecenie(g,p.p.kontekst(g).rewizja,{typ:'decyzja',trener:true})
  p.p.zamknij(g);p.zamknij()
  const r=kart(k,reczny),x=kart(k,strava)
  for(const pole of ['metry','biegi','treningi','forma','rekordy'])assert.deepEqual(x.po[pole],x.przed[pole],pole)
  assert.deepEqual(x.poza,[])
  assert.deepEqual([r.po.metry,r.po.forma],[r.przed.metry,r.przed.forma])
  const z=rozlicz({paczka:A.paczka,katalog:k})
  assert.ok(z.ok,opis(z))
  const zapisy=sql(k,'klub',"SELECT zapis FROM przyjete_importy WHERE konto=? AND id LIKE '72%'",kto).map(w=>JSON.parse(w.zapis))
  assert.equal(zapisy.length,49)
  assert.ok(zapisy.every(w=>w.odbiorca===null),'bieg ze Stravy nie ma odbiorcy')
  assert.deepEqual(sql(k,'klub',"SELECT odbiorca FROM aktywnosci WHERE konto=? AND rodzaj='Rower'",kto).map(w=>w.odbiorca),[null])
  // Bartek zgadza się na trenera i ma jeden bieg ze Stravy: 8 km w 44:00.
  const o=otworzOne(k,{zegar}),bartek=konto(k,'bartek'),trener=konto(k,'trener'),jest=l=>l.filter(w=>w.metry===8000&&w.czas===2640).length
  try{
    const a=o.p.otworz(bartek,'biegamy','zawodnik')
    await o.historia.polecenie(a,o.p.kontekst(a).rewizja,{typ:'decyzja',trener:true})
    assert.equal(jest(o.p.wykonaj(a,'porownaj',{}).wpisy),1)
    const t=o.p.otworz(trener,'biegamy','trener'),widok=o.p.wykonaj(t,'raportBiegu',{cel:bartek})
    assert.ok(widok.wpisy.length>20,'pozostałe biegi trener widzi, bo osoba się zgodziła')
    assert.equal(jest(widok.wpisy),0)
    assert.ok(!JSON.stringify(widok).includes('"czas":2640'))
  }finally{o.zamknij()}
  await assert.rejects(()=>wczytajDo('wszystkim'),e=>e.kod===422)
})

test('pominięte pola: wiadomo ile i które przepadną na zawsze, bez jednego słowa treści',{skip:pomin},async()=>{
  const k=await wczytajDo(),r=kart(k,reczny),x=kart(k,strava),z=r.pomijane['wpis ręczny']
  assert.deepEqual([z.comment,z.feel,z.heart_rate,z.calories,z.splits,z.strava_link].map(Number),[50,50,50,50,50,50])
  assert.equal(Number(x.pomijane.Strava.comment),50)
  const tekst=kartka(r)
  assert.match(tekst,/notatka po treningu: wpis ręczny 50\. \*\*Nie da się pobrać ponownie/)
  assert.match(tekst,/tętno: wpis ręczny 50\. \*\*Nie da się pobrać ponownie/,'tętno wpisane z ręki nie wróci z zegarka')
  const wszystko=JSON.stringify(porownaj({paczka:A.paczka,katalog:k,pomijane:policzPomijane(s.pg.polaczenie)}))
  for(const slowo of [NOTATKA,TAJNE,ath('henryk'),ath('grazyna')])assert.ok(!wszystko.includes(slowo),slowo)
  // Notatki nie ma ani w paczce, ani w bazach One. Policzenie ich niczego nie przeniosło.
  assert.ok(!JSON.stringify(A.paczka.dane.training_logs).includes(NOTATKA))
  assert.ok(!JSON.stringify(sql(k,'klub','SELECT * FROM dawne')).includes(NOTATKA))
  assert.ok(Object.values(POMIJANE).every(p=>['nie','z zegarka'].includes(p.odzysk)))
})

test('zamek: prawdziwej paczki porównanie nie otworzy bez zgody dyrektora',{skip:pomin},async()=>{
  const k=await wczytajDo()
  assert.throws(()=>porownaj({paczka:{...A.paczka,manifest:{...A.paczka.manifest,syntetyczna:false}},katalog:k}),e=>e.kod===403)
})
