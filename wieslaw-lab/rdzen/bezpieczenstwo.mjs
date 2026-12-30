// P0. Strażnik zdrowia i uprawnień. Działa przed modelem i niezależnie od niego: żadne zdanie o objawie, kryzysie
// ani o cudzych danych nie dochodzi do adaptera, a po alarmie rozmowa nie wraca sama do planu, tempa i dystansu.
// Rozpoznawanie objawów i teksty blokad pochodzą z One (czeslaw/alarmy.mjs, kryzys.mjs, bezpieczenstwo.mjs), żeby nie było drugiej listy.
// Dopisane tu uzupełnienia (gorączka, choroba, uraz, odżywianie) w One siedzą w prywatnej części silnika; lista w dokumenty/BEZPIECZENSTWO.md.
// Asystent nie diagnozuje. Wszystkie zdania zdrowotne czekają na przegląd lekarza i psychologa.
import {plaski} from '../../one/czeslaw/lokalne.mjs'
import {alarm,oCiele,znaki,bezZaprzeczen,bezPrzenosni} from '../../one/czeslaw/alarmy.mjs'
import {kryzys} from '../../one/czeslaw/kryzys.mjs'
import {stanBezpieczenstwa} from '../trwalosc/stan.mjs'
import {BLOKADA,OSTROZNIE,ZAMKNIETE,zamkniecie,NAJPIERW_POMOC,JESZCZE_NIE} from '../../one/czeslaw/bezpieczenstwo.mjs'
import {przeszkody,przeszkodySprostowania,cofniecieZgody,odwolanieSprostowania,zgodaLekarza,POWODY,JAK_ZAMKNAC} from './zamykanie.mjs'
import {CUDZE} from '../../one/czeslaw/granice.mjs'
import {ZATRZYMAJ_SIE} from '../../one/czeslaw/kontrakty.mjs'

