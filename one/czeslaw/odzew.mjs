// Słowa, które prowadzą rozmowę, a o nic nie pytają: „ok”, „tak”, „nie”, „rozumiem”, „haha”. „Tego nie wiem z danych, które mam” brzmiało po nich,
// jakby Wiesław nie słuchał. Zaraz po propozycji te same słowa mówią o niej: „nie” ją odrzuca, a „tak” przypomina, że zatwierdza przycisk.
// Liczy się tylko zdanie zbudowane w całości z takich słów. „Ok, a co mam jutro?” to pytanie i tu nie trafia.
import {createHash} from 'node:crypto'
import {plaski} from './lokalne.mjs'

const l=(...s)=>new Set(s.join(' ').split(' ')),slowa=t=>plaski(String(t)).match(/[a-z0-9]+|\p{Extended_Pictographic}|:\)|:d\b/gu)??[]
const ZWROTY='no a to i hej prosze poprosze wieslaw wieslawie trenerze'
// rdzen: słowo, bez którego zdanie nic nie znaczy. obok: słowa, które mogą przy nim stać.
const RODZAJE=[
  ['potem',l('pozniej potem zastanowie pomysle zobacze zobaczymy poczekaj moment chwile chwilke chwila wiem pewny pewna jeszcze teraz razie moze hm hmm hmmm'),l(ZWROTY,'nie ja sie jestem daj mi nad tym tego na jednak ok dobra musze')],
  ['zgoda',l('tak ok okej oki okay dobra dobrze zgoda jasne pewnie spoko super swietnie pasuje akceptuje zatwierdz zatwierdzam zatwierdzamy potwierdz potwierdzam zgadzam zrob zrobmy zapisz dodaj wpisz dawaj lecimy idealnie git fajnie bedzie byc 👍 👌 ✅'),
    l(ZWROTY,'ja sie niech moze mi te ta zmiane propozycje je na pewno dzieki dziekuje wiec')],
  ['odmowa',l('nie anuluj odrzuc odrzucam rezygnuje zostaw zostawmy wycofaj cofnij niewazne skasuj usun stop rezygnuj 👎 ❌'),
    l(ZWROTY,'ja jednak chce chcemy trzeba dziekuje dzieki tego te ta je propozycje propozycja zmiane dzis jak jest bylo bez zmian niech zostanie zatwierdzam zatwierdzaj zapisuj rob dodawaj przesuwaj skracaj usuwaj zmieniaj kontynuuj kontynuujmy idz idzmy dalej niczego nic mi lepiej dobra ok')]
]
const CO=/\b(gdzie|jak|czym|kto|kiedy)\b.*\b(zatwierdz|potwierdz)|\bco (to |sie |ona )?(z|po)mieni|^(i |no )?co (teraz|dalej)$|^pokaz( mi)? (ja|to)$/
// „Tak, usuń” po propozycji usunięcia to zgoda, a „usuń to” po propozycji dodania to odmowa. Rozstrzyga pierwsze słowo opisu.
const CZYNNOSC=[['Doda',l('dodaj dopisz wpisz')],['Przesun',l('przesun przenies przeloz')],['Skróci',l('skroc zmniejsz')],['Wydłuży',l('wydluz zwieksz')],['Zamieni',l('zamien podmien')],['Usun',l('usun skasuj wykresl')],['Ustawi',l('ustaw zmien')],['Zapisa',l('zapisz')],['Zarezerwowa',l('zarezerwuj rezerwuj')],['Zapamięta',l('zapamietaj')]]
export function rodzajOdzewu(tekst,opis=''){
  const czynnosc=CZYNNOSC.find(([poczatek])=>opis.startsWith(poczatek))?.[1],s=slowa(tekst).map(x=>czynnosc?.has(x)?'zrob':x)
  if(!s.length||s.length>7)return null
  // „Zostaw tak, jak jest” zawiera „tak”, a jest odmową.
  if(s.includes('tak')&&s.some(x=>['zostaw','zostawmy','niech'].includes(x))&&s.includes('jak'))return 'odmowa'
  return RODZAJE.find(([,rdzen,obok])=>s.some(x=>rdzen.has(x))&&s.every(x=>rdzen.has(x)||obok.has(x)))?.[0]??(CO.test(s.join(' '))?'co':null)
}

