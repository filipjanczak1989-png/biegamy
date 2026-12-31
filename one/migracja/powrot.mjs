import {DatabaseSync} from 'node:sqlite'
import {plikiW} from '../hosting/kopie.mjs'
import {DO_DECYZJI,PO_AKCJI,km,numerZOne,osobyZOne,treningiZOne,zamknieteAkcje} from './biegi.mjs'
import {dzienW} from './przeklad.mjs'
import {RESZTA,jednostkaPlanu} from './plan-dawny.mjs'
import {rozpisz} from '../odcinki.mjs'
import {MAPA} from '../convergence/mapa-danych.mjs'
import {dziennikWizyt} from '../seria-sqlite.mjs'

// Powrót do BiegaMy.run bez straty tego, co powstało w One. Czyta bazy One i świeżą paczkę starej bazy, a wynikiem jest plik SQL.
// Niczego nie wykonuje. Zasady pliku:
//   dopisuje brakujące rekordy, drugi raz nie dopisze nic
//   poprawia stary rekord tylko wtedy, gdy od przejścia nikt go nie ruszył
//   nigdy niczego nie kasuje i niczego nie pokazuje szerzej niż w One. Resztę wymienia w raporcie do decyzji
//   nie zmienia wyniku zakończonej akcji ani nie dolicza do trwającej treningu, o który zawodnik nie odpowiedział
const TYP_PLANU={'Trening siłowy':'Siłownia','Dzień wolny':'Odpoczynek','Rower':'Rower','Mobilność':'Mobilność','Regeneracja':'Regeneracja','Spokojny bieg':'Spokojny','Długi bieg':'Wybieganie','Bieg ciągły':'Tempo','Progresja':'Progresja','Interwały':'Interwały',
  'Spacer':'Spacer','Pływanie':'Pływanie','Joga i mobilność':'Joga','Narty':'Narty','Ergometr':'Ergometr','Orbitrek':'Orbitrek','Inna aktywność':'Zastępczy'}
const iso=ms=>new Date(ms).toISOString()
// Numery biegów i planów, które powrót mógł dopisać do starej bazy. Ponowne przejście rozpoznaje je i nie wczytuje drugi raz.
export function numeryPowrotu(db,org){
  const jest=t=>db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t)
  return new Set([...(jest('przyjete_importy')?db.prepare('SELECT DISTINCT konto,dostawca,id FROM przyjete_importy WHERE org=?').all(org).map(r=>numerZOne('bieg',org,r.konto,r.dostawca,r.id)):[]),
    ...(jest('plan_biegow')?db.prepare('SELECT DISTINCT konto,trener,id FROM plan_biegow WHERE org=?').all(org).map(r=>numerZOne('plan',org,r.konto,r.trener,r.id)):[])])
}

