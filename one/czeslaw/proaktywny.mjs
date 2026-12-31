// Proaktywny Wiesław (Wiesław Next, etap 10, laboratorium). Wiesław sam zauważa sytuacje i przygotowuje podpowiedzi.
// Podpowiedź to nie działanie. Wiesław niczego nie zmienia w planie, nie wysyła wiadomości, nikogo nie zapisuje na zawody
// i nie decyduje za człowieka. Każda podpowiedź mówi: dlaczego powstała, na jakich danych stoi, co się stanie po przyjęciu
// i co, jeśli zostanie pominięta, oraz do kiedy jest ważna. Człowiek ją przyjmuje, odrzuca albo odkłada.
// Przyjęcie oddaje następny krok: pytanie, na które Wiesław odpowie, albo miejsce w One, w którym człowiek zrobi to sam.
//
// Wykrywanie działa na żądanie, z tych samych odczytów i tą samą sesją co rozmowa. Nie ma zadań w tle ani powiadomień.
// Zapisywana jest wyłącznie decyzja pod kluczem sytuacji („start:2027-01-03:14”), nigdy treść. Klucze podpowiedzi trenera
// nie zawierają zawodników: nazwy osób powstają na nowo przy każdym odczycie, więc cofnięta zgoda od razu je zabiera.
import {kasowanie} from '../ochrona/kasowanie.mjs'

export const NARAZ=3,DZIENNIE=6,ODLOZENIE=86400000,SLAD_DECYZJI=60*86400000,ODRZUCEN=3,WYCISZENIE=30*86400000
export const DECYZJE=Object.freeze(['przyjmij','odrzuc','odloz'])
const DZIEN=86400000
const km=m=>(Math.round(m/100)/10).toLocaleString('pl-PL')+' km'
const kilka=n=>n%10>=2&&n%10<=4&&(n%100<12||n%100>14)
const ile=(n,a,b,c)=>n+' '+(n===1?a:kilka(n)?b:c)
const wymien=(l,max=5)=>l.slice(0,max).join(', ')+(l.length>max?' i '+(l.length-max)+' więcej':'')
const plus=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*DZIEN).toISOString().slice(0,10)
const dni=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/DZIEN)
// Koniec dnia w Warszawie zapisany jako dzień: ważność liczymy w dniach kalendarzowych, nie w godzinach od wykrycia.
const doKonca=(dzis,n=0)=>plus(dzis,n)
const czasS=x=>{
  const s=Math.round(x),m=Math.floor(s/60),sek=s%60
  return (m>=60?Math.floor(m/60)+':'+String(m%60).padStart(2,'0'):String(m))+':'+String(sek).padStart(2,'0')
}