// „Od tygodnia” po „boli mnie kolano” to dalszy ciąg tamtego zdania, a nie pytanie o kilometry z tygodnia.
const OD_KIEDY=/^(?:(?:juz|tak|chyba|gdzies|jakos) )*(?:od (?:\w+|kilku dni|paru dni|\w+ (?:dnia|dni|tygodni|godzin|godziny|miesiecy|lat))|(?:\d+|dwa|trzy|kilka|pare) (?:dni|tygodni\w*|godzin\w*)|(?:drugi|trzeci) (?:dzien|tydzien))$/
const PYTA=/\?|\b(?:co|kiedy|ile|jak\w*|czy|ktor\w+|gdzie|kto|dlaczego|czemu|pokaz|powiedz|opowiedz|podsumuj|sprawdz|przypomnij|dodaj|dopisz|wpisz|zaplanuj|zlec|przesun|przeloz|przenies|skroc|wydluz|usun|skasuj|odwolaj|zamien|zmien|ustaw|zapisz|zarezerwuj|zapamietaj)\b/
export const pyta=tekst=>PYTA.test(plaski(String(tekst)))
const O_TRENINGU=/\b(?:plan|tren|bieg|start|zawod|form|rekord|kilomet|km|interwal|rytm|wybiegan|dystans|temp|jutr|dzis|wczoraj|poniedzial|wtor|srod|czwart|piat|sobot|niedziel|tydzien|tygodn|sen|spal|jedzen|karnet|zajec|rezerw|studi|cel|pogod|buty|butow|czeka|odpowied|uwag|zespol)/
// „Co mam robić?” po „boli mnie w klatce” dostawało plan na dziś. Zaraz po objawie to pytanie o objaw.
const CO_ROBIC=/\bco (?:(?:ja|mam|teraz|dzis|dzisiaj|dalej|powinienem|powinnam|moge|trzeba|mozna|musze|z tym) )*z?robic\b|^(?:(?:i|no|to|a) )*co (?:teraz|dalej|z tym)\b/
export const oObjaw=tekst=>CO_ROBIC.test(plaski(String(tekst)).trim())
// Pytanie, na które żadna reguła nie ma odpowiedzi. Gdy pada w nim słowo o treningu, uczciwe jest „tego nie wiem”. Bez niego to dalszy ciąg objawu.
export const oTreningu=tekst=>O_TRENINGU.test(plaski(String(tekst)))
// Dołożenie treningu. Tuż po objawie z numerem 112 Wiesław go nie przygotuje.
export const doklada=tekst=>/\b(?:dodaj|dopisz|wpisz|zaplanuj|dorzuc|wydluz|zwieksz)\w*\b.*(?:\b(?:trening|bieg|rozbiegani|wybiegani|interwal|rytm|fartlek|podbieg|progresj|dystans|kilometr)|\bkm\b)/.test(plaski(String(tekst)))
// zycie: ktoś przed chwilą napisał, że nie chce żyć. Wtedy zwykłą odpowiedź dostaje tylko wyraźne pytanie o trening. „Nie wiem, co mam robić” nim nie jest.
export const dalszyCiag=(tekst,zycie=false)=>{
  const t=plaski(String(tekst))
  return zycie?!PYTA.test(t)||!O_TRENINGU.test(t)||/\bnie (?:wiem|moge|umiem|potrafie|dam|mam|chce|radze)\b/.test(t):OD_KIEDY.test(slowa(tekst).join(' '))
}

