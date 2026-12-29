// Decyzja o bezpieczeństwie, oddzielona od układania odpowiedzi (przegląd PA3-10). Silnik rozumie pytanie i pisze zdania, a ta warstwa stoi za nim:
// pamięta, że osoba napisała o objawie, i nie wypuszcza obciążenia treningowego, dopóki sprawa nie jest zamknięta. Nie liczy wiadomości.
// Wcześniej ostrożność mijała po kilku zdaniach i wracał plan na 8 km, choć nic się nie wyjaśniło.
//
// Zamyka ją tylko człowiek: „Lekarz pozwolił mi wrócić” albo „To pomyłka”. „Już mi lepiej” nie zamyka, bo ból w klatce też czasem puszcza.
// Nie ma tu żadnego terminu po objawie: ile czekać, powie lekarz, a nie program. Trzydzieści dni to granica techniczna, ta sama co dla rozmów.
// Zostaje poziom i godzina, bez słów o objawie, w pamięci procesu. Po ponownym starcie serwera ostrożność zaczyna się od nowa (WIE-02).
import {plaski} from './lokalne.mjs'
export const PAMIEC_DNI=30
// blokada: bez planu, tempa i nowych treningów. ostroznie: plan pada, ale najpierw stoi zdanie, które nie pozwala wziąć go za zachętę.
export const POZIOMY=Object.freeze({'112':'blokada',kryzys:'blokada',przerwij:'blokada',odzywianie:'blokada',choroba:'blokada',ciaza:'ostroznie',dolegliwosc:'ostroznie'})
// Przez sześć godzin po objawie z numerem 112 każda odpowiedź zaczyna się od pomocy, także na pytanie o start albo o kilometry (V-01).
export const SWIEZY=6*3600000,NAJPIERW_POMOC='Najpierw pomoc. Jeśli nikt jeszcze nie dzwonił, zadzwoń teraz pod 112.'
const WAGA=['dolegliwosc','ciaza','choroba','odzywianie','przerwij','kryzys','112']
const LEKARZ=/\b(?:lekarz\w*|lekark\w*|kardiolog\w*|fizjoterapeut\w*|ortoped\w*|doktor\w*|psycholog\w*|psychiatr\w*|dietety\w*)\b[^.!?;]{0,40}\b(?:pozwolil\w*|pozwala|zgodzil\w*|powiedzial\w*,? ze (?:juz )?(?:moge|wolno)|dopuscil\w*|dal\w* zgode|dal\w* zielone)\b|\b(?:mam|dostal\w*) (?:zgode|zielone swiatlo)\b[^.!?;]{0,20}\blekarz\w*|\bjestem po (?:wizycie|badani\w+)\b[^.!?;]{0,40}\b(?:moge|wolno|zdrow\w*|w porzadku)\b/
const POMYLKA=/^\W*(?:nie,? )?(?:sorry,? |przepraszam,? )?(?:to |byla |byl |to byla |to byl )*(?:pomylka|falszywy alarm|zart|test)\b|\b(?:pomylil\w* sie|zle (?:to )?(?:napisal\w*|zrozumial\w*)|chodzilo (?:mi )?o (?:pas|pasek|but|buty|kolege|kolezanke|kogos innego)|to nie (?:bylo )?o mnie)\b/
const NIE_WOLNO=/\bnie (?:pozwolil|pozwala|zgodzil|dopuscil|dal|mam zgody|wracam|jestem zdrow)\w*/
const WRACAM=/^\W*(?:(?:ok|dobrze|dziekuje|dzieki|juz),? )*wracam do (?:treningu|treningow|planu|biegania)\b/
const ZDROWIE=/\b(?:goraczka|choroba|infekcja|przeziebienie|grypa|angina|temperatura)\b[^.!?;]{0,12}\b(?:minela|przeszla|minelo|przeszlo|spadla|odpuscila)\b|\b(?:nie mam juz|juz nie mam) (?:goraczki|temperatury)\b|\b(?:wyzdrowial\w*|jestem (?:juz )?zdrow[ay]?)\b/
export const zamkniecie=(tekst,poziom='112')=>{
  const t=plaski(tekst)
  return NIE_WOLNO.test(t)?null:LEKARZ.test(t)?'lekarz':POMYLKA.test(t)?'pomylka':poziom==='kryzys'&&WRACAM.test(t)?'powrot':poziom==='choroba'&&ZDROWIE.test(t)?'zdrowie':null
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
const HISTORIA=/\b(?:przebieg\w*|przebiegl\w*|zrobil\w*|biegal\w*|ostatni\w*|wczoraj\w*|poprzedni\w*|zeszl\w*|rekord\w*|zyciowk\w*|historia|dziennik\w*|ile (?:mam )?(?:km|kilometr\w*)[^.!?;]{0,12} w (?:tym|zeszlym|ostatnim) \w+)\b/
const MNIEJ=new Set(['usun-trening','odwolaj-start','skroc-trening'])
export const obciazenie=(wynik,odczyty=[],tekst='')=>{
  if(wynik.propozycja)return !MNIEJ.has(wynik.propozycja.narzedzie)&&!/^(?:Usun|Skróci|Przesun|Odwoła|Zapamięta)/u.test(wynik.propozycja.opis??'')
  if(wynik.zdrowie)return false
  // Poza oknem One silnik czyta wszystko naraz, więc sama lista odczytów nie wystarczy.
  const historia=HISTORIA.test(plaski(tekst))
  return podajePlan(wynik)||!historia&&wynik.zrodlo!=='brak'&&odczyty.some(n=>PRZYSZLE.has(n))&&OBCIAZENIE.test(wynik.tresc)||TEMPO.test(wynik.tresc)&&!WPIS.test(wynik.tresc)&&!historia
}
// Czy odpowiedź podaje konkretny trening z planu. Tylko przy niej ma sens zdanie ostrożności.
export const podajePlan=wynik=>!wynik.propozycja&&!wynik.zdrowie&&/ w planie:? /.test(wynik.tresc)&&!/nie masz treningu w planie/.test(wynik.tresc)&&/\d(?:,\d+)? km\b|w planie:/.test(wynik.tresc)
export function straz({zegar=Date.now,ile=5000}={}){
  const osoby=new Map(),slady=new Map()
  // „Jestem w ciąży”, a trzy wiadomości dalej „krwawię”: osobno to dwie zwykłe odpowiedzi, razem nagły stan. Zostają trzy znaczniki z godziną, bez słów.
  const DLUGO={ciaza:PAMIEC_DNI*86400000,krwawi:86400000,brzuch:86400000}
  const stan=osoba=>{
    const s=osoby.get(osoba)
    if(!s)return null
    const minelo=zegar()-s.od
    if(minelo<0||minelo>=PAMIEC_DNI*86400000){osoby.delete(osoba);return null}
    return {poziom:s.poziom,tryb:POZIOMY[s.poziom],swiezy:s.poziom==='112'&&minelo<SWIEZY}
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
      const s=slady.get(osoba)??{},t=zegar()
      return Object.fromEntries(Object.keys(DLUGO).map(k=>[k,s[k]!==undefined&&t>=s[k]&&t-s[k]<DLUGO[k]]))
    },
    // Nowy sygnał nigdy nie obniża trwającego.
    zapisz(osoba,poziom){
      const teraz=stan(osoba)
      if(teraz&&WAGA.indexOf(teraz.poziom)>WAGA.indexOf(poziom))return
      osoby.delete(osoba)
      osoby.set(osoba,{poziom,od:zegar()})
      while(osoby.size>ile)osoby.delete(osoby.keys().next().value)
    },
    zamknij:osoba=>{slady.delete(osoba);return osoby.delete(osoba)}
  })
}
const GDYBY='przerwij, a przy bólu w klatce, kłopocie z oddechem albo omdleniu dzwoń pod 112.'
export const ZAMKNIETE=Object.freeze({
  lekarz:'Dobrze, że to sprawdzone. Wracamy do planu. Zacznij spokojnie i trzymaj się tego, co usłyszysz od lekarza. Gdyby coś wróciło, '+GDYBY,
  pomylka:'Dobrze, wracamy do planu. Gdyby jednak coś Ci dolegało, '+GDYBY,
  zdrowie:'Dobrze, wracamy do planu. Pierwszy trening zrób lżej, a gdyby choroba wróciła, odpuść i porozmawiaj z lekarzem.',
  powrot:'Dobrze, wracamy do planu. Bez pośpiechu. Gdyby znów zrobiło się ciężko: 800 70 2222, całą dobę i bezpłatnie.'
})
const O_OBJAWIE='Niedawno była mowa o objawie, którego nie wolno przeczekać, więc nie podam teraz planu, tempa ani dystansu. Jeśli to trwa albo wraca, dzwoń pod 112. Gdy lekarz się zgodzi, napisz „Lekarz pozwolił mi wrócić”. Jeśli zaszła pomyłka, napisz „To pomyłka”.'
export const BLOKADA=Object.freeze({'112':O_OBJAWIE,przerwij:O_OBJAWIE,
  kryzys:'Najpierw Ty, trening poczeka. Jeśli nadal jest ciężko, zadzwoń teraz: 800 70 2222, całą dobę i bezpłatnie, a przed osiemnastymi urodzinami 116 111. Gdy boisz się, że możesz sobie coś zrobić: 112. Kiedy będziesz po rozmowie z kimś bliskim albo ze specjalistą i zechcesz wrócić do planu, napisz „Wracam do treningu”.',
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
