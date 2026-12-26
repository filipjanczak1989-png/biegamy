# Katalog One · 39 odczytów i 16 propozycji

Wygenerowany z czeslaw/narzedzia.mjs. Funkcja q dostaje dzień warszawski dzis i argument arg. Pierwszy blok przy każdym odczycie tworzy parametry polecenia, drugi ogranicza wynik odpowiedzi 200. Widok tygodniowy zostawia zakres, dzień, typy, wersje i do 21 jednostek z wykonaniem. Wybierz bierze tylko nazwane pola, lista dodatkowo ogranicza liczbę rekordów. Brak lub odmowa to brak danych. Rola jest warunkiem wstępnym. Osobowość, relacja, zgody i polecenie serwera nadal ograniczają dostęp.

Plan czytamy przez plan-tygodnia, historię przez ostatnie-treningi i dziennik-dalej. Raport tygodniowy powstaje z planu i dziennika, miesiąc z okresu. Okresy porównuje sport.mjs i wariant.mjs. Interwały obsługują odcinki, regularność trendy i forma. Grafik podaje stan miejsc w chwili odczytu. W World odczyt wyników jest oddzielony od tekstowego projektu ustawień kamery. Raport i kamera nie są poleceniami zapisu.

## Odczyty i symulacje

### plan-tygodnia → tydzienPlanu

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
()=>({})
```


```js
r=>({od:r.od,do:r.do,dzis:r.dzis,...(r.sam===true?{sam:true}:{}),typy:(r.typy??[]).filter(t=>typeof t==='string').slice(0,30),wersje:wybierz(r.wersje,['trener','wlasny']),
  // wykonano: dystans i czas wykonania jednostki, do analiz Pro (etap 9). To liczby z dziennika, nie dane o zdrowiu.
  jednostki:(Array.isArray(r.jednostki)?r.jednostki:[]).slice(0,21).map(j=>({...wybierz(j,['id','wersja','data','typ','metry','minuty','odcinki','opis','stan','autor']),
    ...(j?.wykonanie?.metry>0?{wykonano:wybierz(j.wykonanie,['metry','sekundy'])}:{})}))})
```

### plan-dalej → tydzienPlanu

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
c=>({od:zaTydzien(c.dzis)})
```


```js
r=>({od:r.od,do:r.do,dzis:r.dzis,...(r.sam===true?{sam:true}:{}),typy:(r.typy??[]).filter(t=>typeof t==='string').slice(0,30),wersje:wybierz(r.wersje,['trener','wlasny']),
  // wykonano: dystans i czas wykonania jednostki, do analiz Pro (etap 9). To liczby z dziennika, nie dane o zdrowiu.
  jednostki:(Array.isArray(r.jednostki)?r.jednostki:[]).slice(0,21).map(j=>({...wybierz(j,['id','wersja','data','typ','metry','minuty','odcinki','opis','stan','autor']),
    ...(j?.wykonanie?.metry>0?{wykonano:wybierz(j.wykonanie,['metry','sekundy'])}:{})}))})
```

### proba-zmiany → podgladZmian

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
c=>c.arg??{}
```


```js
r=>({podpis:r.podpis,ile:r.ile,powod:r.pominiete?.[0]?.powod??null,
    zmiana:r.zmiany?.[0]?{...wybierz(r.zmiany[0],['id','data','typ','metry','minuty']),przed:r.zmiany[0].przed?wybierz(r.zmiany[0].przed,['data','typ','metry','minuty']):null}:null})
```

### plan-wstecz → tydzienPlanu

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
c=>({od:new Date(Date.parse(c.dzis+'T12:00:00Z')-7*86400000*Math.min(8,Math.max(1,Number(c.arg)||1))).toISOString().slice(0,10)})
```


```js
r=>({od:r.od,do:r.do,dzis:r.dzis,...(r.sam===true?{sam:true}:{}),typy:(r.typy??[]).filter(t=>typeof t==='string').slice(0,30),wersje:wybierz(r.wersje,['trener','wlasny']),
  // wykonano: dystans i czas wykonania jednostki, do analiz Pro (etap 9). To liczby z dziennika, nie dane o zdrowiu.
  jednostki:(Array.isArray(r.jednostki)?r.jednostki:[]).slice(0,21).map(j=>({...wybierz(j,['id','wersja','data','typ','metry','minuty','odcinki','opis','stan','autor']),
    ...(j?.wykonanie?.metry>0?{wykonano:wybierz(j.wykonanie,['metry','sekundy'])}:{})}))})
```

