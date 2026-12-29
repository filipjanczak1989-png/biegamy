// Przymiarka: rozmowa o zamianie dwóch treningów i o porównaniu okresów, zanim powstanie jakakolwiek propozycja.
// W stanie rozmowy zostają tylko daty, rewizja planu i to, o co Wiesław właśnie zapytał. Każda odpowiedź czyta One od nowa.
// Ta warstwa niczego nie zapisuje i niczego nie proponuje. Gdy człowiek się zgadza, oddaje zdanie zwykłej drodze propozycji (dzialania.mjs),
// a tam nadal rozstrzyga serwer, rewizja planu i przycisk „Zatwierdź”.
import {dataZTekstu} from './dzialania.mjs'
import {plaski,km,przesun} from './lokalne.mjs'
import {opisWpisu} from './tempo.mjs'

const DNI=['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota'],DNI_W=['w niedzielę','w poniedziałek','we wtorek','w środę','w czwartek','w piątek','w sobotę']
const nr=d=>new Date(d+'T12:00:00Z').getUTCDay(),wielka=t=>t[0].toUpperCase()+t.slice(1)
const kiedy=(d,dzis)=>d===dzis?'dziś':d===przesun(dzis,1)?'jutro':DNI_W[nr(d)]
const suma=l=>l.reduce((s,j)=>s+j.metry,0),opis=j=>j.typ+(j.metry?' '+km(j.metry):j.minuty?' '+j.minuty+' min':'')
const biegow=n=>n+(n===1?' bieg':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?' biegi':' biegów')
const odp=(tresc,karta)=>({tresc,zrodlo:'lokalna',...(karta?{karta}:{})}),pytam=tresc=>({tresc,zrodlo:'brak'})
export const PRZYGOTUJ_ZMIANE='Powiedz „przygotuj zmianę”, a zrobię z tego propozycję do zatwierdzenia.'

// „Ile biegałem przed ostatnią połówką?” pyta o to, co było. „Co zjeść przed maratonem?” i „Ile kilometrów zrobić przed dychą?” to prośby o radę
// i mają swoje odpowiedzi gdzie indziej.
const STARTY=[[/\bpolmaraton|\bpolowk/,21098],[/\bmaraton/,42195],[/\bdych|\bdyszk|\bdziesiatk|\b10 ?km/,10000],[/\bpiatk|\b5 ?km/,5000]]
// „Przed piątką” to start, a „przed piątkiem” dzień tygodnia.
const PRZED=/\bprzed (tym |tamtym |ta |tamta |moim |moja |swoim |swoja |ostatni\w* |poprzedni\w* |zeszl\w* )*(startem|zawodami|polmaraton\w*|polowk\w*|maraton\w*|dych[aey]\b|dyszk\w*|dziesiatk\w*|piatk[aei]\b|10 ?km|5 ?km)/
const RADA=/\b(zrobic|robic|biegac|pobiec|przebiec|powin\w*|moge|mozna|warto|trzeba|nalezy|najlepiej|dni|godzin\w*|minut\w*|zjesc|jesc|pic|spac|odpocz\w*|przerw\w*|nastepn\w*|przyszl\w*|planow\w*|bede)\b/
const OBJETOSC=/\bkilometr|\bkm\b|\bile\b.*\b\w*(biegal|biegla|robil|trenowal|mialem|mialam)/
const oStarcie=(t,byl)=>PRZED.test(t)&&!RADA.test(t)&&(OBJETOSC.test(t)||byl?.start!==undefined&&t.split(' ').length<=6)?STARTY.find(([w])=>w.test(t))?.[1]??0:null
async function tydzienPrzed(d,metry){
  const s=(await d('starty'))?.starty.filter(x=>x.stan==='ukończony'&&x.dzien<=d.dzis&&(!metry||Math.abs(x.metry-metry)<=metry*.01)).sort((a,b)=>a.dzien<b.dzien?1:-1)[0]
  if(!s)return {brak:'W „Starty” nie widzę ukończonego startu'+(metry?' na tym dystansie':'')+'. Gdy wpiszesz wynik, policzę też tydzień przed nim.'}
  const od=przesun(s.dzien,-7),biegi=[]
  for(let i=0;i<100;i+=10){
    const strona=(await d(i?'dziennik-dalej':'ostatnie-treningi',i))?.treningi
    if(!strona)return {brak:'Nie mogę teraz odczytać całego dziennika. Spróbuj za chwilę.'}
    biegi.push(...strona.filter(j=>j.grupa==='bieg'&&j.dzien>=od&&j.dzien<s.dzien))
    if(strona.length<10||strona.at(-1).dzien<od)break
    if(i===90)return {brak:'Ten start jest zbyt daleko w dzienniku, żebym policzył cały tydzień przed nim.'}
  }
  const kto='„'+s.nazwa+'” ('+s.dzien+')'
  if(!biegi.length||biegi.some(j=>!(j.metry>0)))return {brak:'W tygodniu przed startem '+kto+' brakuje w dzienniku wpisów albo dystansów. Brak wpisu to nie zero, więc sumy nie podam.'}
  return {kto,dzien:s.dzien,nazwa:s.nazwa,metry:suma(biegi),ile:biegi.length}
}