// Progi startu: podpowiedź wraca przy 14, 7, 3 i 1 dniu, za każdym razem jako nowa sytuacja.
const PROGI_STARTU=[1,3,7,14]
// Sytuacje zawodnika. Każda funkcja dostaje odczyty (r) i zwraca podpowiedź albo null. Kolejność na liście to priorytet.
const ZAWODNIK=[
  // Sygnały One o obciążeniu: Wiesław proponuje rozmowę z trenerem. Nie pisze do niego sam.
  r=>{
    const s=(r.forma?.sygnaly??[]).filter(x=>['szybki wzrost kilometrów','zmęczenie wyraźnie nad formą'].includes(x.rodzaj))
    if(!s.length)return null
    return {klucz:'obciazenie:'+r.dzis,rodzaj:'rozmowa-o-obciazeniu',tytul:'Warto omówić obciążenie z trenerem',
      powod:'One oznaczył: '+s.map(x=>x.rodzaj).join(', ')+'.',podstawa:s.map(x=>x.rodzaj==='szybki wzrost kilometrów'?'Ostatnie 7 dni: '+km(x.metry??0)+', średnia z czterech wcześniejszych tygodni: '+km(x.srednia??0)+'.'
        :'TSB '+String(x.tsb).replace('.',',')+' przy progu '+String(x.prog).replace('.',',')+'.'),
      konsekwencje:{przyjecie:'Przygotuję listę tematów do rozmowy z trenerem. Wiadomość wyślesz samodzielnie, jeśli zechcesz.',pominiecie:'Plan zostaje bez zmian. Sygnał w One będzie widoczny, dopóki liczby się nie zmienią.'},
      wygasa:doKonca(r.dzis,2),krok:{pytanie:'O czym porozmawiać z trenerem?'}}
  },
  // Dzisiejszy trening jeszcze niewykonany, po południu.
  r=>{
    const dzis=(r.plan?.jednostki??[]).filter(j=>j.data===r.dzis&&j.stan!=='odpoczynek'&&j.stan!=='wykonany')
    if(!dzis.length||r.godzina<15)return null
    const zrobione=(r.plan.jednostki??[]).filter(j=>j.stan==='wykonany').reduce((a,j)=>a+(j.wykonano?.metry??0),0),plan=(r.plan.jednostki??[]).reduce((a,j)=>a+(j.metry??0),0)
    return {klucz:'trening:'+r.dzis,rodzaj:'przypomnienie-o-treningu',tytul:'Dzisiejszy trening czeka',
      powod:'Jest po '+r.godzina+':00, a dzisiejszej jednostki nie ma jeszcze w dzienniku.',podstawa:['Plan na dziś: '+dzis.map(j=>j.typ+(j.metry?' '+km(j.metry):'')).join(', ')+'.','W tym tygodniu wykonane '+km(zrobione)+' z '+km(plan)+' planu.'],
      konsekwencje:{przyjecie:'Pokażę, co dokładnie masz dziś w planie.',pominiecie:'Nic się nie zmieni. Jednostka zostanie w planie jako niewykonana, dopóki jej nie rozliczysz.'},
      wygasa:doKonca(r.dzis),krok:{pytanie:'Co mam dziś w planie?'}}
  },
  // Start za 14, 7, 3 albo 1 dzień.
  r=>{
    const start=(r.starty?.starty??[]).filter(x=>x.dzien>=r.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1)[0]
    if(!start)return null
    const zostalo=dni(r.dzis,start.dzien),prog=PROGI_STARTU.find(p=>zostalo<=p)
    if(prog===undefined)return null
    return {klucz:'start:'+start.dzien+':'+prog,rodzaj:'zblizajacy-sie-start',tytul:zostalo===0?'Dziś start':'Start za '+ile(zostalo,'dzień','dni','dni'),
      powod:'Zbliża się zapisany start.',podstawa:[start.nazwa+', '+start.dzien+', '+km(start.metry)+'.'],
      konsekwencje:{przyjecie:'Zestawię formę, ostatnie tygodnie i prognozę One dla tego dystansu.',pominiecie:'Nic się nie zmieni. Przypomnę przy następnym progu: '+(PROGI_STARTU.filter(p=>p<prog).at(-1)??0)+' dni przed startem.'},
      wygasa:doKonca(r.dzis,Math.min(zostalo,2)),krok:{pytanie:'Jak wygląda moja forma przed startem?'}}
  },
  // Nowy rekord z ostatnich siedmiu dni: o świeżości rozstrzyga ważność podpowiedzi (wykryj odrzuca przeterminowane).
  r=>{
    const nowe=(r.rekordy?.rekordy??[]).filter(x=>x.dzien&&x.dzien<=r.dzis).sort((a,b)=>a.dzien<b.dzien?1:-1)[0]
    if(!nowe)return null
    return {klucz:'rekord:'+nowe.dystans.replace(/[^a-z0-9]/gi,'')+':'+nowe.dzien,rodzaj:'rekord',tytul:'Nowy rekord: '+nowe.dystans,
      powod:'W dzienniku pojawił się najlepszy wynik na tym dystansie.',podstawa:[nowe.dystans+': '+czasS(nowe.czas)+', '+nowe.dzien+'.'],
      konsekwencje:{przyjecie:'Pokażę ten wynik na tle wcześniejszych i ostatnich tygodni treningu.',pominiecie:'Nic się nie zmieni. Rekord zostaje w profilu.'},
      wygasa:doKonca(nowe.dzien,7),krok:{pytanie:'Pokaż analizę długoterminową'}}
  },
  // Podsumowanie zakończonego tygodnia: w poniedziałek i wtorek, bo ważność kończy się dwa dni po niedzieli.
  r=>{
    const t=(r.forma?.tygodnie??[]).filter(x=>!x.trwa).at(-1)
    if(!t||!t.treningi)return null
    return {klucz:'tydzien:'+t.od,rodzaj:'podsumowanie-tygodnia',tytul:'Tydzień zamknięty',
      powod:'Skończył się tydzień z treningami.',podstawa:['Tydzień '+t.od+' do '+t.do+': '+km(t.metry)+', dni treningowych: '+t.dni+'.'],
      konsekwencje:{przyjecie:'Przygotuję podsumowanie tygodnia z danych w dzienniku. Niczego nie publikuję.',pominiecie:'Nic się nie zmieni. Podsumowanie możesz zamówić w każdej chwili.'},
      wygasa:doKonca(t.do,2),krok:{pytanie:'Podsumuj ostatni tydzień'}}
  },
  // Spadek regularności: ostatni pełny tydzień wyraźnie poniżej własnej średniej z czterech wcześniejszych.
  r=>{
    const pelne=(r.forma?.tygodnie??[]).filter(x=>!x.trwa),t=pelne.at(-1),tlo=pelne.slice(-5,-1).filter(x=>x.treningi>0)
    if(!t||tlo.length<3)return null
    const zwykle=tlo.reduce((a,x)=>a+x.dni,0)/tlo.length
    if(zwykle-t.dni<2)return null
    return {klucz:'regularnosc:'+t.od,rodzaj:'zmiana-regularnosci',tytul:'Mniej treningów niż zwykle',
      powod:'Ostatni pełny tydzień odbiega od Twojej własnej średniej.',podstawa:['Tydzień '+t.od+' do '+t.do+': dni treningowych '+t.dni+'.','Twoja średnia z wcześniejszych tygodni: '+zwykle.toLocaleString('pl-PL',{maximumFractionDigits:1})+'.'],
      konsekwencje:{przyjecie:'Pokażę ostatnie tygodnie obok siebie, bez oceniania.',pominiecie:'Nic się nie zmieni. To informacja, nie zarzut: przerwy bywają potrzebne.'},
      wygasa:doKonca(t.do,5),krok:{pytanie:'Pokaż analizę długoterminową'}}
  },
  // Niepełne wpisy w dzienniku wstrzymują liczenie formy.
  r=>{
    const f=r.forma?.forma
    if(f?.stan!=='braki'||!(f.brakow>0))return null
    return {klucz:'dane:'+r.dzis.slice(0,8)+f.brakow,rodzaj:'niepelne-dane',tytul:'Wpisy do uzupełnienia',
      powod:'One wstrzymał liczenie formy, bo części wpisów brakuje danych.',podstawa:['Wpisów bez rodzaju, czasu albo rozliczenia w planie: '+f.brakow+'.'],
      konsekwencje:{przyjecie:'Wskażę miejsce w One, w którym je uzupełnisz. Sam niczego nie dopisuję.',pominiecie:'Forma pozostanie wstrzymana, a analizy będą mówić o brakach.'},
      wygasa:doKonca(r.dzis,3),krok:{ekran:'dziennik'}}
  },
  // Wczorajszy albo dzisiejszy wykonany trening bez odczucia. Sama informacja o braku nie jest daną o zdrowiu.
  r=>{
    const j=(r.plan?.jednostki??[]).filter(x=>x.stan==='wykonany'&&x.data>=plus(r.dzis,-1)&&x.data<=r.dzis).sort((a,b)=>a.data<b.data?1:-1)[0]
    if(!j||!r.odczucie||r.odczucie.plan!==j.id||r.odczucie.jest)return null
    return {klucz:'odczucie:'+j.data+':'+j.id,rodzaj:'brak-odczucia',tytul:'Jak było na treningu?',
      powod:'Trening jest w dzienniku, ale bez Twojego odczucia.',podstawa:[j.typ+' z '+j.data+(j.wykonano?.metry??j.metry?', '+km(j.wykonano?.metry??j.metry):'')+'.'],
      konsekwencje:{przyjecie:'Wskażę trening w dzienniku. Odczucie wpisujesz sama albo sam; ja go nie zgaduję.',pominiecie:'Nic się nie zmieni. Analiza tego treningu powie, że odczucia brakuje.'},
      wygasa:doKonca(j.data,2),krok:{ekran:'trening'}}
  }
]
// Sytuacje trenera. Podpowiedzi zbiorcze: jedna na rodzaj i dzień, z nazwami osób czytanymi na nowo przy każdym odczycie.
const TRENER=[
  r=>{
    const l=r.przeglad?.uwaga??[]
    if(!l.length)return null
    return {klucz:'uwaga:'+r.dzis,rodzaj:'zawodnicy-do-uwagi',tytul:ile(l.length,'osoba wymaga','osoby wymagają','osób wymaga')+' uwagi',
      powod:'One oznaczył sygnały u Twoich zawodników.',podstawa:l.slice(0,5).map(a=>a.nazwa+': '+a.sygnaly.join(', ')+'.'),
      konsekwencje:{przyjecie:'Omówię te osoby po kolei, z danych, które dziś widzisz. Planu nie zmieniam; mogę przygotować propozycję korekty do Twojej decyzji.',pominiecie:'Nic się nie zmieni. Sygnały zostają w Zespole.'},
      wygasa:doKonca(r.dzis),krok:{pytanie:'Kto wymaga uwagi?'}}
  },
  r=>{
    const l=r.zalegle?.osoby??[]
    if(!l.length)return null
    return {klucz:'odpowiedzi:'+r.dzis,rodzaj:'zalegle-odpowiedzi',tytul:'Na odpowiedź '+(kilka(l.length)?'czekają ':'czeka ')+ile(l.length,'osoba','osoby','osób'),
      powod:'W Wiadomościach są nieprzeczytane wiadomości od zawodników.',podstawa:[wymien(l.map(a=>a.nazwa))+'.'],
      konsekwencje:{przyjecie:'Pokażę, kto czeka. Odpowiedzi piszesz i wysyłasz samodzielnie w Wiadomościach.',pominiecie:'Nic się nie zmieni. Wiadomości zostają nieprzeczytane.'},
      wygasa:doKonca(r.dzis),krok:{pytanie:'Kto czeka na odpowiedź?'}}
  },
  r=>{
    const l=[...new Map((r.przeglad?.planWczoraj??[]).filter(a=>a.stan==='brak danych').map(a=>[a.id,a.nazwa])).values()]
    if(!l.length)return null
    return {klucz:'wczoraj:'+r.dzis,rodzaj:'pominiete-treningi',tytul:'Wczorajszy trening bez rozliczenia: '+l.length,
      powod:'Wczorajsze jednostki z planu nie mają wykonania w dzienniku.',podstawa:[wymien(l)+'.'],
      konsekwencje:{przyjecie:'Pokażę wczorajszy plan zespołu. O tym, czy pisać do zawodnika, decydujesz Ty.',pominiecie:'Nic się nie zmieni. Jednostki pozostaną nierozliczone.'},
      wygasa:doKonca(r.dzis),krok:{pytanie:'Kto wczoraj nie zrobił treningu?'}}
  },
  // Brak planu na przyszły tydzień: od czwartku. Nazwy tylko tych zawodników, których plan trener może dziś czytać.
  r=>{
    const l=r.bezPlanu
    if(!l?.osoby.length)return null
    return {klucz:'bez-planu:'+l.tydzien,rodzaj:'brak-planu',tytul:'Bez planu na przyszły tydzień: '+l.osoby.length,
      powod:'Zbliża się nowy tydzień, a te osoby nie mają w nim żadnej jednostki.',podstawa:['Tydzień od '+l.tydzien+': '+wymien(l.osoby)+'.',...(l.pominieto?['Sprawdzonych zawodników: '+l.sprawdzono+'. Pozostałych sprawdzę przy następnym odczycie.']:[])],
      konsekwencje:{przyjecie:'Otworzę rozmowę o pierwszej z tych osób. Szkic planu przygotuję dopiero na Twoją prośbę i zapiszesz go samodzielnie.',pominiecie:'Nic się nie zmieni. Zawodnicy zaczną tydzień bez planu.'},
      wygasa:doKonca(l.tydzien,-1),krok:{ekran:'zespol'}}
  },
  r=>{
    const l=(r.przeglad?.starty??[]).filter(a=>a.dzien>=r.dzis&&dni(r.dzis,a.dzien)<=14)
    if(!l.length)return null
    const tydzien=plus(r.dzis,-((new Date(r.dzis+'T12:00:00Z').getUTCDay()+6)%7))
    return {klucz:'starty:'+tydzien,rodzaj:'zblizajace-sie-starty',tytul:'Starty w ciągu dwóch tygodni: '+l.length,
      powod:'Twoi zawodnicy mają zapisane starty w najbliższych 14 dniach.',podstawa:l.slice(0,5).map(a=>a.nazwa+': '+a.start+', '+a.dzien+'.'),
      konsekwencje:{przyjecie:'Pokażę listę startów. Przygotowanie do startu omówimy osobno dla każdej osoby.',pominiecie:'Nic się nie zmieni. Starty są też w porannym przeglądzie.'},
      wygasa:doKonca(tydzien,6),krok:{pytanie:'Jakie są najbliższe starty?'}}
  }
]
export const RODZAJE_PODPOWIEDZI=Object.freeze({zawodnik:['rozmowa-o-obciazeniu','przypomnienie-o-treningu','zblizajacy-sie-start','rekord','podsumowanie-tygodnia','zmiana-regularnosci','niepelne-dane','brak-odczucia'],
  trener:['zawodnicy-do-uwagi','zalegle-odpowiedzi','pominiete-treningi','brak-planu','zblizajace-sie-starty']})