### moj-kalendarz → mojKalendarz

zawodnik, trener

```js
()=>({})
```


```js
r=>({dzis:r.dzis,wpisy:lista(r.wpisy,['co','dzien','godzina','nazwa','stan','organizacja'],40)})
```

### ostatnie-treningi → treningi

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
()=>({})
```


```js
r=>({tydzienOd:r.tydzien?.od??null,bieg:wybierz(r.tydzien?.grupy?.bieg,['ile','metry','czas']),
    // odpowiedzi: ile odpowiedzi trenera stoi pod wpisem. Bez treści, bo to słowa człowieka do człowieka.
    treningi:(Array.isArray(r.wpisy)?r.wpisy:[]).slice(0,10).map(x=>({...wybierz(x,['dzien','grupa','rodzaj','metry','czas']),...(x?.dostawca==='reczny'?{reczny:true}:{}),...(x?.odpowiedzi?.length?{odpowiedzi:x.odpowiedzi.length}:{})}))})
```

### dziennik-dalej → treningi

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
c=>({od:Math.max(0,Number(c.arg)||0)})
```


```js
r=>({treningi:lista(r.wpisy,['dzien','grupa','rodzaj','metry','czas'],10)})
```

### odczucia → treningi

zawodnik · zdrowie, bez historii

```js
()=>({})
```


```js
r=>({wpisy:(r.wpisy??[]).slice(0,10).map(x=>({...wybierz(x,['dzien','grupa','rodzaj','metry']),
    feel:typeof x.ocena?.feel==='string'?x.ocena.feel:null,...(x.ocena?.comment?{notatka:true}:{})}))})
```

### starty → mojeStarty

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
()=>({})
```


```js
r=>({dzis:r.dzis,starty:lista(r.starty,['nazwa','dzien','metry','cel','stan','wynik'])})
```

### rekordy → analiza

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
()=>({})
```


```js
r=>({rekordy:(r.rekordy??[]).flatMap(x=>(x.wyniki??[]).slice(0,1).map(w=>({dystans:x.dystans,...wybierz(w,['czas','dzien'])})))})
```

### rekordy-historia → analiza

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
()=>({})
```


```js
r=>({rekordy:(r.rekordy??[]).map(x=>({dystans:x.dystans,wyniki:lista(x.wyniki,['czas','dzien'],5)}))})
```

### cel-tygodnia → celTygodnia

zawodnik

```js
()=>({})
```


```js
r=>wybierz(r,['metry','wersja'])
```

### forma → analiza

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
()=>({})
```


```js
r=>({dzis:r.dzis,
    forma:{...wybierz(r.forma,['stan','brakow','ostatni','pelnaOd','monotonia_7d']),dzis:r.forma?.dzis?wybierz(r.forma.dzis,['ctl','atl','tsb']):null,dawniej:lista(r.forma?.dawniej,['dzien','ctl','atl','tsb'],2)},
    tygodnie:lista(r.tygodnie,['od','do','trwa','punkty','treningi','dni','metry'],12),
    profil:r.profil?{...wybierz(r.profil,['tygodni','biegow','metryTygodnia','biegiTygodnia','dniTygodnia']),najdluzszy:r.profil.najdluzszy?wybierz(r.profil.najdluzszy,['dzien','metry']):null,
      tempoSpokojne:r.profil.tempoSpokojne?wybierz(r.profil.tempoSpokojne,['biegow','tempo']):null}:null,
    // Sygnał „kilka ciężkich treningów” powstaje z odczuć, czyli z danych o zdrowiu. Tutaj go nie ma.
    sygnaly:lista((r.sygnaly??[]).filter(x=>x.rodzaj!=='kilka ciężkich treningów'),['rodzaj','metry','srednia','ostatni','tsb','prog','monotonia'],10),
    prognozy:(r.prognozy??[]).filter(p=>p.od).map(p=>({dystans:p.dystans,od:p.od,do:p.do,zrodlo:wybierz(p.zrodlo,['dystans','czas','dzien'])})),
    wagi:Object.fromEntries(Object.entries(r.wagi??{}).filter(([,v])=>typeof v==='number'))})
```

