import {readFileSync} from 'node:fs'
import {postgres} from '../supabase-test/postgres.mjs'
import {TABELE,WIDOKI} from './mapa-zrodla.mjs'

// Syntetyczna baza BiegaMy.run: prawdziwy Postgres, kolumny z mapy, prawdziwe funkcje liczące z repozytorium i wymyślone osoby.
// Każdy trudny przypadek ma tu swoją osobę albo wiersz. TAJNE oznacza treść, która nie ma prawa opuścić tej bazy.
export const TAJNE='TAJNE-nie-wychodzi'
const DOBA=86400000,H=3600000
const TYPY={uuid:/(^|_)id$|^(kto|komu|konto_id)$/,timestamptz:/(_at|_until)$|^(logged_at|utworzono|rozpatrzono|koniec_at)$/,
  date:/^(date|data|start|koniec|dzien_od|dzien_do|wynik_do|zalicz_do|target_date|target_race_date|start_date|end_date)$/,
  numeric:/_km$|^(dystans_km|elevation_gain|challenger_score|opponent_score|cel_km|prog_km)$/,
  integer:/_year$|_min$|_s$|^(numer|day_of_week|week_number|weeks_count|total_workouts|stawka_gr|cap_km_doba|duration_days|rowerzysta|calories|hr_max)$/,boolean:/^(active|is_public|testowa|is_resolved|casual_effort)$/}
const WYJATKI={'training_logs.external_id':'text','achievements.badge_id':'text','akcja_biegi.dystanse_km':'integer[]','trainings.steps':'jsonb','akcje.konta_testowe':'uuid[]','akcje.wyprawa_athlete_ids':'uuid[]',
  'akcje.cap_km_doba_wyprawa':'integer','spolecznosc_brawa.id':'bigint generated always as identity','duels.challenger_score':'numeric','training_logs.training_id':'uuid','races.added_by':'uuid','training_logs.heart_rate':'integer'}
const typ=(t,k)=>WYJATKI[t+'.'+k]??Object.entries(TYPY).find(([,w])=>w.test(k))?.[0]??'text'

