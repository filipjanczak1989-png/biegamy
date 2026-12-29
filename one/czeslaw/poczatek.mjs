// Pierwsze minuty rozmowy: pytania, od których zaczyna każdy. „W jakim tempie mam dziś biec?”, „Która godzina?”, „Gdzie są moje odznaki?”.
// Pierwsza część odpowiada z danych i pyta ją wprost.mjs. Druga wchodzi na samym końcu, gdy żadna reguła nie ma odpowiedzi:
// zamiast „Tego nie wiem z danych” człowiek dowiaduje się, na którym ekranie to jest.
import {km,czas,naDzien,przesun,poNiedzieli,tydzienZ,wDniu,dzienPytania} from './lokalne.mjs'
import {opisWpisu} from './tempo.mjs'

const lok=tresc=>({tresc,zrodlo:'lokalna'}),slowa=t=>t.match(/[a-z0-9]+/g)??[]
const wszystkie=(s,zbior)=>s.length>0&&s.every(x=>zbior.has(x))
const DNI=['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota'],MIESIACE=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia']
export const slownie=d=>+d.slice(8)+' '+MIESIACE[+d.slice(5,7)-1]

// Kalendarz i zegar serwera. Liczy się tylko zdanie zbudowane w całości z tych słów: „Jaki dziś dzień mam w planie?” to pytanie o plan.
const WSTEP='a no hej to i powiedz mi prosze wiesz czy sprawdz'
const DATA=new Set((WSTEP+' jaka jaki jest mamy dzis dzisiaj dzien data tygodnia teraz ktory ktorego').split(' ')),ZEGAR=new Set((WSTEP+' ktora jaka jest mamy godzina teraz').split(' '))
export function kalendarzowe(t,{dzis,teraz}){
  const s=slowa(t)
  if(wszystkie(s,DATA)&&(s.includes('data')||s.some(x=>x.startsWith('dzis'))&&s.some(x=>x==='dzien'||x.startsWith('ktor'))))return 'Dziś jest '+DNI[new Date(dzis+'T12:00:00Z').getUTCDay()]+', '+slownie(dzis)+'.'
  if(teraz!==undefined&&wszystkie(s,ZEGAR)&&(s.includes('godzina')||s.includes('ktora')&&s.length>1))return 'Jest '+new Date(teraz).toLocaleTimeString('pl-PL',{timeZone:'Europe/Warsaw',hour:'numeric',minute:'2-digit'})+' czasu polskiego.'
  return null
}

// Ćwiczenia biegowe, których nie ma wśród rodzajów treningu. Opis ruchu i sensu, bez liczby powtórzeń: tę ustala trener.
const CWICZENIA=[
  [/\bskip(?:y|ow|ami|ach|u)?\b/,'Skipy to ćwiczenia techniki: szybkie kroki w miejscu albo z małym posuwem, z kolanem w górę (skip A) albo z piętą do pośladka (skip C). Uczą odbicia i ustawienia stopy, a przed startem budzą nogi. Mają być krótkie i lekkie, bez zadyszki.'],
  [/\bwieloskok\w*/,'Wieloskoki to długie, sprężyste skoki z nogi na nogę. Budują siłę odbicia i mocno obciążają łydki oraz ścięgna, więc nie robi się ich tuż przed startem ani na zmęczonych nogach.'],
  [/\bwymach\w*|\bkrazeni\w*/,'Wymachy i krążenia przygotowują stawy do ruchu przed szybszym biegiem. Rób je płynnie i w wygodnym zakresie, bez szarpania.']
]
export const cwiczenie=t=>/\bpo co\b|\bco to (?:jest|sa)\b|\bczym sa\b|\bco (?:mi )?daj|\bna czym polega|\bjak (?:sie )?(?:robi|robic|zrobic|wykonac)|\bdlaczego\b|\bczemu\b/.test(t)?CWICZENIA.find(([w])=>w.test(t))?.[1]??null:null