### okres → raportOkresu

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
c=>{const [rodzaj,d]=String(c.arg??'').split('/');return {rodzaj,dzien:dzien(d)&&d<c.dzis?d:c.dzis}}
```


```js
r=>{
    const czesc=o=>({od:o.od,do:o.do,bieg:wybierz(o.grupy?.bieg,['ile','metry','czas']),plan:wybierz(o.plan,['jednostek','wykonane','niewykonane','brakDanych','przedNami']),
      obciazenie:wybierz(o.obciazenie,['punkty','treningi','dni']),najdluzszy:o.najdluzszy?wybierz(o.najdluzszy,['dzien','metry']):null,ctl:o.forma?.dzis?.ctl??null})
    return {rodzaj:r.rodzaj,trwa:r.trwa,poprzedniPelny:r.poprzedniPelny,okres:czesc(r.okres),poprzedni:czesc(r.poprzedni)}}
```

### odcinki → pomiary

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
c=>({plan:c.arg})
```


```js
r=>({wpisy:lista(r.wpisy,['etap','raz','metry','sekundy','tempo','kadencja','moc','wCelu'],60),
    serie:lista(r.serie,['etap','zapisano','zTempem','wCelu','tempo'],10),bilans:wybierz(r.bilans,['metry','sekundy','tempo','ile','zgodne','przerwy'])})
```

### odcinki-tetno → pomiary

zawodnik · zdrowie, bez historii

```js
c=>({plan:c.arg})
```


```js
r=>({wpisy:lista(r.wpisy,['etap','raz','tetno'],60),odczucie:typeof r.ocena?.feel==='string'?r.ocena.feel:null})
```

### regeneracja → regeneracja

zawodnik · zdrowie, bez historii

```js
()=>({})
```


```js
r=>({dzis:r.dzis,
    trendy:Object.fromEntries(['sen','hrv','tetno'].map(n=>[n,{tydzien:wybierz(r.trendy?.[n]?.tydzien,['pomiarow','srednia']),wczesniej:wybierz(r.trendy?.[n]?.wczesniej,['pomiarow','srednia'])}]))})
```

### zywienie → zywienie

zawodnik · zdrowie, bez historii

```js
c=>({data:dzien(c.arg)&&c.arg<c.dzis?c.arg:c.dzis})
```


```js
r=>({dzis:r.dzis,cel:r.cel?.kcal??null,dni:lista(r.tydzien?.dni,['data','kcal','cel','wpisy'],7),
    dzien:{kcal:r.dzien?.kcal??0,...Object.fromEntries(['bialko','tluszcz','wegle'].map((n,i)=>[n,Array.isArray(r.dzien?.makro)?r.dzien.makro[i]:null])),posilki:(r.dzien?.lista??[]).map(x=>r.posilki?.[x.pora]).filter(x=>typeof x==='string')}})
```

### nawodnienie → teczka

zawodnik · zdrowie, bez historii

```js
()=>({rodzaj:'nawodnienie'})
```


```js
r=>({dni:(r.wpisy??[]).slice(0,60).map(x=>({dzien:x.id,...wybierz(x,['ml','cel'])}))})
```

### jadlospis → planPosilkow

zawodnik · zdrowie, bez historii

```js
c=>({od:c.dzis})
```


```js
r=>({posilki:(r.dni?.[0]?.lista??[]).slice(0,12).map(x=>({pora:r.posilki?.[x.pora]??'',nazwa:x.nazwa,zjedzony:x.zjedzony===true}))})
```

### world → historiaGry

zawodnik

```js
()=>({})
```


```js
r=>({wyniki:lista(r,['metry','punkty','zrodlo'],30)})
```

### wiadomosci → rozmowy

zawodnik

```js
()=>({})
```


```js
r=>({nowe:r.trener?.nowe??0,ostatnia:r.trener?.ostatnia?wybierz(r.trener.ostatnia,['dzien','wlasna']):null})
```

### wglad → kontekst

zawodnik

```js
()=>({})
```


```js
r=>Object.fromEntries([['pomiary','tetno'],['samopoczucie','odczucia'],['posilki','zywienie'],['sen','regeneracja'],['dolegliwosci','bol']].map(([nazwa,z])=>[nazwa,r.wgladTrenera?.[z]===true]))
```

