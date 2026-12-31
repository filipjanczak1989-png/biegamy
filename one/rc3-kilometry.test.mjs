import test,{after,before,mock} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {kopiaPlikow} from './convergence/dane-osobowe.mjs'
import {plikiW} from './hosting/kopie.mjs'
import {wspolny} from './heritage/wspolny.mjs'
import {DO_DECYZJI,PO_AKCJI,POWTORZENIE,SCHOWANY,numerZOne} from './migracja/biegi.mjs'
import {licznik} from './migracja/licznik.mjs'
import {powrot} from './migracja/powrot.mjs'
import {opis,rozlicz} from './migracja/rozliczenie.mjs'
import {otworzOne,wczytaj} from './migracja/wczytaj.mjs'
import {NAPRAWA,uid} from './migracja/stara-probna.mjs'
import {DOBA,MIN,TERAZ,ath,scena} from './migracja/swiat-probny.mjs'

// Każdy kilometr raz. Audyt 1d0ff4d3 (gałąź codex/rc3-audyt-k1-k3-h1): K1 bieg przez północ, K2 dwa treningi jednego dnia, K3 ten sam start
// i inny dystans, H1 opis migawki akcji. Licznik liczy prawdziwa funkcja starej bazy, a pytanie i odpowiedź idą przez moduły One.
const pomin=jestPostgres?false:'brak Postgresa na tym komputerze',H=3600000,T=TERAZ+DOBA,D=Date.parse('2026-12-20T00:00:00Z')
let s
before(()=>mock.timers.enable({apis:['Date'],now:T}))
before(()=>{if(!pomin)s=scena()},{timeout:120000})
after(()=>s?.zamknij())
const iso=ms=>new Date(ms).toISOString(),chwila=Date.parse
const klub=(k,q,...a)=>{const db=new DatabaseSync(plikiW(k).klub);try{return db.prepare(q)[/^\s*select/i.test(q)?'all':'run'](...a)}finally{db.close()}}
const konto=(k,kto)=>klub(k,'SELECT konto FROM dawne_osoby WHERE zrodlo=?',ath(kto))[0].konto
const wklad=(kto='ala',slug='dla-fabianka')=>Math.round(100*Number(s.pg.zapytaj(`select public.akcja_km_okna(id,start,(now() at time zone 'Europe/Warsaw')::date,array['${ath(kto)}']::uuid[]) km from public.akcje where slug='${slug}'`)[0].km))/100
let numer=810000
// Do poprawki z 1 grudnia stara aplikacja zapisywała godzinę miejsca, w którym ktoś biegł, tak jakby była uniwersalna.
const sekundy=t=>t?.split(':').reduce((a,x)=>a*60+Number(x),0)??0,miejscowa=(ms,strefa)=>chwila(new Date(ms).toLocaleString('sv-SE',{timeZone:strefa}).replace(' ','T')+'Z')+ms%1000
// Aktywność o znanym numerze stara baza przyjmuje raz (indeks training_logs_external_uniq), tak jak funkcja, której zgłasza ją intervals.icu.
function stary({kto='ala',km,czas=null,start,zegarek=false,nr='i'+(numer+1),typ='Spokojny',strefa='Europe/Warsaw'}){
  const id=uid(++numer),zapisano=start+sekundy(czas)*1000+20*MIN,godzina=zegarek&&zapisano<NAPRAWA?miejscowa(start,strefa):start
  s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type)
    select '${id}','${ath(kto)}','${typ}',${km},${czas===null?'null':`'${czas}'`},'${iso(godzina)}','${iso(zapisano)}','${zegarek?'intervals':'manual'}','${zegarek?'intervals':'app'}','${zegarek?nr:'app-'+numer}',${zegarek?"'Run'":'null'}
    where not exists (select 1 from public.training_logs where athlete_id='${ath(kto)}' and external_source='intervals' and external_id='${zegarek?nr:''}')`)
  return id
}
// Każda próba zaczyna od tej samej starej bazy.
const czysto=t=>t.after(()=>s.pg.zapytaj(`delete from public.training_logs where id::text >= '${uid(810000)}' and id::text < '${uid(1000000)}' or external_source='one'`))
async function przejscie(){
  const k=s.nowy()
  await wczytaj({paczka:s.eksportuj(T).paczka,katalog:k,wlasciciel:ath('trener'),zegar:()=>T})
  return k
}
const dogrywka=(k,ms=T+MIN)=>wczytaj({paczka:s.eksportuj(T).paczka,katalog:k,zegar:()=>ms})
async function osoba(k,kto,fn){
  const o=otworzOne(k,{zegar:()=>T,dopuszczona:()=>true}),id=o.p.otworz(konto(k,kto),'biegamy','zawodnik'),dziennik=()=>o.p.wykonaj(id,'porownaj',{}),pytaj=q=>o.historia.polecenie(id,o.p.kontekst(id).rewizja,q)
  try{return await fn({o,id,dziennik,pytaj,telefon:(nr,utc,metry,czas,{strefa='Europe/Warsaw',ruch=czas,...opcje}={})=>o.uslugi.importy.telefon(o.p,id,{id:nr,utc,strefa,metry,czas,ruch},opcje)})}finally{o.p.zamknij(id);o.zamknij()}
}
const odpowiedz=(k,licza,kto='ala')=>osoba(k,kto,async({pytaj})=>{
  const w=await pytaj({typ:'pytania'}),odpowiedzi=w.lista.map(p=>({nr:p.nr,licza:p.zapisy.filter(licza).map(z=>z.klucz)}))
  return pytaj({typ:'powtorzenia',odpowiedzi,wersja:w.wersja})
})
const pytania=(k,kto='ala')=>osoba(k,kto,async({pytaj})=>(await pytaj({typ:'pytania'})).lista)
const doLicznika=(k,opcje={})=>{const w=licznik({paczka:s.eksportuj(T).paczka,katalog:k,zegar:()=>T,...opcje});s.pg.zapytaj(w.sql);return w}
const biegi=(k,od,ile=1,kto='ala')=>osoba(k,kto,async({dziennik})=>dziennik().wpisy.filter(w=>w.utc>=od&&w.utc<od+ile*DOBA).map(w=>w.metry).sort((a,b)=>a-b))
const zgodne=k=>{const r=rozlicz({paczka:s.eksportuj(T).paczka,katalog:k});assert.ok(r.ok,opis(r));return r}
const gpx=(utc,sekundy,metry)=>[[(utc-Date.UTC(1989,11,31))/1000,sekundy*1000,null,metry*100,null,null,null,null,null]]
const DAWNE=2 // tyle pytań daje sama syntetyczna historia Ali: wpis z ręki obok zegarka i dwa identyczne wpisy

for(const [nazwa,plik,zegarek,km,oczekiwane] of [
  ['K1 bieg przez północ: plik GPX rusza 23:59:30, zegarek 00:00:30','2026-12-20T22:59:30Z','2026-12-20T23:00:30Z',5,{przybylo:5,dopisane:0,doDecyzji:0}],
  ['K2 dwa równe treningi jednego dnia, 7:00 i 19:00','2026-12-20T06:00:00Z','2026-12-20T18:00:00Z',5,{przybylo:10,dopisane:1,doDecyzji:0}],
  ['K3 ten sam start, 5 i 5,6 km: decyduje zawodnik','2026-12-20T06:00:00Z','2026-12-20T06:00:00Z',5.6,{przybylo:5.6,dopisane:0,doDecyzji:1}]
])test('audyt '+nazwa,{skip:pomin},async t=>{
  czysto(t)
  const k=await przejscie(),przed=wklad()
  await osoba(k,'ala',async({o,id,dziennik})=>o.uslugi.importy.gpx(o.p,id,{lapy:gpx(chwila(plik),1800,5000),wersja:dziennik().wersja,potwierdzam:true}))
  stary({km,czas:'30:00',start:chwila(zegarek),zegarek:true})
  const {raport,sql}=doLicznika(k),po=wklad()
  assert.deepEqual({przybylo:Math.round((po-przed)*100)/100,dopisane:raport.dopisane,doDecyzji:raport.doDecyzji.podobne.length},oczekiwane)
  // Idempotencja: ten sam plik drugi raz i nowy plik z nowej paczki niczego nie dopisują.
  s.pg.zapytaj(sql)
  assert.equal(wklad(),po)
  const drugi=doLicznika(k)
  assert.deepEqual([drugi.raport.dopisane,drugi.raport.poprawione,wklad()],[0,0,po])
  // Po dogrywce dziennik One mówi to samo co licznik: nic podwójnie i nic po cichu.
  await dogrywka(k)
  assert.equal((await pytania(k)).length-DAWNE,oczekiwane.doDecyzji)
  assert.deepEqual(await biegi(k,D,2),oczekiwane.dopisane?[5000,5000]:[5000])
  zgodne(k)
})

test('audyt H1 opis migawki akcji: liczba mówi, z którego jest dnia, także gdy akcja się skończyła i nie ma odnośnika',{skip:pomin},async t=>{
  czysto(t)
  t.after(()=>{mock.timers.setTime(T);s.pg.zapytaj("update public.akcje set koniec=null where slug='dla-fabianka'")})
  s.pg.zapytaj("update public.akcje set koniec='2026-12-24' where slug='dla-fabianka'")
  const k=await przejscie()
  const tekst=async(ms,skrot)=>{
    mock.timers.setTime(ms)
    const o=otworzOne(k,{zegar:()=>ms}),id=o.p.otworz(konto(k,'ala'),'biegamy','zawodnik'),linie=[]
    try{
      const m=await o.spolecznosc({id,rewizja:o.p.kontekst(id).rewizja},{typ:'akcje'}),el=(_,tag,t='')=>{if(tag==='p')linie.push(t);return {setAttribute(){},replaceChildren(){},append(){}}}
      await wspolny('Miasto Dobra',{root:{},el,lista:(_,nazwa,opcje)=>{const i=nazwa==='Wybierz akcję'?m.historiaAkcji.findIndex(a=>a.skrot===skrot):0;return {selectedIndex:i,value:opcje[i][0]}},api:async()=>m})
      return {liczba:linie.filter(t=>t.includes(' · cel ')),koniec:linie.filter(t=>t.startsWith('Akcja skończyła się')),ulica:m.ulica,odnosnik:!!m.historiaAkcji.find(a=>a.skrot===skrot).naZywo,wszystko:linie.join('\n')}
    }finally{o.p.zamknij(id);o.zamknij()}
  }
  const wTrakcie=await tekst(T,'dla-fabianka'),poKoncu=await tekst(chwila('2026-12-25T11:00:00Z'),'dla-fabianka')
  assert.deepEqual([wTrakcie.odnosnik,poKoncu.odnosnik],[true,false])
  assert.match(wTrakcie.liczba.join('|'),/^Stan z 2026-12-23 · [\d\s,]+ km · cel 5000 km$/)
  assert.deepEqual(poKoncu.liczba,wTrakcie.liczba,'upływ czasu nie zmienia opisu tej samej liczby')
  assert.deepEqual([wTrakcie.koniec.length,poKoncu.koniec.length],[0,1])
  assert.match(poKoncu.koniec[0],/2026-12-24.*Wyniku potwierdzonego przez organizatora One jeszcze nie ma/)
  // Także akcja zakończona przed przejściem: stara baza nie wie, czy organizator zatwierdził wynik, więc One tego nie twierdzi.
  const dawna=await tekst(T,'mikolajki')
  assert.match(dawna.liczba.join('|'),/^Stan z 2026-12-23 · /)
  assert.deepEqual([dawna.koniec,dawna.ulica],[[],null])
  assert.ok(!/zestawienie organizatora/i.test(wTrakcie.wszystko+poKoncu.wszystko+dawna.wszystko))
})

test('dwa treningi dziennie: rano telefon, wieczorem wpis z ręki. Pytanie, odpowiedź i licznik, w obie strony',{skip:pomin},async t=>{
  for(const osobne of [true,false])await t.test(osobne?'to dwa treningi':'to ten sam trening',async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad()
    await osoba(k,'ala',({telefon})=>telefon('rano',D+6*H,10000,3300))
    const id=stary({km:10,czas:'55:20',start:D+18*H})
    const {raport}=doLicznika(k)
    assert.deepEqual([raport.dopisane,raport.doDecyzji.podobne.length,raport.czekaKm,raport.czekaOsob,raport.bezPytania],[0,1,10,1,1],'nic nie ginie po cichu: raport mówi, ile kilometrów czeka i że nikt jeszcze nie zapytał')
    await dogrywka(k)
    assert.deepEqual(await biegi(k,D),[10000],'do odpowiedzi trening liczy się raz')
    assert.equal(doLicznika(k).raport.bezPytania,0)
    zgodne(k)
    const [pytanie]=(await pytania(k)).filter(p=>p.dzien==='2026-12-20')
    assert.deepEqual(pytanie.zapisy.map(z=>[z.skad,z.metry,z.godzina]),[['Telefon',10000,D+6*H],['BiegaMy.run · wpis ręczny',10000,null]])
    // Dwie pozostałe pary to dawna historia. Tam niczego nie zmieniamy.
    await odpowiedz(k,z=>osobne||z.klucz!=='stary/'+id)
    assert.equal(await pytania(k).then(l=>l.length),0)
    assert.deepEqual(await biegi(k,D),osobne?[10000,10000]:[10000])
    const L=doLicznika(k)
    assert.deepEqual([L.raport.dopisane,L.raport.doDecyzji.podobne.length,Math.round(wklad()-przed)],osobne?[1,0,20]:[0,0,10])
    s.pg.zapytaj(L.sql)
    assert.equal(Math.round(wklad()-przed),osobne?20:10)
    // Następna dogrywka nie pyta drugi raz o to samo i niczego nie dopisuje.
    const drugi=await dogrywka(k,T+2*MIN)
    assert.deepEqual([drugi.dziennik.zapisane,(await pytania(k)).length,await biegi(k,D)],[0,0,osobne?[10000,10000]:[10000]])
    zgodne(k)
  })
})

test('kolejność nie zmienia wyniku: licznik przed zegarkiem i zegarek przed licznikiem dają to samo',{skip:pomin},async t=>{
  const znaczniki=()=>s.pg.zapytaj("select external_type typ from public.training_logs where external_source='one' order by logged_at").map(r=>r.typ),plus=przed=>Math.round((wklad()-przed)*100)/100
  await t.test('zegarek dosłany po liczniku zastępuje wiersz z One',async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad()
    await osoba(k,'ala',({telefon})=>telefon('rano',D+6*H,10000,3300))
    assert.deepEqual([doLicznika(k).raport.dopisane,plus(przed)],[1,10])
    stary({km:10.05,czas:'55:00',start:D+6*H+20000,zegarek:true})
    const {raport,sql}=doLicznika(k)
    assert.deepEqual([raport.dopisane,raport.wylaczone,raport.wlaczone,plus(przed),znaczniki()],[0,1,0,10.05,[POWTORZENIE]])
    s.pg.zapytaj(sql)
    const drugi=doLicznika(k).raport
    assert.deepEqual([drugi.dopisane,drugi.wylaczone,drugi.wlaczone,plus(przed)],[0,0,0,10.05])
    await dogrywka(k)
    assert.deepEqual([await biegi(k,D),(await pytania(k)).length],[[10000],DAWNE])
    zgodne(k)
  })
  for(const [opis,wiersz] of [['wpis z ręki po liczniku',{km:10,czas:'55:20',start:D+18*H}],['zegarek o tej samej porze z innym dystansem',{km:11.2,czas:'55:00',start:D+6*H,zegarek:true}]])
    for(const osobne of [true,false])await t.test(opis+': '+(osobne?'dwa treningi':'jeden trening'),async t=>{
      czysto(t)
      const k=await przejscie(),przed=wklad()
      await osoba(k,'ala',({telefon})=>telefon('rano',D+6*H,10000,3300))
      doLicznika(k)
      const id=stary(wiersz),{raport}=doLicznika(k)
      assert.deepEqual([raport.dopisane,raport.wylaczone,raport.czekaKm,plus(przed),znaczniki()],[0,1,10,wiersz.km,[DO_DECYZJI]],'do odpowiedzi liczy się raz')
      await dogrywka(k)
      assert.deepEqual([await biegi(k,D),(await pytania(k)).length],[[10000],DAWNE+1])
      await odpowiedz(k,z=>osobne||z.klucz!=='stary/'+id)
      const po=doLicznika(k).raport
      assert.deepEqual([po.dopisane,po.wylaczone,po.wlaczone],osobne?[0,0,1]:[0,1,0])
      // Zawodnik wskazał zapis z One, więc przy wyraźnie innym dystansie stara baza dostaje jego liczbę.
      assert.deepEqual([plus(przed),znaczniki()],osobne?[10+wiersz.km,[null]]:[10,[POWTORZENIE]])
      assert.deepEqual([doLicznika(k).raport,plus(przed)].map(x=>x.wlaczone===undefined?x:[x.dopisane,x.wylaczone,x.wlaczone,x.poprawione]),[[0,0,0,0],osobne?10+wiersz.km:10])
      await dogrywka(k,T+2*MIN)
      assert.deepEqual([await biegi(k,D),(await pytania(k)).length],[osobne?[10000,wiersz.km*1000]:[10000],0])
      zgodne(k)
    })
  await t.test('licznik uruchomiony po porannym i jeszcze raz po wieczornym treningu',async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad(),raporty=[]
    for(const [nr,godzina] of [['rano',6],['wieczor',18]]){
      await osoba(k,'ala',({telefon})=>telefon(nr,D+godzina*H,10000,3300))
      raporty.push([doLicznika(k).raport.dopisane,plus(przed)])
    }
    assert.deepEqual(raporty,[[1,10],[1,20]])
  })
  await t.test('bieg schowany w One po liczniku przestaje się liczyć, a przywrócony liczy się znowu',async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad(),popraw=operacja=>osoba(k,'ala',({o,id,dziennik})=>o.uslugi.koryguj(o.p,id,{id:'rano',dostawca:'telefon',operacja,wersja:dziennik().wersja}))
    await osoba(k,'ala',({telefon})=>telefon('rano',D+6*H,10000,3300))
    doLicznika(k)
    await popraw('wycofaj')
    assert.deepEqual([doLicznika(k).raport.wylaczone,plus(przed),znaczniki()],[1,0,[SCHOWANY]])
    await popraw('przywroc')
    assert.deepEqual([doLicznika(k).raport.wlaczone,plus(przed),znaczniki()],[1,10,[null]])
  })
  await t.test('trening dopisany w starej aplikacji między paczką a plikiem wstrzymuje tylko tę osobę i te dni',async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad()
    await osoba(k,'ala',({telefon})=>{telefon('rano',D+6*H,10000,3300);telefon('dawniej',D-10*DOBA,6000,2000)})
    await osoba(k,'celina',({telefon})=>telefon('c',D+6*H,10000,3300))
    const c=wklad('celina'),{sql,raport}=licznik({paczka:s.eksportuj(T).paczka,katalog:k,zegar:()=>T})
    assert.equal(raport.dopisane,3)
    s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type) values('${uid(820000)}','${ath('ala')}','Spokojny',10.03,'55:10','${iso(D+6*H)}','${iso(T+MIN)}','intervals','intervals','i820000','Run')`)
    s.pg.zapytaj(sql)
    assert.deepEqual([plus(przed),Math.round(wklad('celina')-c)],[16.03,10])
    const drugi=doLicznika(k).raport
    assert.deepEqual([drugi.dopisane,plus(przed)],[0,16.03])
  })
})