// Tempo na dany dzień. Gdy plan go nie podaje, Wiesław mówi to wprost: samo „8 km” nie odpowiada na pytanie „jak szybko?”.
const O_TEMPO=/\b(?:jakim temp(?:em|ie)|jakie temp[oa]|jak szybko|po ile|za ile minut|ile minut na kilometr)\b/,KIEDY=/\b(?:dzis\w*|jutr\w*|pojutrz\w*|bieg|biec|biegac|biegne|pobiec|trening\w*|kilometr|poniedzial\w*|wtor\w*|srod\w*|czwart\w*|piat(?:ek|ku)|sobot\w*|niedziel\w*)\b/
const INNE_TEMPO=/\d|\b(?:ostatni\w*|wczoraj\w*|przedwczoraj|byl[aoy]?|mial\w*|biegl\w*|biegal\w*|pobieg\w*|przebieg\w*|sredni\w*|start\w*|zawod\w*|marat\w*|polmarat\w*|dych\w*|cel\w*|odcin\w*|powtorz\w*|interwal\w*|rytm\w*|podbieg\w*|fartlek\w*|progres\w*|ciagl\w*|dlug\w*|spokojn\w*|regenerac\w*|wroc\w*|form\w*|kosztuj\w*)\b/
const LEKKIE=new Set(['Spokojny bieg','Długi bieg','Regeneracja'])
// trener: pytanie trenera o jednego zawodnika, więc zdania nie są do osoby, która biegnie.
export async function tempoDnia(t,daj,trener=false){
  if(!O_TEMPO.test(t)||!KIEDY.test(t)||INNE_TEMPO.test(t))return null
  const p=await daj('plan-tygodnia')
  if(!p?.jednostki)return null
  const k={'plan-tygodnia':p,...(poNiedzieli(t,p)?{'plan-dalej':await daj('plan-dalej')}:{})},[d,kiedy]=dzienPytania(p,t)??[p.dzis,'Dziś'],tydzien=tydzienZ(k,d)
  if(!tydzien)return null
  const w=wDniu(tydzien,d,kiedy),tresc=(typeof w==='string'?w:w.tresc).replace(' nie masz treningu w planie.',trener?' nie ma treningu w planie.':' nie masz treningu w planie.'),l=naDzien(tydzien,d).filter(j=>j.stan!=='wykonany')
  if(!l.length||l.some(j=>(j.odcinki??[]).some(o=>o.tempo)))return lok(tresc)
  if(!l.every(j=>LEKKIE.has(j.typ)))return lok(tresc+' Tempa plan nie podaje. '+(trener?'Dopiszesz je w edytorze planu.':'Zanim wyjdziesz, ustal je z trenerem.'))
  const ts=(await daj('forma'))?.profil?.tempoSpokojne
  return lok((tresc+' Tempa plan nie podaje. '+(trener?'':'Biegnij tak, żeby dało się rozmawiać pełnymi zdaniami. ')+(ts?(trener?'Spokojne':'Twoje spokojne')+' biegi z ostatnich tygodni wychodzą średnio po '+czas(ts.tempo)+'/km'+({ruch:' w ruchu',calosc:' razem z postojami'}[ts.podstawa]??'')+'.':'')).trim())
}

// „Kiedy ostatnio biegałam?” pyta o bieg. Ostatnim wpisem w dzienniku bywa rozciąganie.
export async function ostatniBieg(t,daj){
  if(!/\bkiedy\b.*\b(?:ostatnio|ostatni raz)\b.*\b(?:bieg|pobieg)|\bkiedy\b.*\bostatni bieg\b/.test(t))return null
  const l=(await daj('ostatnie-treningi'))?.treningi,b=Array.isArray(l)?l.find(x=>x.grupa==='bieg'):null
  return !Array.isArray(l)?null:lok(b?'Ostatni bieg: '+b.dzien+', '+opisWpisu(b)+'.':l.length?'W ostatnich wpisach dziennika nie ma biegu.':'W dzienniku nie ma jeszcze żadnego treningu.')
}

