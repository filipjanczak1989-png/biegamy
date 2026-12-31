// Proste rachunki i kalendarz: zamiana tempa, sekund i mil, porównanie rekordu z celem, rok, miesiąc do miesiąca, dni między datami.
// Liczby pochodzą z tych samych odczytów co reszta rozmowy (daj). Tutaj jest tylko działanie, o które ktoś poprosił, i jedno zdanie wyniku.
// Reguła bez danych zwraca null i pytanie idzie dalej. Gdy zdanie zawiera twierdzenie („wczoraj zrobiłam 20 km”), odpowiedź mówi, czy zgadza się z dziennikiem.
import {km,czas,dni,przesun,dataSlowami} from './lokalne.mjs'
import {opisWpisu,tempaWpisu,zCzego} from './tempo.mjs'
import {dzienZTekstu} from './jezyk.mjs'
import {DYSTANS,REZERWACJA,odcinekZ} from './watek.mjs'
import {dystansSlowem,przeliczenie} from '../sport-science/jednostki.mjs'
import {zrodloLiczby} from '../sport-science/zrodlo-liczby.mjs'

const lok=tresc=>({tresc,zrodlo:'lokalna'}),lp=(n,m=1)=>n.toLocaleString('pl-PL',{maximumFractionDigits:m})
const ile=(n,a,b,c)=>n+' '+(n===1?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c),biegow=n=>ile(n,'bieg','biegi','biegów')
const TYDZIEN=['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota'],dzienTyg=d=>new Date(d+'T12:00:00Z').getUTCDay()
const METRY={'półmaraton':21097.5,'maraton':42195,'10 km':10000,'5 km':5000}

// Dystans i czas, które padły w pytaniu.
function dystansZ(t){
  const x=/(\d{1,3}(?:[.,]\d{1,2})?) ?km\b/.exec(t),m=/(?<![\d:.,])(\d{2,5}) ?(?:m|metr\w*)\b/.exec(t)
  return x?Number(x[1].replace(',','.'))*1000:m?+m[1]:METRY[DYSTANS.find(([r])=>r.test(t))?.[1]]??null
}
function czasZ(t){
  const g=/\b(\d{1,2}):(\d{2}):(\d{2})\b/.exec(t),m=/\b(\d{1,3}):(\d{2})\b/.exec(t),min=/\b(\d{1,3}) ?min/.exec(t),godz=/\b(\d{1,2}) ?(h\b|godz)/.exec(t)
  // „1 godzinę i 30 sekund”, „46 minut 40”. Sekundy bez minut i liczba po minutach nie mogą zginąć (ESC-01, ESC-02).
  const sek=/\b(\d{1,2}) ?(?:s|sek\w*)\b(?! ?(?:\/|na )(?:km|kilometr|100))/.exec(t)??/\bmin(?:ut\w*)? (?:i )?(\d{2})(?![\d.,:]*\d| ?(?:km|kilo|m\b|metr|mil|min|godz|h\b|okr|raz|%|\/|:))/.exec(t)
  // „1:75” to nie jest czas (XVII-04). NaN: liczba padła, ale nie da się jej przeczytać, więc Wiesław pyta zamiast liczyć.
  if(g)return +g[2]>59||+g[3]>59?NaN:+g[1]*3600+ +g[2]*60+ +g[3]
  if(m)return +m[2]>59?NaN:+m[1]*60+ +m[2]
  if((godz||min)&&sek&&+sek[1]>59)return NaN
  const s=(godz?+godz[1]*3600:0)+(min?+min[1]*60:0)+((godz||min)&&sek?+sek[1]:0)
  return s||null
}
const naKm=(sek,m)=>Math.round(sek*1000/m),kmh=(sek,m)=>lp(m/1000/(sek/3600))

