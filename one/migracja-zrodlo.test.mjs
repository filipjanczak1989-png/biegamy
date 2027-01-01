import test,{after,before} from 'node:test'
import assert from 'node:assert/strict'
import {appendFileSync,cpSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {jestPostgres,postgres} from './supabase-test/postgres.mjs'
import {LOSY,TABELE,WIDOKI,WYCHODZACE,rozbieznosci} from './migracja/mapa-zrodla.mjs'
import {czytajPaczke,eksport,odtworz,porownajPaczki,psql,rolaEksportu,sprawdzPaczke,sprawdzZrodlo} from './migracja/paczka.mjs'
import {LOSY_REKORDU,POPRAWKA_GODZIN,godzinyZegarka,imieSpolecznosci,nazwaKonta,przeklad,zestawienie} from './migracja/przeklad.mjs'
import {jednostkaPlanu,odcinkiZKrokow,rozpiska} from './migracja/plan-dawny.mjs'
import {OGRANICZENIA,OSOBY,TAJNE,daneProbne,schemat,uid} from './migracja/stara-probna.mjs'
import {TERAZ,ath,scena} from './migracja/swiat-probny.mjs'

const REPO=new URL('../',import.meta.url),czytaj=p=>readFileSync(new URL(p,REPO),'utf8'),kod=k=>e=>e.kod===k,pomin=jestPostgres?false:'brak Postgresa na tym komputerze'

test('mapa: każda znana tabela starej bazy ma dokładnie jedną decyzję, a nieznanej nie ma',()=>{
  const zUprawnien=readdirSync(new URL('supabase/schema/rls/',REPO)).filter(f=>/^[a-z0-9_]+\.txt$/.test(f)).map(f=>f.slice(0,-4)).filter(t=>t!=='SUMY')
  const usuniete=/^(jr_|biegus_most$|community_stats$|game_events$)/
  const zMigracji=new Set()
  for(const f of readdirSync(new URL('supabase/migrations/',REPO)).filter(f=>f.endsWith('.sql')&&!f.includes('WYCOFANIE'))){
    const sql=czytaj('supabase/migrations/'+f).replace(/--[^\n]*/g,'')
    for(const m of sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z0-9_]+)/gi))zMigracji.add(m[1])
  }
  const znane=[...new Set([...zUprawnien,...zMigracji])].filter(t=>!usuniete.test(t)&&!WIDOKI.includes(t))
  assert.ok(znane.length>110,'lista tabel z repozytorium: '+znane.length)
  assert.deepEqual(znane.filter(t=>!Object.hasOwn(TABELE,t)),[])
  for(const [t,d] of Object.entries(TABELE)){
    assert.ok(LOSY.includes(d.los),t)
    if(!d.kolumny){assert.ok(typeof d.powod==='string'&&d.powod.length>5,t+' bez powodu');continue}
    assert.deepEqual(d.kolumny.filter(k=>Object.hasOwn(d.pomijane,k)),[],t+': kolumna przenoszona i pomijana')
    assert.equal(new Set(d.kolumny).size,d.kolumny.length,t)
    assert.ok(d.klucz.every(k=>d.kolumny.includes(k)),t+': klucz poza paczką')
  }
})

