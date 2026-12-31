// Narzędzia Wiesława. Dwa rodzaje i nic poza nimi:
//  odczyt     woła istniejące polecenie serwera sesją człowieka, który pyta. Wiesław nie ma własnego dostępu do danych, więc każda
//             zgoda, zakres, okres zgody i izolacja organizacji działa tak samo jak na ekranie. Wynik przechodzi przez listę pól.
//  propozycja opisuje jedno polecenie zapisu. Nie wykonuje go. Wykonanie należy do człowieka (propozycje.mjs).
// O tym, którego narzędzia użyć, rozstrzygają reguły silnika i osobowość. Model nigdy nie wybiera narzędzia i żadnego nie dostaje.
import {RODZAJE,sprawdzPreferencje} from './preferencje.mjs'
import {randomBytes} from 'node:crypto'

const tekst=n=>v=>typeof v==='string'&&v.trim().length>0&&v.length<=n&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)
const dzien=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&new Date(v+'T00:00:00Z').toJSON()?.slice(0,10)===v
const godzina=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)
const liczba=(a,b)=>v=>Number.isSafeInteger(v)&&v>=a&&v<=b
const wybierz=(o,pola)=>Object.fromEntries(pola.filter(p=>o?.[p]!==undefined&&o[p]!==null).map(p=>[p,o[p]]))
// Sumy do tempa okresu (RC8-01): same liczby, cały czas i czas w ruchu osobno.
const tempoDoOdczytu=x=>x?{...wybierz(x,['biegow','metry','czas']),wRuchu:wybierz(x.wRuchu,['biegow','metry','czas','sekundy'])}:null
const postojeDoOdczytu=x=>x?wybierz(x,['stan','biegow','sekundy','wRuchu','razem','zPomiarem','bezPomiaru']):null
const lista=(l,pola,ile=20)=>(Array.isArray(l)?l:[]).slice(0,ile).map(o=>wybierz(o,pola))

const zaTydzien=d=>new Date(Date.parse(d+'T12:00:00Z')+7*86400000).toISOString().slice(0,10)
// sam: osoba prowadzi siebie jako trener. Plan zmienia wtedy w roli trenera i Wiesław ma to powiedzieć, zanim cokolwiek zaproponuje.
const planTygodnia=r=>({od:r.od,do:r.do,dzis:r.dzis,...(r.sam===true?{sam:true}:{}),typy:(r.typy??[]).filter(t=>typeof t==='string').slice(0,30),wersje:wybierz(r.wersje,['trener','wlasny']),
  // wykonano: dystans i czas wykonania jednostki, do analiz Pro (etap 9). To liczby z dziennika, nie dane o zdrowiu.
  jednostki:(Array.isArray(r.jednostki)?r.jednostki:[]).slice(0,21).map(j=>({...wybierz(j,['id','wersja','data','typ','metry','minuty','odcinki','opis','stan','autor']),
    ...(j?.wykonanie?.metry>0?{wykonano:wybierz(j.wykonanie,['metry','sekundy'])}:{})}))})

