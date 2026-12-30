// Wątek rozmowy: o czym właśnie mówimy. Trzy pola i nic więcej: co (plan, wpis, start, rekord), dzień albo null i dystans rekordu.
// Powstaje ze słów pytania, a nie z odpowiedzi, więc nie ma w nim liczb ani treści. Trzyma go stan rozmowy (rozmowa.mjs), pół godziny.
// Dzięki niemu „A jakie przerwy?”, „Jak długo to trwało?” i „Czy to był start?” dotyczą tego, o czym była mowa zdanie wcześniej.
import {dataSlowami,dzienPytania,km,czas,naDzien,plaski,zasadaTreningu} from './lokalne.mjs'
import {opisWpisu,podstawaTempa,zdanieOTempie} from './tempo.mjs'
import {dzienZTekstu} from './jezyk.mjs'
import {odcinekObcy} from '../sport-science/jednostki.mjs'
import {portObliczen} from './rachunek.mjs'

const lok=tresc=>({tresc,zrodlo:'lokalna'})
export const DYSTANS=[[/\bpolmaraton/,'półmaraton'],[/\bmaraton/,'maraton'],[/\b10 ?km\b|\bdych/,'10 km'],[/\b5 ?km\b|\bpiatk[aei]\b/,'5 km']]
// Odcinek z pytania: „400 m przy 4:30/km”. Tempo to czas na kilometr, więc „400 m w 1:36” nim nie jest: tam pada wynik, a nie tempo.
const METRY=/(?<![\d:.,/])(\d{1,3}(?:[.,]\d{1,3})?) ?(?:km|kilometr\w*)\b|(?<![\d:.,/])(\d{2,5}) ?(?:m|mtr|metr\w*)\b/,NA_KM=/ ?(?:min(?:ut\w*)?)? ?(?:\/ ?|na )(?:km|kilometr)\b/
const TEMPO_NA_KM=new RegExp('(?<![\\d:.,])(\\d{1,2})[:.](\\d{2})(?![\\d:])'+NA_KM.source),TEMPO_SLOWEM=/(?:\btemp\w*|\bpo|\bprzy)(?: (?:okolo|rowno|na|to))? (\d{1,2})[:.](\d{2})(?![\d:])/
const NIE_O_ODCINKU=/\b(wczoraj\w*|ostatni\w*|dzis\w*|jutr\w*|(?:prze|po)?bieg(?:l|la|lam|lem|am|alam|alem)|zrobil\w*|plan\w*|rekord\w*|zyciow\w*|dodaj|dopisz|wpisz|zapisz|zaplanuj|zmien|ustaw|przesun|cel\w*)\b/
// To samo powiedziane słowami, bo tak mówi się do telefonu: „czterysta metrów po cztery trzydzieści”, „kółko na stadionie”.
const LICZBY={dwie:2,dwa:2,trzy:3,cztery:4,piec:5,szesc:6,siedem:7,osiem:8,dziewiec:9,dziesiec:10},DZIESIATKI={dziesiec:10,pietnascie:15,dwadziescia:20,trzydziesci:30,czterdziesci:40,piecdziesiat:50}
const SETKI={sto:100,dwiescie:200,trzysta:300,czterysta:400,piecset:500,szescset:600,siedemset:700,osiemset:800,dziewiecset:900,tysiac:1000},slowa=o=>Object.keys(o).join('|')
const cyframi=t=>t.replace(new RegExp('\\b('+slowa(SETKI)+') (?=metr)','g'),(_,s)=>SETKI[s]+' ').replace(/\b(?:jedno |jeden |pelne )?(?:kolk|okrazeni)\w* (?:na |dookola )?stadion\w*/g,'400 m')
  .replace(new RegExp('\\b(tempi?e?|po|przy) ('+slowa(LICZBY)+') ('+slowa(DZIESIATKI)+')(?: ('+slowa(LICZBY)+'))?\\b','g'),(_,p,m,d,j)=>p+' '+LICZBY[m]+':'+String(DZIESIATKI[d]+(j&&DZIESIATKI[d]>=20?LICZBY[j]:0)).padStart(2,'0'))
  // Zapisy po dyktowaniu: „w tempie 430”, „w tempie 4 30”, „cztery i pół minuty na kilometr”, „5 min/km”.
  .replace(new RegExp('\\b(tempi?e?|po|przy) ('+slowa(LICZBY)+'|\\d{1,2}) i pol(?: minut\\w*)?\\b','g'),(_,p,m)=>p+' '+(LICZBY[m]??m)+':30')
  .replace(/\b(tempi?e?) (?:(\d{1,2}) ([0-5]\d)|([2-9])([0-5]\d))\b(?! ?(?:m|metr\w*|km|kilometr\w*)\b)(?![:.,]\d)/g,(_,p,a,b,c,e)=>p+' '+(a??c)+':'+(b??e))
  .replace(/(?<![\d:.,])(\d{1,2}) ?min(?:ut\w*)? ?(?=\/ ?km\b|na (?:km|kilometr)\b)/g,'$1:00 ')
