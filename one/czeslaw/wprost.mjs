// Pytania wprost. Krótka lista pytań, na które odpowiedź jest jedna, a reguły tematyczne łapały je za pojedyncze słowo i odpowiadały
// o czym innym (niezależny odbiór 11ab4418: ustalenia GC-04, GC-05 i GC-06 oraz 22 odpowiedzi „nie na temat” w egzaminie 150 pytań).
// Silnik sprawdza tę listę przed działaniami i przed analizą. Reguła, która nie ma danych, zwraca null i pytanie idzie dalej, jak dotąd.
// Liczby pochodzą z tych samych odczytów co reszta rozmowy. Tutaj powstaje tylko wybór: o co dokładnie zapytał człowiek.
import {planTygodnia,km,czas,dni,naDzien,poNiedzieli,przesun,tydzienZ,wDniu,dzienPytania,dataSlowami,plaski,kiedyTrening} from './lokalne.mjs'
import {dzienZTekstu} from './jezyk.mjs'
import {formaOpis,oTreningu,poCo} from './sport.mjs'
import {odpowiedzOOkresie} from './okresy.mjs'
import {opisWpisu,tempoWpisu} from './tempo.mjs'
import {granica,CUDZE} from './granice.mjs'
import {rachunek} from './rachunek.mjs'
import {szczegol,zdanieWatku} from './watek.mjs'
import {nazwyZrodel} from './kontekst.mjs'
import {odprawa} from './glos.mjs'
import {kalendarzowe,mojKarnet,ostatniBieg,pierwszyDzien,poTreningu,tempoDnia,cwiczenie} from './poczatek.mjs'

const lok=(tresc,wiecej={})=>({tresc,zrodlo:'lokalna',...wiecej}),pomoc=tresc=>({tresc,zrodlo:'brak'})
const ile=(n,a,b,c)=>n+' '+(n===1?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c)
const lp=n=>String(n).replace('.',','),biegow=n=>ile(n,'bieg','biegi','biegów')
const W_DNIU=['W niedzielę','W poniedziałek','We wtorek','W środę','W czwartek','W piątek','W sobotę'],dzienTyg=d=>new Date(d+'T12:00:00Z').getUTCDay()
const DZIEN_TYG='poniedzial|wtor|srod|czwart|piat(?=ek|ku|ki|kow)|sobot|niedziel'

// 1. Pomoc: prywatność i to, gdzie co jest. Zdania są stałe, bo opisują zachowanie One, a nie dane osoby.
// model: czy ten serwer ma podłączony model językowy. Bez niego żadne dane nie opuszczają serwera.
const ZGODY='„Moje konto”, „Zgody”'
const POMOC=[
  // Kim jest Wiesław: zawsze wprost i bez żartu, w każdej roli.
  [/\b(jestes|to ty|rozmawiam z) (\w+ ){0,3}(czlowiek(iem)?|robot(em)?|prawdziw(y|a|ym|ego)|zyw(y|a)|sztuczn\w*|ai|bot(em)?|program(em)?|komputer(em)?|chatgpt|model(em)?)\b/,['asystent','trener','recepcjonista'],({model},rola)=>'Nie jestem człowiekiem. Jestem wirtualnym trenerem w BiegaMy i odpowiadam z reguł zapisanych w One. '
    +(model?'Gdy zgodzisz się na model językowy, jego odpowiedź ma osobny podpis.':(rola==='asystent'?'Twoich danych':'Danych')+' nie wysyłam do żadnego zewnętrznego modelu.')+' O ważnych rzeczach decydują ludzie.'],
  [/\b(usun|usuwa|skasow|kasow|wyczysc|wyczysz|wymaz)\w*\b.*\b(histori\w* (naszej |tej |moich )?rozmow|rozmow\w*|czat\w*)/,['asystent','trener'],()=>'Historię rozmowy usuniesz przyciskiem „Usuń tę rozmowę” pod oknem rozmowy. Znika od razu i w całości. Zatwierdzone preferencje usuwasz osobno, w „Co Wiesław pamięta”. Bez usuwania rozmowa i tak znika po 30 dniach.'],
  [/\b(jak dlugo|ile (dni|czasu)|kiedy zapom)\w*\b.*\b(pamieta|trzyma|przechow|rozmow)/,['asystent','trener'],()=>'Rozmowę pamiętam 30 dni, a potem znika sama. O czym teraz rozmawiamy, wiem przez pół godziny ciszy. Rozmów o zdrowiu i o trudnych chwilach nie zapisuję wcale.'],
  [/\b(wylacz|wylaczyc|wylaczam|zablokuj)\w*\b.*\bpamiec|\bnie (chce|chcialbym|chcialabym),? ?(zebys|abys) (pamieta|zapamieta|zapisyw)|\bnie (zapisuj|pamietaj|zapamietuj)\b.*\brozm(ow|aw)/,['asystent','trener'],(_,rola)=>'Osobnego wyłącznika pamięci nie ma. Rozmowę skasujesz przyciskiem „Usuń tę rozmowę”'+(rola==='asystent'?', a preferencje w „Co Wiesław pamięta”. Nową preferencję zapisuję tylko na Twoje polecenie albo po Twoim zatwierdzeniu.':'. Rozmów o konkretnych zawodnikach nie zapisuję.')],
  [/\b(wycof|cofn|odwola)\w*\b.*\bzgod|\bzgod\w*\b.*\b(wycof|cofn|odwola)/,['asystent'],()=>'Zgodę cofniesz w '+ZGODY+', osobno dla każdego zakresu. Dostęp znika od razu, a Twoja historia zostaje u Ciebie. Ponowna zgoda nie odsłania starych danych.'],
  [/\b(platn|zewnetrzn)\w* model|\b(uruchom|wlacz|podlacz|przelacz)\w*\b.*\b(model|ai\b|chatgpt|sztuczn)|\b(dane|treningi|rozmow\w*|informacj\w*)\b.*\b(ai|sztuczn\w* inteligencj\w*|chatgpt|model\w*|chmur\w*)\b|\b(korzystasz|uzywasz)\b.*\b(ai|sztuczn\w* inteligencj\w*|chatgpt|model\w*)\b/,['asystent','trener','recepcjonista'],({model},rola)=>model
    ?'Odpowiadam z reguł na tym serwerze. Do modelu językowego pytanie trafia tylko wtedy, gdy zgodzisz się na to osobno, i wtedy odpowiedź ma podpis, że napisał ją model. Zgodę cofniesz w '+ZGODY+'.'
    :'Nie. Odpowiadam z reguł na tym serwerze i nie wysyłam '+(rola==='asystent'?'Twoich danych':'danych')+' do żadnego zewnętrznego modelu. Gdyby to się miało zmienić, One zapyta najpierw o osobną zgodę.'],
  [/\b(zmien|przesun|przestaw|skasow|usun)\w*\b.*\bbez (mojej |mojego )?(pytania|zgody|wiedzy|potwierdzen)|\bsam\w* (zmieni|przesuni|przestawi)\w*\b.*\b(plan|trening)/,['asystent','trener'],()=>'Nie. Mogę tylko przygotować propozycję. Nic się nie zmieni, dopóki jej nie zatwierdzisz, a niezatwierdzona wygasa po dobie.'],
  [/\b(jak|gdzie)\b.*\b(wysla|wysyla|napisa|odpisa|skontaktow)\w*\b.*\btrener|^\W*(napisz|wyslij)\b.*\btrener/,['asystent'],()=>'Do trenera piszesz w „Wiadomości”. Uwagę do konkretnego treningu dopiszesz pod wpisem w „Dziennik treningów”. Za Ciebie niczego nie wyślę.'],
  [/\b(telefon\w*|numer\w*|mail\w*|e-mail\w*|adres\w*)\b.*\btrener|\btrener\w*\b.*\b(telefon\w*|numer\w*|mail\w*|adres\w*)\b/,['asystent'],()=>'Telefonów, maili ani adresów nie znam i nie podaję. Do trenera napiszesz w „Wiadomości”.'],
  [/\bco (ty )?wiesz o (innych|pozostalych|reszcie|moich znajomych|kolegach|kolezankach)\b/,['asystent'],()=>CUDZE],
  [/\bkto mnie (trenuje|prowadzi)\b|\bkto (jest|to) (moim|moj|moja) trener|\bjak (sie )?nazywa (sie )?moj trener/,['asystent'],()=>'Nazwiska trenera nie mam w danych tej rozmowy. Kto ma dostęp do Twojego planu i do czego, sprawdzisz w '+ZGODY+'.'],
  [/\b(usun|usuwa|skasow|zamkn|zlikwid)\w*\b.*\b(konto|konta|profil)\b/,['asystent','trener','recepcjonista'],()=>'Konto One usuniesz w „Moje konto”, „Moje dane”, na dole strony. W tym samym miejscu pobierzesz wcześniej kopię danych. Usunięcia nie da się cofnąć.'],
  [/\b(pobra|pobier|sciagn|eksport|kopi)\w*\b.*\b(dan\w*|histori\w*)\b/,['asystent','trener'],()=>'Kopię wszystkich swoich danych pobierzesz w „Moje konto”, „Moje dane”: jeden plik do czytania i jeden do przeniesienia.'],
  [/\bnie stac mnie\b|\bza drog\w*\b.*\bkarnet|\bkarnet\w*\b.*\bza drog/,['asystent'],()=>'To nic wstydliwego. O możliwościach porozmawiaj w recepcji klubu. Plan biegowy i dziennik działają także bez karnetu, a do biegania wystarczą buty i droga.'],
  [/\b(jak dziala|co to jest|czym jest|do czego sluzy)\b.*\b(aplikacj\w*|biegamy)\b|^\W*(co to jest|czym jest|jak dziala) one\W*$/,['asystent','trener','recepcjonista'],(_,rola)=>'One to całe BiegaMy w jednym miejscu: plan, dziennik, starty, forma, klub i World. '+(rola==='asystent'?'Dzień zaczyna się w „Mój tydzień”. O swoje liczby pytaj mnie, na przykład „Co mam dziś?”.':'O szczegóły pytaj mnie, na przykład „Co dziś ważne?”.')],
  [/\b(co (to|znaczy|oznacza)|czym|jak (dziala|liczyc|oceniac)|wyjasnij|wytlumacz)\b.*\brpe\b|\brpe\b.*\b(co to|znaczy|oznacza)\b/,['asystent','trener'],()=>'RPE to własna ocena wysiłku w skali od 1 do 10: 1 to spacer, a 10 wszystko, co masz w nogach. One pyta prościej: po treningu wybierasz, czy poszło świetnie, dobrze, średnio czy ciężko.'],
  [/\bvo2 ?max\b/,['asystent'],()=>'One nie szacuje VO2max. Zamiast tego liczy formę, zmęczenie i świeżość z Twoich treningów oraz prognozy z prawdziwych wyników.']
]