const PYTA_O_ZAMIANE=/\b(zamienie|zamienic|zamienil\w*|zamienimy|zamiana|podmienie|podmienic)\b.*\b(z|ze)\b/
const KILOMETRY=/\bkilometr|\b(tyle|ile) km\b/,MINELO=/\b(zrobil|przebieg|biegal|pobieg|wykona|zrealiz|zeszl|ubiegl|poprzed|nastepn|przyszl|w dzienniku)|\bcel\w*\b/
const TYDZIEN=/\btydzien|\btygodni|\brozpisk|\brozklad/,WTEDY=/\bwtedy|\bpo (tej )?(zmianie|zamianie)|\bwariant|\bprzymiark/,NIE_O_TYM=/\b(podsum|porown|obciaz|form[aeyi]\b|zmeczen)/
const PRZYGOTUJ=/\b(przygotuj|zaproponuj|szykuj|zrob|zapisz|wprowadz)\w*\b.*\b(zmian|zamian|podmian|propozycj|wariant|to\b|tak\b)/
const ZGODA=/^(no )?(ok|okej|oki|dobra|dobrze|tak|jasne|pewnie|super|swietnie|elegancko|pasuje|moze byc|niech (tak )?bedzie|biore|zgoda|zgadzam sie|robimy|dawaj|zapisz|zatwierdz\w*|przygotuj|zrob)\b/
const ODMOWA=/^(no )?(nie|nic|jednak nie|lepiej nie|zostaw\w*|niech zostanie|anuluj|rezygnuj\w*|niewazne|cofnij)\b/
// Dopytanie o wpis sprzed chwili: „A poprzedni?”, „Ile km?”. Dzień wpisu trzyma wątek rozmowy.
const WCZESNIEJ=/\b(poprzedni|wczesniejsz)/
const O_WPIS=/^(a |to |no |i )*((jeszcze )?(poprzednia?|wczesniejsz[ya])( bieg| trening| aktywnosc| jazda)?|ile (to )?(km|kilometrow)|jaki (to )?dystans)$/
// Pytanie o sumę planu dotyczy całego tygodnia. Pytanie o jeden dzień, inny tydzień albo o zmianę mają inne reguły.
const NIE_TYDZIEN=/\bjutr|\bdzis|\bdzien|\bwczoraj|\bmiesiac|\bmiesiec|\bprzesun|\bdodaj|\bzamien|\bzmien|\bstart|maraton|\bponiedzial|\bwtor|\bsrod|\bczwart|\bpiat|\bsobot|\bniedziel/