test('dwa równe biegi w One i jeden wpis z ręki to jedno pytanie, a do licznika trafia tylko ten, którego stara baza nie zna',{skip:pomin},async t=>{
  czysto(t)
  const k=await przejscie(),przed=wklad()
  await osoba(k,'ala',({telefon})=>{telefon('a',D+6*H,8000,2600);telefon('b',D+17*H,8050,2650)})
  stary({km:8,czas:'43:30',start:D+19*H})
  await dogrywka(k)
  const l=(await pytania(k)).filter(p=>p.dzien==='2026-12-20')
  assert.deepEqual(l.map(p=>p.zapisy.length),[3])
  // Trzeci bieg z tego dnia pojawił się już po zadaniu pytania. Raport mówi, że o niego nikt jeszcze nie zapytał.
  await osoba(k,'ala',async({o,id,telefon,dziennik})=>{
    telefon('c',D+13*H,8100,2650,{osobny:true})
    const {raport}=doLicznika(k)
    assert.deepEqual([raport.doDecyzji.podobne.length,raport.bezPytania],[3,1])
    await o.uslugi.koryguj(o.p,id,{id:'c',dostawca:'telefon',operacja:'wycofaj',wersja:dziennik().wersja})
  })
  await odpowiedz(k,z=>!z.klucz.startsWith('stary/')||z.dzien!=='2026-12-20')
  const {raport}=doLicznika(k)
  assert.deepEqual([raport.dopisane,raport.dopisaneKm,Math.round((wklad()-przed)*100)/100],[1,8.05,16.05],'wpis z ręki odpowiada bliższemu z dwóch biegów')
  assert.deepEqual(await biegi(k,D),[8000,8050])
})