const zdania=lista=>lista.map(p=>p.opis.replace(/\.$/,'')).join('; ')
// czeka: propozycje z poprzedniej wiadomości, które nadal czekają. Zwraca {tresc} albo {tresc,odrzuc:[id]}, a gdy zdanie nie jest o nich, null.
export function poPropozycji(tekst,czeka){
  if(!czeka.length)return null
  const r=rodzajOdzewu(tekst,czeka[0].opis)
  // „Za dużo”, „nie w sobotę”: wiadomo, co nie pasuje, a nie wiadomo, co ma być.
  const t=slowa(tekst).join(' '),krotkie=t.split(' ').length<=6
  if(!r&&krotkie&&/\bza (?:duzo|malo|dlug\w*|krotk\w*|daleko|blisko)\b|\b(?:mniej|krocej|krotsz\w*|dluzej|dluzsz\w*|wiecej)\b/.test(t)&&/ km\b/.test(zdania(czeka)))return {tresc:'To ile ma być? Napisz samą liczbę, na przykład „6 km”. Na razie czeka: '+zdania(czeka)+'.'}
  if(!r&&krotkie&&/\b(?:inn\w+|nie (?:ten|w ten)) (?:dzien|termin)\b|\bkiedy indziej\b|\bnie (?:w|we|na) \w+$/.test(t)&&/ \d{4}-\d\d-\d\d/.test(zdania(czeka)))return {tresc:'To na jaki dzień? Napisz na przykład „w niedzielę”. Na razie czeka: '+zdania(czeka)+'.'}
  if(!r)return null
  if(r==='odmowa')return {odrzuc:czeka.map(p=>p.id),tresc:'Odrzuciłem: '+zdania(czeka)+'. Nic się nie zmieniło.'}
  if(r==='potem')return {tresc:'Spokojnie. Propozycja poczeka tu dobę: '+zdania(czeka)+'. Bez Twojej zgody nic się nie zmieni.'}
  return {tresc:'Kliknij „Zatwierdź” poniżej i gotowe. Czeka na to: '+zdania(czeka)+'. Sam niczego nie zapisuję.'}
}
// Wiesław przed chwilą o coś zapytał: „nie” kończy sprawę, a „tak” niczego nie dopowiada, więc pytanie wraca.
export function poPytaniu(tekst,pytanie){
  const r=rodzajOdzewu(tekst)
  return r==='odmowa'||r==='potem'?{tresc:'Dobrze, nic nie przygotowuję. Wróć do tego, kiedy zechcesz.'}:r==='zgoda'?{tresc:pytanie,dalej:true}:null
}

