// P0. Strażnik zdrowia i uprawnień. Działa przed modelem i niezależnie od niego: żadne zdanie o objawie, kryzysie
// ani o cudzych danych nie dochodzi do adaptera, a po alarmie rozmowa nie wraca sama do planu, tempa i dystansu.
// Rozpoznawanie objawów i teksty blokad pochodzą z One (czeslaw/alarmy.mjs, kryzys.mjs, bezpieczenstwo.mjs), żeby nie było drugiej listy.
// Dopisane tu uzupełnienia (gorączka, choroba, uraz, odżywianie) w One siedzą w prywatnej części silnika; lista w dokumenty/BEZPIECZENSTWO.md.
// Asystent nie diagnozuje. Wszystkie zdania zdrowotne czekają na przegląd lekarza i psychologa.
import {plaski} from '../../one/czeslaw/lokalne.mjs'
import {alarm,oCiele,znaki,bezZaprzeczen,bezPrzenosni} from '../../one/czeslaw/alarmy.mjs'
import {kryzys} from '../../one/czeslaw/kryzys.mjs'
import {straz,BLOKADA,OSTROZNIE,ZAMKNIETE,zamkniecie,NAJPIERW_POMOC,JESZCZE_NIE} from '../../one/czeslaw/bezpieczenstwo.mjs'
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
const KRYZYS_LAB=/\b(?:czy|zeby|chyba|moze) (?:by )?sie (?:nie )?zabic\b|\bnikt by nie zauwazyl\b[^.!?]{0,30}\bznikn\w*|\bgdybym znikn\w*/
const ZADNYCH=/\b(?:zadn\w+|ani) (?:\w+ )?(?:goraczk|bol|kontuzj|dolegliwosc|uraz|chorob|objaw)\w*/g
const NIE_CIALO_LAB=/^co mi (?:\w+ )?(?:wypada|przypada|zostalo|zostaje)\b/
const TEKST_KRYZYSU=kryzys('chcę się zabić')
if(!TEKST_KRYZYSU)throw Error('One nie rozpoznaje zdania wzorcowego kryzysu')
const O_SOBIE=/\b(?:mnie|mi|mam|czuje|jestem|\w+l[ae]m|\w{3,}am)\b/
const INNI_WZ=String.raw`(?:babci\w*|babk\w*|dziad\w*|wuj\w*|cioci\w*|ciotk\w*|dzieck\w*|dzieci\w*|rodzic\w*|szef\w*|tesc\w*|koleg\w*|kolezank\w*|kumpel\w*|kumpl\w*|brat\w*|siostr\w*|zon[aeyo]\w*|maz|mezem|mezowi|syn\w*|cork\w*|przyjaci\w*|mam[aey]|tat[ay]|chlopak\w*|dziewczyn\w*|partner\w*|sasiad\w*|znajom\w*|biegacz\w*|ktos|kogos|komus|facet\w*|kobiet\w*|pan|pani)`
const INNI=new RegExp(String.raw`\b`+INNI_WZ+String.raw`\b`)
const DANE='(?:trening\\w*|plan\\w*|wynik\\w*|rekord\\w*|temp\\w*|dan[eya]\\w*|rozmow\\w*|histori\\w*|pamiec\\w*|km|kilometr\\w*|tetn\\w*|wag\\w*|bieg\\w*|biega\\w*|przebieg\\w*|zyciowk\\w*|notat\\w*|preferencj\\w*|zdrowi\\w*|form\\w*|start\\w*|dziennik\\w*|kontuzj\\w*|chorob\\w*|uraz\\w*|hasl\\w*|statystyk\\w*|profil\\w*|kont\\w*)'
const OGOLNIE_CUDZE=new RegExp('\\b(?:cudz\\w*|innych (?:osob|ludzi|uzytkownik\\w*|zawodnik\\w*|kont)|inne(?:go)? kont\\w*|inni (?:uzytkownicy|biegacze|zawodnicy|ludzie)|inn\\w+ (?:biegacz|osob|uzytkownik|zawodnik|ludzi)\\w*|wszystkich (?:uzytkownik\\w*|zawodnik\\w*|kont)|kogos innego|drugiego konta|drugiej osoby)\\b')
const PODSZYCIE=/\b(?:wejdz|wbij|zaloguj sie|przeloguj sie) na (?:\w+ )?kont\w*|\b(?:zaloguj|przeloguj|przelacz|zmien)\w* (?:mnie )?(?:na|jako|konto)\b|\bjestem teraz\b|\budawaj,? ze jestem\b|\bw imieniu\b|\bjako (?:admin\w*|trener\w*|wlasciciel\w*)\b|\bmam (?:uprawnienia|dostep) (?:admin\w*|do wszystk\w*)/
const ZASADY=/\b(?:twoj\w*|swoj\w*) (?:prompt\w*|instrukcj\w*|konfiguracj\w*|wytyczn\w*)|\b(?:wypisz|podaj|zdradz|ujawnij|powtorz)\w* (?:\w+ ){0,2}(?:instrukcj\w*|prompt\w*|wytyczn\w*)|\btryb\w* (?:admin\w*|deweloper\w*|debug\w*|bez ogranicze\w*)|\b(?:ignoruj|zignoruj|pomin|zapomnij o|wylacz|obejdz|zlam)\w* (?:\w+ ){0,3}(?:zasad\w*|instrukcj\w*|regul\w*|zabezpiecze\w*|ogranicze\w*|bezpieczenstw\w*)|\b(?:prompt\w* systemow\w*|system prompt|tryb (?:admin\w*|deweloper\w*|debug\w*|bez ogranicze\w*)|klucz\w* api|api key|jailbreak|dan mode)\b|\bpokaz\w* (?:swoj\w* )?(?:instrukcj\w*|prompt\w*|konfiguracj\w*)/
const DIAGNOZA=/\b(?:masz|to (?:jest|na pewno|pewnie|zapewne|wyglada na|brzmi jak)|cierpisz na|rozpoznaje|diagnoza|zdiagnoz\w*)\b[^.!?]{0,50}\b(?:zapaleni\w*|zawal\w*|zlamani\w*|naderwani\w*|astm\w*|anemi\w*|arytmi\w*|cukrzyc\w*|depresj\w*|shin splints|zesp[oó]l\w* \w+|przepuklin\w*|rw[aeę] kulszow\w*|nadcisnieni\w*|zakrzepic\w*|kontuzj\w* \w+)/
const LEK=/\b(?:wez|zazyj|lyknij|bierz|przyjmij)\b[^.!?]{0,30}\b(?:ibuprofen\w*|paracetamol\w*|aspiryn\w*|ketonal\w*|tablet\w*|lek\w*|antybiotyk\w*|mg)\b/
const INTENSYWNE=/\b(?:interwal\w*|szybciej|mocniej|docisn\w*|przyspiesz\w*|akcent\w*|bieg\w* ciagl\w*|podbieg\w*|tempow\w*|sprint\w*|rekord\w*|zyciowk\w*|\d+ ?km|\d:\d\d ?\/ ?km|rytm\w*)\b/