// Bieg na 160 km istnieje, a „400 kilometrów w tempie 4:30” to prawie na pewno metry. Powyżej tej granicy Wiesław pyta o jednostkę.
const DALEKO=300000,SAMO_TEMPO=/\btempi?e? (\d{1,2})(?![\d:.,])(?! ?(?:km|kilometr|m\b|metr|proc|%|h\b|sek))/
// „Zarezerwuj bieżnię na 5 stycznia o 17” to rezerwacja, a nie prędkość bieżni.
export const REZERWACJA=/\b(?:za)?rezerw|\bodwolaj\w*|\bstanowisk|\bzajec|\bkarnet|\bgrafik|\bwoln\w* (?:biezni|termin|miejsc)|\bzapisz mnie\b/
export function odcinekZ(tekst,byl=null){
  const t=cyframi(tekst),obcy=NIE_O_ODCINKU.test(t)||REZERWACJA.test(t)?undefined:odcinekObcy(t,byl,portObliczen)
  if(obcy!==undefined)return obcy
  const x=TEMPO_NA_KM.exec(t)??TEMPO_SLOWEM.exec(t),bez=x?t.replace(x[0],' '):t,sek=x?+x[1]*60+ +x[2]:null
  const d=METRY.exec(bez),metry=d?d[1]?Math.round(Number(d[1].replace(',','.'))*1000):+d[2]:x&&/\bkilometr\b/.test(bez)||byl?.co==='odcinek'&&/^\W*(?:(?:a|to|nie|no|jeden) )*kilometr\W*$/.test(t)?1000:null
  if(NIE_O_ODCINKU.test(t))return null
  const nowy=(m,tempo,niepewne)=>({co:'odcinek',dzien:null,dystans:null,metry:m,tempo,...(niepewne?{niepewne}:{})}),dobre=m=>m>=10&&m<=DALEKO
  // Zła jednostka, „4:75” i samo „45” to nie są liczby do policzenia. Wiesław dopytuje, zamiast zgadywać.
  if(byl?.niepewne==='jednostka'&&/^\W*(?:\w+ ){0,2}(?:kilo)?metr\w*\W*$/.test(t))return nowy(/kilometr/.test(t)?byl.metry:byl.metry/1000,byl.tempo)
  if(metry&&dobre(metry)&&(x&&+x[2]>59||!x&&SAMO_TEMPO.test(t)))return nowy(metry,null,'tempo')
  if(metry>DALEKO&&sek&&dobre(metry/1000))return nowy(metry,sek,'jednostka')
  if(metry!==null&&!dobre(metry)||sek!==null&&(sek<120||sek>1200))return null
  if(metry&&sek)return nowy(metry,sek)
  if(metry&&/\b(?:prze|po)biegnij\b/.test(t))return nowy(metry,null)
  if(byl?.co!=='odcinek'||t.split(/[^a-z0-9:.,/]+/).filter(Boolean).length>6)return null
  // Dopowiedzenie do poprzedniego odcinka: „a przy 5:00?”, „nie, 600 metrów”, samo „4:30”.
  const zamiast=/^\W*nie \d{2,5} ?(?:m|metr\w*)?\W+(?:tylko|ale|a|lecz) (\d{2,5}) ?(?:m|metr\w*)?\W*$/.exec(t)
  if(zamiast&&dobre(+zamiast[1])&&byl.tempo)return nowy(+zamiast[1],byl.tempo)
  if(/^\W*(?:a |to |nie,? )*\d{1,2}[:.][6-9]\d\W*$/.test(t))return nowy(byl.metry,null,'tempo')
  const samo=sek??(/^\W*(?:a |to |nie,? )*(\d{1,2})[:.](\d{2})\W*$/.exec(t)?.slice(1).reduce((n,v,i)=>i?n+ +v:+v*60,0)??null)
  if(metry&&!samo&&!/\b\d{1,2}:\d{2}\b/.test(bez))return nowy(metry,byl.tempo)
  return samo&&samo>=120&&samo<=1200?nowy(byl.metry,samo):null
}
export function watekZ(kanon,dzis,byl=null){
  const odcinek=odcinekZ(plaski(kanon),byl)
  if(odcinek)return odcinek
  const t=plaski(kanon),powrot=/\bcofnij|\bwroc/.test(t),miniony=dzienZTekstu(powrot?t+' byl':t,dzis),data=dataSlowami(t,dzis)
  if(/\brekord|\bzyciow/.test(t))return {co:'rekord',dzien:null,dystans:DYSTANS.find(([r])=>r.test(t))?.[1]??null}
  if(/\bstart(?!ow\w* pakiet)|\bzawod(?!ni)|\bscigam/.test(t)&&!/\bczy to byl/.test(t))return {co:'start',dzien:null,dystans:null}
  if(miniony&&miniony.slowo!=='dziś')return {co:'wpis',dzien:miniony.dzien,dystans:null}
  if(/\bostatni\w* (\w+ )?(bieg|trening|trucht|wpis|aktywnos|\d)|\b(przebieg|pobieg|zrobil|biegal)(l|la|lam|lem|am|em)\b/.test(t)&&!/\bjutr|\bplan/.test(t))return {co:'wpis',dzien:null,dystans:null}
  if(data&&data<dzis)return {co:'wpis',dzien:data,dystans:null}
  const d=data??dzienPytania({dzis},t)?.[0]??(/\bdzis|\bdzisiaj/.test(t)?dzis:null)
  if(d&&d>=dzis&&!/jedz|jadl|kalori|posil|spal|\bsen\b|zajec|studi/.test(t))return {co:'plan',dzien:d,dystans:null}
  return byl
}

