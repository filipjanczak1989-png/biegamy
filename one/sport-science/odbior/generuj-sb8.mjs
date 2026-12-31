// Jedna mapa silnika sportowego i jeden końcowy kontrakt (Sports Brain VIII). Każdy wiersz ma dowód: plik i wzorzec w kodzie One. Brak dowodu przerywa generowanie.
// Uruchomienie: TZ=Europe/Warsaw node odbior/generuj-sb8.mjs. Pisze MAPA-SILNIKA-SPORTOWEGO.md, MACIERZ-METOD.md i kontrakt-koncowy.json.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {METODY} from '../metody.mjs'
import {WSTRZYMANE} from '../../heritage/fakty-odznak.mjs'
import {PRZYPADKI} from '../przypadki-pomiaru.mjs'
const ONE=new URL('../../',import.meta.url),TU=new URL('../',import.meta.url),pam=new Map(),czyt=p=>pam.get(p)??pam.set(p,readFileSync(new URL(p,ONE),'utf8')).get(p)
export const SILNIK='8b58834c0e6cd18e6b85353b2407f4fb77a940d7'
const N='czeslaw/narzedzia.mjs'
// [funkcja, stan, plik i wzorzec obliczenia, dane, [ekran, wzorzec]|null, [odczyty Wiesława]|null, zgoda]
const W=[
  ['Tempo, dystans i czas biegu','w One',['rodzaje.mjs','export const tempoZPomiaru'],'dziennik',['widok-treningow.mjs','w.metry'],['ostatnie-treningi','dziennik-dalej'],'treningi'],
  ['Czas całkowity i czas w ruchu osobno','w One',['rodzaje.mjs','export function pomiarTempa'],'dziennik; czas w ruchu tylko z urządzenia',['widok-treningow.mjs','ruch'],['okres','zakres'],'treningi'],
  ['Tydzień, miesiąc i dowolny zakres dni','w One',['okres.mjs','export'],'dziennik i plan',['widok-analizy.mjs',"'raportOkresu'"],['okres','zakres'],'treningi, plan'],
  ['Trendy: tygodnie, miesiące, lata, bloki, przerwy, regularność','w One',['nauka-okresow.mjs','export function okresy'],'dziennik i plan',['widok-trendow.mjs','regularnosc'],['trendy'],'treningi, plan'],
  ['Rok do roku i miesiące roku','w One',['zawody.mjs','statystykiStartow'],'dziennik',['widok-startow.mjs',"'statystykiStartow'"],['rok'],'treningi'],
  ['Rekordy: życiowy, rok, sezon','w One',['rekordy.mjs','export const sezon'],'całe biegi na pełnym dystansie, czas całkowity',['widok-startow.mjs','rekord'],['rekordy','rekordy-historia','rekordy-pelne'],'treningi'],
  ['Prognozy 5 km do maratonu','w One',['forma.mjs','prognozy'],'świeży wynik na dystansie',['widok-analizy.mjs','prognoz'],['forma'],'treningi'],
  ['Forma, zmęczenie, świeżość','w One',['forma.mjs','formaSeria'],'czas i rodzaj każdego treningu z 42 dni',['widok-analizy.mjs','forma'],['forma'],'treningi'],
  ['Punkty obciążenia i monotonia','w One',['forma.mjs','monotoniaIStrain'],'czas i rodzaj treningu',['widok-analizy.mjs','monotonia_7d'],['forma'],'treningi'],
  ['Realizacja planu','w One',['wykonanie.mjs','sport-science/ocena.mjs'],'plan i dziennik',['widok-planu.mjs','wykona'],['plan-tygodnia','plan-wstecz','okres'],'plan, treningi'],
  ['Odcinki i interwały','w One',['interwaly.mjs','export'],'plik FIT z okrążeniami',['widok-pomiaru.mjs',"pomiary"],['odcinki'],'treningi; tętno: osobna zgoda'],
  ['Kadencja i moc','w One',['lapy.mjs','kadencja'],'plik FIT, tylko odcinki; sum tygodnia nie ma',['widok-przebiegu.mjs','kadencja'],['odcinki'],'treningi'],
  ['Przewyższenia jednego pliku','w One',['przebieg.mjs','wGore'],'plik FIT, TCX albo GPX w chwili oglądania; dziennik ich nie zapisuje',['widok-przebiegu.mjs','m.wGore'],null,'plik osoby'],
  ['Przewyższenia tygodnia, miesiąca, roku','brak danych',null,'dziennik nie przechowuje podejść',null,null,'—'],
  ['Suma kilometrów sezonu od 1 listopada','brak ekranu',null,'dziennik ma dane; sezon jest dziś tylko w rekordach, a sumę da dowolny zakres dni',null,['zakres'],'treningi'],
  ['Zespół w dowolnym okresie','w One',['zespol-trenera.mjs','export'],'dziennik i plan osób ze zgodą',['widok-kalendarza-zespolu.mjs',"'zestawienieZespolu'"],['zespol-okres'],'treningi, plan, osobno dla każdej osoby'],
  ['Jeden wysiłek, jeden wynik','w One',['ten-sam-bieg.mjs','export function porownaj'],'start, dystans i czas każdego zapisu',['wybor-pomiaru.mjs','Wybierasz Ty'],null,'osoba odpowiada sama'],
  ['Wybór lepszego pomiaru (Fair Play)','w One',['bramka-fit.mjs','zasady-wysilku.mjs'],'rodzaj źródła i luki w zapisie',['wybor-pomiaru.mjs','Podpowiadamy'],null,'osoba odpowiada sama'],
  ['Pytanie o zegar przestawiony o 1–3 godziny','w One',['ten-sam-bieg.mjs','export function przestawionyZegar'],'start z urządzenia',['wybor-pomiaru.mjs','godzin'],null,'osoba odpowiada sama'],
  ['Pytanie o zegarek na godzinie z domu','łatka 04',null,'strefa biegu',null,null,'osoba odpowiada sama'],
  ['26 odznak tygodniowych i miesięcznych według daty treningu','w One',['heritage/historia.mjs','odznaki-okresy.mjs'],'dziennik',['heritage/galeria.mjs','przyznane'],null,'konto osoby; włącza operator'],
  ['Rachunek z liczb podanych w pytaniu','w One',['czeslaw/rachunek.mjs','sport-science/jednostki.mjs'],'pytanie',null,['(rachunek, bez odczytu)'],'brak danych osoby'],
  ['Skąd wolno wziąć liczbę: pytanie czy dziennik','w One',['czeslaw/rachunek.mjs','zrodlo-liczby.mjs'],'pytanie',null,['(reguła rozmowy)'],'brak danych osoby'],
  ['Pochodzenie każdego kilometra','laboratorium',['sport-science/pochodzenie-kilometra.mjs','pochodzenieOkresu'],'historia wpisu; bez nazwy urządzenia i odrzuconych zapisów',null,null,'konto osoby'],
  ['„Dlaczego mój wynik się zmienił”','laboratorium',['sport-science/wyjasnienie-zmiany.mjs','export function wyjasnij'],'różnica wyników przed poprawką i po niej',null,null,'konto osoby'],
  ['Klasyfikacja po zamknięciu z wersjami korekt','laboratorium',['sport-science/zamkniecie-akcji.mjs','export'],'udziały akcji',null,null,'wspólne wyniki grupy'],
  ['Analizy wieloletnie z rodzajami twierdzeń','laboratorium',['sport-science/lata.mjs','export'],'dziennik, plan, starty',null,null,'jak odczyty One'],
  ['Pamięć wyników z unieważnianiem','laboratorium',['sport-science/pamiec-wynikow.mjs','export'],'zdarzenia zmian',null,null,'klucz zawiera zgody'],
  ['Trend wydolności, dryf, tętno wobec tempa','laboratorium',['sport-science/wydolnosc.mjs','export'],'dziennik One nie zapisuje tętna biegu',null,null,'osobna zgoda na tętno'],
  ['Centrum analiz (demonstrator)','laboratorium',['sport-science/centrum.mjs','export'],'dane zmyślone',null,null,'—']]