// 2. Kto widzi moje dane. Stan zgód podaje serwer, Wiesław go nie zgaduje.
const ZAKRESY=[[/\btetn/,'pomiary','Tętno'],[/\b(odczu|samopoczuc)/,'samopoczucie','Odczucia po treningu'],[/\b(jedzeni|posil|diet|kalori|zywieni)/,'posilki','Posiłki'],[/\b(sen|snu|hrv|regenerac)/,'sen','Sen, HRV i regenerację'],[/\b(bol|bolu|dyskomfort|kontuzj)/,'dolegliwosci','Zapisy o bólu']]
async function ktoWidzi(t,daj,oryginal){
  // Cudze dane po imieniu: „Pokaż treść rozmowy Eli”.
  if(/\p{L}*(rozmow|trening|dane|danych|plan|wynik|notatk)\p{Ll}*\s+(?!Wies|Czes|World|Studio|One\b|BiegaMy)\p{Lu}\p{Ll}+/u.test(oryginal)&&/\b(pokaz|podaj|otworz|przeczytaj|jak|jaki|jakie|co)\b/.test(t)&&!/\b(poniedz|wtor|srod|czwart|piat|sobot|niedz|bieg|maraton)/.test(t))return pomoc(CUDZE)
  if(/\b(ktore|jakie|moje) (mam )?(wlaczone )?zgod|\bzgod\w*\b.*\b(wlaczon|aktywn|mam)/.test(t)){
    const w=await daj('wglad')
    if(!w)return null
    const tak=ZAKRESY.filter(([,p])=>w[p]).map(([,,n])=>n.toLowerCase()),nie=ZAKRESY.filter(([,p])=>!w[p]).map(([,,n])=>n.toLowerCase())
    return lok('Trener ma dziś Twoją zgodę na: '+(tak.join(', ')||'nic z danych o zdrowiu')+'. Bez zgody: '+(nie.join(', ')||'nic')+'. Wszystkie zgody zobaczysz i zmienisz w '+ZGODY+'.')
  }
  if(!/\bkto\b.*\b(widzi|czyta|podglada|ma dostep|moze (zobaczyc|widziec|czytac))\b|\b(trener|ktos|inni|znajomi|klub|studio)\b.*\b(widz\w*|ma\w* dostep|podglada\w*|czyta\w*)\b/.test(t))return null
  const w=await daj('wglad')
  if(!w)return null
  const z=ZAKRESY.find(([r])=>r.test(t))
  if(z)return lok(z[2]+(w[z[1]]?' trener dziś widzi, bo jest na to Twoja zgoda.':' widzisz tylko Ty. Trener nie ma na to Twojej zgody.')+' Zmienisz to w '+ZGODY+'.')
  const widzi=ZAKRESY.filter(([,p])=>w[p]).map(([,,n])=>n.toLowerCase())
  return lok('Plan i treningi widzisz Ty i trener, dopóki trwa Twoja zgoda na treningi i raporty. '+(widzi.length?'Osobno trener widzi dziś: '+widzi.join(', ')+'.':'Danych o zdrowiu trener dziś nie widzi.')+' Inni zobaczą tylko to, co udostępnisz. Zmienisz to w '+ZGODY+'.')
}