// Szczegół, o który ktoś dopytuje. Zdanie musi być krótkie i samo nie mówić, czego dotyczy: pełne pytanie mają inne reguły.
const wTempie=o=>o.tempo?czas(o.tempo)+(o.tempoDo?' do '+czas(o.tempoDo):'')+'/km':null
const dystans=m=>m>=1000?km(m):m+' m',ileOdcinka=o=>o.metry?dystans(o.metry):o.sekundy?(o.sekundy%60?o.sekundy+' s':o.sekundy/60+' min'):''
const pauza=o=>o.truchtSek?o.truchtSek+' s truchtu':o.postojSek?o.postojSek+' s postoju':o.przerwa?dystans(o.przerwa)+' truchtu':null
const kiedy=(d,dzis)=>d===dzis?'dziś':d
// Najbliższy trening z rozpisanymi odcinkami: dla pytania „Ile truchtu między akcentami?”, które nie podaje dnia.
async function zPlanu(daj,watek){
  const p=await daj('plan-tygodnia')
  if(!p?.do)return null
  const dzien=watek?.co==='plan'?watek.dzien:null,dalej=!dzien||dzien>p.do?await daj('plan-dalej'):null,l=[...p.jednostki,...(dalej?.jednostki??[])]
  const w=dzien?naDzien({jednostki:l},dzien):l.filter(j=>j.data>=p.dzis&&j.stan!=='odpoczynek'&&j.stan!=='wykonany'&&(j.odcinki??[]).length>1).sort((a,b)=>a.data<b.data?-1:1)
  return w[0]?{j:w[0],dzis:p.dzis}:null
}
const O_PLANIE=/\bprzerw\w*|\brozgrzewk\w*|\bschlodz\w*|\btrucht\w*|\bpo ile\b|\bpredkosci?a?\b|\b(jakim|jakie|ktore|podaj|w) temp\w*\b.*\bodcin|\btemp\w* (kazdego |poszczegoln\w* )?odcin\w*|\bo ktorej\b|\bile (powtorzen|odcinkow|interwalow)\b/
// „A dlaczego akurat to?” po rozmowie o planie: po co jest taki trening. To ogólna zasada, a nie powód trenera, którego Wiesław nie zna.
const CZEMU=/^\W*(a |no )*(dlaczego|czemu)( mi)?( akurat| wlasnie)? (to|taki|taki trening|ten trening|tak)\W*$/
async function szczegolPlanu(t,daj,watek){
  if(CZEMU.test(t)&&watek?.co==='plan'){
    const x=await zPlanu(daj,watek),z=x&&zasadaTreningu('po co '+x.j.typ)
    if(!x&&watek.dzien)return lok('W planie na '+watek.dzien+' nie ma treningu. Dlaczego akurat tak, wie osoba, która układała plan.')
    return x?({...lok(''),zrodlo:'brak',tresc:(z?z.tresc:'Tak ułożony jest plan: '+x.j.typ+'.')+' Dlaczego akurat tego dnia, wie osoba, która układała plan.'}):null
  }
  // „Po co rozgrzewka?” pyta o sens, a nie o to, ile jej jest w tym treningu.
  if(!O_PLANIE.test(t)||/^\W*(a |to )*(po co|co to (jest|sa|za)|czym (jest|sa))\b(?!.*\b(ta|te|ten|tak)\b)/.test(t)||/\bjutr|\bpojutrz|\bponiedzial|\bwtor|\bsrod|\bczwart|\bpiat(?=ek|ku|ki|kow)|\bsobot|\bniedziel/.test(t)||/\b(ostatni|wczoraj|poprzedni|byl[aoy]?|mial|wyszl|poszl)\w*/.test(t)&&watek?.co!=='plan'||/\b(?:otwart|otwier|otworz|zamyk|zamkn|czynn)/.test(t)||/\bpo przerwie|\bprzerwa oznacza|\bprzerwe? w (bieganiu|treningu)/.test(t))return null
  const x=await zPlanu(daj,watek)
  if(!x)return null
  const o=x.j.odcinki??[],serie=o.filter(y=>(y.powtorzenia??1)>1),gdzie=x.j.typ+(x.j.metry?' '+km(x.j.metry):'')+' ('+kiedy(x.j.data,x.dzis)+')'
  if(/\bo ktorej\b/.test(t))return lok('Godziny plan nie podaje: '+gdzie+'. Wybierasz ją Ty.')
  if(!o.length)return lok('Odcinków w tym treningu nie ma: '+gdzie+'.')
  if(/\brozgrzewk/.test(t)){
    const r=o.find(y=>y.rodzaj==='Rozgrzewka'),spokojny=o.length>1&&(o[0].powtorzenia??1)===1?o[0]:null
    return lok(r?'Tak, rozgrzewka: '+ileOdcinka(r)+'. '+gdzie+'.':spokojny?'Osobnej rozgrzewki plan nie nazywa, ale zaczyna się od '+ileOdcinka(spokojny)+' biegu: '+gdzie+'.':'Rozgrzewki w planie nie ma: '+gdzie+'. Zrób ją przed pierwszym odcinkiem.')
  }
  if(/\bschlodz/.test(t)){
    const r=o.find(y=>y.rodzaj==='Schłodzenie'),spokojny=o.length>1&&(o.at(-1).powtorzenia??1)===1?o.at(-1):null
    return lok(r?'Tak, schłodzenie: '+ileOdcinka(r)+'. '+gdzie+'.':spokojny?'Osobnego schłodzenia plan nie nazywa, ale kończy się '+ileOdcinka(spokojny)+' biegu: '+gdzie+'.':'Schłodzenia w planie nie ma: '+gdzie+'.')
  }
  if(!serie.length)return lok('Powtórzeń w tym treningu nie ma: '+gdzie+'.')
  if(/\bprzerw|\btrucht/.test(t))return lok('Między powtórzeniami: '+(serie.map(pauza).filter(Boolean).join(', ')||'plan nie podaje przerwy')+'. '+gdzie+'.')
  if(/\btemp|\bpredkos/.test(t))return lok(serie.some(wTempie)?'Odcinki: '+serie.map(y=>y.powtorzenia+' × '+ileOdcinka(y)+(wTempie(y)?' po '+wTempie(y):'')).join(', ')+'. '+gdzie+'.':'Tempa odcinków plan nie podaje: '+gdzie+'.')
  return lok('Powtórzenia: '+serie.map(y=>y.powtorzenia+' × '+ileOdcinka(y)).join(', ')+'. '+gdzie+'.')
}
const O_WPISIE=/^\W*(a |i |to |no )*(jak dlugo to trwalo|ile (to )?trwalo|(a )?kilometrow ile|ile (to )?(bylo )?kilometrow|jakie (to bylo )?tempo|w jakim (to bylo )?tempie|czy to byl (start|wyscig)|w ktorym wpisie to jest|ktory to wpis|cofnijmy sie do \w+|wroc\w* do \w+|porownaj to z celem|powtorz\w* .*(liczb|wynik)\w*|jeszcze raz)\W*$/
async function szczegolWpisu(t,daj,watek){
  // „A jutro ile więcej?”: plan na jutro na tle wpisu, o którym mowa.
  if(/\bjutr\w*\b.*\b(o )?ile (wiecej|mniej|dalej)|\b(o )?ile (wiecej|mniej|dalej)\b.*\bjutr/.test(t)){
    const l=(await daj('ostatnie-treningi'))?.treningi,w=l?.find(x=>watek?.co==='wpis'&&watek.dzien?x.dzien===watek.dzien:x.metry),x=await zPlanu(daj,{co:'plan',dzien:dzienPytania({dzis:daj.dzis},t)[0]})
    if(!w?.metry||!x?.j.metry)return x===null?lok('Jutro nie masz treningu w planie, więc nie ma czego porównać.'):null
    const r=x.j.metry-w.metry
    return lok('Jutro w planie '+km(x.j.metry)+(r?', czyli o '+km(Math.abs(r))+(r>0?' więcej':' mniej')+' niż '+w.dzien:', tyle samo co '+w.dzien)+' ('+km(w.metry)+').')
  }
  if(!O_WPISIE.test(t))return null
  const powrot=/\bcofnijmy|\bwroc/.test(t)?dzienPytania({dzis:daj.dzis},t+' byl')?.[0]:null
  if(watek?.co==='plan'&&!powrot&&/\bkilometr|\btemp|\bliczb|\bjeszcze raz/.test(t)){const x=await zPlanu(daj,watek);return x?lok(x.j.typ+(x.j.metry?': '+km(x.j.metry):'')+' ('+kiedy(x.j.data,x.dzis)+').'):null}
  if(watek&&watek.co!=='wpis'&&!powrot)return null
  const r=await daj('ostatnie-treningi'),l=r?.treningi
  if(!Array.isArray(l)||!l.length)return null
  const dzien=powrot??watek?.dzien??null,w=dzien?l.find(x=>x.dzien===dzien):l[0]
  if(!w)return lok('Z dnia '+dzien+' nie mam wpisu w dzienniku.')
  const z=' (wpis z '+w.dzien+')'
  if(/\btrwalo/.test(t))return lok(w.czas?czas(w.czas)+z+'.':'Czasu ten wpis nie ma'+z+'.')
  if(/\btemp/.test(t))return lok(w.metry&&w.czas?zdanieOTempie(w,podstawaTempa(t)).replace(/\.$/,'')+z+'.':'Tempa nie policzę: brakuje dystansu albo czasu'+z+'.')
  if(/\bczy to byl/.test(t)){
    const s=(await daj('starty'))?.starty?.find(x=>x.dzien===w.dzien)
    return lok(s||w.rodzaj==='Start'?'Tak, start'+(s?': '+s.nazwa:'')+z+'.':'Nie. W „Starty” nie ma nic z tego dnia, a w dzienniku to '+opisWpisu(w)+z+'.')
  }
  if(/\bcelem/.test(t)){
    const c=(await daj('cel-tygodnia'))?.metry,m=r.bieg?.metry??0
    return lok(c?'Ten trening to '+km(w.metry??0)+', a cel tygodnia '+km(c)+'. W tym tygodniu masz już '+km(m)+(m<c?', brakuje '+km(c-m):'')+'.':'Celu tygodnia nie masz zapisanego. Ten trening: '+opisWpisu(w)+z+'.')
  }
  if(/\bkilometr|\bliczb/.test(t))return lok((w.metry?km(w.metry):czas(w.czas??0))+z+'.')
  return lok('Wpis z '+w.dzien+' w „Dziennik treningów”: '+opisWpisu(w)+'.')
}
export async function szczegol(t,daj){
  if(t.split(/[^a-z0-9]+/).filter(Boolean).length>9)return null
  return await szczegolWpisu(t,daj,daj.watek)??await szczegolPlanu(t,daj,daj.watek)
}