test('pary: każdy stary rekord zastępuje jeden bieg z One, a przydział obejmuje jak najwięcej biegów',{skip:pomin},async t=>{
  const doliczone=async(k,przed)=>{const {raport}=doLicznika(k);return [raport.dopisane,raport.doDecyzji.podobne.length,Math.round((wklad()-przed)*100)/100]}
  await t.test('dwa biegi wokół północy i dwa wpisy z ręki: bliższy wpis nie zabiera jedynej pary drugiemu',async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad()
    // Pierwszy bieg trwa przez północ, więc pasuje do obu dat. Drugi tylko do późniejszej.
    await osoba(k,'ala',({telefon})=>{telefon('nocny',D+22*H+30*MIN,10100,3300);telefon('dzienny',D+33*H,10400,3400)})
    stary({km:10,czas:null,start:D+36*H});stary({km:10,czas:null,start:D+12*H})
    await dogrywka(k)
    assert.deepEqual((await pytania(k)).filter(p=>p.dzien>='2026-12-20').map(p=>p.zapisy.length),[4])
    await odpowiedz(k,z=>!z.klucz.startsWith('stary/')||z.dzien<'2026-12-20')
    assert.deepEqual(await doliczone(k,przed),[0,0,20])
  })
  await t.test('dwa równe dystanse: wpis z ręki odpowiada biegowi o tym samym czasie',async t=>{
    czysto(t)
    const k=await przejscie()
    await osoba(k,'ala',({telefon})=>{telefon('a',D+6*H,10000,3300);telefon('b',D+17*H,10000,3900)})
    doLicznika(k)
    const reka=stary({km:10,czas:'1:05:10',start:D+20*H})
    await dogrywka(k)
    await odpowiedz(k,z=>z.klucz!=='stary/'+reka)
    doLicznika(k)
    assert.deepEqual(s.pg.zapytaj("select external_id nr,external_type typ from public.training_logs where external_source='one' order by logged_at"),[{nr:'telefon-a',typ:null},{nr:'telefon-b',typ:POWTORZENIE}])
  })
  await t.test('zegarek jednego biegu i wpis z ręki drugiego',async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad()
    await osoba(k,'ala',({telefon})=>{telefon('rano',D+6*H,10000,3300);telefon('wieczor',D+18*H,10060,3310)})
    stary({km:10.01,czas:'55:00',start:D+6*H,zegarek:true});const reka=stary({km:10,czas:'55:10',start:D+20*H})
    await dogrywka(k)
    await odpowiedz(k,z=>z.klucz!=='stary/'+reka)
    assert.deepEqual(await doliczone(k,przed),[0,0,20.01])
    assert.deepEqual(await biegi(k,D),[10000,10060])
  })
  await t.test('schowany plik nie zabiera rekordu z zegarka temu, którym osoba go zastąpiła',async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad()
    await osoba(k,'ala',async({o,id,telefon,dziennik})=>{
      const {id:plik}=o.uslugi.importy.gpx(o.p,id,{lapy:gpx(D+6*H,3300,9900),wersja:dziennik().wersja,potwierdzam:true})
      await o.uslugi.koryguj(o.p,id,{id:plik,dostawca:'gpx',operacja:'wycofaj',wersja:dziennik().wersja})
      telefon('zamiast',D+6*H,10000,3300)
    })
    stary({km:10.02,czas:'55:00',start:D+6*H,zegarek:true})
    assert.deepEqual(await doliczone(k,przed),[0,0,10.02])
    assert.deepEqual(doLicznika(k).raport.doDecyzji.ukryteWOne,[])
  })
  await t.test('stara baza liczy jeden bieg dwa razy: tego nie poprawia automat, ale raport to pokazuje',async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad()
    await osoba(k,'ala',({telefon})=>telefon('rano',D+6*H,10000,3300))
    const zegarek=stary({km:10.01,czas:'55:00',start:D+6*H,zegarek:true}),kopia=stary({km:10,czas:'55:10',start:D+20*H})
    await dogrywka(k)
    await odpowiedz(k,z=>z.klucz!=='stary/'+kopia)
    const {raport}=doLicznika(k)
    assert.deepEqual([raport.dopisane,raport.doDecyzji.innaSuma.sort(),Math.round((wklad()-przed)*100)/100],[0,[zegarek,kopia].sort(),20.01])
  })
  await t.test('dwa zapisy z tej samej pory, które osoba świadomie zostawiła w One: licznik mówi to samo co dziennik',async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad()
    await osoba(k,'ala',({telefon})=>{telefon('a',D+6*H,10000,3300);telefon('b',D+6*H+MIN,10050,3290,{osobny:true})})
    stary({km:10.02,czas:'55:00',start:D+6*H,zegarek:true})
    assert.deepEqual([await biegi(k,D),await doliczone(k,przed)],[[10000,10050],[1,0,20.07]])
  })
  await t.test('drugi zegarek tego samego biegu, dosłany do starej aplikacji po przejściu',async t=>{
    czysto(t)
    stary({km:10,czas:'55:00',start:D+6*H,zegarek:true})
    const k=await przejscie(),drugi=stary({km:10.05,czas:'54:50',start:D+6*H+20000,zegarek:true}),{dziennik}=await dogrywka(k)
    assert.deepEqual([dziennik.zapisane,await biegi(k,D),(await pytania(k)).length,doLicznika(k).raport.doDecyzji.ukryteWOne],[0,[10000],DAWNE,[drugi]])
  })
  await t.test('powtórzenie zastępuje tylko bieg z tego samego pytania',async t=>{
    czysto(t)
    stary({km:10.02,czas:'55:00',start:D+6*H,zegarek:true})
    const kopia=stary({km:10,czas:'55:10',start:D+20*H}),k=await przejscie(),przed=wklad()
    await odpowiedz(k,z=>z.klucz!=='stary/'+kopia)
    await osoba(k,'ala',({telefon})=>telefon('wieczor',D+18*H,10000,3300))
    const {raport}=doLicznika(k)
    assert.deepEqual([raport.dopisane,raport.doDecyzji.ukryteWOne,Math.round(wklad()-przed)],[1,[kopia],10])
  })
  await t.test('trzy biegi i dwie kopie jednego z nich: kopia nie zastępuje biegu, do którego nie pasuje',async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad()
    await osoba(k,'ala',({telefon})=>{telefon('krotszy',D+6*H,8100,2700);telefon('dluzszy',D+13*H,10000,3300)})
    const kopie=[17,18].map(g=>stary({km:10,czas:'55:10',start:D+g*H})),trzeci=stary({km:9,czas:'50:00',start:D+19*H})
    await dogrywka(k)
    assert.deepEqual((await pytania(k)).filter(p=>p.dzien==='2026-12-20').map(p=>p.zapisy.length),[5],'9 km pasuje do obu, więc to jedno pytanie')
    await odpowiedz(k,z=>!kopie.includes(z.klucz.slice(6)))
    const {raport}=doLicznika(k)
    assert.deepEqual([raport.dopisane,raport.dopisaneKm,raport.poprawione,raport.doDecyzji.innaSuma.sort()],[1,8.1,0,kopie.sort()])
    assert.deepEqual([await biegi(k,D),Math.round((wklad()-przed)*10)/10,!!trzeci],[[8100,9000,10000],37.1,true])
  })
  await t.test('poprawka z One idzie do licznika, choć stara baza ma dystans co do metra',async t=>{
    czysto(t)
    stary({km:10.1234,czas:'56:00',start:D+6*H})
    const k=await przejscie(),przed=wklad()
    await osoba(k,'ala',async({o,id,dziennik})=>{
      const w=dziennik().wpisy.find(x=>x.metry===10123)
      await o.uslugi.koryguj(o.p,id,{id:w.id,dostawca:w.dostawca,operacja:'dystans',metry:10500,wersja:dziennik().wersja})
    })
    const {raport}=doLicznika(k)
    assert.deepEqual([raport.poprawione,raport.doDecyzji.zmienioneWObuMiejscach,Math.round((wklad()-przed)*100)],[1,[],38])
  })
  await t.test('jedna aktywność w starej bazie dwa razy pod tym samym numerem, w tym raz z innym dystansem: pytanie i spójna odpowiedź w obie strony',async t=>{
    for(const [zostaje,metry] of [['stara',12000],['telefon',10000]])await t.test('prawdziwy jest zapis: '+zostaje,async t=>{
      czysto(t)
      const k=await przejscie()
      await osoba(k,'ala',({telefon})=>telefon('t',D+6*H,10000,3300))
      const kopia=(km,zapis)=>{const id=uid(++numer);s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type)
        values('${id}','${ath('ala')}','Spokojny',${km},'55:00','${iso(D+6*H)}','${iso(zapis)}','intervals','intervals','i-dwa-razy','Run')`);return id}
      const poprawiona=kopia(12,D+8*H),surowa=kopia(10,D+9*H),stan=()=>[poprawiona,surowa].map(x=>klub(k,'SELECT stan FROM dawne WHERE id=?',x)[0].stan)
      await dogrywka(k)
      zgodne(k)
      assert.deepEqual([stan(),(await pytania(k)).filter(p=>p.dzien==='2026-12-20').map(p=>p.zapisy.map(z=>z.klucz))],[['pytanie','historia'],[['bieg/telefon/t','stary/'+poprawiona]]])
      await odpowiedz(k,z=>z.dzien!=='2026-12-20'||z.klucz===(zostaje==='stara'?'stary/'+poprawiona:'bieg/telefon/t'))
      await dogrywka(k,T+2*MIN)
      zgodne(k)
      assert.deepEqual([await biegi(k,D),doLicznika(k).raport.dopisane],[[metry],0])
    })
  })
  await t.test('podpowiedź dostaje tylko niemal dokładna kopia z ręki',async t=>{
    czysto(t)
    const k=await przejscie()
    await osoba(k,'ala',({telefon})=>{telefon('a',D+6*H,10000,3300);telefon('b',D+DOBA+6*H,8000,2700)})
    stary({km:10,czas:'55:20',start:D+18*H});stary({km:8.3,czas:'1:00:00',start:D+DOBA+18*H})
    await dogrywka(k)
    assert.deepEqual((await pytania(k)).filter(p=>p.dzien>='2026-12-20').map(p=>[p.dzien,p.podpowiedz]),[['2026-12-21',null],['2026-12-20',['bieg/telefon/a']]])
  })
  await t.test('kopia biegu, który przyszedł ze starej aplikacji, też czeka na odpowiedź',async t=>{
    czysto(t)
    stary({km:9.31,czas:'50:10',start:D+6*H,zegarek:true})
    const k=await przejscie(),kopia=stary({km:9.3,czas:'50:00',start:D+20*H}),inny=stary({km:9.3,czas:'41:00',start:D+21*H})
    const {dziennik}=await dogrywka(k)
    assert.deepEqual([dziennik.zapisane,await biegi(k,D)],[1,[9300,9310]],'ten sam dystans w innym tempie to drugi trening')
    const [p]=(await pytania(k)).filter(p=>p.dzien==='2026-12-20')
    assert.ok(p.zapisy.some(z=>z.klucz==='stary/'+kopia))
    await odpowiedz(k,z=>z.klucz!=='stary/'+kopia)
    assert.deepEqual([await biegi(k,D),doLicznika(k).raport.doDecyzji.ukryteWOne.includes(kopia)],[[9300,9310],true])
    assert.ok(inny)
  })
})

test('pytanie żyje tak długo, jak jego powód, a po odpowiedzi następne wczytanie niczego nie zmienia',{skip:pomin},async t=>{
  czysto(t)
  const k=await przejscie(),nowe=async()=>(await pytania(k)).filter(p=>p.dzien>='2026-12-20')
  await osoba(k,'ala',({telefon})=>telefon('rano',D+6*H,10000,3300))
  const id=stary({km:10,czas:'55:20',start:D+18*H})
  await dogrywka(k)
  const [pierwsze]=await nowe()
  await dogrywka(k,T+2*MIN)
  assert.equal((await nowe())[0].nr,pierwsze.nr,'to samo pytanie nie dostaje nowego numeru')
  // Osoba poprawiła wpis jeszcze w starej aplikacji. To nie jest już podobny bieg, więc wchodzi do dziennika bez pytania.
  s.pg.zapytaj(`update public.training_logs set distance_km=15,duration='1:25:00' where id='${id}'`)
  await dogrywka(k,T+3*MIN)
  assert.deepEqual([await nowe(),await biegi(k,D)],[[],[10000,15000]])
  zgodne(k)
  for(const licza of [z=>z.klucz!=='bieg/telefon/drugi',()=>true]){
    await osoba(k,'ala',({telefon})=>telefon('drugi',D+DOBA+6*H,8000,2700))
    const drugi=stary({km:8,czas:'45:10',start:D+DOBA+18*H})
    await dogrywka(k,T+4*MIN)
    await odpowiedz(k,licza)
    const po=await dogrywka(k,T+5*MIN)
    assert.deepEqual([po.historia.nowe,po.historia.zmienione,po.dziennik.zapisane,(await pytania(k)).length],[0,0,0,0])
    s.pg.zapytaj(`delete from public.training_logs where id='${drugi}'`)
  }
})

test('bieg połączony z planem: o jego obecności decyduje plan, a o wpisie obok zawodnik',{skip:pomin},async t=>{
  czysto(t)
  const k=await przejscie()
  await osoba(k,'ala',({telefon})=>telefon('rano',D+6*H,10000,3300))
  // Zapis FIT powstaje razem z przypisaniem do planu, a tego syntetyczna historia nie ma. Do próby wystarczy jego wpis w dzienniku.
  klub(k,"UPDATE przyjete_importy SET dostawca='fit',zapis=json_set(zapis,'$.dostawca','fit') WHERE id='rano'")
  const id=stary({km:10,czas:'55:20',start:D+18*H})
  await dogrywka(k)
  const [p]=(await pytania(k)).filter(p=>p.dzien==='2026-12-20'),[fit,reka]=p.zapisy.map(z=>z.klucz),odp=licza=>osoba(k,'ala',async({pytaj,dziennik})=>pytaj({typ:'powtorzenia',odpowiedzi:[{nr:p.nr,licza}],wersja:dziennik().wersja}))
  assert.deepEqual([fit,reka,p.zapisy[0].stoi],['bieg/fit/rano','stary/'+id,true])
  await assert.rejects(odp([reka]),e=>e.kod===409)
  await odp([fit])
  assert.deepEqual(await biegi(k,D),[10000])
  // Przypisanie do planu wycofano. Odpowiedź można wtedy zmienić na sam wpis z ręki, a schowanego biegu nie da się tędy przywrócić.
  klub(k,"INSERT INTO przyjete_importy(org,konto,dostawca,id,wersja,zapis) SELECT org,konto,dostawca,id,wersja+1,json_set(zapis,'$.aktywny',json('false'),'$.wersja',wersja+1) FROM przyjete_importy WHERE dostawca='fit'")
  await assert.rejects(odp([fit]),e=>e.kod===409)
  await odp([reka])
  assert.deepEqual(await biegi(k,D),[10000])
  zgodne(k)
})

test('rozliczenie nie wierzy na słowo, a kopia danych pokazuje osobie pytanie i jej odpowiedź',{skip:pomin},async t=>{
  czysto(t)
  const k=await przejscie(),kody=()=>rozlicz({paczka:s.eksportuj(T).paczka,katalog:k}).problemy.map(p=>p.kod)
  await osoba(k,'ala',({telefon})=>telefon('rano',D+6*H,10000,3300))
  const id=stary({km:10,czas:'55:20',start:D+18*H})
  await dogrywka(k)
  assert.deepEqual(kody(),[])
  const psuj=(polecenie,oczekiwane)=>{klub(k,'UPDATE dawne_pytania SET '+polecenie);assert.deepEqual(kody(),oczekiwane)}
  psuj("konto='obce' WHERE dzien='2026-12-20'",['trening czeka na odpowiedź, a osoba nie ma pytania'])
  psuj("konto='"+konto(k,'ala')+"' WHERE konto='obce'",[])
  await odpowiedz(k,z=>z.klucz!=='stary/'+id)
  assert.deepEqual(kody(),[])
  const moje=kopiaPlikow(plikiW(k),konto(k,'ala')).find(x=>x.sekcja==='Pytania o powtórzone treningi').wiersze.find(w=>w.dzien==='2026-12-20')
  assert.deepEqual(moje,{organizacja:'biegamy',dzien:'2026-12-20',stan:'gotowe',zapisy:[
    {dzien:'2026-12-20',godzina:D+6*H,metry:10000,czas:3300,skad:'Telefon',osobny_trening:true},{dzien:'2026-12-20',godzina:null,metry:10000,czas:3320,skad:'BiegaMy.run · wpis ręczny',osobny_trening:false}]})
  psuj("licza='[\"bieg/telefon/rano\",\"stary/"+id+"\"]' WHERE dzien='2026-12-20'",['trening uznany za znany, a One go nie ma'])
})

test('sąsiedni dzień: wieczorny bieg wpisany następnego dnia rano czeka na swoją kolej i nie rozciąga cudzego pytania',{skip:pomin},async t=>{
  czysto(t)
  stary({km:6,czas:'33:00',start:D-5*DOBA+12*H})
  const k=await przejscie(),przed=wklad(),nowe=async()=>(await pytania(k)).filter(p=>p.dzien>='2026-12-20').map(p=>p.zapisy.map(z=>z.klucz)),raport=()=>{const {raport}=doLicznika(k);return [raport.dopisane,raport.doDecyzji.podobne.length,raport.bezPytania]}
  await osoba(k,'ala',({telefon})=>{telefon('wieczor',D+18*H,10000,3300);telefon('nazajutrz',D+DOBA+16*H,10200,3400);telefon('petla',D-4*DOBA+6*H,6000,1980)})
  const z='stary/'+stary({km:10,czas:'55:10',start:D+DOBA+12*H})
  await dogrywka(k)
  assert.deepEqual(await nowe(),[[z,'bieg/telefon/nazajutrz']],'jedno krótkie pytanie, o wpis i bieg z tego samego dnia')
  assert.deepEqual(raport(),[1,2,0],'wieczorny bieg czeka na tę samą odpowiedź, a pętla z innego tygodnia liczy się od razu')
  await odpowiedz(k,()=>true)
  assert.deepEqual(raport(),[1,1,1])
  await dogrywka(k,T+2*MIN)
  assert.deepEqual(await nowe(),[['bieg/telefon/wieczor',z]],'dopiero teraz pytamy o bieg z poprzedniego wieczoru')
  await odpowiedz(k,x=>x.klucz!==z)
  assert.deepEqual([raport(),Math.round((wklad()-przed)*10)/10],[[0,0,0],26.2])
  await dogrywka(k,T+3*MIN)
  assert.deepEqual([await nowe(),await biegi(k,D,2)],[[],[10000,10200]])
  zgodne(k)
})

// Wieczorny bieg pasuje do daty następnego dnia, bo kto kończy przed północą, siada do wpisu już po niej. Raz sam zahacza o północ, raz nie.
for(const [nazwa,wieczorem] of [['bieg kończy się po północy',D+22*H+30*MIN],['bieg kończy się przed północą',D+21*H+30*MIN]])
test('bliźniaki: jeden wpis z ręki pasuje do dwóch równych biegów, a drugi z nich ma swój wpis dopiero pod następnym dniem, '+nazwa,{skip:pomin},async t=>{
  czysto(t)
  const k=await przejscie(),przed=wklad(),nowe=async()=>(await pytania(k)).filter(p=>p.dzien>='2026-12-20').map(p=>p.zapisy.map(z=>z.klucz))
  await osoba(k,'ala',({telefon})=>{telefon('wieczorem',wieczorem,10100,3400);telefon('nazajutrz',D+DOBA+17*H,10000,3300)})
  const [z1,z2]=[[10,null,D+DOBA+12*H],[10,'55:10',D+2*DOBA+8*H]].map(([km,czas,start])=>'stary/'+stary({km,czas,start}))
  await dogrywka(k)
  assert.deepEqual(await nowe(),[['bieg/telefon/wieczorem',z1,'bieg/telefon/nazajutrz']])
  await odpowiedz(k,z=>z.klucz!==z1)
  // Wpis z1 dostał parę, ale nie wiadomo na pewno którą. Dopóki drugi bieg ma otwarte pytanie, licznik nie dopisuje żadnego.
  const {raport}=doLicznika(k)
  assert.deepEqual([raport.dopisane,raport.doDecyzji.podobne.length,Math.round(wklad()-przed)],[0,1,20])
  await dogrywka(k,T+2*MIN)
  assert.deepEqual(await nowe(),[['bieg/telefon/nazajutrz',z2]])
  await odpowiedz(k,z=>z.klucz!==z2)
  assert.deepEqual([doLicznika(k).raport.dopisane,Math.round(wklad()-przed)],[0,20])
  await dogrywka(k,T+3*MIN)
  assert.deepEqual([await nowe(),await biegi(k,D,3)],[[],[10000,10100]])
  zgodne(k)
})

test('strefy czasowe: Nowy Jork i Tokio, telefon i plik bez strefy, a w starej aplikacji wpis z tamtejszą datą',{skip:pomin},async t=>{
  for(const [nazwa,start,strefa,dzien] of [['Nowy Jork, telefon',D+25*H,'America/New_York','2026-12-20'],['Tokio, telefon',D+21*H,'Asia/Tokyo','2026-12-21'],['Nowy Jork, plik GPX',D+25*H,null,'2026-12-20']])await t.test(nazwa,async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad()
    await osoba(k,'ala',async({o,id,telefon,dziennik})=>strefa?telefon('daleko',start,9040,2900,{strefa}):o.uslugi.importy.gpx(o.p,id,{lapy:gpx(start,2900,9040),wersja:dziennik().wersja,potwierdzam:true}))
    stary({km:9,czas:'48:20',start:chwila(dzien+'T17:00:00Z')})
    assert.deepEqual([doLicznika(k).raport.doDecyzji.podobne.length,Math.round(wklad()-przed)],[1,9])
  })
})

test('godzina dawnego biegu nie zmienia się od wpisów, które doszły później, ani od poprawki godzin w starej bazie',{skip:pomin},async t=>{
  czysto(t)
  // Trener zapisał ten bieg z zegarka w godzinach, w których stara aplikacja właśnie przestawała mylić strefy. Granicę odgadujemy z danych.
  const id=uid(500091),wiersz=x=>s.pg.zapytaj(`select logged_at from public.training_logs where id='${x}'`)[0].logged_at,ustaw=(x,ms)=>s.pg.zapytaj(`update public.training_logs set logged_at='${iso(ms)}' where id='${x}'`),bylo=wiersz(id)
  const listopad=s.pg.zapytaj(`select id from public.training_logs where athlete_id='${ath('ala')}' and source='intervals' and created_at<'2026-11-30' order by logged_at desc limit 1`)[0].id,bylo11=wiersz(listopad)
  t.after(()=>{ustaw(id,chwila(bylo));ustaw(listopad,chwila(bylo11))})
  const rower=stary({km:20,czas:'50:00',start:D+8*H,zegarek:true,typ:'Rower'}),k=await przejscie(),jest=(x=id)=>klub(k,"SELECT dane,dzien FROM dawne WHERE id=?",x).map(r=>[JSON.parse(r.dane).utc,r.dzien])[0],przed=jest(),przed11=jest(listopad)
  assert.deepEqual([przed[0],przed11[0]],[chwila(bylo)-H,chwila(bylo11)-H])
  // Ala ma swój bieg z tamtego popołudnia w One z telefonu, a w starej aplikacji z zegarka. To jeden trening i nikt o nic nie pyta.
  const dzien=chwila('2026-11-30T23:00:00Z'),ala=async()=>[(await pytania(k)).length-DAWNE,await biegi(k,dzien)]
  await osoba(k,'ala',({telefon})=>telefon('t',chwila('2026-12-01T15:30:00Z'),7000,2100))
  stary({km:7,czas:'35:00',start:chwila('2026-12-01T15:30:00Z'),zegarek:true})
  await dogrywka(k)
  const pierwszy=await ala()
  assert.equal(pierwszy[0],0)
  // Bieg z Nowego Jorku, zapisany w tym samym oknie: jego godzina wygląda na prawdziwą, więc granica wypada teraz wcześniej.
  stary({kto:'bartek',km:6,czas:'30:00',start:chwila('2026-12-01T14:40:00Z'),zegarek:true,strefa:'America/New_York'})
  await dogrywka(k,T+2*MIN)
  zgodne(k)
  assert.deepEqual([jest(),await ala()],[przed,pierwszy])
  // Dyrektor poprawia w starej bazie dwa zapisy, a pozostałe nadal mają godzinę bez strefy.
  ustaw(id,przed[0])
  ustaw(listopad,przed11[0])
  // Kto naprawdę przestawił godzinę zapisu, ten ją zmienił.
  ustaw(rower,D+20*H)
  await dogrywka(k,T+3*MIN)
  zgodne(k)
  assert.deepEqual([jest(),jest(listopad),jest(rower)],[przed,przed11,[D+20*H,'2026-12-20']],'poprawiony zapis mówi to samo, co One wie od początku')
  assert.deepEqual([doLicznika(k).raport.dopisane,powrot({paczka:s.eksportuj(T).paczka,katalog:k,zegar:()=>T}).raport.dopisane.training_logs],[0,0])
})

test('ultra: inny czas z postojami, zapis w dwóch częściach i bateria, która padła w połowie',{skip:pomin},async t=>{
  await t.test('czas z postojami i czas w ruchu to jeden bieg',async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad()
    await osoba(k,'ala',({telefon})=>telefon('ultra',D+5*H,80400,14.5*3600))
    stary({km:81.3,czas:'12:10:00',start:D+5*H+MIN,zegarek:true})
    s.pg.zapytaj(powrot({paczka:s.eksportuj(T).paczka,katalog:k,zegar:()=>T}).sql)
    assert.equal(Math.round((wklad()-przed)*10)/10,81.3)
    await dogrywka(k)
    assert.deepEqual([await biegi(k,D),(await pytania(k)).length],[[80400],DAWNE])
    zgodne(k)
  })
  await t.test('jeden zapis w One, dwa w starej aplikacji',async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad()
    await osoba(k,'ala',({telefon})=>telefon('ultra',D+5*H,45000,18000))
    stary({km:30,czas:'3:15:00',start:D+5*H,zegarek:true});stary({km:15.1,czas:'1:35:00',start:D+5*H+12000000,zegarek:true})
    await dogrywka(k)
    assert.deepEqual((await pytania(k)).filter(p=>p.dzien==='2026-12-20').map(p=>p.zapisy.map(z=>z.metry)),[[45000,30000,15100]])
    await odpowiedz(k,z=>z.klucz.startsWith('bieg/')||z.dzien!=='2026-12-20')
    const {raport}=doLicznika(k)
    assert.deepEqual([raport.dopisane,raport.poprawione,raport.doDecyzji.innaSuma,Math.round((wklad()-przed)*10)/10],[0,0,[],45.1],'dwie części mają razem tyle, ile cały bieg')
    assert.deepEqual(await biegi(k,D),[45000])
  })
  await t.test('zegarek padł, zawodnik wskazuje pełny zapis z One: stara baza dostaje brakujące kilometry',async t=>{
    czysto(t)
    const k=await przejscie(),przed=wklad()
    await osoba(k,'ala',({telefon})=>telefon('ultra',D+5*H,90000,13*3600))
    const id=stary({km:52,czas:'6:40:00',start:D+5*H,zegarek:true})
    await dogrywka(k)
    assert.equal(Math.round(wklad()-przed),52)
    await odpowiedz(k,z=>z.klucz.startsWith('bieg/')||z.dzien!=='2026-12-20')
    const {raport}=doLicznika(k)
    assert.deepEqual([raport.dopisane,raport.poprawione,Math.round(wklad()-przed)],[0,1,90])
    assert.equal(Number(s.pg.zapytaj(`select distance_km km from public.training_logs where id='${id}'`)[0].km),90)
    assert.deepEqual([doLicznika(k).raport.poprawione,Math.round(wklad()-przed)],[0,90],'drugi raz nie ma czego poprawiać')
  })
})

test('historia przechodzi co do metra taka, jaka była, a o powtórzenia pyta. Podpowiedzi można potwierdzić razem',{skip:pomin},async t=>{
  czysto(t)
  for(let i=0;i<3;i++){stary({km:10.02+i,czas:'55:00',start:D-(i+3)*DOBA+13*H,zegarek:true});stary({km:10+i,czas:'55:10',start:D-(i+3)*DOBA+18*H})}
  const k=await przejscie(),r=zgodne(k),ala=r.bilans.find(b=>b.osoba===ath('ala'))
  assert.deepEqual([ala.staraKm-ala.dziennikKm,ala.powody],[7500,{duplikat:7500}],'bez pytania znika wyłącznie druga kopia tej samej aktywności z zegarka')
  const l=await pytania(k)
  assert.deepEqual([l.length,l.filter(p=>p.podpowiedz).length],[DAWNE+3,4],'dwa identyczne wpisy z ręki zostają bez podpowiedzi')
  const wynik=await osoba(k,'ala',async({pytaj})=>{const w=await pytaj({typ:'pytania'});return pytaj({typ:'powtorzenia',wersja:w.wersja,odpowiedzi:w.lista.filter(p=>p.podpowiedz).map(p=>({nr:p.nr,licza:p.podpowiedz}))})})
  assert.deepEqual([wynik.zostalo,(await osoba(k,'ala',async({dziennik})=>dziennik().historia.filter(w=>!w.wersje.at(-1).aktywny).length))],[1,4])
  assert.deepEqual((await biegi(k,D-5*DOBA,3)).slice(0,3),[10020,11020,12020],'zostały zapisy z zegarka')
  const drugi=await dogrywka(k)
  assert.deepEqual([drugi.dziennik.zapisane,drugi.uwagi.pytania],[0,{osob:2,pytan:2}],'jedno pytanie Ali i jedno trenera, o zegar przestawiony o godzinę')
  zgodne(k)
  // Pomyłkę osoba cofa sama, w dzienniku.
  await osoba(k,'ala',async({o,id,dziennik})=>{const w=dziennik().historia.find(x=>!x.wersje.at(-1).aktywny);await o.uslugi.koryguj(o.p,id,{id:w.id,dostawca:w.dostawca,operacja:'przywroc',wersja:dziennik().wersja})})
})

test('RC1-DUP: ten sam bieg z zegarka i z ręki, zgodny co do metra i sekundy, liczy się raz, a pytanie zostaje',{skip:pomin},async t=>{
  const tydzien=k=>osoba(k,'ala',async({dziennik})=>dziennik().wpisy.filter(w=>w.utc>=D-6*DOBA&&w.utc<D+DOBA).reduce((s,w)=>s+w.metry,0)),bieg={km:4.257,czas:'22:17',start:chwila('2026-12-18T08:00:00Z')}
  // Dziesięć sekund różnicy to za mało pewności: oba zostają w dzienniku, a osoba dostaje pytanie.
  const przed=await tydzien(await przejscie())
  stary({...bieg,zegarek:true});stary({...bieg,czas:'22:27'})
  const inne=await przejscie()
  assert.deepEqual([await tydzien(inne)-przed,(await pytania(inne)).some(p=>p.dzien==='2026-12-18')],[8514,true])
  // Wpis zrobiony kwadrans po północy, z datą następnego dnia: bieg zostaje w dniu i tygodniu z zegarka.
  s.pg.zapytaj(`delete from public.training_logs where id::text >= '${uid(810000)}' and id::text < '${uid(1000000)}'`)
  const nocny={...bieg,start:chwila('2026-12-17T22:52:00Z')}
  stary({...nocny,zegarek:true});stary({...nocny,start:chwila('2026-12-17T23:15:00Z')})
  const nocna=await przejscie()
  assert.deepEqual([await tydzien(nocna)-przed,await biegi(nocna,chwila('2026-12-17T22:00:00Z'),1)],[4257,[4257]])
  zgodne(nocna)
  for(const kolejnosc of [[true,false],[false,true]]){
    s.pg.zapytaj(`delete from public.training_logs where id::text >= '${uid(810000)}' and id::text < '${uid(1000000)}'`)
    const bez=await tydzien(await przejscie()),nr=kolejnosc.map(zegarek=>stary({...bieg,zegarek}))[kolejnosc.indexOf(false)],k=await przejscie()
    assert.equal(await tydzien(k)-bez,4257,'jeden wkład do tygodnia')
    const r=zgodne(k),p=(await pytania(k)).find(p=>p.dzien==='2026-12-18')
    assert.deepEqual([p.zapisy.length,p.podpowiedz?.length,r.bilans.find(b=>b.osoba===ath('ala')).czekaKm],[2,1,4257])
    // Odpowiedź działa w obie strony i nie zmienia jej ponowne wczytanie tej samej bazy.
    const wpis='stary/'+nr,zegarek=p.zapisy.map(z=>z.klucz).find(x=>x!==wpis),odp=licza=>osoba(k,'ala',async({pytaj,dziennik})=>pytaj({typ:'powtorzenia',odpowiedzi:[{nr:p.nr,licza}],wersja:dziennik().wersja}))
    for(const [i,[licza,ile]] of [[[zegarek],1],[[zegarek,wpis],2],[[wpis],1],[[zegarek],1]].entries()){
      await odp(licza)
      for(const kiedy of [0,1]){
        if(kiedy)await dogrywka(k,T+(i+2)*MIN)
        assert.equal(await tydzien(k)-bez,4257*ile,JSON.stringify([licza,kiedy]))
        zgodne(k)
      }
      assert.equal((await pytania(k)).some(p=>p.dzien==='2026-12-18'),false)
    }
  }
  czysto(t)
})

test('odpowiedź przyjmuje tylko zawodnik, na aktualne pytanie i w całości',{skip:pomin},async t=>{
  czysto(t)
  const k=await przejscie(),kod=n=>e=>e.kod===n
  await osoba(k,'ala',({telefon})=>telefon('rano',D+6*H,10000,3300))
  stary({km:10,czas:'55:20',start:D+18*H})
  await dogrywka(k)
  await osoba(k,'bartek',async({pytaj})=>{
    await assert.rejects(async()=>pytaj({typ:'pytania'}),kod(409),'najpierw decyzja o trenerze, bo z nią biegi wchodzą do dziennika')
    await pytaj({typ:'decyzja',trener:false})
    const {lista,odpowiedzi,wersja}=await pytaj({typ:'pytania'})
    assert.deepEqual([lista,odpowiedzi,(await pytaj({typ:'stan'})).pytan],[[],[],0])
    const cudze=klub(k,'SELECT nr,zapisy FROM dawne_pytania')[0]
    await assert.rejects(async()=>pytaj({typ:'powtorzenia',odpowiedzi:[{nr:cudze.nr,licza:JSON.parse(cudze.zapisy)[0].klucze.slice(0,1)}],wersja}),kod(409),'cudze pytanie nie istnieje')
  })
  await osoba(k,'ala',async({o,id,pytaj,dziennik})=>{
    const {lista,wersja,razem}=await pytaj({typ:'pytania'}),{nr,zapisy}=lista[0],klucze=zapisy.map(z=>z.klucz)
    assert.equal((await pytaj({typ:'stan'})).pytan,razem)
    for(const zle of [[],[{nr,licza:[]}],[{nr,licza:['stary/obcy']}],[{nr,licza:[klucze[0],klucze[0]]}],[{nr,licza:klucze,inne:1}],[{nr}]])await assert.rejects(async()=>pytaj({typ:'powtorzenia',odpowiedzi:zle,wersja}),kod(400))
    for(const [odpowiedzi,w] of [[[{nr:nr+1000,licza:klucze}],wersja],[[{nr,licza:klucze},{nr,licza:klucze}],wersja],[[{nr,licza:klucze}],wersja+1]])await assert.rejects(async()=>pytaj({typ:'powtorzenia',odpowiedzi,wersja:w}),kod(409))
    assert.equal((await pytaj({typ:'pytania'})).razem,razem,'odrzucona odpowiedź niczego nie zmienia')
    // Zmiana dziennika w innej karcie: odpowiedź dotyczyłaby czegoś, czego osoba nie widziała.
    await o.uslugi.koryguj(o.p,id,{id:'rano',dostawca:'telefon',operacja:'dystans',metry:10100,wersja:dziennik().wersja})
    await assert.rejects(async()=>pytaj({typ:'powtorzenia',odpowiedzi:[{nr,licza:klucze}],wersja}),kod(409))
    await pytaj({typ:'powtorzenia',odpowiedzi:[{nr,licza:[klucze[0]]}],wersja:dziennik().wersja})
    assert.equal((await pytaj({typ:'pytania'})).razem,razem-1)
  })
  const trener=otworzOne(k,{zegar:()=>T}),id=trener.p.otworz(konto(k,'trener'),'biegamy','trener')
  try{await assert.rejects(()=>trener.historia.polecenie(id,trener.p.kontekst(id).rewizja,{typ:'pytania'}),kod(403))}finally{trener.p.zamknij(id);trener.zamknij()}
})

test('schowany w One bieg nie wraca bocznymi drzwiami, a zastąpiony innym zapisem nie liczy się dwa razy',{skip:pomin},async t=>{
  await t.test('wpis z ręki obok schowanego biegu czeka na odpowiedź',async t=>{
    czysto(t)
    const k=await przejscie(),L=()=>doLicznika(k).raport
    await osoba(k,'ala',async({o,id,telefon,dziennik})=>{telefon('zly',D+6*H,10000,3300);await o.uslugi.koryguj(o.p,id,{id:'zly',dostawca:'telefon',operacja:'wycofaj',wersja:dziennik().wersja})})
    const nr=stary({km:10,czas:'55:20',start:D+18*H})
    await dogrywka(k)
    assert.deepEqual(await biegi(k,D),[])
    const [p]=(await pytania(k)).filter(p=>p.dzien==='2026-12-20'),[one,wpis]=p.zapisy.map(z=>z.klucz),odp=licza=>osoba(k,'ala',async({pytaj,dziennik})=>pytaj({typ:'powtorzenia',odpowiedzi:[{nr:p.nr,licza}],wersja:dziennik().wersja}))
    assert.deepEqual(p.zapisy.map(z=>[z.skad,z.ukryty??false]),[['Telefon',true],['BiegaMy.run · wpis ręczny',false]])
    await odp([])
    await dogrywka(k,T+2*MIN)
    assert.deepEqual([await biegi(k,D),(await pytania(k)).length],[[],DAWNE])
    assert.ok(L().doDecyzji.ukryteWOne.includes(nr),'w One go nie ma, a stara baza dalej go liczy: to widzi dyrektor')
    zgodne(k)
    // Zmiana zdania w każdą stronę, także z powrotem.
    for(const [licza,metry] of [[[one],[10000]],[[wpis],[10000]],[[],[]],[[one,wpis],[10000,10000]]]){
      await odp(licza)
      assert.deepEqual(await biegi(k,D),metry)
      await dogrywka(k,T+3*MIN)
      assert.deepEqual([await biegi(k,D),(await pytania(k)).length],[metry,DAWNE])
      zgodne(k)
    }
  })
  await t.test('bieg z zegarka schowany, a zamiast niego dokładniejszy z telefonu',async t=>{
    czysto(t)
    const nr=stary({km:9.4,czas:'50:00',start:D+6*H,zegarek:true}),k=await przejscie(),przed=wklad()
    await osoba(k,'ala',async({o,id,telefon,dziennik})=>{
      const w=dziennik().wpisy.find(x=>x.metry===9400)
      await o.uslugi.koryguj(o.p,id,{id:w.id,dostawca:w.dostawca,operacja:'wycofaj',wersja:dziennik().wersja})
      telefon('nowy',D+6*H,9600,3010)
    })
    const {raport}=doLicznika(k)
    assert.deepEqual([raport.dopisane,raport.doDecyzji.ukryteWOne.includes(nr),wklad()-przed],[0,false,0])
  })
})

test('bieg uznany za powtórzenie i przywrócony później w dzienniku znów się liczy, także w liczniku akcji',{skip:pomin},async t=>{
  czysto(t)
  const k=await przejscie(),przed=wklad()
  await osoba(k,'ala',({telefon})=>telefon('rano',D+6*H,10000,3300))
  stary({km:10,czas:'55:20',start:D+18*H})
  await dogrywka(k)
  await odpowiedz(k,z=>z.klucz!=='bieg/telefon/rano')
  assert.deepEqual([await biegi(k,D),doLicznika(k).raport.dopisane],[[10000],0])
  await osoba(k,'ala',async({o,id,dziennik})=>{
    const q={id:'rano',dostawca:'telefon',operacja:'przywroc',wersja:dziennik().wersja},wpis=dziennik().wpisy.find(w=>w.dzien==='2026-12-20')
    // Obok stoi podobny wpis, więc dziennik pyta tak samo, jak przy nowym biegu. Nic nie dzieje się bez odpowiedzi.
    await assert.rejects(o.uslugi.koryguj(o.p,id,q),e=>e.kod===409&&e.kolizje.length===1&&e.kolizje[0].wpis===wpis.id)
    assert.equal(dziennik().wersja,q.wersja)
    await o.uslugi.koryguj(o.p,id,{...q,osobny:true})
  })
  assert.deepEqual([await biegi(k,D),doLicznika(k).raport.dopisane,Math.round(wklad()-przed)],[[10000,10000],1,20])
  await dogrywka(k,T+2*MIN)
  assert.deepEqual([await biegi(k,D),(await pytania(k)).length],[[10000,10000],0])
  zgodne(k)
  // Ten sam bieg dośle jeszcze zegarek. Przywrócony trening poznajemy tak samo jak każdy inny.
  stary({km:10.05,czas:'55:00',start:D+6*H+20000,zegarek:true})
  assert.deepEqual([doLicznika(k).raport.wylaczone,Math.round((wklad()-przed)*100)/100],[1,20.05])
})

test('wynik zakończonej akcji jest historią: nie zmienia go licznik, powrót, poprawka ani następne wczytanie',{skip:pomin},async t=>{
  czysto(t)
  const k=await przejscie(),mikolajki=()=>wklad('ala','mikolajki'),przed=mikolajki(),suma=wklad(),G=chwila('2026-12-03T15:00:00Z')
  const wOne=()=>klub(k,"SELECT dane FROM dawne_wydarzenia WHERE rodzaj='akcja' AND json_extract(dane,'$.skrot')='mikolajki'").map(r=>JSON.parse(r.dane))[0],moj=()=>klub(k,"SELECT d.dane FROM dawne d JOIN dawne_wydarzenia w ON w.id=d.id WHERE d.rodzaj='akcja' AND d.konto=? AND json_extract(w.dane,'$.skrot')='mikolajki'",konto(k,'ala')).map(r=>JSON.parse(r.dane).metry)[0]
  const zapisane=[wOne().metry,moj()]
  let poprawiony
  await osoba(k,'ala',async({o,id,telefon,dziennik})=>{
    telefon('po-akcji',G,7000,2300)
    telefon('dzis',D+6*H,6000,2000)
    poprawiony=dziennik().wpisy.find(w=>w.dostawca==='intervals'&&w.dzien>='2026-12-01'&&w.dzien<='2026-12-07')
    await o.uslugi.koryguj(o.p,id,{id:poprawiony.id,dostawca:'intervals',operacja:'dystans',metry:poprawiony.metry+1000,wersja:dziennik().wersja})
  })
  const L=doLicznika(k)
  assert.deepEqual([L.raport.dopisane,L.raport.dopisaneKm,L.raport.poprawione,L.raport.doDecyzji.zakonczonaAkcja.length,L.raport.doDecyzji.zmienioneWObuMiejscach],[1,6,0,2,[]],'dzień wspólny z zakończoną akcją rozstrzyga dyrektor')
  assert.deepEqual([mikolajki(),Math.round(wklad()-suma)],[przed,6])
  const P=powrot({paczka:s.eksportuj(T).paczka,katalog:k,zegar:()=>T}),nowy=numerZOne('bieg','biegamy',konto(k,'ala'),'telefon','po-akcji')
  s.pg.zapytaj(P.sql);s.pg.zapytaj(P.sql)
  assert.deepEqual([mikolajki(),Math.round(wklad()-suma)],[przed,6])
  assert.deepEqual(s.pg.zapytaj(`select distance_km::float8 km,external_type typ from public.training_logs where id='${nowy}'`),[{km:7,typ:PO_AKCJI}],'trening jest w historii osoby, a do zamkniętego wyniku się nie liczy')
  assert.equal(P.raport.doDecyzji.zakonczonaAkcja.length,2)
  // Ktoś dopisał po czasie trening w starej aplikacji. One zostaje przy wyniku z końca akcji i mówi o różnicy.
  stary({km:9,czas:'50:00',start:G+3*H})
  const w=await dogrywka(k)
  assert.deepEqual([wOne().metry,moj()],zapisane)
  assert.deepEqual(w.uwagi.zmienioneWyniki.map(x=>[x.akcja,x.jest-x.bylo]),[['mikolajki',9000]])
  assert.match(opis(zgodne(k)),/Zakończone akcje, których suma zmieniła się później w starej bazie: 1/)
})

test('powrót: niepewny trening zostaje w historii, ale do odpowiedzi zawodnika nie liczy się do akcji',{skip:pomin},async t=>{
  czysto(t)
  const k=await przejscie(),przed=wklad()
  await osoba(k,'ala',({telefon})=>telefon('rano',D+6*H,10000,3300))
  stary({km:10,czas:'55:20',start:D+18*H})
  const p=powrot({paczka:s.eksportuj(T).paczka,katalog:k,zegar:()=>T})
  s.pg.zapytaj(p.sql)
  assert.deepEqual([p.raport.doDecyzji.podobneBiegi.length,Math.round(wklad()-przed)],[1,10])
  assert.deepEqual(s.pg.zapytaj(`select external_type typ from public.training_logs where id='${p.raport.doDecyzji.podobneBiegi[0]}'`),[{typ:DO_DECYZJI}])
})

test('powrót uzupełnia czas i tempo w wierszach, które licznik dopisał bez czasu',{skip:pomin},async t=>{
  czysto(t)
  const k=await przejscie(),wiersz=()=>s.pg.zapytaj("select duration,pace,distance_km::float8 km,external_type typ from public.training_logs where external_id='telefon-rano'")
  await osoba(k,'ala',({telefon})=>telefon('rano',D+6*H,10000,3300))
  doLicznika(k)
  assert.deepEqual(wiersz(),[{duration:null,pace:null,km:10,typ:null}],'bez czasu stara aplikacja nie scali go z wieczornym biegiem z zegarka')
  const cofnij=()=>{const p=powrot({paczka:s.eksportuj(T).paczka,katalog:k,zegar:()=>T});s.pg.zapytaj(p.sql);return p.raport}
  assert.deepEqual([cofnij().dopisane.training_logs,wiersz()],[0,[{duration:'0:55:00',pace:'5:30',km:10,typ:null}]])
  assert.equal(cofnij().poprawione,0)
})

test('plik licznika: przerwany w połowie nie zostawia niczego, a dwa pliki z tej samej chwili nie dodają się',{skip:pomin},async t=>{
  czysto(t)
  const k=await przejscie(),przed=wklad()
  await osoba(k,'ala',({telefon})=>{for(let i=0;i<5;i++)telefon('x'+i,D+6*H+i*3*H,3000+i,1000)})
  const {paczka}=s.eksportuj(T),[a,b]=[licznik({paczka,katalog:k,zegar:()=>T}),licznik({paczka,katalog:k,zegar:()=>T+MIN})]
  assert.throws(()=>s.pg.zapytaj(a.sql.replace('commit;','select 1/0;commit;')))
  assert.equal(wklad(),przed)
  s.pg.zapytaj(a.sql);s.pg.zapytaj(b.sql)
  assert.equal(Math.round((wklad()-przed)*100)/100,a.raport.dopisaneKm)
})

// Wyrocznia zna prawdziwe biegi. Każdy zapisują jedno albo dwa źródła, z błędem pomiaru, zaokrągleniem, inną strefą i przez północ.
// Sprawdzamy dwie obietnice: przed odpowiedziami nic nie liczy się dwa razy i nic nie ginie bez śladu, a po nich każdy bieg liczy się dokładnie raz.
test('próba losowa: 240 prawdziwych biegów, a na końcu każdy kilometr dokładnie raz',{skip:pomin,timeout:240000},async t=>{
  czysto(t)
  // Bez limitu doby i bez zakończonej akcji w tym samym czasie, żeby suma była po prostu sumą.
  const ustaw=(limit,proba)=>s.pg.zapytaj(`update public.akcje set cap_km_doba=${limit} where slug='dla-fabianka';update public.akcje set testowa=${proba} where slug='mikolajki'`)
  t.after(()=>ustaw(100,false))
  ustaw(100000,true)
  let ziarno=20261223
  const los=()=>{ziarno=ziarno*1103515245+12345&0x7fffffff;return ziarno/0x7fffffff},ze=l=>l[Math.floor(los()*l.length)],okolo=(x,u)=>x*(1+(los()*2-1)*u),zegar=sek=>Math.floor(sek/3600)+':'+String(Math.floor(sek/60)%60).padStart(2,'0')+':'+String(sek%60).padStart(2,'0')
  const k=await przejscie(),osoby=['ala','bartek','celina']
  await osoba(k,'bartek',({pytaj})=>pytaj({typ:'decyzja',trener:false}))
  const poczatek=chwila('2026-11-10T06:00:00Z'),prawda=new Map(osoby.map(o=>[o,[]])),przed=new Map(osoby.map(o=>[o,wklad(o)]))
  for(const kto of osoby){
    let t0=poczatek,strefa='Europe/Warsaw'
    // Raz na dobę, dwa razy dziennie i co kilka dni, także w nocy. Biegi jednej osoby nie nakładają się, jak w życiu.
    while(prawda.get(kto).length<80){
      const metry=Math.round(ze([4000,5000,8000,10000,10000,10000,15000,21100,42200,80000])*okolo(1,.01)),ruch=Math.round(metry/1000*okolo(330,.1)),czas=Math.round(ruch*ze([1,1.02,1.1,metry>40000?1.3:1.05]))
      t0+=Math.round(ze([20,45,150,400,600,900])*MIN*okolo(1,.3))
      // Podróż: po kilkunastu biegach inna strefa, a po drodze doba bez biegania.
      if(los()<.08){strefa=ze(['Europe/Warsaw','America/New_York','Asia/Tokyo']);t0+=DOBA}
      if(t0+czas*1000>T-H)break
      prawda.get(kto).push({nr:prawda.get(kto).length,start:t0,metry,czas,ruch,strefa,zrodla:ze(['one','stara','stara','oba','oba'])})
      t0+=czas*1000
    }
  }
  for(const kto of osoby)await osoba(k,kto,({o,id,telefon})=>{
    const zegarki=[]
    for(const b of prawda.get(kto))if(b.zrodla!=='stara'){
      const pomiar={utc:b.start+Math.round((los()*2-1)*50)*1000,metry:Math.round(okolo(b.metry,.015)),czas:b.czas}
      b.zegarek=los()<.4
      b.klucz=(b.zegarek?'intervals\n':'telefon\n')+(b.zegarek?'i77'+osoby.indexOf(kto)+String(b.nr).padStart(3,'0'):'los-'+b.nr)
      const nr=b.klucz.split('\n')[1]
      // Kto nie ma ani zegarka, ani telefonu przy sobie, wpisuje bieg z pamięci: start z dokładnością do kwadransa, dystans do stu metrów.
      if(!b.zegarek&&los()<.35){
        const wersja=o.p.wykonaj(id,'porownaj',{}).wersja,w={utc:Math.round((b.start+(los()*2-1)*15*MIN)/MIN)*MIN,metry:Math.round(b.metry/100)*100,czas:Math.max(60,Math.round(b.czas/60)*60)}
        b.klucz='reczny\n'+o.uslugi.importy.reczny(o.p,id,{...w,wersja,potwierdzam:true,osobny:true}).id
      }else if(b.zegarek)zegarki.push({id:nr,...pomiar,strefa:b.strefa,ruch:b.ruch,zrodlo:'sprzet'})
      else telefon(nr,pomiar.utc,pomiar.metry,pomiar.czas,{strefa:b.strefa,osobny:true})
      b.utc=pomiar.utc
    }
    // Zegarek może trafić na podobny bieg z tego samego dnia. Osoba wie, że to osobny trening.
    for(const z of zegarki){const [w]=o.uslugi.importy.zrodlo(o.p,id,'intervals',[z]);if(w.stan==='kolizja')o.uslugi.importy.zrodlo(o.p,id,'intervals',[{...z,decyzja:{wybor:'osobny',dziennik:o.p.wykonaj(id,'porownaj',{}).wersja}}])}
  })
  // Stara baza dostaje swoje rekordy w losowej kolejności, a dyrektor uruchamia licznik kilka razy po drodze.
  const doStarej=osoby.flatMap(kto=>prawda.get(kto).filter(b=>b.zrodla!=='one').map(b=>[kto,b])).map(x=>[los(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),krok=Math.ceil(doStarej.length/3)
  for(const [i,[kto,b]] of doStarej.entries()){
    if(i%krok===0)doLicznika(k)
    b.sposob=b.zrodla==='oba'&&b.zegarek&&los()<.4?'ten sam numer':ze(['zegarek','z ręki','z ręki'])
    const dzien=ms=>new Date(ms).toLocaleDateString('sv-SE',{timeZone:b.strefa})
    if(b.sposob!=='z ręki')b.stary=stary({kto,km:Math.round(okolo(b.metry,.02)/10)/100,czas:zegar(b.ruch),zegarek:true,strefa:b.strefa,...(b.sposob==='ten sam numer'?{start:b.utc,nr:b.klucz.split('\n')[1]}:{start:b.start+Math.round((los()*2-1)*80)*1000})})
    // Człowiek zaokrągla, czasem nie wpisuje czasu, a datę bierze ze startu albo z mety. Godzina to południe.
    else b.stary=stary({kto,km:ze([Math.round(b.metry/100)/10,Math.round(b.metry/500)/2]),czas:ze([zegar(b.ruch),zegar(b.czas),null]),start:chwila(dzien(ze([b.start,b.start+b.czas*1000]))+'T12:00:00+01:00')})
  }
  const wszystkie=osoby.flatMap(kto=>prawda.get(kto).map(b=>({...b,kto}))),numerW=b=>numerZOne('bieg','biegamy',konto(k,b.kto),...b.klucz.split('\n'))
  assert.ok(wszystkie.length>=200&&wszystkie.filter(b=>b.zrodla==='oba').length>=60)
  // Wiersze starej bazy, które liczą się do akcji: własne i dopisane stąd.
  const wierszy=()=>new Set(s.pg.zapytaj("select id from public.training_logs where coalesce(external_type,'Run')='Run'").map(r=>r.id)),ile=(b,jest)=>[b.klucz&&numerW(b),b.stary].filter(id=>id&&jest.has(id)).length
  const L=doLicznika(k),czekaja=new Set(L.raport.doDecyzji.podobne),jest=wierszy()
  for(const b of wszystkie){
    assert.ok(ile(b,jest)<=1,'podwójnie: '+JSON.stringify(b))
    assert.ok(ile(b,jest)===1||czekaja.has(numerW(b)),'bez śladu: '+JSON.stringify(b))
  }
  // Osoby odpowiadają zgodnie z prawdą: z każdego prawdziwego biegu zostaje jeden zapis. Odpowiedź „osobny” może otworzyć jedno pytanie
  // o wpis z sąsiedniego dnia, więc rund bywa więcej, ale każda zamyka swoje pytania i o to samo nikt nie pyta dwa razy.
  let M,rundy=0,zapytano=0
  const bylo=new Set()
  do{
    assert.ok(++rundy<=8,'pytania się nie kończą')
    await dogrywka(k,T+rundy*MIN)
    zgodne(k)
    for(const kto of osoby){
      const czyj=z=>prawda.get(kto).find(b=>z.klucz==='stary/'+b.stary||b.klucz&&z.klucz==='bieg/'+b.klucz.replace('\n','/'))
      if((await pytania(k,kto)).length)await osoba(k,kto,async({pytaj})=>{
        const w=await pytaj({typ:'pytania'})
        for(const p of w.lista){const sklad=kto+p.zapisy.map(z=>z.klucz).sort();assert.ok(!bylo.has(sklad));bylo.add(sklad);zapytano++}
        const {zostalo}=await pytaj({typ:'powtorzenia',wersja:w.wersja,odpowiedzi:w.lista.map(p=>{const juz=new Set();return {nr:p.nr,licza:p.zapisy.filter(z=>{const b=czyj(z)??z.klucz;return juz.has(b)?false:juz.add(b)}).map(z=>z.klucz)}})})
        assert.equal(zostalo,w.razem-w.lista.length)
      })
    }
    M=doLicznika(k)
  }while(M.raport.doDecyzji.podobne.length)
  assert.ok(zapytano>=20)
  assert.deepEqual(M.raport.doDecyzji.podobne,[])
  // Stara baza liczy tyle biegów, ile ich było. Przy dwóch bliźniaczych biegach i jednym wpisie z ręki nie da się wskazać, który z nich on powtarza,
  // i nie trzeba: drugi zostaje dopisany. Suma zgadza się z prawdą z dokładnością do błędu pomiaru.
  const koniec=wierszy()
  for(const kto of osoby){
    const moje=wszystkie.filter(b=>b.kto===kto),km=moje.reduce((a,b)=>a+b.metry,0)/1000,przybylo=wklad(kto)-przed.get(kto)
    assert.equal(moje.reduce((a,b)=>a+ile(b,koniec),0),moje.length,kto)
    assert.ok(Math.abs(przybylo-km)<=.02*km,kto+': '+przybylo+' zamiast '+km)
  }
  await dogrywka(k,T+10*MIN)
  zgodne(k)
  const po=doLicznika(k)
  assert.deepEqual([po.raport.dopisane,po.raport.poprawione,po.raport.doDecyzji.podobne.length],[0,0,0])
})
