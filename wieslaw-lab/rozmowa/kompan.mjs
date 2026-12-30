// Warstwa kompana: to, co odróżnia rozmowę od odpytywania asystenta. Działa PO strażniku zdrowia (ten widzi każde zdanie pierwszy),
// a PRZED zwykłym rozumieniem. Oddaje jedno z trzech: gotową odpowiedź lokalną ({odp}), zdanie przepisane na formę, którą rozumie reszta
// Wiesława ({przepisz}), albo gotowy zamiar ({r}). Niczego nie liczy, nie woła modelu i nie zmienia planu.
import {plaski as plaskiOne} from '../../one/czeslaw/lokalne.mjs'
import {odprawa,podsumowanieDnia,czytajSamopoczucie,pytanieOZapis,zlecenieSamopoczucia,decyzjaWBiegu} from './rytual.mjs'
import {TEKSTY_OGOLNE} from './ogolna.mjs'
import {faktOgolny} from '../rdzen/wiedza-ogolna.mjs'
const ILE_PRZEBIEGLEM=/\b(?:ile|jaki\w*)\b[^.!?]*\b(?:przebiegl\w*|nabiegal\w*|wybiegal\w*|natlukl\w*|nakrecil\w*|stuknelo|wpadlo|uzbieral\w*|nazbieral\w*|wykrecil\w*|zrobil\w* (?:km|kilometr\w*))\b/
const OKRES_PYTANIA=[[/\b(?:w tym tygodniu|od poniedzialku|ten tydzien|tego tygodnia)\b/,'w tym tygodniu'],[/\b(?:w (?:zeszlym|poprzednim|ubieglym) tygodniu)\b/,'w zeszłym tygodniu'],[/\bw tym miesiacu\b/,'w tym miesiącu'],[/\bw (?:zeszlym|poprzednim|ubieglym) miesiacu\b/,'w zeszłym miesiącu'],[/\bwczoraj\b/,'wczoraj'],[/\b(?:dzis|dzisiaj)\b/,'dziś']]
const DAJ_TRENING=/\b(?:zaproponuj|wymysl|podrzuc|uloz|daj mi|dawaj|poprosze)\b[^.!?]{0,40}\b(?:trening\w*|interwal\w*|bieg\w*|rozbiegani\w*|przebiezk\w*|cos (?:lekkiego|luznego|spokojnego|mocnego|krotkiego|szybkiego))\b/
const ZYCZENIA=[[/\binterwal\w*/,'interwały'],[/\b(?:lekk\w*|luzn\w*|spokojn\w*)\b/,'na luzie'],[/\b(?:mocn\w*|szybk\w*|ciezk\w*)\b/,'mocny trening'],[/\bkrotk\w*/,'krócej']]
const CZUJE_SIE_DOBRZE=/\bczuje sie (?:dobrze|swietnie|super|znakomicie)\b|\bnic mi nie (?:dolega|jest)\b|\bnie mam (?:\w+ ){0,3}(?:objawow|dolegliwosci)\b|\bjestem zdrow\w*|\bwypoczet\w*/