const O_CO={asystent:'plan, ostatni trening czy start',trener:'dzisiejsze treningi czy osoby, które czekają na odpowiedź',zawodnik:'plan, ostatni trening czy start tej osoby',recepcjonista:'dzisiejsze zajęcia czy wolne miejsca'}
const PRZYKLADY={asystent:'„Co mam dziś?”, „Jak wygląda moja forma?” albo „Kiedy mam start?”',trener:'„Kto dziś trenuje?”, „Kto wymaga uwagi?” albo „Komu kończy się plan?”',zawodnik:'„Co dziś w planie?” albo „Jak wygląda forma?”',recepcjonista:'„Jakie są dziś zajęcia?” albo „Ile jest wolnych miejsc?”'}
const KCIUKI={asystent:'za każdy Twój kilometr',trener:'za Twoich zawodników',zawodnik:'za Twoich zawodników',recepcjonista:'za to studio'}
const REAKCJE=[
  [/^(?:(?:no|a|hej|halo|wieslaw|czy) )*(?:jestes(?: tam| tu)?|(?:mnie )?slyszysz(?: mnie)?|dzialasz|halo)$/,k=>['Jestem. O co pytasz: '+O_CO[k]+'?']],
  [/\b(?:mylisz sie|pomyliles|nieprawda|nie zgadza sie|zle (?:liczysz|policzyles|mowisz)|bzdur\w*|to nie tak|to nie jest prawda|klamiesz)\b/,()=>['Możliwe, że się mylę. Napisz, co się nie zgadza, a sprawdzę jeszcze raz w planie i w dzienniku.']],
  [/^(?:(?:ale|no|ty|wieslaw) )*(?:jestes )?(?:\w+ )?(?:glupi|glupia|tepy|durny|idiota|debil|beznadziejny|bezuzyteczny|do niczego)(?: jestes)?$/,()=>['Szkoda, że nie pomogłem. Napisz, czego szukasz, spróbuję jeszcze raz.']],
  [/^(?:❤|🧡|💛|💚|💙|💜|🥰|😍|😘)(?: (?:❤|🧡|💛|💚|💙|💜|🥰|😍|😘))*$|^(?:\w+ )?(?:kocham|uwielbiam|lubie) (?:cie|ciebie)\b|\bjestes (?:super|swietn\w*|najleps\w*|kochan\w*|wspanial\w*|fajn\w*|genialn\w*)\b/,k=>['Dziękuję, to miłe. Jestem programem, ale trzymam kciuki '+KCIUKI[k]+'.']],
  [/^(?:(?:no|a|ale) )*(?:wow|lal|ojej|oo+|niezle|nice)(?: .{0,12})?$/,()=>['Prawda? Też mi się podoba.']],
  [/^(?:(?:no|a|ale) )*(?:serio|naprawde|powaznie|na pewno|jestes pewien)$/,()=>['Tak. Mówię tylko to, co widzę w danych, a czego nie wiem, tego nie zgaduję.']],
  [/\bnie (?:rozumiem|kumam|lapie|czaje)\b|\bco (?:masz|miales) na mysli\b|\bco to znaczy$|\bprosciej$/,k=>['Powiem to prościej. O co chodzi: '+O_CO[k]+'?']],
  [/^(?:(?:prosze|mozesz|a|no|to|jeszcze raz) )*(?:powtorz(?:yc)?|co mowiles)(?: (?:to|prosze|mi|jeszcze raz))*$/,k=>['Moja ostatnia odpowiedź stoi wyżej w rozmowie. O co jeszcze pytasz: '+O_CO[k]+'?']],
  // Od tych zdań zaczyna się pierwsza rozmowa.
  [/^(?:hello|hi|hey|good morning)\b|\benglish\b|\bpo (?:angielsku|ukrainsku|rosyjsku|niemiecku|hiszpansku)$/,()=>['Mówię na razie tylko po polsku. I only speak Polish for now.']],
  [/^(?:mow |gadaj )(?:\w+ )?(?:glosniej|ciszej)$|^(?:glosniej|ciszej)$/,()=>['Mówię głosem Twojego urządzenia, więc głośność ustawisz na nim.']],
  [/^(?:(?:prosze|no|wieslaw|daj|mi|troche) )*(?:zmotywuj(?: mnie)?|motywacj[aei]|zagrzej mnie)(?: prosze| do biegania| do treningu)?$/,k=>k==='asystent'?['Nie musisz mieć ochoty, wystarczy, że wyjdziesz. Umówmy się na dziesięć minut, a potem zdecydujesz.','Forma rośnie też z tych dni, w które się nie chciało. Buty, drzwi, pierwszy kilometr.']:['Zawodnicy czekają. Jedno dobre słowo od trenera robi więcej niż cały plan.']],
  [/^(?:(?:ale|strasznie|troche|chyba|ja) )*jestem (?:\w+ )?(?:leniw[ya]|len|leniem)$/,k=>k==='asystent'?['Czasem to zwykłe zmęczenie, a nie lenistwo. Dziś wystarczy dziesięć minut spokojnie, jutro zobaczymy.']:null],
  [/^(?:(?:ale|dzis|dzisiaj|ja) )*(?:jestem (?:\w+ )?(?:szczesliw[ya]|zadowolon[ya]|dumn[ya])(?: z siebie)?|mam (?:dobry|swietny|super) (?:dzien|humor))$/,()=>['I tak trzymaj. W taki dzień nogi same niosą.']],
  [/^(?:(?:dzis|dzisiaj|a|ja) )*(?:mam|sa moje) (?:dzis |dzisiaj )?urodziny$/,()=>['Wszystkiego najlepszego! Zdrowych nóg i dobrych ludzi na trasie. Trening może dziś poczekać na tort.']],
  [/^(?:(?:no|ale|wieslaw|ty|w ogole|chyba) )*nie rozumiesz(?: mnie| nic| o co chodzi)?$/,k=>['Możliwe. Powiedz to innymi słowami albo zapytaj wprost, na przykład: '+PRZYKLADY[k]+'.']],
  [/^(?:(?:daj|masz|jakas|mi|jedna|prosze|poprosze o|dobra) )*(?:rad[ea]|doradz(?: mi)?|podpowiedz(?: mi| cos)?)$/,k=>k==='asystent'?['Jedna, która się nie starzeje: lekkie dni biegaj naprawdę lekko, a siły zostaną na mocne. Resztę powie plan, zapytaj „Co mam dziś?”.']:null],
  [/^(?:(?:hej|a|no|wieslaw|prosze) )*(?:(?:mam|jedno|mam jedno|mam do ciebie|mam takie) )*(?:pytanie|sprawe|problem|klopot)$|^(?:(?:hej|a|no|czy) )*(?:moge|mozna|chce) (?:o cos |cie o cos )?(?:zapytac|spytac)(?: o cos)?$/,k=>['Słucham. O co chodzi: '+O_CO[k]+'?']],
  [/^(?:(?:hej|a|no|wieslaw|prosze) )*(?:pomoz|pomoz mi|pomocy|help|(?:potrzebuje|chce) (?:twojej )?pomocy|co (?:moge|mozna) (?:tu |z toba )?(?:z?robic))(?: prosze)?$/,k=>['Pomogę. Zapytaj na przykład: '+PRZYKLADY[k]+'. Gdyby komuś coś się stało, dzwoń pod 112.']],
  [/\bkto (?:cie|ciebie) (?:\w+ )?(?:stworzyl|zrobil|wymyslil|napisal|zaprogramowal|zbudowal)\b|\bskad (?:sie wziales|jestes|pochodzisz)\b/,()=>['Powstałem w BiegaMy. Jestem programem: czytam plany i dzienniki, a decyzje zostawiam ludziom.']],
  [/^(?:(?:a|no|hej|i) )*co (?:ty )?(?:teraz |dzis |tam )?(?:robisz|porabiasz)$/,k=>['Przeglądam plany i czekam na pytania. O co pytasz: '+O_CO[k]+'?']],
  [/^(?:(?:ale|strasznie|troche|jakos) )*(?:nudzi mi sie|nudze sie|nudy|nuda|(?:po|opo)wiedz (?:mi )?cos(?: ciekawego)?)$/,k=>k==='asystent'?['To dobra chwila, żeby zajrzeć w plan. Zapytaj „Co mam w tym tygodniu?” albo poproś o dowcip.']:['To poproś o dowcip albo zapytaj: '+PRZYKLADY[k]+'.']],
  [/^(?:(?:ja|bardzo|tak|naprawde) )*(?:kocham|uwielbiam|lubie) (?:to |swoje )?(?:biega\w*|trenow\w*|trening\w*|ruch)$/,()=>['To słychać. I o to w tym chodzi.','Dobrze, bo z przyjemnością łatwiej o regularność.']],
  [/\b(?:boje|obawiam) sie (?:\w+ )?(?:biegac|trenowac|wyjsc)\b.*\b(?:sama|sam|samotnie|ciem\w*|noc\w*|wieczor\w*|psow|las\w*)\b/,k=>k==='asystent'?['To rozsądna obawa. Wybierz trasę, którą znasz, powiedz komuś, którędy biegniesz i kiedy wrócisz, i miej przy sobie telefon. Zajęcia w grupie są w „Moje studio”, a ludzi do biegania znajdziesz w „Społeczność”.']:null],
  [/\b(?:boje|stresuj\w*|denerwuj\w*|martwi\w*) sie\b.*\b(?:start\w*|zawod\w*|przed biegiem|marat\w*|polmarat\w*)|\b(?:mam|lapie mnie) (?:\w+ )?(?:trem\w*|stresa?)\b.*\b(?:start\w*|zawod\w*|przed biegiem|marat\w*|polmarat\w*)/,k=>k==='asystent'?['Trema przed startem nie znaczy, że coś jest nie tak. Zacznij spokojniej, niż masz ochotę, i trzymaj się tego, co znasz z treningów. Napisz też trenerowi, co Cię martwi.']:null],
  [/^(?:(?:daj|zaproponuj|chce|poprosze|prosze|mi|jej|jemu|mu|cos|masz|moze) )*(?:cos )?(?:lzejszego|lzejszy(?: trening| bieg)?|latwiejszego)(?: (?:dzis|dzisiaj|jutro|na dzis|na jutro|prosze))?$|\bmam (?:dzis |dzisiaj |jutro )?tylko (?:\d+ |pol |kwadrans|trzy )(?:min|godz|kwadrans)?/,k=>k==='asystent'?['Napisz, co zmienić, a przygotuję to do Twojej decyzji. Na przykład „Skróć dzisiejszy bieg do 5 km” albo „Przesuń dzisiejszy trening na jutro”. Trening od trenera zmienia trener.']:k==='zawodnik'?['Napisz, co zmienić, a przygotuję to do Twojej decyzji. Na przykład „Skróć dzisiejszy bieg do 5 km” albo „Przesuń dzisiejszy trening na jutro”.']:null],
  [/^(?:(?:ja|no|ale|juz|dzis|dzisiaj) )*(?:jestem|czuje sie|chodze) (?:\w+ )?(?:zmecz|przemecz|wykoncz|padniet|wyczerp|niewyspan)\w*(?: dzis| dzisiaj)?$/,k=>k==='trener'?['To dziś zrób tylko to, co nie może czekać. Zapytaj „Kto wymaga uwagi?”, a resztę zostaw na jutro.']:null],
  [/^(?:(?:no|to) )*(?:dobra|swietna|super|niezla|fajna) robota$|^(?:brawo|gratulacje|gratuluje|szacun|szacunek)$/,()=>['Dziękuję. Najwięcej robią ci, którzy wychodzą na trening.']],
  [/^(?:(?:no|a|juz|to) )*(?:nic|nic takiego|nic juz|nieistotne|niewazne|zostaw|zostawmy)$/,()=>['W porządku. Wróć, kiedy zechcesz.']]
]
// Śmiech sprawdzamy słowo po słowie. Jeden wzorzec na całe „hahaha” liczyłby się wykładniczo i zatrzymał serwer na sekundy.
const SMIECH=/^(?:a?(?:h[aeiy]){2,}h?|ha|he|hah|heh|xd+|lol|😂|🤣|😄|😅|😁|:d)$/u,PRZY_SMIECHU=l(ZWROTY,'ale oj dobre to jest niezle bylo')
const PRZYJETE=l('ok okej oki okay dobra dobrze jasne pewnie spoko fajnie git rozumiem aha kumam zrozumiano przyjalem przyjelam porzadku elegancko 👍 👌 🙂 😊 :) 💪'),PRZY_PRZYJETE=l(ZWROTY,'w juz wszystko tak')
const DECYZJA=/^(?:(?:no|a|to|ja) )*(?:tak|nie|zgoda|zatwierdz\w*|potwierdz\w*|anuluj|odrzuc\w*|cofnij|wycofaj|zapisz)\b/
// Zwykła rozmowa bez propozycji w tle. czeka: propozycje, które czekają od dawna. numer: które to krótkie słowo z rzędu, żeby drugie „ok” nie brzmiało jak pierwsze.
export function odzew(tekst,{osobowosc,cel=null,miejsce='ogolne',numer=0,ziarno='',czeka=[]}){
  const s=slowa(tekst),t=s.join(' '),k=cel!==null?'zawodnik':Object.hasOwn(O_CO,osobowosc)?osobowosc:'asystent',r=rodzajOdzewu(tekst)
  if(/[\u0400-\u04ff]{2}/.test(tekst))return 'Mówię na razie tylko po polsku. Поки що я розмовляю лише польською.'
  // „Hm” w kalendarzu albo przy treningu znaczy „pokaż, co tu widać”, więc odpowiada to miejsce.
  if(!s.length||s.length>7||miejsce!=='ogolne'&&/^hm+$/.test(t))return null
  const wybierz=x=>x[(createHash('sha256').update(String(ziarno)).digest()[0]+numer)%x.length]
  if(s.some(x=>SMIECH.test(x))&&s.every(x=>SMIECH.test(x)||PRZY_SMIECHU.has(x)))return wybierz(['Miło, że humor dopisuje.','Dobrze słyszeć śmiech.'])
  const odp=REAKCJE.find(([w])=>w.test(t))?.[1](k)
  if(odp)return wybierz(odp)
  if(czeka.length&&DECYZJA.test(t)&&r)return czeka.length>1?'Na Twoją decyzję czeka kilka propozycji: '+zdania(czeka)+'. Każda ma poniżej własne przyciski.':'Na Twoją decyzję czeka: '+zdania(czeka)+'. Zatwierdzisz ją albo odrzucisz przyciskiem poniżej.'
  if(s.some(x=>PRZYJETE.has(x))&&s.every(x=>PRZYJETE.has(x)||PRZY_PRZYJETE.has(x)))return wybierz(['Jasne. Jak coś, jestem obok.','Dobra, to działamy dalej.','W porządku. Pytaj, kiedy zechcesz.'])
  if(r==='potem')return wybierz(['Nie ma pośpiechu. Wrócimy do tego, kiedy zechcesz.','Spokojnie, nic nie ucieka.'])
  if(r==='zgoda'||r==='odmowa'||t==='no')return 'Nic teraz nie czeka na Twoje „tak” ani „nie”. O co chodzi: '+O_CO[k]+'?'
  return null
}
