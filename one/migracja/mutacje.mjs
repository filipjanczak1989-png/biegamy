import '../bramka-mutacji.mjs'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {przebieg,usterka} from '../genesis/przebieg.mjs'
import {samWzorce} from '../wzorce-usterek.mjs'

// Mutacje narzędzi przejścia. Testy muszą wykryć każdą. Czwarty element to plik testów uruchamiany najpierw,
// mutacja przeżywa dopiero po wszystkich. Wymaga Postgresa i programu caddy: node one/migracja/mutacje.mjs [od-do]
const Z='migracja-zrodlo.test.mjs',O='migracja-one.test.mjs',P='migracja-powrot.test.mjs',C='migracja-polecenie.test.mjs',X='migracja-przejscie.test.mjs',K='migracja-zamek.test.mjs',N='convergence-logowanie.test.mjs',L='migracja-licznik.test.mjs',Q='migracja-obrazy.test.mjs',W='rc3-wspolne.test.mjs'
const lista=[
  // Paczka: zamek, komplet tabel i kolumn, nienaruszone pliki, odtworzenie.
  ['paczka.mjs',"s.syntetyczna===true||MIGRACJA_DOZWOLONA","true",K],
  ['paczka.mjs',"wymagaj(!s.roznice.length,409,","wymagaj(true,409,",Z],
  ['paczka.mjs',"||skrot(readFileSync(p))!==o.sha256","",Z],
  ['paczka.mjs',"if(m.mapa!==WERSJA_MAPY_ZRODLA)","if(false)",Z],
  ['paczka.mjs',"if(Object.keys(m.tabele).sort().join()!==[...WYCHODZACE].sort().join())","if(false)",Z],
  ['paczka.mjs'," overriding system value","",Z],
  ['paczka.mjs',"Object.values(s.liczby).every(n=>Number(n)===0)","true",Z],
  ['paczka.mjs',"setval(s,n+1,false)","setval(s,1,false)",Z],
  // Notatki po treningach to dane o zdrowiu: zostają w starej bazie, a rozliczenie pilnuje, żeby nie było ich w One.
  ['rozliczenie.mjs',"        sprawdz(!r.dane.komentarz&&!r.dane.trener,'notatka po treningu w One',l.id)\n","",O],
  ['rozliczenie.mjs',"sprawdz(!r.dane.komentarz&&!r.dane.trener,","sprawdz(!r.dane.komentarz,",O],
  // Przekład: kto przechodzi, co jest powtórzeniem i co nie nadaje się do dziennika.
  ['przeklad.mjs',"u.banned_until==='infinity'||(ms(u.banned_until)??0)>Date.UTC(3000,0,1)","false",O],
  ['przeklad.mjs',"else if(poLogowaniu.has(a.user_id))l='drugi-profil'","",O],
  ['przeklad.mjs',"t&&o.trener===t.ath&&p.status==='przyjeta'","t&&o.trener===t.ath",O],
  ['przeklad.mjs',"      if(numery.has(x.l.external_id))dubel.set(","      if(false)dubel.set(",O],
  ['przeklad.mjs',"zeStravy(l)&&strava==='historia'?'ze-stravy':","",O],
  ['przeklad.mjs',"utc===null||utc>teraz?'przyszlosc'","utc===null?'przyszlosc'",O],
  ['przeklad.mjs',"naKm<90||naKm>3600","false",O],
  ['przeklad.mjs',"if(wlasne.has(l.id)){","if(false){",P],
  // Wczytanie: usunięci nie wracają, druga osoba rekordu, pierwszeństwo zmian w One, prywatność i moderacja.
  ['wczytaj.mjs',"paczka.manifest.syntetyczna!==true&&!MIGRACJA_DOZWOLONA","false",O],
  ['wczytaj.mjs',"if(byla&&(!powiazane||powiazane!==rezerwacja)){usuniete.push(o.ath);continue}","",O],
  ['wczytaj.mjs',"o.trener&&!o.zgoda?'czeka':'gotowe'","'gotowe'",O],
  ['wczytaj.mjs',"if(o.zgoda)rekordy.push","if(true)rekordy.push",O],
  ['wczytaj.mjs',"    if(x.inny&&!konta.has(x.inny))continue\n","",O],
  ['wczytaj.mjs',"dawny.dostawca==='intervals'&&zegarekWOne","false",P],
  ['../terminy.mjs',"obecna?.decyzja==='zapis'&&!!dawna&&trescDawnej(obecna)===trescDawnej(dawna)?obecna:null","obecna",P],
  ['../terminy.mjs',"w.metry??null,w.minuty??null,w.odcinki??null,w.opis??''])\n  const nietknieta","w.metry??null,w.minuty??null,w.odcinki??null])\n  const nietknieta",P],
  ['wczytaj.mjs',"nazwa:o.imie,widok:o.widok","nazwa:o.imie,widok:'publiczny'",O],
  ['wczytaj.mjs',"widok:x.widok,...(x.ukryty?{ukryty:true}:{})","widok:x.widok",O],
  ['wczytaj.mjs',"grupaLosu(l.los)==='decyzja'||","",O],
  ['wczytaj.mjs',"WHERE excluded.czas<czas OR nr<0 AND nr<>excluded.nr","WHERE 0",O],
  ['wczytaj.mjs',"syntetyczne:paczka.manifest.syntetyczna===true","syntetyczne:'tak'",O],
  // Powrót: nic węższego nie staje się publiczne, nic nie wchodzi dwa razy, cudza zmiana wygrywa.
  ['biegi.mjs',"      if(!x.aktywny)continue\n","",P],
  ['biegi.mjs',"dostawca==='intervals'?poNumerze.get(ath+'\\n'+id):undefined","undefined",P],
  ['powrot.mjs',"w.widok!=='publiczny'||","",P],
  ['powrot.mjs',"||o.a.is_public!==true){","){",P],
  ['powrot.mjs',"widok&&widok!=='publiczny'&&o.a.is_public===true","false",P],
  ['powrot.mjs',"&&(wazna.get(m.konto+'\\n'+m.id)??'ważna')==='ważna'","",P],
  ['powrot.mjs',"zapiszSql(nowe,zmiany.filter(z=>z.zgodne),","zapiszSql(nowe,zmiany,",P],
  ['powrot.mjs',"    raport.zostajeWOne=resztaModulow(czytaj,org,osoba,dziennikWizyt(bazy.serie))\n","    raport.zostajeWOne={}\n",P],
  ['powrot.mjs',"tabela==='zdarzenia'||ROZLICZONE[baza].includes(tabela)||","tabela==='zdarzenia'||",P],
  ['powrot.mjs',"dawny&&dawny!==obecny&&o.a.coach_id===dawny.sub","false",P],
  // Historia w One: tylko ta osoba, jedna decyzja, bez pól wewnętrznych.
  ['../convergence/dawne.mjs',"    wymagaj(k.rola==='zawodnik',403)\n","",O],
  ['../convergence/dawne.mjs',"    if(q.trener)p.wykonaj(sesja,'zgoda',{tak:true})\n","    p.wykonaj(sesja,'zgoda',{tak:true})\n",O],
  ['../convergence/dawne.mjs',"    wymagaj(sql.osoba.get(k.org,k.konto).stan==='czeka',409)\n","",O],
  ['../convergence/dawne.mjs',"dane:{bieg,aktywnosc,kalendarz,start,...dane}","dane:{aktywnosc,kalendarz,start,...dane}",O],
  // Stary adres: oba tryby, następca service workera, samoczynny powrót, DNS.
  ['../hosting/przejscie/strona.mjs',"redir @dawne / 302","redir @dawne / 301",X],
  ['../hosting/przejscie/strona.mjs',"@brak status 403 404","@brak status 404",X],
  ['../hosting/przejscie/sw.js',"setTimeout(()=>self.skipWaiting(),3000);","",X],
  ['../hosting/przejscie/sw.js',"&&!ZOSTAJE.includes(n)","",X],
  ['../hosting/przejscie/strona.mjs',"if(t.match(po)?.length!==1)throw","if(false)throw",X],
  ['../hosting/przejscie/strona.mjs',"if(!/^[\\w./:-]+$/.test(s[k]??''))throw","if(false)throw",X],
  ['../hosting/vps/obsluga.mjs',"if(await trybStrony(s,adres)===oczekiwany)return null","return null",X],
  ['../hosting/vps/obsluga.mjs',"  await postaw(przed)\n","",X],
  ['../hosting/vps/obsluga.mjs',"if(teraz.length&&!obce.length)return","if(teraz.length)return",X],
  ['../hosting/vps/obsluga.mjs',"  if(pierwszyRaz)await czekajNaDomene(s.domena,d,pisz)\n","",X],
  ['../hosting/vps/obsluga.mjs',"www=obok.length?obok.every(a=>d.moje.includes(a)):s.www===true","www=true",X],
  ['../hosting/vps/obsluga.mjs',"obok.length?obok.every(a=>d.moje.includes(a)):s.www===true","obok.length>0&&obok.every(a=>d.moje.includes(a))",X],
  ['../hosting/vps/obsluga.mjs',"  if(powod===null||pierwszyRaz)zapisz(STRONA","  if(powod===null)zapisz(STRONA",X],
  ['../hosting/vps/obsluga.mjs',"  if(pierwszyRaz&&tryb!=='stara')throw Error('Najpierw: biegamy-one strona stara')\n","",X],
  ['../hosting/vps/obsluga.mjs',"    adresZegarka(tryb==='one'?s.domena:json(join(gdzie('beta').etc,'konfiguracja.json')).domena,system)\n","",X],
  ['../hosting/vps/obsluga.mjs',"  if(!z||z.powrot===powrot)return\n","  if(!z)return\n",X],
  // Jeden trening w obu aplikacjach: numery. Resztę zasady, licznik i pytania do zawodnika sprawdza mutacje-kilometrow.mjs.
  ['biegi.mjs',"dostawca==='biegamy'?id:","",L],
  ['biegi.mjs',"zmiana(wersje.some(v=>v!==x&&(","zmiana(true||wersje.some(v=>v!==x&&(",L],
  ['biegi.mjs',"AND stan='inna' AND brak IS NULL","AND stan='inna'",L],
  ['biegi.mjs',"  for(const k of [...osoby.keys()])if(!wOrg.has(k))osoby.delete(k)\n","",P],
  ['przeklad.mjs',"wOne.has(l.id)?'juz-w-one':","",L],
  // Licznik akcji: tylko trwająca akcja, jej okno i to, co ona liczy.
  ['licznik.mjs',"t.nowe.filter(x=>x.distance_km>0&&liczySie(x.training_type,x.logged_at))","t.nowe.filter(x=>x.distance_km>0)",L],
  ['licznik.mjs',"dzien>=String(a.start)&&","",L],
  ['licznik.mjs',"a.testowa!==true&&","",L],
  ['licznik.mjs',"if(trwa.length!==1)","if(!trwa.length)",L],
  ['licznik.mjs',"zmiany.filter(z=>z.zgodne),{teraz,paczka}","zmiany,{teraz,paczka}",L],
  ['polecenie.mjs',"podobne.length||reka.ile||nadwyzka?''","podobne.length?''",C],
  ['polecenie.mjs',"return tekst+nadwyzka+spacery+'\\nNie ma czego","return tekst+'\\nNie ma czego",C],
  // Rower, siła i reszta: do dziennika, raz, bez nadpisywania zmian z One i bez zgadywania powtórzeń.
  ['przeklad.mjs',"!isRunType(l.training_type)?inna?'aktywnosc':'nie-bieg':","!isRunType(l.training_type)?'nie-bieg':",Z],
  ['przeklad.mjs',"klucz:zNumerem?l.external_id:'stara/'+l.id,rodzaj:inna","klucz:'stara/'+l.id,rodzaj:inna",O],
  ['przeklad.mjs',"metry:AKTYWNOSCI[inna].metry&&metry>0&&metry<=1000000?metry:null","metry:metry||null",O],
  ['wczytaj.mjs',"else dane={...dane,aktywnosc:{...dane.aktywnosc,dawna}}","else stan='aktywnosc'",O],
  ['../dziennik-aktywnosci.mjs',"        if(!ten&&zReki.has(w.dzien+w.rodzaj)){wynik.podobne++;zanotuj(trening,'aktywnosc-podobna');continue}\n","",O],
  ['../dziennik-aktywnosci.mjs',"&&dawna&&tresc(ten)===tresc(dawna)&&","&&",O],
  ['../dziennik-aktywnosci.mjs',"1,ten?ten.odbiorca:w.prywatny?null:odbiorca,Date.now())\n        wynik","1,null,Date.now())\n        wynik",O],
  ['../dziennik-aktywnosci.mjs',"stan='aktywnosc-podobna' AND json_extract(dane,'$.aktywnosc.klucz')=?\").run(k.org,k.konto,w.id)","stan='aktywnosc-podobna' AND 0=?\").run(k.org,k.konto,w.id)",O],
  ['../convergence/dawne.mjs',"['dziennik','aktywnosc'].includes(stan)","stan==='dziennik'",O],
  ['powrot.mjs',"AND (a.aktywna=0 OR json_array(","AND (1 OR json_array(",P],
  ['rozliczenie.mjs',"'nie-bieg':!isRunType(l.training_type)&&!liczySie","'nie-bieg':!isRunType(l.training_type)",O],
  ['rozliczenie.mjs',"          uzyteInne.add(klucz)\n","",O],
  // Plan ze starej aplikacji: słowa i liczby trenera w kalendarzu, a bez miary nic na siłę.
  ['plan-dawny.mjs',"['interwaly','Interwały'],","",Z],
  ['plan-dawny.mjs',"n==='regeneracja'&&!metry?undefined:BIEG.get(n)","BIEG.get(n)",Z],
  ['plan-dawny.mjs',"bieg&&Z_NAZWA.includes(n)&&nazwa","false",Z],
  ['plan-dawny.mjs',"  if(!wolny&&!minuty&&!(bieg&&metry))return {powod:'bez-miary'}\n","",Z],
  ['plan-dawny.mjs',"czysty(t.description),(!odcinki||nazwyMowiaWiecej(t.steps))&&rozpiska(t.steps)]","czysty(t.description)]",O],
  // Kroki dawnego treningu jako odcinki One.
  ['plan-dawny.mjs',"    if(metry?suma.metry===metry:suma.metry===null&&suma.sekundy===sekundy)return lista","    return lista",Z],
  ['plan-dawny.mjs',"suma.metry===null&&suma.sekundy===sekundy","suma.metry===null",Z],
  ['plan-dawny.mjs',"for(const zOstatnia of [true,false])","for(const zOstatnia of [true])",Z],
  ['plan-dawny.mjs',"for(const zOstatnia of [true,false])","for(const zOstatnia of [false])",Z],
  ['plan-dawny.mjs',"zOstatnia&&pauza.kind==='recovery'?","zOstatnia?",Z],
  ['plan-dawny.mjs',"pauza.target.type!=='none'||","",Z],
  ['plan-dawny.mjs',"!['none','pace','hr_zone'].includes(t.type)","false",Z],
  ['plan-dawny.mjs',"(!odcinki||nazwyMowiaWiecej(t.steps))&&rozpiska(t.steps)","!odcinki&&rozpiska(t.steps)",Z],
  ['plan-dawny.mjs',"(!odcinki||nazwyMowiaWiecej(t.steps))&&rozpiska(t.steps)","rozpiska(t.steps)",Z],
  ['plan-dawny.mjs',"bieg&&metry&&minuty&&'Czas: '+minuty+' min',","",Z],
  ['plan-dawny.mjs',"krotki(t.pace)&&'Tempo: '+krotki(t.pace),","",Z],
  ['plan-dawny.mjs',"+RESZTA,ogon]",",ogon]",Z],
  ['plan-dawny.mjs',".replace(/[\\ud800-\\udbff]$/,'')","",Z],
  ['plan-dawny.mjs',"wlasna&&inna==='Mobilność'?'Joga i mobilność':inna","inna",Z],
  ['plan-dawny.mjs',"return czesci.includes(null)?null:","return ",Z],
  ['przeklad.mjs',"wolne.length<l.length?wolne:wolne.slice(1)","wolne.slice(1)",O],
  ['przeklad.mjs',"wlasna=!nasz&&(autor===o||!t.coach_id&&t.plan_source!=='coach')","wlasna=!nasz",O],
  ['przeklad.mjs',"&&(nasz||wlasna)?jednostkaPlanu","&&nasz?jednostkaPlanu",O],
  ['wczytaj.mjs',"    if(byl)odwolany(byl)\n","",O],
  ['wczytaj.mjs',"if(byl||r.stan==='plan-czeka')skasowany","if(byl)skasowany",O],
  ['wczytaj.mjs',"x.dane.powod&&odwolany(byl)","false",O],
  ['wczytaj.mjs',"cisza.set(trener,!kalendarz.nieprzeczytane(kluczPlanu(trener)))","cisza.set(trener,true)",O],
  ['wczytaj.mjs',"if(cisza.get(trener))przeczytany.run(","if(false)przeczytany.run(",O],
  ['../terminy.mjs',".filter(x=>x.id===id||!wDrodze.has(x.id))","",O],
  ['../terminy.mjs',"samotna(lista[a].jednostka)-samotna(lista[b].jednostka)||a-b","a-b",O],
  ['../terminy.mjs',"          if(id!==null&&samotna(dawna))zDawnych.odwolaj(klucz,id,dawna,czas)\n","",O],
  ['../terminy.mjs',"          if(odbiorca!==undefined)zapiszDopisek.run(...klucz,wersja,null,odbiorca)\n","",O],
  ['../convergence/dawne.mjs',"{odbiorca:terminy.odbiorcaPlanu(p,s,konto)}","{odbiorca:null}",O],
  ['../convergence/dawne.mjs',"    doPlanu({org,konto})\n","",O],
  ['../convergence/dawne.mjs',"dane:{bieg,aktywnosc,kalendarz,start,...dane}","dane:{bieg,aktywnosc,start,...dane}",O],
  // Zapis i cel na przyszłe zawody na liście startów One.
  ['przeklad.mjs',"n&&dzien>=dzis?[","n?[",P],
  ['przeklad.mjs',"data(r?.date??c.date),r,'plan',klucz)","data(r?.date??c.date),r,'zapisany',klucz)",P],
  ['przeklad.mjs',"metry?{stan:'start-czeka'}:{}]","{stan:'start-czeka'}]",P],
  ['wczytaj.mjs',"zostal=nr&&wiersze.some(x=>x.dane.start?.id===nr)","zostal=false",P],
  ['wczytaj.mjs',"'DELETE FROM starty_zawodnika WHERE org=? AND konto=? AND id=? AND wersja=1'","'DELETE FROM starty_zawodnika WHERE org=? AND konto=? AND id=?'",P],
  ['wczytaj.mjs',"(stary.stan!=='skasowany'||x.rodzaj==='plan')","true",P],
  ['wczytaj.mjs',"if(stary?.stan==='start'&&naStart(stary,stary.stan)===dane.start?.id){","if(false){",P],
  ['wczytaj.mjs',"SET nazwa=?,dzien=?,metry=? WHERE org=? AND konto=? AND id=? AND wersja=1","SET nazwa=?,dzien=?,metry=? WHERE org=? AND konto=? AND id=?",P],
  ['../convergence/dawne.mjs',"    doStartow({org,konto})\n","",P],
  ['../convergence/dawne.mjs',"w.id===id||w.zawody===zawody","w.id===id",P],
  ['../convergence/dawne.mjs',"nasze.has(byl.id)&&byl.wersja===1&&byl.stan==='plan'&&stan==='zapisany'","false",P],
  ['../convergence/dawne.mjs',"cel:null,stan,wynik:null,odbiorca}","cel:null,stan,wynik:null,odbiorca:null}",P],
  ['../convergence/dawne.mjs',"stan='historia' AND dzien>=?","stan='historia' AND ?<>''",P],
  ['../convergence/dawne.mjs'," AND json_extract(dane,'$.start.metry') IS NULL","",P],
  ['../samodzielny.mjs',"!l.some(w=>w.id===c.id||","!l.some(w=>",P],
  ['powrot.mjs',"NOT(wersja=1 AND EXISTS(","NOT(0 AND EXISTS(",P],
  ['rozliczenie.mjs',"l.length===1&&rekordy.every(x=>x.stan!=='start-czeka')&&","",O],
  ['rozliczenie.mjs',"l[0].metry===metry(r.distance_km)&&","",O],
  ['rozliczenie.mjs',"l[0].stan===(zapisani.has(para)?'zapisany':'plan')","true",O],
  ['rozliczenie.mjs',"rekordy.every(x=>x.stan==='start-czeka')&&!l.length","true",O],
  ['rozliczenie.mjs',"zgodna(ostatnia,x)||","true||",O],
  ['rozliczenie.mjs',".every(s=>slowa(w.opis).includes(s))",".every(()=>true)",O],
  ['rozliczenie.mjs',"wersje.slice(0,-1).some(w=>tresc(w)===weszla)","true",O],
  ['rozliczenie.mjs',"      miejsca.add(miejsce)\n","",O],
  // Skrót „nikt nie zmienił” (tresc(w)===tresc(byla)) nie ma tu usterki. Bez niego lista zmian jest pusta i ten sam trening pomija warunek
  // „poprzedni plik już to zapisał”, więc wynik jest identyczny.
  ['powrot.mjs',"innyOpis&&byla.opis?.includes(RESZTA)","false",P],
  ['powrot.mjs',"{description:slowa,pace:null,heart_rate:null}","{description:slowa}",P],
  ['powrot.mjs',"Object.assign(pola,{steps:null,steps_version:null})","{}",P],
  ['powrot.mjs',"&&s.status==='planned'&&tresc(","&&tresc(",P],
  ['powrot.mjs',"tresc({...teraz,data:String(s.date).slice(0,10)})===tresc(byla)","true",P],
  ['powrot.mjs',"(w.metry||w.odcinki.length>1||w.odcinki[0].powtorzenia>1)?etapy.opis:null","false?etapy.opis:null",P],
  ['../plan-zawodnika.mjs',"=>({data,typ,metry,minuty,odcinki,opis,wykonano}))","=>({data,typ,metry,minuty,wykonano}))",O],
  // Zdjęcia: zatwierdzone, widoczne, własne i zwykły plik.
  ['obrazy.mjs',"w.zdjecie_status==='zatwierdzone'&&","",Q],
  ['obrazy.mjs',"w.ukryty_at==null&&","",Q],
  ['obrazy.mjs',"osoby.has(w.athlete_id)&&","",Q],
  ['obrazy.mjs',"&&w.zdjecie_sciezka.startsWith(w.athlete_id+'/')","",Q],
  ['obrazy.mjs',"|(constants.O_NOFOLLOW??0)","",Q],
  ['obrazy.mjs',"    if(!b||!jpeg(b)){w.odrzucone++;continue}\n","    if(!b){w.odrzucone++;continue}\n",Q],
  // Trwająca akcja prowadzi do żywego licznika, skończona już nie.
  ['../convergence/dawne.mjs',"dane.od<=dzis&&(!dane.do||dane.do>=dzis)?stronaAkcji(dane.skrot):null","stronaAkcji(dane.skrot)",W],
  ['../convergence/dawne.mjs',"dane.od<=dzis&&(!dane.do||dane.do>=dzis)?stronaAkcji(dane.skrot):null","null",W]
]
samWzorce(lista.map(([plik,z])=>[new URL(plik,import.meta.url),z]))
const testy=[Z,O,P,C,X,K,N,L,Q,W],adresTestu=n=>fileURLToPath(new URL('../'+n,import.meta.url))
const [od,po]=/^\d+-\d+$/.test(process.argv[2]??'')?process.argv[2].split('-').map(Number):[1,Infinity],wybrane=lista.slice(od-1,po===Infinity?undefined:po)
for(const n of testy){const w=await przebieg([adresTestu(n)]);if(!w.czysty)throw Error('Test nie przechodzi na kodzie bez mutacji: '+n+' '+JSON.stringify(w.powod))}
let przezyly=0
for(const [plik,z,na,najpierw] of wybrane){
  const adres=new URL(plik,import.meta.url),oryginal=readFileSync(adres,'utf8')
  if(oryginal.split(z).length!==2)throw Error('Wzorzec mutacji niejednoznaczny: '+plik+' '+z.slice(0,60))
  const w=await usterka(adres,oryginal,oryginal.replace(z,()=>na),[najpierw,...testy.filter(x=>x!==najpierw)].map(n=>()=>przebieg([adresTestu(n)])))
  if(!w.wykryta)przezyly++
  console.log(w.opis,plik,z.slice(0,70).replace(/\n/g,' '))
}
console.log(przezyly?'Niewykryte mutacje: '+przezyly:'Wykryto wszystkie '+wybrane.length+(wybrane.length<lista.length?' z wybranych (całość: '+lista.length+')':''))
process.exitCode=przezyly?1:0
