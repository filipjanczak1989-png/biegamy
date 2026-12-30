// Studio, Lustro i oddech: prowadzenie głosem rozgrzewki, mobilności, wzmacniania, rozciągania, oddechu i regeneracji.
// Wariant bez kamery jest pełny: kroki przełącza zegar gospodarza albo słowo człowieka („dalej”, „pauza”, „powtórz”, „stop”).
// Nazwy ćwiczeń, składy programów, ustawienia obwodu i fazy oddechu pochodzą z One (js/cwiczenia-nazwy.mjs), żeby nie było drugiego katalogu.
// Zestawy mobilności, rozciągania, regeneracji i spokojnego oddechu są autorskie i czekają na przegląd fizjoterapeuty (doPrzegladu).
// Oddech „wim” (hiperwentylacja) jest pominięty, tak jak u starego Czesława. Kamery, grafiki postaci i robota tu nie ma: są kontrakty.
import '../../js/cwiczenia-nazwy.mjs'
const N=globalThis.BM_CWICZENIA_NAZWY

export const KONTRAKT_STUDIO='wieslaw-studio-v1',KONTRAKT_LUSTRA='wieslaw-lustro-v1',KONTRAKT_ROBOTA='wieslaw-robot-v1',KONTRAKT_SCENY='wieslaw-scena-studia-v1',KONTRAKT_ANIMACJI='wieslaw-animacja-cwiczenia-v1'
// Próg pewności odczytu z kamery, taki sam jak w one/studio/lustro.mjs. Poniżej progu powtórzenie się nie liczy.
export const PEWNOSC_LUSTRA=60
const AUTORSKIE={
  mobilnosc:{tytul:'Mobilność przed biegiem',poCo:'Kilka minut ruchu w stawach, żeby pierwsze kilometry nie były sztywne.',cwiczenia:[
    ['krazeniaRamion','Krążenia ramion',30],['krazeniaBioder','Krążenia bioder',30],['wymachyNogi','Wymachy nogi w przód i w tył',30,'noga'],['skretyTulowia','Skręty tułowia w staniu',30],['kociGrzbiet','Koci grzbiet',40],['przysiadPauza','Głęboki przysiad z pauzą',30]]},
  rozciaganie:{tytul:'Spokojne rozciąganie',poCo:'Łagodne rozciąganie po wysiłku. Bez sprężynowania i bez bólu.',cwiczenia:[
    ['lydka','Łydka przy ścianie',30,'noga'],['tylUda','Tył uda w skłonie',30,'noga'],['czworoglowy','Przód uda w staniu',30,'noga'],['posladek','Pośladek, czwórka w leżeniu',30,'noga'],['zginaczBiodra','Zginacz biodra w wykroku',30,'noga'],['bokTulowia','Bok tułowia',20,'strona']]},
  schlodzenie:{tytul:'Schłodzenie po biegu',poCo:'Kilka minut marszu i łagodnego rozciągania, żeby tętno i oddech wróciły do spokoju.',cwiczenia:[
    ['marszSpokojny','Spokojny marsz',180],['oddechPrzepona','Oddech przeponą',60],['lydka','Łydka przy ścianie',30,'noga'],['tylUda','Tył uda w skłonie',30,'noga'],['czworoglowy','Przód uda w staniu',30,'noga'],['zginaczBiodra','Zginacz biodra w wykroku',30,'noga']]},
  regeneracja:{tytul:'Regeneracja po treningu',poCo:'Wyciszenie po biegu: spokojny ruch, oddech i lekkie rozciąganie.',cwiczenia:[
    ['marszWMiejscu','Spokojny marsz w miejscu',60],['oddechPrzepona','Oddech przeponą',60],['lydka','Łydka przy ścianie',30,'noga'],['tylUda','Tył uda w skłonie',30,'noga'],['posladek','Pośladek, czwórka w leżeniu',30,'noga'],['nogiWyzej','Leżenie z nogami wyżej',120]]}
}
const ODDECHY={...N.oddechFazy,spokojny:{cykle:8,fazy:[['wdech',4],['wydech',6]],autorski:true}}
const NAZWY_ODDECHU={'478':'Oddech 4-7-8',box:'Oddech po kwadracie',spokojny:'Spokojny oddech'}
export const RODZAJE_STUDIO=Object.freeze(['rozgrzewka','mobilnosc','wzmacnianie','rozciaganie','oddech','regeneracja','schlodzenie'])
// Jak wykonać ćwiczenie i jak je ułatwić. Zdania autorskie, do przeglądu fizjoterapeuty; nie oceniają techniki i nie obiecują efektu.
export const JAK=Object.freeze({
  przysiad:'Stopy na szerokość bioder, ciężar na całych stopach. Biodra cofasz jak do krzesła, kolana idą nad palce stóp, plecy proste. Schodzisz tak nisko, jak jest wygodnie, i wstajesz.',
  wykrok:'Duży krok w przód, oba kolana uginasz mniej więcej do kąta prostego, tułów pionowo. Odepchnij się przednią nogą i wróć. Potem druga noga.',
  wykrokRotacja:'Wykrok w przód, a w dole spokojny skręt tułowia w stronę przedniej nogi. Wróć do środka i wstań.',
  mostek:'Leżysz na plecach, stopy przy pośladkach. Napnij pośladki i unieś biodra, aż uda i tułów stworzą jedną linię. Chwila na górze i powoli w dół.',
  mostekJednonoz:'Jak zwykły mostek, ale jedna noga jest wyprostowana w powietrzu. Biodra trzymaj równo, bez opadania na bok.',
  plank:'Podpór na przedramionach i palcach stóp. Ciało w jednej linii od głowy do pięt, brzuch napięty, oddychasz spokojnie.',
  plankBok:'Leżysz na boku, podpór na przedramieniu. Unieś biodra, żeby ciało było proste jak deska. Druga ręka na biodrze.',
  deadBug:'Leżysz na plecach, ręce w górze, nogi ugięte nad biodrami. Powoli opuszczasz przeciwną rękę i nogę, lędźwie cały czas przy podłodze. Zmiana.',
  jaskolka:'Stoisz na jednej nodze, lekko ugiętej. Pochylasz tułów w przód, a wolna noga idzie w tył, aż będą w jednej linii. Powoli wróć.',
  wspiecia:'Stoisz prosto, możesz trzymać się ściany. Wspinasz się wysoko na palce, chwila na górze i powoli opuszczasz pięty.',
  pompki:'Dłonie trochę szerzej niż barki, ciało proste. Uginasz łokcie, klatka zbliża się do podłogi, i wypychasz się w górę.',
  pompkiKolana:'Pompka z kolanami na podłodze. Od kolan do głowy jedna linia, brzuch napięty.',
  pompkiDiament:'Pompka z dłońmi blisko siebie pod klatką, łokcie idą wzdłuż tułowia.',
  superman:'Leżysz na brzuchu. Unosisz jednocześnie ręce i nogi kilka centymetrów nad podłogę, wzrok w dół. Chwila i opuszczasz.',
  brzuszki:'Leżysz na plecach, nogi ugięte. Unosisz łopatki nad podłogę, broda z dala od klatki, i powoli wracasz. Bez szarpania szyi.',
  russianTwist:'Siedzisz z lekko odchylonym tułowiem, nogi ugięte. Skręcasz tułów raz w lewo, raz w prawo, ręce złączone przed sobą.',
  krazeniaRamion:'Stoisz prosto i zataczasz ramionami duże, spokojne koła: kilka w przód, kilka w tył.',
  krazeniaBioder:'Ręce na biodrach, stopy na szerokość barków. Zataczasz biodrami duże koła, w jedną i w drugą stronę.',
  wymachyNogi:'Stań bokiem do ściany i trzymaj się jej. Wolną nogą rób swobodne wymachy w przód i w tył, bez siłowania zakresu.',
  skretyTulowia:'Stopy na szerokość barków, ręce luźno. Skręcasz tułów w lewo i w prawo, biodra zostają w miejscu.',
  kociGrzbiet:'Klęk podparty. Na wydechu zaokrąglasz plecy w górę, na wdechu łagodnie je opuszczasz i patrzysz przed siebie.',
  przysiadPauza:'Schodzisz do głębokiego przysiadu, pięty na podłodze, i zostajesz na dole kilka spokojnych oddechów.',
  lydka:'Ręce na ścianie, jedna noga z tyłu, wyprostowana, pięta na podłodze. Przenosisz ciężar w przód, aż poczujesz łydkę.',
  tylUda:'Jedna noga w przód, pięta na podłodze, palce w górę. Z prostymi plecami pochylasz się nad tę nogę.',
  czworoglowy:'Stojąc, łapiesz stopę za sobą i przyciągasz piętę do pośladka. Kolana blisko siebie, biodra w przód.',
  posladek:'Leżysz na plecach. Kostkę jednej nogi kładziesz na kolanie drugiej i przyciągasz obie nogi do klatki.',
  zginaczBiodra:'Klęk na jednym kolanie, druga noga z przodu. Przesuwasz biodra w przód, tułów pionowo.',
  bokTulowia:'Stoisz prosto, jedna ręka nad głową. Pochylasz się w bok, bez skręcania tułowia.',
  marszWMiejscu:'Spokojny marsz w miejscu, ręce pracują swobodnie, oddech równy.',
  marszSpokojny:'Idź spokojnie, bez pośpiechu. Chodzi o to, żeby oddech i tętno same się uspokoiły.',
  oddechPrzepona:'Jedna dłoń na brzuchu. Wdech nosem tak, żeby uniósł się brzuch, a nie klatka. Długi wydech ustami.',
  nogiWyzej:'Połóż się na plecach i oprzyj nogi wyżej, na przykład o ścianę albo krzesło. Oddychaj spokojnie.'
})
export const LATWIEJ=Object.freeze({
  przysiad:'Przysiad do krzesła: siadasz lekko na krześle i wstajesz. Możesz trzymać się oparcia.',
  wykrok:'Krótszy krok i płytsze zejście, ręka na ścianie dla równowagi. Albo wykrok w tył zamiast w przód.',
  wykrokRotacja:'Sam wykrok bez skrętu tułowia, z ręką na ścianie.',
  mostek:'Unieś biodra tylko trochę, bez zatrzymania na górze.',
  mostekJednonoz:'Zwykły mostek na obu nogach.',
  plank:'Deska z kolanami na podłodze albo z rękami opartymi o krzesło.',
  plankBok:'Deska bokiem z ugiętymi kolanami opartymi o podłogę.',
  deadBug:'Opuszczaj same nogi, na zmianę, a ręce zostaw w górze.',
  jaskolka:'Trzymaj się ściany i pochylaj tylko trochę, tylna stopa może zostać nisko.',
  wspiecia:'Trzymaj się ściany obiema rękami i wspinaj się niżej.',
  pompki:'Pompki na kolanach albo z rękami opartymi o blat.',
  pompkiKolana:'Pompki przy ścianie albo z rękami na blacie.',
  pompkiDiament:'Zwykłe pompki na kolanach, dłonie na szerokość barków.',
  superman:'Unoś na zmianę tylko jedną rękę i przeciwną nogę.',
  brzuszki:'Unoś samą głowę i barki, ręce wzdłuż tułowia.',
  russianTwist:'Stopy oparte na podłodze i mniejszy zakres skrętu.',
  przysiadPauza:'Płytszy przysiad z trzymaniem się futryny albo oparcia.',
  wymachyNogi:'Niższe wymachy, trzymając się ściany obiema rękami.',
  posladek:'Zostaw stopę na podłodze i tylko oprzyj kostkę na kolanie.',
  zginaczBiodra:'Podłóż coś miękkiego pod kolano i przesuń biodra tylko trochę.',
  tylUda:'Ugnij lekko kolano wyprostowanej nogi i pochyl się mniej.'
})
const OGOLNIE_LATWIEJ='Zrób to wolniej, w mniejszym zakresie ruchu i z podparciem. Jeśli nadal jest za trudno, pomiń to ćwiczenie.'
export const OSTRZEZENIE='Jeśli coś zaboli, przerywamy. Powiedz „stop”.',OSTRZEZENIE_ODDECHU='Jak zakręci się w głowie, wróć do zwykłego oddechu.'
// Co człowiek chce robić. Zwraca {rodzaj, program} albo null.
export function rozpoznaj(kanon){
  const t=kanon
  if(/\bschlodz\w*|\bcool ?down\b|\bwycisz\w* po (?:biegu|treningu)/.test(t))return {rodzaj:'schlodzenie'}
  if(!/\b(?:rozgrzewk|rozgrzej|mobiln|rozrusza|rozciag|stretch|oddech|oddycha|uspokoi|wycisz|regenerac|wzmacni|wzmocni|core|brzuch|desk|plank|stabilizac|cwicz|gimnasty|sila nog|gora ciala|pompk)\w*/.test(t))return null
  if(/\b(?:rozgrzewk|rozgrzej)\w*/.test(t))return {rodzaj:'rozgrzewka',program:'rozgrzewka'}
  if(/\b(?:mobiln|rozrusza)\w*/.test(t))return {rodzaj:'mobilnosc'}
  if(/\b(?:rozciag|stretch)\w*/.test(t))return {rodzaj:'rozciaganie'}
  if(/\bregenerac\w*/.test(t))return {rodzaj:'regeneracja'}
  if(/\b(?:oddech|oddycha|uspokoi|wycisz)\w*/.test(t))return {rodzaj:'oddech',program:/4.?7.?8|\bsen\b|\bzasn\w*|\bspac\b/.test(t)?'478':/\bbox\b|kwadrat|pudelk/.test(t)?'box':'spokojny'}
  return {rodzaj:'wzmacnianie',program:/\bnog\w*|\bprzysiad\w*/.test(t)?'nogi':/\bgor\w* cial\w*|\bpompk\w*|\bramion\w*/.test(t)?'gora':/\bstabilizac\w*|\brownowag\w*/.test(t)?'stabilizacja':/\bpeln\w*|\bwszystk\w*/.test(t)?'pelny':'core'}
}
// Scenariusz: lista kroków z czasem. poziom 0 (początkujący) dostaje krótszą pracę, dłuższą przerwę i jedną rundę.
export function scenariusz(rodzaj,{program=null,poziom=1}={}){
  if(!RODZAJE_STUDIO.includes(rodzaj))throw Error('Nieznany rodzaj zajęć: '+rodzaj)
  const kroki=[],krok=k=>kroki.push({nr:kroki.length+1,strona:null,...k})
  let tytul,poCo,doPrzegladu=false
  if(rodzaj==='oddech'){
    const id=Object.hasOwn(ODDECHY,program)&&program!=='wim'?program:'spokojny',o=ODDECHY[id]
    tytul=NAZWY_ODDECHU[id];poCo='Kilka minut spokojnego oddechu, żeby zwolnić tętno i głowę.';doPrzegladu=Boolean(o.autorski)
    krok({typ:'przygotowanie',id:'usiadz',nazwa:'Usiądź albo połóż się wygodnie',sekundy:10})
    krok({typ:'oddech',id,nazwa:tytul,cykle:o.cykle,fazy:o.fazy.map(([faza,s])=>({faza,sekundy:s})),sekundy:o.cykle*o.fazy.reduce((a,[,s])=>a+s,0)})
  }else{
    const zOne=rodzaj==='rozgrzewka'||rodzaj==='wzmacnianie',prog=zOne?(Object.hasOwn(N.sklad,program)?program:rodzaj==='rozgrzewka'?'rozgrzewka':'core'):null,a=zOne?null:AUTORSKIE[rodzaj]
    tytul=zOne?N.programy[prog]:a.tytul;poCo=zOne?N.poCo[prog]:a.poCo;doPrzegladu=!zOne
    const lista=zOne?N.sklad[prog].map(id=>[id,N.cwiczenia[id],null,N.strony[id]??null]):a.cwiczenia
    const praca=zOne?(poziom===0?30:N.obwod.praca):null,przerwa=zOne?(poziom===0?30:N.obwod.przerwa):rodzaj==='mobilnosc'?5:8,rundy=rodzaj==='wzmacnianie'&&poziom>0?N.obwod.rundy:1
    krok({typ:'przygotowanie',id:'start',nazwa:'Przygotuj się',sekundy:N.obwod.przygotowanie})
    for(let r=1;r<=rundy;r++)lista.forEach(([id,nazwa,s,strona],i)=>{
      for(const st of strona?['lewa','prawa']:[null]){
        krok({typ:'cwiczenie',id,nazwa,sekundy:s??praca,strona:st,rodzajStrony:strona??null,runda:r})
        if(i<lista.length-1||st==='lewa'||r<rundy)krok({typ:'przerwa',id:'przerwa',nazwa:'Przerwa',sekundy:st==='lewa'?5:przerwa})
      }
    })
  }
  return Object.freeze({kontrakt:KONTRAKT_STUDIO,rodzaj,program:program??null,tytul,poCo,doPrzegladu,sekundy:kroki.reduce((a,k)=>a+k.sekundy,0),
    kroki:Object.freeze(kroki.map(k=>Object.freeze({...k,robot:k.typ==='cwiczenie'||k.typ==='oddech'?{kontrakt:KONTRAKT_ROBOTA,poza:k.id,strona:k.strona,sekundy:k.sekundy}:null,lustro:k.typ==='cwiczenie'?{kontrakt:KONTRAKT_LUSTRA,obserwuj:k.id,strona:k.strona}:null})))})
}
export const zapowiedz=s=>s.tytul+': '+s.kroki.filter(k=>k.typ==='cwiczenie'||k.typ==='oddech').length+(s.rodzaj==='oddech'?' ćwiczenie oddechowe':' kroków')+', około '+Math.max(1,Math.round(s.sekundy/60))+' minut. '+s.poCo+' Zaczynamy?'
const STRONA={noga:{lewa:'lewa noga',prawa:'prawa noga'},strona:{lewa:'lewa strona',prawa:'prawa strona'}}
const FAZY={wdech:'wdech nosem',zatrzymanie:'zatrzymaj',wydech:'wydech ustami'}
function komunikat(k,nastepny){
  if(k.typ==='przygotowanie')return k.nazwa+'. '+(nastepny?'Za chwilę: '+nastepny.nazwa+'.':'')
  if(k.typ==='przerwa')return k.sekundy<=5?'Zmiana strony.':'Przerwa, '+k.sekundy+' sekund.'+(nastepny?' Następne: '+nastepny.nazwa+'.':'')
  if(k.typ==='oddech')return k.nazwa+'. '+k.fazy.map(f=>FAZY[f.faza]+' na '+f.sekundy).join(', ')+'. Powtarzamy '+k.cykle+' razy. '+OSTRZEZENIE_ODDECHU
  return k.nazwa+(k.strona?', '+STRONA[k.rodzajStrony??'strona'][k.strona]:'')+'. '+k.sekundy+' sekund. Start.'
}
const POLECENIA=[['wyjasnij',/\bnie rozumiem\b|\bnie wiem jak\b|\bjak (?:to|mam to|sie to|mam) (?:zrobic|robic|robi)\b|\bwytlumacz\w*|\bco to znaczy\b|\bo co chodzi\b|\bpokaz jak\b|\bjak to wyglada\b|\bnie lapie\b/],['latwiej',/\blatwiejsz\w*|\blatwiej\b|\bza trudn\w*|\bprostsz\w*|\blzejsz\w*|\bnie dam rady\b|\bza ciezk\w*|\bnie umiem tak\b/],
  ['stop',/\b(?:stop|koniec|wystarczy|konczymy|koncze|przerwij|dosc|nie chce juz)\b/],['pauza',/\b(?:pauza|czekaj|poczekaj|chwila|chwile|chwileczke|moment|sekunde|zatrzymaj|przerwa|przerwe|odpoczne|odpocznijmy|odetchnac)\b/],['wznow',/\b(?:wznow|wznawiam|jedziemy|kontynuuj\w*|lecimy|dalej po pauzie|wracamy|wracam|jestem|mozemy)\b/],['powtorz',/\b(?:powtorz|jeszcze raz|od nowa to|nie uslysza\w*)\b/],
  ['pomin',/\b(?:pomin|pomijam|opusc|nie to|nastepne cwiczenie|inne)\b/],['dalej',/\b(?:dalej|gotowe|zrobione|juz|nastepn\w*|ok|okej|tak|mam)\b/]]
