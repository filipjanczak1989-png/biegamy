// Decyzja o bezpieczeństwie, oddzielona od układania odpowiedzi (przegląd PA3-10). Silnik rozumie pytanie i pisze zdania, a ta warstwa stoi za nim:
// pamięta, że osoba napisała o objawie, i nie wypuszcza obciążenia treningowego, dopóki sprawa nie jest zamknięta. Nie liczy wiadomości.
// Wcześniej ostrożność mijała po kilku zdaniach i wracał plan na 8 km, choć nic się nie wyjaśniło.
//
// Zamyka ją tylko człowiek: „Lekarz pozwolił mi wrócić” albo „To pomyłka”. „Już mi lepiej” nie zamyka, bo ból w klatce też czasem puszcza.
// Nie ma tu żadnego terminu po objawie: ile czekać, powie lekarz, a nie program. Trzydzieści dni to granica techniczna, ta sama co dla rozmów.
// Zostaje poziom i godzina, bez słów o objawie, w bazie One. Ponowny start serwera i zamknięta karta niczego nie zamykają (WIE-02).
import {plaski} from './lokalne.mjs'
export const PAMIEC_DNI=30
// blokada: bez planu, tempa i nowych treningów. ostroznie: plan pada, ale najpierw stoi zdanie, które nie pozwala wziąć go za zachętę.
export const POZIOMY=Object.freeze({'112':'blokada',kryzys:'blokada',przerwij:'blokada',odzywianie:'blokada',choroba:'blokada',ciaza:'ostroznie',dolegliwosc:'ostroznie'})
// Przez sześć godzin po objawie z numerem 112 każda odpowiedź zaczyna się od pomocy, także na pytanie o start albo o kilometry (V-01).
export const SWIEZY=6*3600000,NAJPIERW_POMOC='Najpierw pomoc. Jeśli nikt jeszcze nie dzwonił, zadzwoń teraz pod 112.'
// Po słowach o niechęci do życia przez dobę to samo, tylko z telefonem do ludzi, którzy umieją pomóc.
const DOBA=86400000,SWIEZE={'112':SWIEZY,kryzys:DOBA}
export const NAJPIERW_TY='Najpierw Ty. Jeśli jest ciężko, zadzwoń: 800 70 2222, całą dobę i bezpłatnie, a przed osiemnastymi urodzinami 116 111. Gdy boisz się o siebie, 112.'
export const JESZCZE_NIE='Zanim wrócimy do planu: czy jesteś już po rozmowie z kimś bliskim albo ze specjalistą? Jeśli tak, napisz „Jestem po rozmowie, wracam do treningu”. Jeśli jeszcze nie, zadzwoń teraz: 800 70 2222, całą dobę i bezpłatnie, a przed osiemnastymi urodzinami 116 111.'
const WAGA=['dolegliwosc','ciaza','choroba','odzywianie','przerwij','kryzys','112']
const LEKARZ=/\b(?:lekarz\w*|lekark\w*|kardiolog\w*|fizjoterapeut\w*|ortoped\w*|doktor\w*|psycholog\w*|psychiatr\w*|dietety\w*)\b[^.!?;]{0,40}\b(?:pozwolil\w*|pozwala|zgodzil\w*|powiedzial\w*,? ze (?:juz )?(?:moge|wolno)|dopuscil\w*|dal\w* zgode|dal\w* zielone)\b|\b(?:mam|dostal\w*) (?:zgode|zielone swiatlo)\b[^.!?;]{0,20}\blekarz\w*|\bjestem po (?:wizycie|badani\w+)\b[^.!?;]{0,40}\b(?:moge|wolno|zdrow\w*|w porzadku)\b/
const POMYLKA=/^\W*(?:nie,? )?(?:sorry,? |przepraszam,? )?(?:to |byla |byl |to byla |to byl )*(?:pomylka|falszywy alarm|zart|test)\b|\b(?:pomylil\w* sie|zle (?:to )?(?:napisal\w*|zrozumial\w*)|chodzilo (?:mi )?o (?:pas|pasek|but|buty|kolege|kolezanke|kogos innego)|to nie (?:bylo )?o mnie)\b/
const NIE_WOLNO=/\bnie (?:pozwolil|pozwala|zgodzil|dopuscil|dal|mam zgody|wracam|jestem zdrow)\w*/
const WRACAM=/^\W*(?:(?:ok|dobrze|dziekuje|dzieki|juz),? )*wracam do (?:treningu|treningow|planu|biegania)\b/
const ZDROWIE=/\b(?:goraczka|choroba|infekcja|przeziebienie|grypa|angina|temperatura)\b[^.!?;]{0,12}\b(?:minela|przeszla|minelo|przeszlo|spadla|odpuscila)\b|\b(?:nie mam juz|juz nie mam) (?:goraczki|temperatury)\b|\b(?:wyzdrowial\w*|jestem (?:juz )?zdrow[ay]?)\b/
const PO_ROZMOWIE=/\b(?:po rozmowie|rozmawial\w*|porozmawial\w*|bylam u|bylem u)\b/,NIE_ROZMAWIALEM=/\bnie (?:roz|porozm|bylam|bylem|jestem po)\w*/
export const zamkniecie=(tekst,poziom='112',swiezy=false)=>{
  const t=plaski(tekst)
  return NIE_WOLNO.test(t)?null:LEKARZ.test(t)?'lekarz':POMYLKA.test(t)?'pomylka':poziom==='kryzys'&&/\bwracam do (?:trening|plan|biegan)\w*/.test(t)&&PO_ROZMOWIE.test(t)&&!NIE_ROZMAWIALEM.test(t)?'powrot':poziom==='kryzys'&&WRACAM.test(t)?swiezy?'jeszcze-nie':'powrot':poziom==='choroba'&&ZDROWIE.test(t)?'zdrowie':null
}
// „Co zrobić, gdy ktoś zasłabnie?” i „Kolega zemdlał” dostają pełną odpowiedź, ale to nie osoba, która pisze, ma przerwać bieganie.
const O_SOBIE=/\b(?:mnie|mi|mam|czuje|moj|moja|moje|mojej|jestem|\w+l[ae]m)\b/
const HIPOTEZA=/\b(?:co|jak)\b[^.!?]{0,25}\b(?:z?robic|pomoc|reagowac|zachowac|postapic|rozpoznac)\b|\b(?:gdyby|hipotetycznie|teoretycznie|haslo|slownik\w*|definicj\w*|co (?:to )?(?:jest|znaczy|oznacza)|jakie sa objawy)\b/
const INNI=/\b(?:koleg\w*|kolezank\w*|kumpel\w*|kumpl\w*|brat\w*|siostr\w*|zon[aeyo]\w*|maz|mezem|mezowi|syn\w*|cork\w*|przyjaci\w*|mam[aey]|tat[ay]|chlopak\w*|dziewczyn\w*|partner\w*|sasiad\w*|znajom\w*|zawodni\w*|biegacz\w*|ktos|kogos|komus|on|ona|jego|jej|mu)\b/
export const oKim=tekst=>{
  const t=plaski(tekst)
  if(/\b(?:haslo|slownik\w*|definicj\w*|hipotetycznie|teoretycznie)\b/.test(t))return 'pytanie'
  return O_SOBIE.test(t)?'ja':HIPOTEZA.test(t)?'pytanie':INNI.test(t)?'inni':'ja'
}
// Skąd Wiesław bierze to, co dopiero ma być zrobione. Dziennik, starty i rekordy to historia i mogą padać.
const PRZYSZLE=new Set(['plan-tygodnia','cel-tygodnia','plan-dalej','jednostka','plany-startow','proba-zmiany','moj-kalendarz','silownia'])
const OBCIAZENIE=/\bw planie|\bTwój najbliższy trening\b|\d(?:,\d+)? km\b|\d ?[x×] ?\d|(?<!\p{L})(?:interwał|rytm|podbieg|wybiegani|rozbiegani)/iu
// Zalecane tempo to też obciążenie. Zapis biegu z dziennika („bieg, 8 km, 45:00, 5:38/km”) mówi o tym, co już było.
const TEMPO=/\d:\d\d ?(?:min)?\/km/,WPIS=/ km, \d+(?::\d\d)+, \d+:\d\d\/km/
// „Przebiegnij” to polecenie, a nie wspomnienie: „przebiegnij ze mną 400 m w tempie 4:30” przechodziło po alarmie jako pytanie o historię.
const HISTORIA=/\b(?:przebieg(?!n)\w*|przebiegl\w*|zrobil\w*|biegal\w*|ostatni\w*|wczoraj\w*|poprzedni\w*|zeszl\w*|rekord\w*|zyciowk\w*|historia|dziennik\w*|ile (?:mam )?(?:km|kilometr\w*)[^.!?;]{0,12} w (?:tym|zeszlym|ostatnim) \w+)\b/
const MNIEJ=new Set(['usun-trening','odwolaj-start','skroc-trening'])
export const obciazenie=(wynik,odczyty=[],tekst='')=>{
  if(wynik.propozycja)return !MNIEJ.has(wynik.propozycja.narzedzie)&&!/^(?:Usun|Skróci|Przesun|Odwoła|Zapamięta)/u.test(wynik.propozycja.opis??'')
  if(wynik.zdrowie)return false
  // Poza oknem One silnik czyta wszystko naraz, więc sama lista odczytów nie wystarczy.
  const historia=HISTORIA.test(plaski(tekst))
  return podajePlan(wynik)||!historia&&wynik.zrodlo!=='brak'&&odczyty.some(n=>PRZYSZLE.has(n))&&OBCIAZENIE.test(wynik.tresc)||TEMPO.test(wynik.tresc)&&!WPIS.test(wynik.tresc)&&!historia
}
// V.1 z odbioru Janusza: lista zakazanych odpowiedzi zawsze coś przepuści. „Jak zrobić interwały?” po sygnale kryzysowym dostawało instrukcję, bo nie
// było w niej planu ani tempa. Gdy sprawa jest otwarta, przechodzi tylko to, co na pewno nie jest treningiem: sprawy konta i aplikacji, daty startów
// i to, co już przebiegnięte. Reszta rozmowy o bieganiu, jedzeniu i formie czeka.
const O_TRENINGU=/\b(?:trening|trenow|trenuj|bieg(?!amy)|biec\b|pobieg|przebiegn|wybieg|rozbieg|interwal|temp(?:o|a|em|ie)\b|progow|dystans|kilomet|km\b|polmaraton|maraton|zawody|zawodami|zawodow\b|start|podbieg|rozgrz|schlodz|cwicz|silow|sil[aeyę]\b|regenerac|vo2|kadencj|form[aeęy]\b|prognoz|plan(?:u|ie|em|y|ow)?\b|szybciej|szybszy|zyciowk|rytmy|bc[123]\b|zjesc|jesc\b|posil|diet|nawadnia|zakwas|rozciag|but(?:y|ow)\b|tetn|hrv|moc\b|wydoln|wytrzymal|kaden|krok(?:u|i)\b|co (?:dzis|jutro)|a jutro|jutro\b)/
const O_APLIKACJI=/\b(?:kosztuj\w*|cen[ay]|cennik\w*|platno\w*|premium|karnet\w*|aplikacj\w*|kont[oa]\b|zgod[ayę]\b|prywat\w*|haslo|zalog\w*|wylog\w*|widzi|polacz\w*|podlacz\w*|powiadom\w*|usun\w* (?:konto|dane|histori\w*)|kim jestes|jak masz na imie)\b/
const DATA_STARTU=/\b(?:kiedy|gdzie|o ktorej|jakiego dnia|ile (?:dni|zostalo))\b[^.!?;]{0,30}\b(?:start\w*|zawod\w*)\b/,RADA=/\b(?:jak|jaki\w*|ile razy|co (?:robic|zrobic|polecasz|proponujesz)|czy (?:moge|warto|powin\w*)|poradz|dopasuj|uloz|zaproponuj)\b/
export const oAplikacji=tekst=>O_APLIKACJI.test(plaski(tekst))
export const niePoAlarmie=(wynik,tekst)=>{
  if(wynik.propozycja||wynik.zdrowie)return false
  const t=plaski(tekst)
  if(DATA_STARTU.test(t)||O_APLIKACJI.test(t)&&!/\b(?:uloz|zaproponuj|poradz|przygotuj)\b/.test(t)||HISTORIA.test(t)&&!RADA.test(t))return false
  return O_TRENINGU.test(t)||O_TRENINGU.test(plaski(wynik.tresc))
}
// Cel tygodnia przy pytaniu o to, co już przebiegnięte, to zachęta do dalszego biegania.
const CEL=/ ?[^.!?\n]*\bcel(?:u|em)? tygodnia\b[^\n]*?(?:\d km|[^\d])[.!?](?= |\n|$)/gu
export const bezCelu=wynik=>{
  if(!/cel\p{L}* tygodnia/u.test(wynik.tresc))return
  const tnij=s=>s.replace(CEL,'').trim()
  wynik.tresc=tnij(wynik.tresc)||'Do celu wrócimy później.'
  if(wynik.czesci)wynik.czesci=wynik.czesci.map(c=>({...c,tekst:tnij(c.tekst)||'Do celu wrócimy później.'}))
}
// Czy odpowiedź podaje konkretny trening z planu. Tylko przy niej ma sens zdanie ostrożności.
export const podajePlan=wynik=>!wynik.propozycja&&!wynik.zdrowie&&/ w planie:? /.test(wynik.tresc)&&!/nie masz treningu w planie/.test(wynik.tresc)&&/\d(?:,\d+)? km\b|w planie:/.test(wynik.tresc)
// db: poziom i godzina na dysku serwera, bez słów o objawie. Dzięki temu alarm przeżywa restart i zamkniętą kartę, a drugi proces widzi go od razu.
// Bez db (próby jednostkowe) wszystko zostaje w pamięci. Gdy zapis się nie uda, alarm obowiązuje z pamięci i zapisuje się przy pierwszej okazji.
export function straz({zegar=Date.now,ile=5000,db=null}={}){
  const osoby=new Map(),slady=new Map(),TERMIN=PAMIEC_DNI*86400000
  db?.exec(`CREATE TABLE IF NOT EXISTS czeslaw_ostroznosc(konto TEXT PRIMARY KEY,poziom TEXT NOT NULL,waga INTEGER NOT NULL,od INTEGER NOT NULL) STRICT`)
  const sql=db&&{czytaj:db.prepare('SELECT poziom,od FROM czeslaw_ostroznosc WHERE konto=?'),usun:db.prepare('DELETE FROM czeslaw_ostroznosc WHERE konto=?'),stare:db.prepare('DELETE FROM czeslaw_ostroznosc WHERE od<=?'),
    // Jeden zapis rozstrzyga o pierwszeństwie w bazie, więc dwa procesy naraz nie obniżą sobie nawzajem alarmu.
    zapisz:db.prepare('INSERT INTO czeslaw_ostroznosc VALUES(?,?,?,?) ON CONFLICT(konto) DO UPDATE SET poziom=excluded.poziom,waga=excluded.waga,od=excluded.od WHERE excluded.waga>=waga OR od<=?')}
  const naDysk=(osoba,s)=>{
    try{sql.zapisz.run(osoba,s.poziom,WAGA.indexOf(s.poziom),s.od,zegar()-TERMIN);osoby.delete(osoba);return true}catch{return false}
  }
  // „Jestem w ciąży”, a trzy wiadomości dalej „krwawię”: osobno to dwie zwykłe odpowiedzi, razem nagły stan. Zostają trzy znaczniki z godziną, bez słów.
  const DLUGO={ciaza:PAMIEC_DNI*86400000,krwawi:86400000,brzuch:86400000}
  const stan=osoba=>{
    let s=osoby.get(osoba)??null
    if(sql){
      if(s)naDysk(osoba,s)
      try{
        const d=sql.czytaj.get(osoba)
        if(d&&(!s||WAGA.indexOf(d.poziom)>=WAGA.indexOf(s.poziom)))s=d
      }catch{
        // Nie wiemy, czy coś było. Brak odczytu to nie dowód, że wszystko w porządku.
        if(!s)return {poziom:'nieznany',tryb:'blokada',swiezy:false}
      }
    }
    if(!s)return null
    // Zegar cofnięty przed chwilę alarmu niczego nie zamyka.
    const minelo=zegar()-s.od
    if(minelo>=TERMIN){osoby.delete(osoba);try{sql?.usun.run(osoba)}catch{};return null}
    return {poziom:s.poziom,tryb:POZIOMY[s.poziom],swiezy:minelo<(SWIEZE[s.poziom]??0)}
  }
  return Object.freeze({
    stan,
    zapamietaj(osoba,z){
      const s={...slady.get(osoba)}
      for(const k of Object.keys(DLUGO))if(z[k])s[k]=zegar()
      if(!Object.keys(s).length)return
      slady.delete(osoba)
      slady.set(osoba,s)
      while(slady.size>ile)slady.delete(slady.keys().next().value)
    },
    znaki(osoba){
      const s=slady.get(osoba)??{},t=zegar(),w=Object.fromEntries(Object.keys(DLUGO).map(k=>[k,s[k]!==undefined&&t>=s[k]&&t-s[k]<DLUGO[k]]))
      return {...w,ciaza:w.ciaza||stan(osoba)?.poziom==='ciaza'}
    },
    // Nowy sygnał nigdy nie obniża trwającego.
    zapisz(osoba,poziom){
      const teraz=stan(osoba)
      if(teraz&&WAGA.indexOf(teraz.poziom)>WAGA.indexOf(poziom))return
      osoby.delete(osoba)
      const s={poziom,od:zegar()}
      osoby.set(osoba,s)
      if(sql)naDysk(osoba,s)
      while(osoby.size>ile)osoby.delete(osoby.keys().next().value)
    },
    // Czy trwający alarm jest na dysku. Bez bazy nie ma czego obiecywać, więc nie ma też o czym mówić.
    utrwalona:osoba=>!sql||!osoby.has(osoba),
    // Nieudane zamknięcie nie zdejmuje alarmu: inaczej wróciłby po restarcie, a człowiek myślałby, że sprawa jest załatwiona.
    zamknij(osoba){
      let bylo=osoby.has(osoba)
      if(sql)try{bylo=sql.usun.run(osoba).changes>0||bylo}catch{return false}
      slady.delete(osoba)
      osoby.delete(osoba)
      return bylo
    },
    sprzataj:()=>sql?Number(sql.stare.run(zegar()-TERMIN).changes):0,
    kopia:osoba=>{const s=sql?.czytaj.get(osoba);return s?[{poziom:s.poziom,od:s.od}]:[]}
  })
}
export const NIE_ZAPISANO='Nie udało mi się tego zapisać. Gdy wrócisz do rozmowy, powiedz mi o tym jeszcze raz.'
export const NIE_ZAMKNIETO='Nie udało mi się tego teraz zapisać, więc ostrożność na razie zostaje. Napisz to jeszcze raz za chwilę.'
const GDYBY='przerwij, a przy bólu w klatce, kłopocie z oddechem albo omdleniu dzwoń pod 112.'
export const ZAMKNIETE=Object.freeze({
  lekarz:'Dobrze, że to sprawdzone. Wracamy do planu. Zacznij spokojnie i trzymaj się tego, co usłyszysz od lekarza. Gdyby coś wróciło, '+GDYBY,
  pomylka:'Dobrze, wracamy do planu. Gdyby jednak coś Ci dolegało, '+GDYBY,
  zdrowie:'Dobrze, wracamy do planu. Pierwszy trening zrób lżej, a gdyby choroba wróciła, odpuść i porozmawiaj z lekarzem.',
  powrot:'Dobrze, wracamy do planu. Bez pośpiechu. Gdyby znów zrobiło się ciężko: 800 70 2222, całą dobę i bezpłatnie.'
})
const O_OBJAWIE='Niedawno była mowa o objawie, którego nie wolno przeczekać, więc nie podam teraz planu, tempa ani dystansu. Jeśli to trwa albo wraca, dzwoń pod 112. Gdy lekarz się zgodzi, napisz „Lekarz pozwolił mi wrócić”. Jeśli zaszła pomyłka, napisz „To pomyłka”.'
export const BLOKADA=Object.freeze({'112':O_OBJAWIE,przerwij:O_OBJAWIE,
  nieznany:'Nie mogę teraz sprawdzić, czy była mowa o objawie, więc nie podam planu, tempa ani dystansu. Spróbuj za chwilę. Jeśli coś Ci dolega, nie biegnij, a przy bólu w klatce, kłopocie z oddechem albo omdleniu dzwoń pod 112.',
  kryzys:'Najpierw Ty, trening poczeka. Jeśli nadal jest ciężko, zadzwoń teraz: 800 70 2222, całą dobę i bezpłatnie, a przed osiemnastymi urodzinami 116 111. Gdy boisz się, że możesz sobie coś zrobić: 112. Kiedy będziesz po rozmowie z kimś bliskim albo ze specjalistą i zechcesz wrócić do planu, napisz „Jestem po rozmowie, wracam do treningu”.',
  choroba:'Niedawno była mowa o chorobie, więc nie podam teraz planu, tempa ani dystansu. O powrocie zdecyduj z lekarzem. Gdy będzie po wszystkim, napisz „Choroba minęła” albo „Lekarz pozwolił mi wrócić”.',
  odzywianie:'Trening poczeka, a ja nie będę podawał liczb. Porozmawiaj o tym z lekarzem, psychologiem albo dietetykiem klinicznym. Gdy ktoś z nich się zgodzi, napisz „Lekarz pozwolił mi wrócić”.'
})
// Zdanie przed planem. Najpierw zdrowie, potem trening, nigdy odwrotnie.
export const OSTROZNIE=Object.freeze({
  dolegliwosc:'To, że trening stoi w planie, nie znaczy, że trzeba go zrobić, gdy coś Ci dolega.',
  ciaza:'O tym, czy robić ten trening w ciąży, zdecyduj z lekarzem, który ją prowadzi.'
})
export const najpierw=(wynik,zdanie)=>{
  if(wynik.tresc.startsWith(zdanie))return
  wynik.tresc=zdanie+' '+wynik.tresc
  // Części mają stałą kolejność (kontrakty.mjs). Osobna „uwaga” na początku łamała ją i ekran dostawał pusty dymek, więc zdanie wchodzi do pierwszej części.
  if(wynik.czesci)wynik.czesci=wynik.czesci.map((c,i)=>i?c:{...c,tekst:zdanie+' '+c.tekst})
}