// Odczyty. wynik: to, co zostaje z odpowiedzi serwera. q(c): pytanie do serwera; c niesie dzień (czas warszawski) i ewentualny argument.
// cel:true: trener może zawołać ten odczyt dla jednego swojego zawodnika. Silnik dopisuje wtedy do pytania pole cel, a serwer sprawdza
// relację, zakresy i okres zgody tak samo jak na ekranie trenera. Odczyty zdrowotne nigdy nie mają cel:true.
// zdrowie:true oznacza odczyt danych o zdrowiu (tętno, sen, HRV, posiłki). Serwer oddaje je tylko przy właściwej, aktywnej zgodzie osoby,
// a silnik nie zapisuje w pamięci rozmowy, która z nich korzystała. Odczyty bez tego znacznika nie mają pól zdrowotnych na liście.
export const ODCZYTY=Object.freeze({
  'moj-profil':{role:['zawodnik'],typ:'wlasne',q:()=>({}),wynik:r=>wybierz(r,['nazwa','maTrenera'])},
  'plan-tygodnia':{role:['zawodnik'],cel:true,typ:'tydzienPlanu',q:()=>({}),wynik:planTygodnia},
  // Następny tydzień tym samym poleceniem. Silnik sięga po niego dopiero, gdy pytanie wychodzi poza niedzielę.
  'plan-dalej':{role:['zawodnik'],cel:true,typ:'tydzienPlanu',q:c=>({od:zaTydzien(c.dzis)}),wynik:planTygodnia},
  // Zmiana planu na sucho. Serwer liczy, co się stanie z tą jedną jednostką, i podpisuje dokładnie ten wynik. Niczego nie zapisuje.
  'proba-zmiany':{role:['zawodnik'],cel:true,typ:'podgladZmian',q:c=>c.arg??{},wynik:r=>({podpis:r.podpis,ile:r.ile,powod:r.pominiete?.[0]?.powod??null,
    zmiana:r.zmiany?.[0]?{...wybierz(r.zmiany[0],['id','data','typ','metry','minuty']),przed:r.zmiany[0].przed?wybierz(r.zmiany[0].przed,['data','typ','metry','minuty']):null}:null})},
  // Wcześniejsze tygodnie tym samym poleceniem: arg to liczba tygodni wstecz (1 do 8). Dla porównań z poprzednimi treningami.
  'plan-wstecz':{role:['zawodnik'],cel:true,typ:'tydzienPlanu',q:c=>({od:new Date(Date.parse(c.dzis+'T12:00:00Z')-7*86400000*Math.min(8,Math.max(1,Number(c.arg)||1))).toISOString().slice(0,10)}),wynik:planTygodnia},
  // Jeden kalendarz osoby (kalendarz-osoby.mjs): zapisy na zajęcia i rezerwacje stanowisk z tego tygodnia.
  'moj-kalendarz':{role:['zawodnik','trener'],typ:'mojKalendarz',q:()=>({}),wynik:r=>({dzis:r.dzis,wpisy:lista(r.wpisy,['co','dzien','godzina','nazwa','stan','organizacja'],40)})},
  'ostatnie-treningi':{role:['zawodnik'],cel:true,typ:'treningi',q:()=>({}),wynik:r=>({tydzienOd:r.tydzien?.od??null,bieg:wybierz(r.tydzien?.grupy?.bieg,['ile','metry','czas']),
    // odpowiedzi: ile odpowiedzi trenera stoi pod wpisem. Bez treści, bo to słowa człowieka do człowieka.
    treningi:(Array.isArray(r.wpisy)?r.wpisy:[]).slice(0,10).map(x=>({...wybierz(x,['dzien','grupa','rodzaj','metry','czas','ruch']),...(x?.dostawca==='reczny'?{reczny:true}:{}),...(x?.odpowiedzi?.length?{odpowiedzi:x.odpowiedzi.length}:{})}))})},
  // Dalsze strony dziennika. arg: od którego wpisu. Te same pola co na pierwszej.
  'dziennik-dalej':{role:['zawodnik'],cel:true,typ:'treningi',q:c=>({od:Math.max(0,Number(c.arg)||0)}),wynik:r=>({treningi:lista(r.wpisy,['dzien','grupa','rodzaj','metry','czas','ruch'],10)})},
  // Własne odczucia przy wpisach dziennika: sama ocena. O notatce wiadomo tylko, że jest; jej słów Wiesław nie czyta i nie powtarza.
  'odczucia':{role:['zawodnik'],zdrowie:true,typ:'treningi',q:()=>({}),wynik:r=>({wpisy:(r.wpisy??[]).slice(0,10).map(x=>({...wybierz(x,['dzien','grupa','rodzaj','metry']),
    feel:typeof x.ocena?.feel==='string'?x.ocena.feel:null,...(x.ocena?.comment?{notatka:true}:{})}))})},
  'starty':{role:['zawodnik'],cel:true,typ:'mojeStarty',q:()=>({}),wynik:r=>({dzis:r.dzis,starty:lista(r.starty,['nazwa','dzien','metry','cel','stan','wynik'])})},
  'rekordy':{role:['zawodnik'],cel:true,typ:'analiza',q:()=>({}),wynik:r=>({rekordy:(r.rekordy??[]).flatMap(x=>(x.wyniki??[]).slice(0,1).map(w=>({dystans:x.dystans,...wybierz(w,['czas','dzien'])})))})},
  // Historia rekordów: do pięciu najlepszych wyników na dystans, żeby pokazać rekord na tle wcześniejszego wyniku.
  'rekordy-historia':{role:['zawodnik'],cel:true,typ:'analiza',q:()=>({}),wynik:r=>({rekordy:(r.rekordy??[]).map(x=>({dystans:x.dystans,wyniki:lista(x.wyniki,['czas','dzien'],5)}))})},
  'cel-tygodnia':{role:['zawodnik'],typ:'celTygodnia',q:()=>({}),wynik:r=>wybierz(r,['metry','wersja'])},
  // Inteligencja sportowa (etap 2). Wszystkie liczby policzył już One: forma, obciążenie, sygnały i prognozy pochodzą z polecenia „analiza”,
  // porównanie okresów z „raportOkresu”, odcinki z „pomiary”. Wiesław ich nie przelicza, tylko czyta i zestawia.
  'forma':{role:['zawodnik'],cel:true,typ:'analiza',q:()=>({}),wynik:r=>({dzis:r.dzis,
    forma:{...wybierz(r.forma,['stan','brakow','ostatni','pelnaOd','monotonia_7d']),dzis:r.forma?.dzis?wybierz(r.forma.dzis,['ctl','atl','tsb']):null,dawniej:lista(r.forma?.dawniej,['dzien','ctl','atl','tsb'],2)},
    tygodnie:lista(r.tygodnie,['od','do','trwa','punkty','treningi','dni','metry'],12),
    profil:r.profil?{...wybierz(r.profil,['tygodni','biegow','metryTygodnia','biegiTygodnia','dniTygodnia']),najdluzszy:r.profil.najdluzszy?wybierz(r.profil.najdluzszy,['dzien','metry']):null,
      tempoSpokojne:r.profil.tempoSpokojne?wybierz(r.profil.tempoSpokojne,['biegow','tempo','podstawa']):null}:null,
    // Sygnał „kilka ciężkich treningów” powstaje z odczuć, czyli z danych o zdrowiu. Tutaj go nie ma.
    sygnaly:lista((r.sygnaly??[]).filter(x=>x.rodzaj!=='kilka ciężkich treningów'),['rodzaj','metry','srednia','ostatni','tsb','prog','monotonia'],10),
    prognozy:(r.prognozy??[]).filter(p=>p.od).map(p=>({dystans:p.dystans,od:p.od,do:p.do,zrodlo:wybierz(p.zrodlo,['dystans','czas','dzien'])})),
    wagi:Object.fromEntries(Object.entries(r.wagi??{}).filter(([,v])=>typeof v==='number'))})},
  'okres':{role:['zawodnik'],cel:true,typ:'raportOkresu',q:c=>{const [rodzaj,d]=String(c.arg??'').split('/');return {rodzaj,dzien:dzien(d)&&d<c.dzis?d:c.dzis}},wynik:r=>{
    const czesc=o=>({od:o.od,do:o.do,bieg:wybierz(o.grupy?.bieg,['ile','metry','czas']),plan:wybierz(o.plan,['jednostek','wykonane','czesciowe','niewykonane','brakDanych','przedNami']),
      obciazenie:wybierz(o.obciazenie,['punkty','treningi','dni']),najdluzszy:o.najdluzszy?wybierz(o.najdluzszy,['dzien','metry']):null,tempo:tempoDoOdczytu(o.tempo),postoje:postojeDoOdczytu(o.pomiar?.postoje),ctl:o.forma?.dzis?.ctl??null})
    return {rodzaj:r.rodzaj,trwa:r.trwa,poprzedniPelny:r.poprzedniPelny,okres:czesc(r.okres),poprzedni:czesc(r.poprzedni)}}},
  // Dowolne dni od–do z dziennika (okresy.mjs). Same sumy biegów, plan i najdłuższy bieg.
  'zakres':{role:['zawodnik'],cel:true,typ:'raportOkresu',q:c=>{const [od,koniec]=String(c.arg??'').split('/');return {rodzaj:'zakres',od:dzien(od)&&od<=c.dzis?od:c.dzis,do:dzien(koniec)&&koniec<c.dzis?koniec:c.dzis}},wynik:r=>{
    const czesc=o=>({od:o.od,do:o.do,bieg:wybierz(o.grupy?.bieg,['ile','metry','czas']),plan:wybierz(o.plan,['jednostek','wykonane']),najdluzszy:o.najdluzszy?wybierz(o.najdluzszy,['dzien','metry']):null,tempo:tempoDoOdczytu(o.tempo),postoje:postojeDoOdczytu(o.pomiar?.postoje)})
    return {okres:czesc(r.okres),poprzedni:czesc(r.poprzedni)}}},
  'odcinki':{role:['zawodnik'],cel:true,typ:'pomiary',q:c=>({plan:c.arg}),wynik:r=>({wpisy:lista(r.wpisy,['etap','raz','metry','sekundy','tempo','kadencja','moc','wCelu'],60),
    serie:lista(r.serie,['etap','zapisano','zTempem','wCelu','tempo'],10),bilans:wybierz(r.bilans,['metry','sekundy','tempo','ile','zgodne','przerwy'])})},
  // odczucie: własna ocena biegu (great, good, mid, bad). Bez komentarza: to słowa osoby, których Wiesław nie powtarza.
  'odcinki-tetno':{role:['zawodnik'],zdrowie:true,typ:'pomiary',q:c=>({plan:c.arg}),wynik:r=>({wpisy:lista(r.wpisy,['etap','raz','tetno'],60),odczucie:typeof r.ocena?.feel==='string'?r.ocena.feel:null})},
  'regeneracja':{role:['zawodnik'],zdrowie:true,typ:'regeneracja',q:()=>({}),wynik:r=>({dzis:r.dzis,
    trendy:Object.fromEntries(['sen','hrv','tetno'].map(n=>[n,{tydzien:wybierz(r.trendy?.[n]?.tydzien,['pomiarow','srednia']),wczesniej:wybierz(r.trendy?.[n]?.wczesniej,['pomiarow','srednia'])}]))})},
  'zywienie':{role:['zawodnik'],zdrowie:true,typ:'zywienie',q:c=>({data:dzien(c.arg)&&c.arg<c.dzis?c.arg:c.dzis}),wynik:r=>({dzis:r.dzis,cel:r.cel?.kcal??null,dni:lista(r.tydzien?.dni,['data','kcal','cel','wpisy'],7),
    dzien:{kcal:r.dzien?.kcal??0,...Object.fromEntries(['bialko','tluszcz','wegle'].map((n,i)=>[n,Array.isArray(r.dzien?.makro)?r.dzien.makro[i]:null])),posilki:(r.dzien?.lista??[]).map(x=>r.posilki?.[x.pora]).filter(x=>typeof x==='string')}})},
  // Picie zapisane w dzienniku żywieniowym: dzień, ilość i własny cel. Wpisuje je osoba, One niczego nie wylicza.
  'nawodnienie':{role:['zawodnik'],zdrowie:true,typ:'teczka',q:()=>({rodzaj:'nawodnienie'}),wynik:r=>({dni:(r.wpisy??[]).slice(0,60).map(x=>({dzien:x.id,...wybierz(x,['ml','cel'])}))})},
  // Jadłospis na dziś: pora i nazwa posiłku z planu, który osoba sama ułożyła.
  'jadlospis':{role:['zawodnik'],zdrowie:true,typ:'planPosilkow',q:c=>({od:c.dzis}),wynik:r=>({posilki:(r.dni?.[0]?.lista??[]).slice(0,12).map(x=>({pora:r.posilki?.[x.pora]??'',nazwa:x.nazwa,zjedzony:x.zjedzony===true}))})},
  // Wyniki z World: ostatnie odcinki gry. Metry są wirtualne i Wiesław mówi to za każdym razem.
  'world':{role:['zawodnik'],typ:'historiaGry',q:()=>({}),wynik:r=>({wyniki:lista(r,['metry','punkty','zrodlo'],30)})},
  // Czy coś czeka od trenera. Sama liczba i dzień, bez treści wiadomości.
  'wiadomosci':{role:['zawodnik'],typ:'rozmowy',q:()=>({}),wynik:r=>({nowe:r.trener?.nowe??0,ostatnia:r.trener?.ostatnia?wybierz(r.trener.ostatnia,['dzien','wlasna']):null})},
  // Co trener widzi dzięki zgodom osoby. Same odpowiedzi tak albo nie.
  'wglad':{role:['zawodnik'],typ:'kontekst',q:()=>({}),wynik:r=>Object.fromEntries([['pomiary','tetno'],['samopoczucie','odczucia'],['posilki','zywienie'],['sen','regeneracja'],['dolegliwosci','bol']].map(([nazwa,z])=>[nazwa,r.wgladTrenera?.[z]===true]))},
  'rok':{role:['zawodnik'],cel:true,typ:'statystykiStartow',q:()=>({}),wynik:r=>({rok:r.bieganie?.rok,pierwszy:r.bieganie?.pierwszy??null,teraz:wybierz(r.bieganie?.teraz,['biegow','metry','czas']),
    poprzednio:r.bieganie?.poprzednio?wybierz(r.bieganie.poprzednio,['biegow','metry','czas']):null})},
  // Teczka osoby: sprzęt, wyjazdy, plan startu i trening siłowy. Serwer oddaje trenerowi tylko wpisy z okresu jego obecnej zgody.
  'sprzet':{role:['zawodnik'],cel:true,typ:'teczka',q:()=>({rodzaj:'sprzet'}),wynik:r=>({sprzet:lista((r.wpisy??[]).filter(x=>x.stan!=='archiwum'),['rodzaj','nazwa','razem','limit','stan'],30)})},
  'przerwy':{role:['zawodnik'],cel:true,typ:'teczka',q:()=>({rodzaj:'przerwa'}),wynik:r=>({przerwy:lista(r.wpisy,['rodzaj','od','do','nazwa'],100)})},
  'plany-startow':{role:['zawodnik'],cel:true,typ:'teczka',q:()=>({rodzaj:'planStartu'}),wynik:r=>({plany:(r.wpisy??[]).flatMap(p=>{
    const s=(r.starty??[]).find(x=>x.id===p.id)
    return s?[{...wybierz(s,['nazwa','dzien','metry','cel']),...wybierz(p,['priorytet','strategia','rozrzut']),punkty:lista(p.punkty,['metr','nazwa','postoj','wGore','jedzenie'],30),brakuje:(p.wyposazenie??[]).filter(x=>!x.mam).map(x=>x.nazwa)}]:[]
  })})},
  'silownia':{role:['zawodnik'],cel:true,typ:'teczka',q:()=>({rodzaj:'sesja'}),wynik:r=>({sesje:(r.wpisy??[]).map(x=>({...wybierz(x,['dzien','nazwa']),cwiczenia:x.cwiczenia.map(c=>({nazwa:c.nazwa,serie:c.serie}))}))})},
  // Cały zespół w dowolnym okresie. arg: „od/do”. Liczby z tego samego miejsca co kalendarz zespołu (zestawienieZespolu).
  'zespol-okres':{role:['trener'],typ:'zestawienieZespolu',q:c=>{const [od,koniec]=String(c.arg??'').split('/');return {od:od||c.dzis,do:koniec||c.dzis}},wynik:r=>({od:r.od,do:r.do,dzis:r.dzis,bezZgody:r.bezZgody,razem:r.razem,
    osoby:(r.osoby??[]).map(a=>a.plan?{id:a.id,nazwa:a.nazwa,plan:wybierz(a.plan,['jednostek','wykonane','niewykonane','brakDanych','przedNami','metry']),bieg:a.bieg,dni:a.dni,treningi:a.treningi,punkty:a.obciazenie.punkty,planDo:a.planDo,starty:a.starty,poprzedni:{dni:a.poprzedni.dni,treningi:a.poprzedni.treningi,metry:a.poprzedni.bieg.metry}}:{id:a.id,nazwa:a.nazwa,brakZgody:a.brakZgody})})},
  // Ostatnie wykonania tej samej jednostki planu. arg: nazwa rodzaju z planu.
  'jednostka':{role:['zawodnik'],cel:true,typ:'wykonaniaJednostki',q:c=>({typ:String(c.arg??''),ile:4}),wynik:r=>({typ:r.typ,wykonania:(r.wykonania??[]).map(w=>({data:w.data,taSama:w.taSama,...wybierz(w.wykonano,['metry','sekundy','tempo'])}))})},
  // Tygodnie, miesiące i lata z trendem, blokami i przerwami. arg: tydzien, miesiac albo rok.
  'trendy':{role:['zawodnik'],cel:true,typ:'trendy',q:c=>({skala:['tydzien','miesiac','rok'].includes(c.arg)?c.arg:'tydzien'}),wynik:r=>wybierz(r,['dzis','skala','okresy','trend','bloki','przerwy','obciazenie','regularnosc'])},
  // Rekordy na wszystkich dystansach, osobno zawody, trening, bieżnia i World.
  'rekordy-pelne':{role:['zawodnik'],cel:true,typ:'rekordyOsoby',q:()=>({}),wynik:r=>({dystanse:(r.dystanse??[]).map(d=>({metry:d.metry,nazwa:d.nazwa,klasy:Object.fromEntries(Object.entries(d.klasy).map(([n,k])=>[n,wybierz(k.zyciowy,['setne','dzien','zrodlo'])]))}))})},
  'zespol':{role:['trener'],typ:'panelTrenera',q:()=>({}),wynik:r=>({dzis:r.dzis,liczba:r.liczba,bezZgody:r.bezZgody,
    osoby:(r.osoby??[]).slice(0,60).map(a=>({id:a.id,nazwa:a.nazwa,sygnaly:(a.sygnaly??[]).map(x=>x.rodzaj)}))})},
  'poranny-przeglad':{role:['trener'],typ:'porannyBrief',q:()=>({}),wynik:r=>({dzis:r.dzis,osob:r.osob,bezWgladu:new Set([...(r.bezPlanu??[]),...(r.bezTreningow??[])].map(a=>a.id)).size,planDzis:lista(r.planDzis,['id','nazwa','typ','stan'],60),
    planWczoraj:lista(r.planWczoraj,['id','nazwa','typ','stan'],60),starty:lista(r.starty,['id','nazwa','start','dzien']),uwaga:(r.uwaga??[]).map(a=>({id:a.id,nazwa:a.nazwa,sygnaly:(a.sygnaly??[]).map(x=>x.rodzaj)}))})},
  'zalegle-odpowiedzi':{role:['trener'],typ:'rozmowy',q:()=>({}),wynik:r=>({nowe:r.nowe??0,osoby:(r.podopieczni??[]).filter(a=>a.nowe>0).map(a=>({id:a.id,nazwa:a.nazwa,nowe:a.nowe}))})},
  // Studio: liczby i nazwy zajęć. Bez nazw klientów, bo recepcjonista odpowiada na pytania o grafik, a nie o osoby.
  // Studio OS ma obok terminów z datą także cotygodniowe wzory bez daty. Gdy są terminy, liczą się tylko one, od dzisiejszych.
  'grafik':{role:['wlasciciel','pracownik'],typ:'studio',q:()=>({}),wynik:r=>{
    const l=(r.zajecia??[]).filter(z=>!z.archiwalny&&!(z.data&&z.data<z.dzis)).sort((a,b)=>(a.data??'')+a.godzina<(b.data??'')+b.godzina?-1:1),dzis=l.find(z=>z.dzis)?.dzis
    return {...(dzis?{dzis}:{}),zajecia:l.filter(z=>!dzis||z.data).slice(0,60).map(z=>({nazwa:z.nazwa,godzina:z.godzina,miejsce:z.miejsce,limit:z.limit,zapisanych:(z.lista??[]).length,...(z.data?{data:z.data}:{})}))}
  }},
  'stanowiska':{role:['wlasciciel','pracownik'],typ:'studio',q:()=>({}),wynik:r=>({stanowiska:lista(r.stanowiska,['nazwa','miejsce'],60),miejsca:lista(r.miejsca,['id','nazwa'],20)})},
  'urzadzenia':{role:['wlasciciel','pracownik'],typ:'studio',q:()=>({}),wynik:r=>({urzadzenia:lista(r.sprzet,['typ','miejsce','online'],60)})},
  // Inteligentna siłownia (studio/asystent.mjs). O tym, który temat jest dla kogo, rozstrzyga serwer. Fakty przychodzą policzone i bez nazw klientów.
  'studio':{role:['wlasciciel','pracownik','zawodnik','trener'],typ:'studioOs',q:c=>({typ:'asystent',...(c.arg??{temat:'klub'})}),wynik:r=>({...wybierz(r,['temat','dzien','symulacja']),fakty:lista(r.fakty,['co','wartosc'],12),
    propozycja:r.propozycja?wybierz(r.propozycja,['stanowisko','zajecia','cykl','nazwa','dzien','od','minuty','wolne']):null})}
})

