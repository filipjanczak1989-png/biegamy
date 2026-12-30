// Jeden trening z dziennika: co się w nim wydarzyło, jak ma się do planu, do poprzednich takich samych i do odczucia osoby.
// Pełny rozbiór (sport-pro.mjs) potrzebuje okrążeń z zegarka. Większość wpisów ich nie ma: ktoś zapisał dystans i czas. Wiesław odpowiadał wtedy
// „nie widzę jednostki, która ma zapisane okrążenia”, chociaż miał przed sobą plan, dziennik i odczucie. Tu mówi to, co z nich wynika.
// Zasady te same co wszędzie: każda liczba jest z danych, przypuszczenie jest nazwane przypuszczeniem, a punktem odniesienia są własne
// wcześniejsze treningi osoby, nie tabele. Odczucia czyta wyłącznie we własnej rozmowie osoby i takiej odpowiedzi nie zapisuje.
import {BIEGI,tempoBiegu,porownywalneTempo,zPlanu as wDzienniku} from '../rodzaje.mjs'
import {zCzego} from './tempo.mjs'
import {dataSlowami,naDzien,plaski,przesun,zasadaTreningu} from './lokalne.mjs'
import {dzienZTekstu} from './jezyk.mjs'

// podobny: jaka różnica dystansu to wciąż taki sam trening. tyle: różnica tempa (s/km), której nie nazywamy zmianą. skrot i nadmiar: ile procent
// planu to jeszcze „zgodnie”. poprzednich: z iloma wcześniejszymi porównujemy. wpisow: jak daleko w dziennik sięga jedno pytanie.
export const PROGI_TRENINGU=Object.freeze({podobny:.25,tyle:3,skrot:95,nadmiar:107,poprzednich:3,wpisow:40,dniPoMocnym:2})
export const ODCZUCIA={great:'świetnie',good:'dobrze',mid:'średnio',bad:'ciężko'}
const MOCNE=new Set(['Interwały','Tempo','Podbiegi','Progresja','Fartlek','Start','Długi','Trening mieszany'])

// Rodzaj treningu w pytaniu. dziennik: nazwa we wpisie, jak: dopełnienie w zdaniu „nie widzę …”.
const RODZAJ=[[/\brytm/,'Rytmy','rytmów'],[/\binterwal|\bodcink|\bpowtorzeni/,'Interwały','interwałów'],[/\bpodbieg/,'Podbiegi','podbiegów'],[/\bdlug\w* (\w+ )?bieg|\bbieg\w* dlug|\bwybiegan|\bdlugim\b/,'Długi','długiego biegu'],
  [/\bspokojn|\brozbiegan|\bregeneracyjn\w* bieg/,'Spokojny','spokojnego biegu'],[/\bbieg\w* ciagl|\bciagl\w* bieg|\btempow/,'Tempo','biegu ciągłego'],[/\bprogresj/,'Progresja','progresji'],[/\bfartlek/,'Fartlek','fartleku'],
  [/\brower|\bjazd\w* na/,'Rower','roweru'],[/\bsilow|\bsilown|\bsil[aey]\b/,'Trening siłowy','treningu siłowego'],[/\bmobilnos|\bjog/,'Joga i mobilność','mobilności'],[/\bspacer/,'Spacer','spaceru'],[/\bplywan|\bbasen/,'Pływanie','pływania']]
const O_BIEGU=/\bbieg(|u|iem|i|ow\w*|ami|ach|ani\w*)\b|\b(po|prze)?bieg(l|al)\w*|\bprzebiezk/
const SERIE=new Set(['Interwały','Rytmy','Podbiegi','Fartlek']),rodzajZ=t=>RODZAJ.find(([r])=>r.test(t))?.[1]??null
const DNI_W=['w niedzielę','w poniedziałek','we wtorek','w środę','w czwartek','w piątek','w sobotę']

const TRENING=/\b(trening|bieg|biega|biegl|jednostk|wybiegan|rozbiegan|rytm|interwal|podbieg|progresj|fartlek|rower|silow|mobilnos|wpis)\w*/
const OBCE=/\bworld|\bwirtualn|\bswietlik|\bzajec|\bstudi|\bstanowisk|\bjedz|\bjadl|\bkalori|\bposil|\bspal|\bsen\b|\bsnu\b|\bwypil|\brekord|\bzyciow|\bpodcast|\braport|\bstartu\b|\bzawod(?!ni)|\bform[aey]\b|\bprognoz|\bzgod(a|y|e|ami)?\b|\bzapisz|\bdodaj|\bprzesun|\bprzeloz|\bzaplanuj|\bnapisz|\btrener\w* (napisal|odpisal|skomentowal|odpowiedzial)/
const OBCE_OKRES=/\bworld|\bwirtualn|\bzajec|\bstudi|\bjedz|\bjadl|\bkalori|\bposil|\bspal|\bsen\b|\bpodcast|\bkadr|\bzespol|\bzawodnicy|\bgrup/
const PRZYSZLE=/\bjutr|\bpojutrz|\bprzyszl|\bnastepn|\bbede\b|\bbedzie|\bmam (dzis |jutro )?w planie/
const OCEN=/\bprzeanaliz\w*|\banaliz\w*|\brozbierz|\brozloz\w*|\boce(n|ni|nic|nisz|na|ny|nie)\b|\bomow\w*|\bcos powiesz o\b|\bco (sadzisz|myslisz|powiesz) o\b/
const JAK_BYLO=/\bjak\b.*\b(poszl\w*|poszedl\w*|wyszl\w*|wyszedl\w*|wypadl\w*|wygladal\w*|bylo)\b/
const DOBRZE_ZLE=/\bco\b.*\b(dobrze|dobre|fajnie)\b.*\b(zle|slab\w*|gorzej|nie)\b/
const ZGODNIE=/\b(zgodn\w* z planem|wedlug planu|tak jak w planie|jak w planie|wykonal\w* plan|zrobil\w* (to, )?co (trzeba|mial\w*|bylo))\b/
const POROWNAJ=/\b(porown\w*|zestaw\w*)\b/,ZA_SZYBKO=/\b(za|zbyt) (szybk|mocn|ostr)\w*/,SPOKOJNE=/\bspokojn|\brozbiegan|\blekk\w* bieg|\blatw\w* bieg|\bregeneracyjn/
const O_ODCZUCIU=/\bjak sie czul\w*|\bjak (mi )?sie (bieglo|biegalo)\b|\b(odczuci|samopoczuci)\w*/,BYLO_CIEZKO=/\b(kiedy|ktory|ktore|ktorym|po ktorym)\b.*\b(ciezk|najgorz|zle sie|slab)\w*/,BEZ_ODCZUCIA=/\b(bez|brak\w*|nie (ma|mam|wpisal\w*|ocenil\w*))\b.*\b(odczuci|samopoczuci|ocen)\w*/
const KIEDY_OSTATNIO=/\bkiedy\b.*\b(ostatni\w*|robil\w*|biegl\w*|biegal\w*|mial\w*|jechal\w*)\b/
const TREND_TEMPA=/\btemp\w*\b.*\b(trend|zmieni\w*|popraw\w*|rosni\w*|spada\w*|coraz)\b|\b(trend|zmieni\w*|popraw\w*|coraz)\b.*\btemp\w*|\bbiegam (coraz )?(szybciej|wolniej)\b/

