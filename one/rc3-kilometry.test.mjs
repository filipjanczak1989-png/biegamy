import test,{after,before,mock} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {plikiW} from './hosting/kopie.mjs'
import {wspolny} from './heritage/wspolny.mjs'
import {numerZOne} from './migracja/biegi.mjs'
import {licznik} from './migracja/licznik.mjs'
import {DO_DECYZJI,PO_AKCJI,powrot} from './migracja/powrot.mjs'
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
// Do poprawki z 1 grudnia stara aplikacja zapisywała polską godzinę biegu z zegarka tak, jakby była uniwersalna.
const sekundy=t=>t?.split(':').reduce((a,x)=>a*60+Number(x),0)??0,polska=ms=>chwila(new Date(ms).toLocaleString('sv-SE',{timeZone:'Europe/Warsaw'}).replace(' ','T')+'Z')+ms%1000
function stary({kto='ala',km,czas=null,start,zegarek=false,nr='i'+(numer+1),typ='Spokojny'}){
  const id=uid(++numer),zapisano=start+sekundy(czas)*1000+20*MIN,godzina=zegarek&&zapisano<NAPRAWA?polska(start):start
  s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type)
    values('${id}','${ath(kto)}','${typ}',${km},${czas===null?'null':`'${czas}'`},'${iso(godzina)}','${iso(zapisano)}','${zegarek?'intervals':'manual'}','${zegarek?'intervals':'app'}','${zegarek?nr:'app-'+numer}',${zegarek?"'Run'":'null'})`)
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

test('dwa równe biegi w One i jeden wpis z ręki to jedno pytanie, a do licznika trafia tylko ten, którego stara baza nie zna',{skip:pomin},async t=>{
  czysto(t)
  const k=await przejscie(),przed=wklad()
  await osoba(k,'ala',({telefon})=>{telefon('a',D+6*H,8000,2600);telefon('b',D+17*H,8050,2650)})
  stary({km:8,czas:'44:00',start:D+19*H})
  await dogrywka(k)
  const l=(await pytania(k)).filter(p=>p.dzien==='2026-12-20')
  assert.deepEqual(l.map(p=>p.zapisy.length),[3])
  await odpowiedz(k,z=>!z.klucz.startsWith('stary/')||z.dzien!=='2026-12-20')
  const {raport}=doLicznika(k)
  assert.deepEqual([raport.dopisane,raport.dopisaneKm,Math.round((wklad()-przed)*100)/100],[1,8.05,16.05],'wpis z ręki odpowiada bliższemu z dwóch biegów')
  assert.deepEqual(await biegi(k,D),[8000,8050])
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
  assert.deepEqual([wynik.ukryte,wynik.zostalo],[4,1])
  assert.deepEqual((await biegi(k,D-5*DOBA,3)).slice(0,3),[10020,11020,12020],'zostały zapisy z zegarka')
  const drugi=await dogrywka(k)
  assert.deepEqual([drugi.dziennik.zapisane,drugi.uwagi.pytania],[0,{osob:1,pytan:1}])
  zgodne(k)
  // Pomyłkę osoba cofa sama, w dzienniku.
  await osoba(k,'ala',async({o,id,dziennik})=>{const w=dziennik().historia.find(x=>!x.wersje.at(-1).aktywny);await o.uslugi.koryguj(o.p,id,{id:w.id,dostawca:w.dostawca,operacja:'przywroc',wersja:dziennik().wersja})})
})

test('odpowiedź przyjmuje tylko zawodnik, na aktualne pytanie i w całości',{skip:pomin},async t=>{
  czysto(t)
  const k=await przejscie(),kod=n=>e=>e.kod===n
  await osoba(k,'ala',({telefon})=>telefon('rano',D+6*H,10000,3300))
  stary({km:10,czas:'55:20',start:D+18*H})
  await dogrywka(k)
  await osoba(k,'bartek',async({pytaj})=>{assert.equal((await pytaj({typ:'pytania'})).lista.length,0);assert.equal((await pytaj({typ:'stan'})).pytan,0)})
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
    await assert.rejects(async()=>pytaj({typ:'powtorzenia',odpowiedzi:[{nr,licza:[klucze[0]]}],wersja:dziennik().wersja}),kod(409),'odpowiada się raz')
  })
  const trener=otworzOne(k,{zegar:()=>T}),id=trener.p.otworz(konto(k,'trener'),'biegamy','trener')
  try{await assert.rejects(()=>trener.historia.polecenie(id,trener.p.kontekst(id).rewizja,{typ:'pytania'}),kod(403))}finally{trener.p.zamknij(id);trener.zamknij()}
})

test('schowany w One bieg nie wraca bocznymi drzwiami, a zastąpiony innym zapisem nie liczy się dwa razy',{skip:pomin},async t=>{
  await t.test('wpis z ręki obok schowanego biegu czeka na odpowiedź',async t=>{
    czysto(t)
    const k=await przejscie()
    await osoba(k,'ala',async({o,id,telefon,dziennik})=>{telefon('zly',D+6*H,10000,3300);await o.uslugi.koryguj(o.p,id,{id:'zly',dostawca:'telefon',operacja:'wycofaj',wersja:dziennik().wersja})})
    stary({km:10,czas:'55:20',start:D+18*H})
    await dogrywka(k)
    assert.deepEqual(await biegi(k,D),[])
    const [p]=(await pytania(k)).filter(p=>p.dzien==='2026-12-20')
    assert.deepEqual(p.zapisy.map(z=>[z.skad,z.ukryty??false]),[['Telefon',true],['BiegaMy.run · wpis ręczny',false]])
    await osoba(k,'ala',async({pytaj,dziennik})=>{
      await assert.rejects(async()=>pytaj({typ:'powtorzenia',odpowiedzi:[{nr:p.nr,licza:[p.zapisy[0].klucz]}],wersja:dziennik().wersja}),e=>e.kod===400)
      await pytaj({typ:'powtorzenia',odpowiedzi:[{nr:p.nr,licza:[]}],wersja:dziennik().wersja})
    })
    await dogrywka(k,T+2*MIN)
    assert.deepEqual([await biegi(k,D),(await pytania(k)).length],[[],DAWNE])
    zgodne(k)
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
  assert.deepEqual([L.raport.dopisane,L.raport.dopisaneKm,L.raport.poprawione,L.raport.doDecyzji.zakonczonaAkcja.length],[1,6,0,2],'dzień wspólny z zakończoną akcją rozstrzyga dyrektor')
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
  const k=await przejscie(),osoby=['ala','bartek','celina'],poczatek=chwila('2026-11-10T06:00:00Z'),prawda=new Map(osoby.map(o=>[o,[]])),przed=new Map(osoby.map(o=>[o,wklad(o)]))
  for(const kto of osoby){
    let t0=poczatek
    // Raz na dobę, dwa razy dziennie i co kilka dni, także w nocy. Biegi jednej osoby nie nakładają się, jak w życiu.
    while(prawda.get(kto).length<80){
      const metry=Math.round(ze([4000,5000,8000,10000,10000,10000,15000,21100,42200,80000])*okolo(1,.01)),ruch=Math.round(metry/1000*okolo(330,.1)),czas=Math.round(ruch*ze([1,1.02,1.1,metry>40000?1.3:1.05]))
      t0+=Math.round(ze([20,45,150,400,600,900])*MIN*okolo(1,.3))
      if(t0+czas*1000>T-H)break
      prawda.get(kto).push({nr:prawda.get(kto).length,start:t0,metry,czas,ruch,strefa:ze(['Europe/Warsaw','Europe/Warsaw','Europe/Warsaw','America/New_York','Asia/Tokyo']),zrodla:ze(['one','stara','stara','oba','oba'])})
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
      if(b.zegarek)zegarki.push({id:nr,...pomiar,strefa:b.strefa,ruch:b.ruch,zrodlo:'sprzet'})
      else telefon(nr,pomiar.utc,pomiar.metry,pomiar.czas,{strefa:b.strefa,osobny:true})
      b.utc=pomiar.utc
    }
    // Zegarek może trafić na podobny bieg z tego samego dnia. Osoba wie, że to osobny trening.
    for(const z of zegarki){const [w]=o.uslugi.importy.zrodlo(o.p,id,'intervals',[z]);if(w.stan==='kolizja')o.uslugi.importy.zrodlo(o.p,id,'intervals',[{...z,decyzja:{wybor:'osobny',dziennik:o.p.wykonaj(id,'porownaj',{}).wersja}}])}
  })
  for(const kto of osoby)for(const b of prawda.get(kto))if(b.zrodla!=='one'){
    b.sposob=b.zrodla==='oba'&&b.zegarek&&los()<.4?'ten sam numer':ze(['zegarek','z ręki','z ręki'])
    const dzien=ms=>new Date(ms).toLocaleDateString('sv-SE',{timeZone:b.strefa})
    if(b.sposob!=='z ręki')b.stary=stary({kto,km:Math.round(okolo(b.metry,.02)/10)/100,czas:zegar(b.ruch),zegarek:true,...(b.sposob==='ten sam numer'?{start:b.utc,nr:b.klucz.split('\n')[1]}:{start:b.start+Math.round((los()*2-1)*80)*1000})})
    // Człowiek zaokrągla, czasem nie wpisuje czasu, a datę bierze ze startu albo z mety. Godzina to południe.
    else b.stary=stary({kto,km:ze([Math.round(b.metry/100)/10,Math.round(b.metry/500)/2]),czas:ze([zegar(b.ruch),zegar(b.czas),null]),start:chwila(dzien(ze([b.start,b.start+b.czas*1000]))+'T12:00:00+01:00')})
  }
  const wszystkie=osoby.flatMap(kto=>prawda.get(kto).map(b=>({...b,kto}))),numerW=b=>numerZOne('bieg','biegamy',konto(k,b.kto),...b.klucz.split('\n'))
  assert.ok(wszystkie.length>=200&&wszystkie.filter(b=>b.zrodla==='oba').length>=60)
  const wierszy=()=>new Set(s.pg.zapytaj("select id from public.training_logs where external_source='one' or source='intervals'").map(r=>r.id))
  const L=doLicznika(k),czekaja=new Set(L.raport.doDecyzji.podobne),jest=wierszy()
  for(const b of wszystkie)if(b.klucz){
    const dopisany=jest.has(numerW(b))
    if(b.zrodla==='oba')assert.ok(!dopisany,'podwójnie: '+JSON.stringify(b))
    else assert.ok(dopisany||czekaja.has(numerW(b)),'bez śladu: '+JSON.stringify(b))
  }
  // Osoby odpowiadają zgodnie z prawdą: z każdego prawdziwego biegu zostaje jeden zapis. Odpowiedź „osobny” może otworzyć jedno pytanie
  // o wpis z sąsiedniego dnia, więc rund bywa więcej, ale każda zamyka swoje pytania i o to samo nikt nie pyta dwa razy.
  let M,rundy=0,zapytano=0
  const bylo=new Set()
  do{
    assert.ok(++rundy<=4,'pytania się nie kończą')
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
  // Stara baza ma tyle biegów, ile ich było. Przy dwóch bliźniaczych biegach i jednym wpisie z ręki nie da się wskazać, który z nich on powtarza,
  // i nie trzeba: dopisany zostaje jeden. Suma zgadza się z prawdą z dokładnością do błędu pomiaru.
  const koniec=wierszy()
  for(const kto of osoby){
    const moje=wszystkie.filter(b=>b.kto===kto&&b.klucz)
    assert.equal(moje.filter(b=>koniec.has(numerW(b))).length,moje.filter(b=>b.zrodla==='one').length,kto)
    const ile=prawda.get(kto).reduce((a,b)=>a+b.metry,0)/1000,przybylo=wklad(kto)-przed.get(kto)
    assert.ok(Math.abs(przybylo-ile)<=.02*ile,kto+': '+przybylo+' zamiast '+ile)
  }
  await dogrywka(k,T+10*MIN)
  zgodne(k)
  const po=doLicznika(k)
  assert.deepEqual([po.raport.dopisane,po.raport.poprawione,po.raport.doDecyzji.podobne.length],[0,0,0])
})