// Pierwszy dzień: „jestem nowa”, „od czego zacząć?”, „nie mam planu”. Odpowiedź zależy od tego, czy plan już jest.
const NOWA_OSOBA=/\b(?:od czego|jak) (?:mam |moge |najlepiej )?zacz(?:ac|ynac)\b(?! (?:biega|trenowa))|\bjestem (?:tu |tutaj )?(?:now[ya]|pierwszy raz)\b|\bpierwszy raz (?:tu|tutaj|w one)\b/
const BEZ_PLANU=/^(?:(?:a|no|hej|ale) )*(?:nie mam (?:jeszcze |zadnego )?planu|chce (?:miec |jakis |nowy )?plan|(?:dlaczego|czemu) nie mam planu|skad (?:wziac|mam wziac) plan|jak dostac plan)\W*$/
export async function pierwszyDzien(t,daj){
  const nowa=NOWA_OSOBA.test(t)
  if(!nowa&&!BEZ_PLANU.test(t))return null
  const p=await daj('plan-tygodnia')
  if(!p?.jednostki)return null
  const j=[...p.jednostki,...((await daj('plan-dalej'))?.jednostki??[])].filter(j=>j.data>=p.dzis&&!['odpoczynek','wykonany','niewykonany'].includes(j.stan)).sort((a,b)=>a.data<b.data?-1:1)[0]
  const plan=j?'Najbliższy trening w planie: '+(j.data===p.dzis?'dziś':j.data===przesun(p.dzis,1)?'jutro':slownie(j.data))+', '+j.typ+(j.metry?' '+km(j.metry):j.minuty?' '+j.minuty+' min':'')+'.':'W planie nic jeszcze nie ma. Ułoży go trener albo Ty, w „Generator planu”. Pojedynczy trening przygotuję ja, na przykład: „Dodaj spokojny bieg 5 km jutro”.'
  return lok(nowa?'Zacznijmy od planu. '+plan+' Zegarek połączysz w „Moje konto”, „Zegarek”, a bieg bez zegarka wpiszesz w „Dziennik treningów”.':plan)
}

// „Przebiegłam dziś 5 km” to wiadomość, a nie pytanie o plan. Jeśli bieg już jest w dzienniku, Wiesław go zna. Jeśli nie, wpisuje go osoba.
const PO_TRENINGU=/^(?:(?:juz|wlasnie|dzis|dzisiaj|hej|a|no|to|wiec|ja) )*(?:(?:przebiegl|pobiegl|zrobil|skonczyl|zakonczyl)(?:am|em)|(?:jestem )?(?:juz )?po(?= (?:trening|bieg))|wroc?il(?:am|em) z)\b[^?]*$/,CO_ZROBIONE=/\b(?:trening\w*|bieg\w*|biegac|biegani\w*|km|kilometr\w*|interwal\w*|rytm\w*|dych\w*|piatke|rozbiegani\w*|wybiegani\w*)\b/
export async function poTreningu(t,daj,oryginal=''){
  if(/\?/.test(oryginal)||!PO_TRENINGU.test(t)||!CO_ZROBIONE.test(t)||/\b(?:wczoraj|przedwczoraj|poniedzial\w*|wtor\w*|srod\w*|czwart\w*|piatek|sobot\w*|niedziel\w*|tydz\w*|tygod\w*|miesi\w*|rok\w*|nie|za|przerw\w*|kontuzj\w*|chorob\w*|operacj\w*|world|stycz\w*|lut\w*|marc\w*|kwiet\w*|maj\w*|czerw\w*|lip\w*|sierp\w*|wrzes\w*|pazdz\w*|listop\w*|grud\w*)\b/.test(t))return null
  const l=(await daj('ostatnie-treningi'))?.treningi
  if(!Array.isArray(l))return null
  const dzis=l.find(x=>x.dzien===daj.dzis)
  return lok(dzis?'Dobra robota. Mam to już w dzienniku: '+opisWpisu(dzis)+'. Zapytaj „Jak mi poszło?”, a porównam to z planem.':'Dobra robota. W dzienniku jeszcze tego nie widzę: wpisz trening w „Dziennik treningów” albo pobierz go z zegarka. Za Ciebie niczego nie zapisuję.')
}