### rok → statystykiStartow

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
()=>({})
```


```js
r=>({rok:r.bieganie?.rok,pierwszy:r.bieganie?.pierwszy??null,teraz:wybierz(r.bieganie?.teraz,['biegow','metry','czas']),
    poprzednio:r.bieganie?.poprzednio?wybierz(r.bieganie.poprzednio,['biegow','metry','czas']):null})
```

### sprzet → teczka

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
()=>({rodzaj:'sprzet'})
```


```js
r=>({sprzet:lista((r.wpisy??[]).filter(x=>x.stan!=='archiwum'),['rodzaj','nazwa','razem','limit','stan'],30)})
```

### przerwy → teczka

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
()=>({rodzaj:'przerwa'})
```


```js
r=>({przerwy:lista(r.wpisy,['rodzaj','od','do','nazwa'],100)})
```

### plany-startow → teczka

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
()=>({rodzaj:'planStartu'})
```


```js
r=>({plany:(r.wpisy??[]).flatMap(p=>{
    const s=(r.starty??[]).find(x=>x.id===p.id)
    return s?[{...wybierz(s,['nazwa','dzien','metry','cel']),...wybierz(p,['priorytet','strategia','rozrzut']),punkty:lista(p.punkty,['metr','nazwa','postoj','wGore','jedzenie'],30),brakuje:(p.wyposazenie??[]).filter(x=>!x.mam).map(x=>x.nazwa)}]:[]
  })})
```

### silownia → teczka

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
()=>({rodzaj:'sesja'})
```


```js
r=>({sesje:(r.wpisy??[]).map(x=>({...wybierz(x,['dzien','nazwa']),cwiczenia:x.cwiczenia.map(c=>({nazwa:c.nazwa,serie:c.serie}))}))})
```

### zespol-okres → zestawienieZespolu

trener

```js
c=>{const [od,koniec]=String(c.arg??'').split('/');return {od:od||c.dzis,do:koniec||c.dzis}}
```


```js
r=>({od:r.od,do:r.do,dzis:r.dzis,bezZgody:r.bezZgody,razem:r.razem,
    osoby:(r.osoby??[]).map(a=>a.plan?{id:a.id,nazwa:a.nazwa,plan:wybierz(a.plan,['jednostek','wykonane','niewykonane','brakDanych','przedNami','metry']),bieg:a.bieg,dni:a.dni,treningi:a.treningi,punkty:a.obciazenie.punkty,planDo:a.planDo,starty:a.starty,poprzedni:{dni:a.poprzedni.dni,treningi:a.poprzedni.treningi,metry:a.poprzedni.bieg.metry}}:{id:a.id,nazwa:a.nazwa,brakZgody:a.brakZgody})})
```

### jednostka → wykonaniaJednostki

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
c=>({typ:String(c.arg??''),ile:4})
```


```js
r=>({typ:r.typ,wykonania:(r.wykonania??[]).map(w=>({data:w.data,taSama:w.taSama,...wybierz(w.wykonano,['metry','sekundy','tempo'])}))})
```

### trendy → trendy

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
c=>({skala:['tydzien','miesiac','rok'].includes(c.arg)?c.arg:'tydzien'})
```


```js
r=>wybierz(r,['dzis','skala','okresy','trend','bloki','przerwy','obciazenie','regularnosc'])
```

### rekordy-pelne → rekordyOsoby

zawodnik · dopuszcza cel trenera po sprawdzeniu zgód

```js
()=>({})
```


```js
r=>({dystanse:(r.dystanse??[]).map(d=>({metry:d.metry,nazwa:d.nazwa,klasy:Object.fromEntries(Object.entries(d.klasy).map(([n,k])=>[n,wybierz(k.zyciowy,['setne','dzien','zrodlo'])]))}))})
```

### zespol → panelTrenera

trener

```js
()=>({})
```


```js
r=>({dzis:r.dzis,liczba:r.liczba,bezZgody:r.bezZgody,
    osoby:(r.osoby??[]).slice(0,60).map(a=>({id:a.id,nazwa:a.nazwa,sygnaly:(a.sygnaly??[]).map(x=>x.rodzaj)}))})