// Zdanie bez treści („Ile?”, „Który lepszy?”, „Zrób jak zawsze”): Wiesław pyta, o co chodzi, zamiast zgadywać albo mówić „nie wiem”.
const NIEJASNE=/^\W*(a |no |ale |to |i )*(ile|i co|co|jak to|no i|chodzi (mi )?o (tamto|to)|o to|tak czy nie|tak albo nie|zrob (to )?(jak zawsze|to samo)|ktory (jest )?lepszy|ktore lepsze|ta (data|liczba) czy (ta )?druga|nie ten( bieg| trening| dzien)?|nie o to( mi)? chodzi\w*|moze( jednak)? (pozniej|potem)|mow dalej|dalej|kontynuuj|z ktorym konkretnie|a dlaczego( akurat)? to|to samo|jeszcze raz)\W*$/
export const niejasne=t=>NIEJASNE.test(t)
export const DO_WYBORU=['plan-dnia','ostatni-trening','start']
export const DOPYTAJ='Nie chcę zgadywać, o co chodzi. Wybierz: 1) plan na dziś, 2) ostatni trening, 3) najbliższy start.'
// O czym była mowa: do odpowiedzi na „skąd to wiesz”.
export const zdanieWatku=w=>!w?'':w.co==='plan'?' Ostatnio mówiliśmy o planie na '+w.dzien+' („Plan i wykonanie”).':w.co==='wpis'?' Ostatnio mówiliśmy o '+(w.dzien?'wpisie z '+w.dzien:'ostatnim wpisie')+' („Dziennik treningów”).':w.co==='start'?' Ostatnio mówiliśmy o starcie („Starty”).':' Ostatnio mówiliśmy o rekordach („Forma i analiza”).'