// Własny karnet: te same dane, które osoba widzi w „Moje studio”. Klub bez Studio OS i osoba spoza klubu nic tu nie dostają.
export async function mojKarnet(t,daj){
  if(!/\b(?:karnet|abonament)\w*|\bwejs(?:c|cia|cie)\b/.test(t)||!/\b(?:moj\w*|mam|mi|zostal\w*|konczy|wazny|jaki)\b/.test(t)||/\b(?:kosztuj\w*|cen\w*|drog\w*|kup\w*|sprzeda\w*|przedluz\w*|zawies\w*|jakie)\b/.test(t))return null
  const w=await daj('studio',{temat:'mojKarnet'})
  return w?.fakty?.length?lok(w.fakty.map(f=>(f.co?f.co+': ':'')+f.wartosc+'.').join(' ')):null
}

// Ekrany. Nazwa stoi dokładnie tak jak w menu (panel.mjs) i pilnuje tego próba.
export const EKRANY=Object.freeze([
  [/\bodznak/,'Odznaki','Odznaki zobaczysz w menu, w „Odznaki”.'],
  [/\bwyzwan/,'Wyzwania','Wyzwania są w menu, w „Wyzwania”.'],
  [/\bpojedyn/,'Pojedynki','Pojedynki są w menu, w „Pojedynki”.'],
  [/\bprzepis|\bjadlospis|\bobiad|\bkolacj|\bsniadan/,'Jedzenie','Przepisy i jadłospis znajdziesz w menu, w „Jedzenie”.'],
  [/\bznajom|\bprzyjaci|\bspolecznosc/,'Społeczność','Ludzi z BiegaMy znajdziesz w menu, w „Społeczność”.'],
  [/\bpowiadomien/,'Powiadomienia','Powiadomienia są w menu, w „Powiadomienia”.'],
  [/\bgenerator|\b(?:ulozyc|stworzyc|zrobic|napisac)\b.*\bplan\b/,'Generator planu','Własny plan ułożysz krok po kroku w menu, w „Generator planu”.'],
  [/\bporownywar/,'Porównywarka','Znajdziesz ją w menu, pod nazwą „Porównywarka”.'],
  [/\bmiast\w* dobra\b/,'Miasto Dobra','Miasto Dobra otworzysz z menu, w „Miasto Dobra”.'],
  [/\bprofil/,'Profil','Swój profil otworzysz w menu, w „Profil”.'],
  [/\bcwiczen|\bsilown|\bsil[aey]\b/,'Siła','Ćwiczenia i plan siłowy są w menu, w „Siła”.'],
  [/\bcel(?:e|ow|ami)\b/,'Cele','Cele ustawisz w menu, w „Cele”.'],
  [/\bkalendarz/,'Kalendarz','Cały plan widać w menu, w „Kalendarz”.'],
  [/\bdziennik/,'Dziennik treningów','Wszystkie wpisy są w menu, w „Dziennik treningów”.']
])
const SZUKA=/\b(?:gdzie|pokaz\w*|otworz\w*|znajd\w*|znalezc|zobaczyc|wejsc|jak|jakie|ile|mam|co na|moje)\b/
export function gdzieJest(t){
  return SZUKA.test(t)&&slowa(t).length<=8?EKRANY.find(([w])=>w.test(t))?.[2]??null:null
}