// Propozycje. pola: zamknięty wzór danych od człowieka albo z reguł. polecenie: z czego powstaje żądanie do serwera.
// opis: zdanie, które człowiek czyta przed zatwierdzeniem. Mówi dokładnie to, co się stanie.
const PLAN=d=>d.cel?'planie zawodnika':'Twoim planie'
const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:1})+' km',przesunDzien=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10)
export const PROPOZYCJE=Object.freeze({
  'dodaj-start':{role:['zawodnik'],typ:'zapiszStart',pola:{nazwa:tekst(80),dzien,metry:liczba(100,1000000)},
    polecenie:d=>({id:randomBytes(16).toString('hex'),wersja:0,nazwa:d.nazwa.trim(),dzien:d.dzien,metry:d.metry,cel:null}),
    opis:d=>'Dodać do Twoich startów: '+d.nazwa.trim()+', '+d.dzien+', '+km(d.metry)+'.'},
  // Etap 4. wersja: wersja planu albo celu odczytana w chwili propozycji. Jeżeli plan zmieni się przed zatwierdzeniem, serwer odmówi (409)
  // i propozycja zostanie oznaczona jako nieudana: Wiesław nie nadpisuje nowszego stanu.
  'dodaj-trening':{role:['zawodnik'],typ:'wlasnyTrening',pola:{data:dzien,typ:tekst(40),metry:liczba(500,200000),wersja:liczba(0,1e9)},
    polecenie:d=>({id:null,wersja:d.wersja,data:d.data,typ:d.typ,metry:d.metry}),
    opis:d=>'Dodać do Twojego planu: '+d.typ+', '+km(d.metry)+', '+d.data+'.'},
  'przesun-trening':{role:['zawodnik'],typ:'przesunTrening',pola:{id:liczba(1,2e9),wersja:liczba(0,1e9),data:dzien,nazwa:tekst(60),z:dzien},
    polecenie:d=>({id:d.id,wersja:d.wersja,data:d.data}),
    opis:d=>'Przesunąć trening '+d.nazwa+' z '+d.z+' na '+d.data+'.'},
  'cel-tygodnia':{role:['zawodnik'],typ:'celTygodnia',pola:{metry:liczba(1000,500000),wersja:liczba(0,1e9)},
    polecenie:d=>({metry:d.metry,wersja:d.wersja}),
    opis:d=>'Ustawić Twój cel tygodnia na '+km(d.metry)+'.'},
  'zlec-trening':{role:['trener'],typ:'zlecBieg',pola:{cel:tekst(64),data:dzien,typ:tekst(40),metry:liczba(500,200000),wersja:liczba(0,1e9)},
    polecenie:d=>({cel:d.cel,data:d.data,typ:d.typ,metry:d.metry,id:null,wersja:d.wersja}),
    opis:d=>'Dodać zawodnikowi do planu: '+d.typ+', '+km(d.metry)+', '+d.data+'.'},
  // Zmiany jednego treningu, który już jest w planie: trener u zawodnika (cel), zawodnik we własnych wpisach (cel pusty, plan trenera zostaje poza
  // zasięgiem). podpis: serwer policzył zmianę na sucho i podpisał ją razem z wersją planu. Gdy plan w międzyczasie się zmieni albo zmiana
  // wyszłaby inna niż ta, którą człowiek przeczytał, zapis odpada (409). Opis, struktura i pora treningu jadą z nim po stronie serwera.
  ...Object.fromEntries([
    ['zmien-dzien','przesun',{dni:v=>v!==0&&liczba(-31,31)(v)},d=>({dni:d.dni}),d=>'Przesunąć w '+PLAN(d)+': '+d.nazwa+' z '+d.z+' na '+przesunDzien(d.z,d.dni)],
    ['zmien-dystans','dystans',{bylo:liczba(1,10000000),metry:liczba(500,200000)},d=>({metry:d.metry}),d=>(d.metry<d.bylo?'Skrócić':'Wydłużyć')+' w '+PLAN(d)+': '+d.nazwa+' z '+d.z+', z '+km(d.bylo)+' do '+km(d.metry)],
    ['zamien-trening','podmien',{typ:tekst(40),metry:liczba(500,200000)},d=>({typ:d.typ,metry:d.metry}),d=>'Zamienić w '+PLAN(d)+': '+d.nazwa+' z '+d.z+' na '+d.typ+' '+km(d.metry)],
    ['zamien-dni','miejscami',{id2:liczba(1,2e9),nazwa2:tekst(60),na:dzien},()=>({}),d=>'Zamienić dniami w '+PLAN(d)+': '+d.nazwa+' z '+d.z+' i '+d.nazwa2+' z '+d.na],
    ['usun-trening','usun',{},()=>({}),d=>'Usunąć z '+(d.cel?'planu zawodnika':'własnego planu')+': '+d.nazwa+' z '+d.z]
  ].map(([nazwa,co,pola,reszta,opis])=>[nazwa,{role:['trener','zawodnik'],typ:'zmienWiele',
    pola:{cel:v=>v===''||tekst(64)(v),id:liczba(1,2e9),wersja:liczba(0,1e9),podpis:v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v),nazwa:tekst(60),z:dzien,...pola},
    polecenie:d=>({...(d.cel?{cel:d.cel}:{}),wersja:d.wersja,id:d.id2?[d.id,d.id2]:[d.id],co,...reszta(d),podpis:d.podpis}),
    opis:d=>opis(d)+'.'}])),
  'dodaj-zawody':{role:['trener'],typ:'zapiszZawody',pola:{nazwa:tekst(120),dzien,metry:liczba(100,1000000)},
    polecenie:d=>({id:randomBytes(16).toString('hex'),wersja:0,nazwa:d.nazwa.trim(),dzien:d.dzien,miejsce:null,dystanse:[d.metry],strona:null,stan:'ogłoszone'}),
    opis:d=>'Dodać do kalendarza zawodów: '+d.nazwa.trim()+', '+d.dzien+', '+km(d.metry)+'.'},
  'nowe-zajecia':{role:['wlasciciel','pracownik'],typ:'noweZajecia',pola:{nazwa:tekst(60),godzina:v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v),limit:liczba(1,200),miejsce:tekst(64)},
    polecenie:d=>({nazwa:d.nazwa.trim(),godzina:d.godzina,limit:d.limit,miejsce:d.miejsce}),
    opis:d=>'Dodać zajęcia w studiu: '+d.nazwa.trim()+', godzina '+d.godzina+', miejsc '+d.limit+'.'},
  // Rezerwacje w studiu. Miejsce jest wolne w chwili pytania, a rozstrzyga serwer przy zatwierdzeniu, tymi samymi regułami co ekran.
  'rezerwuj-stanowisko':{role:['zawodnik'],typ:'studioOs',pola:{stanowisko:tekst(64),nazwa:tekst(60),dzien,od:godzina,minuty:liczba(15,240)},
    polecenie:d=>({typ:'zarezerwujStanowisko',klucz:randomBytes(16).toString('hex'),stanowisko:d.stanowisko,dzien:d.dzien,od:d.od,minuty:d.minuty}),
    opis:d=>'Zarezerwować Ci stanowisko '+d.nazwa+', '+d.dzien+' o '+d.od+', na '+d.minuty+' min.'},
  'zapisz-na-zajecia':{role:['zawodnik'],typ:'zapiszMnie',pola:{zajecia:tekst(120),cykl:liczba(0,1e9),nazwa:tekst(60),dzien,od:godzina},
    polecenie:d=>({zajecia:d.zajecia,cykl:d.cykl}),
    opis:d=>'Zapisać Cię na zajęcia '+d.nazwa+', '+d.dzien+' o '+d.od+'.'},
  'notatka-o-zawodniku':{role:['trener'],typ:'zapiszNotatke',pola:{cel:tekst(64),dzien,tekst:tekst(500)},
    polecenie:d=>({cel:d.cel,id:randomBytes(16).toString('hex'),wersja:0,dzien:d.dzien,tekst:d.tekst.trim()}),
    opis:d=>'Zapisać Twoją notatkę o zawodniku z dnia '+d.dzien+': „'+d.tekst.trim()+'”.'},
  // Etap 8: zapamiętanie preferencji. Jedyny zapis Wiesława we własnej pamięci trwałej idzie tą samą drogą co każda zmiana:
  // propozycja, zatwierdzenie przez osobę, polecenie serwera wykonane jej sesją. Wartość o zdrowiu nie przejdzie już tutaj.
  'zapamietaj':{role:['zawodnik'],typ:'czeslawPamietaj',pola:{rodzaj:v=>typeof v==='string'&&Object.hasOwn(RODZAJE,v),wartosc:v=>typeof v==='string'},
    polecenie:d=>({rodzaj:d.rodzaj,wartosc:d.wartosc,zrodlo:'rozmowa'}),
    opis:d=>'Zapamiętać w preferencjach: '+RODZAJE[d.rodzaj].toLowerCase()+': „'+d.wartosc+'”.'}
})
export function sprawdzPropozycje(narzedzie,rola,dane){
  const n=Object.hasOwn(PROPOZYCJE,narzedzie)?PROPOZYCJE[narzedzie]:null
  if(!n)return {kod:404,powod:'nieznane-narzedzie'}
  if(!n.role.includes(rola))return {kod:403,powod:'rola-poza-narzedziem'}
  const pola=Object.keys(n.pola)
  if(!dane||typeof dane!=='object'||Array.isArray(dane)||Object.keys(dane).sort().join()!==pola.sort().join())return {kod:400,powod:'zle-pola'}
  if(!pola.every(p=>n.pola[p](dane[p])))return {kod:400,powod:'zly-ksztalt'}
  if(narzedzie==='zapamietaj'){
    const w=sprawdzPreferencje(dane.rodzaj,dane.wartosc)
    if(!w.wartosc)return {kod:w.powod==='zdrowie'?422:400,powod:w.powod}
  }
  return {n}
}