export function powrot({paczka,katalog,org='biegamy',godziny=null,zegar=Date.now}){
  const d=paczka.dane,teraz=zegar(),pliki=plikiW(katalog),bazy=Object.fromEntries(['genesis','klub','heritage','serie'].map(n=>[n,new DatabaseSync(pliki[n],{readOnly:true,timeout:5000})]))
  const czytaj=(n,sql,...a)=>bazy[n].prepare(sql).all(...a),hv=t=>czytaj('heritage','SELECT rodzic,dane FROM hv_'+t+' WHERE org=? ORDER BY nr',org).map(r=>({...JSON.parse(r.dane),rodzic:r.rodzic}))
  const nowe={training_logs:[],trainings:[],wpisy:[],wpisy_komentarze:[],spolecznosc_brawa:[],friendships:[],follows:[],blokady:[],achievements:[]},zmiany=[]
  const raport={dopisane:{},poprawione:0,doDecyzji:{ukryteBiegi:[],podobneBiegi:[],innaSuma:[],zakonczonaAkcja:[],odwolanePlany:[],skroconePlany:[],wezszyWidok:0,zdjeciaWpisow:0,pojedynki:0,szerszyProfil:[],usunieteWOne:[],bezProfilu:0,cofnieteZgody:[]}}
  const dec=raport.doDecyzji
  try{
    const {osoby:osoba,usuniete,bezProfilu}=osobyZOne({d,czytaj,org})
    Object.assign(dec,{usunieteWOne:usuniete,bezProfilu})

    // Treningi. Niepewne też wracają, bo zgubionego treningu nie zauważy nikt, ale do odpowiedzi zawodnika nie liczą się do akcji.
    const t=treningiZOne({d,czytaj,osoby:osoba,org,teraz,godziny}),zamkniete=zamknieteAkcje(d,dzienW(teraz)),poAkcji=x=>x.distance_km>0&&zamkniete(x.logged_at).length>0,sa=new Set(d.training_logs.map(l=>l.id))
    nowe.training_logs=[...t.nowe.map(x=>poAkcji(x)?{...x,external_type:PO_AKCJI}:x),...t.podobne.filter(x=>!sa.has(x.id)).map(x=>({...x,external_type:DO_DECYZJI}))]
    zmiany.push(...t.zmiany.filter(z=>!zamkniete(z.kiedy).length),...t.czasy)
    Object.assign(dec,{ukryteBiegi:t.ukryte,podobneBiegi:t.podobne.map(x=>x.id),innaSuma:t.innaSuma,innyRodzajBiegu:t.innyRodzaj,zakonczonaAkcja:[...t.nowe.filter(poAkcji),...t.zmiany.filter(z=>zamkniete(z.kiedy).length)].map(x=>x.id)})

    // Plany od trenera i własne. Dawny rekord poznajemy po miejscu w kalendarzu i treści, z którą wszedł, a zmianę w One po każdej innej treści.
    const szczegoly=new Map(czytaj('klub','SELECT konto,trener,wersja,plan FROM odcinki_biegu WHERE org=?',org)
      .map(x=>[JSON.stringify([x.konto,x.trener,x.wersja]),JSON.parse(x.plan)]))
    const plany=new Map(),miara=w=>JSON.stringify([w.metry||null,w.minuty??null,w.odcinki??null]),tresc=w=>JSON.stringify([w.data,w.typ,w.opis??''])+miara(w)
    for(const r of czytaj('klub','SELECT konto,trener,id,wersja,data,typ,metry,decyzja,czas FROM plan_biegow WHERE org=? ORDER BY wersja',org)){
      const x=szczegoly.get(JSON.stringify([r.konto,r.trener,r.wersja])),k=r.konto+'\n'+r.trener+'\n'+r.id
      plany.set(k,[...(plany.get(k)??[]),{...r,...(Array.isArray(x)?{odcinki:x}:x)}])
    }
    const planZrodlo=new Map(),stareP=new Map(d.trainings.map(t=>[t.id,t])),poNumerze=new Map()
    for(const [k,[{konto,id}]] of plany)poNumerze.set(konto+'\n'+id,[...(poNumerze.get(konto+'\n'+id)??[]),k])
    for(const r of czytaj('klub',"SELECT konto,id,stan,dane FROM dawne WHERE org=? AND rodzaj='plan' AND (stan LIKE 'kalendarz/%' OR stan LIKE 'wlasny/%')",org)){
      const {kalendarz:weszla}=JSON.parse(r.dane),[miejsce,nr]=r.stan.split('/')
      for(const k of poNumerze.get(r.konto+'\n'+nr)??[])if((plany.get(k)[0].trener===r.konto)===(miejsce==='wlasny')&&plany.get(k).some(w=>tresc(w)===tresc(weszla)))planZrodlo.set(k,{id:r.id,weszla})
    }
    for(const [klucz,wersje] of plany){
      const w=wersje.at(-1),{konto,trener,id}=w,o=osoba.get(konto),t=osoba.get(trener),z=planZrodlo.get(klucz),s=z&&stareP.get(z.id),etapy=w.odcinki?rozpisz(w.odcinki):null
      if(!o||!t)continue
      // Bieg na czas i trening bez biegania mają w starej aplikacji minuty. Odcinki zna w tej postaci tylko One, więc wracają słowami.
      const dystans=w.metry?km(w.metry):null,minuty=w.minuty??(etapy&&!w.metry?Math.round(etapy.sekundy/60):null),typ=TYP_PLANU[w.typ]??'Interwały'
      const slowa=[TYP_PLANU[w.typ]?null:w.typ,w.opis,etapy&&(w.metry||w.odcinki.length>1||w.odcinki[0].powtorzenia>1)?etapy.opis:null].filter(Boolean).join(' · ')||null
      if(s){
        const byla=z.weszla,innyOpis=(w.opis??'')!==(byla.opis??'')||JSON.stringify(w.odcinki??null)!==JSON.stringify(byla.odcinki??null),innaMiara=miara(w)!==miara(byla)
        if(w.decyzja==='odwołano'){dec.odwolanePlany.push(z.id);continue}
        if(tresc(w)===tresc(byla))continue
        // Opis, który wszedł do One skrócony, nie zastąpi pełnego.
        if(innyOpis&&byla.opis?.includes(RESZTA)){dec.skroconePlany.push(z.id);continue}
        // Wracają tylko pola, które ktoś zmienił. Tempo i tętno stoją w One w opisie, więc z nowym opisem dawne pola przestają być prawdą, tak samo jak dawne kroki.
        const pola={...(w.data!==byla.data?{date:w.data}:{}),...(w.typ!==byla.typ?{type:typ}:{}),
          ...(!innaMiara?{}:w.metry?{distance_km:dystans,...(byla.metry?{}:{duration_min:null})}:{duration_min:minuty,...(byla.metry?{distance_km:null}:{})}),
          ...(innyOpis?{description:slowa,pace:null,heart_rate:null}:{})}
        const teraz=jednostkaPlanu(s,{wlasna:konto===trener}).jednostka,gdy=Object.fromEntries(Object.keys(pola).map(k=>[k,s[k]??null]))
        // Poprzedni plik już to zapisał.
        if(Object.entries(pola).every(([k,v])=>v===null||gdy[k]===null?v===gdy[k]:typeof v==='number'?v===Number(gdy[k]):k==='date'?v===String(gdy[k]).slice(0,10):v===gdy[k]))continue
        if(s.steps&&(innyOpis||innaMiara))Object.assign(pola,{steps:null,steps_version:null})
        zmiany.push({tabela:'trainings',id:z.id,pola,gdy,zgodne:!!teraz&&s.status==='planned'&&tresc({...teraz,data:String(s.date).slice(0,10)})===tresc(byla)})
        continue
      }
      const numer=numerZOne('plan',org,konto,trener,id)
      if(w.decyzja==='odwołano'||stareP.has(numer))continue
      nowe.trainings.push({id:numer,athlete_id:o.ath,coach_id:trener===konto?null:t.sub,date:w.data,type:typ,distance_km:dystans,duration_min:minuty,status:'planned',plan_source:trener===konto?null:'coach',description:slowa,created_at:iso(w.czas>1e11?w.czas:teraz)})
    }

    // Społeczność. Stara aplikacja zna tylko wpisy widoczne dla wszystkich, więc węższe zostają w One.
    const starePosty=new Map(d.wpisy.map(w=>[w.id,w.athlete_id])),posty=new Map(starePosty),zdjecia=new Set(bazy.heritage.prepare("SELECT 1 FROM sqlite_master WHERE name='hv_media'").get()?czytaj('heritage',"SELECT wpis FROM hv_media WHERE org=? AND stan<>'usuniete'",org).map(r=>r.wpis):[])
    for(const w of hv('wpisy')){
      const o=osoba.get(w.autor)
      if(!o||starePosty.has(w.id))continue
      if(w.rodzaj!=='tekst'||w.widok!=='publiczny'||o.a.is_public!==true){dec.wezszyWidok++;continue}
      if(zdjecia.has(w.id))dec.zdjeciaWpisow++
      posty.set(w.id,o.ath)
      nowe.wpisy.push({id:w.id,athlete_id:o.ath,tresc:w.tresc,created_at:iso(w.kiedy),ukryty_at:w.ukryty?iso(teraz):null})
    }
    const stareKomentarze=new Set(d.wpisy_komentarze.map(k=>k.id))
    for(const k of hv('komentarze')){
      const o=osoba.get(k.autor)
      if(o&&!stareKomentarze.has(k.id)&&posty.has(k.rodzic))nowe.wpisy_komentarze.push({id:k.id,wpis_id:k.rodzic,athlete_id:o.ath,tresc:k.tresc,created_at:iso(k.kiedy),ukryty_at:k.ukryty?iso(teraz):null})
    }
    const stareBrawa=new Set(d.spolecznosc_brawa.map(b=>b.kto+'\n'+b.klucz))
    for(const r of czytaj('heritage','SELECT wpis,kto,kiedy FROM hv_reakcje WHERE org=?',org)){
      const o=osoba.get(r.kto),autor=posty.get(r.wpis)
      if(o&&autor&&autor!==o.ath&&!stareBrawa.has(o.ath+'\np:'+r.wpis))nowe.spolecznosc_brawa.push({kto:o.ath,komu:autor,klucz:'p:'+r.wpis,utworzono:iso(r.kiedy)})
    }
    const para=(a,b)=>[a,b].sort().join('\n'),znajomi=new Map(d.friendships.map(f=>[para(f.requester_id,f.addressee_id),f])),obserwuja=new Set(d.follows.map(f=>f.follower_id+'\n'+f.following_id)),blokady=new Set(d.blokady.map(b=>b.blokujacy_id+'\n'+b.zablokowany_id))
    for(const r of hv('relacje')){
      const [a,b]=[osoba.get(r.od),osoba.get(r.do)]
      if(!a||!b)continue
      if(r.typ==='blok'&&!blokady.has(a.ath+'\n'+b.ath))nowe.blokady.push({blokujacy_id:a.ath,zablokowany_id:b.ath,created_at:iso(r.kiedy)})
      if(r.typ==='obserwuj'&&!obserwuja.has(a.ath+'\n'+b.ath))nowe.follows.push({id:r.id,follower_id:a.ath,following_id:b.ath,created_at:iso(r.kiedy)})
      if(!['znajomi','zapros'].includes(r.typ))continue
      const s=znajomi.get(para(a.ath,b.ath)),status=r.typ==='znajomi'?'accepted':'pending'
      if(!s)nowe.friendships.push({id:r.id,requester_id:a.ath,addressee_id:b.ath,status,created_at:iso(r.kiedy)})
      else if(status==='accepted'&&s.status==='pending')zmiany.push({tabela:'friendships',id:s.id,pola:{status},gdy:{status:'pending'},zgodne:true})
    }
    const staraOdznaka=new Set(d.achievements.map(a=>a.athlete_id+'\n'+a.badge_id)),wazna=new Map(czytaj('heritage','SELECT konto,id,stan FROM heritage_decyzje WHERE org=? ORDER BY nr',org).map(r=>[r.konto+'\n'+r.id,r.stan]))
    for(const m of czytaj('heritage','SELECT konto,id,czas FROM heritage_medale WHERE org=? AND nr>=0 ORDER BY czas,konto,id',org)){
      const o=osoba.get(m.konto)
      if(o&&!staraOdznaka.has(o.ath+'\n'+m.id)&&(wazna.get(m.konto+'\n'+m.id)??'ważna')==='ważna')nowe.achievements.push({id:numerZOne('odznaka',org,m.konto,m.id),athlete_id:o.ath,badge_id:m.id,earned_at:iso(m.czas)})
    }
    const starePojedynki=new Set(d.duels.map(p=>p.id))
    dec.pojedynki=hv('pojedynki').filter(p=>!starePojedynki.has(p.id)).length
    Object.assign(dec,tylkoWOne(czytaj,org,osoba))
    raport.zostajeWOne=resztaModulow(czytaj,org,osoba,dziennikWizyt(bazy.serie))

    // Prywatność idzie za osobą: ukryty profil i zakończona współpraca z trenerem obowiązują także po powrocie.
    const ludzie=new Map(hv('osoby').map(o=>[o.id,o.widok])),trenerPrzejscia=new Map(czytaj('klub','SELECT konto,trener FROM dawne_osoby WHERE org=?',org).map(r=>[r.konto,r.trener]))
    const relacje=new Map(czytaj('genesis',"SELECT zawodnik,trener FROM g_relacje WHERE org=? AND stan='aktywna'",org).map(r=>[r.zawodnik,r.trener]))
    const zgody=new Map(czytaj('genesis','SELECT zawodnik,odbiorca,zakres,stan FROM g_zgody WHERE org=? ORDER BY wersja',org).map(r=>[[r.zawodnik,r.odbiorca,r.zakres].join('\n'),r.stan]))
    for(const [konto,o] of osoba){
      const widok=ludzie.get(konto)
      if(widok&&widok!=='publiczny'&&o.a.is_public===true)zmiany.push({tabela:'athletes',id:o.ath,pola:{is_public:false},gdy:{is_public:true},zgodne:true})
      if(widok==='publiczny'&&o.a.is_public!==true)dec.szerszyProfil.push(o.ath)
      const dawny=osoba.get(trenerPrzejscia.get(konto)),obecny=osoba.get(relacje.get(konto))
      if(dawny&&dawny!==obecny&&o.a.coach_id===dawny.sub)zmiany.push({tabela:'athletes',id:o.ath,pola:{coach_id:obecny?.sub??null},gdy:{coach_id:dawny.sub},zgodne:true})
      if(obecny&&['plan','treningi'].some(z=>zgody.get([konto,relacje.get(konto),z].join('\n'))==='cofnieta'))dec.cofnieteZgody.push(o.ath)
    }
  }finally{for(const b of Object.values(bazy))b.close()}
  raport.dopisane=Object.fromEntries(Object.entries(nowe).map(([t,l])=>[t,l.length]))
  raport.poprawione=zmiany.filter(z=>z.zgodne).length
  raport.doDecyzji.zmienioneWObuMiejscach=zmiany.filter(z=>!z.zgodne).map(({tabela,id})=>({tabela,id}))
  return {sql:zapiszSql(nowe,zmiany.filter(z=>z.zgodne),{teraz,paczka}),raport}
}