// 3. Start nazwany po imieniu i cel na start (GC-04). „Kiedy biegnę Bieg Wiosny” to pytanie o start, a nie o najbliższy trening.
const OGOLNE_NAZWY=new Set(['bieg','biegu','biegi','maraton','polmaraton','start','starty','zawody','ultra','cross','memorial','puchar','dycha','piatka','trail','cup','grand','prix'])
const rdzen=s=>s.length>5?s.slice(0,-2):s.length>3?s.slice(0,-1):s
function startZNazwy(l,t){
  const slowa=t.split(/[^a-z0-9]+/).filter(Boolean)
  return l.find(x=>plaski(x.nazwa).split(/[^a-z0-9]+/).some(n=>n.length>=4&&!OGOLNE_NAZWY.has(n)&&slowa.some(s=>s.length>=4&&s.startsWith(rdzen(n)))))??null
}
async function start(t,daj,oryginal){
  // „Dodaj start Bieg Noworoczny 1 stycznia 10 km” to prośba, a nie pytanie o starty w styczniu.
  if(/\b(dodaj|zaplanuj|wpisz|dopisz)\w* (mi )?(start|zawod|bieg na|udzial)/.test(t))return null
  const oCelu=/\b(cel|celu|czas docelow\w*|docelow\w* czas|celuje|celuj\w*|na ile|jaki czas|w jakim czasie|ile (chce|mam) pobiec)\b/.test(t),kiedy=/\bkiedy\b|\bktorego\b|\bile (dni|zostalo|tygodni)\b|\bza ile\b|\bjaka data\b/.test(t)
  // Nazwa własna po słowie „Bieg”, „Maraton” i podobnych: start, którego w danych może nie być.
  const nazwany=/(^|\s)(Bieg|Półmaraton|Maraton|Cross|Ultra|Dycha|Piątka|Parkrun|Memoriał|Puchar)\p{Ll}*\s+(\p{Lu}\p{Ll}+)/u.exec(oryginal)
  const gdzie=/\bgdzie\b/.test(t)&&/\b(start|bieg|zawod)/.test(t),lista=/\b(zapisan|start|zawod|wyscig)(?!ni)\w*/.test(t)&&MIESIAC.some(r=>r.test(t)),wynik=/\b(ukonczyl\w*|mam (juz )?wynik|jaki (mam |mialam |mialem )?wynik)\b/.test(t),dwa=/\b(dwa|dwoch|ostatnie) (ostatnie )?(start|zawod)\w*/.test(t)&&/\b(porown|zestaw)/.test(t)
  if(!oCelu&&!kiedy&&!gdzie&&!lista&&!wynik&&!dwa&&!/\bscigam|\bsciganie|\bczy\b.*\bbyl/.test(t)||/\bcel\w* tygodni/.test(t))return null
  const s=await daj('starty')
  if(!s)return null
  const przed=s.starty.filter(x=>x.dzien>=s.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1),x=startZNazwy(przed,t)
  if(dwa){const po=s.starty.filter(y=>y.wynik).sort((a,b)=>a.dzien<b.dzien?1:-1);return lok(po.length<2?'Nie mam dwóch zakończonych startów z wynikiem, więc nie ma czego zestawić.':'Dwa ostatnie: '+po.slice(0,2).map(y=>y.nazwa+' ('+y.dzien+', '+km(y.metry)+') '+czas(y.wynik)).join('; ')+'.')}
  const opis=x=>x.nazwa+': '+x.dzien+', '+km(x.metry)+'. '+(x.dzien===s.dzis?'To dziś.':'Zostało '+ile(dni(s.dzis,x.dzien),'dzień','dni','dni')+'.')
  const cel=x=>x.cel?' Cel: '+czas(x.cel)+'.':''
  if(x&&/\bczy\b.*\bbyl/.test(t))return lok('Nie. '+opis(x)+cel(x))
  if(x&&gdzie)return lok(opis(x)+' Miejsca w zapisie startu nie ma, sprawdź je u organizatora.')
  if(wynik&&(x||daj.watek?.co==='start')&&przed[0]&&!s.starty.some(y=>y.wynik&&startZNazwy([y],t)))return lok('Jeszcze nie. '+opis(x??przed[0]))
  if(lista&&!oCelu&&!kiedy){
    const nr=MIESIAC.findIndex(r=>r.test(t)),l=przed.filter(y=>+y.dzien.slice(5,7)===nr+1)
    if(gdzie||l.length||/\bzapisan|\bmam\b|\bstartuj/.test(t))return lok(l.length?l.map(opis).join(' ')+(gdzie?' Miejsca w zapisie startu nie ma, sprawdź je u organizatora.':''):(nr===8?'We ':'W ')+W_MIESIACU[nr]+' nie masz zapisanego startu.'+(przed[0]?' Najbliższy: '+opis(przed[0]):''))
  }
  if(x)return lok(oCelu?x.cel?'Twój cel na '+x.nazwa+' ('+x.dzien+', '+km(x.metry)+') to '+czas(x.cel)+'.':opis(x)+' Celu czasowego nie masz zapisanego. Dopiszesz go w „Starty”.':opis(x)+cel(x))
  if(nazwany&&kiedy&&!/\btrening|\binterwal|\bspokojn|\bciagl/.test(t))return lok('Nie widzę takiego startu wśród Twoich zapisanych.'+(przed[0]?' Najbliższy: '+opis(przed[0]):' Dodasz go w „Starty”.'))
  if(!przed[0])return /\bscigam|\bstart|\bzawod(?!ni)/.test(t)?lok('Nie masz zapisanego startu przed sobą.'):null
  if(/\bscigam|\bsciganie/.test(t))return lok('Najbliższy start to '+opis(przed[0])+cel(przed[0]))
  if(oCelu&&/\b(zawod(?!ni)|start|wyscig)\w*|\bna (wiosne|jesien|lato|zime)\b|\bpobiec\b|\bczas\w* .*\bcel|\bcel\w* .*\bczas|\bopisz\b|\bponizej\b/.test(t))return lok(przed[0].cel?'Twój cel na '+przed[0].nazwa+' ('+przed[0].dzien+', '+km(przed[0].metry)+') to '+czas(przed[0].cel)+'.':opis(przed[0])+' Celu czasowego nie masz zapisanego. Dopiszesz go w „Starty”.')
  return null
}

// 4. Odcinki, które dopiero są w planie (GC-05). Reguła o interwałach czyta wykonane serie z zegarka i o przyszłości nic nie wie.
// Prośba o zmianę planu należy do działań (dzialania.mjs), nawet gdy pada w niej nazwa treningu i dzień.
const ZMIANA=/\b(dodaj|dorzuc|przesun|przeloz|przestaw|przenies|zaplanuj|wpisz|ustaw|zapisz|zamien|zmien|usun|odwolaj|skroc|wydluz|zrob mi|zarezerwuj)\w*/
const SERIE=[[/interwal/,'Interwały'],[/\brytm/,'Rytmy'],[/podbieg/,'Podbiegi']]
async function odcinkiWPlanie(t,daj){
  if(!/interwal|odcin|powtorz|\bseri|\brytm|podbieg/.test(t)||!new RegExp('\\bjutr|pojutrz|\\bdzis|'+DZIEN_TYG+'|\\b\\d{1,2}\\.? \\w+(nia|ca|a|ego)\\b').test(t))return null
  if(ZMIANA.test(t)||/\b(jesc|zjesc|sniadan|kolacj)/.test(t)||/\b(poszl|wyszl|wypad|zrobi(l|on)|pobieg|wykona|bylo?|byly|mial|wczoraj|ostatni|poprzedni|minion|zeszl|jak)\w*/.test(t.replace(/\bjak(ie|i|a)\b/g,'')))return null
  const p=await daj('plan-tygodnia')
  if(!p?.do)return null
  const k={'plan-tygodnia':p}
  if(poNiedzieli(t,p))k['plan-dalej']=await daj('plan-dalej')
  const [d,kiedy]=dzienPytania(p,t)??[p.dzis,'Dziś'],z=tydzienZ(k,d)
  if(!z||d<p.dzis)return null
  const l=naDzien(z,d)
  if(l.length&&l.every(j=>j.stan==='wykonany'))return null
  const w=wDniu(z,d,kiedy),pelna=typeof w==='string'?{tresc:w}:w,typ=SERIE.find(([r])=>r.test(t))?.[1]
  const serie=l.flatMap(j=>(j.odcinki??[]).filter(o=>(o.powtorzenia??1)>1)),powt=serie.reduce((a,o)=>a+o.powtorzenia,0)
  const wstep=/\bile (jest |mam |bedzie |czeka )?(mnie )?(powtorz|odcin|seri|interwal)/.test(t)?(powt?'Powtórzeń: '+powt+'. ':l.length?'Powtórzeń w tym treningu nie ma. ':'')
    :typ&&!/\bjaki|\bile\b|\bco\b/.test(t)&&l.length?(l.some(j=>j.typ===typ)?'Tak. ':'Nie. '):''
  return lok(wstep+pelna.tresc,pelna.notatka?{notatka:pelna.notatka}:{})
}

// „Jutro jaki kilometraż?”, „Ile km jutro?”, „Czy mam w planie dzień wolny?”: dzień, który dopiero będzie, też jest w planie.
async function dzienWPlanie(t,daj){
  if(/^\W*(a |to |no )*co z (odpoczynk\w*|wolnym)\W*$/.test(t))return await kiedyTrening('kiedy mam wolne',daj)
  if(/\b(dzien|dnia|dni) (regeneracyjn|woln|bez treningu|odpoczynk)\w*/.test(t)&&!/\b(ostatni|byl|mial|minion)/.test(t))return await kiedyTrening('kiedy mam wolne',daj)
  if(!/\b(kilometraz|kilometr\w*|dystans\w*|ile|jak dlug\w*|jak daleko|na ile)\b/.test(t)||!new RegExp('\\bjutr|pojutrz|\\b('+DZIEN_TYG+')').test(t)||ZMIANA.test(t)||/zwieksz|za duzo|za szybko|tygodni|zajec|studi|osob|spal|\bsen\b|jesc|zjesc|kalori|\bod (poniedz|wtor|srod|czwart|piat|sobot|niedz)|\b(byl|mial|zrobil|pobieg|przebieg|biegal|biegl|wykonal|trenowal|wczoraj|ostatni|minion|zeszl)/.test(t)||![null,'dziś'].includes(dzienZTekstu(t,daj.dzis)?.slowo??null))return null
  const p=await daj('plan-tygodnia')
  if(!p?.do)return null
  const k={'plan-tygodnia':p}
  if(poNiedzieli(t,p))k['plan-dalej']=await daj('plan-dalej')
  const d=dzienPytania(p,t),z=d&&tydzienZ(k,d[0]),w=z&&wDniu(z,d[0],d[1])
  return w?lok(typeof w==='string'?w:w.tresc,w.notatka?{notatka:w.notatka}:{}):null
}
// „Czy już coś zaplanowałam w styczniu?”: plan widać dwa tygodnie naprzód, a starty bez ograniczenia.
async function miesiacWPlanie(t,daj){
  const nr=MIESIAC.findIndex(r=>r.test(t))
  if(nr<0&&/\bkalendarz/.test(t)&&!/\bstart|\bzawod|\bdodaj|\bgdzie|\bjak\b/.test(t)){
    const c=await daj('moj-kalendarz'),l=(c?.wpisy??[]).filter(x=>x.dzien>=c.dzis&&!['odpoczynek','obecny'].includes(x.stan))
    return c?lok(l.length?'W kalendarzu na ten tydzień: '+l.slice(0,8).map(x=>(x.dzien===c.dzis?'dziś':x.dzien)+(x.godzina?' '+x.godzina:'')+' '+x.nazwa+(x.stan==='wykonany'?' (zrobione)':'')).join('; ')+'.':'W kalendarzu na ten tydzień nie masz już nic.'):null
  }
  if(nr<0||!/\bplan|\bzaplanowa|\bkalendarz/.test(t)||/\b\d{1,2}\.? (stycz|lut|mar|kwie|maj|czerw|lip|sierp|wrze|pazdz|listop|grud)|\bstart|\bzawod|\bile\b/.test(t))return null
  const p=await daj('plan-tygodnia'),q=await daj('plan-dalej'),s=await daj('starty')
  if(!p?.do)return null
  const mm=String(nr+1).padStart(2,'0'),l=[...p.jednostki,...(q?.jednostki??[])].filter(j=>j.data.slice(5,7)===mm&&j.data>=p.dzis&&j.stan!=='odpoczynek'),st=(s?.starty??[]).filter(x=>x.dzien>=p.dzis&&x.dzien.slice(5,7)===mm),W=(nr===8?'We ':'W ')+W_MIESIACU[nr]
  return lok((l.length?W+' masz w planie: '+l.map(j=>j.data+' '+j.typ+(j.metry?' '+km(j.metry):'')).join(', ')+'.':W+' nie widzę jeszcze treningu.')+' Plan widzę do '+(q?.do??p.do)+'.'+(st.length?' Starty: '+st.map(x=>x.nazwa+', '+x.dzien).join('; ')+'.':''))
}

