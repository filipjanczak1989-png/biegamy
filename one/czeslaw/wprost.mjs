// Pytania wprost. Krótka lista pytań, na które odpowiedź jest jedna, a reguły tematyczne łapały je za pojedyncze słowo i odpowiadały
// o czym innym (niezależny odbiór 11ab4418: ustalenia GC-04, GC-05 i GC-06 oraz 22 odpowiedzi „nie na temat” w egzaminie 150 pytań).
// Silnik sprawdza tę listę przed działaniami i przed analizą. Reguła, która nie ma danych, zwraca null i pytanie idzie dalej, jak dotąd.
// Liczby pochodzą z tych samych odczytów co reszta rozmowy. Tutaj powstaje tylko wybór: o co dokładnie zapytał człowiek.
import {km,czas,dni,naDzien,opisWpisu,poNiedzieli,przesun,tydzienZ,wDniu,dzienPytania,dataSlowami,plaski} from './lokalne.mjs'
import {dzienZTekstu} from './jezyk.mjs'
import {formaOpis} from './sport.mjs'

const lok=(tresc,wiecej={})=>({tresc,zrodlo:'lokalna',...wiecej}),pomoc=tresc=>({tresc,zrodlo:'brak'})
const ile=(n,a,b,c)=>n+' '+(n===1?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c)
const lp=n=>String(n).replace('.',','),biegow=n=>ile(n,'bieg','biegi','biegów')
const W_DNIU=['W niedzielę','W poniedziałek','We wtorek','W środę','W czwartek','W piątek','W sobotę'],dzienTyg=d=>new Date(d+'T12:00:00Z').getUTCDay()
const DZIEN_TYG='poniedzial|wtor|srod|czwart|piat|sobot|niedziel'