// Wszystkie sytuacje, które dziś zachodzą, w kolejności priorytetu. Bez filtrów decyzji: te nakłada magazyn.
export function wykryj(rola,r){
  const lista=rola==='zawodnik'?ZAWODNIK:rola==='trener'?TRENER:[]
  return lista.map(f=>f(r)).filter(p=>p&&p.wygasa>=r.dzis)
}

const blad=(kod,powod)=>Object.assign(Error('Wiesław: '+powod),{kod,powod})
// Decyzje o podpowiedziach. stan: przyjeta, odrzucona, odlozona albo pokazana (żeby liczyć dzienny limit nowych).
export function podpowiedzi(db,{zegar=Date.now}={}){
  db.exec(`CREATE TABLE IF NOT EXISTS czeslaw_podpowiedzi(
    org TEXT NOT NULL,konto TEXT NOT NULL,rola TEXT NOT NULL,klucz TEXT NOT NULL,rodzaj TEXT NOT NULL,stan TEXT NOT NULL CHECK(stan IN('pokazana','przyjeta','odrzucona','odlozona')),
    pokazano INTEGER NOT NULL,rozstrzygnieto INTEGER,odlozono_do INTEGER,PRIMARY KEY(org,konto,rola,klucz)) STRICT;
    CREATE INDEX IF NOT EXISTS czeslaw_podpowiedzi_czas ON czeslaw_podpowiedzi(pokazano)`)
  const kasuj=kasowanie(db)
  const jedna=db.prepare('SELECT stan,pokazano,odlozono_do FROM czeslaw_podpowiedzi WHERE org=? AND konto=? AND rola=? AND klucz=?')
  const nowa=db.prepare("INSERT INTO czeslaw_podpowiedzi VALUES(?,?,?,?,?,'pokazana',?,NULL,NULL) ON CONFLICT DO NOTHING")
  const dzisNowych=db.prepare('SELECT count(*) n FROM czeslaw_podpowiedzi WHERE org=? AND konto=? AND rola=? AND pokazano>=?')
  const zmien=db.prepare("UPDATE czeslaw_podpowiedzi SET stan=?,rozstrzygnieto=?,odlozono_do=? WHERE org=? AND konto=? AND rola=? AND klucz=? AND stan IN('pokazana','odlozona')")
  const stare=db.prepare('DELETE FROM czeslaw_podpowiedzi WHERE pokazano<=?'),konta=db.prepare('DELETE FROM czeslaw_podpowiedzi WHERE konto=?')
  const calosc=db.prepare('SELECT org,rola,rodzaj,stan,pokazano,rozstrzygnieto FROM czeslaw_podpowiedzi WHERE konto=? AND pokazano>? ORDER BY pokazano,klucz')
  const odrzucane=db.prepare("SELECT rodzaj,count(*) n FROM czeslaw_podpowiedzi WHERE org=? AND konto=? AND rola=? AND stan='odrzucona' AND rozstrzygnieto>? GROUP BY rodzaj")
  const sprzataj=()=>kasuj(()=>stare.run(zegar()-SLAD_DECYZJI).changes)
  return {
    // Z wykrytych sytuacji zostają te, o których człowiek jeszcze nie zdecydował: najwyżej jedna na rodzaj, NARAZ naraz
    // i DZIENNIE nowych na dobę. Odrzucona i przyjęta nie wracają. Odłożona wraca po dobie.
    wybierz(k,wykryte){
      const teraz=zegar(),odDoby=teraz-DZIEN,rodzaje=new Set(),wynik=[]
      // Rodzaj odrzucony trzy razy w ciągu 30 dni milknie na ten czas: człowiek powiedział wyraźnie, że tego nie chce.
      const wyciszone=new Set(odrzucane.all(k.org,k.konto,k.rola,teraz-WYCISZENIE).filter(x=>x.n>=ODRZUCEN).map(x=>x.rodzaj))
      let nowych=dzisNowych.get(k.org,k.konto,k.rola,odDoby).n
      for(const p of wykryte){
        if(wynik.length>=NARAZ)break
        if(rodzaje.has(p.rodzaj)||wyciszone.has(p.rodzaj))continue
        const d=jedna.get(k.org,k.konto,k.rola,p.klucz)
        if(d&&(d.stan==='przyjeta'||d.stan==='odrzucona'||d.stan==='odlozona'&&d.odlozono_do>teraz))continue
        if(!d){
          if(nowych>=DZIENNIE)continue
          nowa.run(k.org,k.konto,k.rola,p.klucz,p.rodzaj,teraz)
          nowych++
        }
        rodzaje.add(p.rodzaj)
        wynik.push(p)
      }
      return wynik
    },
    rozstrzygnij(k,klucz,decyzja){
      if(!DECYZJE.includes(decyzja))throw blad(400,'zla-decyzja')
      const d=jedna.get(k.org,k.konto,k.rola,klucz)
      if(!d)throw blad(404,'brak-podpowiedzi')
      const teraz=zegar(),stan={przyjmij:'przyjeta',odrzuc:'odrzucona',odloz:'odlozona'}[decyzja]
      if(zmien.run(stan,teraz,decyzja==='odloz'?teraz+ODLOZENIE:null,k.org,k.konto,k.rola,klucz).changes!==1)throw blad(409,'juz-rozstrzygnieta')
      return {stan,...(decyzja==='odloz'?{wraca:teraz+ODLOZENIE}:{})}
    },
    sprzataj,
    usunKonto:konto=>kasuj(()=>konta.run(konto).changes),
    kopia:konto=>calosc.all(konto,zegar()-SLAD_DECYZJI)
  }
}