export const polecenie=kanon=>POLECENIA.find(([,wz])=>wz.test(kanon))?.[0]??null
// Przewodnik: automat prowadzenia. Stan da się zapisać i odtworzyć (stan(), odStanu), więc rozmowa może go trzymać w pamięci sesji.
export function przewodnik(s,odStanu=null){
  const st=odStanu?{latwiej:[],...odStanu}:{i:-1,faza:'gotowy',zrobione:0,pominiete:0,powtorzenia:0,latwiej:[]}
  const k=()=>s.kroki[st.i]??null
  const cwiczenieTeraz=()=>['cwiczenie','oddech'].includes(k()?.typ)?k():s.kroki.slice(st.i+1).find(x=>x.typ==='cwiczenie'||x.typ==='oddech')??null
  // Scena dla przyszłej postaci robota, animacji ćwiczeń i Lustra. Same dane: co pokazać i w jakim stanie, bez grafiki i bez kamery.
  const scena=(stanRobota)=>{
    const c=k(),wariant=c&&st.latwiej.includes(c.id)?'latwiejszy':'podstawowy'
    return Object.freeze({kontrakt:KONTRAKT_SCENY,
      robot:{kontrakt:KONTRAKT_ROBOTA,stan:stanRobota,poza:['cwiczenie','oddech'].includes(c?.typ)?c.id:null,strona:c?.strona??null,wariant},
      animacja:c?.typ==='cwiczenie'?{kontrakt:KONTRAKT_ANIMACJI,cwiczenie:c.id,wariant,strona:c.strona??null,sekundy:c.sekundy,petla:true}:c?.typ==='oddech'?{kontrakt:KONTRAKT_ANIMACJI,cwiczenie:c.id,wariant:'oddech',fazy:c.fazy,cykle:c.cykle,petla:true}:null,
      lustro:c?.typ==='cwiczenie'?{kontrakt:KONTRAKT_LUSTRA,obserwuj:c.id,strona:c.strona??null,wymagane:false,progPewnosci:PEWNOSC_LUSTRA}:null,
      napis:c?c.nazwa:null,postep:{nr:st.i+1,z:s.kroki.length},powtorzeniaPoliczone:st.powtorzenia})
  }
  const STAN_ROBOTA=()=>st.faza==='pauza'?'czeka':st.faza==='koniec'?'gratuluje':st.faza==='przerwany'?'zatrzymany':k()?.typ==='przerwa'?'odpoczywa':k()?.typ==='przygotowanie'?'zapowiada':k()?.typ==='oddech'?'oddycha':'pokazuje'
  const wynik=(mow,stanRobota=null)=>({mow,krok:k(),faza:st.faza,robot:st.faza==='trwa'?k()?.robot??null:null,scena:scena(stanRobota??STAN_ROBOTA()),postep:{nr:st.i+1,z:s.kroki.length}})
  const koniec=przerwany=>{st.faza=przerwany?'przerwany':'koniec';return wynik(przerwany?'Kończymy. Zrobione: '+st.zrobione+' z '+s.kroki.filter(x=>x.typ!=='przerwa'&&x.typ!=='przygotowanie').length+'. To też się liczy.':'Koniec. '+s.tytul+' zrobione, około '+Math.max(1,Math.round(s.sekundy/60))+' minut. Dobra robota.')}
  const nastepny=()=>{
    if(k()&&['cwiczenie','oddech'].includes(k().typ))st.zrobione++
    st.i++
    if(st.i>=s.kroki.length)return koniec(false)
    st.faza='trwa'
    return wynik(komunikat(k(),s.kroki.slice(st.i+1).find(x=>x.typ==='cwiczenie'||x.typ==='oddech')))
  }
  return Object.freeze({scenariusz:s,stan:()=>({...st}),
    start(){if(st.faza!=='gotowy')return wynik(null);return {...nastepny(),wstep:s.rodzaj==='oddech'?null:OSTRZEZENIE}},
    // rodzaj: 'koniec-czasu' (zegar gospodarza), 'dalej', 'pomin', 'powtorz', 'pauza', 'wznow', 'stop', 'bol', 'lustro'.
    zdarzenie({rodzaj,powtorzenia=0,pewnosc=0}={}){
      if(['koniec','przerwany'].includes(st.faza))return wynik(null)
      if(rodzaj==='bol'){st.faza='przerwany';return wynik('Przerywamy. Nie ćwicz przez ból. Jeśli nie mija albo jest ostry, pokaż to lekarzowi albo fizjoterapeucie.')}
      if(rodzaj==='stop')return koniec(true)
      if(rodzaj==='pauza'){if(st.faza==='trwa')st.faza='pauza';return wynik('Pauza. Poczekam, ile trzeba. Powiedz „dalej”, kiedy chcesz wrócić.')}
      // „Nie rozumiem”: opis ćwiczenia, bez przełączania kroku. „Łatwiejsza wersja”: wariant zostaje do końca sesji dla tego ćwiczenia.
      if(rodzaj==='wyjasnij'){const c=cwiczenieTeraz();return wynik(c?c.nazwa+'. '+(st.latwiej.includes(c.id)&&LATWIEJ[c.id]?LATWIEJ[c.id]:JAK[c.id]??'Rób to spokojnie i w wygodnym zakresie.')+' Jeśli to nadal niejasne, powiedz „łatwiejsza wersja” albo „pomiń”.':'Teraz nie ma ćwiczenia do objaśnienia.','tlumaczy')}
      if(rodzaj==='latwiej'){const c=cwiczenieTeraz();if(!c||c.typ!=='cwiczenie')return wynik('To już najprostsza wersja. Możesz zwolnić albo powiedzieć „pomiń”.','tlumaczy');if(!st.latwiej.includes(c.id))st.latwiej=[...st.latwiej,c.id];return wynik('Łatwiejsza wersja: '+(LATWIEJ[c.id]??OGOLNIE_LATWIEJ)+' Rób w swoim tempie, czas leci dalej.','pokazuje-latwiej')}
      if(st.faza==='gotowy')return this.start()
      if(st.faza==='pauza'){if(['wznow','dalej'].includes(rodzaj)){st.faza='trwa';return wynik('Wracamy. '+komunikat(k(),null))}return wynik(null)}
      if(rodzaj==='powtorz')return wynik(komunikat(k(),null))
      if(rodzaj==='pomin'){if(k()?.typ==='cwiczenie'){st.pominiete++;st.zrobione--}return nastepny()}
      // Kamera tylko liczy. Odczyt poniżej progu pewności się nie liczy, a techniki nie ocenia nikt.
      if(rodzaj==='lustro'){if(pewnosc>=PEWNOSC_LUSTRA&&Number.isInteger(powtorzenia)&&powtorzenia>0)st.powtorzenia+=powtorzenia;return wynik(null)}
      if(rodzaj==='koniec-czasu'||rodzaj==='dalej'||rodzaj==='wznow')return nastepny()
      return wynik(null)
    }})
}