// Dziennik One ma więcej, niż umie przyjąć ten plik. Dyrektor ma to zobaczyć przed powrotem, a nie dowiedzieć się od zawodnika.
// Aktywność przyjęta z zegarka wraca razem z zapisem zegarka, więc tu liczą się tylko wpisane ręką. Odczucia i posiłki to dane o zdrowiu, więc jest sama liczba.
function tylkoWOne(czytaj,org,osoba){
  const wiersze=(t,sql)=>czytaj('klub',"SELECT 1 FROM sqlite_master WHERE type='table' AND name=?",t).length?czytaj('klub',sql,org).filter(r=>osoba.has(r.konto)).length:0
  const ostatnia=t=>`FROM ${t} AS a WHERE org=? AND wersja=(SELECT max(wersja) FROM ${t} WHERE org=a.org AND konto=a.konto`
  return {aktywnosciInneNizBieg:wiersze('aktywnosci','SELECT konto '+ostatnia('aktywnosci')+' AND id=a.id) AND aktywna=1 AND zegarek IS NULL'),
    // Rower albo siła, które stara baza ma, a osoba poprawiła je albo wycofała dopiero w One.
    zmienioneAktywnosci:wiersze('aktywnosci',`SELECT a.konto FROM dawne AS d JOIN aktywnosci AS a ON a.org=d.org AND a.konto=d.konto AND a.zegarek=json_extract(d.dane,'$.aktywnosc.klucz')
      WHERE d.org=? AND d.rodzaj='trening' AND d.stan='aktywnosc' AND a.wersja=(SELECT max(wersja) FROM aktywnosci WHERE org=a.org AND konto=a.konto AND id=a.id)
      AND (a.aktywna=0 OR json_array(a.rodzaj,a.dzien,a.czas,a.metry)<>json_array(json_extract(d.dane,'$.aktywnosc.rodzaj'),json_extract(d.dane,'$.aktywnosc.dzien'),json_extract(d.dane,'$.aktywnosc.czas'),json_extract(d.dane,'$.aktywnosc.metry')))`),
    decyzjeOWykonaniuPlanu:wiersze('wykonania_planu',"SELECT konto FROM wykonania_planu WHERE org=? AND stan<>'cofnij'"),
    odczuciaPodTreningami:wiersze('odczucia_treningu','SELECT konto '+ostatnia('odczucia_treningu')+" AND dostawca=a.dostawca AND wpis=a.wpis) AND (feel<>'' OR comment<>'')"),
    odpowiedziPodTreningami:wiersze('odpowiedzi_treningu','SELECT konto FROM odpowiedzi_treningu WHERE org=?'),
    notatkiTrenera:wiersze('notatki_trenera','SELECT konto FROM notatki_trenera WHERE org=?'),
    blokiPlanu:wiersze('bloki_planu','SELECT konto FROM bloki_planu WHERE org=?'),
    szkicePlanow:wiersze('warsztat_trenera','SELECT trener AS konto FROM warsztat_trenera WHERE org=? AND aktywny=1'),
    rekordyWpisane:wiersze('rekordy_osobiste','SELECT konto FROM rekordy_osobiste WHERE org=? AND czas IS NOT NULL'),
    // Start przeniesiony i nieruszony stara baza ma u siebie jako zapis albo cel.
    startyZawodnika:wiersze('starty_zawodnika',`SELECT konto FROM starty_zawodnika s WHERE org=? AND NOT(wersja=1 AND EXISTS(SELECT 1 FROM dawne d
      WHERE d.org=s.org AND d.konto=s.konto AND d.rodzaj IN ('zapis','cel') AND d.stan='start' AND json_extract(d.dane,'$.start.id')=s.id))`),
    wpisyZywienia:wiersze('zdarzenia',"SELECT konto FROM zdarzenia WHERE org=? AND rodzaj IN ('posilek','porcja')"),
    profileSportowe:wiersze('profile_sportowe','SELECT konto FROM profile_sportowe WHERE org=?'),
    zgloszeniaBolu:wiersze('zgloszenia_bolu','SELECT DISTINCT konto,id FROM zgloszenia_bolu WHERE org=?'),
    zaplanowanePosilki:wiersze('jadlospis','SELECT konto FROM jadlospis WHERE org=?')}
}

