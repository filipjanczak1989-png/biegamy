// Rozmowa o konkretnym biegu. Liczy silnik Cloud II (calosc-biegu, odpowiedzi-biegu, historia-biegu), tu powstaje tylko rozmowa: wątek, ton i przełączanie biegów.
// Każda odpowiedź z liczbą przechodzi przez walidator Cloud II. Gdy ozdobione zdanie nie przejdzie, zostaje goły tekst silnika, a gdy i on nie przejdzie, nie pokazujemy nic.
// dane: {kto(), wpis(ref), przebieg(ref), dziennik(dzien), plan(w), okres?(od,do), ochrona?()}. Poziom A ma tylko jeden plik i daje null zamiast dziennika.
import {calaAnaliza,kluczBiegu} from '/sport-science/calosc-biegu.mjs'
import {odpowiedzBiegu,dzienSlowem} from '/sport-science/odpowiedzi-biegu.mjs'
import {historiaBiegu,podobneBiegi} from '/sport-science/historia-biegu.mjs'
import {nowyKontekst,sprawdzKontekst,bezZdrowia} from '/sport-science/kontekst-biegu.mjs'
import {fakt} from '/sport-science/fakty-biegu.mjs'
import {sprawdzOdpowiedz} from '/sport-science/walidator-biegu.mjs'
import {odpowiedzOOkresie} from '/wiechu/okresy.mjs'
import {zdrowie as granica} from './zdrowie.mjs'
import {zrozum,przesun} from './zrozum.mjs'
const ZNANYCH=4,duza=s=>s?s[0].toUpperCase()+s.slice(1):s
export const PYTANIA=['Co sądzisz o tym biegu?','Gdzie najbardziej zwolniłem?','A miesiąc temu?']
const metry=(id,nazwa,m)=>fakt(id,nazwa,m,'m',{zrodlo:'dziennik osoby',metoda:'dystans z dziennika'})
const nazwaBiegu=w=>dzienSlowem(w.dzien).replace(/ \d{4}$/,'')+', '+metry('x','x',w.metry).zapis
const blad=(powod,tekst)=>Object.assign(Error(powod),{powod,tekst})
// Jedno zdanie o całości, wyłącznie z ustaleń raportu. Bez liczb, bez przyczyn i bez płci.
export function wrazenie({raport:r,plan}){
  const T=r.tempo,P=r.powtorzenia
  if(!r.zPliku)return 'Mam z tego biegu tylko dystans i czas, więc opowiem krótko.'
  if(P){
    const s=plan?.serie
    if(s?.brakuje)return 'Seria urwana przed końcem, ale to, co jest, da się czytać.'
    if(!P.porownywalne)return 'Odcinki różnej długości, więc każdy czytam osobno.'
    if(P.zwolnienie)return 'Początek serii mocny, a końcówka zapłaciła rachunek.'
    const roz=r.fakty.find(f=>f.id==='powt-rozrzut')?.wartosc;if(roz!==undefined&&roz!==null&&roz<2)return 'Odcinki jak od linijki.'
    return 'Seria zrobiona.'
  }
  const start=r.charakter?.rodzaj==='Start'?'No to zawody. ':''
  if(T.stan!=='policzone')return start||'Krótki bieg, więc bez wielkich wniosków.'
  if(T.zwolnienie)return start+'Do pewnego momentu ładnie, potem tempo siadło.'
  if(r.charakter?.rodzaj==='Progresja')return 'Ładnie rozegrane: z każdą częścią szybciej.'
  if(T.polowy.rodzaj==='negative split')return start+'Ładnie rozegrane: druga część szybsza od pierwszej.'
  if(T.polowy.rodzaj==='równe połowy')return start+'Równo, bez szarpania.'
  return start+'Początek szybszy, końcówka spokojniejsza.'
}
export function mysl({dane,dzis,zdrowie=true,ujmij=null,historia=true}){
  let ostatniRuch=null,teraz=null,tamten=null,wspomniany=null,styl=null,okres=null,wybor=null,cicho=false,nr=0,kto=null,zart=0,wstrzymana=null
  const znane=new Map,dzien=()=>typeof dzis==='function'?dzis():dzis
  // ── Bieg i jego świeżość ──
  const surowyNaWpis=w=>dane.naWpis(w)
  async function otworz(ref,swiezy=null){
    const s=swiezy??await dane.wpis(ref);if(!s)throw blad('usunięty','Tego biegu nie ma już w dzienniku. Wybierz inny.')
    const w=surowyNaWpis(s),klucz=kluczBiegu(w),stary=znane.get(klucz)
    if(stary&&stary.w.wersja===w.wersja)return stary
    const b={ref:{dostawca:s.dostawca,id:s.id},w,klucz,kontekst:nowyKontekst({osoba:kto.osoba,relacja:kto.relacja,wpis:w,zgody:{zdrowie}}),analiza:null,watek:null,ostatnie:null,momenty:[],sam:false}
    znane.delete(klucz);znane.set(klucz,b);if(znane.size>ZNANYCH)for(const [k,x] of znane)if(x!==teraz&&x!==tamten&&x!==b){znane.delete(k);break}
    return b
  }
  async function policz(b){
    if(b.analiza)return b.analiza
    const [przebieg,d,plan]=await Promise.all([dane.przebieg(b.ref),historia?dane.dziennik(b.w.dzien):null,dane.plan(b.w)])
    b.dziennik=d;b.bezPliku=!przebieg;b.metryPliku=przebieg?.metry??null
    const a=calaAnaliza({wpis:b.w,przebieg,wersjePlanu:plan??[],dziennik:d?.wpisy??null,dziennikOd:d?.od??null})
    return b.analiza=zdrowie?a:bezZdrowia(a)
  }
  // Przed każdą odpowiedzią: to samo konto, ta sama relacja, ten sam bieg w tej samej wersji. Inaczej zaczynamy od nowa i mówimy o tym.
  async function sprawdz(){
    const k=await dane.kto()
    if(kto&&(k.osoba!==kto.osoba)){zapomnij();throw blad('konto','To był bieg z innego konta. Otwórz swój.')}
    if(kto&&k.relacja!==kto.relacja){const ref=teraz?.ref;zapomnij();kto=k;if(ref)teraz=await otworz(ref);return 'Zmieniły się dostępy albo zgody, więc zaczynam ten bieg od nowa. '}
    kto=k;if(!teraz)return ''
    const s=await dane.wpis(teraz.ref),w=s?surowyNaWpis(s):null,x=sprawdzKontekst(teraz.kontekst,{osoba:k.osoba,widz:k.osoba,relacja:k.relacja,zgody:{zdrowie},wpis:w})
    if(x.wazny)return ''
    if(x.powod==='usunięty'){znane.delete(teraz.klucz);teraz=null;throw blad('usunięty',x.zdanie+' Wybierz inny.')}
    znane.delete(teraz.klucz);if(tamten===teraz)tamten=null;teraz=await otworz(teraz.ref,s);dane.odswiez?.();return 'Ten bieg został przed chwilą poprawiony, więc liczę go od nowa. '
  }
  // Silnik bywa bez słów, choć rozpoznał temat. Pusta odpowiedź to brak odpowiedzi.
  // „Trzy odcinki z rzędu” to słowa silnika, a jego własny walidator liczy „trzy” jako liczbę bez źródła.
  const surowa=(b,pytanie,watek=b.watek)=>{const o=odpowiedzBiegu({...b.analiza,pytanie,watek,zgody:{zdrowie}});return o.czesci?{...o,czesci:o.czesci.map(c=>({...c,tekst:c.tekst.replace('Najrówniejsze trzy odcinki z rzędu:','Najrówniej było na odcinkach')}))}:o}
  // Dystans poprawiony w dzienniku: średnia i odcinki z pliku mają wtedy różne podstawy, więc mówimy to od razu.
  const inny=b=>{const p=b.metryPliku;return p&&b.w.metry&&Math.abs(p-b.w.metry)/b.w.metry>.01?[czesc('uwaga','Dystans w dzienniku różni się od pliku: średnia liczy się z dziennika, a odcinki i połowy z pliku.')]:[]}
  const silnik=(b,pytanie,watek=b.watek)=>{const o=surowa(b,pytanie,watek);return o?.czesci.length?o:null}
  // ── Składanie odpowiedzi ──
  const czesc=(rodzaj,tekst)=>({rodzaj,tekst})
  function zlacz(...l){const c=[],f=[],m=[];for(const o of l)if(o){for(const x of o.czesci)if(!c.some(y=>y.tekst===x.tekst))c.push(x);for(const x of o.fakty)if(!f.some(y=>y.id===x.id&&y.wartosc===x.wartosc))f.push(x);for(const x of o.momenty)if(!m.includes(x))m.push(x)}return {czesci:c,fakty:f,momenty:m,temat:l[0]?.temat??null}}
  const SKROT={ogolne:1,historia:2,rowno:1,zwolnienie:1,powt:2,plan:1,tetno:1,gory:1,koncowka:1,poczatek:1,kilometr:1}
  // Zastrzeżenie o niepewnym dystansie zostaje w każdej długości.
  const krotko=(o,ile=SKROT[o.temat]??1)=>{const l=o.czesci.filter(x=>x.rodzaj!=='granica'&&x.rodzaj!=='wstep'),w=o.temat==='ogolne'?o.czesci.filter(x=>x.rodzaj==='wstep'):[];return {...o,czesci:[...w,...l.slice(0,ile),...l.slice(ile).filter(x=>x.rodzaj==='uwaga'&&/dystans/i.test(x.tekst))]}}
  const WIECEJ={ogolne:['czy biegłem równo','jaka końcówka','średnie tętno','podbiegi','czy robię postępy'],najwolniejszy:['gdzie zwolniłem','najszybszy kilometr'],najszybszy:['najwolniejszy kilometr','czy biegłem równo'],zwolnienie:['czy biegłem równo','jaka końcówka'],rowno:['najszybszy kilometr','najwolniejszy kilometr','jaka końcówka'],powt:['jakie przerwy','ostatnie powtórzenia','najszybsze powtórzenie'],kilometr:['czy biegłem równo'],tetno:['dryf tętna','strefy'],historia:['rok temu'],plan:['tempo z planu','ile powtórzeń w planie'],tempo:['ile trwały postoje','czy biegłem równo'],koncowka:['gdzie zwolniłem'],poczatek:['jaka końcówka'],gory:['kadencja']}
  const serio=o=>o&&!o.czesci.every(x=>x.rodzaj==='brak'||x.rodzaj==='granica')
  function dokladniej(b,o){const t=b.analiza.raport.powtorzenia&&o.temat==='ogolne'?WIECEJ.powt.concat('średnie tętno','tempo z planu'):WIECEJ[o.temat]??[];return zlacz(o,...t.map(q=>silnik(b,q,null)).filter(serio))}
  // Prościej: to samo ustalenie bez słów z książki. Liczby zostają w zapisie silnika.
  const SLOWA=[[/Dryf tętna: ([^.]+)\. To spadek tempa przypadającego na uderzenie serca między połowami biegu\./,'Pod koniec serce pracowało trochę inaczej niż na początku przy tym samym biegu: różnica $1.'],[/ \((?:positive|negative) split\)/,''],[/ \(równe połowy\)/,', czyli tak samo'],[/Odcinki różniły się od średniej typowo o [^.]+\./,''],[/Rozrzut: [^.]+?, czyli były praktycznie równe\./,'Wszystkie były praktycznie równe.'],[/Wobec (\d+) podobn\w+ bieg\w+ tempo jest/,'W porównaniu z Twoimi podobnymi biegami ($1) tempo jest'],[/Średnia kadencja/,'Kroki na minutę'],[/Typowy kilometr tego biegu/,'Zwykły kilometr tego dnia']]
  const LUDZKO={zwolnienie:b=>b.analiza.raport.tempo.zwolnienie&&!b.analiza.raport.powtorzenia?'Najpierw szło, a potem każdy kolejny kawałek był wolniejszy.':null,historia:(b,o)=>{const f=o.fakty.find(x=>x.id==='roznica-podobne'||x.id==='roznica-miesiac'||x.id==='roznica-ostatni-podobny');return !f?null:Math.abs(f.wartosc)<3?'Biegniesz tak samo jak ostatnio.':'Biegniesz '+(f.wartosc<0?'szybciej':'wolniej')+' niż wcześniej na podobnych biegach.'},'hip-dystans':()=>'Mnożę tempo przez dystans i tyle. Nogi mogą mieć inne zdanie.',ogolne:b=>{const f=b.analiza.historia?.fakty?.find(x=>x.id==='roznica-podobne');return wrazenie(b.analiza)+(f&&!b.analiza.raport.powtorzenia?' Na tle podobnych biegów: '+(Math.abs(f.wartosc)<3?'tak jak zwykle.':f.wartosc<0?'szybciej niż zwykle.':'wolniej niż zwykle.'):'')}}
  const prosciej=(b,o)=>{const k=krotko(o,o.temat==='ogolne'?1:2),z=LUDZKO[o.temat]?.(b,o);return {...k,czesci:[...(z?[czesc('wstep',z)]:[]),...k.czesci.filter(x=>x.rodzaj!=='wstep').map(x=>({...x,tekst:SLOWA.reduce((t,[a,c])=>t.replace(a,c),x.tekst).replace(/\s+/g,' ').trim()})).filter(x=>x.tekst)]}}
  const wStylu=(b,o,s)=>s==='krotko'?krotko(o):s==='prosto'?prosciej(b,o):s==='dokladnie'?dokladniej(b,o):o
  // Stan ochrony liczy się tylko wtedy, gdy jest w nim wprost prawda lub fałsz. Wszystko inne to brak odpowiedzi.
  const ochrona=async()=>{const o=await dane.ochrona?.().catch(()=>null);return typeof o?.wstrzymane==='boolean'?o:undefined}
  // Ostatnia kontrola przed ekranem.
  function kontrola(o,goly){
    const ok=x=>sprawdzOdpowiedz(x.czesci.map(c=>c.tekst).join(' '),x.fakty).zgodne
    if(ok(o))return o
    if(goly&&ok(goly))return {...goly,poprawiona:true}
    return {czesci:[czesc('brak','Nie pokażę tej odpowiedzi, bo jedna z liczb nie ma potwierdzenia w danych biegu.')],fakty:[],momenty:[],temat:o.temat,odrzucona:true}
  }
  const wynik=(o,x={})=>({czesci:o.czesci??[],tekst:(o.czesci??[]).map(c=>c.tekst).join(' '),fakty:o.fakty??[],momenty:o.momenty??[],temat:o.temat??null,bieg:teraz?.klucz??null,akcje:[],wykonaj:null,sterowanie:null,...(o.poprawiona?{poprawiona:true}:{}),...(o.odrzucona?{odrzucona:true}:{}),...x})
  const samo=(tekst,x={})=>wynik({czesci:[czesc('rozmowa',tekst)],temat:x.temat??null},x)
  // ── Wybór innego biegu ──
  const refy=l=>l.map(w=>({ref:{dostawca:w.dostawca,id:w.id},w})),biegi=b=>(b.dziennik?.wpisy??[]).filter(w=>w.grupa==='bieg'&&w.metry&&w.czas)
  const zapytajKtory=(l,wstep,po='przelacz')=>{wybor=l.slice(0,4).map(x=>({...x,dzien:x.w.dzien,metry:x.w.metry,po}));const f=wybor.map((x,i)=>metry('wybor-'+i,'dystans biegu do wyboru',x.w.metry));return wynik({czesci:[czesc('rozmowa',wstep)],fakty:f},{akcje:wybor.map((x,i)=>({rodzaj:'wybor',nr:i,nazwa:nazwaBiegu(x.w)}))})}
  async function kandydaci(i){
    await policz(teraz);const l=biegi(teraz).filter(w=>kluczBiegu(w)!==teraz.klucz)
    if(i.dzien)return l.filter(w=>w.dzien===i.dzien)
    if(i.ktory==='poprzedni')return [l.filter(w=>w.utc<teraz.w.utc).sort((a,b)=>b.utc-a.utc)[0]].filter(Boolean)
    if(i.ktory==='nastepny')return [l.filter(w=>w.utc>teraz.w.utc).sort((a,b)=>a.utc-b.utc)[0]].filter(Boolean)
    if(i.ktory==='tamten'&&tamten)return [tamten.w]
    const k=[wspomniany,tamten?.w,...l.filter(w=>w.dzien===teraz.w.dzien)].filter(w=>w&&kluczBiegu(w)!==teraz.klucz);return k.filter((w,n)=>k.findIndex(x=>kluczBiegu(x)===kluczBiegu(w))===n)
  }
  async function przelacz(ref){
    const b=await otworz(ref);if(b===teraz)return samo('Właśnie o nim rozmawiamy: '+nazwaBiegu(b.w)+'.')
    tamten=teraz;teraz=b;wspomniany=null;wybor=null;okres=null;b.sam=true
    await policz(b);const o=ogolna(b),p='Przełączam się na bieg: '+nazwaBiegu(b.w)+'. Od teraz mówię o nim. '
    return zapamietaj(b,{...o,czesci:[czesc('rozmowa',p.trim()),...krotko(o).czesci],fakty:[...o.fakty,metry('ten-dystans','dystans wybranego biegu',b.w.metry)]},o,{przelaczono:true,opis:b.w})
  }
  function zapamietaj(b,o,goly=o,x={}){
    const k=kontrola(o,goly);b.ostatnie={o:goly,temat:o.temat};if(k.momenty.length)b.momenty=k.momenty
    return wynik(k,{...x,akcje:[...(x.akcje??[]),...przyciski(k)]})
  }
  const przyciski=o=>{const m=o.momenty[0];return m?[...(m.dzialania.wykres?[{rodzaj:'wykres',nazwa:'Pokaż na wykresie',moment:m}]:[]),...(m.dzialania.mapa?[{rodzaj:'mapa',nazwa:'Pokaż na mapie',moment:m}]:[]),...(m.dzialania.powtorka?[{rodzaj:'powtorka',nazwa:'Odtwórz fragment',moment:m}]:[])]:[]}
  // ── Odpowiedzi ──
  function ogolna(b){const o=silnik(b,'co sądzisz o tym biegu');b.watek=o.watek;const ch=b.analiza.raport.charakter;return {...o,czesci:[czesc('wstep',wrazenie(b.analiza)),...o.czesci.filter(x=>x.tekst!==ch.zdanie||ch.skad==='przypuszczenie'),...inny(b)]}}
  function zwykla(b,pytanie,wstep=null){const o=silnik(b,pytanie);if(!o)return null;if(o.temat==='ogolne')return ogolna(b);b.watek=o.watek;if(/^(?:rowno|koncowka|poczatek|kilometr|hip-poczatek)$/.test(o.temat))o.czesci=[...o.czesci,...inny(b)];return wstep?{...o,czesci:[czesc('wstep',wstep),...o.czesci]}:o}
  // Najwolniejszy odcinek razem z porównaniem do zwykłego kilometra tego biegu.
  function najwolniejszy(b){
    const P=b.analiza.raport.powtorzenia,o=zwykla(b,P?'najwolniejsze powtórzenie':'najwolniejszy kilometr'),n=o?.fakty.find(f=>f.id==='najwolniejszy-nr')?.wartosc
    if(!n||b.analiza.raport.tempo.odcinki?.krok!==1000)return o
    const k=silnik(b,n+' kilometr',null),z=zlacz(o,{...k,czesci:k.czesci.filter(x=>!/tętno/i.test(x.tekst)).map(x=>({...x,tekst:x.tekst.replace(/^\d+\. kilometr: [^.]+?\. /,'')}))});const l=b.analiza.raport.tempo.odcinki.lista.find(x=>x.nr===n),rowno=l?.tempo&&l.tempo/b.analiza.raport.tempo.mediana-1<.01;return {...z,temat:'najwolniejszy',czesci:[...(rowno?[czesc('wstep','Właściwie nigdzie, różnice są znikome.')]:[]),...z.czesci]}
  }
  // Wszystkie odcinki po kolei, każdy z faktu silnika.
  function lista(b){
    const P=b.analiza.raport.powtorzenia,n=P?P.lista?.length??0:b.analiza.raport.tempo.odcinki?.lista?.length??0,f=[],l=[]
    for(let k=1;k<=n;k++){const o=silnik(b,P?'powtórzenie '+k:k+' kilometr',null),x=o?.fakty.find(y=>y.id===(P?'powt-czas-':'tempo-odcinek-')+k)??o?.fakty.find(y=>y.jednostka==='s/km');if(x?.zapis){f.push(x);l.push((P?'Powtórzenie '+k:k+'. kilometr')+': '+x.zapis+'.')}}
    return l.length?{czesci:l.map(t=>czesc('fakt',t)),fakty:f,momenty:[],temat:P?'powt-lista':'lista'}:zwykla(b,'tempo')
  }
  function zmeczenie(b,i){
    const r=b.analiza.raport,T=r.tempo,km=i.nr&&T.odcinki?.krok===1000&&!r.powtorzenia?T.odcinki.lista.find(x=>x.nr===i.nr):null
    if(km){const o=zwykla(b,i.nr+' kilometr'),d=km.tempo?km.tempo/T.mediana-1:0;return {...o,czesci:[czesc('wstep',d>=.03?'I to widać w liczbach.':d<=-.03?'Ciekawe, bo liczby mówią co innego: to był szybki kawałek.':'Głowa swoje, zegarek swoje: tempo tu prawie nie drgnęło.'),...o.czesci.filter(x=>!/tętno/i.test(x.tekst))]}}
    if(!r.zPliku)return {czesci:[czesc('rozmowa','Wierzę. Mam z tego biegu tylko dystans i czas, więc nie pokażę, w którym miejscu.')],fakty:[],momenty:[],temat:'zmeczenie'}
    if(i.gora&&r.trasa.stan==='policzone')return zwykla(b,'podbiegi','Podbiegi swoje ważą.')
    if(r.powtorzenia&&i.nr&&i.nr<=r.powtorzenia.lista?.length){const o=zwykla(b,'powtórzenie '+i.nr);if(serio(o))return o}
    if(r.powtorzenia){const o=zwykla(b,'na którym powtórzeniu zwolniłem');return {...o,czesci:[czesc('wstep',r.powtorzenia.zwolnienie?'I to widać w serii.':'Po serii tego nie widać, a to dobrze o niej świadczy.'),...o.czesci]}}
    if(T.zwolnienie)return zwykla(b,'gdzie zwolniłem','I to widać w liczbach.')
    const o=najwolniejszy(b);return {...o,czesci:[czesc('wstep','Ciężko było, a tempo i tak się nie rozsypało.'),...o.czesci]}
  }
  async function gdyby(b,i){
    const P=b.analiza.raport.powtorzenia
    const och=await ochrona()
    if(och===undefined&&dane.ochrona)return samo('Nie mogę teraz sprawdzić, czy treningi nie są wstrzymane, więc nie będę gdybać o starcie. Spróbuj za chwilę.',{temat:'hip-dystans'})
    if(och?.wstrzymane)return samo('Treningi są teraz wstrzymane w One, więc o starcie pogdybamy, gdy to się wyjaśni. Ekran „Dzisiaj” mówi, co trzeba zrobić.',{temat:'hip-dystans'})
    if(P)return samo('To były powtórzenia z przerwami. Średnie tempo całości nic tu nie znaczy, więc nie przeliczę go na '+i.nazwa.replace(/^(?:10|5) km$/,'inny dystans')+'. Do tego lepszy jest bieg ciągły.',{temat:'hip-dystans'})
    const o=silnik(b,'ile by zajął '+(i.metry===21097.5?'półmaraton':i.metry===42195?'maraton':i.metry/1000+' km')+' w tym tempie');if(!o)return null
    b.watek=o.watek
    if(!serio(o))return o
    const moje=o.fakty.find(f=>f.id==='dystans')?.wartosc??b.w.metry
    return {...o,czesci:[...o.czesci.filter(x=>x.rodzaj!=='granica'),czesc('granica','Zakładam to samo tempo od startu do mety, bez postojów.'+(i.metry>moje*1.1?' Ten bieg był krótszy, a na dłuższym dystansie tempo zwykle spada, więc to rachunek, a nie prognoza.':' To rachunek, a nie prognoza.'))]}
  }
  // Dwa biegi obok siebie. Różnicę liczy historia-biegu na dzienniku zawężonym do tej pary, razem z jej przeszkodami.
  function para(b,w){
    const [a,c]=w.utc<b.w.utc?[b.w,w]:[w,b.w],ch=b.analiza.raport.charakter,rodzaj=ch.rodzaj&&ch.pewnosc!=='niepewne'?ch.rodzaj:null,zr=x=>({...x,...(kluczBiegu(x)===b.klucz?{rodzaj}:{})}),h=historiaBiegu(zr(a),[zr(a),zr(c)]),x=h.porownanie,nowszy=a===b.w
    wspomniany=w
    const f=[metry('tamten-dystans','dystans porównywanego biegu',w.metry),metry('ten-dystans','dystans tego biegu',b.w.metry)],kiedy=nazwaBiegu(w)
    if(!x){const p=h.odrzucone[0]?.przeszkody[0]??(Math.abs(w.metry-b.w.metry)/b.w.metry>.15?'mają różny dystans':'różnią się rodzajem treningu'),s=silnik({...b,analiza:calaAnaliza({wpis:w})},'tempo',null),t=silnik(b,'tempo',null);return {czesci:[czesc('fakt','Tamten ('+kiedy+') i ten ('+f[1].zapis+') słabo się porównują: '+p+'.'),...(serio(s)&&serio(t)?[czesc('fakt','Same liczby: tamten '+s.fakty[0].zapis+', ten '+t.fakty[0].zapis+'. Kto był lepszy, z tego nie wynika.')]:[])],fakty:[...f,...(s?.fakty.slice(0,1)??[]),...(t?.fakty.slice(0,1)??[])],momenty:[],temat:'historia'}}
    const F=i=>h.fakty.find(y=>y.id===i),r=F('roznica-ostatni-podobny'),o=F('ostatni-podobny-tempo'),t=fakt('tempo-pary','tempo nowszego biegu',x.tempo,'s/km',{zrodlo:'dziennik osoby',metoda:x.podstawa==='ruch'?'czas ruchu przez dystans':'czas całkowity przez dystans'})
    const [moj,jego]=nowszy?[t,o]:[o,t],male=Math.abs(r.wartosc)<3,lepiej=nowszy?r.wartosc<0:r.wartosc>0
    return {czesci:[czesc('fakt','Wtedy ('+kiedy+'): '+jego.zapis+'. Ten bieg: '+moj.zapis+'.'),czesc('fakt',male?'Praktycznie to samo.':'Ten bieg jest '+(lepiej?'szybszy':'wolniejszy')+' o '+r.zapis.replace(/ (?:szybciej|wolniej)$/,'')+'.'),czesc('granica','To tylko para biegów, więc mówię o tempie, a nie o formie.')],
      fakty:[...f,...(nowszy?[r]:[fakt('roznica-pary','tempo tego biegu wobec nowszego',-r.wartosc,'s/km',{zrodlo:'dziennik osoby',metoda:r.metoda,naRozniceZnak:['wolniej','szybciej']})]),o,t],momenty:[],temat:'historia'}
  }
  function kiedys(b,i){
    if(!b.dziennik)return {czesci:[czesc('brak','Mam tu tylko ten jeden plik, bez dziennika, więc nie porównam go z wcześniejszymi biegami.')],fakty:[],momenty:[],temat:'historia'}
    const cel=i.miesiac?i.miesiac+'-15':przesun(b.w.dzien,-i.temu.dni),okno=i.miesiac?16:i.temu.dni<=7?3:i.temu.dni<=14?5:i.temu.dni<=45?10:20,ch=b.analiza.raport.charakter,tlo={...b.w,rodzaj:ch.rodzaj&&ch.pewnosc!=='niepewne'?ch.rodzaj:null}
    const l=podobneBiegi(tlo,biegi(b)).filter(x=>!x.przeszkody.length&&Math.abs(Date.parse(x.wpis.dzien)-Date.parse(cel))<=okno*864e5).sort((x,y)=>Math.round(y.ocena)-Math.round(x.ocena)||Math.abs(Date.parse(x.wpis.dzien)-Date.parse(cel))-Math.abs(Date.parse(y.wpis.dzien)-Date.parse(cel)))
    if(l.length)return para(b,l[0].wpis)
    const brak=czesc('brak',(i.miesiac?'Z tamtego miesiąca':'Z okolic '+dzienSlowem(cel).replace(/ \d{4}$/,''))+' nie mam biegu podobnego do tego, więc wprost go nie porównam.')
    // Średnia spokojnych biegów ma sens tylko dla spokojnego biegu.
    const s=i.temu?.dni===30&&['Spokojny','Długi','Regeneracja'].includes(tlo.rodzaj)?silnik(b,'jak to wyglądało miesiąc temu',null):null
    return s&&serio(s)?{...s,czesci:[brak,...s.czesci]}:{czesci:[brak],fakty:[],momenty:[],temat:'historia'}
  }
  function przyczyna(b){
    const t=b.ostatnie?.temat??'',q=/^tetno/.test(t)?'dlaczego tętno':/^powt/.test(t)?'dlaczego zwolniłem na powtórzeniu':/^kilometr|^najwol/.test(t)?null:'dlaczego zwolniłem'
    if(q)return zwykla(b,q)
    const o=b.ostatnie.o,pw=o.czesci.filter(x=>/podbieg|postój|pod górę|w dół/.test(x.tekst));return {...o,czesci:pw.length?[...pw,czesc('granica','Więcej z samego pliku nie wyczytam.')]:[czesc('brak','Plik pokazuje, co się stało, ale nie dlaczego. Podbiegu ani postoju tam nie widzę, a resztę znasz tylko Ty.')]}
  }
  const ROZMOWA={
    witaj:()=>samo('Cześć! '+(teraz?'Mam otwarty bieg: '+nazwaBiegu(teraz.w)+'. Od czego zaczynamy?':'Otwórz bieg albo zapytaj o cały tydzień.')),
    dzieki:()=>samo(['Jasne. Pytaj dalej, jeśli coś Cię ciekawi.','Do usług. Wąs się cieszy.','Proszę bardzo.'][zart++%3]),
    kim:()=>samo('Wiesław, program z wąsem. Czytam Twój bieg i dziennik, liczę na tym urządzeniu i mówię, co z tego widać. Niczego nie zapisuję i nie zmieniam. Można mnie wyłączyć w każdej chwili.'),
    zart:()=>samo(['Interwały są jak pranie: najgorsze jest między jednym a drugim.','Mówią, że bieganie dodaje lat. Po dwudziestym kilometrze czuć każdy z nich.','Zegarek mówi „odpocznij”, kanapa mówi „odpocznij”. Dwóch na jednego.'][zart++%3]),
    zmiana:()=>samo('Tylko odczytuję dane. Niczego nie zmieniłem. Zrobisz to na karcie treningu albo w planie.'),
    gadka:()=>samo('Przyjąłem. Ja widzę tylko liczby z biegu, więc jeśli chcesz, zapytaj o któryś kawałek.'),
    poza:()=>samo('Tego nie ma w danych z biegu, więc nie będę zgadywać. Mogę opowiedzieć o tempie, kilometrach, trasie albo porównaniach.'),
    nic:()=>samo('Napisz, co Cię ciekawi w tym biegu.'),
    'nie-wiem':()=>samo('Nie wiem, o co pytasz. Chodzi o tempo, konkretny kilometr, końcówkę czy porównanie z innym biegiem?',{akcje:PYTANIA.map(p=>({rodzaj:'pytanie',nazwa:p}))})}
  // Jutro z planu, tylko do odczytu. Wstrzymanych treningów nie czytam na głos.
  async function jutro(){
    const nie='Nie układam treningów i nie radzę, co biegać dalej. To jest w Twoim planie.'
    if(!dane.planDnia)return samo(nie+' Mogę powiedzieć, jak wyszedł ten bieg.')
    const och=await ochrona();if(dane.ochrona&&(och===undefined||och?.wstrzymane))return samo(och?'Treningi są teraz wstrzymane w One. Ekran „Dzisiaj” mówi, co trzeba zrobić.':'Nie mogę teraz sprawdzić, czy treningi nie są wstrzymane. Zajrzyj na ekran „Dzisiaj”.')
    const l=(await dane.planDnia(przesun(dzien(),1))).filter(j=>j.stan!=='odpoczynek'),f=[],z=l.map((j,i)=>{const m=j.metry?metry('jutro-'+i,'dystans z planu na jutro',j.metry):null;if(m)f.push(m);return j.typ+(m?', '+m.zapis:'')})
    return wynik({czesci:[czesc('fakt',z.length?'Nie doradzam, co biegać. Jutro w planie: '+z.join('; ')+'.':'Nie doradzam, co biegać, a na jutro plan nic nie mówi.')],fakty:f,temat:'plan-jutro'})
  }
  function zapomnij(){teraz=tamten=wspomniany=okres=wybor=null;styl=null;znane.clear();cicho=false}
  // O którym kilometrze albo powtórzeniu była ostatnia odpowiedź.
  const numer=b=>{const l=(b?.ostatnie?.o.fakty??[]).map(f=>f.id.match(/^(?:tempo-odcinek|powt-czas)-(\d+)$/)?.[1]).filter(Boolean);return /^(?:kilometr|powtorzenie|najszybszy|najwolniejszy|powt-najlepsze)/.test(b?.ostatnie?.temat??'')&&new Set(l).size===1?+l[0]:null}
  async function odpowiedz(tekst,sygnal){
    const g=granica(tekst);if(g){if(g.poziom==='112')wstrzymana=g.tekst;return samo(g.tekst+(g.poziom==='112'?' Żeby wrócić do biegu, zakończ tę rozmowę i otwórz bieg jeszcze raz.':''),{stop:g.poziom,temat:'zdrowie'})}
    if(wstrzymana){const s=zrozum(tekst,{dzis:dzien()});return s.co==='sterowanie'&&s.wola!=='cisza'?samo('',{sterowanie:s.wola}):samo('Rozmowa o bieganiu stoi. '+wstrzymana,{stop:'112',temat:'zdrowie'})}
    const i=zrozum(tekst,{dzis:dzien(),watek:teraz?.watek??null,temat:teraz?.ostatnie?.temat??null,cicho,przedOkresem:okres,wybor,seria:!!teraz?.analiza?.raport.powtorzenia,bieg:teraz?{metry:teraz.w.metry,dzien:teraz.w.dzien}:null,numer:numer(teraz)})
    ostatniRuch=i.co;if(i.co==='sterowanie'){cicho=i.wola==='cisza';return samo(cicho?'Dobrze, milczę.':'',{sterowanie:i.wola})}
    cicho=false
    if(i.co==='zapomnij'){
      if(i.wszystko){const ref=teraz?.ref;zapomnij();if(ref){await sprawdz();teraz=await otworz(ref)}return samo('Zapomniałem całą rozmowę. Dziennik i plan zostają bez zmian.',{zapomnij:'wszystko'})}
      if(i.bieg&&teraz){const k=teraz.klucz;Object.assign(teraz,{watek:null,ostatnie:null,momenty:[]});return samo('Zapomniałem, co mówiliśmy o tym biegu. Sam bieg zostaje w dzienniku.',{zapomnij:{bieg:k}})}
      const t=i.temat??teraz?.ostatnie?.temat??null;if(teraz)Object.assign(teraz,{watek:null,ostatnie:null,momenty:[]});return samo('Dobrze, tego wątku nie było.',{zapomnij:{bieg:teraz?.klucz??null,temat:t}})
    }
    if(i.co==='jutro'){await sprawdz();return jutro()}
    if(ROZMOWA[i.co])return ROZMOWA[i.co]()
    const zmiana=await sprawdz();if(sygnal?.aborted)throw blad('przerwane')
    const r=await sportowa(i,tekst,sygnal);return zmiana?{...r,tekst:zmiana+r.tekst,czesci:[czesc('uwaga',zmiana.trim()),...r.czesci],odNowa:true}:r
  }
  async function sportowa(i,tekst,sygnal){
    if(i.co==='okres'){
      if(!dane.okres)return samo('Mam tu tylko ten jeden plik, bez dziennika, więc okresu nie policzę.')
      const t=await odpowiedzOOkresie(dane.okres(dzien()),i.okres);okres=i.okres;return samo(t??'Brakuje danych dla tego okresu.',{temat:'okres'})
    }
    okres=null
    if(!teraz)return samo('Najpierw wybierz bieg, o którym mówimy.')
    if(i.co==='wybor'){const x=wybor[i.nr];wybor=null;if(x.po==='porownaj'){await policz(teraz);return dalej(teraz,para(teraz,x.w),i)}return przelacz(x.ref)}
    const b=teraz;await policz(b);if(sygnal?.aborted)throw blad('przerwane')
    wybor=null
    if(i.co==='inny'){
      if(!b.dziennik)return samo('Mam tu tylko ten jeden plik. Żeby przejść do innego biegu, otwórz go w dzienniku.')
      const l=await kandydaci(i);if(l.length===1)return przelacz(l[0])
      if(l.length)return zapytajKtory(refy(l),'O który bieg chodzi?')
      const inne=biegi(b).filter(w=>kluczBiegu(w)!==b.klucz).sort((x,y)=>y.utc-x.utc);return inne.length?zapytajKtory(refy(inne.slice(0,3)),i.dzien?'Z tego dnia nie widzę innego biegu. Może któryś z tych?':'Nie wiem, który masz na myśli. Ostatnie biegi:'):samo('Nie mam w dzienniku innego biegu.')
    }
    if(i.co==='porownaj'){
      if(i.podobne&&b.dziennik)return dalej(b,zwykla(b,'porównaj z podobnymi biegami'),i)
      if(i.temu||i.miesiac)return dalej(b,kiedys(b,i),i)
      if(!b.dziennik)return dalej(b,kiedys(b,i),i)
      const l=await kandydaci({...i,ktory:i.poprzedni?'poprzedni':'drugi'});if(l.length===1){const s=await dane.wpis(l[0]);return s?dalej(b,para(b,surowyNaWpis(s)),i):samo('Tamtego biegu nie ma już w dzienniku.')}
      if(l.length)return zapytajKtory(refy(l),'Z którym porównać?','porownaj')
      if(i.dzien)return samo('Z tego dnia nie widzę innego biegu.');return dalej(b,zwykla(b,'porównaj z podobnymi biegami'),i)
    }
    if(i.co==='pokaz'){
      const o=surowa(b,'pokaż'),l=o.momenty.length?o.momenty:b.momenty;if(!l.length)return samo('Powiedz, który moment pokazać, na przykład najszybszy kilometr albo największy podbieg.',{akcje:['Gdzie najbardziej zwolniłem?','Który kilometr był najszybszy?'].map(p=>({rodzaj:'pytanie',nazwa:p}))})
      const m=l[0],gdzie=i.gdzie==='powtorka'&&m.dzialania.powtorka?'powtorka':i.gdzie!=='wykres'&&m.dzialania.mapa?'mapa':'wykres',z=o.momenty.length?o:surowa(b,'pokaż',{...o.watek,bieg:{klucz:b.analiza.raport.bieg.klucz,wersja:b.analiza.raport.bieg.wersja},ostatni:{temat:'kilometr',fakty:[],momenty:l.map(x=>x.id)}})
      return wynik(kontrola({...z,czesci:z.czesci.filter(x=>!/^Nie ma tu położenia/.test(x.tekst)).concat(gdzie==='wykres'&&i.gdzie!=='wykres'?[czesc('brak','Mapy tego miejsca nie ma, więc zaznaczam na wykresie.')]:[])}),{wykonaj:{rodzaj:gdzie,moment:m},temat:'pokaz',akcje:przyciski({momenty:l})})
    }
    if(i.co==='styl'){
      if(i.styl==='dokladnie'&&styl==='krotko'||i.styl!=='dokladnie')styl=i.styl==='dokladnie'?null:i.styl
      const o=b.ostatnie?.o??ogolna(b);return zapamietaj(b,wStylu(b,o,i.styl),o)
    }
    const o=i.co==='gdyby'?await gdyby(b,i):i.co==='najwolniejszy'?najwolniejszy(b):i.co==='lista'?lista(b):i.co==='zmeczenie'?zmeczenie(b,i):i.co==='przyczyna'?przyczyna(b):zwykla(b,i.pytanie)
    if(!o)return ROZMOWA['nie-wiem']()
    if(o.sterowanie===null&&o.tekst!==undefined)return b.ostatnie={o,temat:o.temat},o
    if(o.temat==='dlaczego-tak'||o.temat==='zdrowie')return wynik(kontrola(o))
    return dalej(b,o,i)
  }
  // Ustawiony wcześniej styl („bez wykładu”) trzyma się do odwołania. Zewnętrzny model może najwyżej zmienić słowa.
  async function dalej(b,o,i){
    const s=i.styl??styl,x=zapamietaj(b,s?wStylu(b,o,s):o,o)
    return ujmij&&!x.odrzucona?ujmij({wynik:x,analiza:b.analiza,watek:b.watek,pytanie:i.pytanie??i.co}):x
  }
  return {
    async zacznij(ref){nr++;kto=await dane.kto();const byl=teraz;teraz=await otworz(ref);if(byl&&byl!==teraz)tamten=byl;wybor=null;return teraz.w},
    // Jedna odpowiedź naraz. Wynik po przerwaniu albo po nowszym pytaniu nie wraca na ekran.
    async powiedz(tekst,{sygnal}={}){const moj=++nr,r=await odpowiedz(tekst,sygnal);r.ruch=ostatniRuch;if(sygnal?.aborted||moj!==nr)throw blad('przerwane');return r},
    async wybierz(n){return this.powiedz(['ten pierwszy','ten drugi','ten trzeci','ten czwarty'][n])},
    // Działa od razu i bez sieci: bieg zostaje wybrany, a wszystko policzone wcześniej znika.
    ustawZdrowie(tak){nr++;zdrowie=tak===true;znane.clear();tamten=wspomniany=null;if(teraz){teraz={...teraz,kontekst:nowyKontekst({osoba:kto.osoba,relacja:kto.relacja,wpis:teraz.w,zgody:{zdrowie}}),analiza:null,watek:null,ostatnie:null,momenty:[]};znane.set(teraz.klucz,teraz)}},
    zamknij(){nr++;zapomnij();kto=null},
    stan:()=>({bieg:teraz?.klucz??null,wersja:teraz?.w.wersja??null,tamten:tamten?.klucz??null,temat:teraz?.ostatnie?.temat??null,styl,znane:znane.size,wstrzymana:!!wstrzymana,bezPliku:teraz?.bezPliku??null,sam:teraz?.sam??false})}
}
