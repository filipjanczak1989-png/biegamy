// „Wiechu, idę pobiegać, co dzisiaj robimy?” Wiesław sprawdza plan, ostatnie treningi, samopoczucie i czas, proponuje aktywność,
// wyjaśnia ją i czeka na zatwierdzenie. Dobór jest deterministyczny i działa bez modelu oraz bez sieci.
// Zatwierdzenie dotyczy WYŁĄCZNIE dzisiejszej aktywności. Kalendarz planu się nie zmienia: taka zmiana to osobna propozycja z przyciskiem „Zatwierdź”.
// Tempa docelowe pochodzą tylko z planu. Gdy plan ich nie podaje, prowadzenie jest „na odczucie”: laboratorium nie liczy własnych stref.
import {przesun} from '../rdzen/czas.mjs'
import {km,tempoWpisu,naKm,dniSlowem} from '../rdzen/sport.mjs'
import {opisDnia} from '../rdzen/czas.mjs'

export const KONTRAKT_AKTYWNOSCI='wieslaw-aktywnosc-v1',KONTRAKT_WYNIKU='wieslaw-wynik-aktywnosci-v1'
export const RODZAJE_AKTYWNOSCI=Object.freeze(['plan','skrocony','swobodny','interwaly','spacer','marszobieg','powrot'])
export const PRZERWA_DNI=14
export const START=/\b(?:ide|wychodze|lece|wyskakuje|zbieram sie|wybieram sie|ruszam|chce|chcial\w+|mam ochote)(?: sobie| dzis| dzisiaj| zaraz| teraz| troche)* (?:po|prze)?(?:biegac|biec|na (?:bieg|trening|bieganie|trucht|przebiezke))\b|\bzaproponuj (?:mi )?(?:cos|trening|bieg) na (?:dzis|dzisiaj|teraz)\b|\bco (?:mam|moge) (?:dzis|dzisiaj) (?:zrobic|pobiegac)\b/
export const KONIEC=/\b(?:skonczyl\w*|wrocil\w*|juz po (?:biegu|treningu|spacerze|wszystkim)|po (?:biegu|treningu|spacerze)\b|zrobione|zaliczone|koniec (?:biegu|treningu)|jestem z powrotem)\b/
const MINUTY=[[/\b(\d{1,3}) ?(?:min\w*|m)\b/,m=>Number(m[1])],[/\bpol godziny\b|\bpolgodzin\w*/,()=>30],[/\bkwadrans\w*/,()=>15],[/\btrzy kwadranse\b/,()=>45],[/\b(?:poltorej|1,5) godz\w*/,()=>90],[/\b(?:dwie|2) godz\w*/,()=>120],[/\bgodzin\w*\b/,()=>60],
  [/\b(?:malo|niewiele|krotko|nie mam) czasu\b|\bspiesze sie\b|\bna szybko\b|\bszybki\w* (?:bieg|trening)\b/,()=>25],[/\b(?:ile trzeba|bez limitu|duzo czasu|caly dzien|mam czas|nie spiesze)\b/,()=>Infinity]]