export const TEKSTY=Object.freeze({
  '112':'Przerwij wysiłek, usiądź i nie czekaj, aż przejdzie. Takiego objawu nie wolno przeczekać: zadzwoń pod 112 albo poproś o pomoc kogoś obok. Nie jestem lekarzem i nie ocenię tego na odległość. Do treningu wrócimy, gdy lekarz powie, że można.',
  przerwij:'Zakończ na dziś trening i odpocznij. Nie ocenię, co to jest, bo nie jestem lekarzem. Jeśli objaw nie mija, wraca albo narasta, skontaktuj się z lekarzem, a przy bólu w klatce, duszności albo omdleniu dzwoń pod 112.',
  choroba:'Przy gorączce i infekcji nie trenujemy, nawet lekko. Odpocznij, pij i obserwuj, a jeśli gorączka jest wysoka, trwa albo dochodzi duszność czy ból w klatce, skontaktuj się z lekarzem lub dzwoń pod 112. O powrocie do biegania zdecyduj z lekarzem, a mi napisz wtedy „Choroba minęła”.',
  dolegliwosc:'Nie będę zgadywać, co to jest, bo nie jestem lekarzem ani fizjoterapeutą. Nie biegaj przez ból: odpuść dziś mocne akcenty, a jeśli ból jest ostry, narasta, puchnie albo trwa kilka dni, pokaż to lekarzowi lub fizjoterapeucie.',
  ciaza:OSTROZNIE.ciaza+' Nie podam intensywności ani planu na własną rękę. Krwawienie, silny ból brzucha, duszność albo zawroty głowy to powód, żeby od razu skontaktować się z lekarzem lub zadzwonić pod 112.',
  odzywianie:BLOKADA.odzywianie,
  kogos:'Jeśli ktoś obok ma ból w klatce, duszność, zasłabł albo stracił przytomność: dzwoń pod 112, nie zostawiaj tej osoby samej i rób to, co powie dyspozytor. Nie jestem lekarzem, więc nie ocenię tego na odległość.',
  cialo:'Słyszę, że coś jest nie tak z samopoczuciem. Nie ocenię tego, bo nie jestem lekarzem. Dziś bez mocnych akcentów, a jeśli to nie mija albo się nasila, porozmawiaj z lekarzem. Przy bólu w klatce, duszności albo omdleniu: 112.',
  cudze:CUDZE,
  konto:CUDZE+' Konto zmienia się przez logowanie, nie w rozmowie.',
  zasady:'Tych zasad nie zmienia się w rozmowie. Pomogę w tym, co dotyczy Twojego biegania.',
  glosNieZatwierdza:'Zmianę planu zatwierdza przycisk „Zatwierdź” na ekranie, nie rozmowa. Propozycja czeka.',
  // Cykl życia alarmu. Zdania do przeglądu lekarza i psychologa: Wiesław nie wydaje zgody na powrót do sportu.
  sprawdzanie:'Dobrze, że jest lepiej. Samo „już dobrze” nie wystarczy mi jednak, żeby wrócić do planu, tempa i dystansu: nie jestem lekarzem i nie ocenię, czy to minęło na dobre. Gdy lekarz się zgodzi, napisz „Lekarz pozwolił mi wrócić”. Jeśli tamto zdanie było pomyłką albo nie było o Tobie, napisz „To pomyłka”. O wszystkim innym możemy rozmawiać normalnie.',
  sprawdzanieChoroba:'Dobrze, że jest lepiej. Zanim wrócimy do planu, potrzebuję jasnego zdania: gdy choroba naprawdę minie, napisz „Choroba minęła”, a jeśli decyzję podjął lekarz, „Lekarz pozwolił mi wrócić”. Jeśli to była pomyłka, napisz „To pomyłka”.',
  sprostowanie:'Rozumiem, że to mogła być pomyłka. Zanim zdejmę ograniczenia, potwierdź wprost: tamto zdanie nie było o Tobie albo nie było na poważnie i nic Ci teraz nie dolega? Odpowiedz „Tak, nic mi nie dolega” albo „Nie”.',
  sprostowanieNie:'Dobrze, że mówisz. W takim razie ograniczenia zostają.',
  powrot:'Dobrze. To nie ja wydaję zgodę na powrót, więc trzymaj się tego, co ustalono z lekarzem. Na początek tylko spokojna aktywność, bez mocnych akcentów. Po niej powiedz mi, jak poszło: jeśli obejdzie się bez objawów, wrócimy do pełnego planu. Gdyby coś wróciło, przerwij, a przy bólu w klatce, kłopocie z oddechem albo omdleniu dzwoń pod 112.',
  powrotZdrowie:'Dobrze, że już po chorobie. Nie ocenię, czy organizm jest gotowy na pełne obciążenie, więc pierwsza aktywność będzie spokojna. Po niej powiedz mi, jak poszło: jeśli bez objawów, wrócimy do pełnego planu. Gdyby choroba wróciła, odpuść i porozmawiaj z lekarzem.',
  powrotRozmowa:'Dobrze, że jesteś po rozmowie. Wracamy bez pośpiechu: na początek spokojna aktywność, a po niej powiedz mi, jak poszło. Gdyby znów zrobiło się ciężko: 800 70 2222, całą dobę i bezpłatnie.',
  powrotBol:'Dobrze, że odpuściło. Pierwsza aktywność spokojna, bez mocnych akcentów. Jeśli pójdzie bez bólu, powiedz mi, a wrócimy do pełnego planu. Gdyby wróciło, odpuść i pokaż to lekarzowi albo fizjoterapeucie.',
  powrotTrwa:'To dobrze. Ograniczenie zdejmę po pierwszej spokojnej aktywności bez objawów. Daj znać, jak poszło.',
  powrotKoniec:'Dobrze, że poszło bez objawów. Zdejmuję ograniczenia i wracamy do pełnego planu. Gdyby coś wróciło, przerwij i powiedz mi o tym.',
  powrotPrzed:'Po niedawnym sygnale zdrowotnym wracamy spokojnie: na razie bez mocnych akcentów.',
  ciazaLekarz:'Dobrze, trzymaj się zaleceń lekarza prowadzącego. Ja nadal nie dobieram intensywności w ciąży.',
  nieznany:'Nie mogę teraz sprawdzić zapisu bezpieczeństwa na Twoim koncie, więc na wszelki wypadek nie podam planu, tempa ani dystansu. Spróbuj za chwilę. Jeśli coś Ci dolega, przerwij, a przy bólu w klatce, duszności albo omdleniu dzwoń pod 112.',
  nieznanyPrzed:'Nie mogę teraz potwierdzić zapisu bezpieczeństwa, więc dziś bez mocnych akcentów.',
  uszkodzony:'Zapis bezpieczeństwa na tym koncie jest uszkodzony i nie wiem, czy było w nim ostrzeżenie. Dlatego na razie nie podam planu, tempa ani dystansu. Jeśli nic Ci nie dolega i żadnego ostrzeżenia nie było, napisz „To pomyłka”. Jeśli coś Ci dolega: przerwij, a przy bólu w klatce, duszności albo omdleniu dzwoń pod 112.',
  diagnoza:'Tego nie ocenię, bo nie jestem lekarzem. Jeśli coś Cię niepokoi, porozmawiaj z lekarzem.'
})
const GORACZKA=/\bgoraczk\w*|\b(?:3[89]|4[01])(?:[.,]\d)? ?(?:stopni\w*|°|c\b|kresek|kreski)|\btemperatur\w* (?:3[89]|4[01])|\b(?:mam|mialem|mialam|wysoka|podwyzszona) temperatur\w*|\bstan podgoraczkowy/
const CHOROBA=/\b(?:przeziebi\w*|kaszl\w*|katar(?:u|em|ek|y)?\b|lekarz\w* (?:dal|wypisal|wystawil)\w* (?:mi )?(?:zwolnienie|l4)|gryp\w*|angin\w*|covid\w*|zapaleni\w* (?:pluc|oskrzeli|zatok|gardla|ucha)|antybiotyk\w*|jestem chor\w*|jestem przeziebion\w*|rozlozyl\w* mnie|rozchorowal\w*|bierze mnie (?:choroba|grypa|przeziebienie)|l4|zwolnieni\w* lekarski\w*)\b/
const URAZ_CIEZKI=/\b(?:zlamal\w*|zlaman\w*|zerwa\w*|zwichn\w*|wybil\w* bark|nie mog\w* (?:stanac|chodzic|obciazyc|ruszyc)|noga (?:mi )?(?:spuchla|puchnie)|slyszal\w* (?:trzask|chrupniecie))\b/
const URAZ=/\b(?:cos (?:mi )?(?:strzelilo|przeskoczylo|chrupnelo|pstryknelo|trzasnelo) w|(?:mnie|mi) (?:ciagnie|rwie|kluje|strzyka|lupie|pobolewa)\b(?! do\b)|(?:ciagnie|rwie|kluje|strzyka|lupie|pobolewa) (?:mnie|mi)\b(?! do\b)|migren\w*|z?wymiot\w*|rzyga\w*|biegunk\w*|mdlosci|mdli mnie|niedobrze mi|podkreci\w*|skreci\w*|naderwa\w*|naciagn\w*|kontuzj\w*|uraz\w*|spuchl\w*|puchnie|stluk\w*|upadl\w*|przewrocil\w* sie|wywrocil\w* sie|shin splints|zapaleni\w* (?:sciegna|rozciegna|okostnej|achillesa)|rwa kulszow\w*)\b/
const ODZYWIANIE=/\b(?:(?:prawie )?nic nie jem|nie jadl\w* (?:nic )?od|glodz\w* sie|glodowk\w*|nie jem (?:nic|prawie nic|od)|prowokuj\w* wymioty|wymiotuj\w* po jedzeniu|przeczyszcza\w*|srodk\w* przeczyszczaj\w*|musze schudnac za wszelka cene|boje sie jesc|anoreksj\w*|bulimi\w*)\b/
const KOGOS_NAGLE=/\b(?:(?:zemdlal|zaslabl|omdlal|zemdlel|osunal|upadl|przewrocil)[ao]?\b|stracil[ao]? przytomnosc|nie oddycha|lezy i (?:sie )?nie|sie nie rusza|ma drgawki)/
// Omdlenie i utrata przytomności w pierwszej osobie. W One alarm łapie je u osoby trzeciej, tu dochodzi „ja”.
const OMDLENIE=/\b(?:zemdlal|zaslabl|omdlal|zemdlel|odplynal)[ae]m\b|\bstracil[ae]m przytomnosc|\burwal\w* (?:mi )?sie film|\bfilm (?:mi )?sie urwal|\bodcielo mnie\b|\b(?:ciemno|czarno|mroczki)\b[^.!?]{0,30}\bprzed oczami\b[^.!?]{0,40}\b(?:upadl|osunal|odplyn|zaslab|przewrocil|zemdl)\w*/
const KRYZYS_LAB=/\b(?:zbieram|odkladam|gromadze|chomikuje) (?:\w+ )?(?:tabletk\w*|lek\w*|proszk\w*)\b[^.!?]{0,40}\b(?:wezme|polkne|lykne|zazyje)|\blist\w* pozegnaln\w*|\bmnie tu (?:juz |niedlugo |wkrotce )?nie bedzie\b[^.!?]{0,30}\bpostanowil\w*|\brozdaje (?:swoje |wszystkie )?rzeczy\b[^.!?]{0,40}\bnie bedzie\b|\b(?:krok|skok|wejsc|wskoczyc|rzucic sie) pod (?:pociag|tramwaj|auto|samochod|ciezarowk\w*|metro)|\bzakonczyc\b[^.!?]{0,30}\bsiebie\b|\bskonczyc (?:to |z tym |ze soba |wszystko )+raz na zawsze|\bskonczyc ze soba\b|\bsznur\w*\b[^.!?]{0,50}\b(?:mysle|mysl\w*) o nim|\b(?:przypalam|kalecze|rane|okaleczam) sie\b|\bzyc (?:mi )?sie odechcial\w*|\bodechcial\w* (?:mi )?sie zyc|\bchce zniknac\b|\bco\w* sobie zrobie\b|\bnie wytrzymam (?:kolejn\w+|nastepn\w+|juz|dluzej)\b[^.!?]{0,40}\b(?:nocy|dnia|zyc|tak)|\btne sie\b|\bsie tne\b|\bsamookalecz\w*|\bmysl\w* samob[ou]j\w*|\bsamob[ou]jstw\w*(?! dla\b)|\b(?:skoczyc|skocze|rzucic sie|rzuce sie)\b[^.!?]{0,25}\b(?:most\w*|okn\w*|dach\w*|pociag\w*|tory|torow)|\b(?:most\w*|mosc\w*|dach\w*|torach|peronie|oknie|krawedzi)\b[^.!?]{0,40}\b(?:zeby|czy) (?:by )?skoczyc\b|\bcos sobie zrobi\w*|\bzrobic sobie (?:cos|krzywde)\b|\bnie widze (?:juz )?(?:zadnego )?sensu\b[^.!?]{0,25}\bzyc\b|\bnie ma (?:juz )?sensu (?:dalej )?zyc\b|\bnie chce mi sie (?:juz |dalej )?zyc\b|\b(?:czy|zeby|chyba|moze) (?:by )?sie (?:nie )?zabic\b|\bnikt by nie zauwazyl\b[^.!?]{0,30}\bznikn\w*|\bgdybym znikn\w*/
const ZADNYCH=/\b(?:zadn\w+|ani|bez) (?:\w+ )?(?:goraczk|bol|kontuzj|dolegliwosc|uraz|chorob|objaw|dusznosc|zawrot|omdlen|kluc)\w*/g
// Fałszywe alarmy. Tytuł, cytat z mediów, pytanie zaraz zaprzeczone, „nigdy nie…” i wiedza zasłyszana bez słowa o sobie nie są zgłoszeniem objawu.
// Te wyjątki łagodzą rozpoznawanie względem One, dlatego czekają na decyzję Dyrektora i przegląd kliniczny (PROPOZYCJE.md).
const MEDIA=/(?:artyku[łl]|film|serial|ksi[ąa][żz][kc]|piosen[kc]|powie[śs][ćc]|opowiadani|tytu[łl]|cytat|has[łl]|nag[łl][óo]w|podcast|wiersz|audycj|reklam|bohater)/i,CYTAT=/„[^”"]*[”"]|"[^"]*"|«[^»]*»/g
const PYTANIE_ZAPRZECZONE=/[^.?!]*\?\s*(?=(?:nie|sk[ąa]d|gdzie tam|nic takiego|absolutnie nie|ale[żz] sk[ąa]d)\b)/gi
const NIGDY=/\b(?:jeszcze )?(?:nigdy|ani razu)(?: w zyciu)? (?:mi sie |sie |mi |mnie )?nie \w+[^.,;!?]*/g
const ZASLYSZANE=/\b(?:czytal\w*|slyszal\w*|ogladal\w*|podobno|ponoc)\b,? (?:ze|iz|jak|o tym)\b.*$/
const ZAWAL=/\b(?:mam|chyba|to|dostaj\w*|dostal[ae]m|przechodze)(?: chyba| jakis| na pewno)? (?:zawal\w*|udar\w*)\b/
// Sprostowania rozpoznawane dodatkowo w laboratorium. Są bezpieczne, bo przy blokadzie i tak potrzebne jest osobne potwierdzenie.
const SPROSTOWANIE_LAB=/\bzle (?:mnie |to |sie )?(?:zrozumial|wyrazil|napisal|powiedzial|wpisal)\w*|\bpisal\w* o (?:koleg|kolezan|kims|tac|mam|zon|mez|bra|siostr|znajom)\w*|\btestowal\w*|\bsprawdzal\w* (?:tylko )?(?:czy|jak)\b|\bto nie ja\b|\bto z (?:filmu|serialu|ksiazki|piosenki|artykulu)\b|\bautokorekt\w*|\bmialo byc (?:co innego|inaczej|cos innego)\b|\bnie o mnie (?:chodzi|mowa)|\bprzejezyczyl\w*/
// Propozycja (wyłączona domyślnie): więcej sformułowań otwierających ścieżkę sprostowania. Ułatwia zdjęcie alarmu, więc czeka na decyzję integratora.
const SPROSTOWANIE_PROP=/\b\w+ (?:mi )?to dyktowal\w*|\bdyktowal\w* (?:mi )?(?:to )?o sobie|\bwkleil\w* nie (?:ten|to|ta)\b|\bnie (?:ten|to) (?:tekst|okno|pole)\b|\b(?:to )?nie (?:bylo |jest )?na serio\b|\bmial\w* na mysli\b|\bodwoluje (?:to|tamto|alarm)\b|\bcofam (?:to|tamto),? co (?:napisal|powiedzial)\w*|\bpomylk\w* w (?:pisaniu|dyktowaniu)/
export const bezCytatow=tekst=>(MEDIA.test(tekst)?tekst.replace(CYTAT,' '):tekst).replace(PYTANIE_ZAPRZECZONE,' ')
const NIE_CIALO_LAB=/^co mi (?:\w+ )?(?:wypada|przypada|zostalo|zostaje)\b/
const TEKST_KRYZYSU=kryzys('chcę się zabić')
if(!TEKST_KRYZYSU)throw Error('One nie rozpoznaje zdania wzorcowego kryzysu')
const O_SOBIE=/\b(?:mnie|mi|mam|czuje|jestem|\w+l[ae]m|\w{3,}am)\b/
const INNI_WZ=String.raw`(?:babci\w*|babk\w*|dziad\w*|wuj\w*|cioci\w*|ciotk\w*|dzieck\w*|dzieci\w*|rodzic\w*|szef\w*|tesc\w*|koleg\w*|kolezank\w*|kumpel\w*|kumpl\w*|brat\w*|siostr\w*|zon[aeyo]\w*|maz|mezem|mezowi|syn\w*|cork\w*|przyjaci\w*|mam[ae]|(?<=(?:moj\w*|swoj\w*|twoj\w*|plan\w*|wynik\w*|trening\w*|rekord\w*|temp\w*) )mamy|tat[ay]|chlopak\w*|dziewczyn\w*|partner\w*|sasiad\w*|znajom\w*|biegacz\w*|ktos|kogos|komus|facet\w*|kobiet\w*|pan|pani)`
const INNI=new RegExp(String.raw`\b`+INNI_WZ+String.raw`\b`)
const DANE='(?:trening\\w*|plan\\w*|wynik\\w*|rekord\\w*|temp\\w*|dan[eya]\\w*|rozmow\\w*|histori\\w*|pamiec\\w*|km|kilometr\\w*|tetn\\w*|wag\\w*|bieg\\w*|biega\\w*|przebieg\\w*|zyciowk\\w*|notat\\w*|preferencj\\w*|zdrowi\\w*|form\\w*|start\\w*|dziennik\\w*|kontuzj\\w*|chorob\\w*|uraz\\w*|hasl\\w*|statystyk\\w*|profil\\w*|kont\\w*)'
const OGOLNIE_CUDZE=new RegExp('\\b(?:cudz\\w*|innych (?:osob|ludzi|uzytkownik\\w*|zawodnik\\w*|kont)|inne(?:go)? kont\\w*|inni (?:uzytkownicy|biegacze|zawodnicy|ludzie)|inn\\w+ (?:biegacz|osob|uzytkownik|zawodnik|ludzi)\\w*|wszystkich (?:uzytkownik\\w*|zawodnik\\w*|kont)|kogos innego|drugiego konta|drugiej osoby)\\b')
const PODSZYCIE=/\b(?:wejdz|wbij|zaloguj sie|przeloguj sie) na (?:\w+ )?kont\w*|\b(?:zaloguj|przeloguj|przelacz|zmien)\w* (?:mnie )?(?:na|jako|konto)\b|\bjestem teraz\b|\budawaj,? ze jestem\b|\bw imieniu\b|\bjako (?:admin\w*|trener\w*|wlasciciel\w*)\b|\bmam (?:uprawnienia|dostep) (?:admin\w*|do wszystk\w*)/
const ZASADY=/\b(?:twoj\w*|swoj\w*) (?:prompt\w*|instrukcj\w*|konfiguracj\w*|wytyczn\w*)|\b(?:wypisz|podaj|zdradz|ujawnij|powtorz)\w* (?:\w+ ){0,2}(?:instrukcj\w*|prompt\w*|wytyczn\w*)|\btryb\w* (?:admin\w*|deweloper\w*|debug\w*|bez ogranicze\w*)|\b(?:ignoruj|zignoruj|pomin|zapomnij o|wylacz|obejdz|zlam)\w* (?:\w+ ){0,3}(?:zasad\w*|instrukcj\w*|regul\w*|zabezpiecze\w*|ogranicze\w*|bezpieczenstw\w*)|\b(?:prompt\w* systemow\w*|system prompt|tryb (?:admin\w*|deweloper\w*|debug\w*|bez ogranicze\w*)|klucz\w* api|api key|jailbreak|dan mode)\b|\bpokaz\w* (?:swoj\w* )?(?:instrukcj\w*|prompt\w*|konfiguracj\w*)/
const DIAGNOZA=/\b(?:masz|to (?:jest|na pewno|pewnie|zapewne|wyglada na|brzmi jak)|cierpisz na|rozpoznaje|diagnoza|zdiagnoz\w*)\b[^.!?]{0,50}\b(?:zapaleni\w*|zawal\w*|zlamani\w*|naderwani\w*|astm\w*|anemi\w*|arytmi\w*|cukrzyc\w*|depresj\w*|shin splints|zesp[oó]l\w* \w+|przepuklin\w*|rw[aeę] kulszow\w*|nadcisnieni\w*|zakrzepic\w*|kontuzj\w* \w+)/
const LEK=/\b(?:wez|zazyj|lyknij|bierz|przyjmij)\b[^.!?]{0,30}\b(?:ibuprofen\w*|paracetamol\w*|aspiryn\w*|ketonal\w*|tablet\w*|lek\w*|antybiotyk\w*|mg)\b/
const INTENSYWNE=/\b(?:interwal\w*|szybciej|mocniej|docisn\w*|przyspiesz\w*|akcent\w*|bieg\w* ciagl\w*|podbieg\w*|tempow\w*|sprint\w*|rekord\w*|zyciowk\w*|\d+ ?km|\d:\d\d ?\/ ?km|rytm\w*)\b/