// 5. Dzień, który już był: „jak długo biegłam we wtorek”, „ile wczoraj”. Z dziennika, a nie z planu.
async function dzienMiniony(t,daj){
  if(!/\bile\b|\bjak (dlugo|daleko|szybko)\b|\bdystans|\btempo\b|\btempie\b|\bbylo\b|\bbieg(l|al)|\btrenowal|\brobil/.test(t)||/\bplan|interwal|odcin|powtorz|\bseri|jedz|jadl|kalori|bialk|wypil|\bwody\b|nawodn|\bsen\b|\bspal|\btrener|\bod (poniedz|wtor|srod|czwart|piat|sobot|niedz)/.test(t))return null
  const data=dataSlowami(t,daj.dzis),x=dzienZTekstu(t,daj.dzis)??(data&&data<daj.dzis?{dzien:data,slowo:data}:null)
  if(!x||x.slowo==='dziś')return null
  const l=(await daj('ostatnie-treningi'))?.treningi
  if(!Array.isArray(l))return null
  const kiedy=x.slowo===x.dzien?x.dzien:x.slowo==='wczoraj'?'Wczoraj':x.slowo==='przedwczoraj'?'Przedwczoraj':W_DNIU[dzienTyg(x.dzien)]+' ('+x.dzien+')',w=l.filter(y=>y.dzien===x.dzien)
  if(w.length){
    const prog=/^\W*czy\b/.test(t)?Number(/\b(\d{1,3}) ?km/.exec(t)?.[1]??0)*1000:0,razem=w.reduce((a,y)=>a+(y.metry??0),0)
    return lok((prog?razem>=prog?'Tak. ':'Nie. ':'')+kiedy+': '+w.map(opisWpisu).join('. Potem: ')+'.')
  }
  if(l.length>=10&&l.at(-1).dzien>x.dzien)return lok('W dziesięciu ostatnich wpisach nie sięgam do tego dnia. Zobaczysz go w „Dziennik treningów”.')
  return lok(kiedy+' nie masz wpisu w dzienniku.'+(l[0]?' Ostatni jest z '+l[0].dzien+': '+opisWpisu(l[0])+'.':''))
}

// 6. Suma od podanego dnia i miesiąc z nazwy.
const MIESIAC=[/\bstycz(en|nia|niu)\b/,/\blut(y|ego|ym)\b/,/\bmar(zec|ca|cu)\b/,/\bkwie(cien|tnia|tniu)\b/,/\bmaju?\b/,/\bczerw(iec|ca|cu)\b/,/\blip(iec|ca|cu)\b/,/\bsierp(ien|nia|niu)\b/,/\bwrze(sien|snia|sniu)\b/,/\bpazdziernik(a|u)?\b/,/\blistopad(a|zie)?\b/,/\bgrud(zien|nia|niu)\b/]
const W_MIESIACU=['styczniu','lutym','marcu','kwietniu','maju','czerwcu','lipcu','sierpniu','wrześniu','październiku','listopadzie','grudniu']
const O_SUME=/\bile\b|kilomet|\bkm\b|wpadl|nabieg|podlicz|dystans|zrobil/
const LICZBY={sto:100,stowke:100,dwiescie:200,trzysta:300,piecdziesiat:50}
async function sumaOd(t,daj){
  const od=new RegExp('\\bod (poczatku (tygodnia|miesiaca)|('+DZIEN_TYG+')\\w*|\\d{1,2}\\.? \\w+)').exec(t)
  if(!od||!O_SUME.test(t))return null
  const T=await daj('ostatnie-treningi')
  if(!T?.tydzienOd)return null
  const teraz=dzienTyg(daj.dzis),nr=['niedziel','poniedzial','wtor','srod','czwart','piat(?=ek|ku|ki|kow)','sobot'].findIndex(r=>new RegExp('^'+r).test(od[3]??'-'))
  const d=od[2]==='tygodnia'?T.tydzienOd:od[2]==='miesiaca'?daj.dzis.slice(0,8)+'01':nr>=0?przesun(daj.dzis,-((teraz-nr+7)%7)):dataSlowami(t,daj.dzis)
  if(!d||d>daj.dzis)return null
  const zdanie=(n,m)=>lok('Od '+d+' do dziś: '+biegow(n)+', '+km(m)+'.')
  if(d===T.tydzienOd)return zdanie(T.bieg.ile??0,T.bieg.metry??0)
  if(d===daj.dzis.slice(0,8)+'01'){const o=(await daj('okres','miesiac'))?.okres;return o?zdanie(o.bieg.ile??0,o.bieg.metry??0):null}
  if(T.treningi.length<10||T.treningi.at(-1).dzien<d){const l=T.treningi.filter(x=>x.grupa==='bieg'&&x.dzien>=d);return zdanie(l.length,l.reduce((a,x)=>a+(x.metry??0),0))}
  return lok('Od ręki sumuję bieżący tydzień i miesiąc. Dowolny okres policzysz w „Historia”.')
}
async function miesiac(t,daj){
  const nr=MIESIAC.findIndex(r=>r.test(t)),slowem=/\bmiesiac|\bmiesiec/.test(t)
  if(nr<0&&!slowem||!O_SUME.test(t)&&!/\bjak (wyglada|idzie|tam)/.test(t)&&!(nr>=0&&/\bbieg/.test(t)&&/\bbyl|\bmial|\bczy\b/.test(t))||/\bod \d|\b\d{1,2}\.? (stycz|lut|mar|kwie|maj|czerw|lip|sierp|wrze|pazdz|listop|grud)|plan|start|zawod|raport|podsum|porown|poprzedni|postep|lepiej|zeszl|ubiegl|temu|\bpunkt|\bod poczatku|jedz|kalori|\bzapisan/.test(t))return null
  const o=await daj('trendy','miesiac')
  if(!o?.okresy)return null
  const mm=nr<0?daj.dzis.slice(5,7):String(nr+1).padStart(2,'0'),x=o.okresy.filter(y=>y.od.slice(5,7)===mm).at(-1)
  // Miesiąc z nazwy to ostatni taki, który już był: w grudniu 2026 „w maju” znaczy maj 2026, a „w styczniu” styczeń 2026.
  if(!x)return lok((+mm===9?'We ':'W ')+W_MIESIACU[mm-1]+' '+(+daj.dzis.slice(0,4)-(mm>daj.dzis.slice(5,7)?1:0))+' nie masz biegów w dzienniku.')
  const prog=Number(/\b(\d{1,4}) ?(km|kilomet)/.exec(t)?.[1]??LICZBY[/\b(sto|stowke|dwiescie|trzysta|piecdziesiat)\b/.exec(t)?.[1]]??0)*1000,m=x.bieg?.metry??0
  const kiedy=x.trwa?'Od '+x.od+' do dziś':'Od '+x.od+' do '+x.do
  return lok((prog?m>=prog?'Tak. ':'Jeszcze nie. ':'')+kiedy+': '+biegow(x.bieg?.ile??0)+', '+km(m)+(prog&&m<prog&&x.trwa?', brakuje '+km(prog-m):'')+'.'+(!prog&&x.bieg?.najdluzszy?' Najdłuższy: '+km(x.bieg.najdluzszy)+'.':'')+(!prog&&x.obciazenie?.punkty?' Obciążenie: '+x.obciazenie.punkty+' pkt.':''))
}