// Czego ta aplikacja w ogóle nie zna: studio, World, Wiesław, rozmowy zawodników i każdy następny moduł. Mówi o tym mapa danych, a nie czyjaś pamięć:
// każda tabela osoby spoza tej listy trafia do raportu pod swoją etykietą, z liczbą osób, które mają w niej cokolwiek.
// Na liście jest to, co wraca tym plikiem, przyszło ze starej bazy, jest policzone wyżej albo jest tylko śladem technicznym tamtych.
export const ROZLICZONE=Object.freeze({
  klub:`plan_biegow odcinki_biegu dopiski_planu wykonania_planu warsztat_trenera wdrozenia_planu plany_wlasne kopie_planow notatki_trenera bloki_planu rekordy_osobiste starty_zawodnika
    aktywnosci rodzaje_biegow odczucia_treningu odpowiedzi_treningu profile_sportowe zgloszenia_bolu jadlospis partie_fit przyjete_importy decyzje_fit sygnaly_biegu
    intervals_polaczenia intervals_plan intervals_aktywnosci dawne dawne_osoby dawne_pytania`.trim().split(/\s+/),
  heritage:'hv_wpisy hv_komentarze hv_reakcje hv_relacje hv_osoby hv_pojedynki hv_historia hv_media heritage_podstawy heritage_decyzje heritage_oceny heritage_medale heritage_odzyskane heritage_import heritage_sygnaly'.split(' ')
})
function resztaModulow(czytaj,org,osoba,dziennik){
  const zostaje={},ile=(baza,sql,gdzie)=>[...osoba.keys()].filter(konto=>czytaj(baza,sql,{k:konto,...(gdzie?{org}:{})}).length).length
  // Dziennik ma w jednej tabeli to, co wraca, i to, co zostaje.
  const rozmowy=ile('klub',"SELECT 1 FROM zdarzenia WHERE rodzaj='wiadomosc' AND konto=:k AND org=:org LIMIT 1",true)
  if(rozmowy)zostaje['Wiadomości z trenerem']=rozmowy
  for(const [baza,tabele] of Object.entries({klub:MAPA.klub,heritage:MAPA.heritage}))for(const [tabela,{kolumny,kopia}] of Object.entries(tabele)){
    if(!kopia||tabela==='zdarzenia'||ROZLICZONE[baza].includes(tabela)||!czytaj(baza,"SELECT 1 FROM sqlite_master WHERE type='table' AND name=?",tabela).length)continue
    const zOrg=kolumny.split(',').includes('org'),n=ile(baza,`SELECT 1 FROM ${tabela} WHERE (${kopia.gdzie})${zOrg?' AND org=:org':''} LIMIT 1`,zOrg)
    if(n)zostaje[kopia.etykieta]=n
  }
  const wizyty=new Set(dziennik.filter(w=>w.org===org).map(w=>w.klient))
  const uczestnicy=[...osoba.keys()].filter(k=>wizyty.has(k)).length
  if(uczestnicy)zostaje['Wizyty w studiu']=uczestnicy
  return zostaje
}