export function mapa(){
  return W.map(([f,stan,kod,dane,ekran,wieslaw,zgoda])=>{
    for(const [p,z] of [kod,ekran].filter(Boolean))if(!czyt(p).toLowerCase().includes(z.toLowerCase()))throw Error('Brak dowodu: '+f+' → '+p+' '+z)
    for(const n of wieslaw??[])if(!n.startsWith('(')&&!new RegExp("'?"+n+"'?:\\{role").test(czyt(N)))throw Error('Brak odczytu Wiesława: '+n)
    return {funkcja:f,stan,kod:kod?.[0]??null,dane,ekran:ekran?.[0]??null,wieslaw,zgoda}})
}
// Moduły tego katalogu, z których One naprawdę korzysta. Liczone z importów, nie z pamięci.
export function uzywane(){
  const w={},idz=d=>{for(const e of readdirSync(new URL(d,ONE),{withFileTypes:true})){if(e.isDirectory()){if(!['sport-science','node_modules'].includes(e.name))idz(d+e.name+'/')}else if(/\.mjs$/.test(e.name)&&!/\.test\.mjs$|mutacje/.test(e.name))for(const m of czyt(d+e.name).matchAll(/^import[^\n]*?from '[^']*sport-science\/([a-z-]+\.mjs)'/gm))(w[m[1]]??=[]).push(d+e.name)}};idz('./')
  return Object.fromEntries(Object.entries(w).sort().map(([k,v])=>[k,[...new Set(v)].map(x=>x.replace('./','')).sort()]))
}
export const DOKUMENTY=Object.freeze({
  aktualne:{'MAPA-SILNIKA-SPORTOWEGO.md':'co jest w One, a co w laboratorium','kontrakt-koncowy.json':'jedyny obowiązujący kontrakt','SPORTS-BRAIN-8.md':'raport i zgodność z integratorem','SPORTS-BRAIN-7.md':'dziesięć lat, poprawki, pochodzenie kilometra','MACIERZ-METOD.md':'metody, źródła, ograniczenia','dostawa-odznaki/INSTRUKCJA.md':'łatki, kolejność, wycofanie','ODZNAKI-AUDYT.md':'144 odznaki po integracji','ZASADY-FAIR-PLAY.md':'specyfikacja zasad jednego wysiłku','METODY.md':'wzory szczegółowo','ODZNAKI-OKRESOWE.md':'tabela 26 odznak','REKOMENDACJA-BRAK-LAP.md':'otwarta decyzja FIT-02'},
  zastapione:{'INTEGRACJA.md':'MAPA-SILNIKA-SPORTOWEGO.md','KONTRAKTY.md':'kontrakt-koncowy.json','KALKULATOR-WIESLAWA.md':'kontrakt-koncowy.json','KONTRAKT-DANYCH-WIESLAWA.md':'kontrakt-koncowy.json','KONTRAKT-NARZEDZI-1.4.6.md':'kontrakt-koncowy.json','PODLACZENIE-ONE-BUTTON.md':'kontrakt-koncowy.json','kalkulator-kontrakt.json':'kontrakt-koncowy.json','wieslaw-dane-kontrakt.json':'kontrakt-koncowy.json','kontrakt-sports-brain-2.json':'kontrakt-koncowy.json','kontrakt-sports-brain-3.json':'kontrakt-koncowy.json','kontrakt-sports-brain-3-lata.json':'kontrakt-koncowy.json','kontrakt-sports-brain-4.json':'kontrakt-koncowy.json','kontrakt-fair-play.json':'kontrakt-koncowy.json','kontrakt-odznaki.json':'kontrakt-koncowy.json','ZASADY-POMIARU.md':'ZASADY-FAIR-PLAY.md'},
  zapisHistoryczny:['KONTRAKT-JEDNOSTKI.md','KONTRAKT-REALIZACJA.md','ODBIOR-1.4.5-FINAL.md','ODBIOR-1.4.6.md','ODBIOR-1.4.6-NOMINACJA.md','RAPORT-1.4.5-EVERY-NUMBER-MATTERS.md','SPORTS-BRAIN-2.md','SPORTS-BRAIN-3.md','SPORTS-BRAIN-3-ROK.md','SPORTS-BRAIN-4.md','SPORTS-BRAIN-5.md','SPORTS-BRAIN-6.md','WIARYGODNOSC.md']})
const zM='zmierzone',zO='obliczone',zP='prognoza',zH='heurystyka'
// Każda liczba, którą One pokazuje: skąd, w czym, za jaki czas, jak zaokrąglona, jak pewna i czego nie znaczy.
export const STATYSTYKI=Object.freeze([
  ['dystans biegu',zM,'dziennik: wybrany pomiar albo poprawka osoby','m','jeden bieg','km do 0,1 (Wiesław przy porównaniach do 0,01)','GPS myli się zwykle o 1–2%'],
  ['suma dystansu',zO,'dziennik','m','dzień, tydzień od poniedziałku, miesiąc, rok, dowolny zakres; dzień w miejscu biegu','km do 0,1 dopiero przy wypisaniu','biegi bez dystansu są policzone osobno, nie jako 0 km'],
  ['czas całkowity',zM,'dziennik','s','jeden bieg i suma okresu','pełne sekundy','razem z postojami; z niego powstają rekordy'],
  ['czas w ruchu',zM,'urządzenie','s','jeden bieg i suma okresu','pełne sekundy','brak pomiaru to brak, nie zero; zależy od autopauzy'],
  ['czas biegu w trendach (plik CSV)',zO,'czas w ruchu, a bez pomiaru całkowity','s','tydzień, miesiąc, rok','minuty','inna podstawa niż w dzienniku; łatka 06 podpisuje kolumnę'],
  ['tempo okresu',zO,'suma czasów przez sumę dystansów','s/km','jak suma dystansu','pełne sekundy na końcu','nigdy średnia z temp; zawsze z nazwą podstawy'],
  ['przewyższenie',zM,'plik oglądany przez osobę','m','jeden plik','pełne metry','nie ma sum okresu: dziennik go nie zapisuje'],
  ['kadencja',zM,'plik FIT','kroki/min','odcinek','pełne kroki','ponad 260 One odrzuca jako błąd pliku'],
  ['rekord',zO,'dziennik i starty','s','życiowy, rok, sezon','pełne sekundy','cały bieg od pełnego dystansu do 2% dłuższego; fragment dłuższego biegu się nie liczy'],
  ['realizacja planu',zO,'plan i dziennik','%','jednostka, tydzień','0,1%','nie ocenia, czy trening był dobrze dobrany'],
  ['punkty obciążenia',zH,'minuty ruchu × waga rodzaju','punkty BiegaMy','dzień, tydzień','pełne punkty','skala umowna; bez rodzaju treningu brak punktów'],
  ['forma, zmęczenie, świeżość',zH,'punkty z 42 i 7 dni','punkty BiegaMy','dziś','0,1','opisuje trening, nie zdrowie ani ryzyko urazu'],
  ['monotonia',zH,'punkty z 7 dni','bez jednostki','7 dni','0,1','próg 2 to umowa BiegaMy, a nie wynik badań'],
  ['regularność',zO,'dni z treningiem','dni na tydzień','4 tygodnie wobec 4 poprzednich','0,1','nie mówi, ile trzeba trenować'],
  ['trend',zO,'pełne tygodnie, miesiące, lata','zależnie od miary','pełne okresy','jak miara','mówi, co było, a nie co będzie'],
  ['prognoza czasu',zP,'świeży rekord i wzór Riegela','s','dziś','pełne sekundy, zawsze przedział','szacunek przy treningu pod dystans; w maratonie bywa zbyt szybka']
].map(([nazwa,rodzaj,zrodlo,jednostka,okres,zaokraglenie,ograniczenie])=>({nazwa,rodzaj,zrodlo,jednostka,okres,zaokraglenie,ograniczenie})))
const KLASY=Object.freeze({tempo:zO,jednostki:zO,ruch:zM,przewyzszenia:'zmierzone; dystans równoważny: heurystyka',interwaly:zO,obciazenie:zH,forma:zH,monotonia:'heurystyka; związek z urazem: hipoteza',wzrost:'heurystyka; związek z urazem: hipoteza',prognoza:zP,rekordy:zO,realizacja:zO,dryf:zH,okresy:zO,rokDoRoku:zO,rekordTrasa:'heurystyka',stanWiedzy:'opis kompletności danych',wolniej:'obliczone; przyczyna: hipoteza',sezon:zO,przygotowania:zO,warunki:'heurystyka',odchylenia:'obliczone; przyczyna: hipoteza',wiarygodnosc:zH})
// Metody, które istnieją tylko w laboratorium. One ich nie pokazuje.
export const LAB=['dryf','rekordTrasa','stanWiedzy','wolniej','przygotowania','warunki','odchylenia','wiarygodnosc']
const DLA_CZLOWIEKA=Object.freeze({tempo:'Ile minut zajmuje Ci kilometr.',jednostki:'Zamiana mil, okrążeń i kilometrów.',ruch:'Ile naprawdę biegłeś lub biegłaś, a ile trwało wszystko z postojami.',przewyzszenia:'Ile metrów było pod górę i jak bardzo to utrudnia bieg.',interwaly:'Ile trwają same powtórzenia, a ile przerwy.',obciazenie:'Czas treningu pomnożony przez to, jak ciężki to rodzaj biegu.',forma:'Porównanie treningu z ostatnich sześciu tygodni i ostatniego tygodnia.',monotonia:'Czy dni w tygodniu bardzo różnią się od siebie.',wzrost:'Czy ten tydzień jest dużo większy od poprzednich.',prognoza:'Na jaki czas może wystarczyć taka forma, od–do.',rekordy:'Twój najszybszy cały bieg na danym dystansie.',realizacja:'Ile z planu zostało zrobione.',dryf:'Czy pod koniec równego biegu serce pracuje coraz mocniej.',okresy:'Od kiedy do kiedy liczymy tydzień, miesiąc, sezon i rok.',rokDoRoku:'Ten rok do dziś obok tej samej części poprzedniego roku.',rekordTrasa:'Czy trasa rekordu mogła pomóc albo przeszkodzić.',stanWiedzy:'Które dane o Tobie One ma, a których nie.',wolniej:'Co jeszcze się zmieniło, gdy tempo spadło. To nie jest wskazanie przyczyny.',sezon:'Czy trenujesz równo i czy kilometrów przybywa.',przygotowania:'Jak wyglądało 12 tygodni przed startem.',warunki:'Czy dwa wyniki da się uczciwie porównać mimo trasy i pogody.',odchylenia:'Co działo się wtedy, gdy trening wyszedł inaczej niż w planie.',wiarygodnosc:'Czy zapis wygląda na prawdziwy bieg, a nie błąd urządzenia.'})
export function macierzMetod(){for(const k of Object.keys(METODY))if(!KLASY[k]||!DLA_CZLOWIEKA[k])throw Error('Metoda bez rodzaju albo opisu: '+k);return Object.entries(METODY).map(([k,m])=>({id:k,nazwa:m.nazwa,gdzie:LAB.includes(k)?'laboratorium':'One',rodzaj:KLASY[k],dlaCzlowieka:DLA_CZLOWIEKA[k],wzor:m.wzor,wymaga:m.zakres,niepotwierdzone:m.zrodla.filter(z=>['niepotwierdzone w źródle','fragment wyszukiwarki'].includes(z.pewnosc)).map(z=>z.opis),umowa:m.zrodla.some(z=>z.pewnosc==='umowa BiegaMy'),zrodla:m.zrodla,ograniczenia:m.ograniczenia}))}
export function kontrakt(){return {
  kontrakt:'biegamy-sport-koncowy-v1',stan:'2026-12-31',silnik:SILNIK,zastepuje:Object.keys(DOKUMENTY.zastapione),mapa:mapa(),modulyUzywanePrzezOne:uzywane(),statystyki:STATYSTYKI,
  brakPomiaru:'null albo osobny licznik (bezDystansu, bezPomiaruRuchu), nigdy 0',dzien:{dziennik:'dzień w miejscu biegu',rekordy:'dzień w miejscu biegu',trener:'dzień w miejscu biegu',odznaki:'dzień w Polsce',akcje:'dzień w Polsce',pojedynki:'dzień w Polsce'},
  jedenWysilek:{przypadki:PRZYPADKI.length,plik:'przypadki-pomiaru.mjs',uruchomienie:'odbior/droga-pomiaru.mjs'},
  odznaki:{zasady:['decyduje data treningu','data importu i otwarcia nie ma znaczenia','zdobyta zostaje','jeden wysiłek liczy się raz','pierwsze przeliczenie bez lawiny powiadomień','jedno podsumowanie odzyskanych','odznaki z danych zdrowotnych wstrzymane','zamrożone wyniki akcji nienaruszone'],wstrzymane:[...WSTRZYMANE],bezReguly:'ukryte, dopóki osoba ich nie ma (łatka 05)',kolekcjaDlaInnych:'bez odznak wstrzymanych (łatka 07)'},
  wieslaw:{zrodloLiczb:'odczyty '+N+' sesją pytającego albo rachunek z liczb z pytania',model:'objaśnia, nie liczy i nie ustanawia faktów',pamiecLiczb:'brak: wątek pamięta temat i dzień, a liczbę czyta od nowa',
    uniewaznia:[['poprawka, ukrycie, przywrócenie, późny import','następne pytanie czyta nowe dane'],['zmiana zgody','sesje obu stron wygasają, nowa nie dostaje danych'],['zmiana trenera','jak zmiana zgody'],['odejście z klubu','sesja traci dostęp; dane klubu przestają być czytane']],dowod:'zgodnosc-ekranow.test.mjs',cloudIII:'wieslaw-towarzysz-v1, punkt 6: dane sportowe sesją pytającego, bez szerszego dostępu'},
  nieIdzieZaPoprawka:[['zamknięte akcje (heritage_zamkniete)','wynik zamrożony decyzją Dyrektora'],['kilometry osób, które odeszły (heritage_akcja_odeszli)','sama suma, bez osoby'],['rekord wpisany ręcznie (rekordy_osobiste)','poprawia go osoba'],['odznaki i medale','zostają decyzją Dyrektora']],
  latki:['04-zegar-z-domu','05-odznaki-bez-reguly','06-podpis-czasu','07-odznaki-zdrowotne-prywatne'],
  dokumenty:DOKUMENTY}}
const T=(g,l)=>['| '+g.join(' | ')+' |','|'+g.map(()=>'---').join('|')+'|',...l.map(w=>'| '+w.map(x=>String(x??'—').replace(/\|/g,'/')).join(' | ')+' |')].join('\n')
export function dokumentMapy(){const k=kontrakt(),ile=s=>k.mapa.filter(x=>x.stan===s).length
  return `# Mapa silnika sportowego

Stan z 31.12.2026, One \`${SILNIK.slice(0,8)}\`. Plik generuje \`odbior/generuj-sb8.mjs\`: każdy wiersz „w One” ma sprawdzony plik obliczenia i ekran.

W One działa ${ile('w One')} z ${k.mapa.length} pozycji. ${ile('laboratorium')} są tylko w laboratorium, 1 czeka jako łatka. Dla przewyższeń okresu nie ma danych, a suma sezonu nie ma ekranu.

${T(['Funkcja','Stan','Liczy','Dane','Ekran','Wiesław','Zgoda'],k.mapa.map(x=>[x.funkcja,x.stan==='w One'?x.stan:'**'+x.stan+'**',x.kod,x.dane,x.ekran,x.wieslaw?.join(', '),x.zgoda]))}

„Zgoda” mówi, na co osoba musi pozwolić, żeby liczbę zobaczył trener. Własne liczby osoba widzi zawsze.

## Moje pliki, których używa One

${T(['Plik','Kto z niego korzysta'],Object.entries(k.modulyUzywanePrzezOne).map(([a,b])=>['`'+a+'`',b.join(', ')]))}

Pozostałe pliki tego katalogu to laboratorium, testy i narzędzia odbioru. Nie podłączaj ich zamiast istniejących modułów One.

## Dokumenty

**Obowiązują:** ${Object.entries(DOKUMENTY.aktualne).map(([a,b])=>'`'+a+'` ('+b+')').join('; ')}.

${T(['Zastąpiony','Czytaj zamiast niego'],Object.entries(DOKUMENTY.zastapione).map(([a,b])=>['`'+a+'`','`'+b+'`']))}

**Zapis historyczny**, nie instrukcja: ${DOKUMENTY.zapisHistoryczny.map(x=>'`'+x+'`').join(', ')}.
`}
export function dokumentMetod(){const m=macierzMetod()
  return `# Macierz metod

Generuje \`odbior/generuj-sb8.mjs\` z \`metody.mjs\` i listy statystyk. To nie są porady medyczne ani ocena ryzyka urazu.

- **Zmierzone:** podało urządzenie albo osoba.
- **Obliczone:** wynika z pomiarów prostym rachunkiem.
- **Prognoza:** szacunek przyszłego wyniku, zawsze od–do.
- **Heurystyka:** umowna reguła, pomocna, ale nie pomiar.
- **Hipoteza:** związek, którego badania nie rozstrzygnęły.
- **Brak danych:** One mówi, czego brakuje, i nie podaje liczby.

## Liczby w One

${T(['Liczba','Rodzaj','Źródło','Jednostka','Okres','Zaokrąglenie','Czego nie znaczy'],STATYSTYKI.map(x=>[x.nazwa,x.rodzaj,x.zrodlo,x.jednostka,x.okres,x.zaokraglenie,x.ograniczenie]))}

## Metody

${T(['Metoda','Gdzie','Rodzaj','Po ludzku','Wzór','Czego wymaga','Ograniczenia'],m.map(x=>[x.nazwa,x.gdzie,x.rodzaj,x.dlaCzlowieka,x.wzor,x.wymaga,x.ograniczenia.slice(0,3).join('; ')]))}

## Czego nie potwierdziłem w źródle

Tych twierdzeń nie potwierdziłem w pełnym tekście pracy. Nie przedstawiaj ich jako ustaleń autora:

${m.flatMap(x=>x.niepotwierdzone.map(n=>'- **'+x.nazwa+':** '+n)).join('\n')}

Pełnych tekstów prac nie czytałem. Pewność każdego źródła stoi w \`metody.mjs\`.
`}
export const PLIKI={'MAPA-SILNIKA-SPORTOWEGO.md':dokumentMapy,'MACIERZ-METOD.md':dokumentMetod,'kontrakt-koncowy.json':()=>JSON.stringify(kontrakt(),null,1)+'\n'}
if(process.argv[1]===fileURLToPath(import.meta.url))for(const [n,f] of Object.entries(PLIKI))writeFileSync(new URL(n,TU),f())