```

### poranny-przeglad → porannyBrief

trener

```js
()=>({})
```


```js
r=>({dzis:r.dzis,osob:r.osob,bezWgladu:new Set([...(r.bezPlanu??[]),...(r.bezTreningow??[])].map(a=>a.id)).size,planDzis:lista(r.planDzis,['id','nazwa','typ','stan'],60),
    planWczoraj:lista(r.planWczoraj,['id','nazwa','typ','stan'],60),starty:lista(r.starty,['id','nazwa','start','dzien']),uwaga:(r.uwaga??[]).map(a=>({id:a.id,nazwa:a.nazwa,sygnaly:(a.sygnaly??[]).map(x=>x.rodzaj)}))})
```

### zalegle-odpowiedzi → rozmowy

trener

```js
()=>({})
```


```js
r=>({nowe:r.nowe??0,osoby:(r.podopieczni??[]).filter(a=>a.nowe>0).map(a=>({id:a.id,nazwa:a.nazwa,nowe:a.nowe}))})
```

### grafik → studio

wlasciciel, pracownik

```js
()=>({})
```


```js
r=>{
    const l=(r.zajecia??[]).filter(z=>!z.archiwalny&&!(z.data&&z.data<z.dzis)).sort((a,b)=>(a.data??'')+a.godzina<(b.data??'')+b.godzina?-1:1),dzis=l.find(z=>z.dzis)?.dzis
    return {...(dzis?{dzis}:{}),zajecia:l.filter(z=>!dzis||z.data).slice(0,60).map(z=>({nazwa:z.nazwa,godzina:z.godzina,miejsce:z.miejsce,limit:z.limit,zapisanych:(z.lista??[]).length,...(z.data?{data:z.data}:{})}))}
  }
```

### stanowiska → studio

wlasciciel, pracownik

```js
()=>({})
```


```js
r=>({stanowiska:lista(r.stanowiska,['nazwa','miejsce'],60),miejsca:lista(r.miejsca,['id','nazwa'],20)})
```

### urzadzenia → studio

wlasciciel, pracownik

```js
()=>({})
```


```js
r=>({urzadzenia:lista(r.sprzet,['typ','miejsce','online'],60)})
```

### studio → studioOs

wlasciciel, pracownik, zawodnik, trener

```js
c=>({typ:'asystent',...(c.arg??{temat:'klub'})})
```


```js
r=>({...wybierz(r,['temat','dzien','symulacja']),fakty:lista(r.fakty,['co','wartosc'],12),
    propozycja:r.propozycja?wybierz(r.propozycja,['stanowisko','zajecia','cykl','nazwa','dzien','od','minuty','wolne']):null})
