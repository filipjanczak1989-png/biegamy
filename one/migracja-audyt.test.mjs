import test,{after,before,mock} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {licznik} from './migracja/licznik.mjs'
import {otworzOne,wczytaj} from './migracja/wczytaj.mjs'
import {uid} from './migracja/stara-probna.mjs'
import {DOBA,MIN,TERAZ,ath,scena} from './migracja/swiat-probny.mjs'

// P0 z 29.12.2026: jeden bieg 4257 m zapisany z dwóch albo trzech źródeł liczy się w akcji jako 8514 m albo 12 771 m. Audyt pokazuje, ile to jest,
// i niczego nie zmienia. Licznik liczy prawdziwa funkcja starej bazy, dane są zmyślone.
const pomin=jestPostgres?false:'brak Postgresa na tym komputerze',T=TERAZ+DOBA,AUDYT=readFileSync(new URL('./migracja/audyt-licznikow.sql',import.meta.url),'utf8')
let s
before(()=>mock.timers.enable({apis:['Date'],now:T}))
before(()=>{if(!pomin)s=scena()},{timeout:120000})
after(()=>s?.zamknij())
const audyt=()=>s.pg.zapytaj('select * from ('+AUDYT.replace(/^--.*$/gm,'').replace(/^begin transaction read only;$/m,'').replace(/^commit;$/m,'').trim().replace(/;$/,'')+') x').find(w=>w.akcja==='dla-fabianka')
const liczby=w=>[w.licznik_km,w.kontrola_km,w.pewne_powtorzenia,w.nadwyzka_km,w.do_sprawdzenia,w.do_sprawdzenia_km].map(Number)
const wpis=(n,zrodlo,start,{km=4.257,czas='00:22:17',nr='i'+n,typ='Tempo'}={})=>s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id)
  values('${uid(n)}','${ath('ala')}','${typ}',${km},'${czas}','${start}','2026-12-20T10:00Z','${zrodlo==='zegarek'?'intervals':zrodlo==='strava'?'strava':'manual'}','${zrodlo==='zegarek'?'intervals':zrodlo==='strava'?'strava':'app'}','${zrodlo==='zegarek'?nr:zrodlo+n}')`)
const usun=()=>s.pg.zapytaj(`delete from public.training_logs where id::text >= '${uid(990000)}' and id::text < '${uid(991000)}'`)
const blisko=(a,b,opis)=>assert.ok(a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<.006),opis+' '+JSON.stringify([a,b]))

test('audyt liczników: ten sam bieg z dwóch i trzech źródeł, przez północ, a dwa prawdziwe biegi zostają',{skip:pomin,timeout:120000},async t=>{
  const [licznik0,kontrola0,...reszta0]=liczby(audyt())
  assert.equal(licznik0,kontrola0,'kontrola liczy to samo co funkcja starej bazy')
  for(const [opis,wpisy,razem,pewne,nadwyzka,podobne=0,podobneKm=0] of [
    ['jeden zegarek',[['zegarek','2026-12-18T08:00Z']],4.257,0,0],
    ['zegarek i ręka',[['zegarek','2026-12-18T08:00Z'],['reka','2026-12-18T08:00Z']],8.514,1,4.257],
    ['ręka i zegarek, wpis bez godziny',[['reka','2026-12-18T11:00Z'],['zegarek','2026-12-18T05:10Z']],8.514,1,4.257],
    ['trzy źródła',[['reka','2026-12-18T08:00Z'],['zegarek','2026-12-18T08:00Z'],['strava','2026-12-18T08:00Z']],12.771,2,8.514],
    ['wpis po północy',[['zegarek','2026-12-17T22:52Z'],['reka','2026-12-17T23:15Z']],8.514,1,4.257],
    ['dwa zegarki, ten sam numer, dwa zapisy',[['zegarek','2026-12-18T08:00Z',{nr:'ten-sam-a'}],['zegarek','2026-12-18T20:00Z',{nr:'ten-sam-b'}]],8.514,0,0],
    ['podobny, ale nie identyczny',[['zegarek','2026-12-18T08:00Z'],['reka','2026-12-18T16:00Z',{km:4.3,czas:'00:23:00'}]],8.557,0,0,1,4.3],
    ['rozgrzewka i start',[['zegarek','2026-12-18T08:00Z',{km:2,czas:'00:12:00'}],['reka','2026-12-18T09:00Z',{km:10,czas:'00:45:00'}]],12,0,0]
  ]){
    wpisy.forEach(([z,start,o],i)=>wpis(990001+i,z,start,o))
    const [l,k,p,n,d,dk]=liczby(audyt())
    blisko([l-licznik0,k-licznik0,p-reszta0[0],n-reszta0[1],d-reszta0[2],dk-reszta0[3]],[razem,razem,pewne,nadwyzka,podobne,podobneKm],opis)
    usun()
  }
})
test('trzy źródła jednego biegu: w dzienniku raz przed odpowiedzią, jedno pytanie z podpowiedzią, zegarek zostaje',{skip:pomin,timeout:120000},async()=>{
  for(const strava of ['historia','prywatnie']){
    const bez=s.nowy(),z=s.nowy(),zegar=()=>T+MIN,suma=async katalog=>{
      const o=otworzOne(katalog,{zegar}),{DatabaseSync}=await import('node:sqlite'),db=new DatabaseSync(o.pliki.klub,{readOnly:true}),k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(ath('ala')).konto
      db.close()
      const id=o.p.otworz(k,'biegamy','zawodnik')
      try{return [o.p.wykonaj(id,'porownaj',{}).wpisy.reduce((n,w)=>n+w.metry,0),(await o.historia.polecenie(id,o.p.kontekst(id).rewizja,{typ:'pytania'})).lista.filter(p=>p.dzien==='2026-12-18')]}finally{o.p.zamknij(id);o.zamknij()}
    }
    await wczytaj({paczka:s.eksportuj(T).paczka,katalog:bez,zegar,strava,wlasciciel:ath('trener')})
    for(const [i,zr] of ['reka','strava','zegarek'].entries())wpis(990001+i,zr,'2026-12-18T08:00Z')
    await wczytaj({paczka:s.eksportuj(T).paczka,katalog:z,zegar,strava,wlasciciel:ath('trener')})
    usun()
    const [a]=await suma(bez),[b,pytania]=await suma(z)
    assert.equal(b-a,4257,strava)
    assert.deepEqual(pytania.map(p=>[p.zapisy.length,p.podpowiedz]),[[strava==='historia'?2:3,['stary/'+uid(990003)]]],strava)
  }
})
test('wpis z ręki i ten sam bieg z prywatnej Stravy, bez zegarka: liczy się wpis człowieka, Strava czeka na odpowiedź',{skip:pomin,timeout:120000},async()=>{
  const katalog=s.nowy(),zegar=()=>T+MIN
  wpis(990001,'reka','2026-12-18T08:00Z');wpis(990002,'strava','2026-12-18T08:00Z')
  await wczytaj({paczka:s.eksportuj(T).paczka,katalog,zegar,strava:'prywatnie',wlasciciel:ath('trener')})
  usun()
  const {DatabaseSync}=await import('node:sqlite'),o=otworzOne(katalog,{zegar}),db=new DatabaseSync(o.pliki.klub,{readOnly:true})
  const stan=Object.fromEntries(db.prepare("SELECT id,stan FROM dawne WHERE rodzaj='trening' AND id IN (?,?)").all(uid(990001),uid(990002)).map(r=>[r.id,r.stan]))
  db.close();o.zamknij()
  assert.deepEqual(stan,{[uid(990001)]:'dziennik',[uid(990002)]:'pytanie'})
})
test('audyt niczego nie zapisuje i nie pokazuje osób',{skip:pomin},()=>{
  assert.match(AUDYT,/^begin transaction read only;$/m)
  const kod=AUDYT.replace(/^--.*$/gm,'')
  assert.doesNotMatch(kod,/\b(?:insert|update|delete|alter|create|drop|truncate|grant|call|do|perform|copy|set)\b/i)
  assert.throws(()=>s.pg.zapytaj('begin transaction read only; update public.training_logs set distance_km=1; commit;'),/read-only/,'taka transakcja odrzuca zapis')
  const w=audyt()
  assert.deepEqual(Object.keys(w).sort(),['akcja','do_sprawdzenia','do_sprawdzenia_km','kontrola_km','licznik_km','nadwyzka_km','osob','pewne_powtorzenia','zakonczona'])
  s.pg.zapytaj(AUDYT)
})
test('plik licznika mówi o nadwyżce, a usuwa ją dopiero po decyzji dyrektora i odpowiedzi zawodnika',{skip:pomin,timeout:120000},async()=>{
  const naLiczniku=()=>Number(s.pg.zapytaj("select public.akcja_km_okna(id,start,(now() at time zone 'Europe/Warsaw')::date) km from public.akcje where slug='dla-fabianka'")[0].km),przed=naLiczniku()
  wpis(990001,'zegarek','2026-12-18T08:00Z');wpis(990002,'reka','2026-12-18T08:00Z')
  const katalog=s.nowy(),paczka=()=>s.eksportuj(T).paczka,zegar=()=>T+MIN
  await wczytaj({paczka:paczka(),katalog,zegar,wlasciciel:ath('trener')})
  const n=(powtorzenia='zostaw')=>licznik({paczka:paczka(),katalog,zegar,powtorzenia})
  const przedOdp=n('wylacz')
  assert.deepEqual([przedOdp.raport.nadwyzka.potwierdzone,przedOdp.raport.nadwyzka.czekaja,przedOdp.raport.nadwyzka.czekajaKm],[0,1,4.257],'bez odpowiedzi nic nie wypada z sumy')
  s.pg.zapytaj(przedOdp.sql);assert.equal(Math.round((naLiczniku()-przed)*1000),8514)
  const o=otworzOne(katalog,{zegar}),{DatabaseSync}=await import('node:sqlite'),db=new DatabaseSync(o.pliki.klub,{readOnly:true}),k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(ath('ala')).konto
  db.close()
  const id=o.p.otworz(k,'biegamy','zawodnik'),pytaj=q=>o.historia.polecenie(id,o.p.kontekst(id).rewizja,q),{lista,wersja}=await pytaj({typ:'pytania'}),p=lista.find(p=>p.dzien==='2026-12-18')
  await pytaj({typ:'powtorzenia',wersja,odpowiedzi:[{nr:p.nr,licza:p.podpowiedz}]})
  // Bieg schowany bez słowa o powtórzeniu to inna sprawa: z licznika go nie zdejmujemy, widzi go dyrektor.
  const dziennik=o.p.wykonaj(id,'porownaj',{}),schowany=dziennik.wpisy.find(w=>w.dzien>='2026-12-14'&&w.metry!==4257)
  await o.uslugi.koryguj(o.p,id,{id:schowany.id,dostawca:schowany.dostawca,operacja:'wycofaj',wersja:dziennik.wersja})
  o.p.zamknij(id);o.zamknij()
  const zostaw=n()
  assert.equal(zostaw.raport.doDecyzji.ukryteWOne.length,2)
  assert.deepEqual([zostaw.raport.nadwyzka.potwierdzone,zostaw.raport.nadwyzka.potwierdzoneKm,zostaw.raport.nadwyzka.czekaja],[1,4.257,0])
  s.pg.zapytaj(zostaw.sql);assert.equal(Math.round((naLiczniku()-przed)*1000),8514,'domyślnie publiczny licznik zostaje bez zmian')
  for(let i=0;i<2;i++){s.pg.zapytaj(n('wylacz').sql);assert.equal(Math.round((naLiczniku()-przed)*1000),4257,'po decyzji jeden bieg, także po powtórzeniu')}
  assert.equal(Number(s.pg.zapytaj(`select count(*) n from public.training_logs where id='${uid(990002)}' and distance_km=4.257`)[0].n),1,'wpis człowieka zostaje')
  assert.throws(()=>n('usun'),/zostaw albo wylacz/)
  usun()
})
// RC6-01: jeden bieg z zegarka, z ręki i ze Stravy. Po rozstrzygnięciu przez zawodnika stary licznik nadal ma 12 771 m, dopóki dyrektor nie zdecyduje o wyłączeniu.
test('trzy kopie jednego biegu: po odpowiedzi zawodnika i decyzji dyrektora licznik schodzi z 12 771 m do 4257 m, a zapisy zostają',{skip:pomin,timeout:120000},async()=>{
  const naLiczniku=()=>Number(s.pg.zapytaj("select public.akcja_km_okna(id,start,(now() at time zone 'Europe/Warsaw')::date) km from public.akcje where slug='dla-fabianka'")[0].km),przed=naLiczniku()
  for(const [i,zr] of ['zegarek','reka','strava'].entries())wpis(990001+i,zr,'2026-12-18T08:00Z')
  const pierwotne=s.pg.zapytaj(`select external_type from public.training_logs where id in ('${uid(990001)}','${uid(990002)}','${uid(990003)}') order by id`).map(r=>r.external_type)
  const katalog=s.nowy(),paczka=()=>s.eksportuj(T).paczka,zegar=()=>T+MIN
  await wczytaj({paczka:paczka(),katalog,zegar,strava:'prywatnie',wlasciciel:ath('trener')})
  const n=(powtorzenia='zostaw')=>licznik({paczka:paczka(),katalog,zegar,powtorzenia}),{raport}=n()
  assert.deepEqual([raport.nadwyzka.potwierdzone,raport.nadwyzka.czekaja,raport.nadwyzka.czekajaKm],[0,2,8.514],'przed odpowiedzią: ile czeka, co do metra')
  const o=otworzOne(katalog,{zegar}),{DatabaseSync}=await import('node:sqlite'),db=new DatabaseSync(o.pliki.klub,{readOnly:true}),k=db.prepare('select konto from dawne_osoby where zrodlo=?').get(ath('ala')).konto
  db.close()
  const id=o.p.otworz(k,'biegamy','zawodnik'),pytaj=q=>o.historia.polecenie(id,o.p.kontekst(id).rewizja,q),{lista,wersja}=await pytaj({typ:'pytania'}),p=lista.find(p=>p.dzien==='2026-12-18')
  await pytaj({typ:'powtorzenia',wersja,odpowiedzi:[{nr:p.nr,licza:p.podpowiedz}]})
  o.p.zamknij(id);o.zamknij()
  s.pg.zapytaj(n().sql);assert.equal(Math.round((naLiczniku()-przed)*1000),12771,'bez decyzji publiczny licznik się nie zmienia')
  assert.deepEqual([n().raport.nadwyzka.potwierdzone,n().raport.nadwyzka.potwierdzoneKm],[2,8.514])
  for(let i=0;i<2;i++){s.pg.zapytaj(n('wylacz').sql);assert.equal(Math.round((naLiczniku()-przed)*1000),4257,'po decyzji jeden bieg, także po powtórzeniu')}
  assert.equal(Number(s.pg.zapytaj(`select count(*) n from public.training_logs where id::text >= '${uid(990001)}' and id::text <= '${uid(990003)}' and distance_km=4.257`)[0].n),3,'trzy zapisy zostają')
  // MIG-UNDO (Astra I): zawodnik zmienia odpowiedź na trzy osobne biegi, a potem z powrotem na jeden. Akcja idzie za jego dziennikiem w obie strony, co do metra.
  const typy=()=>s.pg.zapytaj(`select external_type from public.training_logs where id in ('${uid(990001)}','${uid(990002)}','${uid(990003)}') order by id`).map(r=>r.external_type),odpowiedz=async licza=>{
    const o=otworzOne(katalog,{zegar}),id=o.p.otworz(k,'biegamy','zawodnik'),pytaj=q=>o.historia.polecenie(id,o.p.kontekst(id).rewizja,q),{odpowiedzi:[p],wersja}=await pytaj({typ:'pytania'})
    await pytaj({typ:'powtorzenia',wersja,odpowiedzi:[{nr:p.nr,licza:licza(p)}]})
    const metry=o.p.wykonaj(id,'porownaj',{}).wpisy.filter(w=>w.dzien==='2026-12-18'&&w.metry===4257).length*4257
    o.p.zamknij(id);o.zamknij()
    return metry
  }
  for(const [ile,licza] of [[12771,p=>p.zapisy.map(z=>z.klucz)],[4257,p=>[p.zapisy[0].klucz]],[12771,p=>p.zapisy.map(z=>z.klucz)]]){
    assert.equal(await odpowiedz(licza),ile,'dziennik One')
    const r=n('wylacz')
    if(ile===12771)assert.deepEqual([r.raport.wlaczone,r.raport.nadwyzka.potwierdzone],[2,0])
    for(let i=0;i<2;i++){s.pg.zapytaj(n('wylacz').sql);assert.equal(Math.round((naLiczniku()-przed)*1000),ile,'licznik akcji po odpowiedzi '+ile)}
  }
  assert.deepEqual(typy(),pierwotne,'pierwotny typ każdego zapisu wraca')
  // Ten sam powrót działa też w pliku bez zgody na wyłączanie: oddaje tylko to, co wcześniej wyłączono.
  assert.equal(n().raport.wlaczone,0)
  usun()
})