const cytat=s=>"'"+String(s).replaceAll("'","''")+"'"
const wartosc=v=>v===null?'null':typeof v==='string'?cytat(v):String(v)
const OSOBY={training_logs:['athlete_id'],trainings:['athlete_id'],wpisy:['athlete_id'],wpisy_komentarze:['athlete_id'],spolecznosc_brawa:['kto','komu'],friendships:['requester_id','addressee_id'],follows:['follower_id','following_id'],blokady:['blokujacy_id','zablokowany_id'],achievements:['athlete_id']}
const BRAK={training_logs:"not exists (select 1 from public.training_logs s where s.athlete_id = w.athlete_id and s.external_id = w.external_id)",
  spolecznosc_brawa:'not exists (select 1 from public.spolecznosc_brawa s where s.kto = w.kto and s.klucz = w.klucz)',achievements:'not exists (select 1 from public.achievements s where s.athlete_id = w.athlete_id and s.badge_id = w.badge_id)',
  follows:'not exists (select 1 from public.follows s where s.follower_id = w.follower_id and s.following_id = w.following_id)',
  friendships:'not exists (select 1 from public.friendships s where (s.requester_id, s.addressee_id) in ((w.requester_id, w.addressee_id), (w.addressee_id, w.requester_id)))'}
export function zapiszSql(nowe,zmiany,{teraz,paczka},opis='Powrót do BiegaMy.run: dopisuje do starej bazy to, co powstało w One'){
  // Trening, który doszedł w starej bazie już po zrobieniu paczki, mógłby być tym samym biegiem. Takiej osobie z tych dni niczego nie dopisujemy
  // i rozstrzyga następny plik. Numery nadane przez One mają wersję 8, więc plik nie wstrzymuje sam siebie.
  const swieze=`not exists (select 1 from public.training_logs s where s.athlete_id = w.athlete_id and s.created_at > ${cytat(iso(Date.parse(paczka.manifest.wykonano)-300000))}::timestamptz and substr(s.id::text, 15, 1) <> '8'`+
    " and s.logged_at between w.logged_at - interval '4 days' and w.logged_at + interval '4 days')"
  const linie=['-- '+opis+'. Przygotowane '+iso(teraz)+'.',
    '-- Uruchamia wyłącznie dyrektor, po kopii bazy. Drugie uruchomienie niczego nie zmienia. Wyzwalacze są wyłączone, więc nikt nie dostanie starych powiadomień.',
    '-- Gdy na końcu jest mniej niż miało być, ktoś w tym czasie dopisał trening. Zrób nową paczkę i nowy plik.',
    'begin;',"set local session_replication_role = replica;","set local timezone = 'UTC';"]
  for(const [t,wiersze] of Object.entries(nowe))for(let i=0;i<wiersze.length;i+=500){
    const czesc=wiersze.slice(i,i+500),kolumny=[...new Set(czesc.flatMap(Object.keys))]
    linie.push(`insert into public.${t} (${kolumny.join(', ')}) select ${kolumny.map(k=>'w.'+k).join(', ')} from json_populate_recordset(null::public.${t}, ${cytat(JSON.stringify(czesc))}::json) w`+
      ' where '+[...OSOBY[t].map(k=>`exists (select 1 from public.athletes a where a.id = w.${k})`),...(BRAK[t]?[BRAK[t]]:[]),...(t==='training_logs'?[swieze]:[])].join(' and ')+' on conflict do nothing;')
  }
  for(const z of zmiany)linie.push(`update public.${z.tabela} set ${Object.entries(z.pola).map(([k,v])=>k+' = '+wartosc(v)).join(', ')} where id = ${cytat(z.id)} and ${Object.entries(z.gdy).map(([k,v])=>k+' is not distinct from '+wartosc(v)).join(' and ')};`)
  linie.push('commit;')
  const zId=Object.entries(nowe).filter(([t,l])=>l.length&&l[0].id)
  linie.push(zId.length?zId.map(([t,l])=>`select '${t}' as tabela, count(*) as jest, ${l.length} as mialo_byc from public.${t} where id in (select (x->>'id')::uuid from json_array_elements(${cytat(JSON.stringify(l.map(({id})=>({id}))))}::json) x)`).join('\nunion all ')+';':"select 'nic nowego' as tabela, 0 as jest, 0 as mialo_byc;")
  return linie.join('\n')+'\n'
}