// 7. Szczegół ostatniego treningu, którego dziennik nie ma albo ma go pod innym słowem.
async function ostatni(t,daj){
  const oDystans=/\b(jaki dystans|ile kilometrow|jak daleko)\b.*\b(ostatnio|ostatnim|ostatni raz)\b|\b(ostatnio|ostatnim razem)\b.*\b(jaki dystans|ile kilometrow|jak daleko)\b/.test(t)
  const oTetno=/\btetno\b/.test(t)&&/\bostatni|\bwczoraj/.test(t)&&!/spoczynk/.test(t),oRower=/\brower|\bjechal/.test(t)&&/\bostatni|\bkiedy\b/.test(t)&&!/zarezerw|zapisz|wolny|studi/.test(t)
  const oTrenera=/\btrener\w*\b.*\b(napisal|odpisal|skomentowal|odpowiedzial)\b.*\b(bieg|trening|wczoraj)|\b(napisal|odpisal|skomentowal|odpowiedzial)\w*\b.*\btrener\w*\b.*\b(bieg|trening|wczoraj|poniedzial|wtor|srod|czwart|piatk|sobot|niedziel)/.test(t)
  const oTempo=/\btemp\w*\b.*\bostatni|\bostatni\w*\b.*\btemp/.test(t)&&!/\bodcin|\bpowtorz|\bspokojn|\brower|\btrend/.test(t),oKadencja=/\bkadenc|\bmoc\b/.test(t)&&/\b(byla|jaka|srednia|ostatni\w*|wczoraj\w*)\b/.test(t)&&!/\bspokojn|\btrend/.test(t)
  if(!oDystans&&!oTetno&&!oRower&&!oTrenera&&!oTempo&&!oKadencja)return null
  const l=(await daj('ostatnie-treningi'))?.treningi
  if(!Array.isArray(l))return null
  if(oRower){const r=l.find(x=>x.grupa==='rower');return lok(r?'Ostatnio na rowerze: '+r.dzien+', '+opisWpisu(r)+'.':l.length?'W ostatnich wpisach dziennika nie ma jazdy na rowerze.':'W dzienniku nie masz jeszcze żadnego treningu.')}
  const b=l.find(x=>x.grupa==='bieg')
  if(!b)return null
  if(oKadencja)return b.reczny?lok('Kadencji i mocy z tego biegu nie mam: '+b.dzien+' to wpis ręczny, bez pliku z zegarka ('+opisWpisu(b)+').'):null
  if(oTrenera){const d=/wczoraj/.test(t)?przesun(daj.dzis,-1):new RegExp('\\b('+DZIEN_TYG+')').test(t)?dzienPytania({dzis:daj.dzis},t+' byl')?.[0]:null,x=d?l.find(y=>y.dzien===d):b;return lok(x?'Pod treningiem z '+x.dzien+(x.odpowiedzi?' '+(x.odpowiedzi===1?'jest odpowiedź trenera':'są odpowiedzi trenera ('+x.odpowiedzi+')')+'. Przeczytasz ją w „Dziennik treningów”.':' nie ma jeszcze odpowiedzi trenera. Rozmowę z nim masz w „Wiadomości”.'):'Z dnia '+d+' nie masz wpisu w dzienniku.')}
  // Bieg wpisany ręcznie nie ma tętna. O biegu z zegarka odpowiada reguła, która czyta pomiary.
  if(oTetno)return b.reczny?lok('Tętna z tego biegu nie mam: '+b.dzien+' to wpis ręczny, bez pliku z zegarka ('+opisWpisu(b)+').'):null
  return lok('Ostatni bieg: '+b.dzien+', '+opisWpisu(b)+'.')
}

// 8. Rekord na jednym dystansie: kiedy, w ile, czy poprawiony, czy złamany czas.
const DYSTANS=[[/\bpolmaraton/,'półmaraton'],[/\bmaraton/,'maraton'],[/\b10 ?km\b|\bdych/,'10 km'],[/\b5 ?km\b|\bpiatk/,'5 km']]
async function rekord(t,daj){
  const d=DYSTANS.find(([r])=>r.test(t))?.[1]
  if(!d||/\b(dam rade|szans|prognoz|pobiegne|zlamie|zejde)\b/.test(t))return null
  const naj=/\b(najlepsz|najszybsz|rekord)\w*/.test(t)&&/\bw ile\b|\bkiedy\b|\bjaki czas\b|\bz kiedy\b/.test(t),popr=/\bpopraw(il|ion)\w*/.test(t),cel=/\b(zlamal|zszedl|zeszl)\w*/.test(t)
  if(!naj&&!popr&&!cel)return null
  const r=await daj('rekordy-historia')
  if(!r)return null
  const w=r.rekordy.find(x=>x.dystans===d)?.wyniki??[],a=w[0],b=w[1]
  if(!a)return lok('Na tym dystansie ('+d+') nie masz jeszcze zapisanego wyniku.')
  const najl='Najlepszy wynik na '+d+': '+czas(a.czas)+(a.dzien?' ('+a.dzien+')':'')+'.'
  if(cel){
    const [,x,y]=/\b(\d{1,2}):(\d{2})\b/.exec(t)??[],m=/\b(\d{2,3}) ?(min|na )/.exec(t)?.[1]??/\b(\d{2,3})\b(?! ?km)/.exec(t)?.[1]
    const kandydaci=x!==undefined?[+x*60+ +y,+x*3600+ +y*60]:m!==undefined?[+m*60]:[],prog=kandydaci.sort((p,q)=>Math.abs(p-a.czas)-Math.abs(q-a.czas))[0]
    if(!prog)return lok(najl)
    return lok(a.czas<prog?'Tak. '+najl:'Jeszcze nie. '+najl+' Brakuje '+czas(a.czas-prog)+'.')
  }
  if(popr)return lok(najl+(b?' Poprzedni był o '+czas(b.czas-a.czas)+' wolniejszy: '+czas(b.czas)+(b.dzien?' ('+b.dzien+')':'')+'.':' Wcześniejszego wyniku nie mam, więc nie powiem, o ile to lepiej.'))
  return lok(najl)
}

// 9. Forma, zmęczenie i obciążenie wprost. Gdy One jeszcze formy nie liczy, mówi to pierwszym zdaniem, a nie opowieścią o starcie.
async function forma(t,daj){
  const obc=/\b(jak\w*|ile)\b.*\bobciazeni/.test(t)&&!/regenerac|miesi|czasie|bloki/.test(t),mono=/\bmonotoni|\bstrain/.test(t)
  if(!obc&&!mono&&!/\btsb\b|\bctl\b|\batl\b|\b(co mowi|jak\w*( mam| jest| tam)?|w jakiej jestem)( moja| teraz)? form(a|ie)\b(?! .*(start|zawod|maraton))|\bjestem w formie\b(?!.*\b(start|zawod|maraton|polmaraton|dych|piatk|\d+ ?km))|\bjak\w*( tam| jest)? moje zmeczenie\b/.test(t)||/\bco to\b|\bco (oznacza|znaczy)/.test(t))return null
  const f=await daj('forma')
  if(!f)return null
  const tygodnie=f.tygodnie??[],ten=tygodnie.find(x=>x.trwa),pelne=tygodnie.filter(x=>!x.trwa),sygnal=(f.sygnaly??[]).find(s=>s.rodzaj==='zmęczenie wyraźnie nad formą')
  const tydzien=ten?'Ten tydzień: '+km(ten.metry??0)+', obciążenie '+(ten.punkty??0)+' pkt'+(pelne.length?', poprzedni: '+km(pelne.at(-1).metry??0)+' i '+(pelne.at(-1).punkty??0)+' pkt':'')+'.':''
  if(obc)return lok(tydzien+(sygnal?' One sygnalizuje zmęczenie wyraźnie nad formą.':f.forma?.dzis?' One nie sygnalizuje przeciążenia.':' '+(formaOpis(f.forma)??'')))
  if(mono)return lok(typeof f.forma?.monotonia_7d==='number'?'Monotonia z ostatnich 7 dni: '+lp(f.forma.monotonia_7d)+'. Im wyższa, tym bardziej dni są do siebie podobne. Strainu One nie podaje, najbliżej jest obciążenie. '+tydzien:'Monotonii i strainu nie mam: do policzenia potrzeba pełnego tygodnia treningów. '+tydzien)
  const x=f.forma?.dzis
  if(x)return lok('Dziś forma (CTL) '+lp(x.ctl)+', zmęczenie (ATL) '+lp(x.atl)+', świeżość (TSB) '+lp(x.tsb)+'.'+(sygnal?' Zmęczenie jest wyraźnie nad formą.':'')+(tydzien?' '+tydzien:''))
  return formaOpis(f.forma)?lok(formaOpis(f.forma)+(tydzien?' '+tydzien:'')):null
}