const odcinka=dystansSlowem
// Kontrakt wieslaw-port-obliczen-v1 (Cloud III, INTEGRACJA-TURA4): jedno miejsce, w którym One liczy dystans, tempo i czas. Brak albo zła liczba to null.
const dodatnie=(...l)=>l.every(n=>Number.isFinite(n)&&n>0)
export const portObliczen={
  zrodlo:'one-rachunek',
  czasOdcinka:({metry,tempoS}={})=>dodatnie(metry,tempoS)?metry*tempoS/1000:null,
  tempoOdcinka:({metry,sekundy}={})=>dodatnie(metry,sekundy)?sekundy*1000/metry:null,
  dystans:({sekundy,tempoS}={})=>dodatnie(sekundy,tempoS)?sekundy*1000/tempoS:null,
  tempoNaKm:({tempoNaMile}={})=>dodatnie(tempoNaMile)?tempoNaMile/1.609344:null,
}
// 0. „400 m przy 4:30/km”: czas odcinka z dystansu i tempa. Liczby podał człowiek, więc danych osoby tu nie ma.
export function czasOdcinka(t,{watek=null}={}){
  const o=odcinekZ(t,watek)
  if(!o)return null
  const pytaj=tresc=>({...lok(tresc),dopytanie:true})
  if(o.jednostki)return o.jednostki.stan==='dopytaj'?pytaj(o.jednostki.zdanie):lok(o.jednostki.zdanie)
  if(o.niepewne==='jednostka')return pytaj(lp(o.metry/1000)+' kilometrów czy '+lp(o.metry/1000)+' metrów? Wolę dopytać, niż policzyć nie to.')
  if(o.niepewne==='tempo')return pytaj('Nie jestem pewien tempa. Podaj je jeszcze raz w minutach i sekundach, na przykład 4:30/km, a policzę czas na '+odcinka(o.metry)+'.')
  if(!o.tempo)return pytaj('W jakim tempie? Podaj je, na przykład 5:00/km, a policzę czas na '+odcinka(o.metry)+'.')
  return lok(odcinka(o.metry)+' w tempie '+czas(Math.round(o.tempo))+'/km to '+czas(Math.round(portObliczen.czasOdcinka({metry:o.metry,tempoS:o.tempo})))+'.')
}
// 1. „45 minut na 8 km, ile to min/km?”, „Jakie tempo na dychę w 45 minut?”. Działa bez danych osoby.
function samoTempo(t){
  if(!/\btemp|min\/km|na (km|kilometr)\b|km\/h|\bile to\b|miedzyczas|rozlozyc/.test(t)||/\b(wczoraj|ostatni|dzis|jutro|pobiegl|przebieg|bieglam|bieglem)/.test(t))return null
  const m=dystansZ(t.replace(/min\/km|na km\b/g,' ')),s=czasZ(t)
  if(m&&Number.isNaN(s))return {...lok('Nie jestem pewien czasu: sekund i minut może być najwyżej 59. Podaj go jeszcze raz, na przykład 1:45 albo 1:45:00.'),dopytanie:true}
  if(!m||!s)return null
  // „Półmaraton w 1:50” to godzina i pięćdziesiąt minut. Wynik poza biegiem i marszem (2:00–20:00/km) kończy się pytaniem, a nie prędkością 690 km/h.
  const dobre=x=>naKm(x,m)>=120&&naKm(x,m)<=1200,wynik=[s,.../(?<![\d:])\d{1,2}:\d{2}(?![\d:])/.test(t)?[s*60]:[]].find(dobre)
  if(!wynik)return {...lok(czas(s)+' na '+odcinka(m)+' to nie wygląda na bieg. Podaj czas jeszcze raz, z godzinami, minutami i sekundami, na przykład 1:50:00.'),dopytanie:true}
  return lok(czas(wynik)+' na '+odcinka(m)+' to '+czas(naKm(wynik,m))+'/km, czyli '+kmh(wynik,m)+' km/h.')
}
// Liczba z jednostką w pytaniu ma pierwszeństwo przed ostatnim biegiem: „5 mil na kilometry” dostawało 9,7 km z dziennika (Astra II, RC XVII).
// Liczy moduł Cloud II, tylko z liczb podanych w pytaniu.
function przelicz(t){
  if(REZERWACJA.test(t))return null
  const p=przeliczenie(t,{port:portObliczen})
  // „Półmaraton w 1:50” moduł czyta jako minutę i pięćdziesiąt sekund. Godziny i minuty rozstrzyga samoTempo.
  if(p?.co==='zakres tempa'&&/(?<![\d:])\d{1,2}:[0-5]\d(?![\d:])/.test(t)){const w=samoTempo(t);if(w)return w}
  return p?p.stan==='dopytaj'?{...lok(p.zdanie),dopytanie:true}:lok(p.zdanie):null
}
// Bieg, o którym mowa: z dnia w pytaniu, z wątku albo ostatni.
// „Jak rozłożyć tempo na 45 minut?”: dystansu nie ma w pytaniu, więc bierzemy najbliższy start.
async function tempoNaStart(t,daj){
  const s=czasZ(t)
  if(!s||dystansZ(t)||!/\b(rozlozyc|rozloz|jakim tempem|jakie tempo|w jakim tempie)\b/.test(t))return null
  const x=await daj('starty'),n=(x?.starty??[]).filter(y=>y.dzien>=x.dzis).sort((a,b)=>a.dzien<b.dzien?-1:1)[0]
  return n?lok('Na najbliższy start, '+n.nazwa+' ('+km(n.metry)+'), równe tempo na '+czas(s)+' to '+czas(naKm(s,n.metry))+'/km. Zacznij odrobinę spokojniej, a międzyczasy ułożysz w „Starty”, w karcie startu.'):null
}
async function bieg(t,daj){
  const l=(await daj('ostatnie-treningi'))?.treningi
  if(!Array.isArray(l))return {}
  const d=dzienZTekstu(t,daj.dzis),dzien=d&&d.slowo!=='dziś'?d.dzien:/\bostatni/.test(t)?null:daj.watek?.co==='wpis'?daj.watek.dzien:null
  const w=dzien?l.find(x=>x.dzien===dzien&&x.grupa==='bieg')??l.find(x=>x.dzien===dzien):l.find(x=>x.grupa==='bieg')
  return {l,dzien,w}
}
const dnia=w=>' ('+w.dzien+')'
// 1b. „Ile dokładnie metrów miał ostatni bieg?”. Człowiek pyta o metry, więc nie dostaje zaokrąglonych kilometrów (J17-05).
async function wMetrach(t,daj){
  if(!/\bco do metra\b|\bw metrach\b|\bile\b[^?]{0,20}\bmetr(?:ow|y)\b|\bdokladn\w*[^?]{0,20}\bmetr/.test(t)||zrodloLiczby(t).zrodlo!=='dziennik'||/\b(?:tydzien|tygodni\w*|miesia\w*|rok\w*|lat\w*|przewyzsz\w*|wznios\w*|w gore|plan\w*|jutr\w*)\b/.test(t))return null
  const {w}=await bieg(t,daj)
  return w?.metry?lok(Math.round(w.metry).toLocaleString('pl-PL',{useGrouping:'always'})+' m'+dnia(w)+'.'):null
}
// 2. Ten sam bieg w innych jednostkach.
async function jednostki(t,daj){
  const kmgodz=/km\/h|\bkilometr\w* na godzine/.test(t),sekKm=/\bsekund\w* na (km|kilometr)/.test(t),mile=/\bmil(e|i|ach)?\b|\bmin ?\/ ?mi\b|\bmph\b/.test(t),wSek=/\bw sekundach\b|\bile (to )?sekund\b/.test(t)&&!/rekord|cel/.test(t)
  const minut=/\bliczb\w* minut|\bile minut\b/.test(t)&&/\bostatni|\bbieg|\btrening/.test(t),szybciej=/\b(szybciej|wolniej) niz (\d{1,2})(?::(\d{2}))?/.exec(t)
  if(!kmgodz&&!sekKm&&!mile&&!wSek&&!minut&&!szybciej||/\bplan|\bjutr|\bcel\b/.test(t)||dystansZ(t)&&!/\bostatni|\bwczoraj/.test(t))return null
  // „Różnica w sekundach” nie jest prośbą o czas ostatniego biegu.
  if((wSek||sekKm)&&/\b(roznic|urwac|zerwac|zysk|strat|brakuj|odrob|popraw)\w*/.test(t))return lok('Które dwa wyniki mam porównać? Podaj dystans i oba czasy.')
  // J17-04: „gdybym szła 4,5 km/h” nie jest pytaniem o ostatni bieg. Dziennik tylko wtedy, gdy pytanie o niego prosi albo rozmowa już o nim jest (reguła Cloud II).
  if(daj.watek?.co!=='wpis'&&zrodloLiczby(t).zrodlo!=='dziennik')return {...lok('Nie wiem, których liczb użyć. Podaj dystans i czas albo tempo, a przeliczę. Mogę też wziąć Twój ostatni bieg, tylko napisz to wprost.'),dopytanie:true}
  const {w}=await bieg(t,daj)
  if(!w)return null
  if(mile&&/\btemp|min ?\/ ?mi|na mile\b|mph|predkosc/.test(t)){
    if(!w.metry||!w.czas)return null
    const cz=tempaWpisu(w).ruch===null?w.czas:w.ruch,s=cz*1609.344/w.metry
    return lok(/mph|predkosc/.test(t)?'Średnio '+lp(3600/s,2)+' mph'+zCzego(w)+dnia(w)+'.':'Średnio '+czas(Math.round(s))+' na milę'+zCzego(w)+', czyli '+czas(naKm(cz,w.metry))+'/km'+dnia(w)+'.')
  }
  if(mile)return w.metry?lok(odcinka(w.metry)+' to '+lp(w.metry/1609.344,2)+' mili'+dnia(w)+'.'):null
  if(wSek&&!sekKm)return w.czas?lok(w.czas+' s, czyli '+czas(w.czas)+dnia(w)+'.'):null
  if(minut)return w.czas?lok(lp(w.czas/60)+' min'+dnia(w)+'.'):null
  if(!w.metry||!w.czas)return lok('Tempa z tego biegu nie policzę: we wpisie brakuje dystansu albo czasu'+dnia(w)+'.')
  // Ta sama podstawa co w opisie wpisu: czas w ruchu, gdy jest zmierzony, z dopiskiem (E-13).
  const cz=tempaWpisu(w).ruch===null?w.czas:w.ruch,s=naKm(cz,w.metry),jak=zCzego(w)
  if(szybciej){
    const x=+szybciej[2]*60+ +(szybciej[3]??0),lepiej=szybciej[1]==='szybciej'?s<x:s>x
    return lok((lepiej?'Tak. ':'Nie. ')+'Średnio '+czas(s)+'/km'+jak+', czyli '+(s===x?'dokładnie tyle samo':'o '+czas(Math.abs(s-x))+' na kilometr '+(s<x?'szybciej':'wolniej'))+dnia(w)+'.')
  }
  return lok((sekKm?s+' s na kilometr, czyli '+czas(s)+'/km':kmh(cz,w.metry)+' km/h, czyli '+czas(s)+'/km')+jak+dnia(w)+'.')
}
// 3. „Czy biegłam ponad godzinę?”, „Wczoraj zrobiłam 20 km, potwierdzisz?”, „Nie biegłam we wtorek, prawda?”.
async function twierdzenie(t,daj){
  const ponad=/\b(ponad|dluzej niz|wiecej niz) (godzine|(\d{1,3}) ?min|(\d) ?godz)/.exec(t),nieBiegl=/\bnie (bieg(l|al)|trenowal|cwiczyl)\w*/.test(t)&&/prawda|zgadza|\bwcale\b|potwierd/.test(t)
  const potwierdz=/\bpotwierd|\bzgadza sie|\bprawda\b/.test(t)&&/\bkm\b/.test(t),wygrany=/\b(pobieg|przebieg|wygral|ukonczyl|zrobil)(l|la|lam|lem|am|em)\b.*\b(pol)?maraton|\b(wczorajsz\w*|ostatni\w*) (pol)?maraton/.test(t)
  if(!ponad&&!nieBiegl&&!potwierdz&&!wygrany||/\brekord|\bcel\b/.test(t))return null
  const {l,dzien,w}=await bieg(t,daj)
  if(!l)return null
  const z=dzien??'ostatnich wpisów'
  if(!w)return lok(nieBiegl?'Zgadza się: z dnia '+dzien+' nie ma wpisu w dzienniku.':'Tego w dzienniku nie ma'+(dzien?': dzień '+dzien+' jest bez wpisu.':'.'))
  if(ponad){
    const prog=ponad[2]==='godzine'?3600:ponad[3]?+ponad[3]*60:+ponad[4]*3600
    return w.czas?lok((w.czas>prog?'Tak. ':'Nie. ')+'Trwał '+czas(w.czas)+': '+opisWpisu(w)+dnia(w)+'.'):null
  }
  if(nieBiegl)return lok('W dzienniku jest inaczej. Wpis z '+w.dzien+': '+opisWpisu(w)+'. Jeśli to pomyłka, wycofasz go w „Dziennik treningów”.')
  if(wygrany&&!potwierdz){
    const trzeba=/\bpolmaraton/.test(t)?21097:42195
    return (w.metry??0)>=trzeba*.98?null:lok('Tego dnia w dzienniku nie ma '+(trzeba>30000?'maratonu':'półmaratonu')+'. Jest: '+opisWpisu(w)+dnia(w)+'.')
  }
  const m=dystansZ(t)
  if(!m)return null
  return lok(Math.abs((w.metry??0)-m)<=m*.02?'Tak, zgadza się: '+opisWpisu(w)+dnia(w)+'.':'Nie zgadza się. W dzienniku ('+z+') jest '+km(w.metry??0)+', a nie '+km(m)+'.')
}
// 4. Rekord w sekundach, z datą, źródłem i na tle celu. „Pobiłam rekord?” bez dnia i dystansu pyta o ostatni bieg.
const POBITY=/^\W*(?:(?:a|i|to|czy|ja) )*(?:pobil|poprawil)(?:am|em) (?:nowy |jakis |swoj |moj )?rekord\w*\W*$/
async function rekord(t,daj){
  const wCel=/\brekord\w*\b.*\bcel|\bcel\w*\b.*\brekord|\bo ile (musze|trzeba|mam)? ?(jeszcze )?poprawic/.test(t),wSek=/\brekord|\bnajlepsz/.test(t)&&/\bsekund/.test(t),pobity=/\b(pobil\w*|poprawil\w*)\b.*\brekord|\brekord\w*\b.*\bpobi/.test(t)&&/\bostatni|\bwczoraj/.test(t)||POBITY.test(t)||/\bbyl\w*\b.*\brekord/.test(t)&&daj.watek?.co==='wpis'
  const zrodlo=/\b(zawod\w*|start\w*)\b.*\b(reczn|trening)\w*|\bwynik z (zawodow|treningu)/.test(t)&&daj.watek?.co==='rekord',data=/\b(z )?jakiej daty|\bz kiedy\b|\bdata rekord/.test(t)&&(/\brekord/.test(t)||daj.watek?.co==='rekord')
  const ponizej=/\b(robil|bieg|pobieg|zrobil|zlamal|zszedl|zeszl)\w*\b.*\bponizej\b/.test(t),jeden=/\brekord/.test(t)&&DYSTANS.some(([r])=>r.test(t))&&t.split(' ').length<=7,sam=daj.watek?.co==='rekord'&&/^\W*(a )?(na )?\d* ?(km|dych\w*|piatk\w*|maraton\w*|polmaraton\w*)\W*$/.test(t)
  const stadion=/\brekord\w*\b.*\bstadion/.test(t)
  if(!wCel&&!wSek&&!pobity&&!zrodlo&&!data&&!ponizej&&!jeden&&!sam&&!stadion||/\b(dam rade|szans|prognoz|poprawil|popraw(ie|isz)|zgadza|prawda|kiedy|w ile)\b/.test(t)&&!pobity)return null
  const r=await daj('rekordy-historia')
  if(!r)return null
  const z=r.rekordy.filter(x=>x.wyniki?.length),zWatku=daj.watek?.dystans??null,dystans=DYSTANS.find(([w])=>w.test(t))?.[1]??(wCel&&!z.some(y=>y.dystans===zWatku)?null:zWatku),x=dystans?z.find(y=>y.dystans===dystans):z[0],a=x?.wyniki[0]
  if(stadion)return lok('Rekordów ze stadionu nie wydzielam osobno.'+(z.length?' Zapisane: '+z.map(y=>y.dystans+' '+czas(y.wyniki[0].czas)).join(', ')+'.':''))
  if(pobity){
    const {w}=await bieg(t,daj),nowy=w&&z.find(y=>y.wyniki[0].dzien===w.dzien)
    return w?lok(nowy?'Tak: '+nowy.dystans+' w '+czas(nowy.wyniki[0].czas)+dnia(w)+'.':'Nie. Żaden zapisany rekord nie ma daty '+w.dzien+'. '+z.slice(0,3).map(y=>y.dystans+' '+czas(y.wyniki[0].czas)).join(', ')+'.'):POBITY.test(t)?lok('W dzienniku nie ma jeszcze biegu, więc rekordu też nie.'):null
  }
  if(dystans&&!a)return lok('Na tym dystansie ('+dystans+') nie masz jeszcze zapisanego wyniku.')
  if(!a)return null
  const wynik='Rekord na '+x.dystans+': '+czas(a.czas)+(a.dzien?' ('+a.dzien+')':'')
  if(zrodlo){
    const klasy=(await daj('rekordy-pelne'))?.dystanse.find(y=>y.nazwa===x.dystans)?.klasy??{},k=Object.values(klasy).find(y=>y.setne===Math.round(a.czas*100))?.zrodlo
    return lok(wynik+'. '+({zawody:'To wynik z zawodów.',wpisany:'To wynik wpisany ręcznie.',trening:'To wynik z całego treningu.',odcinek:'To odcinek treningu.','bieżnia':'To wynik z bieżni mechanicznej.'}[k]??'Skąd pochodzi, zobaczysz w „Forma i analiza”.'))
  }
  if(ponizej){
    // „Poniżej 1:45 w półmaratonie” to godziny i minuty. Minuty i sekundy na tym dystansie nie mają sensu.
    const zapis=czasZ(t),prog=zapis&&/\b\d{1,2}:\d{2}\b(?!:)/.test(t)&&(METRY[x.dystans]??0)/zapis>8?zapis*60:zapis
    return prog?lok((a.czas<prog?'Tak. ':'Nie. ')+wynik+(a.czas<prog?'.':', brakuje '+czas(a.czas-prog)+'.')):null
  }
  if(wCel){
    const s=await daj('starty'),cel=(s?.starty??[]).filter(y=>y.dzien>=s.dzis&&y.cel&&Math.abs(y.metry-(METRY[x.dystans]??0))<=y.metry*.02).sort((p,q)=>p.dzien<q.dzien?-1:1)[0]
    if(!cel)return lok(wynik+'. Celu czasowego na ten dystans nie masz zapisanego. Dopiszesz go w „Starty”.')
    const o=a.czas-cel.cel
    return lok(wynik+', czyli '+lp(a.czas,2)+' s. Cel na '+cel.nazwa+': '+czas(cel.cel)+', czyli '+cel.cel+' s. '+(o>0?'Do poprawienia '+czas(o)+', czyli '+lp(o,2)+' s.':'Ten cel masz już zrobiony.'))
  }
  return lok(wSek?wynik+', czyli '+lp(a.czas,2)+' s.':wynik+'.')
}
// 5. Rok i miesiące obok siebie.
const MIESIACE=[['stycz','Styczeń'],['lut(y|ego|ym)','Luty'],['mar(zec|ca|cu)','Marzec'],['kwie(cien|tnia|tniu)','Kwiecień'],['maj(a|u)?\\b','Maj'],['czerw(iec|ca|cu)','Czerwiec'],['lip(iec|ca|cu)','Lipiec'],['sierp','Sierpień'],['wrze(sien|snia|sniu)','Wrzesień'],['pazdziernik','Październik'],['listopad','Listopad'],['grud','Grudzień']]
const zMiesiaca=(o,nazwa)=>nazwa+' '+o.od.slice(0,4)+': '+biegow(o.bieg?.ile??0)+', '+km(o.bieg?.metry??0)
async function dwaMiesiace(t,daj){
  const nry=MIESIACE.map(([r],i)=>[new RegExp('\\b'+r).exec(t)?.index??-1,i]).filter(([p])=>p>=0).sort((a,b)=>a[0]-b[0]).map(([,i])=>i)
  if(nry.length!==2||!/\bporown|\bkontra\b|\bczy\b|\bwobec\b|\bniz\b| a /.test(t)||/\bplan|\bstart/.test(t))return null
  const o=await daj('trendy','miesiac')
  if(!o?.okresy)return null
  const teraz=+daj.dzis.slice(5,7),l=nry.map(i=>{const rok=+daj.dzis.slice(0,4)-(i+1>teraz?1:0),od=rok+'-'+String(i+1).padStart(2,'0')+'-01';return [o.okresy.find(x=>x.od===od)??{od,bieg:{ile:0,metry:0}},MIESIACE[i][1]]})
  const r=(l[0][0].bieg?.metry??0)-(l[1][0].bieg?.metry??0)
  return lok(l.map(([x,n])=>zMiesiaca(x,n)+(x.trwa?' (trwa)':'')).join('. ')+'. '+(r?'Różnica: '+km(Math.abs(r))+' na korzyść: '+l[r>0?0:1][1].toLowerCase()+'.':'Tyle samo kilometrów.'))
}
async function rok(t,daj){
  const naj=/\b(ktory|jaki)\b.*\b(miesiac|tydzien)\b.*\b(najdluzsz|najlepsz|najwiecej|rekordow)|\bnajlepsz\w* (miesiac|tydzien)|\bnajwiecej\b.*\b(miesiac|tydzien)/.test(t)
  if(naj){
    const tyg=/\btydzien/.test(t),o=await daj('trendy',tyg?'tydzien':'miesiac'),x=(o?.okresy??[]).filter(y=>y.bieg?.metry&&(!/\brok/.test(t)||y.do>=daj.dzis.slice(0,4))).sort((a,b)=>b.bieg.metry-a.bieg.metry)[0]
    return o?lok(x?'Najwięcej kilometrów: '+(tyg?'tydzień od '+x.od+' do '+x.do:MIESIACE[+x.od.slice(5,7)-1][1].toLowerCase()+' '+x.od.slice(0,4))+', '+biegow(x.bieg.ile)+', '+km(x.bieg.metry)+(x.trwa?' (jeszcze trwa)':'')+'.':'W dzienniku nie ma jeszcze biegów do porównania.'):null
  }
  const wRoku=/\bw (tym )?roku\b|\broczn\w*|\bw 20\d\d\b|\bod (1 )?styczni/.test(t),pierwszy=/\b(najstarsz|pierwsz)\w*\b.*\b(dat|wpis|trening|bieg)\w*\b.*\bdziennik|\bod kiedy (mam|prowadze) dziennik/.test(t),historia=/\b(\d{1,3}) dni\b.*\bhistori/.exec(t)
  const prog=/\bprzekroczyl|\bponad\b|\bzrobil\w* juz\b/.test(t)?/\b(\d{2,5}) ?km/.exec(t)?.[1]:null,co=prog||/\bmetr(ach|y|ow)\b/.test(t)||/\bgodzin/.test(t)||/\bile\b.*\bbieg(ow|i)\b/.test(t)||/\bod (1 )?styczni/.test(t)
  if(!pierwszy&&!historia&&!(wRoku&&co))return null
  const r=await daj('rok')
  if(!r?.rok)return null
  if(pierwszy||historia){
    if(!r.pierwszy)return lok('W dzienniku nie masz jeszcze żadnego biegu.')
    const mam=dni(r.pierwszy,daj.dzis)+1
    return lok((historia?mam>=+historia[1]?'Tak. ':'Nie. ':'')+'Pierwszy bieg w dzienniku jest z '+r.pierwszy+', czyli sprzed '+ile(mam-1,'dnia','dni','dni')+'.')
  }
  const x=r.teraz??{},m=x.metry??0,pocz='Rok '+r.rok+': '
  if(prog)return lok((m>=prog*1000?'Tak. ':'Jeszcze nie. ')+pocz+km(m)+(m<prog*1000?', do '+km(prog*1000)+' brakuje '+km(prog*1000-m):'')+'.')
  if(/\bgodzin/.test(t))return lok(pocz+(x.czas?Math.floor(x.czas/3600)+' godz. '+Math.round(x.czas%3600/60)+' min biegania':'nie ma jeszcze biegów z czasem')+'. Pozostałe aktywności zobaczysz w „Historia”.')
  return lok(pocz+biegow(x.biegow??0)+', '+(/\bmetr(ach|y|ow)\b/.test(t)?m.toLocaleString('pl-PL')+' m':km(m))+'.')
}
// 6. Kalendarz: jaki dziś dzień, kiedy zaczyna się tydzień, ile dni do daty albo startu, ostatni trening i dni z rzędu.
async function kalendarz(t,daj){
  const dzis=daj.dzis
  if(/\b(jaki|ktory|ktorego) (mamy |jest )?dzis\b|\bdzis\w* (jest )?(jaki|ktory) dzien|\bjaka (jest )?dzis\w* data|\bmam (dzis|dzisiaj) (poniedzialek|wtorek|srode|czwartek|piatek|sobote|niedziele) czy\b|\bjaki (mamy|jest) (dzis\w* )?dzien\b/.test(t)&&!/trening|plan|bieg/.test(t))return lok('Dziś jest '+TYDZIEN[dzienTyg(dzis)]+', '+dzis+'.')
  if(/\b(kiedy|w ktory dzien|od kiedy)\b.*\b(zaczyna|liczy)\w*\b.*\btydzien/.test(t)){const od=przesun(dzis,-((dzienTyg(dzis)+6)%7));return lok('Tydzień w One zaczyna się w poniedziałek. Bieżący trwa od '+od+' do '+przesun(od,6)+'.')}
  const oDni=/\b(ile dni|za ile dni)\b/.test(t)
  if(oDni&&/\b(do|zostalo)\b/.test(t)){
    const rokZ=/\b(20\d\d)\b/.exec(t)?.[1],d0=dataSlowami(t,dzis),d=d0&&rokZ?rokZ+d0.slice(4):d0&&d0<dzis?+dzis.slice(0,4)+1+d0.slice(4):d0
    const s=(await daj('starty'))?.starty?.filter(x=>x.dzien>=dzis).sort((a,b)=>a.dzien<b.dzien?-1:1)??[],x=d?s.find(y=>y.dzien===d):s[0]
    if(d)return lok('Do '+d+' '+(dni(dzis,d)===1?'został 1 dzień':'zostało '+ile(dni(dzis,d),'dzień','dni','dni'))+(x?'. Tego dnia masz start: '+x.nazwa:'')+'.')
    if(/\b(cel|celu|start|startu|zawod\w*|wyscig\w*)\b/.test(t))return x?lok('Do startu '+x.nazwa+' ('+x.dzien+') '+(dni(dzis,x.dzien)===1?'został 1 dzień':'zostało '+ile(dni(dzis,x.dzien),'dzień','dni','dni'))+'.'):lok('Nie masz zapisanego startu przed sobą.')
  }
  const odTreningu=oDni&&/\bod\b.*\b(trening|bieg|aktywnos)/.test(t)||/\bkiedy ostatni(o| raz)\b.*\b(bieg|trenow|cwicz)/.test(t),bez=/\bostatni\w* (dzien|raz) (bez|wolny)|\bostatni\w* dzien\b.*\bbez\b/.test(t),ciag=/\b(pod rzad|z rzedu|bez przerwy|dzien po dniu)\b/.test(t)&&/\bile\b/.test(t)
  if(!odTreningu&&!bez&&!ciag)return null
  const l=(await daj('ostatnie-treningi'))?.treningi
  if(!Array.isArray(l)||/\bsil|\bmobiln|\brower|\bjazd/.test(t))return null
  if(!l.length)return lok('W dzienniku nie masz jeszcze żadnego treningu.')
  const ma=new Set(l.map(x=>x.dzien)),o=l[0]
  if(odTreningu){const n=dni(o.dzien,dzis);return lok('Ostatni trening: '+(n===0?'dziś':n===1?'wczoraj':ile(n,'dzień','dni','dni')+' temu')+', '+o.dzien+', '+opisWpisu(o)+'.')}
  if(bez){let d=przesun(dzis,-1);while(ma.has(d))d=przesun(d,-1);return d<l.at(-1).dzien&&l.length>=10?lok('W dziesięciu ostatnich wpisach nie ma takiego dnia. Sprawdzisz to w „Historia”.'):lok('Ostatni dzień bez wpisu w dzienniku: '+d+'. Brak wpisu nie musi znaczyć odpoczynku.')}
  let n=0,d=ma.has(dzis)?dzis:przesun(dzis,-1)
  while(ma.has(d)){n++;d=przesun(d,-1)}
  return lok(n?'Z wpisów wynika '+ile(n,'dzień','dni','dni')+' z treningiem z rzędu'+(n>=10?' albo więcej: sięgam do dziesięciu ostatnich wpisów':'')+'.':'Wczoraj i dziś nie masz wpisu, więc dni z rzędu jest 0. Ostatni trening: '+o.dzien+'.')
}
// 7. Coś innego niż bieg: rower, siła, mobilność, basen.
const INNE=[[/\brower|\bjazd|\bjechal|\bprzejazd|\bprzejecha|\bkolark/,x=>x.grupa==='rower','jazdy na rowerze'],[/\bmobiln|\brozciag|\bjog[aeiu]\b|\brolow/,x=>x.rodzaj==='Joga i mobilność','mobilności'],[/\bfunkcjonaln/,x=>x.rodzaj==='Inna aktywność','treningu funkcjonalnego'],[/\bbasen|\bplywa/,x=>x.rodzaj==='Pływanie','pływania'],[/\bspacer|\bmarsz/,x=>x.rodzaj==='Spacer','spaceru'],[/\b(rozklad|ile razy|ile treningow)\b.*\bsil(a|e|y|owy|owni)\w*|\bsil(a|e|y|owy|owni)\w*\b.*\bw (tym )?tygodniu/,x=>x.grupa==='sila','treningu siłowego']]
async function inne(t,daj){
  const x=INNE.find(([r])=>r.test(t))
  if(!x||/zarezerw|zapisz|woln\w* |studi|klub|zajec|dodaj|przesun|\bjak\b.*\b(robic|cwiczyc)|\bzamiast\b/.test(t))return null
  if(/\bdzis|\bjutr|\bplan/.test(t)){
    const p=await daj('plan-tygodnia'),jutro=/\bjutr/.test(t),d=jutro?przesun(daj.dzis,1):daj.dzis
    if(!p?.jednostki)return null
    const j=p.jednostki.filter(y=>y.data===d&&y.stan!=='odpoczynek'),tak=j.filter(y=>x[0].test(y.typ.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').toLowerCase()))
    return lok(tak.length?(jutro?'Jutro':'Dziś')+' w planie: '+tak.map(y=>y.typ+(y.minuty?' '+y.minuty+' min':y.metry?' '+km(y.metry):'')).join(', ')+'.':(jutro?'Jutro':'Dziś')+' w planie nie ma '+x[2]+'.'+(j.length?' Jest: '+j.map(y=>y.typ).join(', ')+'.':''))
  }
  if(!/\b(ile|kiedy|ostatni|najdluzsz|porown|czy|wczoraj|jaki|dystans|uwzgl)/.test(t))return null
  const l=(await daj('ostatnie-treningi'))?.treningi
  if(!Array.isArray(l))return null
  const w=l.filter(x[1]),d=dzienZTekstu(t,daj.dzis),zDnia=d&&d.slowo!=='dziś'?w.filter(y=>y.dzien===d.dzien):null
  if(zDnia)return lok(zDnia.length?'Tak: '+zDnia.map(opisWpisu).join('. ')+' ('+d.dzien+').':'Z dnia '+d.dzien+' nie ma w dzienniku '+x[2]+'.'+(l.find(y=>y.dzien===d.dzien)?' Jest: '+opisWpisu(l.find(y=>y.dzien===d.dzien))+'.':''))
  if(!w.length)return lok('W '+(l.length<10?'dzienniku':'dziesięciu ostatnich wpisach')+' nie ma '+x[2]+'.'+(l.length<10?'':' Starsze wpisy zobaczysz w „Dziennik treningów”.'))
  if(/\bnajdluzsz/.test(t)){const n=[...w].sort((a,b)=>(b.metry??0)-(a.metry??0))[0];return lok('Najdłuższy z ostatnich wpisów: '+n.dzien+', '+opisWpisu(n)+'.')}
  if(/\bile\b|\bporown|\bdystans/.test(t)){const m=w.reduce((n,y)=>n+(y.metry??0),0),b=l.filter(y=>y.grupa==='bieg').reduce((n,y)=>n+(y.metry??0),0);return lok('W ostatnich wpisach (od '+l.at(-1).dzien+'): '+x[2]+' '+w.length+(m?', razem '+km(m):'')+(/\bporown/.test(t)?', a biegania '+km(b):'')+'. Dowolny okres policzysz w „Historia”.')}
  return lok('Ostatnio: '+w[0].dzien+', '+opisWpisu(w[0])+'.')
}
// 8. Skąd wpis: ręczny czy z zegarka. Trzecie najdłuższe wybieganie: od ręki tylko najdłuższe.
async function oWpisie(t,daj){
  const skad=/\b(byl|jest|pochodzi)\w*\b.*\b(z pliku|z fit|fit|z gpx|z zegarka|reczn\w*)\b|\breczn\w* (wpis|dodan)/.test(t)&&/\b(bieg|trening|wpis)/.test(t),kolejny=/\b(drugi|trzeci|czwarty|drugie|trzecie|czwarte)\b.*\bnajdluzsz/.test(t)
  if(!skad&&!kolejny)return null
  const {l,w}=await bieg(t,daj)
  if(!w)return null
  if(kolejny){
    const nr={dru:1,trz:2,czw:3}[/\b(dru|trz|czw)/.exec(t)[1]],b=l.filter(x=>x.grupa==='bieg'&&x.metry).sort((a,c)=>c.metry-a.metry)[nr]
    return lok(l.length<10&&!b?'Tylu biegów w dzienniku jeszcze nie masz.':b?'W '+(l.length<10?'dzienniku':'dziesięciu ostatnich wpisach')+': '+b.dzien+', '+opisWpisu(b)+'.'+(l.length<10?'':' Całą listę ułożysz w „Dziennik treningów”.'):null)
  }
  return lok(w.reczny?'Nie. Wpis z '+w.dzien+' dodano ręcznie: '+opisWpisu(w)+'.':'Wpis z '+w.dzien+' nie jest ręczny: przyszedł z pliku albo z zegarka ('+opisWpisu(w)+').')
}
// 9. Czy coś w planie albo w studiu na siebie nachodzi. Patrzymy na wpisy z godziną z jednego dnia.
async function konflikt(t,daj){
  if(!/\bkonflikt|\bkoliz|\bnachodz\w* na siebie|\bnaklada\w* sie/.test(t))return null
  const c=await daj('moj-kalendarz')
  if(!c?.wpisy)return null
  const min=g=>+g.slice(0,2)*60+ +g.slice(3,5),l=c.wpisy.filter(x=>x.godzina&&x.dzien>=c.dzis&&x.stan!=='obecny').sort((a,b)=>a.dzien+a.godzina<b.dzien+b.godzina?-1:1)
  const i=l.findIndex((x,n)=>n&&x.dzien===l[n-1].dzien&&min(x.godzina)-min(l[n-1].godzina)<60)
  return lok(i>0?'Blisko siebie: '+[l[i-1],l[i]].map(x=>x.nazwa+' o '+x.godzina).join(' i ')+', '+l[i].dzien+'.':'Nie widzę konfliktu w tym tygodniu. '+(l.length?'Z godziną masz zapisane: '+l.map(x=>x.nazwa+' '+x.dzien+' '+x.godzina).join(', ')+'.':'Nie masz w nim nic z godziną.'))
}
const REGULY=[przelicz,czasOdcinka,samoTempo,tempoNaStart,twierdzenie,rekord,wMetrach,jednostki,dwaMiesiace,rok,kalendarz,oWpisie,inne,konflikt]
export async function rachunek(t,daj){
  for(const r of REGULY){const w=await r(t,daj);if(w)return w}
  return null
}