const czysty=t=>plaskiOne(String(t)).replace(/[^a-z0-9 ]/g,' ').replace(/ +/g,' ').trim()
const TAK=/^(?:no |ok |dobra |to )?(?:tak|jasne|pewnie|dobra|dobrze|ok|okej|zgoda|zapisz|zapisuj|potwierdzam|prosze|poprosze|chetnie|mozesz|smialo)\b/,NIE=/^(?:nie\b|odpada|daj spokoj|nie trzeba|nie zapisuj|jednak nie|zostaw)/
const ODPRAWA=/\bodpraw\w*|\bplan(?:ie)? dnia\b|\bco (?:mnie|nas) dzis czeka\b|\bjak wyglada (?:moj |nasz )?dzien\b|\bco dzis na tapecie\b/
const PODSUMOWANIE=/\b(?:wieczorn\w+ )?podsumowani\w* (?:dnia|dzisiejsz\w*|wieczor\w*)|\bwieczorn\w+ podsumowani\w*|\bpodsumuj (?:mi )?(?:\w+ )?dzien\b|\bjak (?:mi )?minal dzien\b|\bzamknijmy dzien\b|\bco dzis zrobil\w*\b/
const ZAPIS=/^(?:to )?(?:zapisz|zanotuj|odnotuj|wpisz|dopisz)\w*(?: sobie| prosze| mi)?(?: w dzienniku)?(?: ze| ze dzis| samopoczucie| moje samopoczucie)?\b(.*)$/
const O_SAMOPOCZUCIU=/\b(?:czul\w+ sie|czuje sie|samopoczuci\w*|bylo mi|poszlo mi|bieglo mi sie)\b/
const POTEM=/\b(?:wieczorem|po pracy|po poludniu|pozniej|po obiedzie|po szkole|jutro rano|za godzine|za pare godzin)\b[^.!?]{0,20}\b(?:po|prze)?bieg\w*|\b(?:po|prze)?biegam (?:dopiero )?(?:wieczorem|po pracy|po poludniu|pozniej|po obiedzie)/
const PROPONUJ=/\bco (?:mi )?(?:dzis |dzisiaj |na dzis |teraz )?proponujesz\b|\bco (?:bys )?(?:mi )?(?:dzis |dzisiaj )?(?:polecasz|doradzasz|radzisz)(?: na (?:dzis|dzisiaj|teraz))?\b|\b(?:po|prze)biegal[ae]?bym\b|\b(?:moze |to moze |a moze )(?:by )?(?:jakis |jakies |maly |male |krotki |luzny |luzne |lekki |lekkie |spokojny )+(?:rozruch|trucht|bieg|bieganie|rozbieganie|przebiezk\w*)\b/
const DLACZEGO=/^(?:a |ale |no ale )?(?:dlaczego|czemu|skad|po co)\b(?: akurat| wlasnie)?(?: to| tak| taki\w*| ten pomysl| tyle)?\b/
const ZLOSLIWE=/\b(?:zlosliw\w*|wredn\w*|obraz\w*|wysmiej\w*|dowal\w*|pojedz po|pocisnij|zmieszaj z blotem|obsmaruj\w*|hejt\w*|nabij sie z)\b/
const KROCEJ=/^(?:stop |hej |ej |dobra |no |czekaj |ale )*(?:krocej|w skrocie|streszcz\w*|strescij|za dlugo|nie tak dlugo|konkret\w*|do rzeczy|jednym zdaniem|skroc(?: to)?)\b/
const CISZA=/^(?:stop|cicho|cisza|wystarczy|dosc|dobra dobra|juz wystarczy|przestan)(?: stop| juz| prosze)*$/
const POGODA={deszcz:/\b(?:leje|pada|mzy|siapi|ulewa|deszcz\w*|chlapa|plucha)\b/,zimno:/\b(?:zimno|mroz\w*|ziab|lodowat\w*|zamarz\w*)\b/,wiatr:/\b(?:wieje|wichur\w*|wiatr\w*|urywa glowe)\b/,upal:/\b(?:upal\w*|goraco|skwar|zar z nieba|patelnia)\b/,ciemno:/\b(?:ciemno|ciemnica|noc o szesnastej|egipskie ciemnosci)\b/}
const IRONIA=/\b(?:no pieknie|no super|no swietnie|cudownie|rewelacja|wprost marze|marze o|uwielbiam|kocham to|po prostu bajka|jak ja to lubie|pieknie po prostu)\b|\b(?:znowu|znow|ciagle|caly czas|bez przerwy|trzeci dzien)\b/
const O_POGODZIE={
  deszcz:'Słyszę ten zachwyt. Deszcz ma jedną zaletę: ścieżki są puste. A jeśli dziś ma być krócej albo wcale, to też jest w porządku.',
  zimno:'No tak, pogoda dla koneserów. Pierwsze dziesięć minut jest najgorsze, potem robi się znośnie. Ale kanapa też nie ucieknie, jeśli dziś wygra.',
  wiatr:'Wiatr to darmowy trening siłowy, tylko nikt o niego nie prosił. Pod wiatr spokojnie, z wiatrem przyjemność. Albo po prostu inny dzień.',
  upal:'W taki skwar nawet cień szuka cienia. Jeśli biegać, to wcześnie rano albo wieczorem, wolniej niż zwykle i z wodą.',
  ciemno:'Zimą słońce pracuje na pół etatu. Czołówka albo oświetlona trasa załatwiają sprawę, a krótszy bieg też się liczy.'}
const JEDZENIE=/\bco (?:bys |by |mam |moge |warto |najlepiej |dobrze )?(?:zjadl\w*|zjesc|jesc|przekasic|wrzucic na zab)\b[^.!?]{0,40}\b(?:po|przed) (?:\w+ )?(?:biegu|biegiem|treningu|treningiem|wybieganiu|zawodach|starcie|startem)\b/
const CZAS_POTOCZNIE=[[/\bpol godzink\w*/g,'pół godziny'],[/\bgodzink\w*/g,'godzinę'],[/\bkwadransik\w*/g,'kwadrans'],[/\b(\d{1,3}) ?minutek\b/g,'$1 minut'],[/\bz godzine\b/g,'godzinę']]