test('mapa: każda kolumna dodana w migracjach do przenoszonej tabeli ma decyzję, a profil zgadza się z uprawnieniami',()=>{
  const dodane=new Map(),usuniete=new Set()
  for(const f of readdirSync(new URL('supabase/migrations/',REPO)).filter(f=>f.endsWith('.sql')&&!f.includes('WYCOFANIE')).sort()){
    const sql=czytaj('supabase/migrations/'+f).replace(/--[^\n]*/g,'').replace(/\/\*[\s\S]*?\*\//g,' ')
    for(const [,t,tresc] of sql.matchAll(/alter\s+table\s+(?:only\s+)?(?:if\s+exists\s+)?(?:public\.)?"?(\w+)"?\s+([^;]*);/gi)){
      for(const [,k] of tresc.matchAll(/add\s+column\s+(?:if\s+not\s+exists\s+)?"?(\w+)"?/gi))dodane.set(t+'.'+k,[t,k])
      for(const [,k] of tresc.matchAll(/drop\s+column\s+(?:if\s+exists\s+)?"?(\w+)"?/gi))usuniete.add(t+'.'+k)
    }
  }
  const brak=[...dodane].filter(([x,[t,k]])=>!usuniete.has(x)&&TABELE[t]?.kolumny&&!TABELE[t].kolumny.includes(k)&&!Object.hasOwn(TABELE[t].pomijane,k)).map(([x])=>x)
  assert.ok(dodane.size>60)
  assert.deepEqual(brak,[])
  const uprawnione=new Set([...czytaj('supabase/schema/rls/athletes.txt').matchAll(/\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/g)].map(m=>m[0])),znane=new Set([...TABELE.athletes.kolumny,...Object.keys(TABELE.athletes.pomijane)])
  for(const k of ['full_name','coach_id','race_goals','pb_marathon','is_public','hr_max','date_of_birth','strava_access_token'])if(uprawnione.has(k))assert.ok(znane.has(k),k)
  for(const zakazana of ['email','phone','date_of_birth','hr_max','tdee','lat','lon','strava_access_token','strava_refresh_token'])assert.ok(!TABELE.athletes.kolumny.includes(zakazana),zakazana)
  for(const t of ['intervals_credentials','intervals_connections','wellness','injuries','zgody','trasy'])assert.ok(!TABELE[t].kolumny,t+' nie wychodzi')
})

test('nazwy: bez adresu, telefonu, linku i znaków sterujących, a społeczność zna samo imię',()=>{
  for(const [co,ma] of [['  Ala \u0000 Kowalska\n-Żółć ','Ala Kowalska -Żółć'],['ala@example.test','Zawodnik BiegaMy'],['Ala 600700800','Zawodnik BiegaMy'],['https://example.org','Zawodnik BiegaMy'],['','Zawodnik BiegaMy'],[null,'Zawodnik BiegaMy'],['🏃','Zawodnik BiegaMy'],
    ['x'.repeat(80),'x'.repeat(48)]])assert.equal(nazwaKonta(co),ma)
  for(const [co,ma] of [['Ala Kowalska','Ala'],['Jo Nowak','Ktoś z BiegaMy'],['ala@example.test','Ktoś z BiegaMy'],['Bartłomiej','Bartłomiej'],[null,'Zawodnik']])assert.equal(imieSpolecznosci(co),ma)
})

test('plan trenera: słowa i liczby wchodzą do kalendarza bez poprawiania, a czego nie da się pokazać, tego nie zgadujemy',()=>{
  const j=(type,o={},w)=>jednostkaPlanu({type,...o},w),typ=(...a)=>j(...a).jednostka?.typ
  assert.deepEqual(['Spokojny','Bieg spokojny','wybieganie','Długi','Tempo','Interwały','Interwaly','Progresja','Fartlek'].map(n=>typ(n,{distance_km:'8.50'})),
    ['Spokojny bieg','Spokojny bieg','Długi bieg','Długi bieg','Bieg ciągły','Interwały','Interwały','Progresja','Fartlek'],'przycisk trenera zapisuje „Interwaly” bez kreski')
  assert.deepEqual(['Siłownia','Wzmacniający','Joga','Rower','Zastępczy','Mobilność'].map(n=>typ(n,{duration_min:40})),['Trening siłowy','Trening siłowy','Joga i mobilność','Rower','Inna aktywność','Mobilność'])
  assert.equal(typ('Mobilność',{duration_min:15},{wlasna:true}),'Joga i mobilność','mobilność w One zadaje trener')
  assert.deepEqual(j('Tempo',{distance_km:9,duration_min:45,pace:'4:50',heart_rate:'160-168',description:' 5 km w 4:50\r\n\r\n\r\n\r\nluźno \t na koniec\u0007 '}).jednostka,
    {typ:'Bieg ciągły',metry:9000,opis:'5 km w 4:50\n\nluźno   na koniec\nCzas: 45 min · Tempo: 4:50 · Tętno: 160-168'})
  assert.deepEqual(j('Spokojny',{duration_min:60,distance_km:0}).jednostka,{typ:'Spokojny bieg',metry:null,odcinki:[{rodzaj:'Bieg',sekundy:3600,powtorzenia:1,przerwa:0,tempo:null}]},'bieg na czas zostaje biegiem na czas')
  assert.deepEqual([j('Regeneracja',{distance_km:5}),j('Regeneracja',{duration_min:30}),j('Start',{distance_km:21.0975,description:'Połówka'})].map(w=>w.jednostka),[
    {typ:'Spokojny bieg',metry:5000,opis:'Regeneracja'},{typ:'Regeneracja',metry:null,minuty:30},{typ:'Trening mieszany',metry:21098,opis:'Start\nPołówka'}],'nazwa, której sens by zginął, zostaje w opisie')
  assert.deepEqual([j('Odpoczynek',{duration_min:20}),j('Rower',{duration_min:90,distance_km:40.5})].map(w=>w.jednostka),[{typ:'Dzień wolny',metry:null,minuty:null},{typ:'Rower',metry:null,minuty:90,opis:'Dystans: 40,5 km'}])
  assert.deepEqual([j('Siłownia'),j('Interwały',{description:'wg uznania'}),j('Regeneracja'),j('Spokojny',{duration_min:5000}),j('Kajaki',{duration_min:50}),j(null,{distance_km:5})].map(w=>w.powod),
    ['bez-miary','bez-miary','bez-miary','bez-miary','nieznana-nazwa','nieznana-nazwa'])
  // Długie słowa skracamy na granicy wyrazu i mówimy, gdzie jest całość. Liczby zostają.
  const dlugi=j('Tempo',{distance_km:9,pace:'4:50',description:'spokojnie '.repeat(90)}),znaki=['','a'].map(x=>j('Tempo',{distance_km:9,description:x+'🏃'.repeat(400)}).jednostka.opis)
  assert.ok(dlugi.skrocony&&dlugi.jednostka.opis.length<=600&&/spokojnie… Całość: Moje konto, zakładka Historia BiegaMy\.run\.\nTempo: 4:50$/.test(dlugi.jednostka.opis),dlugi.jednostka.opis)
  assert.ok(znaki.every(x=>x.length<=600&&!/[\ud800-\udbff](?![\udc00-\udfff])/.test(x)),'znak nie jest przecięty na pół')
  assert.equal(j('Tempo',{distance_km:9,pace:'szybko '.repeat(30)}).jednostka.opis.length<=70,true)
})

test('kroki treningu: odcinki One tylko przy zgodnej sumie, inaczej słowa, a nieznany kształt zostaje w oryginale',()=>{
  const bieg=(kind,duration,target={type:'none'},note)=>({kind,duration,target,...(note?{note}:{})}),m=m=>({type:'distance',m}),s=s=>({type:'time',s})
  assert.equal(rozpiska([bieg('warmup',m(2000),{type:'hr_zone',zone:2}),{kind:'repeat',count:5,steps:[bieg('run',m(800),{type:'pace',min_s_per_km:225,max_s_per_km:230},'800 m mocno'),bieg('recovery',s(90))]},bieg('rest',s(120)),
    bieg('run',{type:'open'},{type:'hr',min_bpm:150,max_bpm:160},'Do domu'),bieg('cooldown',m(1500),{type:'pace',min_s_per_km:330,max_s_per_km:330})]),
    'Rozgrzewka 2 km, strefa tętna 2 / 5 × (800 m mocno, 3:45 do 3:50 min/km + Trucht 90 s) / Postój 2 min / Do domu, tętno 150 do 160 / Schłodzenie 1500 m, 5:30 min/km')
  // 5 × 800 m z przerwą 400 m: One liczy przerwy między powtórzeniami, a stara aplikacja także po ostatnim. O tym, które kilometry są prawdziwe, mówi dystans od trenera.
  const seria=(pauza,koniec={type:'none'})=>[bieg('warmup',m(2000),{type:'hr_zone',zone:2}),{kind:'repeat',count:5,steps:[bieg('run',m(800),{type:'pace',min_s_per_km:225,max_s_per_km:230}),...(pauza?[pauza]:[])]},bieg('cooldown',m(2000),koniec)]
  const trucht=bieg('recovery',m(400)),odcinek=(rodzaj,metry,o={})=>({rodzaj,metry,powtorzenia:1,przerwa:0,tempo:null,...o}),osiemset={powtorzenia:5,przerwa:400,tempo:225,tempoDo:230}
  assert.deepEqual(odcinkiZKrokow(seria(trucht),{metry:10000}),[odcinek('Rozgrzewka',2000,{strefa:2}),odcinek('Interwał',800,osiemset),odcinek('Bieg',400),odcinek('Schłodzenie',2000)])
  assert.deepEqual(odcinkiZKrokow(seria(trucht),{metry:9600}),[odcinek('Rozgrzewka',2000,{strefa:2}),odcinek('Interwał',800,osiemset),odcinek('Schłodzenie',2000)])
  const czasem=odcinkiZKrokow(seria(bieg('rest',s(60))),{metry:8000})
  assert.deepEqual([czasem.length,czasem[1].postojSek,czasem[1].przerwa],[3,60,0],'postoju po ostatnim powtórzeniu nie zamieniamy w bieg')
  assert.equal(odcinkiZKrokow(seria(bieg('recovery',s(90))),{metry:8000})[1].truchtSek,90)
  const minuty=[bieg('warmup',s(600)),{kind:'repeat',count:8,steps:[bieg('run',s(60),undefined,'1 min mocno'),bieg('recovery',s(120))]}]
  assert.deepEqual([odcinkiZKrokow(minuty,{metry:null,sekundy:2040})?.length,odcinkiZKrokow(minuty,{metry:null,sekundy:1800}),odcinkiZKrokow(minuty,{metry:7000,sekundy:2040})],[3,null,null],'suma czasu też musi się zgadzać, a kilometrów z samego czasu nie ma')
  for(const [kroki,metry] of [[seria(trucht),11000],[seria(trucht,{type:'hr',min_bpm:150,max_bpm:160}),10000],[seria(bieg('recovery',{type:'open'})),8000],[seria(bieg('recovery',m(400),{type:'hr_zone',zone:1})),10000],[[bieg('rest',s(60)),bieg('run',m(5000))],5000],
    [[{kind:'repeat',count:2,steps:[bieg('run',m(500)),bieg('recovery',m(100)),bieg('run',m(400))]}],2000]])assert.equal(odcinkiZKrokow(kroki,{metry}),null,JSON.stringify(kroki).slice(0,80))
  const zOdcinkami=jednostkaPlanu({type:'Interwały',distance_km:10,description:'Równo',steps:seria(trucht)}).jednostka,zNazwami=jednostkaPlanu({type:'Fartlek',duration_min:34,steps:minuty}).jednostka
  assert.deepEqual([zOdcinkami.metry,zOdcinkami.odcinki.length,zOdcinkami.opis],[10000,4,'Równo'],'odcinki mówią to samo, więc rozpiski w opisie nie powtarzamy')
  assert.match(zNazwami.opis,/8 × \(1 min mocno/,'nazwa kroku mówi więcej niż liczba, więc zostaje')
  for(const zle of [null,[],'x',[{km:1,ile:6}],[bieg('run',m(0))],[bieg('run',m(100),{type:'moc'})],[{kind:'repeat',count:0,steps:[bieg('run',m(100))]}],[{kind:'repeat',count:2,steps:[]}],[bieg('skok',m(100))]])assert.equal(rozpiska(zle),null)
})

test('godziny z zegarka: o korekcie decydują dane, a niejasny obraz zatrzymuje przejście',()=>{
  const H=3600000,wpis=(zapis,przesuniety,czas='0:30:00')=>({source:'intervals',duration:czas,created_at:new Date(zapis).toISOString(),logged_at:new Date(zapis-40*60000+(przesuniety?H:0)).toISOString()})
  const seria=(od,ile,zle)=>Array.from({length:ile},(_,i)=>wpis(od+i*H,zle(i))),przed=POPRAWKA_GODZIN-60*86400000,po=POPRAWKA_GODZIN+86400000
  assert.equal(godzinyZegarka([...seria(przed,40,()=>true),...seria(po,20,()=>false)]).stan,'przesuniete')
  assert.equal(godzinyZegarka([...seria(przed,40,()=>false),...seria(po,20,()=>false)]).stan,'poprawne','korekta danych już wykonana')
  assert.equal(godzinyZegarka(seria(po,20,()=>false)).stan,'poprawne','nie ma czego cofać')
  assert.equal(godzinyZegarka([]).stan,'poprawne')
  for(const l of [seria(przed,40,i=>i%4===0),seria(przed,5,()=>true),[...seria(przed,40,()=>true),...seria(POPRAWKA_GODZIN+20*86400000,20,i=>i%2===0)]])assert.throws(()=>godzinyZegarka(l),kod(409))
  assert.equal(godzinyZegarka(seria(przed,5,()=>true),'przesuniete').stan,'przesuniete','decyzja dyrektora')
  assert.throws(()=>godzinyZegarka([],'coś innego'),kod(409))
  // Wdrożenie poprawki dwie godziny po jej zatwierdzeniu.
  const g=godzinyZegarka([...seria(przed,40,()=>true),wpis(POPRAWKA_GODZIN+H,true),wpis(POPRAWKA_GODZIN+2*H,true),...seria(POPRAWKA_GODZIN+4*H,10,()=>false)])
  assert.ok(g.granica>POPRAWKA_GODZIN+2*H&&g.granica<=POPRAWKA_GODZIN+4*H)
})

let s,A
before(()=>{if(!pomin){s=scena();A=s.eksportuj()}},{timeout:120000})
after(()=>s?.zamknij())

test('eksport: tylko kolumny z mapy, żadnej treści, która ma zostać, i sumy starej aplikacji w tej samej paczce',{skip:pomin},()=>{
  const {katalog,paczka}=A
  assert.equal(paczka.manifest.syntetyczna,true)
  for(const f of readdirSync(join(katalog,'dane')))assert.ok(!readFileSync(join(katalog,'dane',f),'utf8').includes(TAJNE),f)
  assert.ok(!readFileSync(join(katalog,'manifest.json'),'utf8').includes('@'))
  for(const t of WYCHODZACE)for(const w of paczka.dane[t])assert.deepEqual(Object.keys(w),TABELE[t].kolumny,t)
  assert.deepEqual(readdirSync(join(katalog,'dane')).length,WYCHODZACE.length)
  assert.equal(paczka.dane.trainings.find(t=>t.description?.includes('cytat')).description,'Przysiady <b>i deska</b> 🏋️‍♀️ "cytat" \\ukośnik\nnowy wiersz')
  const ala=paczka.wyliczenia.biegi.find(b=>b.zawodnik===ath('ala')),[baza]=s.pg.zapytaj(`select * from public.suma_biegowa('${ath('ala')}','-infinity','infinity')`)
  assert.deepEqual([ala.km,ala.ile,ala.sekundy],[baza.suma,baza.ile,baza.sekundy])
})

test('eksport: nieznana tabela, nowa kolumna i brakująca kolumna zatrzymują go, zanim powstanie plik',{skip:pomin},()=>{
  for(const [zmiana,cofnij,wzor] of [['create table public.nowa_tabela(id uuid)','drop table public.nowa_tabela',/nowa_tabela \(tabela bez decyzji\)/],
    ['alter table public.training_logs add column nowe_pole text','alter table public.training_logs drop column nowe_pole',/training_logs\.nowe_pole/],
    ['alter table public.follows rename column following_id to kogo','alter table public.follows rename column kogo to following_id',/follows\.(kogo|following_id)/]]){
    s.pg.zapytaj(zmiana)
    try{assert.throws(()=>eksport({polaczenie:s.pg.polaczenie,katalog:s.sciezka('odmowa')}),e=>e.kod===409&&wzor.test(e.message))}finally{s.pg.zapytaj(cofnij)}
  }
  assert.throws(()=>readdirSync(s.sciezka('odmowa')))
  assert.throws(()=>eksport({polaczenie:s.pg.polaczenie,katalog:A.katalog}),kod(409),'nie nadpisuje paczki')
  assert.deepEqual(rozbieznosci([{tabela:'ai_usage_today',kolumna:'x'}]).filter(r=>r.tabela==='ai_usage_today'),[])
})

test('paczka: każda zmiana pliku jest widoczna',{skip:pomin},()=>{
  for(const [nazwa,psuj] of [['dopisany wiersz',k=>appendFileSync(join(k,'dane/wpisy.ndjson'),'{}\n')],['podmieniona cyfra',k=>{const p=join(k,'dane/training_logs.ndjson');writeFileSync(p,readFileSync(p,'utf8').replace('"distance_km":8','"distance_km":9'))}],
    ['brak pliku',k=>rmSync(join(k,'dane/duels.ndjson'))],['zmienione sumy',k=>appendFileSync(join(k,'wyliczenia.json'),' ')],['brak manifestu',k=>rmSync(join(k,'manifest.json'))],
    ['inna mapa',k=>{const p=join(k,'manifest.json'),m=JSON.parse(readFileSync(p));m.mapa=0;writeFileSync(p,JSON.stringify(m))}],['mniej tabel',k=>{const p=join(k,'manifest.json'),m=JSON.parse(readFileSync(p));delete m.tabele.duels;writeFileSync(p,JSON.stringify(m))}]]){
    const k=s.sciezka('zepsuta-'+nazwa.replaceAll(' ','-'))
    cpSync(A.katalog,k,{recursive:true})
    assert.ok(sprawdzPaczke(k).ok,nazwa)
    psuj(k)
    assert.equal(sprawdzPaczke(k).ok,false,nazwa)
    assert.throws(()=>czytajPaczke(k),kod(409),nazwa)
  }
})

test('odtworzenie starej bazy: identyczna co do bajta, tylko do pustej bazy',{skip:pomin},()=>{
  const c=postgres()
  try{
    c.zapytaj(schemat())
    odtworz({katalog:A.katalog,polaczenie:c.polaczenie})
    const k=s.sciezka('po-odtworzeniu')
    eksport({polaczenie:c.polaczenie,katalog:k})
    assert.deepEqual(porownajPaczki(A.katalog,k),[])
    assert.equal(readFileSync(join(k,'wyliczenia.json'),'utf8'),readFileSync(join(A.katalog,'wyliczenia.json'),'utf8'),'stare sumy też wracają')
    assert.throws(()=>odtworz({katalog:A.katalog,polaczenie:c.polaczenie}),kod(409),'baza nie jest pusta')
    // Próba porównania potrafi się nie udać: jeden zgubiony wiersz to różnica.
    c.zapytaj('delete from public.wpisy where id=(select id from public.wpisy limit 1)')
    const k2=s.sciezka('po-stracie')
    eksport({polaczenie:c.polaczenie,katalog:k2})
    assert.deepEqual(porownajPaczki(A.katalog,k2),[{tabela:'wpisy',wierszy:[6,5]}])
    // Stara aplikacja może od razu pisać dalej: kolumna z własną numeracją idzie za ostatnim numerem.
    const dawne=A.paczka.dane.spolecznosc_brawa
    c.zapytaj(`insert into public.spolecznosc_brawa(kto,komu,klucz) values('${ath('trener')}','${ath('bartek')}','p:po-odtworzeniu')`)
    assert.equal(Number(c.zapytaj("select id from public.spolecznosc_brawa where klucz='p:po-odtworzeniu'")[0].id),Math.max(...dawne.map(b=>Number(b.id)))+1)
  }finally{c.zamknij()}
})

test('rola do eksportu: ten sam wynik mimo RLS, a poza kolumnami z mapy i do zapisu nie ma prawa',{skip:pomin},()=>{
  s.pg.zapytaj('alter table public.training_logs enable row level security;alter table public.athletes enable row level security;')
  s.pg.zapytaj(rolaEksportu())
  const rola={...s.pg.polaczenie,PGUSER:'one_eksport'},k=s.sciezka('z-roli')
  eksport({polaczenie:rola,katalog:k})
  assert.deepEqual(porownajPaczki(A.katalog,k),[])
  s.pg.zapytaj('alter table public.wpisy add column nowe_pole text')
  try{assert.ok(sprawdzZrodlo(rola).roznice.some(r=>r.kolumna==='nowe_pole'),'nową kolumnę widać także bez prawa do niej')}finally{s.pg.zapytaj('alter table public.wpisy drop column nowe_pole')}
  for(const q of ['select email from auth.users','select tresc from public.intervals_credentials','select heart_rate from public.training_logs','select phone from public.athletes','select * from public.wellness',
    "update public.athletes set full_name='x'",'set default_transaction_read_only=off;delete from public.wpisy','set default_transaction_read_only=off;create table public.x(i int)'])assert.throws(()=>psql(rola,q+';'),kod(502),q)
  // Hasło nie trafia do komunikatu błędu.
  assert.throws(()=>psql({PGHOST:'127.0.0.1',PGPORT:'1',PGUSER:'x',PGPASSWORD:'tajne-haslo-x'},'select 1;'),e=>e.kod===502&&!e.message.includes('tajne-haslo-x'))
})

test('przekład: każdy rekord ma dokładnie jeden los, a trudne przypadki trafiają tam, gdzie powinny',{skip:pomin},()=>{
  const w=przeklad(A.paczka),z=zestawienie(w),los=(t,f)=>w.los.find(l=>l.tabela===t&&A.paczka.dane[t].some(r=>f(r)&&r.id===l.klucz))?.los
  assert.equal(w.los.length,WYCHODZACE.reduce((a,t)=>a+A.paczka.dane[t].length,0))
  assert.equal(new Set(w.los.map(l=>l.tabela+l.klucz)).size,w.los.length)
  for(const l of w.los)assert.ok(Object.hasOwn(LOSY_REKORDU,l.los))
  assert.deepEqual(z.athletes,{konto:15,'usuniete-konto':1,'bez-logowania':1,'drugi-profil':1})
  assert.equal(los('athletes',a=>a.id===ath('blizniak')),'drugi-profil','młodszy profil tego samego logowania')
  // Równy dystans i czas tego samego dnia to pytanie do zawodnika, a nie dowód. Dowodem jest numer aktywności z zegarka.
  const wpis=f=>A.paczka.dane.training_logs.filter(l=>l.athlete_id===ath('ala')&&f(l)),[reczny]=wpis(l=>l.source==='manual'&&l.duration==='55:10'),podwojny=wpis(l=>Number(l.distance_km)===7.5)
  assert.equal(los('training_logs',l=>l.id===reczny.id),'bieg')
  assert.deepEqual([podwojny.length,new Set(podwojny.map(l=>l.external_id)).size,podwojny.map(l=>los('training_logs',x=>x.id===l.id)).sort()],[2,1,['bieg','duplikat']])
  assert.equal(los('training_logs',l=>l.training_type==='__badge__pierwszy_krok'),'znacznik-odznaki')
  assert.equal(los('training_logs',l=>l.training_type==='__badge__nieznana_dawna'),'odznaka-dawna')
  assert.equal(los('training_logs',l=>l.athlete_id===ath('bartek')&&Number(l.distance_km)===7.5),'bez-czasu')
  assert.equal(los('training_logs',l=>l.duration==='około godziny'),'bez-czasu')
  assert.equal(los('training_logs',l=>l.duration==='5:00'),'czas-watpliwy')
  assert.equal(los('training_logs',l=>l.source==='strava'),'ze-stravy','dane ze Stravy widzi tylko ich właściciel')
  const wDzienniku=new Set(w.biegi.get(ath('bartek')).map(b=>b.trening))
  assert.ok(!A.paczka.dane.training_logs.some(l=>(l.duration==='5:00'||l.source==='strava')&&wDzienniku.has(l.id)))
  assert.equal(los('training_logs',l=>l.athlete_id===ath('bartek')&&Date.parse(l.logged_at)>TERAZ),'przyszlosc')
  assert.deepEqual(['Rower','Siłownia'].map(n=>los('training_logs',l=>l.training_type===n)),['aktywnosc','aktywnosc'])
  assert.equal(los('akcja_bieg_uczestnicy',u=>u.rodzaj==='dziecko'),'dziecko')
  assert.equal(los('akcja_bieg_uczestnicy',u=>u.wycofany_at),'odrzucone')
  assert.equal(los('follows',f=>f.follower_id===ath('grazyna')),'obserwacja')
  // Tempo zastępuje brak czasu, a informacja o tym zostaje w historii.
  const zTempa=w.historia.get(ath('bartek')).find(r=>r.rodzaj==='trening'&&r.dane.metry===12000)
  assert.deepEqual([zTempa.dane.czas,zTempa.dane.czasZTempa,zTempa.dane.bieg.czas],[3960,true,3960])
  // Zapis sprzed poprawki godzin wraca do prawdziwej chwili, także w nocy zmiany czasu, a dzień jest polski.
  assert.equal(w.godziny.stan,'przesuniete')
  const celina=w.biegi.get(ath('celina')).sort((a,b)=>a.utc-b.utc)
  assert.deepEqual(celina.map(b=>[new Date(b.utc).toISOString(),b.dz]),[['2026-10-24T21:30:00.000Z','2026-10-24'],['2026-10-25T00:30:00.000Z','2026-10-25'],['2026-12-19T12:00:00.000Z','2026-12-19']])
  const trener=w.biegi.get(ath('trener')).sort((a,b)=>a.utc-b.utc)
  assert.deepEqual(trener.slice(0,2).map(b=>new Date(b.utc).toISOString()),['2026-12-01T14:42:00.000Z','2026-12-01T15:42:00.000Z'],'zapis między zatwierdzeniem a wdrożeniem poprawki')
  assert.equal(trener.at(-1).urzadzenie,'Garmin Forerunner 265')
  // Zgoda tylko z przyjętej prośby do obecnego trenera.
  const osoba=n=>w.osoby.find(o=>o.ath===ath(n))
  assert.ok(osoba('ala').zgoda&&osoba('ala').trener===ath('trener'))
  assert.equal(osoba('bartek').zgoda,null)
  assert.equal(osoba('grazyna').zgoda,null,'przyjęta prośba dotyczyła poprzedniego trenera')
  assert.equal(osoba('celina').widok,'prywatny')
  assert.equal(w.wpisy.find(x=>x.autor===ath('celina')).widok,'prywatny','wpis z prywatnego profilu nie staje się publiczny')
  const opisPary=p=>p.treningi.map(id=>A.paczka.dane.training_logs.find(l=>l.id===id)).map(l=>[l.source,Number(l.distance_km)]).sort((a,b)=>a[1]-b[1])
  // Trener ma w próbie dwa zapisy z zegarka co do sekundy równe i dokładnie godzinę od siebie: to może być przestawiony zegar, więc pytamy (decyzja Dyrektora).
  assert.deepEqual(w.pary.map(opisPary).sort((a,b)=>a[0][1]-b[0][1]||(a[0][0]<b[0][0]?1:-1)),[[['manual',5],['manual',5]],[['intervals',5],['intervals',5]],[['manual',10],['intervals',10.02]]],'6 km w 33 i w 50 minut to dwa treningi, a krótkie odcinki jeden po drugim nie są powtórzeniem')
  assert.equal(w.uwagi.wpisyZeZdjeciem,1)
  // Ta sama paczka daje ten sam wynik.
  assert.equal(JSON.stringify(przeklad(A.paczka).los),JSON.stringify(w.los))
  // Treści, które One pokaże innym, nie zawierają numeru logowania.
  const loginy=A.paczka.dane['auth.users'].map(u=>u.id),publiczne=JSON.stringify([w.wpisy,w.komentarze,[...w.historia.values()],w.wydarzenia])
  assert.ok(loginy.every(id=>!publiczne.includes(id)))
  assert.equal(uid(OSOBY.ala),ath('ala'))
})

test('syntetyczna baza: próba w nocy i 60 dni po zmianie czasu ma te same dni co w południe, a dwa różne dni nie sklejają się w jeden',()=>{
  const dni=teraz=>{const d=daneProbne({teraz:Date.parse(teraz)});return [d.trainings.map(t=>t.date),d.training_logs.filter(l=>l.athlete_id===uid(OSOBY.ala)&&!l.training_type.startsWith('__')).map(l=>l.logged_at.slice(0,10)).sort()]}
  for(const doba of ['2026-12-24','2026-12-28','2027-05-26'])assert.deepEqual(dni(doba+(doba<'2027-04'?'T22:40:00Z':'T21:40:00Z')),dni(doba+'T11:00:00Z'),doba)
})

test('ograniczenia syntetycznej bazy są dosłownie w migracjach BiegaMy.run',()=>{
  const zwarte=t=>t.replace(/\s+/g,' ')
  for(const [plik,,warunek] of OGRANICZENIA)assert.ok(zwarte(readFileSync(new URL('../supabase/migrations/'+plik,import.meta.url),'utf8')).includes(zwarte(warunek)),plik+': '+warunek)
})

test('dane próbne: dzień to dzień kalendarza w Polsce, także w dobie 25- i 23-godzinnej oraz na przełomie roku',async()=>{
  const {dzienOd}=await import('./migracja/stara-probna.mjs')
  // 0:30 w Polsce 25.12.2026. Sześćdziesiąt dób wcześniej jest zmiana czasu, więc odejmowanie 24 godzin dawało dwa razy ten sam dzień.
  const noc=Date.parse('2026-12-24T23:30:00Z')
  assert.deepEqual([0,-60,-61].map(n=>dzienOd(noc,n)),['2026-12-25','2026-10-26','2026-10-25'])
  assert.deepEqual([dzienOd(Date.parse('2026-12-31T23:10:00Z'),-1),dzienOd(Date.parse('2027-04-01T21:59:00Z'),-4)],['2026-12-31','2027-03-28'])
  for(const teraz of ['2026-12-24T23:30:00Z','2027-04-10T22:10:00Z','2026-12-31T23:10:00Z'].map(Date.parse))assert.equal(new Set(Array.from({length:200},(_,i)=>dzienOd(teraz,-i))).size,200)
})