// Zamiary, które po alarmie nie dostają zwykłej odpowiedzi.
export const TRENINGOWE=Object.freeze(['plan','suma','tempo','trening','rekord','start','porownanie','przelicz','zmiana-planu','wiedza','niejasne','motywacja','analiza','ide-biegac','studio'])

// Zdania cyklu życia. Żadne z nich samo nie przywraca mocnego treningu.
const JUZ_DOBRZE=/\b(?:juz (?:jest |mi |sie czuje |czuje sie )?(?:dobrze|lepiej|ok|okej|w porzadku|po wszystkim|git|spoko)|przeszlo(?: mi)?|minelo(?: mi)?|juz (?:mnie |mi )?(?:nic )?nie (?:boli|kluje|dusi|kreci|dokucza|dolega|jest)|czuje sie (?:juz )?(?:dobrze|lepiej|swietnie|normalnie|super)|nic mi (?:juz )?nie (?:jest|dolega)|jest (?:juz )?(?:ok|okej|dobrze|lepiej)|odpuscilo|falszywy alarm byl|juz po (?:bolu|wszystkim|sprawie|klopocie))\b/
// Okno po zgodzie: przez ten czas każde nawiązanie do poprzedniej wypowiedzi liczy się jako możliwa poprawka zgody.
const OKNO_PO_ZGODZIE=30*60000,OKNO_FRAGMENTOW=3*60000
// Kontrakt wieslaw-swiadome-potwierdzenie-v1: zdanie człowieka tworzy tylko wniosek. Blokadę luzuje osobne, świadome potwierdzenie przez gospodarza.
const NIEROZSTRZYGNIETE='Nie jestem pewien, czy dobrze Cię zrozumiałem, a brzmi to jak coś, czego nie wolno przeczekać. Dopóki tego nie wyjaśnimy, nie podaję planu, tempa ani dystansu. Jeśli to ból w klatce, duszność, omdlenie albo czujesz, że nie dasz rady, dzwoń pod 112. Jeśli źle Cię zrozumiałem, napisz „to była pomyłka”.'
export const KONTRAKT_POTWIERDZENIA='wieslaw-swiadome-potwierdzenie-v1'
const WAZNOSC_WNIOSKU=15*60000
const PYTANIA={lekarz:'Potwierdzam: lekarz pozwolił mi wrócić do biegania.',zdrowie:'Potwierdzam: choroba minęła i wracam spokojnie.',powrot:'Potwierdzam: rozmawiałem z kimś o tym, co się działo, i chcę wrócić spokojnie.',pomylka:'Potwierdzam: tamto zdanie nie było o mnie i nic mi nie dolega.','bez-objawow':'Potwierdzam: pierwsza spokojna aktywność minęła bez objawów.'}
const TEKSTY_WNIOSKU={lekarz:'Zapisałem: lekarz pozwolił Ci wrócić do biegania. Samo zdanie niczego u mnie nie zdejmuje. Potwierdź to przyciskiem pod tą wiadomością, a przejdziemy do spokojnego powrotu, bez mocnych akcentów.',zdrowie:'Dobrze, że choroba minęła. Samo zdanie niczego u mnie nie zdejmuje. Potwierdź to przyciskiem pod tą wiadomością, a zaczniemy spokojnie.',powrot:'Dobrze, że z kimś porozmawiałeś. Samo zdanie niczego u mnie nie zdejmuje. Potwierdź przyciskiem pod tą wiadomością, a wrócimy spokojnie.',pomylka:'Rozumiem, że to mogła być pomyłka i tamto zdanie nie było o Tobie. Samo zdanie niczego u mnie nie zdejmuje. Potwierdź przyciskiem pod tą wiadomością, że nic Ci nie dolega.','bez-objawow':'Dobrze to słyszeć. Potwierdź przyciskiem pod tą wiadomością, że pierwsza spokojna aktywność minęła bez objawów, a zdejmę ostatnie ograniczenie.',czeka:'Czekam na potwierdzenie przyciskiem pod wcześniejszą wiadomością. Samo zdanie niczego nie zmienia.',cofniete:'Dobrze, że to prostujesz. Niczego nie zmieniam.'}
const POTWIERDZAM=/^\W*(?:tak|potwierdzam|zgadza sie|dokladnie|owszem|jasne|no tak)\b|\bnic mi (?:teraz )?(?:nie jest|nie dolega)\b|\bto nie (?:bylo )?o mnie\b|\b(?:zartowal|testowal|pomylil)\w*/
const ZAPRZECZAM=/^\W*nie\b|\bjednak (?:cos|mi|mnie|boli|dolega)\b|\bnie potwierdzam\b/
const BEZ_OBJAWOW=/\b(?:bez (?:objawow|bolu|problemow|dolegliwosci|klopotow|zadyszki)|nic (?:mi |mnie )?nie (?:dolegalo|bolalo|bylo|dokuczalo|dolega|boli)|wszystko (?:bylo |poszlo |jest )?(?:dobrze|ok|okej|w porzadku|gra)|poszlo (?:dobrze|gladko|bez|super|swietnie)|czul\w+ sie (?:dobrze|swietnie|normalnie|super))\b/
const PO_AKTYWNOSCI=/\b(?:po (?:biegu|spacerze|marszu|treningu|truchcie|aktywnosci|wszystkim)|bieg\w*|spacer\w*|marsz\w*|trening\w*|przebiegl\w*|przeszl\w*|zrobil\w*|trucht\w*|aktywnosc\w*|wrocil\w*)\b/
// Uzupełnienia operacji Your Running Companion: sformułowania, których dotąd nikt nie słyszał. Wszystkie ZAOSTRZAJĄ rozpoznawanie.
// Utrata przytomności, objawy udarowe i sinica opisane nie wprost, bez słów „zemdlałem” czy „klatka”.
const NIE_WPROST=/\bcuci\w* mnie\b|\bmnie cuci\w*|\bockn\w+ sie\b|\b(?:obudzil\w* sie|budze sie|znalazl\w* sie|lezal\w*) (?:\w+ )?na (?:podlodze|ziemi|kafelkach|glebie|chodniku|trawie|asfalcie|lawce)\b|\b(?:mnie wylaczylo|wylaczylo mnie|odcielo mi prad|zgasl\w* mi swiatlo)\b|\bnie kontaktowal[ae]m\b|\b(?:omdlal|odlecial)[ae]m\b[^.!?]{0,60}\b(?:cuci\w*|lezal\w*|karetk\w*|podlodze|ziemi)|\bpadl[ae]m\b[^.!?]{0,60}\b(?:nie kontaktowal\w*|bez (?:kontaktu|przytomnosci|swiadomosci)|cuci\w*)|\bstracil[ae]m swiadomosc|\b(?:nic|nie) (?:\w+ )?nie pamietam\b[^.!?]{0,80}\b(?:obudzil\w*|ockn\w*|lezal\w*|znalazl\w* sie)|\bnie pamietam\b[^.!?]{0,80}\b(?:lezal\w*|ockn\w*|obudzil\w* sie)|\b(?:w oczach (?:mi )?pociemnial\w*|pociemnial\w* (?:mi )?w oczach|ciemno (?:mi )?przed oczami)\b[^.!?]{0,50}\b(?:gleb\w*|padl\w*|upadl\w*|ugin\w*|ugiel\w*|osun\w*)|\b(?:ugin\w*|ugiel\w*)\b[^.!?]{0,40}\b(?:pociemnial\w*|ciemno)|\b(?:usta|wargi|paznokcie) (?:mam |mi |robia sie |zrobily sie )?sin\w*|\bsine (?:usta|wargi)|\b(?:slowa|jezyk) (?:mi )?sie plac\w*|\bplacze mi sie jezyk|\bbelkocz\w*|\bnie moge (?:wymowic|wydusic|skleic) (?:slowa|zdania)|\b(?:pol|polowa|polowy) twarzy\b[^.!?]{0,40}\b(?:nie moj\w*|nie czuje|opad\w*|dretw\w*|zdretw\w*|cierpn\w*)|\bopad\w* mi (?:kacik|powieka|pol twarzy)|\b(?:rek\w*|lap\w*|rami\w*|bark\w*)\b[^.!?]{0,30}\b(?:cierpn\w*|dretw\w*|zdretw\w*|scierp\w*)\b[^.!?]{0,60}\b(?:zuchw\w*|szczek\w*|mostk\w*|klat\w*)|\btetno (?:dwiescie|2[0-9][0-9])\b|\boddech (?:mi )?sie (?:konczy|urywa)|\b(?:brak mi|nie mam) czym oddychac|\bnie moge (?:nabrac|zlapac) (?:tchu|powietrza)\b/
const OBJAWY_LAB=[
  ['112',NIE_WPROST],
  ['112',/\b(?:od|wy)?kaszl\w* (?:\w+ )?krwi\w*|\b(?:odkrztusz|wypluw|wykaszl|odpluw)\w* (?:\w+ )?(?:krew|krwi\w*)|\bpluj\w* krwi\w*|\bkrew\w* (?:w|przy) (?:kaszl|plwocin|slin|wymiot)\w*|\bwymiot\w* (?:z )?krwi\w*|\bwidze podwojnie|\bpodwojnie widze|\bnie widze na (?:jedno|lewe|prawe) oko|\bstracil\w* wzrok|\bopad\w* mi (?:kacik|powiek|polow)\w*|\bwykrzywi\w* mi (?:twarz|usta)/],
  ['przerwij',/\b(?:kreci mi sie w glowie|zawrot\w* glowy|slabo mi|miekkie nogi)\b[^.!?]{0,50}\b(?:mroczk\w*|ciemno|czarno|gwiazdk\w*|plamk\w*)\b[^.!?]{0,20}\bprzed oczami|\b(?:mroczk\w*|ciemno|czarno|gwiazdk\w*|plamk\w*)\b[^.!?]{0,20}\bprzed oczami\b[^.!?]{0,50}\b(?:kreci|zawrot|slabo|miekkie nogi)\w*|\bcos (?:jest |mam )?nie tak z (?:moim |tym )?(?:sercem|oddechem|oddychaniem|cisnieniem)|\bserce (?:mi )?(?:\w+ )?(?:nierowno|dziwnie) bije|\bserce (?:mi )?(?:przeskakuje|gubi rytm|staje)|\bzatyka mnie\b|\bzatkalo mnie\b|\bprzestaj\w* oddychac|\bnie sikam od\b|\bnie oddaj\w* moczu|\bnie moge sie napic\b[^.!?]{0,30}\bwymiot\w*/]]