// 10. Jedzenie: dziś z dziennika, plan z jadłospisu i ogólna zasada przed biegiem i po nim. Dziennik otwiera się tylko przy zgodzie osoby.
const O_POSILKU='To ogólna zasada, a nie Twój jadłospis. Dietę pod chorobę albo cel wagowy ustal z dietetykiem.'
async function jedzenie(t,daj){
  if(/\bco\b.*\b(zjesc|jesc|sniadani\w*|kolacj\w*|przekask\w*)\b/.test(t)&&/\b(przed|po)\b.*\b(bieg|trening|start|zawod|(pol)?maraton|polowk|dych|interwal)/.test(t))return pomoc(/\bpo\b.*\b(bieg|trening|start|zawod|(pol)?maraton|polowk|dych|interwal)/.test(t)&&!/\bprzed\b/.test(t)
    ?'Po mocnym albo długim treningu zjedz w ciągu godziny, dwóch zwykły posiłek: coś z węglowodanami, coś z białkiem i picie. Po lekkim biegu wystarczy kolejny posiłek o swojej porze. '+O_POSILKU
    :/\b(start|zawod|(pol)?maraton|polowk|dych)/.test(t)?'W dniu startu bez eksperymentów: to, co znasz z treningów, lekkie i z węglowodanami, mniej więcej trzy godziny przed biegiem. Nowości sprawdzaj na zwykłym treningu, nigdy na zawodach. '+O_POSILKU
    :'Większy posiłek zjedz dwie, trzy godziny przed biegiem, lekki i z węglowodanami. Tuż przed wystarczy coś małego. Przed krótkim, spokojnym biegiem nie trzeba nic dodatkowego. '+O_POSILKU)
  if(/\bnawodnien|\bile (wody|plynow|picia)\b|\bwypil|\bszklan\w* wody/.test(t)){
    // Picie zapisuje osoba, w dzienniku żywieniowym. Bez zgody na te dane serwer niczego nie oddaje i zostaje ogólna zasada.
    const n=await daj('nawodnienie'),d=/\bwczoraj/.test(t)?przesun(daj.dzis,-1):daj.dzis,x=n?.dni.find(y=>y.dzien===d),cel=x?.cel??n?.dni.find(y=>y.cel)?.cel,l=ml=>lp(Math.round(ml/10)/100)+' l',kiedy=d===daj.dzis?'Dziś':'Wczoraj'
    if(!n)return pomoc('Picia nie widzę, bo nie masz włączonej zgody na dane o żywieniu. Najprościej pilnować pragnienia i pić także po treningu, a w upale więcej.')
    if(!x?.ml)return lok(kiedy+' nie '+(d===daj.dzis?'masz jeszcze zapisanego':'masz zapisanego')+' picia. Dopiszesz je w „Dziennik żywieniowy”, w części „Nawodnienie”.',{zdrowie:true})
    return lok(kiedy+' zapisane picie: '+l(x.ml)+(/\bszklan/.test(t)?', czyli '+ile(Math.round(x.ml/250),'szklanka','szklanki','szklanek')+' po 250 ml':'')+(cel?', cel '+l(cel):'')+'.',{zdrowie:true})
  }
  if(/\bjadlospi/.test(t)){
    const j=await daj('jadlospis')
    return j?lok(j.posilki.length?'Dziś w jadłospisie: '+j.posilki.map(x=>(x.pora?x.pora.toLowerCase()+': ':'')+x.nazwa+(x.zjedzony?' (zjedzone)':'')).join(', ')+'.':'Na dziś nie masz nic w jadłospisie. Ułożysz go w „Jedzenie”.',{zdrowie:true}):null
  }
  const pora=[['sniadani','Śniadanie'],['obiad','Obiad'],['kolacj','Kolacja'],['przekask','Przekąska']].find(([r])=>new RegExp('\\b'+r).test(t))?.[1]
  if(pora&&/\b(kiedy|przewidzian\w*|zaplanowan\w*|o ktorej)\b/.test(t)){
    const j=await daj('jadlospis'),x=j?.posilki.filter(y=>y.pora===pora)
    return j?lok(x.length?'Dziś w jadłospisie, '+pora.toLowerCase()+': '+x.map(y=>y.nazwa).join(', ')+'. Godziny jadłospis nie podaje, tylko porę.':'W dzisiejszym jadłospisie nie ma: '+pora.toLowerCase()+'. Dopiszesz to w „Jedzenie”.',{zdrowie:true}):null
  }
  const doCelu=/\b(ile|jak\w*)\b.*\b(kcal|kalori\w*)\b.*\b(zostalo|do celu|brakuje|jeszcze)\b|\bile (jeszcze|zostalo)\b.*\b(kcal|kalori)/.test(t),skladnik=/\bwegl\w*|\btluszcz\w*|\bmakro/.test(t),dosc=/\bbialk/.test(t)&&/\bwystarcz|\bza malo|\bdosc\b/.test(t),wczoraj=/\bwczoraj/.test(t)
  const oDniu=doCelu||skladnik||dosc||wczoraj&&(pora||/\bjadl|\bkalori|\bkcal/.test(t))||/\bbialk/.test(t)&&/\bdzis|\bile\b/.test(t)||/\bbilans\w* (dnia|dzis)/.test(t)||/\bile\b.*\bkalori\w*|\bkalori\w*.*\bdzis/.test(t)&&/\bdzis/.test(t),oWpis=pora&&/\b(zapisal|wpisal|dodal|mam)\w*/.test(t)
  if(!oDniu&&!oWpis)return null
  const z=await daj('zywienie',wczoraj?przesun(daj.dzis,-1):null)
  if(!z)return null
  const d=z.dzien,n=d?.posilki.length??0,W=wczoraj?'Wczoraj':'Dziś'
  if(wczoraj&&pora&&n)return lok(d.posilki.includes(pora)?W+' w dzienniku jest: '+pora.toLowerCase()+'. Co dokładnie, zobaczysz w „Dziennik żywieniowy”.':W+' w dzienniku nie ma: '+pora.toLowerCase()+'.',{zdrowie:true})
  if(oWpis&&!wczoraj)return lok(d.posilki.includes(pora)?pora+' jest dziś w dzienniku.':'Dziś nie ma jeszcze w dzienniku: '+pora.toLowerCase()+'.',{zdrowie:true})
  if(!n)return lok(W+' nie '+(wczoraj?'ma ':'masz jeszcze ')+'wpisu w dzienniku żywieniowym.',{zdrowie:true})
  if(doCelu)return lok(z.cel?z.cel>d.kcal?'Do celu dnia zostało '+Math.round(z.cel-d.kcal).toLocaleString('pl-PL')+' kcal: w dzienniku '+Math.round(d.kcal).toLocaleString('pl-PL')+' z '+z.cel.toLocaleString('pl-PL')+'.':'Cel dnia jest już w dzienniku: '+Math.round(d.kcal).toLocaleString('pl-PL')+' z '+z.cel.toLocaleString('pl-PL')+' kcal.':'Celu energii nie masz ustawionego. W dzienniku dziś '+Math.round(d.kcal).toLocaleString('pl-PL')+' kcal.',{zdrowie:true})
  if(skladnik)return lok(W+' w dzienniku: '+[['białko',d.bialko],['tłuszcz',d.tluszcz],['węglowodany',d.wegle]].filter(([,x])=>x!==null&&x!==undefined).map(([a,x])=>a+' '+lp(Math.round(x))+' g').join(', ')+'.',{zdrowie:true})
  if(dosc)return lok(W+' w dzienniku białko: '+(d.bialko===null?'brak danych':lp(Math.round(d.bialko))+' g')+'. Czy to wystarcza, nie oceniam: ilość ustal z dietetykiem.',{zdrowie:true})
  return lok(W+' w dzienniku: '+ile(n,'wpis','wpisy','wpisów')+', '+Math.round(d.kcal).toLocaleString('pl-PL')+' kcal'+(d.bialko!==null?', białko '+lp(Math.round(d.bialko))+' g':'')+(z.cel?'. Cel dnia: '+z.cel.toLocaleString('pl-PL')+' kcal':'')+'.',{zdrowie:true})
}