// 1. Pomoc: prywatność i to, gdzie co jest. Zdania są stałe, bo opisują zachowanie One, a nie dane osoby.
// model: czy ten serwer ma podłączony model językowy. Bez niego żadne dane nie opuszczają serwera.
const ZGODY='„Moje konto”, „Zgody”'
const POMOC=[
  [/\b(usun|usuwa|skasow|kasow|wyczysc|wyczysz|wymaz)\w*\b.*\b(histori\w* (naszej |tej |moich )?rozmow|rozmow\w*|czat\w*)/,['asystent','trener'],()=>'Historię rozmowy usuniesz przyciskiem „Usuń tę rozmowę” pod oknem rozmowy. Znika od razu i w całości. Zatwierdzone preferencje usuwasz osobno, w „Co Wiesław pamięta”. Bez usuwania rozmowa i tak znika po 30 dniach.'],
  [/\b(jak dlugo|ile (dni|czasu)|kiedy zapom)\w*\b.*\b(pamieta|trzyma|przechow|rozmow)/,['asystent','trener'],()=>'Rozmowę pamiętam 30 dni, a potem znika sama. O czym teraz rozmawiamy, wiem przez pół godziny ciszy. Rozmów o zdrowiu i o trudnych chwilach nie zapisuję wcale.'],
  [/\b(wylacz|wylaczyc|wylaczam|zablokuj)\w*\b.*\bpamiec|\bnie (chce|chcialbym|chcialabym),? ?(zebys|abys) (pamieta|zapamieta|zapisyw)/,['asystent','trener'],(_,rola)=>'Osobnego wyłącznika pamięci nie ma. Rozmowę skasujesz przyciskiem „Usuń tę rozmowę”'+(rola==='asystent'?', a preferencje w „Co Wiesław pamięta”. Nową preferencję zapisuję tylko na Twoje polecenie albo po Twoim zatwierdzeniu.':'. Rozmów o konkretnych zawodnikach nie zapisuję.')],
  [/\b(wycof|cofn|odwola)\w*\b.*\bzgod|\bzgod\w*\b.*\b(wycof|cofn|odwola)/,['asystent'],()=>'Zgodę cofniesz w '+ZGODY+', osobno dla każdego zakresu. Dostęp znika od razu, a Twoja historia zostaje u Ciebie. Ponowna zgoda nie odsłania starych danych.'],
  [/\b(dane|treningi|rozmow\w*|informacj\w*)\b.*\b(ai|sztuczn\w* inteligencj\w*|chatgpt|model\w*|chmur\w*)\b|\b(korzystasz|uzywasz|jestes)\b.*\b(ai|sztuczn\w* inteligencj\w*|chatgpt|model\w*)\b/,['asystent','trener','recepcjonista'],({model},rola)=>model
    ?'Odpowiadam z reguł na tym serwerze. Do modelu językowego pytanie trafia tylko wtedy, gdy zgodzisz się na to osobno, i wtedy odpowiedź ma podpis, że napisał ją model. Zgodę cofniesz w '+ZGODY+'.'
    :'Nie. Odpowiadam z reguł na tym serwerze i nie wysyłam '+(rola==='asystent'?'Twoich danych':'danych')+' do żadnego zewnętrznego modelu. Gdyby to się miało zmienić, One zapyta najpierw o osobną zgodę.'],
  [/\b(zmien|przesun|przestaw|skasow|usun)\w*\b.*\bbez (mojej |mojego )?(pytania|zgody|wiedzy|potwierdzen)|\bsam\w* (zmieni|przesuni|przestawi)\w*\b.*\b(plan|trening)/,['asystent','trener'],()=>'Nie. Mogę tylko przygotować propozycję. Nic się nie zmieni, dopóki jej nie zatwierdzisz, a niezatwierdzona wygasa po dobie.'],
  [/\b(jak|gdzie)\b.*\b(wysla|wysyla|napisa|odpisa|skontaktow)\w*\b.*\btrener|^\W*(napisz|wyslij)\b.*\btrener/,['asystent'],()=>'Do trenera piszesz w „Wiadomości”. Uwagę do konkretnego treningu dopiszesz pod wpisem w „Dziennik treningów”. Za Ciebie niczego nie wyślę.'],
  [/\bkto (jest|to) (moim|moj) trener|\bjak (sie )?nazywa (sie )?moj trener/,['asystent'],()=>'Nazwiska trenera nie mam w danych tej rozmowy. Kto ma dostęp do Twojego planu i do czego, sprawdzisz w '+ZGODY+'.'],
  [/\bvo2 ?max\b/,['asystent'],()=>'One nie szacuje VO2max. Zamiast tego liczy formę, zmęczenie i świeżość z Twoich treningów oraz prognozy z prawdziwych wyników.']
]