const PRZY_WPISIE='Twoje słowa o tym treningu są przy wpisie w „Dziennik treningów”.'
const MIESIACE=[[/\bstycz/,'styczeń','styczniu'],[/\blut(y|ego|ym)\b/,'luty','lutym'],[/\bmar(zec|ca|cu)\b/,'marzec','marcu'],[/\bkwie(cien|tn)/,'kwiecień','kwietniu'],[/\bmaj(a|u)?\b/,'maj','maju'],[/\bczerw(iec|ca|cu)\b/,'czerwiec','czerwcu'],
  [/\blip(iec|ca|cu)\b/,'lipiec','lipcu'],[/\bsierp/,'sierpień','sierpniu'],[/\bwrze(sien|sn)/,'wrzesień','wrześniu'],[/\bpazdziernik/,'październik','październiku'],[/\blistopad/,'listopad','listopadzie'],[/\bgrud(zien|n)/,'grudzień','grudniu']]
const PODSUMUJ=/\b(podsumuj|podsumowani|raport)\w*/,JAK_OKRES=/\bjak\b.*\b(idzie|leci|wyglada|wygladal|poszedl|minal|mija|wypadl|stoj)\w*\b/
const CO_POPRAWIC=/\b(co|nad czym|w czym)\b.*\b(popraw\w*|pracowac|robic lepiej|robie zle)\b/