// 11. Czy trener odpisał. Sama informacja, że coś czeka: treść wiadomości zostaje w „Wiadomości”.
async function wiadomosci(t,daj){
  if(!/\btrener\w*\b.*\b(odpisal|napisal|odpowiedzial)\b|\b(odpisal|napisal|odpowiedzial)\w* (mi )?trener|\bnieprzeczytan\w*|\bodpowiedz\w*\b.*\btrener|\bco\b.*\b(powiedzial|mowi|pisal|pisze)\b.*\btrener|\b(mam|sa|jakies) (jakies |nowe )?wiadomosc/.test(t))return null
  const w=await daj('wiadomosci')
  if(!w)return null
  if(w.nowe)return lok('Masz '+ile(w.nowe,'nieprzeczytaną wiadomość','nieprzeczytane wiadomości','nieprzeczytanych wiadomości')+' od trenera. Przeczytasz w „Wiadomości”.')
  return lok('Nie masz nieprzeczytanych wiadomości od trenera.'+(w.ostatnia?' Ostatnia w rozmowie jest '+(w.ostatnia.wlasna?'od Ciebie':'od trenera')+', z '+w.ostatnia.dzien+'.':''))
}

// 12. Recepcja i właściciel: o pojedynczych klientach rozmowa nie mówi. Mówi, gdzie to sprawdzić, zamiast podawać inną liczbę.
const OSOBA_W_STUDIU='Nazwisk klientów w tej rozmowie nie podaję. '
function klient(t){
  if(/\bilu\b.*\b(klient|osob|ludzi)\w*\b.*\b(zapisan|ma karnet)/.test(t))return pomoc(OSOBA_W_STUDIU+'Liczbę zapisanych podam przy zajęciach: zapytaj „Jakie zajęcia dziś?”.')
  if(/\bile (wejsc|wizyt|treningow)\b.*\b(zosta\w*|ma\b|jeszcze)|\bkto\b.*\b(karnet|abonament)|\b(karnet|abonament)\w*\b.*\b(kto|wazn)/.test(t)&&!/koncz|wygas/.test(t))return pomoc(OSOBA_W_STUDIU+'Karnet i pozostałe wejścia widać przy osobie: „Studio OS”, „Klienci”.')
  if(/\bkto\b.*\b(przychodzi|przyjdzie|jest zapisan|bedzie|jest na zajec)/.test(t))return pomoc(OSOBA_W_STUDIU+'Lista zapisanych i dzisiejsze wejścia są w „Studio OS”, „Recepcja”. Zapytaj mnie o zajęcia, a powiem, ile osób jest zapisanych.')
  return null
}
async function dzienStudia(t,daj){
  if(/\bmirror|\blustr/.test(t)){
    const s=await daj('stanowiska'),l=(s?.stanowiska??[]).filter(x=>/mirror|lustr/i.test(x.nazwa))
    return s?lok(l.length?'Smart Mirror na liście stanowisk: '+l.map(x=>x.nazwa).join(', ')+'.':'Na liście stanowisk nie ma Smart Mirror. Dodasz go w „Studio OS”, „Stanowiska”.'):null
  }
  if(!/\bco dzis w (studi|klub|silown)|\bco (mam|jest|bylo) .*\b(recepcj|do zrobienia)|\bile (mam |jest |mamy )?rezerwacj/.test(t))return null
  const rezerwacje=/rezerwacj/.test(t),s=rezerwacje?null:await daj('studio',{temat:'dzien'}),g=await daj('grafik'),l=g?g.zajecia.filter(z=>!g.dzis||z.data===g.dzis):[]
  const zajecia=l.length?'Zajęcia'+(g.dzis?' dziś':'')+': '+l.slice(0,6).map(z=>z.godzina+' '+z.nazwa+', zapisanych '+z.zapisanych+' z '+z.limit).join('; ')+'.':'Dziś nie ma zajęć w grafiku.'
  return s||g?lok((s?.fakty?.length?s.fakty.map(f=>(f.co?f.co+': ':'')+f.wartosc).join('. ')+'. ':'')+zajecia+(rezerwacje?' Rezerwacje stanowisk są w „Studio OS”, „Stanowiska”.':'')):null
}

// 13. Trener o całym zespole: odprawa, wiadomości i pytanie, czy ktoś jest w zespole. Dane jednej osoby zostają przy tej osobie.
async function trener(t,daj,oryginal){
  if(/\bbrief|\bodpraw|\bporann\w* (przeglad|raport|podsumow)/.test(t)){
    const o=odprawa('trener',{'poranny-przeglad':await daj('poranny-przeglad'),'zalegle-odpowiedzi':await daj('zalegle-odpowiedzi')},{godzina:12})
    return o?lok(o.czesci.map(c=>c.tekst).join(' ')):null
  }
  if(/\bnieprzeczytan|\bnow\w* (wiadomosc|rozmow)/.test(t)){
    const z=await daj('zalegle-odpowiedzi')
    return z?lok(z.osoby.length?'Nieprzeczytane wiadomości: '+z.osoby.map(a=>a.nazwa+' ('+a.nowe+')').join(', ')+'.':'Nie masz nieprzeczytanych wiadomości od zawodników.'):null
  }
  const imie=/\bu mnie\b|\bw moim zespole\b|\bmoim zawodnikiem\b/.test(t)&&oryginal.split(/\s+/).slice(1).map(s=>s.replace(/[^\p{L}-]/gu,'')).find(s=>/^\p{Lu}\p{Ll}/u.test(s))
  if(imie){
    const z=await daj('zespol'),r=rdzen(plaski(imie)),x=z?.osoby.filter(a=>plaski(a.nazwa).split(/[^a-z0-9]+/).some(n=>n.startsWith(r)))
    return z?lok(x.length?'Tak, w Twoim zespole: '+x.map(a=>a.nazwa).join(', ')+'.':'W Twoim zespole nie widzę takiej osoby.'):null
  }
  return null
}

// 14. Wynik z World. Liczby są z zapisu gry, a zdanie za każdym razem mówi, że to nie trening. Wcześniej padała tu propozycja na dziś.
async function wWorld(t,daj){
  if(!/\b(world\w*|wirtualn\w*|swietlik\w*|symulator\w*)\b/.test(t)||!/\b(posz\w*|wysz\w*|wynik\w*|punkt\w*|przebieg\w*|pobieg\w*|nabieg\w*|zrobil\w*|ostatni\w*|bylo|metrow|kilometrow)\b/.test(t))return null
  const w=await daj('world')
  if(!w)return null
  const l=w.wyniki,o=l.at(-1)
  if(!o)return lok('W World nie masz jeszcze zapisanego wyniku. Pojawi się po pierwszym ukończonym odcinku.')
  return lok('Ostatni odcinek w World: '+o.metry+' m wirtualnie i '+ile(o.punkty,'punkt','punkty','punktów')+'.'+(l.length>1?' Ostatnie '+ile(l.length,'odcinek','odcinki','odcinków')+' to razem '+km(l.reduce((n,x)=>n+x.metry,0))+'.':'')+
    ' To wynik z gry: nie wchodzi do dziennika, celu tygodnia ani rekordów.')
}

// 15. Jeden trening z dziennika (trening.mjs): rozbiór, porównanie, odczucie. Stoi przed regułami planu, bo „rytmy z piątku” to nie plan na piątek.
async function trening(t,daj){
  const slowa=daj.slowa??t,w=await oTreningu(t,slowa,daj)
  return w?{...w,zrodlo:'lokalna'}:await poCo(slowa,daj)
}