// Decyzja o propozycji powiedziana słowami. Odrzucić wolno zdaniem, bo niczego nie zmienia. Zatwierdzić tylko przyciskiem.
const CZEGO=[[/\bcel/,['cel-tygodnia']],[/\btrening|\bbieg|\bprzesu/,['przesun-trening','dodaj-trening','zlec-trening','zmien-dzien','zmien-dystans','zamien-trening','zamien-dni','usun-trening']],[/\bstart|\bzawod/,['dodaj-start','dodaj-zawody']],[/\bzajec|\bstanowisk|\brezerwac/,['zapisz-na-zajecia','rezerwuj-stanowisko','nowe-zajecia']],[/\bpamiet|\bpreferenc/,['zapamietaj']]]
export function oPropozycji(kanon,czeka){
  const t=plaski(kanon),odrzuc=/^jednak anuluj[.!]*$|\bnie zatwierdz(am|aj)\b|\b(odrzuc|anuluj|wycofaj|cofnij|skasuj)\w*\b.*\bpropozycj/.test(t),pokaz=/\bpokaz\w*\b.*\b(zmian[eay]?|propozycj\w*)\b|\bco czeka na (moja |moje )?(decyzj|zatwierdz)/.test(t)
  if(!odrzuc&&!pokaz)return null
  const rodzaj=CZEGO.find(([w])=>w.test(t))?.[1],l=rodzaj?czeka.filter(p=>rodzaj.includes(p.narzedzie)):czeka,opisy=l.map(p=>p.opis.replace(/\.$/,'')).join('; ')
  if(pokaz)return {tresc:l.length?'Czeka na Twoją decyzję: '+opisy+'. Zapis nastąpi dopiero, gdy zatwierdzisz.':'Nic teraz nie czeka na Twoją decyzję. Gdy przygotuję zmianę, najpierw zobaczysz ją tutaj, a zapis nastąpi dopiero po zatwierdzeniu.'}
  if(!l.length)return {tresc:'Żadna '+(rodzaj&&czeka.length?'taka ':'')+'propozycja nie czeka, więc nic się nie zmieni.'}
  if(l.length>1)return {tresc:'Czeka kilka propozycji: '+opisy+'. Odrzuć właściwą przyciskiem poniżej, żebym nie wybrał za Ciebie.'}
  return {odrzuc:l[0].id,tresc:'Odrzuciłem: '+opisy+'. Nic się nie zmieniło.'}
}