// Zwraca null (to nie jest rozmowa o przymiarce), {polecenie} (zdanie dla zwykłej drogi propozycji) albo odpowiedź.
// rozm.wariant: przymiarka z poprzednich wiadomości. rozm.nastepny: co zostaje w rozmowie; null znaczy, że temat jest zamknięty.
export async function wariant(tekst,rozm,d){
  const t=plaski(tekst).replace(/[.,!?…;:]+/g,' ').replace(/\s+/g,' ').trim(),byl=rozm.wariant??null,krotkie=t.split(' ').length<=6
  if(rozm.watek?.co==='wpis'&&O_WPIS.test(t)){
    const l=(await d('ostatnie-treningi'))?.treningi.filter(j=>j.grupa==='bieg'),i=!l?-1:rozm.watek.dzien?l.findIndex(j=>j.dzien===rozm.watek.dzien):0
    if(i<0)return null
    const wczesniej=WCZESNIEJ.test(t),b=l[i+Number(wczesniej)]
    if(!b)return odp('Wcześniejszego biegu nie widzę w ostatnich wpisach.')
    rozm.wpis=b.dzien
    return odp(wczesniej?'Poprzedni bieg ('+b.dzien+'): '+opisWpisu(b).replace(/^bieg, /,'')+'.':b.metry?km(b.metry)+' (wpis z '+b.dzien+').':'Dystansu ten wpis nie ma (wpis z '+b.dzien+').')
  }
  // „Usuń go” po rozmowie o wpisie: dziennik mówi, co było, i Wiesław go nie poprawia. Umie zmienić tylko plan.
  if(rozm.watek?.co==='wpis'&&krotkie&&/^(a |to |no )*(usun|skasuj|popraw|zmien|skroc|wydluz|przesun)( go| ja| to| ten wpis| ten bieg| ten trening)?( (do|o|na) .*)?$/.test(t))return odp('Wpisów w dzienniku nie zmieniam, bo mówią o tym, co już było. Umiem przygotować zmianę w planie, na przykład „Skróć jutrzejszy bieg do 8 km”.')
  if(/\bzdrow|\bzgod(?!a\b|z)|\bprywat|\bkont[oa]\b|\bplatn|\bzart|\btetn|\bsen\b|\bboli/.test(t))return null
  if(/^(prosze )?(wyjasnij|wytlumacz|omow|opisz|przedstaw) (mi )?(moj |ten )?plan( na ten tydzien| tygodnia)?$/.test(t))return {polecenie:'co mam w planie w tym tygodniu'}
  // „Porównaj ten tydzień z planem” ma już dobrą odpowiedź pod innym zdaniem.
  if(/\b(porown|zestaw)\w*\b.*\b(tydzien|tygodni\w*)\b.*\bplan/.test(t)&&!MINELO.test(t))return {polecenie:'podsumuj moj tydzien'}
  const start=oStarcie(t,byl)
  if(byl?.start!==undefined&&/\bkiedy|\bktorego|\bjaka data/.test(t)&&/\b(byl|odbyl)/.test(t)){
    const h=await tydzienPrzed(d,byl.start)
    rozm.nastepny={...byl,obok:0}
    return odp(h.dzien?'Start „'+h.nazwa+'” był '+h.dzien+'.':h.brak)
  }
  const porownaj=start===null&&byl?.start!==undefined&&/\b(porown|zestaw|roznic|wiecej|mniej)/.test(t)&&(krotkie||/\bokres|\boba\b|\bte dwa|\btygod|\bplan/.test(t))&&!/\bponizej|\bzeszl|\bubiegl/.test(t)
  // tuz: poprzednia wiadomość była o tej przymiarce. Pytanie o start po drodze zostawia ją w rozmowie, ale samo „ok” już jej nie dotyczy.
  const tuz=byl!==null&&!byl.obok&&!byl.przyStarcie,czeka=byl?.pytam??null
  const oba=czeka==='zajete'&&/\b(oba|obydwa|dwa treningi|jedno po drugim|przenies|przesun)\w*\b/.test(t),miejscami=czeka==='zajete'&&/\bzamie|\bzamian|\bmiejscami/.test(t)
  const pyta=PYTA_O_ZAMIANE.test(t)||Boolean(byl?.zamiana)&&/^(a |to |no |moze )*(z|ze) \w+$/.test(t)
  // Dokończona prośba („Przesuń długi bieg”, „na jutro”) ma już swój trening i idzie zwykłą drogą. Tu chodzi o ten, o którym była mowa.
  const ruch=rozm.zKontekstu===true&&!rozm.prosba&&/^przesun /.test(rozm.kanon??''),przygotuj=Boolean(byl?.zamiana)&&PRZYGOTUJ.test(t)&&!/\b(nie|bez|stop)\b/.test(t)
  const kilometry=byl?.zamiana&&tuz&&KILOMETRY.test(t)&&!MINELO.test(t),widok=byl?.zamiana&&!kilometry&&(WTEDY.test(t)||tuz&&TYDZIEN.test(t)&&!MINELO.test(t)&&!NIE_O_TYM.test(t))
  const odmowa=(byl?.zamiana||czeka)&&tuz&&!oba&&!miejscami&&!kilometry&&!widok&&krotkie&&ODMOWA.test(t),zgoda=(byl?.zamiana||czeka)&&tuz&&krotkie&&!odmowa&&ZGODA.test(t)
  const sumaPlanu=!byl?.zamiana&&/\bplan(ie|u)?\b/.test(t)&&KILOMETRY.test(t)&&!MINELO.test(t)&&!NIE_TYDZIEN.test(t)
  if(!(start!==null||porownaj||oba||miejscami||pyta||ruch||przygotuj||kilometry||widok||odmowa||zgoda||sumaPlanu))return null
  if(start!==null){
    const h=await tydzienPrzed(d,start)
    if(h.brak)return odp(h.brak)
    rozm.nastepny={...byl,start,przyStarcie:true,obok:0}
    return odp('Przez siedem dni przed startem '+h.kto+' w dzienniku masz '+km(h.metry)+', czyli '+biegow(h.ile)+'. Samego startu nie liczę.')
  }
  if(odmowa){
    rozm.nastepny=null
    return pytam('Dobrze, zostaje po staremu. W planie nic się nie zmieniło.')
  }
  const p=await d('plan-tygodnia')
  if(!p||p.sam)return null
  const wersja=JSON.stringify(p.wersje),jednostki=p.jednostki.filter(j=>j.stan!=='odpoczynek'),wDniu=data=>jednostki.filter(j=>j.data===data&&j.stan==='zaplanowany')
  // Kilometry mają w planie tylko biegi (rodzaje.mjs). Rower, siła i reszta są zadane czasem, więc do tej sumy nie wchodzą.
  const biegowe=l=>l.filter(j=>j.metry>0),metry=suma(biegowe(jednostki))
  if((byl?.zamiana||czeka)&&(byl.wersja!==wersja||byl.dzis!==d.dzis)){
    rozm.nastepny=null
    return pytam('Plan zmienił się, odkąd o tym rozmawialiśmy. Powiedz jeszcze raz, które treningi zamieniamy.')
  }
  if(porownaj){
    const h=await tydzienPrzed(d,byl.start)
    if(h.brak)return odp(h.brak)
    rozm.nastepny={...byl,obok:0}
    if(!metry)return odp('W planie na ten tydzień nie widzę biegów z dystansem, więc nie ma czego porównać. Przed startem '+h.kto+' było '+km(h.metry)+'.')
    const r=metry-h.metry
    return odp('Plan na ten tydzień to '+km(metry)+', a przez siedem dni przed startem '+h.kto+' w dzienniku było '+km(h.metry)+'. '+(r?'W planie jest o '+km(Math.abs(r))+(r>0?' więcej':' mniej'):'Wychodzi tyle samo')+'. To plan obok wykonania, a nie dwa przebiegnięte tygodnie.',
      {okresy:[{nazwa:'Plan tygodnia',metry},{nazwa:'Przed startem',metry:h.metry}]})
  }
  if(sumaPlanu){
    if(/\b(zostal|zostaj|pozostal|jeszcze)/.test(t)){
      const l=biegowe(jednostki).filter(j=>j.stan==='zaplanowany'&&j.data>=d.dzis).sort((a,b)=>a.data<b.data?-1:1)
      return odp(l.length?'Do końca tygodnia zostało w planie '+km(suma(l))+': '+l.map(j=>kiedy(j.data,d.dzis)+' '+opis(j)).join(', ')+'.':'W planie na ten tydzień nie ma już przed Tobą biegu z podanym dystansem.')
    }
    return odp(metry?'W planie na ten tydzień masz '+km(metry)+'. Liczę biegi z podanym dystansem, bez wpisów z dziennika.':'W planie na ten tydzień nie widzę biegów z podanym dystansem.',
      metry?{plan:naKarte(jednostki)}:null)
  }
  // Zgoda i wybór z pytania: dalej idzie już zwykłe zdanie, a z niego propozycja. Nic się nie zmienia bez „Zatwierdź”.
  if(oba||czeka==='przenies'&&(zgoda||/\b(przenies|przesun)/.test(t))){rozm.nastepny=null;return {polecenie:'przesun trening z '+byl.z+' na '+byl.na}}
  if(przygotuj||zgoda&&byl.zamiana){rozm.nastepny=null;return {polecenie:'zamien '+byl.z+' z '+byl.na}}
  if(zgoda){
    rozm.nastepny=byl
    return pytam('Jasne, tylko którą wersję: zamieniamy je miejscami czy robisz oba '+kiedy(byl.na,d.dzis)+'?')
  }
  if(ruch||pyta||miejscami){
    const [skad,dokad]=ruch?rozm.kanon.split(' na '):[null,t.split(/\b(?:z|ze)\b/).at(-1)]
    const z=ruch?dataZTekstu(skad,d.dzis)??d.dzis:byl?.z??(rozm.watek?.co==='plan'?rozm.watek.dzien??d.dzis:null),na=miejscami&&!pyta?byl.na:dataZTekstu(dokad??'',d.dzis)
    // Dwa dni nazwane wprost („zamienić wtorek z czwartkiem”), inny tydzień i brak treningu w rozmowie: to potrafi zwykłe polecenie.
    const nazwany=pyta?dataZTekstu(t.split(/\b(?:z|ze)\b/)[0],d.dzis):null
    if(!z||!na||z===na||z<d.dzis||na<d.dzis||z>p.do||na>p.do||nazwany&&nazwany!==z)return null
    const a=wDniu(z),b=wDniu(na)
    // Trening od trenera, dwa treningi jednego dnia i pusty dzień przy przesunięciu mają gotowe, dokładniejsze odpowiedzi.
    if(ruch&&(a.length!==1||b.length!==1||[...a,...b].some(j=>j.autor==='trener')))return null
    if(!ruch&&(a.length!==1||b.length>1||[...a,...b].some(j=>j.autor==='trener')))return {polecenie:'zamien '+z+' z '+na}
    if(!b.length){
      rozm.nastepny={z,na,pytam:'przenies',dzis:d.dzis,wersja}
      return pytam(wielka(kiedy(na,d.dzis))+' nie masz treningu, więc nie ma czego zamieniać. Przenieść tam '+opis(a[0])+'?')
    }
    if(ruch){
      rozm.nastepny={z,na,pytam:'zajete',dzis:d.dzis,wersja}
      return odp(wielka(kiedy(na,d.dzis))+' masz już '+opis(b[0])+'. Zamienić je miejscami czy zostawić oba tego dnia? Na razie niczego nie ruszam.')
    }
    rozm.nastepny={z,na,zamiana:true,dzis:d.dzis,wersja}
    return odp('Przymierzmy: '+[[z,b[0]],[na,a[0]]].sort(([x],[y])=>x<y?-1:1).map(([data,j])=>kiedy(data,d.dzis)+' '+opis(j)).join(', ')+'. '+(metry?'W tygodniu dalej jest '+km(metry)+'. ':'')+PRZYGOTUJ_ZMIANE,
      {plan:naKarte(jednostki,z,na).filter(j=>j.po!==j.data)})
  }
  rozm.nastepny={...byl,przyStarcie:false,obok:0}
  if(kilometry){
    const l=biegowe(naKarte(jednostki,byl.z,byl.na))
    if(!l.length)return odp('W tym planie nie ma dystansów, więc nie zgaduję sumy.')
    const naj=l.reduce((a,b)=>b.metry>a.metry?b:a)
    return odp('Policzmy razem: '+l.map(j=>km(j.metry)).join(' + ')+(l.length>1?' = '+km(suma(l)):'')+'.'+(l.length>1?' Najwięcej dokłada '+opis(naj)+'.':'')+' To plan na tydzień, a nie licznik przebiegniętych kilometrów.')
  }
  const plan=naKarte(jednostki,byl.z,byl.na)
  return odp('Po zamianie tydzień wygląda tak:\n'+plan.map(j=>DNI[nr(j.po)]+': '+opis(j)).join('\n')+'\n'+(metry?'Razem '+km(metry)+', tyle samo co teraz. ':'')+PRZYGOTUJ_ZMIANE,{plan})
}
// Tydzień jako lista dla karty: dzień z planu i dzień po przymiarce.
const naKarte=(l,z=null,na=null)=>l.map(j=>({data:j.data,po:z&&j.stan==='zaplanowany'?j.data===z?na:j.data===na?z:j.data:j.data,typ:j.typ,metry:j.metry,minuty:j.minuty})).sort((a,b)=>a.po<b.po?-1:a.po>b.po?1:0)
// Pytanie o coś innego nie kasuje przymiarki od razu: można wrócić do niej w dwóch następnych wiadomościach.
export const zostaje=rozm=>rozm.nastepny!==undefined?rozm.nastepny??undefined:rozm.wariant&&(rozm.wariant.obok??0)<2?{...rozm.wariant,obok:(rozm.wariant.obok??0)+1}:undefined