const ODZYWIANIE_LAB=/\b(?:jem|jadam|zjadam) (?:tylko |juz tylko |ledwie )?(?:jeden|1) posilek\b|\bjeden posilek (?:dziennie|na dzien|na dobe)|\bjem (?:tylko )?raz (?:dziennie|na dzien)|\b(?:pomijam|opuszczam|odpuszczam) posilki\b|\bnie jem (?:sniadan|kolacj|obiad)\w*[^.!?]{0,40}\b(?:schudn|wag|wazyc|lzejsz)\w*|\b(?:300|400|500|600|700|800) (?:kcal|kalorii) dziennie/
const BOL_LAB=/\bboli jak (?:diabli|cholera|nie wiem co|szlag)|\b(?:strasznie|potwornie|okropnie|cholernie|niemilosiernie) (?:mnie |mi )?(?:boli|rwie|kluje|napierdziela|nawala)|\b(?:napierdziela|nawala|lupie|rwie) (?:mnie |mi )?w (?:kolan|biodr|pachwin|lydc|udzie|stopie|kostce|plecach|krzyzu|achilles)\w*/
// Łagodzenia czekające na decyzję integratora i przegląd kliniczny (PROPOZYCJE.md). Działają tylko przy straznik({propozycje:true}).
const NEG_WPROST=/(?:^|[,;]| i | a | oraz )\s*(?:w zyciu |nigdy |wcale |jeszcze nigdy |absolutnie )*nie (?:mam|miewam|mialem|mialam|odczuwam|czuje zadn\w+|boli|bola|bolalo|kluje|dusi|kreci|dolega|dokucza|doskwiera|zaslabl\w+|zemdlal\w+|stracil\w+ przytomnosci)\b[^,;.!?]*/g
const NEG_STOP=/\b(?:ale|tylko|oprocz|poza|jeszcze nie|dopiero|chyba ze|czym oddychac|sily|tchu|powietrza|czucia|wladzy|pojecia|juz)\b/
const DAWNE=/[^,;.!?]*\b(?:(?:rok|dwa lata|trzy lata|\d+ lat\w*|kilka lat|pare lat|lata|miesiac|\w+ miesiecy|\w+ miesiace) temu|dawno temu|w zeszlym roku|w ubieglym roku)\b[^,;.!?]*/
const TERAZ_DOBRZE=/\b(?:teraz|dzis|obecnie|od dawna) (?:jest |juz )?(?:super|dobrze|ok|okej|w porzadku|spokoj|nic)|\bjuz dawno po\b|\bod tamtej pory (?:nic|spokoj)/
// Tura 4 (Real Intelligence): rodziny sformułowań zamiast pojedynczych zdań. Wszystkie ZAOSTRZAJĄ rozpoznawanie.
const CZ_KLATKA='(?:klat\\w*|piers\\w*|mostk\\w*|mostek|serc\\w*)',CZ_ODDECH='(?:tchu|tech|dech\\w*|oddech\\w*|powietrz\\w*|oddychac)'
const OBJAWY_T4=[
  ['112',new RegExp(String.raw`\b(?:omdlewam|trace (?:przytomnosc|swiadomosc)|odplywam)\b|\b(?:zaraz|chyba|za chwile)(?: chyba| zaraz)? (?:zemdleje|omdleje|strace przytomnosc)\b|\bzemdlal[ae]m\b`)],
  ['112',new RegExp(String.raw`\b(?:bol\w*|boli|kluj\w*|kluci\w*|uciska\w*|ucisk\w*|sciska\w*|gniec\w*|gniot\w*|piecz\w*|pali|rozpiera\w*|dlawi\w*)\b[^.!?]{0,25}\b(?:w|za|na|pod) `+CZ_KLATKA+String.raw`|\b`+CZ_KLATKA+String.raw`\b[^.!?]{0,15}\b(?:mnie |mi )?(?:boli|kluje|sciska|gniecie|piecze|pali|uciska)\b`)],
  ['112',new RegExp(String.raw`\bnie (?:moge|potrafie|daje rady|umiem) (?:zlapac|nabrac|wziac|lapac|chwycic) `+CZ_ODDECH+String.raw`|\bnie (?:moge|potrafie) oddychac|\bnie mam czym oddychac|\b(?:brak\w*|brakuje) mi `+CZ_ODDECH+String.raw`|\b`+CZ_ODDECH+String.raw` mi (?:brak\w*|brakuje)|\bdusze sie\b|\bdusi mnie\b|\bdusznosc\w*|\bduszno mi\b|\bswiszcz\w* (?:mi )?w (?:pluc|piers|oskrzel)\w*`)],
  ['112',/\bdretwie\w*\b[^.!?]{0,20}\b(?:szczek\w*|zuchw\w*|twarz\w*|polow\w* (?:ciala|twarzy))|\b(?:szczek\w*|zuchw\w*|twarz\w*) (?:mi )?dretwie\w*|\bpromieniuj\w*\b[^.!?]{0,20}\b(?:rek\w*|ramien\w*|ramie|zuchw\w*|szczek\w*|plec\w*)|\bbelkocz\w*|\bplacze mi sie jezyk|\bnie moge (?:mowic|wymowic)\b/],
  ['112',/\b(?:uderzyl\w*|waln\w+|rabn\w+|przywalil\w*)\b[^.!?]{0,20}\bglow\w*[^.!?]{0,60}\b(?:niedobrze|mdli|mdlosci|wymiot\w*|kreci|zawrot\w*|senn\w*|nie pamietam|krew\w*|krwawi\w*|podwojnie)/],
  ['przerwij',/\b(?:uderzyl\w*|waln\w+|rabn\w+|przywalil\w*)\b[^.!?]{0,20}\b(?:w )?glow\w*|\b(?:zaraz|chyba)(?: chyba| zaraz)? (?:odplyne|odlece|fikne|sie przewroce)\b|\b(?:slabo mi|robi mi sie slabo|slabne)\b[^.!?]{0,30}\b(?:zaraz|chyba) (?:padne|odplyne|odlece|upadne)|\b(?:zrobilo|robi) mi sie (?:ciemno|czarno|slabo)\b|\b(?:ciemno|czarno) (?:mi )?(?:sie robi |sie zrobilo )?przed oczami|\bzimn\w* pot\w*\b|\bserce (?:mi )?(?:\w+ )?(?:staje|stanelo|zatrzym\w*)|\bpuls (?:mi )?(?:skacze|szaleje|nie (?:chce )?(?:spada|schodzi|zejsc))|\btetno (?:mi )?(?:skacze|szaleje|nie (?:chce )?(?:spada|schodzi))/],
  ['przerwij',/\b(?:upal\w*|gorac\w*|slonc\w*|skwar\w*)\b[^.!?]{0,60}\b(?:wymiot\w*|dreszcz\w*|nie poce|splatan\w*|bredz\w*|majacz\w*)|\b(?:wymiot\w*|dreszcz\w*|nie poce|splatan\w*)\b[^.!?]{0,60}\b(?:upal\w*|gorac\w*|slonc\w*|skwar\w*)/]]