// 2. Kto widzi moje dane. Stan zgód podaje serwer, Wiesław go nie zgaduje.
const ZAKRESY=[[/\btetn/,'pomiary','Tętno'],[/\b(odczu|samopoczuc)/,'samopoczucie','Odczucia po treningu'],[/\b(jedzeni|posil|diet|kalori|zywieni)/,'posilki','Posiłki'],[/\b(sen|snu|hrv|regenerac)/,'sen','Sen, HRV i regenerację'],[/\b(bol|bolu|dyskomfort|kontuzj)/,'dolegliwosci','Zapisy o bólu']]
async function ktoWidzi(t,daj){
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
  const oCelu=/\b(cel|celu|celuje|celuj\w*|na ile|jaki czas|w jakim czasie|ile (chce|mam) pobiec)\b/.test(t),kiedy=/\bkiedy\b|\bktorego\b|\bile (dni|zostalo|tygodni)\b|\bza ile\b|\bjaka data\b/.test(t)
  // Nazwa własna po słowie „Bieg”, „Maraton” i podobnych: start, którego w danych może nie być.
  const nazwany=/(^|\s)(Bieg|Półmaraton|Maraton|Cross|Ultra|Dycha|Piątka|Parkrun|Memoriał|Puchar)\p{Ll}*\s+(\p{Lu}\p{Ll}+)/u.exec(oryginal)
  if(!oCelu&&!kiedy&&!/\bscigam|\bsciganie/.test(t))return null
  const s=await daj('starty')
  if(!s)return null
  const przed=s.starty.filter(x=>x.dzien>=s.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1),x=startZNazwy(przed,t)
  const opis=x=>x.nazwa+': '+x.dzien+', '+km(x.metry)+'. '+(x.dzien===s.dzis?'To dziś.':'Zostało '+ile(dni(s.dzis,x.dzien),'dzień','dni','dni')+'.')
  const cel=x=>x.cel?' Cel: '+czas(x.cel)+'.':''
  if(x)return lok(oCelu?x.cel?'Twój cel na '+x.nazwa+' ('+x.dzien+', '+km(x.metry)+') to '+czas(x.cel)+'.':opis(x)+' Celu czasowego nie masz zapisanego. Dopiszesz go w „Starty”.':opis(x)+cel(x))
  if(nazwany&&kiedy&&!/\btrening|\binterwal|\bspokojn|\bciagl/.test(t))return lok('Nie widzę takiego startu wśród Twoich zapisanych.'+(przed[0]?' Najbliższy: '+opis(przed[0]):' Dodasz go w „Starty”.'))
  if(!przed[0])return /\bscigam|\bstart|\bzawod(?!ni)/.test(t)?lok('Nie masz zapisanego startu przed sobą.'):null
  if(/\bscigam|\bsciganie/.test(t))return lok('Najbliższy start to '+opis(przed[0])+cel(przed[0]))
  if(oCelu&&/\b(zawod(?!ni)|start|wyscig)\w*|\bna (wiosne|jesien|lato|zime)\b|\bpobiec\b/.test(t))return lok(przed[0].cel?'Twój cel na '+przed[0].nazwa+' ('+przed[0].dzien+', '+km(przed[0].metry)+') to '+czas(przed[0].cel)+'.':opis(przed[0])+' Celu czasowego nie masz zapisanego. Dopiszesz go w „Starty”.')
  return null
}

