import '../bramka-mutacji.mjs'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {przebieg,usterka} from '../genesis/przebieg.mjs'
import {samWzorce} from '../wzorce-usterek.mjs'

// Mutacje zgód na dane o zdrowiu: decyzja osoby, bramka przed zapisem, widok trenera, usuwanie po cofnięciu, kopie zapasowe i wersje tekstu.
// Element: plik, wzorzec, zamiana, plik testów uruchamiany najpierw. Mutacja przeżywa dopiero po wszystkich.
// node one/convergence/mutacje-zgod.mjs [od-do]
const Z='convergence-zdrowie.test.mjs',P='privacy-odbior.test.mjs',O='zgody-osoby.test.mjs',K='hosting-zdrowie.test.mjs',J='genesis-jednostkowe.test.mjs',T='genesis-trwalosc.test.mjs',R='convergence-regulamin.test.mjs',H='hosting-gospodarz.test.mjs',G='wspolne-granice.test.mjs'
// C: wzorce cyklu zgody idą najpierw przez same próby cyklu (odbiór 15 i reprodukcje), W: plik reprodukcji, DLUGI: limit przebiegu pliku.
const C='cykl-zgody',D='dziennik-jedzenia.test.mjs',W='zakres-ponowny.test.mjs',DLUGI=900000
const gen='../genesis/genesis.mjs',zda='../genesis/zdarzenia.mjs',kopie='../hosting/kopie.mjs'
const lista=[
  // Genesis: kto decyduje, o czym i w jakiej kolejności.
  [gen,"        regula(stanZgody(autor,kategoria).wersja!==wersja,409,'Ta zgoda już obowiązuje')\n","",J],
  [gen,"        regula(!db.prepare('SELECT 1 FROM g_zdrowie_cofniecia WHERE konto=? AND kategoria=? AND wyczyszczone IS NULL').get(autor,kategoria),409,'Usuwanie poprzednich danych jeszcze trwa')\n","",Z],
  [gen,".n<LIMIT_COFNIEC,429",".n<=LIMIT_COFNIEC,429",J],
  [gen,"        wymagaj(autor!==SYSTEM,403)\n        wymagaj(ZGODY_OSOBY.includes(kategoria)&&Object.keys(q).length===2)","        wymagaj(ZGODY_OSOBY.includes(kategoria)&&Object.keys(q).length===2)",J],
  [gen,"ZGODY_OSOBY.includes(kategoria)&&Object.keys(q).length===2","ZGODY_OSOBY.includes(kategoria)",J],
  [gen,"regula(autor===SYSTEM?powod!=='decyzja-osoby':autor===konto&&powod==='decyzja-osoby',403,'Zgodę cofa sama osoba')","void 0",J],
  [gen,"regula(powod==='odtworzenie-kopii'||stanZgody(konto,kategoria).stan!=='cofnieta',409,'Zgoda jest już cofnięta')","void 0",J],
  [gen,"powod==='odtworzenie-kopii'||stanZgody(konto,kategoria)","stanZgody(konto,kategoria)",K],
  [gen,"if(z?.stan==='udzielona')emituj('zgoda.cofnieta',r.org,konto,{odbiorca:r.trener,zakres:kategoria","if(false)emituj('zgoda.cofnieta',r.org,konto,{odbiorca:r.trener,zakres:kategoria",J],
  // Dwie mutacje zamykania stron trenerów po cofnięciu zgody o zdrowiu (rewizja trenerów w zdarzeniu zdrowie.cofnieta) zostały stąd zdjęte
  // 24.12.2026. Odkąd zakres w Genesis jest warunkiem wglądu trenera, trener widzi dane o zdrowiu tylko z zakresem, a cofnięcie zgody
  // cofa też ten zakres i samo zamyka jego strony. Linia w genesis.mjs zostaje jako drugi zamek, ale żadna próba nie odróżni jej braku.
  [gen,"c.wyczyszczone IS NULL OR c.mapa<? AND z.stan='cofnieta'","c.wyczyszczone IS NULL AND c.nr<>?",J],
  [gen,"OR c.mapa<? AND z.stan='cofnieta'","OR c.mapa<?",J],
  [gen,"c.konto NOT IN (SELECT konto FROM g_usuniecia) AND ","",K],
  [gen,"          regula(!ZDROWIE.includes(zakres)||api.zdrowie(autor)[zakres].stan!=='cofnieta',409,'Tych danych One nie przechowuje, więc trener ich nie zobaczy')\n","",J],
  [gen,"        regula(c&&!(c.mapa>=mapa),409,'To cofnięcie nie czeka na wyczyszczenie')\n","",J],
  [gen,"        zdrowie:s.zdrowie.all(konto).map(d=>({...d})),\n","",Z],
  [zda,"['dokument.przyjety','zdrowie.udzielona'].includes(z.typ)||z.autor===z.podmiot","['dokument.przyjety'].includes(z.typ)||z.autor===z.podmiot",T],
  [zda,"!['konto.wyczyszczone','zdrowie.wyczyszczone'].includes(z.typ)","z.typ!=='konto.wyczyszczone'",T],
  // Bramka: co dane polecenie niesie i czy wolno je przyjąć.
  ['zdrowie.mjs',"z.stan==='udzielona'&&z.wersja===tekst.kategorie[kategoria].wersja","z.stan==='udzielona'",Z],
  ['zdrowie.mjs',"!tekst||obowiazuje(","obowiazuje(",Z],
  ['zdrowie.mjs',"z[k].stan==='udzielona'&&!obowiazuje(z[k],k)?'do-potwierdzenia':z[k].stan","z[k].stan",Z],
  ['zdrowie.mjs',"      wymagaj(!kategoria||wazna(konto,kategoria),428,'Brak zgody na dane o zdrowiu: '+kategoria)\n","",Z],
  ['zdrowie.mjs',"q.lapy=bezTetna(q.lapy)","void 0",Z],
  ['zdrowie.mjs',"typ==='importFit'&&!wazna(konto,'tetno')&&","typ==='importFit'&&",Z],
  ['zdrowie.mjs',"  ocenaBiegu:q=>q?.feel===null&&q.comment===''?null:'odczucia'","  ocenaBiegu:q=>q?.feel===null?null:'odczucia'",Z],
  ['zdrowie.mjs',"  ocenaBiegu:q=>q?.feel===null&&q.comment===''?null:'odczucia'","  ocenaBiegu:()=>'odczucia'",Z],
  ['zdrowie.mjs',"  ocenaSerii:()=>'odczucia',\n","",Z],
  ['zdrowie.mjs',"  generator:q=>q?.bol===null?null:'odczucia'","  generator:q=>null",Z],
  ['zdrowie.mjs',"  posilek:()=>'zywienie',\n","",Z],
  ['zdrowie.mjs',"  porcja:()=>'zywienie',\n","",Z],
  ['zdrowie.mjs',"q&&!Object.keys(q).length?null:'zywienie'","null",Z],
  ['zdrowie.mjs',"q&&!Object.keys(q).length?null:'zywienie'","'zywienie'",Z],
  // Wejście i widok trenera: dwie osobne decyzje.
  ['tozsamosc.mjs',"&&(!ZDROWIE.includes(zakres)||zdrowie.wazna(cel,zakres))","",Z],
  ['tozsamosc.mjs',".filter(z=>!ZDROWIE.includes(x)||zdrowie.wazna(z,x))","",Z],
  ['tozsamosc.mjs',"wymagaj(!Array.isArray(q.zakresy)||q.zakresy.every(z=>!ZDROWIE.includes(z)||zdrowie.wazna(konto,z)),428,'Najpierw zgoda na przechowywanie tych danych')","void 0",Z],
  ['tozsamosc.mjs',"'polecenie','udzielZdrowie'].includes(q.typ),428","'polecenie'].includes(q.typ),428",Z],
  ['tozsamosc.mjs',"'polecenie','udzielZdrowie'].includes(q.typ),428","'polecenie','udzielZdrowie','cofnijZdrowie'].includes(q.typ),428",Z],
  ['tozsamosc.mjs',"        wymagaj(q.wersja===dokumenty.zdrowie.kategorie[q.kategoria].wersja,409,'Tekst zgody zmienił się w międzyczasie')\n","",Z],
  ['tozsamosc.mjs',"wymagaj(zdrowie.wlaczone&&ZDROWIE.includes(q.kategoria)&&zdrowie.dostepna(q.kategoria),404)","wymagaj(zdrowie.wlaczone,404)",Z],
  // Rodzaj danych bez zatwierdzonego rozdziału jest zamknięty na każdej drodze.
  ['tozsamosc.mjs',"wymagaj(zdrowie.wlaczone&&ZDROWIE.includes(q.kategoria)&&zdrowie.dostepna(q.kategoria),404)","wymagaj(zdrowie.wlaczone&&ZDROWIE.includes(q.kategoria),404)",O],
  ['zdrowie.mjs',"const obowiazuje=(z,kategoria)=>dostepna(kategoria)&&z.stan==='udzielona'","const obowiazuje=(z,kategoria)=>z.stan==='udzielona'",O],
  ['zdrowie.mjs',"const dostepna=kategoria=>!tekst||!!tekst.kategorie[kategoria]","const dostepna=kategoria=>true",O],
  ['zgody-ai.mjs',"const dostepna=zgoda=>!!tekst?.zgody[zgoda]","const dostepna=zgoda=>true",O],
  ['zgody-ai.mjs',"dostepna(zgoda)&&z.stan==='udzielona'&&z.wersja===tekst.zgody[zgoda].wersja","dostepna(zgoda)&&z.stan==='udzielona'",O],
  ['zgody-ai.mjs',"      wymagaj(wersja===tekst.zgody[zgoda].wersja,409,'Tekst zgody zmienił się w międzyczasie')\n","",O],
  ['zgody-ai.mjs',"!!zgoda&&!g.usuniete(konto)&&obowiazuje","!!zgoda&&obowiazuje",O],
  ['tozsamosc.mjs',"if(u?.rola==='zawodnik')return zdrowie.przepusc(u.konto,typ,q)","if(u?.rola==='zawodnik')return",Z],
  ['tozsamosc.mjs',".map(n=>[n,ma(s,cel,n)])",".map(n=>[n,n==='odczucia'||ma(s,cel,n)])",Z],
  // Zakresy trenera są pamiętane tylko do następnego zdarzenia w Genesis. Cofnięta zgoda działa od razu.
  ['tozsamosc.mjs',"    if(n!==przyGlowie){zakresow=new Map();przyGlowie=n}\n","",Z],
  // Zakres w Genesis jest warunkiem: sama zgoda na przechowywanie odczuć nie otwiera ich trenerowi.
  ['tozsamosc.mjs',".map(n=>[n,ma(s,cel,n)])",".map(n=>[n,n==='odczucia'?zdrowie.wazna(cel,n):ma(s,cel,n)])",P],
  ['tozsamosc.mjs',"    if(!Z_PYTANIEM.has(typ))return w\n","    if(!zdrowie.wlaczone||!Z_PYTANIEM.has(typ))return w\n",G],
  ['../rozmowa-treningu.mjs',"wynik.odczucia=!z.ukryte","wynik.odczucia=true",G],
  ['tozsamosc.mjs',"wgladTrenera:Object.fromEntries(ZDROWIE.filter(zdrowie.dostepna).map(n=>[n,z[n]===true]))","wgladTrenera:Object.fromEntries(ZDROWIE.filter(zdrowie.dostepna).map(n=>[n,true]))",P],
  ['tozsamosc.mjs',"saDane:!!osobowe?.saDaneOZdrowiu(konto,kategoria)","saDane:false",Z],
  ['tozsamosc.mjs',"return {...w,...(zdrowie.wlaczone?{zdrowie:zdrowie.zgody(k.konto)}:{}),...(jest?","return {...w,...(jest?",Z],
  ['tozsamosc.mjs',"    if(k.rola!=='zawodnik')return w\n","    return w\n",Z],
  ['../historia-serii.mjs',"trener&&(ukryte||!mozna(w)","trener&&(!mozna(w)",Z],
  ['../pomiar-biegu.mjs',"(prawa.odczucia===false||dawna)&&w.ocena?","dawna&&w.ocena?",Z],
  ['../pomiar-biegu.mjs',"!!zaZgoda&&bezA===bezB","bezA===bezB",Z],
  ['../pomiar-biegu.mjs',"&&[jak(a),jak(b)].includes(bezA)","",Z],
  // Usuwanie po cofnięciu: całe, tylko tego rodzaju i nie do przywrócenia.
  ['dane-osobowe.mjs',"    try{zarejestruj(wpisCofniecia({konto,kategoria,nr}))}catch(e){blad=e}\n","",K],
  ['dane-osobowe.mjs',"    wyczyscZdrowie(pliki,konto,kategoria)\n    if(blad)throw blad\n","    wyczyscZdrowie(pliki,konto,kategoria)\n",Z],
  ['dane-osobowe.mjs',"      if(zmiany)db.exec('VACUUM')\n","",Z],
  ['dane-osobowe.mjs',"...cofniecia().map(c=>[wpisCofniecia(c),()=>wyczyscJedno(c)])","",Z],
  ['dane-osobowe.mjs',".length+cofniecia().length",".length",Z],
  ['dane-osobowe.mjs',"gotoweZdrowie:(konto,kategoria)=>!cofniecia().some(","gotoweZdrowie:(konto,kategoria)=>true||!cofniecia().some(",Z],
  ['mapa-danych.mjs',"AND NOT EXISTS(SELECT 1 FROM sygnaly_biegu n JOIN oceny_biegu o","AND 1=1 OR konto=:k AND NOT EXISTS(SELECT 1 FROM sygnaly_biegu n JOIN oceny_biegu o",Z],
  ['mapa-danych.mjs',"konto=:k AND NOT EXISTS(SELECT 1 FROM uwagi_biegu u WHERE u.znacznik=sygnaly_biegu.odpowiedz AND u.konto=sygnaly_biegu.konto)","0",Z],
  ['mapa-danych.mjs',",popraw:()=>({feel:'',comment:''})","",Z],
  ['mapa-danych.mjs',"    {tabela:'oceny_serii',gdzie:'konto=:k'},\n","",Z],
  ['mapa-danych.mjs',"rodzaj IN ('posilek','porcja','etykieta')","rodzaj IN ('posilek','etykieta')",Z],
  ['mapa-danych.mjs',",{tabela:'prywatna_kuchnia',gdzie:'konto=:k'}","",Z],
  ['mapa-danych.mjs',",popraw:bezTetnaWPliku","",Z],
  // Notatki z BiegaMy.run: nie wychodzą ze starej bazy, a wczytane wcześniejszym wydaniem znikają razem z odczuciami.
  ['mapa-danych.mjs',"coalesce(json_extract(dane,'$.komentarz'),json_extract(dane,'$.trener')) IS NOT NULL","json_extract(dane,'$.komentarz') IS NOT NULL",Z],
  ['mapa-danych.mjs',",popraw:bezNotatki}","}",Z],
  ['mapa-danych.mjs',"'komentarz','trener'))})","'komentarz'))})",Z],
  // Kopie zapasowe.
  [kopie,"if(!zaleglosci(plikiW(k.katalog),usuniete,KOPIA)){","if(!duchy(plikiW(k.katalog).genesis,usuniete).length){",K],
  [kopie,"    if(zaleglosci(plikiW(katalog),usuniete,KOPIA)){","    if(duchy(plikiW(katalog).genesis,usuniete).length){",K],
  [kopie,"zaleglosci(pliki,usuniete,{naStart:true})?","duchy(pliki.genesis,usuniete).length?",K],
  // Tekst: każda zgoda ma własną wersję, a nieczytelny plik zatrzymuje start.
  ['dokumenty.mjs',"wersja:skrot(wspolna.trim()+'\\n'+r.trim())","wersja:skrot(r.trim())",Z],
  ['dokumenty.mjs',"wersja:skrot(wspolna.trim()+'\\n'+r.trim())","wersja:skrot(tekst)",Z],
  ['dokumenty.mjs',"&&/^Zgadzam się/.test(oswiadczenie??'')","",Z],
  ['dokumenty.mjs',"  wymagaj(PODSTAWOWE.every(k=>kategorie[k]),503,'Brakuje zgody na któryś rodzaj danych o zdrowiu')\n","",Z],
  ['dokumenty.mjs',"!kategorie[kategoria]&&","",Z],
  // Cykl życia zakresu zdrowotnego (Operation Genesis, Consent Lifecycle): ponowne nadanie zakresu nie odsłania danych sprzed cofnięcia,
  // nowy trener nie dziedziczy danych z czasu poprzedniego. Jedna reguła w Genesis (most-one), stosowana w każdym miejscu odczytu.
  ['../genesis/most-one.mjs',"return [z,o?.stan!=='udzielona'?0:o.wersja>1?o.czas:o.czas-.5]","return [z,0]",C],
  ['../genesis/most-one.mjs',"o.wersja>1?o.czas:o.czas-.5]","o.wersja>1?o.czas:0]",C],
  ['../genesis/most-one.mjs',"o.wersja>1?o.czas:o.czas-.5]","o.czas-.5]",C],
  // Bez wzorca na filtr „decyzje wobec bieżącego trenera”: Genesis cofa zgody przy zakończeniu relacji, więc u jednego trenera na osobę
  // jego brak niczego nie zmienia (mutacja przeżyła cały zestaw 24.12.2026). Filtr zostaje jako drugi zamek.
  ['../platforma.mjs',"    return z?.[zakres]??0","    return 0",C],
  ['../platforma.mjs',"            a.okresy=na.okresy\n            a.poczatki=na.poczatki\n","            a.okresy=na.okresy\n",C],
  ['../bol.mjs',"const w=dlaTrenera(k.org,q.cel,dla,od(p,s,q.cel)).find(","const w=dlaTrenera(k.org,q.cel,dla,-1).find(",C],
  ['tozsamosc.mjs',"const {okresy,poczatki,okresZgody,...reszta}=a","const {okresy,okresZgody,...reszta}=a",C],
  ['../bol.mjs',".filter(([w])=>w.dla===dla&&w.zapisano>od).map(",".filter(([w])=>w.dla===dla).map(",C],
  ['../bol.mjs',"historia:h.filter(v=>v.dla===dla&&v.zapisano>od).map(","historia:h.filter(v=>v.dla===dla).map(",C],
  ['../bol.mjs',"pokazane=w=>dla!==null&&w.dla===dla&&w.zapisano>od(p,s,k.konto)","pokazane=w=>dla!==null&&w.dla===dla",C],
  ['../rozmowa-treningu.mjs',"widoczna=!!z.odbiorca&&n?.dla===z.odbiorca&&n.czas>z.odOdczuc","widoczna=!!z.odbiorca&&n?.dla===z.odbiorca",C],
  ['../pomiar-biegu.mjs',"||trener&&!(wiersz.czas>odTetna))w.tetno=null",")w.tetno=null",C],
  ['../pomiar-biegu.mjs',"!(wiersz.czas>odTetna)","!(wiersz.czas>0)",C],
  ['../pomiar-biegu.mjs',"(prawa.odczucia===false||dawna)&&w.ocena?","prawa.odczucia===false&&w.ocena?",C],
  ['../dziennik-jedzenia.mjs',"dzienZOpisem(k.org,konto,d,!t,od)","dzienZOpisem(k.org,konto,d,!t)",C],
  ['../klub.mjs',"!odKiedy||w.zapisano>odKiedy","!odKiedy||w.zapisano>=odKiedy",D],
  ['../klub.mjs',"!odKiedy||w.zapisano>odKiedy","!odKiedy||w.zapisano===null||w.zapisano>odKiedy",D],
  ['../klub.mjs',"typ==='posilek'||typ==='porcja'?Date.now():null","typ==='posilek'?Date.now():null",D],
  ['../dziennik-jedzenia.mjs',"UPDATE zdarzenia SET rodzaj=?,wartosc=?,tresc=? WHERE nr=?","UPDATE zdarzenia SET rodzaj=?,wartosc=?,tresc=?,zapisano=unixepoch()*1000 WHERE nr=?",D],
  ['../dziennik-jedzenia.mjs',"filter(d=>d.data>dzienZgody)","filter(d=>d.data>=dzienZgody)",D],
  ['../zespol-trenera.mjs',"p.poczatekZakresu?.(s,a.id,'odczucia')??0,p.poczatekZakresu?.(s,a.id,'bol')??0,","",C],
]
samWzorce(lista.map(([plik,z])=>[new URL(plik,import.meta.url),z]))
const testy=[Z,K,J,T,R,H,P,G],adresTestu=n=>fileURLToPath(new URL('../'+n,import.meta.url))
const [od,po]=/^\d+-\d+$/.test(process.argv[2]??'')?process.argv[2].split('-').map(Number):[1,Infinity],wybrane=lista.slice(od-1,po===Infinity?undefined:po)
for(const n of testy){const w=await przebieg([adresTestu(n)],{limit:DLUGI,test:240000});if(!w.czysty)throw Error('Test nie przechodzi na kodzie bez mutacji: '+n+' '+JSON.stringify(w.powod))}
let przezyly=0
for(const [i,[plik,z,na,najpierw]] of wybrane.entries()){
  const adres=new URL(plik,import.meta.url),oryginal=readFileSync(adres,'utf8')
  if(oryginal.split(z).length!==2)throw Error('Wzorzec mutacji niejednoznaczny: '+plik+' '+z.slice(0,60))
  // Próby odbioru prywatności trwają dłużej niż domyślny limit przebiegu. Wzorce cyklu zgody idą najpierw przez same próby cyklu (C),
  // czyli sekundy zamiast minut, a dopiero potem przez cały zestaw.
  const uruchom=n=>n===C?()=>przebieg([adresTestu(P),adresTestu(W)],{limit:DLUGI,test:240000,wzor:'odbiór 15|ponowny zakres'}):()=>przebieg([adresTestu(n)],{limit:DLUGI,test:240000})
  const w=await usterka(adres,oryginal,oryginal.replace(z,()=>na),[najpierw,...testy.filter(x=>x!==najpierw)].map(uruchom))
  if(!w.wykryta)przezyly++
  console.log(od+i,w.opis,plik,z.slice(0,80).replace(/\n/g,' '))
}
console.log(przezyly?'Niewykryte mutacje: '+przezyly:'Wykryto wszystkie '+wybrane.length+(wybrane.length<lista.length?' z wybranych (całość: '+lista.length+')':''))
process.exitCode=przezyly?1:0