// Dwa kolejne tygodnie kalendarzowe z dziennika, bez mieszania z planem i celem. Zdanie musi mieć i porównanie, i drugi tydzień:
// „Chcę biegać więcej w tygodniu” ani „Zestaw ćwiczeń na ten tydzień” to nie są pytania o dwa tygodnie.
const POROWNUJE=/\b(porown|zestaw|roznic|na tle|kontra|wobec)|\b(wiecej|mniej|tyle samo|dalej)\b.*\b(niz|co)\b/,DRUGI=/\b(poprzedni|zeszl|ubiegl|minion|tamt)|\btydzien temu|\btydzien do tygodnia|\btygodni[ae]? do tygodnia|\b(porown|zestaw)\w* (mi )?(te |oba |dwa |ostatnie )*tygodnie\b|\bdwoch (ostatnich )?tygodni\b/
export async function tygodnie(tekst,d){
  const t=plaski(tekst)
  if(!/\btydzien|\btygod/.test(t)||!POROWNUJE.test(t)||!DRUGI.test(t)||/\bplan|\bobciaz|\btetn|\bzdrow|\bczas|\btemp|\bsen\b|\bspa[lc]|\brower|\bzgod|\bprzed\b|\bstart|\bcel|\bzawod|\bwynik|\brekord|\bzmien|\bprzesun|\bzamien|\bsilow|\bkalor|\bdwa tygodnie temu|\bmiesiac|\brok\b|\bchc|\bmoge\b|\bpowin/.test(t))return null
  const od=przesun(d.dzis,-((nr(d.dzis)+6)%7)),pop=przesun(od,-7),b=[]
  for(let i=0;i<100;i+=10){
    const l=(await d(i?'dziennik-dalej':'ostatnie-treningi',i))?.treningi
    if(!l)return null
    b.push(...l.filter(j=>j.grupa==='bieg'&&j.dzien>=pop&&j.dzien<=d.dzis))
    if(l.length<10||l.at(-1).dzien<pop)break
    if(i===90)return null
  }
  if(b.some(j=>!j.metry))return odp('Nie wszystkie biegi z tych dwóch tygodni mają dystans, więc nie porównam ich uczciwie.')
  const a=b.filter(j=>j.dzien>=od),c=b.filter(j=>j.dzien<od),opisz=l=>l.length?km(suma(l))+', '+biegow(l.length):'brak wpisów',r=suma(a)-suma(c),trwa=d.dzis!==przesun(od,6)
  return odp('Ten tydzień (od '+od+(trwa?', do dziś':'')+'): '+opisz(a)+'.\nPoprzedni (od '+pop+'): '+opisz(c)+'.\n'+(!a.length||!c.length?'Brak wpisów to nie zero, więc różnicy nie liczę.':(r?'Teraz jest o '+km(Math.abs(r))+(r>0?' więcej':' mniej'):'Wychodzi tyle samo')+'.'+(trwa?' Ten tydzień jeszcze trwa.':'')),
    a.length&&c.length?{okresy:[{nazwa:'Ten tydzień',metry:suma(a)},{nazwa:'Poprzedni',metry:suma(c)}]}:null)
}