export function regulyTreningu({wynik,tempo,ile,lp,srednia,km,czas,opisSygnalu}){
  const L=n=>({tresc:n,zrodlo:'lokalna'}),zTempem=w=>w.grupa==='bieg'&&w.metry>0&&w.czas>0
  // Tempo zaokrąglamy, zanim policzymy różnicę. Człowiek odejmie to, co widzi na ekranie, i ma mu wyjść to samo.
  const tempoW=w=>Math.round(tempoBiegu(w)),wOstatnich=n=>n===1?'W jedynym wpisie':'W ostatnich '+n+' wpisach'
  const nazwa=(w,j)=>j?.typ??(w.grupa==='bieg'?w.rodzaj?(['Spokojny','Długi'].includes(w.rodzaj)?w.rodzaj+' bieg':w.rodzaj):'Bieg':w.rodzaj??'Trening')
  const liczby=w=>[w.metry?km(w.metry):null,w.czas?czas(w.czas):null,zTempem(w)?tempo(tempoW(w))+zCzego(w):null].filter(Boolean).join(', ')

  // Wpisy od najnowszego. Pierwsza strona ma dziesięć, następne dochodzą tylko wtedy, gdy pytanie sięga dalej.
  async function wpisy(d,{do:koniec=null,ile:tyle=10}={}){
    const s=await d('ostatnie-treningi')
    if(!Array.isArray(s?.treningi))return null
    const l=[...s.treningi]
    while(l.length&&l.length%10===0&&l.length<PROGI_TRENINGU.wpisow&&(koniec?l.at(-1).dzien>=koniec:l.length<tyle)){
      const dalej=await d('dziennik-dalej',l.length)
      if(!dalej?.treningi?.length)break
      l.push(...dalej.treningi)
    }
    return l
  }
  // Jednostka planu, którą ten wpis wykonał. Tydzień wpisu, najwyżej osiem tygodni wstecz.
  async function jednostka(d,w){
    const p=await d('plan-tygodnia')
    if(!p?.od)return {p:null,j:null}
    const wstecz=w.dzien>=p.od?0:Math.ceil((Date.parse(p.od)-Date.parse(w.dzien))/604800000),t=wstecz?wstecz>8?null:await d('plan-wstecz',wstecz):p
    const l=(t?.jednostki??[]).filter(x=>x.data===w.dzien&&x.stan==='wykonany')
    return {p,t,j:l.find(x=>w.rodzaj&&wDzienniku(x.typ)===w.rodzaj)??(w.grupa==='bieg'?l.find(x=>x.metry>0||BIEGI.includes(wDzienniku(x.typ))):l[0])??null}
  }
  // Odczucie z dziennika albo z okrążeń. Tylko własna rozmowa: trener czyta odczucia na ekranie osoby, jeśli dostał ten zakres.
  async function odczucie(d,w,j){
    if(d.trener)return null
    const strona=await d('odczucia'),x=strona?.wpisy.find(y=>y.dzien===w.dzien&&(y.metry??null)===(w.metry??null)&&y.feel)
    if(x)return {feel:x.feel}
    const o=j?.id!=null&&Array.isArray(j.odcinki)?await d('odcinki-tetno',j.id):null
    return o?.odczucie?{feel:o.odczucie}:null
  }
  // O który trening chodzi: dzień i rodzaj ze słów, a bez nich ostatni wpis. „Ostatni bieg” to ostatni bieg, także gdy potem była mobilność.
  // Zwraca {w,l} albo {brak} z gotowym zdaniem.
  async function ktory(d,t,slowa){
    const minal=dzienZTekstu(slowa+' byl',d.dzis),data=dataSlowami(slowa,d.dzis),dzien=minal?.dzien??(data&&data<=d.dzis?data:null),rodzaj=RODZAJ.find(([r])=>r.test(t))??null
    const bieg=!rodzaj&&O_BIEGU.test(t),czego=rodzaj?.[2]??(bieg?'biegu':'treningu')
    const l=await wpisy(d,{do:dzien,ile:rodzaj||bieg?20:10})
    if(!l)return null
    if(!l.length)return {brak:'W dzienniku nie '+(d.trener?'ma':'masz')+' jeszcze żadnego treningu.'}
    const pasuje=w=>(!dzien||w.dzien===dzien)&&(!rodzaj||w.rodzaj===rodzaj[1])&&(!bieg||w.grupa==='bieg'),w=l.find(pasuje)
    if(w)return {w,l,dzien,rodzaj}
    // Dzień się zgadza, a rodzaj nie: mówimy, co tego dnia było, zamiast brać inny trening po cichu.
    const tegoDnia=dzien&&l.find(x=>x.dzien===dzien)
    if(tegoDnia)return {w:tegoDnia,l,dzien,rodzaj,inny:'W dzienniku z tego dnia nie widzę '+czego+', jest za to inny trening.'}
    const o=l[0],ostatni=' Ostatni wpis: '+o.dzien+', '+nazwa(o)+(liczby(o)?', '+liczby(o):'')+'.'
    const zapisany=dzien===d.dzis&&!rodzaj&&l.find(x=>!bieg||x.grupa==='bieg')
    if(zapisany)return {w:zapisany,l,dzien:null,rodzaj,inny:'Dzisiejszego '+czego+' nie ma jeszcze w dzienniku, więc mówię o ostatnim zapisanym.'}
    return {rodzaj,brak:(dzien?'Z dnia '+dzien+' nie masz wpisu w dzienniku'+(rodzaj?', więc nie ocenię '+czego:'')+'.':wOstatnich(l.length)+' nie widzę '+czego+'.')+ostatni}
  }
  // Wcześniejsze takie same treningi: z planu po nazwie jednostki, a gdy trening był spoza planu, po rodzaju z dziennika.
  async function poprzednie(d,w,j,l){
    const podobny=x=>x.metry>0&&Math.abs(x.metry-w.metry)<=w.metry*PROGI_TRENINGU.podobny
    if(j){
      const r=await d('jednostka',j.typ),k=(r?.wykonania??[]).filter(x=>x.data<w.dzien&&x.metry>0&&x.sekundy>0).map(x=>({dzien:x.data,metry:x.metry,czas:x.sekundy,grupa:'bieg'}))
      if(k.length)return k.sort((a,b)=>a.dzien<b.dzien?1:-1).filter(podobny)
    }
    return l.filter(x=>x.dzien<w.dzien&&x.rodzaj&&x.rodzaj===w.rodzaj&&zTempem(x)&&podobny(x))
  }
  const zOkrazeniami=async(d,j)=>j?.id!=null&&Array.isArray(j.odcinki)&&(await d('odcinki',j.id))?.wpisy?.length>=3
  const nastepny=async(d,p)=>{
    if(!p)return null
    const mozliwe=k=>(k?.jednostki??[]).filter(j=>j.data>=p.dzis&&j.stan!=='odpoczynek'&&j.stan!=='wykonany'&&j.stan!=='niewykonany').sort((a,b)=>a.data<b.data?-1:1)
    const j=mozliwe(p)[0]??mozliwe(await d('plan-dalej'))[0]
    return j?{j,kiedy:j.data===p.dzis?'dziś':j.data===przesun(p.dzis,1)?'jutro':j.data,mocny:MOCNE.has(wDzienniku(j.typ))}:null
  }

  // Opowieść o jednym treningu. krotko: „jak poszło”, bez ogólnych zastrzeżeń. zgodnie: pytanie o zgodność z planem zaczyna się od tak albo nie.
  async function opowiedz(d,{w,l,inny},{krotko=false,zgodnie=false}={}){
    const W=wynik(d.trener),{p,t,j}=await jednostka(d,w),bieg=zTempem(w),T=bieg?tempoW(w):null
    if(inny)W.U(inny)
    const procent=j?.metry>0&&w.metry>0?Math.round(w.metry/j.metry*1000)/10:j?.minuty>0&&w.czas>0?Math.round(w.czas/60/j.minuty*1000)/10:null
    const zgodny=procent!==null&&procent>=PROGI_TRENINGU.skrot&&procent<=PROGI_TRENINGU.nadmiar
    W.F((zgodnie?j?procent===null?'Trening jest zrobiony. ':zgodny?'Tak. ':'Nie do końca. ':'Tego treningu nie ma w planie. ':'')+nazwa(w,j)+' z '+w.dzien+': '+(liczby(w)||'bez dystansu i czasu')+'.')
    if(j&&procent!==null){
      const r=j.metry>0?Math.abs(w.metry-j.metry):Math.abs(w.czas-j.minuty*60),oIle=j.metry>0?km(r):Math.round(r/60)+' min',plan=j.metry>0?km(j.metry):j.minuty+' min'
      W.F('Plan: '+plan+(zgodny?', czyli zrobione zgodnie z nim.':', zrobione '+procent.toLocaleString('pl-PL')+'%, o '+oIle+(procent<100?' mniej.':' więcej.')))
    }else if(!j&&t?.jednostki?.length&&!zgodnie)W.F('Nie ma go w planie.')
    // Tempo wobec zadanego: tylko gdy cały trening to jeden odcinek. Średnia z rozgrzewki, powtórzeń i przerw nie mówi nic o powtórzeniach.
    const o=j?.odcinki??[],jeden=o.length===1&&(o[0].powtorzenia??1)===1&&o[0].tempo>0?o[0]:null,serie=o.some(x=>(x.powtorzenia??1)>1)
    let szybciej=0
    if(bieg&&jeden){
      const [szybki,wolny]=[Math.min(jeden.tempo,jeden.tempoDo??jeden.tempo),Math.max(jeden.tempo,jeden.tempoDo??jeden.tempo)],zadane=jeden.tempoDo?czas(szybki)+' do '+tempo(wolny):tempo(szybki)
      szybciej=Math.round(T<szybki?szybki-T:T>wolny?wolny-T:0)
      W.F('Zadane tempo: '+zadane+'. Średnia wyszła '+(Math.abs(szybciej)<=PROGI_TRENINGU.tyle?'w tym zakresie.':'o '+Math.abs(szybciej)+' s/km '+(szybciej>0?'szybsza.':'wolniejsza.')))
    }
    const dawne=bieg?(await poprzednie(d,w,j,l)).slice(0,PROGI_TRENINGU.poprzednich):[],P=porownywalneTempo(bieg?[w,...dawne]:[]),r=dawne.length?P.jedno(w)-P.razem(dawne):null
    if(r!==null)W.F((dawne.length===1?'Poprzedni taki trening ('+dawne[0].dzien+'): '+tempo(P.razem(dawne)):'Poprzednie '+dawne.length+' takie treningi: średnio '+tempo(P.razem(dawne)))+P.jak+'. Ten '+(Math.abs(r)<=PROGI_TRENINGU.tyle?'w podobnym tempie.':'o '+Math.abs(r)+' s/km '+(r<0?'szybszy.':'wolniejszy.')))
    const f=await odczucie(d,w,j)
    if(f){W.zdrowie();W.F('Twoje odczucie: '+ODCZUCIA[f.feel]+'.')}
    // Co z tego wynika. Najwyżej jedno przypuszczenie, zawsze z liczbą albo wpisem, z którego wychodzi.
    const przed=l.find(x=>x.dzien<w.dzien&&x.dzien>=przesun(w.dzien,-PROGI_TRENINGU.dniPoMocnym)&&MOCNE.has(x.rodzaj)),spokojny=w.rodzaj==='Spokojny'||j?.typ==='Spokojny bieg'
    if(spokojny&&szybciej>PROGI_TRENINGU.tyle)W.H('Spokojny bieg wyszedł szybciej, niż był zadany. Łatwe dni mają zostać łatwe, żeby na mocne starczyło nóg.')
    else if(f?.feel==='bad'&&przed)W.H('Było ciężko, a '+(przed.dzien===przesun(w.dzien,-1)?'dzień':'dwa dni')+' wcześniej stoi mocny trening ('+nazwa(przed)+'). Nogi mogły jeszcze nie odpocząć.')
    else if(f?.feel==='bad'&&r!==null&&r<-PROGI_TRENINGU.tyle)W.H('Tempo było szybsze niż zwykle, więc ciężej też ma prawo być. Gdy powtórzy się w zwykłym tempie, warto o tym porozmawiać.')
    else if(f?.feel==='bad'&&r!==null&&r<=PROGI_TRENINGU.tyle)W.H('Tempo było takie jak zwykle, a wysiłek cięższy. Po jednym treningu to jeszcze nic nie znaczy, powtórzone już tak.')
    else if(r!==null&&r>10&&przed)W.H('Wolniej niż zwykle, a '+(przed.dzien===przesun(w.dzien,-1)?'dzień':'dwa dni')+' wcześniej był mocny trening ('+nazwa(przed)+'). To może być zwykłe zmęczenie.')
    else if(['great','good'].includes(f?.feel)&&zgodny&&!(r>10))W.H('Zrobione zgodnie z planem i z zapasem w nogach. Tak ma to wyglądać.')
    const n=w.dzien>=przesun(d.dzis,-3)?await nastepny(d,p):null
    if(n)W.R('Następny w planie: '+n.kiedy+' '+n.j.typ+(n.j.metry?' '+km(n.j.metry):n.j.minuty?' '+n.j.minuty+' min':'')+'.'+(f?.feel==='bad'&&n.mocny?' Zacznij spokojniej, niż planujesz. Jeśli nogi dalej będą ciężkie, skróć'+(p.sam?' go':' i napisz trenerowi')+'.':''))
    if(serie&&bieg)W.B('Średnia z całości zawiera rozgrzewkę i przerwy, więc nie powiem, jak wyszły powtórzenia. '+W.t('Do tego potrzebuję okrążeń z zegarka.','Okrążeń tego treningu nie widzę.'))
    if(!krotko&&!f&&!d.trener)W.B('Nie mam Twojego odczucia po tym treningu. Dopiszesz je przy wpisie w „Dziennik treningów”.')
    if(!krotko)W.G('To jeden trening. O formie mówi dopiero kilka podobnych z rzędu.')
    return W.koniec()
  }

  async function porownanie(d,t,slowa){
    const rodzaj=RODZAJ.find(([r])=>r.test(t)),W=wynik(d.trener)
    if(!rodzaj||/\b(dwa|dwoch|ostatnie dwa) \w*/.test(t)&&!rodzaj){
      const l=(await wpisy(d))?.filter(zTempem)
      if(!l)return null
      if(l.length<2){W.F('Mam '+ile(l.length,'bieg','biegi','biegów')+' z dystansem i czasem, więc nie ma czego zestawić.');return W.koniec()}
      const [a,b]=l,P=porownywalneTempo([a,b]),r=P.jedno(a)-P.jedno(b)
      for(const x of [a,b])W.F(nazwa(x)+' z '+x.dzien+': '+liczby(x)+'.')
      const dystans=a.metry-b.metry
      W.F('Nowszy był '+(Math.abs(dystans)<100?'tak samo długi':'o '+km(Math.abs(dystans))+(dystans>0?' dłuższy':' krótszy'))+' i '+(Math.abs(r)<=PROGI_TRENINGU.tyle?'w podobnym tempie':'o '+Math.abs(r)+' s/km '+(r<0?'szybszy':'wolniejszy'))+(P.jak&&', licząc tempo'+P.jak)+'.')
      if(a.rodzaj!==b.rodzaj)W.U('To dwa różne rodzaje treningu, więc różnica tempa sama z siebie o niczym nie świadczy.')
      const o=d.trener?null:await d('odczucia'),czuje=x=>o?.wpisy.find(y=>y.dzien===x.dzien&&(y.metry??null)===(x.metry??null))?.feel
      if(czuje(a)&&czuje(b)){W.zdrowie();W.F('Twoje odczucia: '+ODCZUCIA[czuje(a)]+' po nowszym, '+ODCZUCIA[czuje(b)]+' po wcześniejszym.')}
      return W.koniec()
    }
    const l=((await wpisy(d,{ile:PROGI_TRENINGU.wpisow}))??[]).filter(x=>x.rodzaj===rodzaj[1]&&x.czas>0).slice(0,4)
    if(!l.length)return SERIE.has(rodzaj[1])||rodzaj[1]==='Rower'?null:{zdanie:'W ostatnich wpisach nie widzę '+rodzaj[2]+'.'}
    // Powtórzenia z zegarka porównuje reguła o interwałach, odcinek do odcinka.
    if(SERIE.has(rodzaj[1])&&await zOkrazeniami(d,(await jednostka(d,l[0])).j))return null
    for(const x of l)W.F(x.dzien+': '+liczby(x)+'.')
    const biegi=l.filter(zTempem)
    if(biegi.length<2){W.U('To jedyny taki trening w ostatnich wpisach, więc nie mam z czym porównać.');return W.koniec()}
    const P=porownywalneTempo(biegi),r=P.jedno(biegi[0])-P.razem(biegi.slice(1)),podobne=biegi.slice(1).every(x=>Math.abs(x.metry-biegi[0].metry)<=biegi[0].metry*PROGI_TRENINGU.podobny)
    W.F('Ostatni wobec '+(biegi.length===2?'poprzedniego':'średniej z poprzednich')+': '+(Math.abs(r)<=PROGI_TRENINGU.tyle?'podobne tempo':'o '+Math.abs(r)+' s/km '+(r<0?'szybciej':'wolniej'))+(P.jak&&', licząc tempo'+P.jak)+'.')
    if(!podobne)W.U('Te treningi miały różną długość, więc tempo porównuj ostrożnie.')
    if(SERIE.has(rodzaj[1]))W.B('To tempo całego treningu, z rozgrzewką i przerwami. Same powtórzenia porównam, gdy będą okrążenia z zegarka.')
    return W.koniec()
  }

  // „Czy biegam za szybko spokojne biegi?”: zadane tempo z planu, a gdy go nie ma, własne biegi i zwykły sprawdzian z rozmową.
  async function spokojneZaSzybko(d){
    const l=((await wpisy(d,{ile:PROGI_TRENINGU.wpisow}))??[]).filter(x=>x.rodzaj==='Spokojny'&&zTempem(x)).slice(0,8),W=wynik(d.trener)
    if(l.length<2){W.F('Spokojnych biegów z dystansem i czasem mam w ostatnich wpisach '+l.length+', a do odpowiedzi potrzebuję co najmniej dwóch.');W.R('Oznacz rodzaj biegu we wpisie, wtedy będę wiedział, które były spokojne.');return W.koniec()}
    const P=porownywalneTempo(l),T=l.map(P.jedno),p=await d('plan-tygodnia'),q=await d('plan-wstecz',1)
    W.F('Ostatnie '+ile(l.length,'spokojny bieg','spokojne biegi','spokojnych biegów')+': średnio '+tempo(P.razem(l))+P.jak+', od '+tempo(Math.min(...T))+' do '+tempo(Math.max(...T))+'.')
    const zadany=[...(p?.jednostki??[]),...(q?.jednostki??[])].filter(j=>j.typ==='Spokojny bieg').map(j=>j.odcinki?.length===1?j.odcinki[0]:null).find(o=>o?.tempo>0)
    if(zadany){
      const szybki=Math.min(zadany.tempo,zadany.tempoDo??zadany.tempo),za=T.filter(x=>x<szybki-PROGI_TRENINGU.tyle).length
      W.F('Zadane tempo zaczyna się od '+tempo(szybki)+'. Szybciej było '+za+' z '+l.length+'.')
      if(za>l.length/2)W.H('Większość spokojnych biegów jest szybsza, niż prosi plan. Łatwe dni przestają wtedy dawać odpoczynek.')
      W.R(za?'Na następnym spokojnym biegu pilnuj wolniejszego końca zakresu.':'Trzymaj tak dalej.')
      return W.koniec()
    }
    const seria=[...(p?.jednostki??[]),...(q?.jednostki??[])].flatMap(j=>j.odcinki??[]).filter(o=>(o.powtorzenia??1)>1&&o.metry>=400&&o.tempo>0)[0]
    if(seria)W.F('Interwały masz zadane po '+tempo(seria.tempo)+', więc spokojne biegi są wolniejsze o '+(P.razem(l)-seria.tempo)+' s/km.')
    W.B('Plan nie podaje tempa spokojnych biegów, więc z samych liczb nie rozstrzygnę, czy to za szybko.')
    W.R('Najprostszy sprawdzian: na spokojnym biegu da się swobodnie rozmawiać pełnymi zdaniami. Jeśli nie, zwolnij'+(p?.sam?'.':' i ustal z trenerem zakres tempa.'))
    W.RT('Dopisz zakres tempa do spokojnych biegów w planie, a powiem, które wyszły za szybko.')
    return W.koniec()
  }

  // Tempo spokojnych biegów w czasie: ostatnie cztery tygodnie wobec wcześniejszych. Tylko biegi, które ktoś nazwał spokojnymi.
  async function trendTempa(d){
    const l=((await wpisy(d,{ile:PROGI_TRENINGU.wpisow}))??[]).filter(x=>x.rodzaj==='Spokojny'&&zTempem(x)),granica=przesun(d.dzis,-28),nowe=l.filter(x=>x.dzien>granica),dawne=l.filter(x=>x.dzien<=granica)
    if(nowe.length<2||dawne.length<2)return null
    const W=wynik(d.trener),P=porownywalneTempo([...nowe,...dawne]),a=P.razem(nowe),b=P.razem(dawne),r=a-b
    W.F('Spokojne biegi z ostatnich czterech tygodni: '+nowe.length+', średnio '+tempo(a)+P.jak+'. Wcześniejsze '+dawne.length+' (od '+dawne.at(-1).dzien+'): średnio '+tempo(b)+'.')
    W.F(Math.abs(r)<=PROGI_TRENINGU.tyle?'Tempo spokojnych biegów stoi w miejscu.':'Spokojne biegi są o '+Math.abs(r)+' s/km '+(r<0?'szybsze.':'wolniejsze.'))
    W.B('Bez tętna nie powiem, czy to samo tempo kosztuje dziś mniej wysiłku.')
    W.R('Najpewniejszy sprawdzian to bieg testowy na stałym dystansie, raz na kilka tygodni.')
    return W.koniec()
  }

  // Odczucia: własne słowa osoby o własnych treningach. Trener pyta o nie na ekranie zawodnika, nie tutaj.
  async function odczucia(d,t,slowa){
    const o=await d('odczucia'),W=wynik(false)
    if(!o)return null
    const zOcena=o.wpisy.filter(x=>x.feel),opis=x=>nazwa(x)+' z '+x.dzien+(x.metry?', '+km(x.metry):'')
    if(BEZ_ODCZUCIA.test(slowa)&&/\bile\b|\bktor/.test(slowa)){
      const bez=o.wpisy.filter(x=>!x.feel)
      W.zdrowie()
      W.F(wOstatnich(o.wpisy.length)+' bez odczucia '+(bez.length?'jest '+bez.length+': '+bez.slice(0,5).map(opis).join('; ')+(bez.length>5?' i jeszcze '+(bez.length-5):'')+'.':'nie ma żadnego.'))
      if(bez.length)W.R('Dopiszesz je przy wpisie w „Dziennik treningów”. Jedno słowo wystarczy.')
      return W.koniec()
    }
    if(BYLO_CIEZKO.test(slowa)){
      const x=zOcena.find(y=>y.feel==='bad')
      W.zdrowie()
      W.F(x?'Ostatnio ciężko: '+opis(x)+'.':zOcena.length?'W ostatnich wpisach żaden trening nie ma odczucia „ciężko”.':'W ostatnich wpisach nie ma żadnego odczucia.')
      if(x?.notatka)W.F(PRZY_WPISIE)
      return W.koniec()
    }
    const k=await ktory(d,t,slowa)
    if(!k?.w)return k?.brak?{zdanie:k.brak}:null
    const x=o.wpisy.find(y=>y.dzien===k.w.dzien&&(y.metry??null)===(k.w.metry??null)),f=x?.feel?x:null
    W.zdrowie()
    W.F(f?opis(k.w)+': '+ODCZUCIA[f.feel]+'.':'Przy treningu z '+k.w.dzien+' ('+nazwa(k.w)+') nie ma Twojego odczucia.'+(zOcena[0]?' Ostatnie zapisane: '+opis(zOcena[0])+', '+ODCZUCIA[zOcena[0].feel]+'.':''))
    if(f?.notatka)W.F(PRZY_WPISIE)
    if(!f)W.R('Dopiszesz je przy wpisie w „Dziennik treningów”.')
    return W.koniec()
  }

  // „Jaki był mój najszybszy bieg w tym miesiącu?” Średnia z całego biegu, więc zwykle wygra trening z szybkimi odcinkami i to też jest powiedziane.
  async function najszybszy(d,slowa){
    const l=((await wpisy(d,{ile:PROGI_TRENINGU.wpisow}))??[]).filter(w=>zTempem(w)&&w.metry>=1000),nr=(new Date(d.dzis+'T12:00:00Z').getUTCDay()+6)%7
    const [od,kiedy]=/\btydzien|\btygodni/.test(slowa)?[przesun(d.dzis,-nr),'w tym tygodniu']:/\bmiesia/.test(slowa)?[d.dzis.slice(0,8)+'01','w tym miesiącu']:/\brok/.test(slowa)?[d.dzis.slice(0,5)+'01-01','w tym roku']:['','wśród ostatnich '+l.length+' biegów w dzienniku']
    const wOkresie=l.filter(x=>x.dzien>=od),P=porownywalneTempo(wOkresie),w=wOkresie.sort((a,b)=>P.jedno(a)-P.jedno(b))[0]
    if(!w)return {zdanie:kiedy[0].toUpperCase()+kiedy.slice(1)+' nie ma biegu z dystansem i czasem.'}
    const W=wynik(d.trener)
    W.F('Najszybszy bieg '+kiedy+': '+w.dzien+', '+nazwa(w)+', '+liczby(w)+'.')
    W.U('To średnia z całego biegu'+(P.jak&&', a biegi porównałem po tempie'+P.jak)+'. Wyniki na dystansach są w rekordach.')
    return W.koniec()
  }

  // „Które interwały wyszły najlepiej?”, gdy zegarek nie zapisał okrążeń: całe treningi tego rodzaju obok siebie. O samych powtórzeniach
  // to nie mówi, więc jest to powiedziane wprost.
  async function serieWCalosci(d,t){
    const [,rodzaj,czego]=RODZAJ.find(([r,n])=>SERIE.has(n)&&r.test(t))??RODZAJ.find(([,n])=>n==='Interwały')
    const l=((await wpisy(d,{ile:PROGI_TRENINGU.wpisow}))??[]).filter(w=>w.rodzaj===rodzaj&&zTempem(w)).slice(0,4)
    if(!l.length)return null
    const W=wynik(d.trener),P=porownywalneTempo(l),naj=[...l].sort((a,b)=>P.jedno(a)-P.jedno(b))
    W.F((l.length===1?'Jedyny taki trening w dzienniku':'Ostatnie treningi: '+rodzaj)+': '+l.map(w=>w.dzien+' '+km(w.metry)+' w '+tempo(P.jedno(w))).join('; ')+(P.jak&&'. Tempo liczę'+P.jak)+'.')
    if(l.length>1&&P.jedno(naj[0])<P.jedno(naj[1]))W.F('W całości najszybciej: '+naj[0].dzien+', '+tempo(P.jedno(naj[0]))+'.')
    W.G('W tym tygodniu nie widzę jednostki z planu, która ma zapisaną serię powtórzeń, więc to tempo całego treningu, razem z rozgrzewką i przerwami. Gdy w planie będzie plik z zegarka, powiem też, które powtórzenie było najlepsze.')
    if(l.length===1)W.U('Nie mam drugiego treningu '+czego+' do porównania.')
    return W.koniec()
  }

  // „Kiedy ostatnio robiłam podbiegi?”
  async function kiedyOstatnio(d,t){
    const rodzaj=RODZAJ.find(([r])=>r.test(t))
    if(!rodzaj)return null
    const l=await wpisy(d,{ile:PROGI_TRENINGU.wpisow}),x=l?.find(w=>w.rodzaj===rodzaj[1])
    if(!l?.length||!x&&rodzaj[1]==='Rower')return null
    return {zdanie:x?'Ostatnio '+x.dzien+': '+nazwa(x).toLowerCase()+(liczby(x)?', '+liczby(x):'')+'.':wOstatnich(l.length)+' dziennika nie widzę '+rodzaj[2]+'.'}
  }

  // „2 z 2” przy pięciu z ośmiu kilometrów brzmiało jak cały plan. Kontrakt Cloud II (KONTRAKT-REALIZACJA): gdzie jest niepełny dystans, tam pada też suma metrów.
  // Trening wykonany bez dystansu i trening bez rozliczenia nie wchodzą do sumy, bo nie wiadomo, ile w nich było.
  const dystansPlanu=l=>{
    const z=l.filter(j=>j.metry>0&&(j.stan==='niewykonany'||j.stan==='wykonany'&&j.wykonano?.metry>0)),plan=z.reduce((n,j)=>n+j.metry,0),bylo=z.reduce((n,j)=>n+(j.wykonano?.metry??0),0)
    return z.some(j=>j.stan==='wykonany'&&j.wykonano.metry/j.metry*100<PROGI_TRENINGU.skrot)?', dystansem '+km(bylo)+' z '+km(plan)+' ('+lp((bylo/plan*100).toFixed(1))+'%)':''
  }
  // Ten tydzień: co zrobione, co przed nami i na ile wyjdzie wobec celu. Dodawanie jest po stronie Wiesława.
  async function tydzien(d){
    const p=await d('plan-tygodnia'),r=await d('ostatnie-treningi')
    if(!p?.od||!r)return null
    const W=wynik(d.trener),c=d.trener?null:(await d('cel-tygodnia'))?.metry??null,m=r.bieg?.metry??0,n=r.bieg?.ile??0,plan=p.jednostki.filter(j=>j.stan!=='odpoczynek')
    const przedNami=plan.filter(j=>j.data>=p.dzis&&j.stan==='zaplanowany').sort((a,b)=>a.data<b.data?-1:1),za=plan.filter(j=>!przedNami.includes(j)),zrobione=za.filter(j=>j.stan==='wykonany').length,razem=m+przedNami.reduce((a,j)=>a+(j.metry??0),0)
    W.F((n?'W tym tygodniu: '+ile(n,'bieg','biegi','biegów')+', '+km(m):'W tym tygodniu nie ma jeszcze biegu w dzienniku')+(c?n?' z '+km(c)+' celu.':'. Cel: '+km(c)+'.':'.'))
    if(za.length)W.F('Z planu zrobione '+zrobione+' z '+za.length+dystansPlanu(za)+'.')
    if(przedNami.length)W.F(W.t('Przed Tobą','Przed nami')+': '+przedNami.map(j=>(j.data===p.dzis?'dziś':j.data===przesun(p.dzis,1)?'jutro':j.data)+' '+j.typ+(j.metry?' '+km(j.metry):j.minuty?' '+j.minuty+' min':'')).join(', ')+'.'+(razem>m?' Razem wyjdzie '+km(razem)+(c?razem>=c?', czyli cel zrobiony.':', do celu zabraknie '+km(c-razem)+'.':'.'):''))
    else if(c&&m)W.F(m>=c?'Cel tygodnia jest zrobiony.':'Do celu zostało '+km(c-m)+', a w planie nie ma już biegu.')
    const f=await d('forma'),pelne=(f?.tygodnie??[]).filter(x=>!x.trwa&&x.metry>0).slice(-2)
    if(pelne.length===2)W.F('Dwa poprzednie tygodnie: '+pelne.map(x=>km(x.metry)).join(' i ')+'.')
    const sygnal=(f?.sygnaly??[]).find(x=>opisSygnalu(x))
    if(sygnal){W.H('W danych widać: '+sygnal.rodzaj+' ('+opisSygnalu(sygnal)+').');W.R(p.sam?'Zatrzymaj na razie kilometry na tym poziomie.':'Powiedz o tym trenerowi, zanim dołożysz kilometrów.')}
    const nierozliczone=za.length-zrobione
    if(nierozliczone&&!sygnal)W.R('Nierozliczone: '+ile(nierozliczone,'trening','treningi','treningów')+'. Zaznacz przy '+(nierozliczone===1?'nim':'nich')+' w „Plan i wykonanie”, czy '+(nierozliczone===1?'się odbył.':'się odbyły.'))
    return W.koniec()
  }

  // Miesiąc z nazwy albo bieżący. „Podsumuj listopad” w grudniu to listopad, a nie „ten miesiąc wobec poprzedniego”.
  async function miesiac(d,slowa){
    const nr=MIESIACE.findIndex(([r])=>r.test(slowa)),teraz=+d.dzis.slice(5,7)-1,rok=+d.dzis.slice(0,4),wstecz=nr<0&&/\b(poprzedni|zeszl|ubiegl|minion)\w*/.test(slowa),mm=nr>=0?nr:wstecz?(teraz+11)%12:teraz,rr=mm>teraz?rok-1:rok
    const o=await d('okres','miesiac/'+(mm===teraz?d.dzis:rr+'-'+String(mm+1).padStart(2,'0')+'-15'))
    if(!o?.okres)return null
    const W=wynik(d.trener),a=o.okres,b=o.poprzedni,M=a.bieg.metry??0,P=b.bieg.metry??0,nazwa=MIESIACE[mm][1][0].toUpperCase()+MIESIACE[mm][1].slice(1)+' '+rr+(o.trwa?' do dziś':''),dawny=MIESIACE[(mm+11)%12][2]
    if(!a.bieg.ile){W.F((mm===8?'We ':'W ')+MIESIACE[mm][2]+' '+rr+' '+W.t('nie masz','zawodnik nie ma')+' biegów w dzienniku.');return W.koniec()}
    W.F(nazwa+': '+ile(a.bieg.ile,'bieg','biegi','biegów')+', '+km(M)+(a.najdluzszy?'. Najdłuższy: '+km(a.najdluzszy.metry)+' ('+a.najdluzszy.dzien+')':'')+'.')
    const plan=a.plan,za=(plan.jednostek??0)-(plan.przedNami??0)
    if(za>0)W.F('Z planu zrobione '+plan.wykonane+' z '+za+(plan.niewykonane?', opuszczone '+plan.niewykonane:'')+(plan.brakDanych?', nierozliczone '+plan.brakDanych:'')+'.')
    if(P){
      const w=M/P,taSama=o.trwa&&!o.poprzedniPelny?' w tych samych dniach':''
      W.F('W '+dawny+taSama+' było '+km(P)+', czyli teraz '+(Math.abs(w-1)<.03?'tyle samo.':w>=2?lp(w.toFixed(1))+' razy więcej.':(w>1?'o '+Math.round((w-1)*100)+'% więcej.':'o '+Math.round((1-w)*100)+'% mniej.')))
      if(w>=1.1&&w<2)W.H(W.t('Trenujesz więcej niż miesiąc wcześniej.','Zawodnik trenuje więcej niż miesiąc wcześniej.')+' To jeszcze nie znaczy, że szybciej: o tym powie start albo sprawdzian.')
      else if(w<=.9)W.H('Kilometrów było mniej niż miesiąc wcześniej. Jeśli to nie był plan, warto sprawdzić dlaczego.')
    }else W.U('W '+dawny+' dziennik jest pusty, więc nie mam z czym porównać.')
    if(a.ctl!=null&&b.ctl!=null)W.F('Forma (CTL) na koniec: '+lp(a.ctl)+', miesiąc wcześniej '+lp(b.ctl)+'.')
    const rekordy=((await d('rekordy'))?.rekordy??[]).filter(x=>x.dzien>=a.od&&x.dzien<=a.do)
    for(const x of rekordy)W.F('Rekord: '+x.dystans+' '+czas(x.czas)+' ('+x.dzien+').')
    if(o.trwa){const s=await d('starty'),x=(s?.starty??[]).filter(y=>y.dzien>=s.dzis).sort((p,q)=>p.dzien<q.dzien?-1:1)[0];if(x)W.F('Najbliższy start: '+x.nazwa+', '+x.dzien+', '+km(x.metry)+'.')}
    if(!rekordy.length)W.R('Jeśli chcesz wiedzieć, czy biegasz szybciej, ustal'+W.t(' z trenerem','')+' sprawdzian na stałym dystansie.')
    return W.koniec()
  }

  // „Co mam poprawić?”: najwyżej trzy rzeczy, które widać w liczbach. Gdy nic nie odstaje, mówi to wprost, zamiast szukać na siłę.
  async function coPoprawic(d){
    const W=wynik(d.trener),o=await d('okres','miesiac'),f=await d('forma'),l=(await wpisy(d,{ile:20}))??[],p=await d('plan-tygodnia')
    if(!o&&!f)return null
    if(!l.length)return {zdanie:W.t('W dzienniku nie masz jeszcze żadnego treningu.','W dzienniku nie ma jeszcze żadnego treningu.')}
    let ileRzeczy=0
    const rzecz=(fakt,rada)=>{if(ileRzeczy<3){ileRzeczy++;W.F(fakt);W.R(rada)}}
    const plan=o?.okres.plan,za=(plan?.jednostek??0)-(plan?.przedNami??0),bez=(plan?.niewykonane??0)+(plan?.brakDanych??0),sygnal=(f?.sygnaly??[]).find(x=>opisSygnalu(x))
    if(sygnal)rzecz('Obciążenie: w danych widać '+sygnal.rodzaj+' ('+opisSygnalu(sygnal)+').','Zacznij od tego: zatrzymaj kilometry na obecnym poziomie'+(p?.sam?'.':' i ustal z trenerem lżejszy tydzień.'))
    if(za>=4&&bez/za>=.2)rzecz('Plan: w tym miesiącu '+bez+' z '+za+' treningów opuszczonych albo nierozliczonych.','Lepiej mniejszy plan zrobiony w całości niż duży z dziurami'+(p?.sam?'.':'. Powiedz trenerowi, które dni wypadają najczęściej.'))
    const spokojne=l.filter(x=>x.rodzaj==='Spokojny'&&zTempem(x)),zadany=(p?.jednostki??[]).filter(j=>j.typ==='Spokojny bieg').map(j=>j.odcinki?.length===1?j.odcinki[0]:null).find(x=>x?.tempo>0)
    if(zadany&&spokojne.length>=3){const szybki=Math.min(zadany.tempo,zadany.tempoDo??zadany.tempo),P=porownywalneTempo(spokojne),zaSzybkie=spokojne.filter(x=>P.jedno(x)<szybki-PROGI_TRENINGU.tyle).length;if(zaSzybkie>spokojne.length/2)rzecz('Spokojne biegi: '+zaSzybkie+' z '+spokojne.length+' szybciej, niż prosi plan (od '+tempo(szybki)+').','Na łatwych dniach pilnuj wolniejszego końca zakresu.')}
    // Tygodnie sprzed pierwszego wpisu to nie przerwa: osoby wtedy tu nie było.
    const tygodnie=f?.tygodnie??[],odPierwszego=tygodnie.findIndex(x=>x.treningi>0),pelne=(odPierwszego<0?[]:tygodnie.slice(odPierwszego)).filter(x=>!x.trwa).slice(-4),puste=pelne.filter(x=>!x.treningi).length
    if(pelne.length===4&&puste)rzecz('Regularność: '+puste+' z ostatnich 4 pełnych tygodni bez treningu.','Najpierw równe tygodnie, potem mocniejsze.')
    if(!d.trener&&ileRzeczy<3){const x=await d('odczucia'),brak=(x?.wpisy??[]).filter(y=>!y.feel).length;if(x&&x.wpisy.length>=5&&brak>x.wpisy.length/2){W.zdrowie();rzecz('Odczucia: '+brak+' z ostatnich '+x.wpisy.length+' wpisów ich nie ma.','Dopisuj po treningu jedno słowo. Liczby mówią, co się stało, a odczucie, ile to kosztowało.')}}
    if(!ileRzeczy){W.F('W liczbach nic wyraźnie nie odstaje, a plan jest realizowany.');W.R('Zapytaj trenera, nad czym teraz pracujecie. Technikę, siłę i głowę widzi on, a nie ja.')}
    W.G('Widzę tylko dystans, czas, plan i to, co wpiszesz. Techniki biegu z tego nie ocenię.')
    return W.koniec()
  }

  // t: zdanie kanoniczne, slowa: słowa człowieka (bez polskich znaków). okrazenia(d): pełny rozbiór z sport-pro.mjs, gdy trening ma okrążenia.
  async function oTreningu(t,slowa,d,okrazenia=null){
    const tekst=slowa+' '+t
    if(PRZYSZLE.test(slowa)&&!/\bprzeanaliz|\bpoprzedni/.test(slowa))return null
    if(!d.trener&&(O_ODCZUCIU.test(slowa)&&!/\bspal|\bsen\b|\bdzis\w* (rano|po przebudz)/.test(slowa)&&(TRENING.test(tekst)||/\bostatni|\bwczoraj|\bpo\b/.test(slowa))||BYLO_CIEZKO.test(slowa)))return odczucia(d,t,slowa)
    if(!OBCE_OKRES.test(slowa)){
      const miesieczne=MIESIACE.some(([r])=>r.test(slowa))||/\bmiesiac/.test(slowa),tygodniowe=/\b(ten|tym|tego|moj|moim|mojego|biezac\w*|jej|jego)? ?(tydzien|tygodniu|tygodnia)\b/.test(slowa),inny=/\b(poprzedni|zeszl|ubiegl|minion|ostatni|przyszl|nastepn)\w* tygod|\b(poprzedni|zeszl|ubiegl|miniony|ostatni) tydzien|\bporown|\btrening\w*|\bz planu\b/.test(slowa)
      if(miesieczne&&(PODSUMUJ.test(slowa)||JAK_OKRES.test(slowa)&&!/\bform/.test(slowa))&&!/\bporown|\bplan/.test(slowa))return miesiac(d,slowa)
      // O samą realizację planu pyta się wprost i ma ona własną odpowiedź: wykonane, niewykonane i to, co jeszcze przed nami.
      if(!miesieczne&&tygodniowe&&!inny&&!/\bplan|\brealizac|\bwykonani/.test(slowa)&&(PODSUMUJ.test(slowa)||JAK_OKRES.test(slowa)))return tydzien(d)
      if(CO_POPRAWIC.test(slowa)&&!/\btechnik|\brekord|\bwpis/.test(slowa))return coPoprawic(d)
    }
    if(/\bnajszybsz\w*( \w+)? (bieg|trening)|\b(bieg|trening)\w* (\w+ ){0,2}najszybsz/.test(slowa)&&!/\brekord|\bzyciow|\bkilometr\b/.test(slowa))return najszybszy(d,slowa)
    if(OBCE.test(slowa))return null
    if(ZA_SZYBKO.test(slowa)&&SPOKOJNE.test(slowa))return spokojneZaSzybko(d)
    if(TREND_TEMPA.test(slowa)&&!/\bodcin|\bpowtorz|\bplan/.test(slowa))return trendTempa(d)
    if(POROWNAJ.test(slowa)&&(RODZAJ.some(([r])=>r.test(t))||/\b(dwa|dwoch|oba|ostatni\w*)\b/.test(slowa)&&/\b(trening|bieg)\w*/.test(slowa))&&!/\bmiesia|\brok|\bz planem|\bz celem|\btydzien z/.test(slowa))return porownanie(d,t,slowa)
    if(KIEDY_OSTATNIO.test(slowa))return kiedyOstatnio(d,t)
    const minal=dzienZTekstu(slowa+' byl',d.dzis),zgodnie=ZGODNIE.test(slowa)&&/\b(zrobil|pobieg|przebieg|wykonal|byl|poszl|poszedl|wyszl|trening|bieg)\w*/.test(slowa)
    const ocena=OCEN.test(slowa)&&(TRENING.test(tekst)||minal&&!/\btydzien|\btygodni|\bmiesia/.test(slowa)),jak=JAK_BYLO.test(slowa)&&!/\bnajlep|\bktor|\btydzien|\btygodni|\bmiesia|\bsezon|\brok\b/.test(slowa)&&(TRENING.test(tekst)||minal||/\bostatni/.test(slowa)||/^\W*(a |no |to )*jak (mi |nam |jej |jemu |mu )?(poszl|poszedl|wyszl|bylo)/.test(slowa))
    if(!zgodnie&&!ocena&&!jak&&!DOBRZE_ZLE.test(slowa))return null
    if(/\btydzien|\btygodni\w*\b(?!.*(trening|bieg))|\bmiesia/.test(slowa)&&!minal)return null
    const k=await ktory(d,t,slowa)
    if(!k)return null
    // O seriach, których w dzienniku nie ma, i o powtórzeniach z zegarka mówi reguła o interwałach: ma własne liczby i własne zdanie o ich braku.
    if(k.brak)return ['Interwały','Rytmy'].includes(k.rodzaj?.[1]??rodzajZ(t))?null:{zdanie:k.brak}
    // Trening z okrążeniami rozbiera sport-pro. Dzień jest już ustalony, żeby nie wziął starszego, który okrążenia akurat ma.
    if(okrazenia&&!zgodnie){
      const {j}=await jednostka(d,k.w)
      if(await zOkrazeniami(d,j)){
        if(!ocena&&SERIE.has(rodzajZ(t)))return null
        d.kiedy={dzien:k.w.dzien,slowo:'ten trening'}
        return okrazenia(d,{ocena})
      }
    }
    return opowiedz(d,k,{krotko:!ocena,zgodnie})
  }

  // „Dlaczego jutro jest długi bieg?”, „Po co mi te rytmy w piątek?”: sens treningu, który dopiero będzie, i kto go ustalił.
  async function poCo(slowa,d){
    const polega=/\b(na czym polega|wyjasnij|wytlumacz|opisz)\b.*\b(dzisiejsz|jutrzejsz)/.test(slowa)
    if(!polega&&(!/\b(dlaczego|czemu|po co)\b/.test(slowa)||!/\bjutr|\bpojutrz|\bdzis|\bw(e)? (poniedzial|wtor|srod|czwart|piat|sobot|niedziel)/.test(slowa)||!/\b(mam|jest|bedzie|stoi|akurat|taki|ten|ta|te|w planie)\b/.test(slowa))||/\b(poszl|poszedl|wyszl|byl|gorzej|slab|ciezko|wolniej)\w*/.test(slowa))return null
    const p=await d('plan-tygodnia')
    if(!p?.dzis)return null
    const minal=new RegExp('\\bw(e)? (poniedzial|wtor|srod|czwart|piat|sobot|niedziel)').exec(slowa)?.[2],nr=['niedziel','poniedzial','wtor','srod','czwart','piat','sobot'].indexOf(minal??'-'),teraz=new Date(p.dzis+'T12:00:00Z').getUTCDay()
    const dzien=/\bpojutrz/.test(slowa)?przesun(p.dzis,2):/\bjutr/.test(slowa)?przesun(p.dzis,1):nr>=0?przesun(p.dzis,(nr-teraz+7)%7):p.dzis,k=dzien>p.do?await d('plan-dalej'):p,j=k&&naDzien(k,dzien)[0]
    const kiedy=dzien===p.dzis?'Dziś':dzien===przesun(p.dzis,1)?'Jutro':DNI_W[new Date(dzien+'T12:00:00Z').getUTCDay()].replace(/^w/,'W')
    if(!j)return L(kiedy+' nie masz treningu w planie. Odpoczynek też jest po coś: wtedy organizm dogania pracę z poprzednich dni.')
    const z=zasadaTreningu('po co '+plaski(j.typ))
    return {...L(kiedy+' w planie: '+j.typ+(j.metry?' '+km(j.metry):j.minuty?' '+j.minuty+' min':'')+'. '+(z?z.tresc+' ':'')+(j.autor==='trener'?'Dlaczego akurat tego dnia, wie trener, który ułożył plan.':'To Twój własny wpis w planie, więc możesz go też przesunąć.')),...(j.opis?{notatka:{od:j.autor==='trener'?'trener':'ty',tekst:j.opis}}:{})}
  }
  return {oTreningu,poCo,serieWCalosci}
}