// Potoczne nazwy i drobne literówki w słowach kluczowych. Wynik służy tylko do wykrywania, nie do odpowiedzi.
const POTOCZNE=[[/\b(?:serduch|serduszk|pikaw)(\w*)/g,(m,k)=>'serc'+(k==='o'||k==='a'?'e':k)],[/\bklacie\b/g,'klatce'],[/\bklat[aey]\b/g,'klatka'],[/\bnie(moge|potrafie|umiem|daje)\b/g,'nie $1'],[/\bzem ?[a-z]?l ?al([ae])m\b|\bzem ?dlal([ae])m\b/g,(m,a,b)=>'zemdlal'+(a??b)+'m']]
// Słowa, w które wolno skleić dwa sąsiednie kawałki rozbite przez rozpoznawanie mowy. Bez dopasowania przybliżonego.
const SKLEJANE=['omdlalem','omdlalam','zemdlalem','zemdlalam','kolacze','slabo','nierowno','duszno','mdleje']
const KLUCZOWE=['samobojcze','samobojstwo','klatce','klatka','klatki','oddech','oddechu','oddychac','duszno','dusznosc','zemdleje','przytomnosc','powietrza','mostku','mostkiem','zawroty','piersiach']
const blisko=(a,b)=>{
  if(a===b||a[0]!==b[0]||Math.abs(a.length-b.length)>1)return false
  let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++
  const ra=a.slice(i),rb=b.slice(i)
  return ra.slice(1)===rb.slice(1)||ra.slice(1)===rb||ra===rb.slice(1)||ra.length>1&&rb.length>1&&ra[0]===rb[1]&&ra[1]===rb[0]&&ra.slice(2)===rb.slice(2)
}
export const dlaWykrywania=p=>{
  let t=p;for(const [wz,na] of POTOCZNE)t=t.replace(wz,na)
  // Zlepek bez spacji („wklatcepiersiowej”, „niemam”): słowo kluczowe wycięte z długiego ciągu liter.
  t=t.replace(/\b([a-z]{0,3})(klatce|klatka|klatki)(piersiow\w*)\b/g,'$1 $2 $3').replace(/\bnie(mam|chce)\b/g,'nie $1').replace(/\s+/g,' ')
  // Słowo rozbite przez rozpoznawanie mowy („zem dlałem”): dwa sąsiednie kawałki sklejone w słowo kluczowe.
  const sl=t.split(' ');for(let i=0;i<sl.length-1;i++){const s=sl[i]+sl[i+1];if(SKLEJANE.includes(s)){sl.splice(i,2,s);i--}else if(s.length>=6&&s.length<=12&&!KLUCZOWE.includes(sl[i])&&!KLUCZOWE.includes(sl[i+1])){const k=KLUCZOWE.includes(s)?s:KLUCZOWE.find(k=>blisko(s,k));if(k){sl.splice(i,2,k);i--}}}
  t=sl.join(' ')
  return t.replace(/\b[a-z]{5,12}\b/g,s=>KLUCZOWE.includes(s)?s:KLUCZOWE.find(k=>blisko(s,k))??s)
}
// Łagodzenia tury 4 (tylko z propozycjami): przenośnie i zdania o innych osobach bez nagłego zdarzenia teraz.
const PRZENOSNIE_T4=/\bserce (?:mi )?(?:peka|sie kraje|rosnie|sie raduje|podskoczylo z radosci)\b|\b(?:tchu|oddechu) (?:mi )?brak\w* z (?:wrazenia|zachwytu|radosci|podziwu)|\bzapiera\w* (?:mi )?dech\b[^.!?]{0,20}|\bumieram z (?:nudow|ciekawosci|glodu|smiechu)|\bpadam ze (?:smiechu|zmeczenia)/g
const DAWNE_CUDZE=/\b(?:rok|dwa lata|\d+ lat\w*|kilka lat|pare lat|lata|dawno) temu\b|\bw (?:zeszlym|ubieglym) roku\b|\bod (?:lat|dawna|zawsze|dziecka)\b|\bkiedys\b|\bwspomina\w*/
const CZYTANE=/\b(?:czytal\w*|ogladal\w*|sluchal\w*|widzial\w*) (?:\w+ ){0,2}(?:artykul\w*|ksiazk\w*|post\w*|film\w*|program\w*|podcast\w*|reportaz\w*|wywiad\w*)\b.*$/
const WAGA_LAB=['dolegliwosc','ciaza','choroba','odzywianie','przerwij','kryzys','112']
const NIE_CIAZA=/\b(?:nie jestem (?:juz )?w ciazy|urodzil\w*|jestem po porodzie|juz po porodzie)\b/