```

## Propozycje

Parametry przechodzą przez sprawdzPropozycje. Poniżej konstruktor polecenia i opis przedstawiany użytkownikowi. Wykonanie wymaga zatwierdzenia po stronie One, aktualnej sesji i zgodnych wersji tam, gdzie polecenie wymaga wersji.

### dodaj-start → zapiszStart

zawodnik · pola nazwa, dzien, metry

```js
d=>({id:randomBytes(16).toString('hex'),wersja:0,nazwa:d.nazwa.trim(),dzien:d.dzien,metry:d.metry,cel:null})
```


```js
d=>'Dodać do Twoich startów: '+d.nazwa.trim()+', '+d.dzien+', '+km(d.metry)+'.'
```

### dodaj-trening → wlasnyTrening

zawodnik · pola data, typ, metry, wersja

```js
d=>({id:null,wersja:d.wersja,data:d.data,typ:d.typ,metry:d.metry})
```


```js
d=>'Dodać do Twojego planu: '+d.typ+', '+km(d.metry)+', '+d.data+'.'
```

### przesun-trening → przesunTrening

zawodnik · pola id, wersja, data, nazwa, z

```js
d=>({id:d.id,wersja:d.wersja,data:d.data})
```


```js
d=>'Przesunąć trening '+d.nazwa+' z '+d.z+' na '+d.data+'.'
```

### cel-tygodnia → celTygodnia

zawodnik · pola metry, wersja

```js
d=>({metry:d.metry,wersja:d.wersja})
```


```js
d=>'Ustawić Twój cel tygodnia na '+km(d.metry)+'.'
```

### zlec-trening → zlecBieg

trener · pola cel, data, typ, metry, wersja

```js
d=>({cel:d.cel,data:d.data,typ:d.typ,metry:d.metry,id:null,wersja:d.wersja})
```


```js
d=>'Dodać zawodnikowi do planu: '+d.typ+', '+km(d.metry)+', '+d.data+'.'
```

### zmien-dzien → zmienWiele

trener, zawodnik · pola cel, id, wersja, podpis, nazwa, z, dni

```js
d=>({...(d.cel?{cel:d.cel}:{}),wersja:d.wersja,id:d.id2?[d.id,d.id2]:[d.id],co,...reszta(d),podpis:d.podpis})
```


```js
d=>opis(d)+'.'
```

### zmien-dystans → zmienWiele

trener, zawodnik · pola cel, id, wersja, podpis, nazwa, z, bylo, metry

```js
d=>({...(d.cel?{cel:d.cel}:{}),wersja:d.wersja,id:d.id2?[d.id,d.id2]:[d.id],co,...reszta(d),podpis:d.podpis})
```


```js
d=>opis(d)+'.'
```

### zamien-trening → zmienWiele

trener, zawodnik · pola cel, id, wersja, podpis, nazwa, z, typ, metry

```js
d=>({...(d.cel?{cel:d.cel}:{}),wersja:d.wersja,id:d.id2?[d.id,d.id2]:[d.id],co,...reszta(d),podpis:d.podpis})
```


```js
d=>opis(d)+'.'
```

### zamien-dni → zmienWiele

trener, zawodnik · pola cel, id, wersja, podpis, nazwa, z, id2, nazwa2, na

```js
d=>({...(d.cel?{cel:d.cel}:{}),wersja:d.wersja,id:d.id2?[d.id,d.id2]:[d.id],co,...reszta(d),podpis:d.podpis})
```


```js
d=>opis(d)+'.'
```

### usun-trening → zmienWiele

trener, zawodnik · pola cel, id, wersja, podpis, nazwa, z

```js
d=>({...(d.cel?{cel:d.cel}:{}),wersja:d.wersja,id:d.id2?[d.id,d.id2]:[d.id],co,...reszta(d),podpis:d.podpis})
```


```js
d=>opis(d)+'.'
```

### dodaj-zawody → zapiszZawody

trener · pola nazwa, dzien, metry

```js
d=>({id:randomBytes(16).toString('hex'),wersja:0,nazwa:d.nazwa.trim(),dzien:d.dzien,miejsce:null,dystanse:[d.metry],strona:null,stan:'ogłoszone'})
```


```js
d=>'Dodać do kalendarza zawodów: '+d.nazwa.trim()+', '+d.dzien+', '+km(d.metry)+'.'
```

### nowe-zajecia → noweZajecia

wlasciciel, pracownik · pola nazwa, godzina, limit, miejsce

```js
d=>({nazwa:d.nazwa.trim(),godzina:d.godzina,limit:d.limit,miejsce:d.miejsce})
```


```js
d=>'Dodać zajęcia w studiu: '+d.nazwa.trim()+', godzina '+d.godzina+', miejsc '+d.limit+'.'
```

### rezerwuj-stanowisko → studioOs

zawodnik · pola stanowisko, nazwa, dzien, od, minuty

```js
d=>({typ:'zarezerwujStanowisko',klucz:randomBytes(16).toString('hex'),stanowisko:d.stanowisko,dzien:d.dzien,od:d.od,minuty:d.minuty})
```


```js
d=>'Zarezerwować Ci stanowisko '+d.nazwa+', '+d.dzien+' o '+d.od+', na '+d.minuty+' min.'
```

### zapisz-na-zajecia → zapiszMnie

zawodnik · pola zajecia, cykl, nazwa, dzien, od

```js
d=>({zajecia:d.zajecia,cykl:d.cykl})
```


```js
d=>'Zapisać Cię na zajęcia '+d.nazwa+', '+d.dzien+' o '+d.od+'.'
```

### notatka-o-zawodniku → zapiszNotatke

trener · pola cel, dzien, tekst

```js
d=>({cel:d.cel,id:randomBytes(16).toString('hex'),wersja:0,dzien:d.dzien,tekst:d.tekst.trim()})
```


```js
d=>'Zapisać Twoją notatkę o zawodniku z dnia '+d.dzien+': „'+d.tekst.trim()+'”.'
```

### zapamietaj → czeslawPamietaj

zawodnik · pola rodzaj, wartosc

```js
d=>({rodzaj:d.rodzaj,wartosc:d.wartosc,zrodlo:'rozmowa'})
```


```js
d=>'Zapamiętać w preferencjach: '+RODZAJE[d.rodzaj].toLowerCase()+': „'+d.wartosc+'”.'
```