export const ILE_ZWYKLYCH=8
export const uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const konto=n=>uid(100000+n)
let licznik=0
const nowy=()=>uid(500000+(++licznik))
const iso=ms=>new Date(ms).toISOString()
const dzienW=ms=>new Date(ms).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
// Dzień kalendarzowy w Polsce, n dni od podanej chwili. Doba przy zmianie czasu ma 23 albo 25 godzin, więc odejmowanie 24 godzin potrafi trafić dwa razy w ten sam dzień.
export const dzienOd=(ms,n)=>new Date(Date.parse(dzienW(ms))+n*DOBA).toISOString().slice(0,10)
const zegarek=s=>Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')
const tempo=(km,s)=>{const t=Math.round(s/km);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
const przesuniecie=ms=>{const f=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Warsaw',timeZoneName:'shortOffset'}).formatToParts(ms).find(p=>p.type==='timeZoneName').value;return Number(f.replace('GMT','')||0)*H}
// Do 1.12.2026 import zapisywał czas lokalny jako UTC (blizna-444).
export const NAPRAWA=Date.parse('2026-12-01T18:00:00Z')

export const OSOBY=Object.freeze({trener:1,trenerka:2,ala:3,bartek:4,celina:5,darek:6,ewa:7,blizniak:8,grazyna:9,henryk:10})

export function daneProbne({teraz=Date.parse('2026-12-22T12:00:00Z'),zwyklych=ILE_ZWYKLYCH,biegow=30}={}){
  licznik=0
  const O=OSOBY,D={},dodaj=(t,...w)=>{(D[t]??=[]).push(...w)}
  const osoba=(n,imie,{trener=null,publiczny=true,user=konto(n),aktywny=true,...reszta}={})=>{
    if(user)dodaj('auth.users',{id:user,email:TAJNE+n+'@biegamy-test.invalid',encrypted_password:TAJNE,created_at:iso(teraz-400*DOBA),banned_until:null,deleted_at:null,raw_user_meta_data:{role:TAJNE}})
    dodaj('athletes',{id:uid(n),user_id:user,full_name:imie,email:TAJNE,phone:TAJNE,city:TAJNE,coach_id:trener?konto(trener):null,active:aktywny,is_public:publiczny,created_at:iso(teraz-400*DOBA+n*1000),strava_access_token:TAJNE,...reszta})
  }
  osoba(O.trener,'Filomena Trenerska',{pb_5k:'18:30',pb_5k_year:2024,pb_marathon:'2:58:10',pb_marathon_year:2025})
  osoba(O.trenerka,'Katarzyna Druga')
  for(const [n,imie] of [[O.trener,'Filomena Trenerska'],[O.trenerka,'Katarzyna Druga']])dodaj('coaches',{id:konto(n),full_name:imie,created_at:iso(teraz-400*DOBA)})
  osoba(O.ala,'Ala Kowalska-Żółć',{trener:O.trener,pb_10k:'45:10',pb_10k_year:2025,goal:'Maraton',target_date:'2027-04-18',intervals_connected_at:iso(teraz-200*DOBA),
    race_goals:JSON.stringify([{name:'Maraton Wiosenny',date:'2027-04-18'},{name:'Bieg „Dziesiątka”',date:'2026-11-11'},{name:'Ultra nad rzeką',date:'2027-06-12'}])})
  osoba(O.bartek,'Bartek Ręczny',{trener:O.trener,race_goals:'{uszkodzone'})
  osoba(O.celina,'Celina Bez Trenera',{publiczny:false,intervals_connected_at:iso(teraz-100*DOBA)})
  osoba(O.darek,'Usunięty użytkownik',{aktywny:false,publiczny:false})
  Object.assign(D['auth.users'].at(-1),{banned_until:'9999-12-31T23:59:59Z'})
  osoba(O.ewa,'Ewa Dodana Przez Trenera',{trener:O.trener,user:null})
  // Ta sama osoba zalogowana ma drugi, młodszy profil.
  dodaj('athletes',{id:uid(O.blizniak),user_id:konto(O.celina),full_name:'Celina Drugi Profil',active:true,is_public:false,created_at:iso(teraz-10*DOBA)})
  osoba(O.grazyna,'Grażyna Blokująca',{trener:O.trenerka})
  osoba(O.henryk,'He',{})
  for(let i=0;i<zwyklych;i++)osoba(20+i,'Osoba '+String.fromCharCode(65+i%26)+'abacka '+i,{trener:i%3?O.trener:null,publiczny:i%4!==3})
  const zwykli=Array.from({length:zwyklych},(_,i)=>20+i)

  // Prośba przyjęta przez trenera to jedyny udokumentowany dowód, że zawodnik sam chciał tego trenera.
  const prosba=(n,t,status,dni)=>dodaj('prosby_trenera',{id:nowy(),athlete_id:uid(n),coach_id:konto(t),status,utworzono:iso(teraz-dni*DOBA),rozpatrzono:status==='oczekuje'?null:iso(teraz-dni*DOBA+H)})
  prosba(O.ala,O.trener,'przyjeta',30)
  prosba(O.grazyna,O.trener,'przyjeta',40)
  prosba(O.grazyna,O.trenerka,'odrzucona',20)
  prosba(O.celina,O.trener,'oczekuje',2)
  for(const n of zwykli)if((n-20)%3===1)prosba(n,O.trener,'przyjeta',25)
  dodaj('blokady',{blokujacy_id:uid(O.grazyna),zablokowany_id:uid(O.bartek),created_at:iso(teraz-50*DOBA)})

  // Trening z zegarka, tak jak zapisuje go synchronizacja. Dystans do 10 m, czas w ruchu, przed naprawą godzina przesunięta.
  const zZegarka=(n,start,km,s,{typ='Spokojny',ext='Run',id='i'+(9000000+(++licznik)),zapisano=start+s*1000+20*60000,...reszta}={})=>{
    const w={id:nowy(),athlete_id:uid(n),training_type:typ,distance_km:km,duration:s?zegarek(s):null,pace:km&&s?tempo(km,s):null,heart_rate:151,feel:TAJNE,comment:null,
      logged_at:iso(zapisano<NAPRAWA?start+przesuniecie(start):start),created_at:iso(zapisano),source:'intervals',external_source:'intervals',external_id:id,external_type:ext,...(zapisano>NAPRAWA?{icu_zrodlo:'GARMIN_CONNECT',icu_urzadzenie:'Garmin Forerunner 265'}:{}),...reszta}
    dodaj('training_logs',w)
    return w
  }
  const reczny=(n,start,km,czas,{typ='Spokojny',...reszta}={})=>{
    const w={id:nowy(),athlete_id:uid(n),training_type:typ,distance_km:km,duration:czas,pace:null,feel:TAJNE,comment:null,logged_at:iso(start),created_at:iso(start+2*H),source:'manual',external_source:'app',
      external_id:null,external_type:null,...reszta}
    dodaj('training_logs',w)
    return w
  }
  const poranek=dni=>Date.parse(dzienOd(teraz,-dni)+'T06:00:00Z')
  // Ala: zegarek, przed i po naprawie godzin, kilka rodzajów biegów.
  const biegiAli=[]
  for(let i=0;i<40;i++)biegiAli.push(zZegarka(O.ala,poranek(200-i*5),8+i%7*1.37,(8+i%7*1.37)*330|0,{typ:['Spokojny','Tempo','Wybieganie','Interwały'][i%4]}))
  Object.assign(biegiAli[3],{comment:TAJNE+' Łydka ciągnęła',coach_comment:TAJNE+' Następnym razem wolniej'})
  // Zapisane po zatwierdzeniu poprawki godzin, ale przed jej wdrożeniem: też przesunięte.
  for(const g of [15.5,16.5])zZegarka(O.trener,Date.parse('2026-12-01T00:00:00Z')+(g-.8)*H,5,1500,{zapisano:Date.parse('2026-12-01T00:00:00Z')+g*H})
  // Ten sam trening z zegarka i z ręki (dubel), oraz para niepewna: inny czas.
  const dubel=poranek(60)+5*H
  zZegarka(O.ala,dubel,10.02,3300)
  reczny(O.ala,dubel+3*H,10,'55:10',{comment:TAJNE+' Wpisałam ręcznie, potem doszedł zegarek'})
  const niepewny=poranek(61)+5*H
  zZegarka(O.ala,niepewny,6,2000)
  reczny(O.ala,niepewny+60000,6,'50:00')
  // Ta sama aktywność z zegarka zapisana dwa razy: numer jest dowodem.
  const powtorka=zZegarka(O.ala,poranek(66),7.5,2500)
  zZegarka(O.ala,poranek(66),7.5,2500,{id:powtorka.external_id,zapisano:poranek(66)+3*H})
  // Dwa zapisy tej samej aktywności z ręki, minuta po minucie, i dwa prawdziwe krótkie odcinki jeden po drugim.
  const podwojny=poranek(62)+9*H
  reczny(O.ala,podwojny,5,'27:00');reczny(O.ala,podwojny+60000,5,'27:00')
  for(let i=0;i<3;i++)zZegarka(O.ala,poranek(63)+9*H+i*8*60000,.4,90,{typ:'Interwały'})
  // Nie-biegi: zostają w historii, nie w dzienniku biegów.
  zZegarka(O.ala,poranek(64),31.5,5400,{typ:'Rower',ext:'Ride'})
  zZegarka(O.ala,poranek(65),0,2700,{typ:'Siłownia',ext:'WeightTraining'})
  // Dawne znaczniki odznak w dzienniku: jeden zgodny z odznaką, jeden bez niej.
  dodaj('training_logs',{id:nowy(),athlete_id:uid(O.ala),training_type:'__badge__pierwszy_krok',logged_at:iso(teraz-300*DOBA),created_at:iso(teraz-300*DOBA)},
    {id:nowy(),athlete_id:uid(O.ala),training_type:'__badge__nieznana_dawna',logged_at:iso(teraz-299*DOBA),created_at:iso(teraz-299*DOBA)})
  // Bartek: wpisy ręczne, czas z tempa, brak czasu, zły czas, niemożliwe tempo, import ze Stravy, zero kilometrów, data z przyszłości.
  for(let i=0;i<25;i++)reczny(O.bartek,poranek(150-i*6)+i%5*H,5+i%4,zegarek((5+i%4)*360))
  reczny(O.bartek,poranek(20),12,null,{pace:'5:30'})
  reczny(O.bartek,poranek(19),7.5,null,{comment:TAJNE+' Zegarek padł'})
  reczny(O.bartek,poranek(18),7,'około godziny')
  reczny(O.bartek,poranek(16),10,'5:00')
  reczny(O.bartek,poranek(15),8,'44:00',{source:'strava',external_source:'strava',external_id:'987654'})
  reczny(O.bartek,poranek(17),null,'45:00',{typ:'Mobilność'})
  reczny(O.bartek,teraz+30*DOBA,10,'50:00')
  // Celina: późny wieczór i noc zmiany czasu. Dzień ma być polski.
  zZegarka(O.celina,Date.parse('2026-10-24T21:30:00Z'),9,3000)
  zZegarka(O.celina,Date.parse('2026-10-25T00:30:00Z'),5,1800)
  zZegarka(O.celina,teraz-3*DOBA,11.11,3700)
  reczny(O.blizniak,poranek(5),4,'24:00')
  reczny(O.darek,poranek(90),10,'50:00')
  reczny(O.ewa,poranek(80),6,'36:00')
  zZegarka(O.trener,teraz-DOBA,14.5,4200,{typ:'Tempo'})
  for(const n of zwykli)for(let i=0;i<biegow;i++)zZegarka(n,poranek(2+i*3)+(n%5)*H,+(5+(i*n)%9*1.11).toFixed(2),1500+(i*n)%1400,{typ:['Spokojny','Długi','Regeneracja','Progresja'][i%4]})

  // Plany: przyszły i dawny od trenera, własny z generatora, dzień wolny, siła.
  const plan=(n,dni,type,km,{trener=O.trener,zrodlo='coach',status=dni<0?'done':'planned',...r}={})=>dodaj('trainings',{id:nowy(),athlete_id:uid(n),coach_id:trener&&konto(trener),date:dzienOd(teraz,dni),type,distance_km:km,
    status,plan_source:zrodlo,created_at:iso(teraz-20*DOBA),...r})
  plan(O.ala,1,'Tempo',9,{pace:'4:50',heart_rate:'160-168',description:'2 km rozgrzewki, 5 km w 4:50, 2 km schłodzenia'})
  plan(O.ala,3,'Interwały',8,{description:'6 x 1 km, przerwa 2 min',steps:[{kind:'warmup',duration:{type:'distance',m:2000},target:{type:'hr_zone',zone:2},note:'Rozgrzewka'},{kind:'repeat',count:6,steps:[{kind:'run',duration:{type:'distance',m:1000},target:{type:'pace',min_s_per_km:225,max_s_per_km:230},note:'1 km mocno'},{kind:'recovery',duration:{type:'time',s:120},target:{type:'none'}}]}]})
  plan(O.ala,4,'Odpoczynek',null)
  plan(O.ala,5,'Siłownia',null,{duration_min:40,description:'Przysiady <b>i deska</b> 🏋️‍♀️ "cytat" \\ukośnik\nnowy wiersz'})
  plan(O.ala,6,'Wybieganie',18)
  for(let i=1;i<=12;i++)plan(O.ala,-i*3,['Spokojny','Tempo','Wybieganie'][i%3],6+i%4,i===5?{status:'missed'}:{})
  plan(O.ala,-200,'Spokojny',7,{trener:O.trenerka})
  plan(O.bartek,2,'Bieg spokojny',6);plan(O.bartek,-2,'Start',10)
  plan(O.celina,2,'Długi',15,{trener:null,zrodlo:'generator',description:'Z generatora'})
  plan(O.darek,2,'Spokojny',5);plan(O.ewa,2,'Spokojny',5)
  const cykl=nowy()
  dodaj('training_plans',{id:cykl,athlete_id:uid(O.celina),coach_id:null,plan_type:'polmaraton',source:'generator',status:'approved',start_date:'2026-10-01',end_date:'2026-12-20',weeks_count:12,created_at:iso(teraz-80*DOBA),ai_summary:TAJNE})
  for(let i=0;i<3;i++)dodaj('training_plan_workouts',{id:nowy(),plan_id:cykl,date:'2026-10-0'+(i+1),week_number:1,day_of_week:i+3,workout_type:'Spokojny',title:'Dzień '+(i+1),description:'Luźno',target_distance_km:6+i})
  const tydzien=nowy()
  dodaj('coach_workout_templates',{id:nowy(),coach_id:konto(O.trener),name:'Tysiączki',training_type:'Interwały',distance_km:10,target_pace:'4:10',description:'6 x 1 km',created_at:iso(teraz-90*DOBA)})
  dodaj('coach_week_templates',{id:tydzien,coach_id:konto(O.trener),name:'Tydzień bazowy',description:'Spokojnie',total_distance_km:40,created_at:iso(teraz-90*DOBA)})
  dodaj('coach_week_template_workouts',{id:nowy(),week_template_id:tydzien,day_of_week:1,title:'Spokojny',training_type:'Spokojny',distance_km:8})

  // Odznaki: znane, spoza dzisiejszego katalogu.
  const odznaka=(n,b,dni)=>dodaj('achievements',{id:nowy(),athlete_id:uid(n),badge_id:b,earned_at:iso(teraz-dni*DOBA)})
  odznaka(O.ala,'pierwszy_krok',300);odznaka(O.ala,'odznaka_z_dawnych_lat',250);odznaka(O.bartek,'pierwszy_krok',150);odznaka(O.darek,'pierwszy_krok',90);odznaka(O.trener,'pierwszy_krok',390)
  odznaka(O.ala,'dystans_100',180);odznaka(O.ala,'dystans_100',179)
  // Zawody, zapisy i wyniki.
  const bieg=nowy(),dawny=nowy()
  dodaj('races',{id:bieg,name:'Maraton Wiosenny',date:'2027-04-18',distance_km:42.195,city:'Las',status:'approved',added_by:uid(O.ala),created_at:iso(teraz-60*DOBA)},
    {id:dawny,name:'Dycha Jesienna',date:'2026-10-11',distance_km:10,city:'Rzeka',status:'approved',created_at:iso(teraz-120*DOBA)},
    {id:nowy(),name:'Propozycja bez zgody',date:'2027-06-01',distance_km:5,status:'pending',created_at:iso(teraz-5*DOBA)})
  dodaj('race_signups',{id:nowy(),race_id:bieg,athlete_id:uid(O.ala),created_at:iso(teraz-30*DOBA)},{id:nowy(),race_id:dawny,athlete_id:uid(O.bartek),created_at:iso(teraz-100*DOBA)},
    {id:nowy(),race_id:bieg,athlete_id:uid(O.bartek),created_at:iso(teraz-20*DOBA)})
  dodaj('wyniki_zgloszone',{id:nowy(),athlete_id:uid(O.bartek),nazwa_imprezy:'Dycha Jesienna',data:'2026-10-11',dystans_km:10,czas_s:2710,race_id:dawny,zrodlo:'zawodnik',stan:'zgloszony',oficjalny_czas_s:2714,created_at:iso(teraz-70*DOBA)},
    {id:nowy(),athlete_id:uid(O.ala),nazwa_imprezy:'Bieg bez kalendarza',data:'2026-09-06',dystans_km:5,czas_s:1290,race_id:null,zrodlo:'zawodnik',stan:'zgloszony',oficjalny_czas_s:null,created_at:iso(teraz-100*DOBA)})

  // Społeczność.
  const znajomosc=(a,b,status,dni)=>dodaj('friendships',{id:nowy(),requester_id:uid(a),addressee_id:uid(b),status,created_at:iso(teraz-dni*DOBA)})
  znajomosc(O.ala,O.bartek,'accepted',100);znajomosc(O.trener,O.ala,'pending',3);znajomosc(O.bartek,O.trener,'rejected',90);znajomosc(O.ala,O.darek,'accepted',95)
  const obserwacja=(a,b)=>dodaj('follows',{id:nowy(),follower_id:uid(a),following_id:uid(b),created_at:iso(teraz-80*DOBA)})
  obserwacja(O.ala,O.trener);obserwacja(O.bartek,O.ala);obserwacja(O.grazyna,O.ala)
  const wpis=(n,tresc,dni,r={})=>{const id=nowy();dodaj('wpisy',{id,athlete_id:uid(n),tresc,created_at:iso(teraz-dni*DOBA),...r});return id}
  const w1=wpis(O.ala,'Pierwsza dycha poniżej 45 minut! 🎉 "Dziękuję" & <3',12),w2=wpis(O.bartek,'Kto biega w sobotę?',9)
  wpis(O.grazyna,'Ukryty przez moderację',8,{ukryty_at:iso(teraz-7*DOBA)});wpis(O.darek,'Wpis usuniętego konta',50);wpis(O.celina,'Wpis z profilu prywatnego',4)
  wpis(O.trener,'Ze zdjęciem',6,{zdjecie_sciezka:uid(O.trener)+'/'+uid(77)+'.jpg',zdjecie_status:'zatwierdzone'})
  const komentarz=(wpis_id,n,tresc,dni,r={})=>dodaj('wpisy_komentarze',{id:nowy(),wpis_id,athlete_id:uid(n),tresc,created_at:iso(teraz-dni*DOBA),...r})
  komentarz(w1,O.bartek,'Brawo!',11);komentarz(w1,O.trener,'Zasłużone 💪',11);komentarz(w2,O.ala,'Ja!',8);komentarz(w2,O.darek,'Komentarz usuniętego konta',8);komentarz(w1,O.grazyna,'Ukryty',10,{ukryty_at:iso(teraz-9*DOBA)})
  const brawo=(kto,komu,klucz,dni)=>dodaj('spolecznosc_brawa',{id:++licznik,kto:uid(kto),komu:uid(komu),klucz,utworzono:iso(teraz-dni*DOBA)})
  brawo(O.bartek,O.ala,'p:'+w1,11);brawo(O.trener,O.ala,'p:'+w1,10);brawo(O.bartek,O.ala,'t:'+biegiAli[39].id,3)
  dodaj('duels',{id:nowy(),challenger_id:uid(O.ala),opponent_id:uid(O.bartek),type:'km',status:'finished',duration_days:7,start_at:iso(teraz-60*DOBA),end_at:iso(teraz-53*DOBA),challenger_score:31.2,opponent_score:25,winner_id:uid(O.ala),created_at:iso(teraz-61*DOBA)},
    {id:nowy(),challenger_id:uid(O.bartek),opponent_id:uid(O.trener),type:'count',status:'accepted',duration_days:14,start_at:iso(teraz-3*DOBA),end_at:iso(teraz+11*DOBA),created_at:iso(teraz-4*DOBA)})
  dodaj('messages',{id:nowy(),athlete_id:uid(O.ala),sender:'coach',body:'Jutro odpocznij.',sent_at:iso(teraz-15*DOBA)},{id:nowy(),athlete_id:uid(O.ala),sender:'athlete',body:'Dobrze, dzięki!',sent_at:iso(teraz-15*DOBA+H)})
  dodaj('peer_messages',{id:nowy(),from_id:uid(O.ala),to_id:uid(O.bartek),body:'Biegniemy?',sent_at:iso(teraz-14*DOBA)},{id:nowy(),from_id:uid(O.darek),to_id:uid(O.ala),body:'Od usuniętego konta',sent_at:iso(teraz-90*DOBA)})
  dodaj('log_comments',{id:nowy(),log_id:biegiAli[3].id,athlete_id:uid(O.bartek),body:'Mocno!',created_at:iso(teraz-180*DOBA)})
  dodaj('log_reactions',{log_id:biegiAli[3].id,athlete_id:uid(O.bartek),reaction_type:'fire'})

  // Akcje: zakończona i trwająca, bieg z wynikami, dziecko bez konta.
  const mik=uid(900001),dla=uid(900002),bieg1=uid(900003)
  dodaj('akcje',{id:mik,slug:'mikolajki',nazwa:'Bieg Mikołajkowy',start:'2026-12-01',koniec:'2026-12-07',cel_km:500,cap_km_doba:100,wystartowala_at:'2026-12-01T00:00:00Z',testowa:false,stawka_gr_filip:0},
    {id:dla,slug:'dla-fabianka',nazwa:'Dla Fabianka',start:'2026-11-10',koniec:null,cel_km:5000,cap_km_doba:100,wystartowala_at:'2026-11-10T00:00:00Z',testowa:false,imie_zbiorki:TAJNE,url_zbiorki:'https://'+TAJNE+'.example.org'},
    {id:nowy(),slug:'proba-akcji',nazwa:'Próba techniczna',start:'2026-11-01',koniec:'2026-11-02',cel_km:1,cap_km_doba:100,wystartowala_at:'2026-11-01T00:00:00Z',testowa:true})
  dodaj('akcja_progi',{akcja_id:dla,prog_km:100,przekroczony_at:iso(teraz-30*DOBA)},{akcja_id:mik,prog_km:50,przekroczony_at:'2026-12-03T10:00:00Z'})
  dodaj('akcja_startujacy',...[O.ala,O.bartek,O.trener,O.darek].map(n=>({akcja_id:dla,athlete_id:uid(n)})))
  dodaj('akcja_sponsorzy',{akcja_id:dla,athlete_id:uid(O.ala),stawka_gr:25})
  dodaj('akcja_biegi',{id:bieg1,akcja_slug:'mikolajki',slug:'wirtualny-bieg-mikolajkowy',nazwa:'Wirtualny Bieg Mikołajkowy',dzien_od:'2026-12-05',dzien_do:'2026-12-06',wynik_do:'2026-12-08',dystanse_km:[5,10],status:'zakonczony',koniec_at:'2026-12-09T20:00:00Z'})
  const uczestnik=(n,numer,r)=>dodaj('akcja_bieg_uczestnicy',{id:nowy(),bieg_id:bieg1,konto_id:uid(n),rodzaj:'ja',numer,imie:'Imię',utworzono:'2026-12-02T10:00:00Z',...r})
  uczestnik(O.ala,1,{dystans_km:10,wynik_s:2790,wynik_dystans_km:10.02,weryfikacja:'potwierdzony',ukonczony_at:'2026-12-05T09:00:00Z'});uczestnik(O.bartek,2,{dystans_km:5});uczestnik(O.trener,4,{dystans_km:5,wycofany_at:'2026-12-03T09:00:00Z'});uczestnik(O.ala,3,{rodzaj:'dziecko',imie:TAJNE,dystans_km:5})

  // Dane, które zostają w starej bazie. Gdyby którekolwiek trafiło do paczki, test to zobaczy.
  for(const [t,d] of Object.entries(TABELE))if(!d.kolumny)dodaj(t,{id:nowy(),tresc:TAJNE})
  return D
}

// Ograniczenia, na które trafi zapis przy powrocie. Dosłownie z migracji, a test sprawdza, że nadal tam są.
export const OGRANICZENIA=Object.freeze([
  ['20261250_wpisy_dane_i_bezpieczenstwo.sql','wpisy',"check (char_length(btrim(tresc, E' \\t\\r\\n')) between 1 and 280 and tresc = btrim(tresc, E' \\t\\r\\n'))"],
  ['20261250_wpisy_dane_i_bezpieczenstwo.sql','blokady','check (blokujacy_id <> zablokowany_id)'],
  ['20261253_wpisy_komentarze.sql','wpisy_komentarze',"check (char_length(btrim(tresc, ' ')) between 1 and 280 and tresc = btrim(tresc, ' '))"],
  ['20261236_spolecznosc_brawa.sql','spolecznosc_brawa','check (char_length(klucz) between 3 and 80)'],
  ['20261236_spolecznosc_brawa.sql','spolecznosc_brawa','unique (kto, klucz)'],
  ['20261236_spolecznosc_brawa.sql','spolecznosc_brawa','check (kto <> komu)'],
  ['20260814_limit_dystansu.sql','training_logs','check (distance_km is null or (distance_km >= 0 and distance_km <= 500))'],
  ['20260817_trainings_plan_source.sql','trainings',"check (plan_source is null or plan_source in ('coach', 'generator'))"],
  ['20261274_plan_prosby.sql','trainings',"check (status is null or status in ('planned', 'done', 'missed', 'excused'))"]
])
const cudzyslow=s=>"'"+s.replaceAll("'","''")+"'"
export function schemat(){
  const sql=['create schema auth;','create schema one_proba; create table one_proba.syntetyczna(od timestamptz default now());']
  for(const [t,d] of Object.entries(TABELE)){
    const nazwa=t.includes('.')?t:'public.'+t
    if(!d.kolumny){sql.push(`create table ${nazwa}(id uuid,tresc text);`);continue}
    const kolumny=[...d.kolumny,...Object.keys(d.pomijane)]
    sql.push(`create table ${nazwa}(${kolumny.map(k=>`"${k}" ${typ(t,k)}`).join(',')},primary key (${d.klucz.join()}));`)
  }
  for(const [,t,warunek] of OGRANICZENIA)sql.push(`alter table public.${t} add ${warunek};`)
  for(const w of WIDOKI)sql.push(`create view public.${w} as select 1 as jeden;`)
  for(const f of ['is_run_type','forma_czas_s','suma_biegowa','akcja_typ_liczy','akcja_km_okna'])sql.push(readFileSync(new URL('../../supabase/schema/funkcje/'+f+'.sql',import.meta.url),'utf8').trim()+';')
  return sql.join('\n')
}
export function wypelnij(pg,dane){
  for(const [t,w] of Object.entries(dane)){
    const nazwa=t.includes('.')?t:'public.'+t,k=[...new Set(w.flatMap(Object.keys))].map(x=>'"'+x+'"').join()
    for(let i=0;i<w.length;i+=2000)pg.zapytaj(`insert into ${nazwa}(${k}) overriding system value select ${k} from json_populate_recordset(null::${nazwa},${cudzyslow(JSON.stringify(w.slice(i,i+2000)))});`)
  }
}
// Licznik kolumny z własną numeracją zostaje za ostatnim wpisanym numerem, tak jak w działającej bazie.
export const LICZNIKI="select setval(pg_get_serial_sequence('public.spolecznosc_brawa','id'),coalesce(max(id),0)+1,false) from public.spolecznosc_brawa;"
export function staraBaza(opcje){
  const pg=postgres()
  try{
    pg.zapytaj(schemat())
    const dane=daneProbne(opcje)
    wypelnij(pg,dane)
    pg.zapytaj(LICZNIKI+'\n')
    return {...pg,dane}
  }catch(e){pg.zamknij();throw e}
}