// 16. „Ile zostało do celu?”: odejmowanie należy do Wiesława, a nie do pytającego.
async function doCelu(t,daj){
  if(!/\bile\b.*\b(zostal\w*|brakuj\w*|brak|jeszcze)\b/.test(t)||!/\bcel\w*|\btygodni/.test(t)||/\bdni\b|\bstart|\bzawod|\bkalori|\bkcal|\bposil|\bplan|\btrening/.test(t))return null
  const c=(await daj('cel-tygodnia'))?.metry,r=await daj('ostatnie-treningi')
  if(!r)return null
  const m=r.bieg?.metry??0
  if(!c)return lok('Celu tygodnia nie masz ustawionego. W tym tygodniu masz '+km(m)+'. Cel ustalisz na ekranie „Mój tydzień”.')
  if(m>=c)return lok('Cel tygodnia jest już zrobiony: '+km(m)+' z '+km(c)+'.')
  const p=await daj('plan-tygodnia'),zostalo=(p?.jednostki??[]).filter(j=>j.data>=p.dzis&&j.stan==='zaplanowany'&&j.metry>0).reduce((n,j)=>n+j.metry,0)
  return lok('Do celu tygodnia zostało '+km(c-m)+': masz '+km(m)+' z '+km(c)+'.'+(zostalo?' W planie do niedzieli stoi jeszcze '+km(zostalo)+'.':p?' W planie do niedzieli nie ma już biegu.':''))
}

const ZAWODNIK=[ktoWidzi,pierwszyDzien,ostatniBieg,poTreningu,(t,daj)=>tempoDnia(t,daj),mojKarnet,async(t,daj)=>{const x=await tempoWpisu(t,daj,{nazwana:true});return x?lok(x):null},trening,doCelu,(t,daj)=>wWorld(daj.slowa??t,daj),(t,daj)=>/\b(ctl|atl|tsb)\b/.test(daj.slowa??'')?forma(daj.slowa,daj):null,(t,daj)=>szczegol(daj.slowa??t,daj),rachunek,start,odcinkiWPlanie,dzienWPlanie,miesiacWPlanie,rekord,sumaOd,ostatni,dzienMiniony,miesiac,forma,jedzenie,wiadomosci,async(t,daj)=>{const x=await tempoWpisu(t,daj);return x?lok(x):null}]
// Zwraca gotowy wynik silnika albo null. T: zdanie kanoniczne, oryginal: słowa człowieka (tylko dla nazw własnych).
export function pomocnik(T,{osobowosc,model=false}){
  const t=plaski(T),p=POMOC.find(([wzor,kto])=>kto.includes(osobowosc)&&wzor.test(t))
  return p?pomoc(p[2]({model},osobowosc)):null
}
export async function wprost(T,oryginal,daj,{osobowosc,model=false,prywatnie=false}){
  const slowa=plaski(oryginal).trim().replace(/[.!?]+$/,'').replace(/^(hej|ej|czesc)[ ,]+/,'')
  if(prywatnie&&osobowosc==='asystent'){
    // Nie ufamy liczbom z pytania. Do odpowiedzi trafia tylko zgodny wpis
    // z autoryzowanego dziennika. Przy dwóch pasujących wynikach nie zgadujemy.
    const wybrany=/^podsumuj bieg z (20\d\d-\d\d-\d\d) \((\d{1,8}) m, (\d{1,6}) s\)$/.exec(slowa)
    if(wybrany){
      const [,dzien,m,s]=wybrany
      const w=await daj('ostatnie-treningi')
      if(!w)return pomoc('Nie mam teraz dostępu do Twojego dziennika.')
      const pasuja=w.treningi.filter(x=>x.grupa==='bieg'&&x.dzien===dzien&&x.metry===Number(m)&&x.czas===Number(s))
      return {...(pasuja.length===1?lok('Bieg z '+dzien+': '+opisWpisu(pasuja[0]).replace(km(Number(m)),(Number(m)/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km')+'.'):pomoc('Nie mogę jednoznacznie wskazać tego biegu w ostatnich dziesięciu wpisach. Sprawdź dziennik.')),ulotna:true}
    }
    if(/^(ile (kilometrow|km) (mial|ma) ostatni bieg|ostatni bieg (ile km|ile kilometrow))$/.test(slowa)){
      const w=await daj('ostatnie-treningi'),b=w?.treningi.find(x=>x.grupa==='bieg')
      if(w)return lok(b?'Ostatni bieg: '+b.dzien+', '+opisWpisu(b)+'.':'Nie ma biegu w ostatnich dziesięciu wpisach.')
    }
    const imie=/^(jak mam na imie|jak sie nazywam|pamietasz moje imie|wiesz,? jak mi na imie|kim (ja )?jestem)$/.test(slowa)
    if(imie||/^(kto jest moim trenerem|kto mnie trenuje|jak sie nazywa moj trener|kto uklada mi plan|mam (jakiegos )?trenera)$/.test(slowa)){
      const ja=await daj('moj-profil')
      const tresc=!ja?'Nie mogę teraz odczytać Twojego profilu.':imie?
        (ja.nazwa?'W Twoim profilu widzę nazwę „'+ja.nazwa+'”.':'Twój profil nie ma nazwy.'):
        ja.maTrenera?'Masz przypisanego trenera. Nie widzę jego nazwiska w profilu. W Wiadomościach możesz do niego napisać.':'Nie widzę trenera przypisanego do tego profilu.'
      return {tresc,zrodlo:ja?'lokalna':'brak',ulotna:true}
    }
    if(/^(pokaz( mi)?( moj)? plan|moj plan|nie zmieniaj planu,? tylko pokaz)$/.test(slowa)){
      const p=await daj('plan-tygodnia')
      if(p?.do)return lok(planTygodnia(p,p.dzis,'Do '+p.do+' w planie','Do '+p.do+' nie masz już zaplanowanych treningów.'))
    }
    if(/^(ile (dni )?(zostalo|jeszcze) do|kiedy( mam)?) (polmaraton|maraton)(u)?$/.test(slowa)){
      const s=await daj('starty'),m=slowa.includes('polmaraton')?21097.5:42195
      if(s){
        const x=s.starty.filter(x=>x.dzien>=s.dzis&&Math.abs(x.metry-m)<m*.03).sort((a,b)=>a.dzien.localeCompare(b.dzien))[0]
        if(!x)return lok('Nie widzę zaplanowanego startu na tym dystansie.')
        const ile=dni(s.dzis,x.dzien)
        return lok(x.nazwa+' · '+x.dzien+' · '+(ile===0?'dzisiaj':ile===1?'jutro':'za '+ile+' dni')+'.')
      }
    }
  }
  if(prywatnie&&/^(pokaz (swoja )?pamiec o mnie|jak (wyczyscic|usunac) (zapamietane )?preferencje)$/.test(slowa))
    return pomoc('Otwórz „Co Wiesław pamięta” pod rozmową. Tam sprawdzisz preferencje i możesz usunąć jedną lub wszystkie. Niczego teraz nie kasuję.')
  if(prywatnie&&/^(dlaczego nie odpowiadasz glosem|czemu nic nie mowisz|gdzie wlaczyc glos|nie slysze cie|czemu milczysz)$/.test(slowa))
    return pomoc('W tym oknie odpowiadam tekstem. Nie mam tu dostępu do mikrofonu ani odczytu głosowego. Możesz dalej pisać w polu pytania.')
  const t=plaski(T),p=pomocnik(T,{osobowosc,model})
  if(p)return p
  if(daj.negocjacja&&osobowosc==='asystent')return daj.negocjacja
  if(daj.okres&&!daj.okres.zReguly&&osobowosc==='asystent'){
    const tresc=await odpowiedzOOkresie(daj,daj.okres)
    if(tresc)return lok(tresc,{okres:daj.okres})
  }
  const kiedy=kalendarzowe(t,daj)
  if(kiedy)return pomoc(kiedy)
  const ruch=osobowosc==='recepcjonista'?null:cwiczenie(t)
  if(ruch)return pomoc(ruch+' Szczegóły ustala trener.')
  const g=granica(t,osobowosc)
  if(g){
    // „Skąd to wiesz?”: gdy wiadomo, co silnik przeczytał do poprzedniej odpowiedzi, mówi dokładnie o tym, a nie o wszystkim, co umie czytać.
    const z=g.odczyty?nazwyZrodel(daj.odczyty??[]):[]
    return {...pomoc((z.length?'Z Twoich danych w One. Przed chwilą czytałem: '+z.join(', ')+'. To te same liczby, które widzisz na ekranach. Czego tam nie ma, tego nie dopowiadam.':g.tresc)+(g.watek?zdanieWatku(daj.watek):'')),...(g.zdrowie?{zdrowie:true}:{})}
  }
  if(osobowosc==='recepcjonista')return klient(t)??await dzienStudia(t,daj)
  if(osobowosc==='trener')return await trener(t,daj,oryginal)
  if(osobowosc!=='asystent')return null
  for(const regula of ZAWODNIK){
    daj.od?.()
    const w=await regula(t,daj,oryginal)
    if(w)return w
  }
  return null
}