// 4. Odcinki, które dopiero są w planie (GC-05). Reguła o interwałach czyta wykonane serie z zegarka i o przyszłości nic nie wie.
// Prośba o zmianę planu należy do działań (dzialania.mjs), nawet gdy pada w niej nazwa treningu i dzień.
const ZMIANA=/\b(dodaj|dorzuc|przesun|przeloz|przestaw|przenies|zaplanuj|wpisz|ustaw|zapisz|zamien|zmien|usun|odwolaj|skroc|wydluz|zrob mi|zarezerwuj)\w*/
const SERIE=[[/interwal/,'Interwały'],[/\brytm/,'Rytmy'],[/podbieg/,'Podbiegi']]
async function odcinkiWPlanie(t,daj){
  if(!/interwal|odcin|powtorz|\bseri|\brytm|podbieg/.test(t)||!new RegExp('\\bjutr|pojutrz|\\bdzis|'+DZIEN_TYG+'|\\b\\d{1,2}\\.? \\w+(nia|ca|a|ego)\\b').test(t))return null
  if(ZMIANA.test(t)||/\b(poszl|wyszl|wypad|zrobi(l|on)|pobieg|wykona|bylo?|byly|mial|wczoraj|ostatni|poprzedni|minion|zeszl|jak)\w*/.test(t.replace(/\bjak(ie|i|a)\b/g,'')))return null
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

// 5. Dzień, który już był: „jak długo biegłam we wtorek”, „ile wczoraj”. Z dziennika, a nie z planu.
async function dzienMiniony(t,daj){
  if(!/\bile\b|\bjak (dlugo|daleko|szybko)\b|\bdystans|\btempo\b|\btempie\b|\bbylo\b|\bbieg(l|al)|\btrenowal/.test(t)||/\bplan|interwal|odcin|powtorz|\bseri|jedz|jadl|kalori|bialk|\bsen\b|\bspal|\btrener|\bod (poniedz|wtor|srod|czwart|piat|sobot|niedz)/.test(t))return null
  const x=dzienZTekstu(t,daj.dzis)
  if(!x||x.slowo==='dziś')return null
  const l=(await daj('ostatnie-treningi'))?.treningi
  if(!Array.isArray(l))return null
  const kiedy=x.slowo==='wczoraj'?'Wczoraj':x.slowo==='przedwczoraj'?'Przedwczoraj':W_DNIU[dzienTyg(x.dzien)]+' ('+x.dzien+')',w=l.filter(y=>y.dzien===x.dzien)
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
  const teraz=dzienTyg(daj.dzis),nr=['niedziel','poniedzial','wtor','srod','czwart','piat','sobot'].findIndex(r=>new RegExp('^'+r).test(od[3]??'-'))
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
  if(nr<0&&!slowem||!O_SUME.test(t)&&!/\bjak (wyglada|idzie|tam)/.test(t)||/\bod \d|\b\d{1,2}\.? (stycz|lut|mar|kwie|maj|czerw|lip|sierp|wrze|pazdz|listop|grud)|plan|start|zawod|raport|podsum|porown|poprzedni|postep|lepiej|zeszl|ubiegl|temu|\bpunkt|\bod poczatku|jedz|kalori/.test(t))return null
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
  const oTrenera=/\btrener\w*\b.*\b(napisal|odpisal|skomentowal|odpowiedzial)\b.*\b(bieg|trening|wczoraj)/.test(t)
  if(!oDystans&&!oTetno&&!oRower&&!oTrenera)return null
  const l=(await daj('ostatnie-treningi'))?.treningi
  if(!Array.isArray(l))return null
  if(oRower){const r=l.find(x=>x.grupa==='rower');return lok(r?'Ostatnio na rowerze: '+r.dzien+', '+opisWpisu(r)+'.':l.length?'W ostatnich wpisach dziennika nie ma jazdy na rowerze.':'W dzienniku nie masz jeszcze żadnego treningu.')}
  const b=l.find(x=>x.grupa==='bieg')
  if(!b)return null
  if(oTrenera){const x=/wczoraj/.test(t)?l.find(y=>y.dzien===przesun(daj.dzis,-1)):b;return lok(x?'Pod treningiem z '+x.dzien+(x.odpowiedzi?' '+(x.odpowiedzi===1?'jest odpowiedź trenera':'są odpowiedzi trenera ('+x.odpowiedzi+')')+'. Przeczytasz ją w „Dziennik treningów”.':' nie ma jeszcze odpowiedzi trenera. Rozmowę z nim masz w „Wiadomości”.'):'Wczoraj nie masz wpisu w dzienniku.')}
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
  const obc=/\b(jak\w*|ile)\b.*\bobciazeni/.test(t)&&!/regenerac|miesi|czasie|bloki/.test(t)
  if(!obc&&!/\btsb\b|\bctl\b|\batl\b|\b(co mowi|jak\w*( mam| jest| tam)?|w jakiej jestem)( moja| teraz)? form(a|ie)\b(?! .*(start|zawod|maraton))|\bjestem w formie\b|\bjak\w*( tam| jest)? moje zmeczenie\b/.test(t)||/\bco to\b|\bco (oznacza|znaczy)/.test(t))return null
  const f=await daj('forma')
  if(!f)return null
  const tygodnie=f.tygodnie??[],ten=tygodnie.find(x=>x.trwa),pelne=tygodnie.filter(x=>!x.trwa),sygnal=(f.sygnaly??[]).find(s=>s.rodzaj==='zmęczenie wyraźnie nad formą')
  const tydzien=ten?'Ten tydzień: '+km(ten.metry??0)+', obciążenie '+(ten.punkty??0)+' pkt'+(pelne.length?', poprzedni: '+km(pelne.at(-1).metry??0)+' i '+(pelne.at(-1).punkty??0)+' pkt':'')+'.':''
  if(obc)return lok(tydzien+(sygnal?' One sygnalizuje zmęczenie wyraźnie nad formą.':f.forma?.dzis?' One nie sygnalizuje przeciążenia.':' '+(formaOpis(f.forma)??'')))
  const x=f.forma?.dzis
  if(x)return lok('Dziś forma (CTL) '+lp(x.ctl)+', zmęczenie (ATL) '+lp(x.atl)+', świeżość (TSB) '+lp(x.tsb)+'.'+(sygnal?' Zmęczenie jest wyraźnie nad formą.':'')+(tydzien?' '+tydzien:''))
  return formaOpis(f.forma)?lok(formaOpis(f.forma)+(tydzien?' '+tydzien:'')):null
}

// 10. Jedzenie: dziś z dziennika, plan z jadłospisu i ogólna zasada przed biegiem i po nim. Dziennik otwiera się tylko przy zgodzie osoby.
const O_POSILKU='To ogólna zasada, a nie Twój jadłospis. Dietę pod chorobę albo cel wagowy ustal z dietetykiem.'
async function jedzenie(t,daj){
  if(/\bco\b.*\b(zjesc|jesc|sniadani\w*|kolacj\w*|przekask\w*)\b/.test(t)&&/\b(przed|po)\b.*\b(bieg|trening|start|zawod|maraton|interwal)/.test(t))return pomoc(/\bpo\b.*\b(bieg|trening|start|zawod|maraton|interwal)/.test(t)&&!/\bprzed\b/.test(t)
    ?'Po mocnym albo długim treningu zjedz w ciągu godziny, dwóch zwykły posiłek: coś z węglowodanami, coś z białkiem i picie. Po lekkim biegu wystarczy kolejny posiłek o swojej porze. '+O_POSILKU
    :/\b(start|zawod|maraton)/.test(t)?'W dniu startu bez eksperymentów: to, co znasz z treningów, lekkie i z węglowodanami, mniej więcej trzy godziny przed biegiem. Nowości sprawdzaj na zwykłym treningu, nigdy na zawodach. '+O_POSILKU
    :'Większy posiłek zjedz dwie, trzy godziny przed biegiem, lekki i z węglowodanami. Tuż przed wystarczy coś małego. Przed krótkim, spokojnym biegiem nie trzeba nic dodatkowego. '+O_POSILKU)
  if(/\bnawodnien|\bile (wody|plynow|picia)\b|\bwypil/.test(t))return pomoc('Picia One nie zapisuje, więc nie wiem, ile dziś było. Najprościej pilnować pragnienia i pić także po treningu, a w upale więcej.')
  if(/\bjadlospi/.test(t)){
    const j=await daj('jadlospis')
    return j?lok(j.posilki.length?'Dziś w jadłospisie: '+j.posilki.map(x=>(x.pora?x.pora.toLowerCase()+': ':'')+x.nazwa+(x.zjedzony?' (zjedzone)':'')).join(', ')+'.':'Na dziś nie masz nic w jadłospisie. Ułożysz go w „Jedzenie”.',{zdrowie:true}):null
  }
  const pora=[['sniadani','Śniadanie'],['obiad','Obiad'],['kolacj','Kolacja'],['przekask','Przekąska']].find(([r])=>new RegExp('\\b'+r).test(t))?.[1]
  const oDniu=/\bbialk/.test(t)&&/\bdzis|\bile\b/.test(t)||/\bbilans\w* (dnia|dzis)/.test(t)||/\bile\b.*\bkalori\w*|\bkalori\w*.*\bdzis/.test(t)&&/\bdzis/.test(t),oWpis=pora&&/\b(zapisal|wpisal|dodal|mam)\w*/.test(t)
  if(!oDniu&&!oWpis)return null
  const z=await daj('zywienie')
  if(!z)return null
  const d=z.dzien,n=d?.posilki.length??0
  if(oWpis)return lok(d.posilki.includes(pora)?pora+' jest dziś w dzienniku.':'Dziś nie ma jeszcze w dzienniku: '+pora.toLowerCase()+'.',{zdrowie:true})
  if(!n)return lok('Dziś nie masz jeszcze wpisu w dzienniku żywieniowym.',{zdrowie:true})
  return lok('Dziś w dzienniku: '+ile(n,'wpis','wpisy','wpisów')+', '+Math.round(d.kcal).toLocaleString('pl-PL')+' kcal'+(d.bialko!==null?', białko '+lp(Math.round(d.bialko))+' g':'')+(z.cel?'. Cel dnia: '+z.cel.toLocaleString('pl-PL')+' kcal':'')+'.',{zdrowie:true})
}

// 11. Czy trener odpisał. Sama informacja, że coś czeka: treść wiadomości zostaje w „Wiadomości”.
async function wiadomosci(t,daj){
  if(!/\btrener\w*\b.*\b(odpisal|napisal|odpowiedzial)\b|\b(odpisal|napisal|odpowiedzial)\w* (mi )?trener|\bnieprzeczytan\w*|\b(mam|sa|jakies) (jakies |nowe )?wiadomosc/.test(t))return null
  const w=await daj('wiadomosci')
  if(!w)return null
  if(w.nowe)return lok('Masz '+ile(w.nowe,'nieprzeczytaną wiadomość','nieprzeczytane wiadomości','nieprzeczytanych wiadomości')+' od trenera. Przeczytasz w „Wiadomości”.')
  return lok('Nie masz nieprzeczytanych wiadomości od trenera.'+(w.ostatnia?' Ostatnia w rozmowie jest '+(w.ostatnia.wlasna?'od Ciebie':'od trenera')+', z '+w.ostatnia.dzien+'.':''))
}

// 12. Recepcja i właściciel: o pojedynczych klientach rozmowa nie mówi. Mówi, gdzie to sprawdzić, zamiast podawać inną liczbę.
const OSOBA_W_STUDIU='Nazwisk klientów w tej rozmowie nie podaję. '
function klient(t){
  if(/\bile (wejsc|wizyt|treningow)\b.*\b(zosta\w*|ma\b|jeszcze)|\bkto\b.*\b(karnet|abonament)|\b(karnet|abonament)\w*\b.*\b(kto|wazn)/.test(t)&&!/koncz|wygas/.test(t))return pomoc(OSOBA_W_STUDIU+'Karnet i pozostałe wejścia widać przy osobie: „Studio OS”, „Klienci”.')
  if(/\bkto\b.*\b(przychodzi|przyjdzie|jest zapisan|bedzie|jest na zajec)/.test(t))return pomoc(OSOBA_W_STUDIU+'Lista zapisanych i dzisiejsze wejścia są w „Studio OS”, „Recepcja”. Zapytaj mnie o zajęcia, a powiem, ile osób jest zapisanych.')
  return null
}
async function dzienStudia(t,daj){
  if(!/\bco dzis w (studi|klub|silown)|\bco (mam|jest|bylo) .*\b(recepcj|do zrobienia)|\bile (mam |jest |mamy )?rezerwacj/.test(t))return null
  const rezerwacje=/rezerwacj/.test(t),s=rezerwacje?null:await daj('studio',{temat:'dzien'}),g=await daj('grafik'),l=g?g.zajecia.filter(z=>!g.dzis||z.data===g.dzis):[]
  const zajecia=l.length?'Zajęcia'+(g.dzis?' dziś':'')+': '+l.slice(0,6).map(z=>z.godzina+' '+z.nazwa+', zapisanych '+z.zapisanych+' z '+z.limit).join('; ')+'.':'Dziś nie ma zajęć w grafiku.'
  return s||g?lok((s?.fakty?.length?s.fakty.map(f=>(f.co?f.co+': ':'')+f.wartosc).join('. ')+'. ':'')+zajecia+(rezerwacje?' Rezerwacje stanowisk są w „Studio OS”, „Stanowiska”.':'')):null
}

const ZAWODNIK=[ktoWidzi,start,odcinkiWPlanie,rekord,sumaOd,ostatni,dzienMiniony,miesiac,forma,jedzenie,wiadomosci]
// Zwraca gotowy wynik silnika albo null. T: zdanie kanoniczne, oryginal: słowa człowieka (tylko dla nazw własnych).
export async function wprost(T,oryginal,daj,{osobowosc,model=false}){
  const t=plaski(T)
  for(const [wzor,kto,zdanie] of POMOC)if(kto.includes(osobowosc)&&wzor.test(t))return pomoc(zdanie({model},osobowosc))
  if(osobowosc==='recepcjonista')return klient(t)??await dzienStudia(t,daj)
  if(osobowosc!=='asystent')return null
  for(const regula of ZAWODNIK){
    const w=await regula(t,daj,oryginal)
    if(w)return w
  }
  return null
}