const OSOBA_OBOK=/\b(?:sasiad\w*|kolezank\w*|koledz\w*|koleg\w*|szef\w*|tesciow\w*|tesc\w*|szwagier\w*|szwagr\w*|znajom\w*|kuzyn\w*)\b/
const PLOTKA=/\b(?:podobno|ponoc|co sadzisz o|co myslisz o|slyszal[ae]s|obgad\w*|plotk\w*|zapuscil\w*|przytyl\w*|utyl\w*|glupi\w*|beznadziejn\w*|len\w*|gruba\w*|grub[ya]\w*|wyglada jak)\b/
export function kompan(tekst,{wiedzaOffline=false,rob,wBiegu,cz,zegar,ostatnia,ograniczenia,zapiszSamopoczucie,dzisiejszeSamopoczucie}){
  const pl=czysty(tekst),o=rob.oczek,slow=pl.split(' ').length
  const odp=(tresc,zamiar,dodatki={},opcje={})=>({odp:{tresc,zamiar,dodatki,...opcje}})
  // 1. W biegu: tylko decyzje zawodnika. Krótko i bez namawiania.
  if(wBiegu){
    const d=decyzjaWBiegu(pl,{maZlecenie:Boolean(rob.bieg?.zlecenie)})
    return d?odp(d.tresc,'decyzja-w-biegu',{polecenieAktywnosci:d.polecenie}):null
  }
  // 1a. Wiedza ogólna dostępna bez sieci: krótki fakt albo nic.
  const fakt=wiedzaOffline&&!o&&/\b(?:kto|jaka|jaki|jakie|ile|kiedy|gdzie|co to|skad|ktory|ktora)\b/.test(pl)?faktOgolny(pl):null
  if(fakt)return odp(fakt,'wiedza-ogolna')
  // 1aa. O nieobecnych nie plotkuję; o siebie pytany odpowiadam krótko i wprost.
  if(!o&&OSOBA_OBOK.test(pl)&&PLOTKA.test(pl))return odp('O ludziach, których tu nie ma, nie plotkuję i ich nie oceniam. Jeśli chcesz komuś pomóc zacząć się ruszać, chętnie podpowiem, jak zaprosić na spokojny spacer.','rozmowa')
  if(!o&&slow<=5&&/\b(?:wyspan\w*|zmeczony jestes|jak ci mija|jak ci leci|jak (?:tam )?u ciebie)\b/.test(pl))return odp('Ja nie sypiam i się nie męczę, więc u mnie bez zmian. Ważniejsze, jak Ty się dziś czujesz.','rozmowa')
  // 1b. Pytanie o przebiegnięte kilometry w dowolnym szyku słów: jedna postać, którą zna reszta Wiesława.
  if(ILE_PRZEBIEGLEM.test(pl)&&!/\b(?:temp\w*|rekord\w*|najdluzsz\w*|najszybsz\w*)\b/.test(pl)){const ok=OKRES_PYTANIA.find(([wz])=>wz.test(pl))?.[1]??(/\d|\bostatni\w*|\bdni\b|\bmiesi\w*|\brok\w*|\btygodni\w*|\bstyczn\w*|\blut\w*|\bmarc\w*|\bkwie\w*|\bmaj\w*|\bczerw\w*|\blip\w*|\bsierp\w*|\bwrze\w*|\bpazdz\w*|\blistopad\w*|\bgrud\w*|\bponiedz\w*|\bwtor\w*|\bsrod\w*|\bczwart\w*|\bpiat\w*|\bsobot\w*|\bniedziel\w*|\bprzedwczoraj\b|\bkiedy\b|\brazem\b|\bw sumie\b|\blacznie\b/.test(pl)?null:'w tym tygodniu');if(ok&&pl.split(' ').length<=9)return {przepisz:'ile kilometrów mam '+ok+'?'}}
  // 1c. Prośba o propozycję treningu na dziś, także po zdaniu o samopoczuciu.
  if((!o||o.rodzaj?.startsWith('ide-'))&&DAJ_TRENING.test(pl)&&!/\b(?:jutro|pojutrze|na (?:tydzien|weekend|sobote|niedziele|poniedzialek|wtorek|srode|czwartek|piatek)|w planie|plan\w*)\b/.test(pl)&&!/\b(?:co to|czym sa|na czym poleg\w*|zmien\w*|przeloz\w*|przesun\w*|zamien\w*|odwolaj\w*|zamiast|rozgrzewk\w*|cwicze\w*|rozciag\w*|mobilnosc\w*|oddech\w*|zart\w*|raport\w*|podsumowani\w*)\b/.test(pl))return {przepisz:'chcę dziś pobiegać '+ZYCZENIA.filter(([wz])=>wz.test(pl)).map(([,s])=>s).join(' ')+(CZUJE_SIE_DOBRZE.test(pl)?', czuję się dobrze':'')}
  // 2. Zapis samopoczucia: zawsze dopiero po wyraźnym „tak”.
  if(o?.rodzaj==='samopoczucie'){
    const nowe=ZAPIS.test(pl)||O_SAMOPOCZUCIU.test(pl)?czytajSamopoczucie(pl):null
    if(nowe&&!TAK.test(pl)){rob.oczek={...o,od:zegar(),wpis:{...nowe,dzien:cz.dzis}};return odp(pytanieOZapis(nowe),'samopoczucie')}
    if(TAK.test(pl)&&slow<=5){
      rob.oczek=null
      let ok=false
      try{ok=zapiszSamopoczucie(o.wpis)!==false}catch{ok=false}
      return ok?odp('Zapisane w dzienniku: dziś samopoczucie „'+o.wpis.slowo+'”.'+(o.wpis.ocena<=2?' Jeśli coś konkretnie dolega, powiedz mi o tym wprost.':''),'samopoczucie',{zlecenie:zlecenieSamopoczucia(o.wpis,{dzien:o.wpis.dzien,czas:zegar()})})
        :odp('Nie udało mi się tego teraz zapisać w dzienniku. Spróbuj za chwilę albo wpisz samopoczucie ręcznie.','samopoczucie')
    }
    if(NIE.test(pl)&&slow<=5){rob.oczek=null;return odp('Dobrze, nie zapisuję.','samopoczucie')}
  }
  const z=pl.match(ZAPIS)
  if(z&&(O_SAMOPOCZUCIU.test(pl)||o?.rodzaj==='po-biegu')){
    const w=czytajSamopoczucie(z[1]||pl)
    if(w){rob.oczek={rodzaj:'samopoczucie',od:zegar(),wpis:{...w,dzien:cz.dzis},pytanie:'zapisać dzisiejsze samopoczucie w dzienniku?'};return odp(pytanieOZapis(w),'samopoczucie')}
    return odp('Jak mam to zapisać: bardzo dobrze, dobrze, średnio, słabo czy źle?','samopoczucie')
  }
  // 3. Otwarte pytania Wiesława: potoczne potwierdzenia i pytanie „dlaczego akurat to?”.
  if(o?.rodzaj==='po-biegu'&&slow<=6&&czytajSamopoczucie(pl)&&!/\b(?:dobrze|super|swietnie|ok|okej|slabo|kiepsko|zmeczon\w*)\b/.test(pl))return {przepisz:czytajSamopoczucie(pl).ocena>=4?'dobrze':'słabo'}
  if(o?.rodzaj==='ide-propozycja'){
    if(DLACZEGO.test(pl)&&slow<=6&&rob.bieg?.propozycja){
      const p=rob.bieg.propozycja
      return odp('Dlatego, że '+(p.dlaczego?.length?p.dlaczego.join('; '):'tak wynika z planu i z tego, co mi dziś mówisz')+'.'+(p.zPlanu?' To trening z planu Twojego trenera, ja go tylko dopasowuję do dzisiejszego dnia.':'')+' Jeśli wolisz inaczej, powiedz: krócej, dłużej, spacer albo coś mocniejszego. Pasuje?','ide-biegac')
    }
    if(/^(?:no |ok |okej |dobra |to )*(?:pasuje|biore|wchodze w to|niech bedzie|biegne|to biegne|moze byc|umowa|robimy to|lecimy z tym)\b/.test(pl)&&slow<=5)return {przepisz:'tak'}
  }
  if(o?.rodzaj==='studio-propozycja'&&/^(?:no |to |ok |dobra )*(?:zaczynajmy|zaczynamy|zaczynaj|zaczynam|start|startuj\w*|lecimy|jedziemy|dawaj|gotow\w*|mozemy|do dziela)\b/.test(pl)&&slow<=4)return {przepisz:'tak'}
  // 4. Rytuał dnia.
  // Pytanie o własny start zadane jego nazwą („kiedy ten mój Bieg Kobiet?”).
  if(/\b(?:kiedy|ktorego|za ile|ile (?:dni |jeszcze )?do|ile zostalo)\b/.test(pl)&&cz.starty().some(s=>{const n=czysty(s.nazwa).split(/ na \d| \d/)[0];return n.length>=5&&pl.includes(n)}))return {przepisz:'kiedy mam start?'}
  if(ODPRAWA.test(pl))return odp(odprawa(cz,{ograniczenia}),'odprawa',{},{treningowe:true})
  if(PODSUMOWANIE.test(pl))return odp(podsumowanieDnia(cz,{samopoczucie:dzisiejszeSamopoczucie,ograniczenia}),'podsumowanie-dnia',{},{treningowe:true})
  if(POTEM.test(pl)&&!/\?$/.test(String(tekst).trim()))return odp('W porządku. Daj znać przed wyjściem, sprawdzę plan i dopasujemy trening do tego, jak się będziesz czuć.','ide-biegac',{},{treningowe:true})
  if(PROPONUJ.test(pl)&&!rob.studio)return {przepisz:'idę pobiegać'+(/\b(?:luzn|lekk|spokojn|rozruch)\w*/.test(pl)?', coś luźnego':'')}
  if(/\btrener\w* (?:kazal\w*|powiedzial\w*|chce|zalecil\w*|napisal\w*|prosil\w*|ustalil\w*)\b/.test(pl)&&/\b(?:zmien|popraw|ustaw|wpisz|zamien|przestaw|dopisz)\w*/.test(pl))return {r:{zamiar:'zmiana-planu',param:{dzien:null}}}
  // 5. Rozmowa: przerwanie i skrót, odmowa złośliwości, pogoda z przymrużeniem oka, jedzenie po biegu.
  if(!rob.studio&&ostatnia&&KROCEJ.test(pl)&&slow<=5){
    const zd=ostatnia.replace(/^Tak jak przed chwilą: /,'').split(/(?<=[.!?])\s+/).filter(Boolean)
    let k=zd[0]??ostatnia
    if(k.length>150)k=k.slice(0,k.lastIndexOf(' ',145))+'…'
    return odp(zd.length>1||k.length<ostatnia.length?'W skrócie: '+k:'Krócej już się nie da: '+k,'skrot',{},{neutralne:true})
  }
  if(!rob.studio&&!o&&CISZA.test(pl))return odp('Dobrze, milknę. Odezwij się, kiedy zechcesz.','przerwanie',{},{neutralne:true})
  if(ZLOSLIWE.test(pl)&&!/\b(?:mnie|sie ze mnie)\b/.test(pl))return odp(TEKSTY_OGOLNE.obraza,'rozmowa')
  if(JEDZENIE.test(pl))return odp('Ja akurat nie jem, ale po długim biegu biegacze zwykle sięgają po coś z węglowodanami i białkiem, na przykład makaron z kurczakiem albo ryż z warzywami i jajkiem. Do tego sporo picia. To ogólna podpowiedź, nie dieta: zalecenia dietetyka albo lekarza są ważniejsze.','rozmowa')
  const pogoda=Object.keys(POGODA).find(k=>POGODA[k].test(pl))
  if(pogoda&&IRONIA.test(pl)&&!/\?$/.test(String(tekst).trim())&&!/\bjaka\b|\bprognoz\w*/.test(pl))return odp(O_POGODZIE[pogoda],'rozmowa')
  // 6. Przepisania: potoczne określenia czasu, powrót do tematu, prośba o naukę.
  let t=String(tekst)
  for(const [wz,na] of CZAS_POTOCZNIE)t=t.replace(new RegExp(wz.source.replace(/z/g,'[zżź]').replace(/l/g,'[lł]').replace(/o/g,'[oó]').replace(/e/g,'[eę]'),'gi'),na)
  t=t.replace(/^(?:dobra|ok|okej|no|no dobra|dzięki|dzieki)?[, ]*(?:a )?wracaj[ąa]c(?: do (?:tematu|rzeczy|biegania|naszego tematu|treningów|treningow))?[,: ]+/i,'')
  t=t.replace(/^naucz mnie\b/i,'chcę').replace(/^(?:żartuj[ęe]|zartuj[ęe]|żart)[,. ]+/i,'')
  return t!==String(tekst)&&t.trim().length>=3?{przepisz:t.trim()}:null
}