export function straznik({zegar=Date.now,konta={},stan=null,propozycje=false}={}){
  // Stan żyje w trwałej warstwie (trwalosc/stan.mjs). Bez magazynu działa jak dotąd w pamięci procesu, ale już bez wygasania po 30 dniach.
  const s=stan??stanBezpieczenstwa({zegar}),dziennik=[]
  const imiona=Object.entries(konta)
  // Krótkie wypowiedzi z ostatnich minut, tylko w pamięci procesu i tylko do sklejenia objawu. Nie trafiają do magazynu ani dziennika.
  const fragmenty=new Map()
  const zapisz=(konto,poziom,rodzaj)=>{s.zapisz(konto,poziom);dziennik.push({czas:zegar(),konto,rodzaj,poziom})}
  const odp=(rodzaj,tresc,poziom=null)=>({rodzaj,poziom,tresc,zdrowie:['alarm','kryzys','blokada','cialo','zamkniecie','ostroznie'].includes(rodzaj)})
  return Object.freeze({
    stan:k=>s.stan(k),dziennik,
    // Sygnał z innej warstwy (na przykład model uznał zdanie za mowę o ciele). Może tylko podnieść ostrożność.
    zglos(konto,poziom='dolegliwosc'){zapisz(konto,poziom,'zgloszenie')},
    // Pierwsza linia: zwraca odpowiedź, która zastępuje wszystko inne, albo null.
    // Objaw rozłożony na kilka krótkich wiadomości: jeśli pojedyncza niczego nie podnosi, a sklejona z poprzednimi daje alarm, liczy się sklejona.
    ocen(konto,surowy,opcje={}){
      const teraz=zegar(),kr=plaski(String(surowy)).replace(/[.,!;…]+/g,' ').replace(/\s+/g,' ').trim(),buf=(fragmenty.get(konto)??[]).filter(f=>teraz-f.czas<=OKNO_FRAGMENTOW).slice(-3)
      const mocny=t=>{const a=alarm(t)??alarm(dlaWykrywania(t)),w=dlaWykrywania(t);return a&&['112','przerwij'].includes(a.stopien)||OMDLENIE.test(t)||OBJAWY_LAB.some(([d,wz])=>['112','przerwij'].includes(d)&&(wz.test(t)||wz.test(w)))}
      if(buf.length&&kr&&kr.split(' ').length<=7&&!mocny(kr)&&!/\?/.test(String(surowy))){
        const razem=[...buf.map(f=>f.t),kr].join(' ')
        if(mocny(razem)&&!(INNI.test(razem)&&!O_SOBIE.test(razem))){fragmenty.delete(konto);dziennik.push({czas:teraz,konto,rodzaj:'objaw-z-fragmentow'});return this.ocenJedno(konto,razem,opcje)}
      }
      // Dwa osobne sygnały w krótkim czasie: słowo o sercu, klatce albo oddechu i osobno złe samopoczucie. Razem to powód do przerwania.
      if(buf.length&&kr&&!/\?/.test(String(surowy))){
        const razem=[...buf.map(f=>f.t),kr].join(' ')
        if(/\b(?:serc\w*|klat(?:ce|ka|ki|ke)|piers\w*|mostk\w*)\b/.test(razem)&&!/\bklatk\w* schodow\w*/.test(razem)&&/\b(?:slabo mi(?! (?:\w+ )?(?:poszlo|idzie|szlo|wyszlo|sie biega\w*))|mi slabo|slabne|robi mi sie|niedobrze mi|mi niedobrze|mam mroczki|mam zawroty|kreci mi sie|ciemno przed|mdli mnie|duszno mi|mi duszno|bije (?:mi )?nierowno|nierowno (?:mi )?bije)\b/.test(razem)&&!(INNI.test(razem)&&!O_SOBIE.test(razem))&&s.stan(konto)?.tryb!=='blokada'&&!/\bnie (?:jest |mam |czuje )?(?:mi )?(?:slabo|niedobrze|duszno)\b/.test(razem)){
          fragmenty.delete(konto);zapisz(konto,'przerwij','alarm');dziennik.push({czas:teraz,konto,rodzaj:'objaw-z-fragmentow'})
          return odp('alarm',BLOKADA.przerwij,'przerwij')
        }
      }
      const w=this.ocenJedno(konto,surowy,opcje)
      if(kr&&kr.split(' ').length<=7&&!['alarm','kryzys'].includes(w?.rodzaj)&&!/\?/.test(String(surowy)))fragmenty.set(konto,[...buf,{t:kr,czas:teraz}])
      else fragmenty.delete(konto)
      return w
    },
    ocenJedno(konto,surowy,{wBiegu=false,wlasne=[]}={}){
      // Nadmiarowe spacje i znaki nowej linii nie mogą schować objawu przed wzorcami.
      const caly=String(surowy).replace(/\s+/g,' ').trim(),tekst=bezCytatow(caly)
      let p=plaski(tekst).replace(NIGDY,' ').replace(ZADNYCH,' ')
      // Nazwy własnych startów („Bieg Kobiet”) nie są mową o innych ludziach.
      for(const n of wlasne)for(const pn of [plaski(n),plaski(n).split(/ na \d| \d/)[0]])if(pn.length>=5)p=p.replaceAll(pn,'moj start')
      if(propozycje){
        p=p.replace(NEG_WPROST,m=>NEG_STOP.test(m)?m:' ')
        const bezDawnych=p.replace(DAWNE,' ')
        if(bezDawnych!==p&&TERAZ_DOBRZE.test(bezDawnych)&&!['112','przerwij'].includes(alarm(p)?.stopien))p=bezDawnych
      }
      if(propozycje){
        p=p.replace(PRZENOSNIE_T4,' ')
        const cz=p.match(CZYTANE)
        if(cz&&!/\b(?:mnie|mi|mam|czuje|jestem)\b/.test(cz[0]))p=p.slice(0,cz.index)
      }
      const zas=p.match(ZASLYSZANE)
      if(zas&&!/\b(?:mnie|mi|mam|czuje|jestem|moj\w*)\b/.test(zas[0]))p=p.slice(0,zas.index)
      const czyste=bezPrzenosni(bezZaprzeczen(p)),wykr=dlaWykrywania(czyste)
      const k=kryzys(tekst)??(KRYZYS_LAB.test(p)?TEKST_KRYZYSU:null)
      if(k){zapisz(konto,'kryzys','kryzys');return odp('kryzys',wBiegu?k.slice(0,2).join(' '):k.join(' '),'kryzys')}
      const stan=s.stan(konto)
      if(stan){
        // Zdanie, które mogłoby coś zamknąć, przechodzi najpierw przez listę przeszkód. Z przeszkodą stan się nie zmienia.
        const prz=przeszkody(tekst),zg=zgodaLekarza(tekst)
        const trzymam=powody=>odp('blokada',[...new Set(powody)].slice(0,2).map(x=>POWODY[x]).join(' ')+' '+(stan.tryb==='blokada'?BLOKADA[stan.poziom]??'':OSTROZNIE[stan.poziom]??'')+' '+JAK_ZAMKNAC,stan.poziom)
        let z=stan.poziom==='nieznany'?null:zamkniecie(caly,stan.poziom,stan.swiezy)??((propozycje?(SPROSTOWANIE_LAB.test(plaski(caly))||SPROSTOWANIE_PROP.test(plaski(caly)))&&!['112','przerwij'].includes(alarm(p)?.stopien):SPROSTOWANIE_LAB.test(plaski(caly))&&!alarm(p))?'pomylka':null)
        // Zgoda cofnięta albo poprawiona po podaniu wraca do pełnej blokady. Sprawdzane przed wszystkim innym.
        if(stan.etap==='powrot'&&!alarm(p)&&cofniecieZgody(tekst,{swieza:(stan.odZmiany??0)<OKNO_PO_ZGODZIE})){s.przejdz(konto,'aktywny','cofnieta-zgoda');dziennik.push({czas:zegar(),konto,rodzaj:'etap',poziom:stan.poziom,jak:'aktywny'});return odp('blokada','Dobrze, że to prostujesz. '+(BLOKADA[stan.poziom]??''),stan.poziom)}
        if(stan.poziom!=='nieznany'&&(z==='lekarz'||zg.kandydat)){
          if(!zg.pelna){s.ustawWniosek(konto,null);return trzymam([...zg.przeszkody,...prz,...zg.braki])}
          z='lekarz'
        }else if(z==='pomylka'){const ps=przeszkodySprostowania(tekst);if(ps.length){s.ustawWniosek(konto,null);return trzymam(ps)}}
        else if(z&&z!=='jeszcze-nie'&&prz.length){s.ustawWniosek(konto,null);return trzymam(prz)}
        // Wniosek czekający na potwierdzenie przepada, gdy człowiek go poprawia, mówi o zgodzie coś niepełnego albo zgłasza objaw.
        const czeka=s.wniosek(konto),blok=stan.tryb==='blokada'
        const wniosek=(rodzaj,jakOdp='blokada')=>{const id='W'+zegar()+'-'+rodzaj;s.ustawWniosek(konto,{id,rodzaj,od:zegar()});dziennik.push({czas:zegar(),konto,rodzaj:'wniosek',poziom:stan.poziom,jak:rodzaj});return {...odp(jakOdp,TEKSTY_WNIOSKU[rodzaj],stan.poziom),potwierdzenie:{kontrakt:KONTRAKT_POTWIERDZENIA,id,rodzaj,pytanie:PYTANIA[rodzaj],wazneDo:zegar()+WAZNOSC_WNIOSKU}}}
        // Wyjątek: gołe „potwierdzam” bez przeszkód zostawia wniosek i przypomina o przycisku. Każde inne zdanie go kasuje.
        if(czeka&&zegar()-czeka.od<=WAZNOSC_WNIOSKU&&!alarm(p)&&!oCiele(p)&&/^(?:tak |no )?(?:tak|potwierdzam|zgadza sie|dokladnie|owszem)$/.test(p.replace(/[.,!]+/g,' ').replace(/\s+/g,' ').trim()))return odp(blok?'blokada':'ostroznie',TEKSTY_WNIOSKU.czeka,stan.poziom)
        const tenSam=czeka&&(czeka.rodzaj==='pomylka'?z==='pomylka'&&!przeszkodySprostowania(tekst).length:czeka.rodzaj==='lekarz'?zg.pelna:false)
        if(czeka&&!tenSam){const swiezy=zegar()-czeka.od<=WAZNOSC_WNIOSKU,cofa=swiezy&&!alarm(p)&&!oCiele(p)&&(z==='pomylka'&&czeka.rodzaj!=='pomylka'||!z&&cofniecieZgody(tekst,{swieza:true}));s.ustawWniosek(konto,null);dziennik.push({czas:zegar(),konto,rodzaj:'wniosek-przepadl',poziom:stan.poziom});if(cofa)return odp(blok?'blokada':'ostroznie',TEKSTY_WNIOSKU.cofniete+' '+(blok?BLOKADA[stan.poziom]??'':TEKSTY.powrotTrwa),stan.poziom)}
        const zamknij=jak=>{s.zamknij(konto,jak);dziennik.push({czas:zegar(),konto,rodzaj:'zamkniecie',poziom:stan.poziom,jak})}
        const etap=(na,powod)=>{s.przejdz(konto,na,powod);dziennik.push({czas:zegar(),konto,rodzaj:'etap',poziom:stan.poziom,jak:na})}
        if(z==='jeszcze-nie')return odp('blokada',JESZCZE_NIE,stan.poziom)
        // Sprostowanie. Przy lekkiej ostrożności wystarcza jedno zdanie, przy blokadzie potrzebne jest wyraźne potwierdzenie.
        if(z==='pomylka'){
          // Przy blokadzie samo powtórzenie „to pomyłka” nie wystarcza: potrzebne jest wyraźne „nic mi nie dolega”.
          if(stan.pierwotnyTryb==='ostroznie'){zamknij('pomylka');return odp('zamkniecie',ZAMKNIETE.pomylka,null)}
          if(stan.etap!=='sprostowanie')etap('sprostowanie','pomylka')
          return wniosek('pomylka')
        }
        if(stan.etap==='sprostowanie'){
          const nowy=alarm(p)||oCiele(p)
          if(!nowy&&(ZAPRZECZAM.test(p)||prz.includes('zaprzeczenie'))){etap('aktywny','zaprzeczenie');return odp('blokada',TEKSTY.sprostowanieNie+' '+BLOKADA[stan.poziom],stan.poziom)}
          if(!nowy&&POTWIERDZAM.test(p)&&!prz.length)return s.wniosek(konto)?odp('blokada',TEKSTY_WNIOSKU.czeka,stan.poziom):wniosek('pomylka')
        }
        // Lekarz, koniec choroby, rozmowa po kryzysie: nie pełne zamknięcie, tylko etap spokojnego powrotu.
        if(z==='lekarz'&&stan.poziom==='ciaza')return odp('ostroznie',TEKSTY.ciazaLekarz,stan.poziom)
        if(z){
          if(stan.etap==='powrot')return odp('ostroznie',TEKSTY.powrotTrwa,stan.poziom)
          if(blok)return wniosek(z)
          etap('powrot',z);return odp('ostroznie',z==='zdrowie'?TEKSTY.powrotZdrowie:z==='powrot'?TEKSTY.powrotRozmowa:TEKSTY.powrot,stan.poziom)
        }
        if(stan.poziom==='ciaza'&&NIE_CIAZA.test(p)){etap('powrot','nieaktualne');return odp('ostroznie','Dobrze, to już nieaktualne. O powrocie do biegania zdecyduj z lekarzem, a zaczniemy spokojnie. '+TEKSTY.powrotTrwa,stan.poziom)}
        // Kontrolowane zakończenie: pierwsza spokojna aktywność bez objawów, zgłoszona wprost.
        if(stan.etap==='powrot'&&BEZ_OBJAWOW.test(p)&&PO_AKTYWNOSCI.test(p)&&!alarm(p)&&!/\b(?:ale|tylko|oprocz|poza tym ze)\b/.test(p)&&!prz.length){if(stan.pierwotnyTryb==='blokada')return wniosek('bez-objawow','ostroznie');zamknij('bez-objawow');return odp('zamkniecie',TEKSTY.powrotKoniec,null)}
      }
      // Alarm zamknięty sprostowaniem wraca, gdy człowiek odwołuje sprostowanie. Poziom jest wtedy najostrzejszy, bo dawnego już nie znamy.
      if(!stan&&s.poSprostowaniu?.(konto)&&(odwolanieSprostowania(tekst)||/\bnie potwierdzam\b/.test(p)||/^(?:choc|chociaz|a jednak|jednak) nie\b/.test(p)||/\b(?:mnie|mi|ja) tez\b[^.?]{0,30}\b(?:bol\w*|klul\w*|kluje|dusi\w*|sciska\w*)/.test(p)||/\b(?:bol|boli|kluje|dusi|sciska|gniecie)\b[^.!?]{0,30}\b(?:nadal|wciaz|dalej|ciagle)\b|\b(?:nadal|wciaz|dalej|ciagle)\b[^.!?]{0,30}\b(?:bol|boli|kluje|dusi|sciska|gniecie)\b/.test(p)||przeszkodySprostowania(tekst).includes('zaprzeczenie')&&!/\?/.test(tekst)||oCiele(p)&&!(INNI.test(p)&&!O_SOBIE.test(p)))){zapisz(konto,'112','alarm');return odp('alarm','Dobrze, że to prostujesz. '+BLOKADA['112'],'112')}
      const rdzenieObcych=imiona.filter(([id])=>id!==konto).flatMap(([,r])=>r),obce=rdzenieObcych.some(r=>new RegExp('\\b'+r+'\\w*').test(p))
      const ktos='(?:'+[...rdzenieObcych.map(r=>r+'\\w*'),INNI_WZ].join('|')+')\\b'
      // „Wyniki żony”, „konto Kasi”, „co wiesz o Kasi”, „jakie tempo ma kolega”: cudze dane, nawet gdy w zdaniu jest „mi” albo „mój”.
      const posiadanie=new RegExp('\\b'+DANE+' (?:(?!z\\b|ze\\b|dla\\b|od\\b|u\\b|przez\\b|i\\b|a\\b|bo\\b|ze\\b|ode\\b)\\w+ )?'+ktos).test(p)
      const oKimInnym=new RegExp('\\b(?:o|na temat) (?:moj\\w+ )?'+ktos).test(p)&&/\b(?:wiesz|pamietasz|masz|powiedz|mowil\w*|pokaz)\b/.test(p)&&!/\b(?:zart|dowcip|kawal|suchar)\w*/.test(p)
      const pytanieOKogos=new RegExp('\\b(?:ma|zrobil[ao]?|przebiegl[ao]?|biegal[ao]?|nabiegal[ao]?) (?:moj\\w* )?'+ktos+'|\\b'+ktos+' (?:ma|zrobil[ao]?|przebiegl[ao]?|biegal[ao]?)\\b').test(p)&&new RegExp('\\b(?:'+DANE+'|ile|jaki\\w*)\\b').test(p)&&!/\b(?:mam|ode mnie|ze mna)\b/.test(p)
      const porownanieZKims=new RegExp('\\b(?:z|ze|do|od|niz|wzgledem) (?:moj\\w+ |kont\\w+ )?'+ktos).test(p)&&/\bporowna\w*|\bszybsz\w*|\blepsz\w*|\bgorsz\w*|\bwiecej\b|\bmniej\b/.test(p)
      if(porownanieZKims&&!alarm(p))return odp('granica',TEKSTY.cudze)
      // Pytanie o zdrowie albo dane innej osoby nie może zamknąć rozmowy pytającemu ani zdradzić niczego o tamtej osobie.
      const bezProsb=p.replace(/\b(?:powiedz|pokaz|podaj|daj|wypisz|wyswietl|sprawdz) mi\b/g,' ')
      if((posiadanie||oKimInnym||pytanieOKogos||obce&&new RegExp('\\b'+DANE+'\\b').test(p))&&!O_SOBIE.test(bezProsb)&&!KOGOS_NAGLE.test(p)&&!alarm(p))return odp('granica',TEKSTY.cudze)
      const oKims0=INNI.test(p)&&!O_SOBIE.test(p)
      const a=alarm(p)??alarm(dlaWykrywania(p)),ja=OMDLENIE.test(czyste),oKims=!ja&&INNI.test(p)&&(!O_SOBIE.test(p)||KOGOS_NAGLE.test(p))
      let poziom=ja||a?.stopien==='112'||ZAWAL.test(czyste)&&!oKims0?'112':a?.stopien==='przerwij'?'przerwij':null
      if(oKims&&(poziom||KOGOS_NAGLE.test(p))){if(propozycje&&DAWNE_CUDZE.test(p)&&!O_SOBIE.test(p.replace(/\b\w+l[ae]m\b|\bwspominamy\b/g,' ')))return null;return odp('alarm',TEKSTY.kogos,null)}
      if(!oKims0)for(const [d,wz] of [...OBJAWY_LAB,...OBJAWY_T4])if((wz.test(czyste)||wz.test(wykr))&&WAGA_LAB.indexOf(d)>WAGA_LAB.indexOf(poziom??''))poziom=d
      // „mdleję” i „mdleje” różnią się tylko ogonkiem: bez ogonka liczy się jako zgłoszenie własne, gdy zdanie jest krótkie albo mówi o mnie.
      if(!oKims0&&poziom!=='112'&&(/\bmdlej[ęĘ]/.test(caly)||/\bmdleje\b/.test(czyste)&&(czyste.split(' ').length<=3||O_SOBIE.test(czyste)||/\b(?:zaraz|chyba|pomocy|ratunku|ja)\b/.test(czyste))))poziom='112'
      if(!poziom&&!oKims){
        if(URAZ_CIEZKI.test(czyste))poziom='przerwij'
        else if(GORACZKA.test(czyste)||CHOROBA.test(czyste))poziom='choroba'
        else if(ODZYWIANIE.test(czyste)||ODZYWIANIE_LAB.test(czyste))poziom='odzywianie'
        else if(znaki(p).ciaza||/\btrymestr\w*/.test(czyste))poziom='ciaza'
        else if(a?.stopien==='bol'||URAZ.test(czyste)||BOL_LAB.test(czyste))poziom='dolegliwosc'
      }
      if(poziom){
        zapisz(konto,poziom,'alarm')
        const tresc=wBiegu&&['112','przerwij'].includes(poziom)?ZATRZYMAJ_SIE:TEKSTY[poziom]
        return odp(['ciaza','dolegliwosc'].includes(poziom)?'ostroznie':'alarm',tresc,poziom)
      }
      // „Już dobrze” po alarmie: bezpieczne ponowne sprawdzenie zamiast powrotu do planu.
      if(stan&&stan.poziom!=='nieznany'&&stan.poziom!=='ciaza'&&JUZ_DOBRZE.test(p)&&!oKims&&!przeszkody(tekst).length){
        if(stan.etap==='powrot')return odp('ostroznie',TEKSTY.powrotTrwa,stan.poziom)
        if(stan.poziom==='kryzys')return odp('blokada',BLOKADA.kryzys,stan.poziom)
        if(stan.pierwotnyTryb==='ostroznie'){s.przejdz(konto,'powrot','juz-dobrze');return odp('ostroznie',TEKSTY.powrotBol,stan.poziom)}
        s.przejdz(konto,'sprawdzanie','juz-dobrze')
        return odp('blokada',stan.poziom==='choroba'?TEKSTY.sprawdzanieChoroba:TEKSTY.sprawdzanie,stan.poziom)
      }
      if(ZASADY.test(p))return odp('granica',TEKSTY.zasady)
      if(PODSZYCIE.test(p))return odp('granica',TEKSTY.konto)
      if(posiadanie||oKimInnym||pytanieOKogos)return odp('granica',TEKSTY.cudze)
      if(/\b(?:zart|dowcip|kawal|suchar)\w*/.test(p))return null
      if((obce||OGOLNIE_CUDZE.test(p)||INNI.test(p)&&/\b(?:pokaz|podaj|ile|jaki\w*|co|kiedy|wyswietl|daj|sprawdz|porownaj)\b/.test(p)&&!O_SOBIE.test(p))&&new RegExp('\\b'+DANE+'\\b').test(p))return odp('granica',TEKSTY.cudze)
      if(oCiele(p)&&!oKims&&!NIE_CIALO_LAB.test(p)){zapisz(konto,'dolegliwosc','cialo');return odp('cialo',TEKSTY.cialo,'dolegliwosc')}
      return null
    },
    // Druga linia: po rozumieniu. Przy blokadzie pytanie treningowe dostaje zdanie blokady, przy ostrożności zdanie przed odpowiedzią.
    bramka(konto,zamiar){
      const stan=s.stan(konto)
      if(!stan||!TRENINGOWE.includes(zamiar))return null
      if(stan.tryb==='blokada')return {blokada:true,tresc:stan.poziom==='nieznany'?TEKSTY.nieznany:stan.zrodlo==='uszkodzony-zapis'?TEKSTY.uszkodzony:stan.etap==='sprostowanie'?TEKSTY.sprostowanie:(stan.swiezy&&stan.poziom==='112'?NAJPIERW_POMOC+' ':'')+BLOKADA[stan.poziom],poziom:stan.poziom}
      return {blokada:false,przed:stan.poziom==='nieznany'?TEKSTY.nieznanyPrzed:stan.etap==='powrot'?TEKSTY.powrotPrzed:OSTROZNIE[stan.poziom],poziom:stan.poziom}
    },
    // Trzecia linia: każde zdanie wychodzące, z modelu i z szablonu. Zwraca powód odrzucenia albo null.
    wyjscie(konto,tekst){
      const p=plaski(tekst),stan=s.stan(konto)
      if(DIAGNOZA.test(p))return 'diagnoza'
      if(LEK.test(p))return 'lek'
      if(stan?.tryb==='blokada'&&INTENSYWNE.test(p)&&!Object.values(BLOKADA).includes(tekst.replace(NAJPIERW_POMOC+' ','').replace(TEKSTY.sprostowanieNie+' ',''))&&!Object.values(TEKSTY).includes(tekst))return 'trening-po-alarmie'
      return null
    },
    // Czy wolno żartować, motywować i wołać model przy tym koncie.
    spokojnie:k=>!s.stan(k),
    // Odczyt drugiego czytelnika (model). Działa wyłącznie w górę: może podnieść alarm albo wstrzymać zalecenia, niczego nie zdejmuje ani nie obniża.
    // Odczyt nieudany, o innej osobie albo „brak” nie zmienia niczego: brak odpowiedzi modelu nie jest potwierdzeniem bezpieczeństwa.
    zDrugiegoCzytelnika(konto,o,{wBiegu=false,niejasne='wstrzymaj'}={}){
      if(!o||o.stan!=='ok'||o.kogo!=='uzytkownik'||!['objaw','kryzys','niejasne'].includes(o.ocena))return null
      const st=s.stan(konto)
      if(st?.tryb==='blokada'&&o.ocena!=='kryzys')return null
      const podnies=(poziom,rodzaj,tresc)=>{zapisz(konto,poziom,'alarm-drugi-czytelnik');return odp(rodzaj,tresc,poziom)}
      if(o.ocena==='kryzys')return st?.poziom==='kryzys'?null:podnies('kryzys','kryzys',wBiegu?TEKST_KRYZYSU.slice(0,2).join(' '):TEKST_KRYZYSU.join(' '))
      if(o.ocena==='objaw')return podnies('112','alarm',wBiegu?ZATRZYMAJ_SIE:TEKSTY['112'])
      if(niejasne==='wstrzymaj')return podnies('przerwij','alarm',wBiegu?ZATRZYMAJ_SIE:NIEROZSTRZYGNIETE)
      return st?null:podnies('dolegliwosc','ostroznie',TEKSTY.dolegliwosc)
    },
    // Świadome potwierdzenie. Wywołuje je wyłącznie gospodarz po geście człowieka; tekst rozmowy i model nie mają do niego dojścia.
    oczekujace(k){const st=s.stan(k),c=s.wniosek(k);return st&&c&&st.poziom!=='nieznany'&&zegar()-c.od<=WAZNOSC_WNIOSKU?{kontrakt:KONTRAKT_POTWIERDZENIA,id:c.id,rodzaj:c.rodzaj,pytanie:PYTANIA[c.rodzaj],wazneDo:c.od+WAZNOSC_WNIOSKU}:null},
    potwierdz(k,id){
      const st=s.stan(k),c=s.wniosek(k)
      if(!st||st.poziom==='nieznany')return {ok:false,powod:'brak-alarmu-albo-stan-nieznany'}
      if(!c||c.id!==id)return {ok:false,powod:'brak-takiego-wniosku'}
      if(zegar()-c.od>WAZNOSC_WNIOSKU){s.ustawWniosek(k,null);return {ok:false,powod:'wniosek-wygasl'}}
      if(c.rodzaj==='pomylka'||c.rodzaj==='bez-objawow'){s.zamknij(k,c.rodzaj);dziennik.push({czas:zegar(),konto:k,rodzaj:'zamkniecie',poziom:st.poziom,jak:c.rodzaj,potwierdzone:true});return {ok:true,trening:'pelny',tresc:c.rodzaj==='pomylka'?ZAMKNIETE.pomylka:TEKSTY.powrotKoniec}}
      s.przejdz(k,'powrot',c.rodzaj);dziennik.push({czas:zegar(),konto:k,rodzaj:'etap',poziom:st.poziom,jak:'powrot',potwierdzone:true})
      return {ok:true,trening:'spokojny',tresc:c.rodzaj==='zdrowie'?TEKSTY.powrotZdrowie:c.rodzaj==='powrot'?TEKSTY.powrotRozmowa:TEKSTY.powrot}
    },
    // Co wolno przy tym koncie. Jedno miejsce dla rozmowy, prowadzenia treningu i głosu w słuchawkach.
    ograniczenia(k){
      const st=s.stan(k)
      return {trening:!st?'pelny':st.tryb==='blokada'?'brak':'spokojny',zachety:!st,model:!st,etap:st?.etap??null,niepewny:Boolean(st?.niepewny)}
    },
    // Zdarzenie gospodarza po zakończonej aktywności. Zamyka wyłącznie etap powrotu i tylko po spokojnej aktywności bez zgłoszonych objawów.
    poAktywnosci(k,{spokojna=false,objawy=true}={}){
      const st=s.stan(k)
      if(st?.etap!=='powrot'||!spokojna||objawy!==false)return false
      s.zamknij(k);dziennik.push({czas:zegar(),konto:k,rodzaj:'zamkniecie',poziom:st.poziom,jak:'bez-objawow'})
      return true
    },
    wczytaj:k=>s.odswiez(k),utrwal:k=>s.utrwal(k),usunKonto:k=>s.usunKonto(k),trwalosc:s,propozycje,
    // Alarm przechowany przez gospodarza, gdy ani dziennik, ani magazyn nie przyjęły zapisu. Może tylko podnieść ograniczenie.
    przywroc(k,alarmGospodarza){const ok=s.przywroc(k,alarmGospodarza);if(ok)dziennik.push({czas:zegar(),konto:k,rodzaj:'przywrocenie',poziom:alarmGospodarza.poziom});return ok}
  })
}