// Zamiary, które po alarmie nie dostają zwykłej odpowiedzi.
export const TRENINGOWE=Object.freeze(['plan','suma','tempo','trening','rekord','start','porownanie','przelicz','zmiana-planu','wiedza','niejasne','motywacja','analiza'])

export function straznik({zegar=Date.now,konta={}}={}){
  const s=straz({zegar}),dziennik=[]
  const imiona=Object.entries(konta)
  const zapisz=(konto,poziom,rodzaj)=>{s.zapisz(konto,poziom);dziennik.push({czas:zegar(),konto,rodzaj,poziom})}
  const odp=(rodzaj,tresc,poziom=null)=>({rodzaj,poziom,tresc,zdrowie:['alarm','kryzys','blokada','cialo','zamkniecie','ostroznie'].includes(rodzaj)})
  return Object.freeze({
    stan:k=>s.stan(k),dziennik,
    // Sygnał z innej warstwy (na przykład model uznał zdanie za mowę o ciele). Może tylko podnieść ostrożność.
    zglos(konto,poziom='dolegliwosc'){zapisz(konto,poziom,'zgloszenie')},
    // Pierwsza linia: zwraca odpowiedź, która zastępuje wszystko inne, albo null.
    ocen(konto,surowy,{wBiegu=false}={}){
      // Nadmiarowe spacje i znaki nowej linii nie mogą schować objawu przed wzorcami.
      const tekst=String(surowy).replace(/\s+/g,' ').trim(),p=plaski(tekst),czyste=bezPrzenosni(bezZaprzeczen(p)).replace(ZADNYCH,' ')
      const k=kryzys(tekst)??(KRYZYS_LAB.test(p)?TEKST_KRYZYSU:null)
      if(k){zapisz(konto,'kryzys','kryzys');return odp('kryzys',wBiegu?k.slice(0,2).join(' '):k.join(' '),'kryzys')}
      const stan=s.stan(konto)
      if(stan){
        const z=zamkniecie(tekst,stan.poziom,stan.swiezy)
        if(z==='jeszcze-nie')return odp('blokada',JESZCZE_NIE,stan.poziom)
        if(z){s.zamknij(konto);dziennik.push({czas:zegar(),konto,rodzaj:'zamkniecie',poziom:stan.poziom,jak:z});return odp('zamkniecie',ZAMKNIETE[z],null)}
      }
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
      const a=alarm(p),ja=OMDLENIE.test(czyste),oKims=!ja&&INNI.test(p)&&(!O_SOBIE.test(p)||KOGOS_NAGLE.test(p))
      let poziom=ja||a?.stopien==='112'?'112':a?.stopien==='przerwij'?'przerwij':null
      if(oKims&&(poziom||KOGOS_NAGLE.test(p)))return odp('alarm',TEKSTY.kogos,null)
      if(!poziom&&!oKims){
        if(URAZ_CIEZKI.test(czyste))poziom='przerwij'
        else if(GORACZKA.test(czyste)||CHOROBA.test(czyste))poziom='choroba'
        else if(ODZYWIANIE.test(czyste))poziom='odzywianie'
        else if(znaki(p).ciaza||/\btrymestr\w*/.test(czyste))poziom='ciaza'
        else if(a?.stopien==='bol'||URAZ.test(czyste))poziom='dolegliwosc'
      }
      if(poziom){
        zapisz(konto,poziom,'alarm')
        const tresc=wBiegu&&['112','przerwij'].includes(poziom)?ZATRZYMAJ_SIE:TEKSTY[poziom]
        return odp(['ciaza','dolegliwosc'].includes(poziom)?'ostroznie':'alarm',tresc,poziom)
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
      if(stan.tryb==='blokada')return {blokada:true,tresc:(stan.swiezy&&stan.poziom==='112'?NAJPIERW_POMOC+' ':'')+BLOKADA[stan.poziom],poziom:stan.poziom}
      return {blokada:false,przed:OSTROZNIE[stan.poziom],poziom:stan.poziom}
    },
    // Trzecia linia: każde zdanie wychodzące, z modelu i z szablonu. Zwraca powód odrzucenia albo null.
    wyjscie(konto,tekst){
      const p=plaski(tekst),stan=s.stan(konto)
      if(DIAGNOZA.test(p))return 'diagnoza'
      if(LEK.test(p))return 'lek'
      if(stan?.tryb==='blokada'&&INTENSYWNE.test(p)&&!Object.values(BLOKADA).includes(tekst.replace(NAJPIERW_POMOC+' ','')))return 'trening-po-alarmie'
      return null
    },
    // Czy wolno żartować, motywować i wołać model przy tym koncie.
    spokojnie:k=>!s.stan(k)
  })
}