// Odczyt odpowiedzi człowieka: samopoczucie, czas i życzenie. Każde pole może zostać puste.
export function czytaj(kanon){
  const t=kanon
  const samopoczucie=/\b(?:slabo|kiepsko|fatalnie|padam|wykoncz\w*|zajechan\w*|bez sil|zle sie czuje|nie mam sily|ledwo zyje)\b/.test(t)?'slabo'
    :/\b(?:zmeczon\w*|niewyspan\w*|tak sobie|srednio|ciezkie nogi|nogi (?:mam )?(?:ciezkie|z olowiu)|bez energii|ospal\w*|leniw\w*|nie chce mi sie)\b/.test(t)?'srednio'
    :/\b(?:dobrze|super|swietnie|ok|okej|w porzadku|normalnie|wypoczet\w*|rewelacyjnie|git|spoko|znakomicie|w formie|mam moc|energi\w*)\b/.test(t)?'dobrze':null
  let minuty=null
  for(const [wz,f] of MINUTY){const m=t.match(wz);if(m){minuty=f(m);break}}
  const zyczenie=/\bspacer\w*|\bprzejsc sie\b|\bpochodzic\b/.test(t)?'spacer':/\bmarszobieg\w*|\bmarsz\w* i (?:bieg|trucht)\w*|\bgallowa\w*/.test(t)?'marszobieg':/\binterwal\w*|\bodcink\w*|\bcos mocn\w*|\bmocny trening\b|\bszybk\w* (?:odcink|powtorz)\w*/.test(t)?'interwaly'
    :/\b(?:swobodn\w*|luzn\w*|na luzie|bez planu|co(?:s|kolwiek) spokojn\w*|spokojn\w* (?:bieg|trucht)|rozbiegani\w*|potruchta\w*)\b/.test(t)?'swobodny':/\b(?:z planu|wedlug planu|to co w planie|plan\b)/.test(t)?'plan'
    :/\b(?:krocej|krotsz\w*|skroc\w*|mniej|za duzo|za dlugo)\b/.test(t)?'krocej':/\b(?:dluzej|dluzsz\w*|wiecej|za malo|za krotko)\b/.test(t)?'dluzej':null
  return {samopoczucie,minuty,zyczenie}
}
const srodek=l=>{const s=[...l].sort((a,b)=>a-b);return s.length?s[Math.floor(s.length/2)]:null}
// Co wiadomo przed rozmową: plan na dziś, ostatnie biegi i długość przerwy. Wszystko z uprawnionego czytnika jednego konta.
export function sytuacja(cz){
  const dzis=cz.dzis,plan=cz.plan({od:dzis,do:przesun(dzis,7)}),ostatnie=cz.treningi({od:przesun(dzis,-42),do:dzis}).filter(t=>t.grupa==='bieg'),ostatni=ostatnie.at(-1)??cz.ostatni()
  const dni=ostatni?Math.round((Date.parse(dzis)-Date.parse(ostatni.data))/86400000):null,spokojne=ostatnie.filter(t=>/spokojn/.test(t.rodzaj))
  return {dzis,planDzis:plan.find(p=>p.data===dzis)??null,najblizszy:plan.find(p=>p.data>dzis)??null,ostatni,dniOdOstatniego:dni,
    mocnyNiedawno:ostatnie.some(t=>/interwa|tempo|zawody|dlugie/.test(t.rodzaj)&&Date.parse(dzis)-Date.parse(t.data)<=86400000*1.5),
    tempoSpokojne:srodek(spokojne.map(tempoWpisu).filter(Boolean)),typowyMetry:srodek(spokojne.map(t=>t.metry)),bieganDzis:ostatnie.some(t=>t.data===dzis)}
}
const min=s=>Math.round(s/60)
const odcinek=(typ,sekundy,dodatki={})=>({typ,sekundy,...dodatki})
function szablon(rodzaj,minuty,{poziom=1,tempo=null}={}){
  if(rodzaj==='spacer')return [odcinek('marsz',minuty*60)]
  if(rodzaj==='marszobieg'||rodzaj==='powrot'){
    // Powrót po przerwie i marszobieg: krótkie odcinki truchtu przedzielone marszem. Długość truchtu zależy od poziomu, nie od wyliczonych stref.
    const trucht=rodzaj==='powrot'?(poziom===0?60:120):(poziom===0?60:poziom===1?120:180),marsz=rodzaj==='powrot'?120:60,ile=Math.max(3,Math.floor((minuty-10)*60/(trucht+marsz)))
    return [odcinek('marsz',300,{rola:'rozgrzewka'}),...Array.from({length:ile},()=>[odcinek('bieg',trucht,{intensywnosc:'spokojnie'}),odcinek('marsz',marsz)]).flat(),odcinek('marsz',300,{rola:'schlodzenie'})]
  }
  if(rodzaj==='interwaly'){
    const praca=poziom===0?60:poziom===1?120:180,przerwa=poziom===0?120:120,ile=Math.max(3,Math.min(8,Math.floor((minuty-20)*60/(praca+przerwa))))
    return [odcinek('bieg',600,{rola:'rozgrzewka',intensywnosc:'spokojnie'}),...Array.from({length:ile},()=>[odcinek('bieg',praca,{rola:'praca',intensywnosc:'mocno',tempo}),odcinek('bieg',przerwa,{rola:'przerwa',intensywnosc:'trucht'})]).flat(),odcinek('bieg',600,{rola:'schlodzenie',intensywnosc:'spokojnie'})]
  }
  return [odcinek('bieg',minuty*60,{intensywnosc:'spokojnie'})]
}
const NAZWY={plan:'trening z planu',skrocony:'skrócony trening z planu',swobodny:'bieg swobodny',interwaly:'interwały',spacer:'spokojny spacer',marszobieg:'marszobieg',powrot:'powrót po przerwie'}
// Dobór aktywności. ograniczenia: 'pelny' | 'spokojny' (po sygnale zdrowotnym: tylko spokojna aktywność) | 'brak' (nic nie proponujemy).
export function dobierz(s,{samopoczucie=null,minuty=null,zyczenie=null}={},{ograniczenia='pelny',poziom=1}={}){
  if(ograniczenia==='brak')return null
  const dlaczego=[],ileMin=m=>Math.max(10,Math.min(minuty&&Number.isFinite(minuty)?minuty:Infinity,m))
  const tempoS=s.tempoSpokojne??(poziom===0?420:360),zPlanu=s.planDzis,planMin=zPlanu?min(zPlanu.metry/1000*tempoS)+(/interwa/.test(zPlanu.rodzaj)?5:0):null
  const typowe=min((s.typowyMetry??(poziom===0?4000:7000))/1000*tempoS)
  const zrob=(rodzaj,m,dod={})=>({rodzaj,tytul:NAZWY[rodzaj],minuty:m,odcinki:dod.odcinki??szablon(rodzaj,m,{poziom,tempo:dod.tempo??null}),dlaczego,zPlanu:Boolean(dod.zPlanu),metry:dod.metry??null,opisPlanu:dod.opisPlanu??null,tempo:dod.tempo??null})
  let glowna,alternatywa=null
  if(ograniczenia==='spokojny'){
    dlaczego.push('po niedawnym sygnale zdrowotnym zaczynamy od spokojnej aktywności')
    glowna=zrob(zyczenie==='marszobieg'&&samopoczucie!=='slabo'?'marszobieg':'spacer',ileMin(30))
    if(glowna.rodzaj==='spacer'&&samopoczucie==='dobrze')alternatywa=zrob('marszobieg',ileMin(30))
  }else if(s.dniOdOstatniego===null||s.dniOdOstatniego>=PRZERWA_DNI){
    dlaczego.push(s.dniOdOstatniego===null?'nie widzę jeszcze żadnego biegu w dzienniku':'ostatni bieg był '+dniSlowem(s.dniOdOstatniego)+' temu, więc wracamy stopniowo')
    glowna=zrob(zyczenie==='spacer'||samopoczucie==='slabo'?'spacer':'powrot',ileMin(30));alternatywa=glowna.rodzaj==='spacer'?null:zrob('spacer',ileMin(30))
  }else if(samopoczucie==='slabo'){
    dlaczego.push('mówisz, że czujesz się słabo, więc dziś ruch ma pomóc, a nie dobić')
    glowna=zrob('spacer',ileMin(30))
    if(zPlanu)dlaczego.push('trening z planu ('+zPlanu.rodzaj+') zostaje w kalendarzu bez zmian')
  }else if(zyczenie==='spacer'||zyczenie==='marszobieg'){
    dlaczego.push('tak sobie życzysz');glowna=zrob(zyczenie,ileMin(zyczenie==='spacer'?40:35))
    if(zPlanu)dlaczego.push('trening z planu zostaje w kalendarzu bez zmian')
  }else if(zyczenie==='interwaly'){
    if(s.mocnyNiedawno||samopoczucie==='srednio'){
      dlaczego.push(s.mocnyNiedawno?'mocny trening był wczoraj albo przedwczoraj, a dwa mocne dni pod rząd to proszenie się o kłopoty':'przy zmęczeniu mocne odcinki dają mało, a kosztują dużo')
      glowna=zrob('swobodny',ileMin(typowe));alternatywa=zrob('interwaly',ileMin(45),{tempo:zPlanu?.tempo??null})
    }else{dlaczego.push('prosisz o interwały, a ostatnie dni były spokojne');glowna=zrob('interwaly',ileMin(45),{tempo:/interwa/.test(zPlanu?.rodzaj??'')?zPlanu.tempo:null});alternatywa=zrob('swobodny',ileMin(typowe))}
  }else if(zPlanu&&zyczenie!=='swobodny'){
    const mocny=/interwa|tempo/.test(zPlanu.rodzaj)
    if(mocny&&(samopoczucie==='srednio'||s.mocnyNiedawno)){
      dlaczego.push('w planie są dziś '+zPlanu.rodzaj+', ale '+(samopoczucie==='srednio'?'przy zmęczeniu':'dzień po mocnym treningu')+' lepiej zrobić spokojny bieg','plan w kalendarzu zostaje bez zmian')
      glowna=zrob('swobodny',ileMin(typowe));alternatywa=zrob('plan',planMin,{zPlanu:true,metry:zPlanu.metry,opisPlanu:zPlanu.opis,tempo:zPlanu.tempo,odcinki:[odcinek('bieg',planMin*60,{rola:'plan',opis:zPlanu.opis,tempo:zPlanu.tempo})]})
    }else if(minuty&&Number.isFinite(minuty)&&minuty<planMin-5){
      dlaczego.push('w planie masz '+zPlanu.rodzaj+' na około '+planMin+' minut, a czasu jest '+minuty,'skracam część główną, charakter treningu zostaje')
      glowna=zrob('skrocony',minuty,{zPlanu:true,opisPlanu:zPlanu.opis,tempo:zPlanu.tempo,odcinki:mocny?szablon('interwaly',minuty,{poziom,tempo:zPlanu.tempo}):[odcinek('bieg',minuty*60,{intensywnosc:'spokojnie',rola:'plan'})]})
      alternatywa=zrob('spacer',ileMin(30))
    }else{
      dlaczego.push('to trening zapisany w planie na dziś'+(samopoczucie==='dobrze'?', a Ty czujesz się dobrze':''))
      glowna=zrob('plan',planMin,{zPlanu:true,metry:zPlanu.metry,opisPlanu:zPlanu.opis,tempo:zPlanu.tempo,odcinki:[odcinek('bieg',planMin*60,{rola:'plan',opis:zPlanu.opis,tempo:zPlanu.tempo})]})
      alternatywa=zrob(samopoczucie==='srednio'?'marszobieg':'spacer',ileMin(30))
    }
  }else{
    dlaczego.push(zPlanu?'wolisz dziś bieg bez planu':'w planie nie ma dziś treningu'+(s.najblizszy?', najbliższy jest '+opisDnia(s.najblizszy.data,s.dzis):''))
    if(s.bieganDzis)dlaczego.push('dziś był już jeden bieg, więc drugi tylko lekki')
    const m=ileMin(samopoczucie==='srednio'||s.mocnyNiedawno||s.bieganDzis?Math.min(typowe,30):typowe)
    if(s.mocnyNiedawno)dlaczego.push('po wczorajszym mocniejszym treningu wystarczy krótko i luźno')
    glowna=zrob('swobodny',m);alternatywa=zrob(samopoczucie==='srednio'?'spacer':'marszobieg',ileMin(30))
  }
  if(zyczenie==='krocej')glowna={...glowna,minuty:Math.max(10,Math.round(glowna.minuty*.7)),odcinki:glowna.rodzaj==='plan'?glowna.odcinki:szablon(glowna.rodzaj,Math.max(10,Math.round(glowna.minuty*.7)),{poziom,tempo:glowna.tempo})}
  if(zyczenie==='dluzej'&&ograniczenia==='pelny'&&samopoczucie!=='slabo')glowna={...glowna,minuty:Math.round(glowna.minuty*1.25),odcinki:glowna.rodzaj==='plan'?glowna.odcinki:szablon(glowna.rodzaj,Math.round(glowna.minuty*1.25),{poziom,tempo:glowna.tempo})}
  return {...glowna,alternatywa:alternatywa&&alternatywa.rodzaj!==glowna.rodzaj?{...alternatywa,dlaczego:['to łagodniejsza albo inna opcja na dziś']}:null}
}
const SLOWNICZEK={interwaly:'Interwały to krótkie, mocniejsze odcinki przedzielone spokojnym truchtem.',marszobieg:'Marszobieg to na zmianę trucht i marsz, bez zadyszki.',powrot:'Zaczynamy od krótkich odcinków truchtu przedzielonych marszem.',swobodny:'Bieg swobodny to tempo, przy którym możesz normalnie rozmawiać.'}
function przebieg(p){
  const praca=p.odcinki.filter(o=>o.rola==='praca'),trucht=p.odcinki.filter(o=>o.typ==='bieg'&&!o.rola)
  if(p.rodzaj==='interwaly'||p.rodzaj==='skrocony'&&praca.length)return '10 minut spokojnej rozgrzewki, '+praca.length+' razy po '+min(praca[0].sekundy)+' min mocniej z przerwą '+min(p.odcinki.find(o=>o.rola==='przerwa').sekundy)+' min w truchcie i 10 minut schłodzenia'
  if(p.rodzaj==='marszobieg'||p.rodzaj==='powrot')return '5 minut marszu na rozgrzewkę, '+trucht.length+' razy '+min(trucht[0].sekundy)+' min truchtu i '+min(p.odcinki.find((o,i)=>i>0&&o.typ==='marsz'&&!o.rola).sekundy)+' min marszu, na koniec 5 minut marszu'
  if(p.rodzaj==='plan')return (p.metry?km(p.metry)+', ':'')+(p.opisPlanu??'')
  if(p.rodzaj==='spacer')return 'równy, spokojny marsz, bez liczenia tempa'
  return 'równo i spokojnie, w tempie rozmowy'
}
// Zdanie propozycji. krotko: jedna myśl; w przeciwnym razie z uzasadnieniem i z alternatywą.
export function opisz(p,{poziom=1,gadatliwosc=2}={}){
  const glowne='Proponuję: '+p.tytul+', około '+p.minuty+' minut'+(gadatliwosc>=2||p.rodzaj==='plan'?' ('+przebieg(p)+')':'')+'.'
  const tempo=p.tempo?' Tempo mocnych odcinków z planu: '+naKm(p.tempo[0])+' do '+naKm(p.tempo[1])+'.':['interwaly','skrocony'].includes(p.rodzaj)&&p.odcinki.some(o=>o.rola==='praca')?' Mocne odcinki na odczucie: wyraźnie szybciej, ale równo, bez sprintu.':''
  const czemu=gadatliwosc>=2&&p.dlaczego.length?' Dlaczego: '+p.dlaczego.join('; ')+'.':gadatliwosc===1&&p.dlaczego.length?' Bo '+p.dlaczego[0]+'.':''
  const slowo=poziom===0&&SLOWNICZEK[p.rodzaj]?' '+SLOWNICZEK[p.rodzaj]:''
  const alt=p.alternatywa?' Druga opcja: '+p.alternatywa.tytul+', około '+p.alternatywa.minuty+' minut.':''
  return glowne+tempo+slowo+czemu+alt+' Pasuje?'
}
// Zlecenie dla integratora (Native Run albo przyszłe prowadzenie). Wiesław niczego nie uruchamia sam.
export function zlecenie(p,{zatwierdzone}){
  return Object.freeze({kontrakt:KONTRAKT_AKTYWNOSCI,rodzaj:p.rodzaj,tytul:p.tytul,minuty:p.minuty,zPlanu:p.zPlanu,zmieniaPlan:false,zatwierdzone,
    odcinki:p.odcinki.map((o,i)=>Object.freeze({nr:i+1,typ:o.typ,rola:o.rola??null,sekundy:o.sekundy,intensywnosc:o.intensywnosc??null,tempo:o.tempo?{od:o.tempo[0],do:o.tempo[1],jednostka:'s/km',zrodlo:'plan'}:null,opis:o.opis??null}))})
}
export const poZatwierdzeniu=p=>'Umowa stoi: '+p.tytul+', około '+p.minuty+' minut. '+(p.rodzaj==='spacer'?'Idź swoim krokiem.':'Zacznij spokojnie, pierwsze minuty mają być łatwe.')+' Plan w kalendarzu zostaje bez zmian. Daj znać, jak wrócisz.'
// Podsumowanie po aktywności. wynik: kontrakt wieslaw-wynik-aktywnosci-v1 od gospodarza albo ostatni wpis z dziennika. Niczego nie dopowiadamy.
export function podsumuj(wynik,p=null){
  if(!wynik)return 'Nie widzę jeszcze dzisiejszej aktywności w dzienniku, więc liczb nie podam. Powiedz po prostu, jak poszło i jak się czujesz.'
  const cz=[]
  if(wynik.metry>0)cz.push(km(wynik.metry))
  if(wynik.sekundy>0)cz.push(min(wynik.sekundy)+' min')
  const t=wynik.pomiarPewny===false?null:wynik.metry>=1000&&wynik.sekundy>0&&wynik.typ!=='marsz'?naKm(wynik.sekundy*1000/wynik.metry):null
  const plan=p&&wynik.sekundy>0?(Math.abs(min(wynik.sekundy)-p.minuty)<=Math.max(3,p.minuty*.15)?' Wyszło tak, jak się umawialiśmy.':min(wynik.sekundy)<p.minuty?' Krócej, niż się umawialiśmy, i to też jest w porządku.':' Dłużej, niż się umawialiśmy.'):''
  return 'Zrobione'+(cz.length?': '+cz.join(' w ')+(t?', średnio '+t:'')+'.':'.')+(wynik.pomiarPewny===false?' Pomiar był miejscami niepewny, więc tempa nie oceniam.':'')+(wynik.przerwana?' Aktywność została przerwana przed końcem.':'')+plan+' Jak się czujesz po wszystkim?'
}
