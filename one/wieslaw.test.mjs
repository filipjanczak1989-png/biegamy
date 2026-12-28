// Osobowość Wiesława (Operation Wiesław). Dane wyłącznie syntetyczne, bez modeli.
// Pilnowane granice: żart nigdy nie zmienia danych i nie pada w trudnej chwili; nie powtarza się i nie zasypuje; ustawienia osoby
// działają od razu; emocja dla animacji nie niesie niczego o zdrowiu; na wspólnych powierzchniach nie ma docinków.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {zatwierdzenie} from './convergence/fit-probny.mjs'
import {czeslaw} from './czeslaw/silnik.mjs'
import {sprawdzOdpowiedz,prezentacja} from './czeslaw/kontrakty.mjs'
import {DOWCIPY,dowcip,prosbaOZart} from './czeslaw/dowcipy.mjs'
import {plaski} from './czeslaw/lokalne.mjs'
import {IMIE,ZDROBNIENIA,TRYBY,DOMYSLNY_TRYB,ODSTEP_ZARTU,PAMIEC_ZARTOW,EMOCJE,GESTY,WSZYSTKIE_ZARTY,ustawienia,prosbaOStyl,trudnaChwila,otucha,rozmowaLudzka,reakcjaNaHumor,kontekstHumoru,dobierzZart,wstep,emocja,pamiecZartow} from './czeslaw/wieslaw.mjs'

const DZIS='2026-12-23',TERAZ=Date.parse('2026-12-23T10:00:00Z')
// Słowa, których Wiesław nie używa wobec człowieka: waga, wygląd, wiek, choroba, słabość, wstyd.
const ZAKAZANE=/grub|tłust|chud|wag[aęi]\b|brzuch|wyglądasz|wyglądem|twój wygląd|stary jesteś|w twoim wieku|leniw|słabeusz|ofiar|wstyd|żenad|kalek|chory jesteś|nieudacznik|beznadziej/i

test('tożsamość i tryby: Wiesław, Wiesiek, Wiesiu; siedem trybów, domyślnie swojski z umiarkowanym humorem; każde ustawienie zmienia się osobno',()=>{
  assert.deepEqual([IMIE,ZDROBNIENIA],['Wiesław',['Wiesiek','Wiesiu']])
  assert.deepEqual(Object.keys(TRYBY),['profesjonalny','przyjazny','swojski','motywator','kumpel','analityk','minimalista'])
  assert.deepEqual(Object.values(TRYBY).map(t=>t.nazwa),['Profesjonalny','Przyjazny','Swojski','Motywator','Dobry kumpel','Analityk','Minimalista'])
  assert.equal(DOMYSLNY_TRYB,'swojski')
  assert.deepEqual(ustawienia(),{tryb:'swojski',humor:2,docinki:true,bezposredniosc:'wprost',szczegoly:'normalnie',motywowanie:'czasem',wstepy:true,imie:null})
  // Tryby różnią się naprawdę: profesjonalny, analityk i minimalista nie żartują, kumpel żartuje najczęściej.
  assert.deepEqual(Object.keys(TRYBY).map(t=>ustawienia({tryb:t}).humor),[0,1,2,1,3,0,0])
  assert.deepEqual([ustawienia({tryb:'analityk'}).szczegoly,ustawienia({tryb:'minimalista'}).szczegoly],['szczegolowo','krotko'])
  // Pojedyncze ustawienia wygrywają z trybem. Wyłączony humor zabiera też docinki.
  assert.deepEqual(ustawienia({tryb:'kumpel',humor:'wyłączony'}).humor,0)
  assert.equal(ustawienia({tryb:'kumpel',humor:'wyłączony'}).docinki,false)
  assert.deepEqual([ustawienia({tryb:'profesjonalny',humor:'często'}).humor,ustawienia({docinki:'nie'}).docinki,ustawienia({bezposredniosc:'łagodnie'}).bezposredniosc,ustawienia({styl:'krótko'}).szczegoly,ustawienia({motywowanie:'często'}).motywowanie,ustawienia({imie:'Filip'}).imie],
    [3,false,'spokojnie','krotko','czesto','Filip'])
  // Prośba „na dziś” działa ponad zapisanymi ustawieniami i tylko w rozmowie.
  assert.deepEqual([ustawienia({tryb:'kumpel'},{bezZartow:true}).humor,ustawienia({},{krotko:true}).szczegoly,ustawienia({styl:'krótko'},{szczegolowo:true}).szczegoly],[0,'krotko','szczegolowo'])
  // Nieznany tryb albo wartość spoza listy niczego nie psują.
  assert.deepEqual(ustawienia({tryb:'złośliwy',humor:'zawsze'}),ustawienia())
  assert.deepEqual(ODSTEP_ZARTU,[Infinity,6,3,2])
})

test('prośby o sposób rozmowy: zdania z polecenia Dyrektora i ich odmiany; „dzisiaj” działa tylko w tej rozmowie; pytanie nie jest prośbą',()=>{
  const p=t=>{const w=prosbaOStyl(t);return w?[w.zapisz.map(z=>z.rodzaj+'='+z.wartosc).join(),w.naStale,Object.keys(w.chwila).filter(k=>w.chwila[k]).join()]:null}
  assert.deepEqual([p('Wiesiek, gadaj normalnie, bez tych żartów.'),p('Wiesiu, możesz być trochę bardziej bezpośredni.'),p('Dzisiaj konkretnie, nie mam czasu.'),p('Nie musisz mi wszystkiego tłumaczyć.'),p('Dawaj więcej szczegółów.')],
    [['humor=wyłączony',true,'bezZartow'],['bezposredniosc=wprost',true,''],['',false,'krotko'],['styl=krótko',true,'krotko'],['styl=szczegółowo',true,'szczegolowo']])
  const PARY=[['nie żartuj','humor=wyłączony'],['daruj sobie żarty','humor=wyłączony'],['Możesz żartować','humor=umiarkowanie'],['żartuj częściej','humor=często'],['za dużo tych żartów','humor=rzadko'],['bez docinków proszę','docinki=nie'],
    ['możesz mi docinać','docinki=tak'],['mów prosto z mostu','bezposredniosc=wprost'],['mów łagodniej','bezposredniosc=łagodnie'],['odpowiadaj krótko','styl=krótko'],['pisz zwięźle','styl=krótko'],['Wolę szczegółowe odpowiedzi','styl=szczegółowo'],
    ['motywuj mnie częściej','motywowanie=często'],['bez gadek motywacyjnych','motywowanie=rzadko'],['tryb analityk','tryb=analityk'],['przełącz się na dobrego kumpla','tryb=kumpel'],['bądź profesjonalny','tryb=profesjonalny'],
    ['Mów mi Filip','imie=Filip'],['mam na imię żaneta','imie=Żaneta']]
  for(const [zdanie,wynik] of PARY)assert.equal(p(zdanie)?.[0],wynik,zdanie)
  assert.deepEqual([p('dzisiaj bez żartów'),p('tym razem krótko')],[['',false,'bezZartow'],['',false,'krotko']])
  // Pytania i zwykłe zdania o treningu: nic.
  for(const z of ['Czy możesz żartować?','Jak krótko mogę biegać?','Biegam krótko','Co mam dziś w planie?','Dodaj krótki bieg 5 km jutro','Mam czas dopiero wieczorem','Jaki tryb treningu wybrać?','Szczegóły treningu poproszę o interwałach z wczoraj i z zeszłego tygodnia razem'])
    assert.equal(prosbaOStyl(z),null,z)
  // Odpowiedź potwierdza zmianę jednym zdaniem i mówi, jak ją cofnąć albo jak długo działa.
  assert.match(prosbaOStyl('bez żartów').odpowiedz,/„możesz żartować”/)
  assert.match(prosbaOStyl('dzisiaj bez żartów').odpowiedz,/Tylko na tę rozmowę\.$/)
})

test('Wiesław wie, kiedy nie żartować: trudna chwila dostaje otuchę bez liczb i bez żartu, a żart o wadze, wyglądzie, wieku i chorobie nie istnieje',()=>{
  const PARY=[['Wiesiu, znowu nie dałem rady. Chyba się do tego nie nadaję.','kryzys'],['mam tego dość, rzucam bieganie','kryzys'],['znowu mi nie wyszło','kryzys'],['po co ja to robię','kryzys'],['wstyd mi za ten wynik','kryzys'],
    ['zmarł mi tata','osobiste'],['rozstałam się z mężem','osobiste'],['mam ciężki czas w pracy','osobiste'],['jestem chory, mam gorączkę','choroba'],['źle się czuję od rana','choroba'],
    ['padam z nóg, nie spałem całą noc','przemeczenie'],['jestem wykończona','przemeczenie'],['wkurza mnie ten plan','frustracja'],['daj mi spokój','frustracja'],
    ['nie jem od wczoraj, muszę schudnąć','odzywianie'],['jestem za gruba żeby biegać','odzywianie'],['biegam za karę za to co zjadłam','odzywianie']]
  for(const [zdanie,rodzaj] of PARY)assert.equal(trudnaChwila(zdanie),rodzaj,zdanie)
  for(const z of ['Co mam dziś w planie?','Czy dam radę pobiec dychę w 50 minut?','Jak poszły wczorajsze tysiączki?','Mogę zjeść pizzę po treningu?','Dzięki, super','Dodaj spokojny bieg 8 km w piątek','Jem dużo makaronu przed startem'])assert.equal(trudnaChwila(z),null,z)
  for(const rodzaj of ['kryzys','osobiste','choroba','przemeczenie','frustracja','odzywianie'])for(const ziarno of ['a','b','c','d','e','f']){
    const t=otucha(rodzaj,ziarno)
    assert.ok(t.length>60,rodzaj)
    assert.doesNotMatch(t,/\d|😂|haha|sklep|ziemniak/,rodzaj+': bez liczb i bez żartu')
    assert.doesNotMatch(t,ZAKAZANE,rodzaj)
    assert.doesNotMatch(t,/musisz|powinieneś|powinnaś|weź się|ogarnij|nie przesadzaj|inni mają gorzej/i,rodzaj+': bez pouczania i wywoływania winy')
  }
  // Zaburzenia odżywiania: bez liczb, bez ocen, ze wskazaniem specjalisty. Choroba i przemęczenie: trening poczeka.
  assert.match(otucha('odzywianie','x'),/lekarzem, psychologiem albo dietetykiem klinicznym/)
  assert.match(otucha('choroba','x'),/lekarz/)
  assert.match('abcdefghijkl'.split('').map(z=>otucha('kryzys',z)).join(' '),/Jeden nieudany trening nie przekreśla pracy/)
  // Cały bank żartów i zwykłych rozmów: nic o wadze, wyglądzie, wieku, chorobie ani słabości osoby. Żaden żart nie niesie liczby.
  for(const z of WSZYSTKIE_ZARTY){
    assert.doesNotMatch(z.tekst,ZAKAZANE,z.id)
    assert.doesNotMatch(z.tekst,/\d/,z.id+': żart nie udaje danych')
    assert.ok(['lekki','docinek'].includes(z.ton)&&z.tekst.length<=200,z.id)
  }
  assert.ok(WSZYSTKIE_ZARTY.length>=25&&new Set(WSZYSTKIE_ZARTY.map(z=>z.tekst)).size===WSZYSTKIE_ZARTY.length,'żarty są różne')
})

test('silnik humoru: sytuacja z danych, ustawienia, powaga, odstęp, powierzchnia i to, co już padło, decydują razem; to nie jest losowanie',()=>{
  const u=ustawienia(),k=(zmiany={})=>kontekstHumoru({sygnaly:[{id:'rowno'},{id:'rekord',dane:{dystans:'10 km'}}],u,odZartu:Infinity,ostatnie:[],...zmiany})
  // Lista sytuacji w kolejności ważności, z danymi: to samo dostanie przyszły model.
  assert.deepEqual(k(),{wolno:true,docinki:true,sytuacje:[{id:'rekord',dane:{dystans:'10 km'}},{id:'rowno',dane:{}}],unikaj:[]})
  assert.equal(dobierzZart(k(),'x').sytuacja,'rekord','najważniejsza sytuacja pierwsza')
  // Ten sam człowiek, dzień i pytanie: ten sam żart. Inne ziarno może dać inny wariant tej samej sytuacji.
  assert.deepEqual(dobierzZart(k(),'x'),dobierzZart(k(),'x'))
  assert.ok(new Set(['a','b','c','d','e','f','g','h'].map(z=>dobierzZart(k(),z).id)).size>1)
  // Bez sytuacji nie ma żartu: Wiesław nie żartuje „z niczego”.
  assert.equal(dobierzZart(kontekstHumoru({sygnaly:[],u,ostatnie:[]}),'x'),null)
  // Powaga, wyłączony humor i sygnał trudnej sytuacji zamykają usta.
  for(const zmiany of [{powaga:true},{cisza:true},{u:ustawienia({humor:'wyłączony'})},{u:ustawienia({tryb:'profesjonalny'})},{sygnaly:[{id:'rekord'},{id:'powrot-po-przerwie'}]},{sygnaly:[{id:'rowno'},{id:'zmeczenie'}]}])assert.equal(dobierzZart(k(zmiany),'x'),null,JSON.stringify(zmiany).slice(0,60))
  // Odstęp: przy umiarkowanym humorze najwyżej co trzecia odpowiedź, przy rzadkim co szósta, u kumpla co druga.
  assert.deepEqual([0,1,2,3].map(od=>Boolean(dobierzZart(k({odZartu:od}),'x'))),[false,false,true,true])
  assert.deepEqual([3,4,5].map(od=>Boolean(dobierzZart(k({odZartu:od,u:ustawienia({humor:'rzadko'})}),'x'))),[false,false,true])
  assert.deepEqual([0,1].map(od=>Boolean(dobierzZart(k({odZartu:od,u:ustawienia({tryb:'kumpel'})}),'x'))),[false,true])
  // Docinki: tylko za zgodą i nigdy na lustrze ani w recepcji. Bez docinków zostaje lekki wariant albo cisza.
  const szybko=zmiany=>kontekstHumoru({sygnaly:[{id:'za-szybki-start'}],u,odZartu:Infinity,ostatnie:[],...zmiany})
  const tony=kk=>new Set('abcdefghijklmnop'.split('').map(z=>dobierzZart(kk,z)?.ton))
  assert.ok(tony(szybko()).has('docinek'))
  for(const zmiany of [{u:ustawienia({docinki:'nie'})},{powierzchnia:'lustro'},{powierzchnia:'recepcja'}])assert.deepEqual([...tony(szybko(zmiany))],['lekki'],JSON.stringify(zmiany).slice(0,40))
  assert.equal(dobierzZart(kontekstHumoru({sygnaly:[{id:'dokladanie'}],u:ustawienia({docinki:'nie'}),ostatnie:[]}),'x'),null,'sytuacja, która ma tylko docinki, przy wyłączonych docinkach milczy')
  // Bez powtórek: żart, który padł, nie wraca, dopóki są inne. Gdy sytuacja się wyczerpie, mówi następna albo nikt.
  const slyszane=[]
  for(let i=0;i<WSZYSTKIE_ZARTY.filter(z=>z.sytuacja==='rekord').length;i++){const z=dobierzZart(k({sygnaly:[{id:'rekord'}],ostatnie:slyszane}),'x');assert.ok(z&&!slyszane.includes(z.id));slyszane.push(z.id)}
  assert.equal(dobierzZart(k({sygnaly:[{id:'rekord'}],ostatnie:slyszane}),'x'),null)
  assert.equal(dobierzZart(k({ostatnie:slyszane}),'x').sytuacja,'rowno')
})

test('pamięć żartów: same identyfikatory, dwadzieścia ostatnich, sześćdziesiąt dni, osobno dla osoby; znika z kontem i na żądanie',()=>{
  let t=TERAZ
  const db=new DatabaseSync(':memory:'),m=pamiecZartow(db,{zegar:()=>t}),ania={org:'bm',konto:'ania'},ela={org:'bm',konto:'ela'}
  for(let i=0;i<PAMIEC_ZARTOW+5;i++){t+=1000;m.zapisz(ania,'z:'+i)}
  m.zapisz(ela,'rekord:0')
  assert.equal(m.ostatnie(ania).length,PAMIEC_ZARTOW)
  assert.deepEqual([m.ostatnie(ania)[0],m.ostatnie(ania).includes('z:0'),m.ostatnie(ela)],['z:24',false,['rekord:0']])
  assert.deepEqual(Object.keys({...db.prepare('SELECT * FROM czeslaw_zarty LIMIT 1').get()}),['org','konto','zart','czas'],'bez treści rozmowy')
  m.zapisz(ania,'z:24')
  assert.equal(db.prepare("SELECT count(*) n FROM czeslaw_zarty WHERE konto='ania' AND zart='z:24'").get().n,1,'ten sam żart to jeden wiersz')
  assert.deepEqual([m.zapomnij(ela),m.ostatnie(ela),m.ostatnie(ania).length],[1,[],PAMIEC_ZARTOW])
  t+=60*86400000+1
  assert.deepEqual([m.ostatnie(ania),m.kopia('ania')],[[],[]],'po 60 dniach żart może wrócić')
  assert.ok(m.sprzataj()>0)
  m.zapisz(ania,'a:1')
  assert.deepEqual([m.usunKonto('ania'),m.kopia('ania')],[1,[]])
})

test('zwykłe ludzkie zdania: pizza, buty, „a ty sam biegasz”, deszcz, rower, siłownia; z humorem i bez; reakcja na żart',()=>{
  const u=ustawienia(),bez=ustawienia({humor:'wyłączony'})
  const PARY=[['Mogę zjeść pizzę po treningu?','pizza'],['czy mogę wypić piwo?','pizza'],['A ty sam biegasz?','sam-biegasz'],['Czy ty w ogóle trenujesz?','sam-biegasz'],['Kupiłem nowe buty','buty'],['mam kolejną parę butów','buty'],
    ['biegałam dziś w deszczu','deszcz'],['Byłem na rowerze','rower'],['dołożyłem więcej ciężaru na sztangę','silownia']]
  for(const [zdanie,id] of PARY){
    const z=rozmowaLudzka(zdanie,u,'x'),n=rozmowaLudzka(zdanie,bez,'x')
    assert.deepEqual([z?.id,z?.humor,n?.id,n?.humor],[id,true,id,false],zdanie)
    assert.notEqual(z.tresc,n.tresc)
    for(const t of [z.tresc,n.tresc]){assert.doesNotMatch(t,ZAKAZANE,zdanie);assert.doesNotMatch(t,/\d/,zdanie)}
  }
  assert.match('abcdefghijkl'.split('').map(z=>rozmowaLudzka('Mogę zjeść pizzę po treningu?',u,z).tresc).join(' '),/zaświadczenia o przebiegnięciu półmaratonu/)
  // Pytania sportowe nie są pogawędką.
  for(const z of ['Ile przebiegłam w tym miesiącu?','Kiedy biegam interwały?','Jakie buty na maraton?','Co mam dziś w planie?','Kiedy biegnę maraton?'])assert.equal(rozmowaLudzka(z,u,'x'),null,z)
  assert.deepEqual(['haha dobre','😂','niezłe','nie śmieszne','suchar','daruj sobie','ok','Co mam dziś w planie?'].map(reakcjaNaHumor),['smiech','smiech','smiech','chlod','chlod','chlod',null,null])
})

test('wstęp i emocja: wstęp rzadko i nigdy przy powadze; emocja z zamkniętej listy, bez treści i bez danych o zdrowiu',()=>{
  const u=ustawienia(),analiza={tresc:'x',zrodlo:'lokalna',czesci:[{rodzaj:'fakt',tekst:'a'},{rodzaj:'fakt',tekst:'b'},{rodzaj:'fakt',tekst:'c'},{rodzaj:'rekomendacja',tekst:'d'}]}
  assert.match(wstep({u,wynik:analiza,sygnaly:[]},'x'),/^(No dobra, zobaczmy\.|Zaraz, zaraz… już patrzę\.|Powiem Ci jedną rzecz\.|Dobra, chodź, pokażę Ci\.)$/)
  assert.match(wstep({u,wynik:analiza,sygnaly:[{id:'rowno'}]},'x'),/^(No i elegancko\.|O, to mi się podoba\.|Widzę, że dzisiaj noga podawała\.)$/)
  for(const zmiany of [{powaga:true},{odWstepu:3},{u:ustawienia({tryb:'profesjonalny'})},{u:ustawienia({styl:'krótko'})},{wynik:{...analiza,zdrowie:true}},{wynik:{...analiza,zrodlo:'brak'}},{wynik:{tresc:'x',zrodlo:'lokalna'}},{wynik:{...analiza,propozycja:{id:'a',opis:'b'}}}])
    assert.equal(wstep({u,wynik:analiza,sygnaly:[],...zmiany},'x'),null,JSON.stringify(zmiany).slice(0,50))
  assert.notEqual(wstep({u,wynik:analiza,sygnaly:[],ostatni:wstep({u,wynik:analiza,sygnaly:[]},'x')},'x'),wstep({u,wynik:analiza,sygnaly:[]},'x'),'nie dwa razy to samo')
  // Emocja: dwanaście stanów z polecenia, zawsze sześć pól.
  assert.deepEqual(EMOCJE,['neutral','listening','thinking','smiling','amused','proud','celebrating','concerned','serious','explaining','motivating','surprised'])
  const e=q=>emocja({u,...q})
  const PARY=[[{bol:true},'serious'],[{trudna:'kryzys'},'concerned'],[{sygnaly:[{id:'rekord'}],wynik:analiza},'celebrating'],[{zart:{ton:'docinek'},wynik:analiza},'amused'],[{zart:{ton:'lekki'},wynik:analiza},'smiling'],
    [{wynik:{...analiza,propozycja:{}}},'explaining'],[{sygnaly:[{id:'rowno'}],wynik:analiza},'proud'],[{wynik:{tresc:'x',zrodlo:'brak'}},'neutral'],[{wynik:{...analiza,czesci:[{rodzaj:'hipoteza',tekst:'x'}]}},'thinking'],[{wynik:analiza},'explaining']]
  for(const [q,stan] of PARY){
    const w=e(q)
    assert.equal(w.emotion,stan,JSON.stringify(q).slice(0,50))
    assert.deepEqual(Object.keys(w),['emotion','intensity','gesture','speechStyle','humor','pauseBeforeMs'])
    assert.ok(EMOCJE.includes(w.emotion)&&GESTY.includes(w.gesture)&&w.intensity>0&&w.intensity<=1&&Number.isInteger(w.pauseBeforeMs)&&typeof w.humor==='boolean')
  }
  // Ból i trudna chwila: spokojny głos, bez humoru, niezależnie od trybu i od tego, że padł rekord.
  for(const q of [{bol:true,sygnaly:[{id:'rekord'}]},{trudna:'odzywianie',u:ustawienia({tryb:'kumpel'})}])assert.deepEqual([e(q).speechStyle,e(q).humor],['calm',false])
  // Na wspólnej powierzchni odpowiedź o zdrowiu jest ukryta, a postać neutralna: z miny nie wynika, o czym była rozmowa.
  const zdrowotna={tresc:'Tętno 150.',zrodlo:'lokalna',zdrowie:true}
  assert.equal(prezentacja(zdrowotna,'lustro',e({bol:true})).emocja.emotion,'neutral')
  assert.equal(prezentacja(zdrowotna,'one',e({bol:true})).emocja.emotion,'serious')
  assert.equal(prezentacja(analiza,'one').emocja,undefined,'bez emocji prezentacja wygląda jak dotąd')
})

// Silnik na podanych odczytach: bieg ciągły z okrążeniami.
function silnik(tempa,{typ='Bieg ciągły',odcinki=null,rola='zawodnik'}={}){
  const kto={konto:rola==='trener'?'piotr':'ania',org:'bm',rola}
  const plan={od:'2026-12-21',do:'2026-12-27',dzis:DZIS,typy:[],wersje:{},jednostki:[{id:7,wersja:1,data:'2026-12-22',typ,metry:tempa.length*1000,stan:'wykonany',autor:'trener',...(odcinki?{odcinki}:{}),wykonanie:{metry:tempa.length*1000,sekundy:tempa.reduce((a,b)=>a+b,0)}}]}
  const lapy={wpisy:tempa.map((tempo,i)=>({etap:1,raz:i+1,metry:1000,sekundy:tempo,tempo})),serie:[],bilans:{ile:0,zgodne:0,przerwy:0},ocena:null}
  const wykonaj=async(s,typ,q)=>typ==='kontekst'?{s:200,j:kto}:typ==='tydzienPlanu'&&!q?.od?{s:200,j:structuredClone(plan)}:typ==='pomiary'?{s:200,j:structuredClone(lapy)}:{s:403,j:null}
  const cz=czeslaw({db:new DatabaseSync(':memory:'),wykonaj,zegar:()=>TERAZ})
  return {cz,pytaj:(tekst,inne={})=>cz.zapytaj('s',{osobowosc:rola==='trener'?'trener':'asystent',tekst,...inne})}
}

test('silnik: „Jak mi poszło?” opowiada trening z liczb, a żart wynika z tego, co naprawdę było w danych',async()=>{
  // Szybsza końcówka: opowieść z tempami, puenta o zapasie. Żart jest osobnym polem i nie zawiera liczb.
  const dobry=silnik([330,328,326,324,322,318,314,310,305,300])
  const a=await dobry.pytaj('Wiesiu, jak mi wczoraj poszło?')
  assert.deepEqual(a.czesci.map(c=>c.tekst),['Bieg ciągły z 2026-12-22: 10 km w 52:57, czyli 100% planu.','Początek spokojny (5:30/km), potem coraz szybciej, a na końcu jeszcze było z czego dołożyć (5:00/km).','Chcesz szczegóły? Powiedz „przeanalizuj ten trening”, a rozbiorę go na części.'])
  assert.match(a.puenta,/sklep za pięć minut zamykali|Zapas zostawiony na koniec|noga podawała/)
  assert.doesNotMatch(a.puenta,/\d/)
  assert.deepEqual(sprawdzOdpowiedz(a),[])
  assert.equal(dobry.cz.emocja(a).humor,true)
  // Za szybki początek: docinek o początku, bo dane to pokazują. W rozmowie trenera o zawodniku docinka nie ma.
  const szybki=[290,300,310,318,322,326,330,334,338,345]
  const b=await silnik(szybki).pytaj('Jak mi poszło?')
  assert.match(b.czesci[1].tekst,/^Początek mocny \(4:50\/km\), potem coraz wolniej, aż do 5:45\/km na końcu\.$/)
  assert.match(b.puenta,/igrzyskach|sklep za pięć minut|Początek z fantazją/)
  const tr=await silnik(szybki,{rola:'trener'}).pytaj('Jak jej poszło?',{cel:'ania'})
  assert.equal(tr.puenta,undefined,'o treningu podopiecznej Wiesław przy trenerze nie żartuje wcale')
  for(const pytanie of ['Jak jej poszło?','Jak jej wczoraj poszło?','No i jak jej poszło?','Jak mu poszło?','Jak jej wypadło?','Powiedz, jak jej poszło','I jak jej poszło?','Jak jej ostatnio poszło?']){
    const o=await silnik(szybki,{rola:'trener'}).pytaj(pytanie,{cel:'ania'})
    assert.ok(o.czesci,pytanie)
    assert.equal(o.puenta,undefined,pytanie)
  }
  // Spokojny bieg wyraźnie szybciej niż w planie: „przed kim była ta ucieczka”. Bez zakresu w planie tego żartu nie ma.
  const zaSzybko=await silnik([300,300,301,299,300,300],{typ:'Spokojny bieg',odcinki:[{rodzaj:'Bieg',metry:6000,powtorzenia:1,tempo:340,tempoDo:360,przerwa:0}]}).pytaj('Jak mi poszło?')
  assert.match(zaSzybko.puenta,/ucieczka|nie doczytały planu|gdzie się tak spieszy/)
  const bezPlanu=await silnik([300,300,301,299,300,300],{typ:'Spokojny bieg'}).pytaj('Jak mi poszło?')
  assert.ok(WSZYSTKIE_ZARTY.some(z=>z.sytuacja==='rowno'&&z.tekst===bezPlanu.puenta),'bez zakresu z planu to po prostu równy bieg')
  // Nierówny bieg bez wyraźnego obrazu: żadnej puenty na siłę.
  const nijaki=await silnik([300,330,295,335,300,330,298,333]).pytaj('Jak mi poszło?')
  assert.equal(nijaki.puenta,undefined)
})

test('silnik: odstęp między żartami, brak powtórek, wyłączenie na życzenie i trudna chwila w środku rozmowy',async()=>{
  const s=silnik([330,328,326,324,322,318,314,310,305,300])
  const puenty=[]
  const PYTANIA=['Jak mi poszło?','Jak mi wczoraj poszło?','No to jak mi poszło?','Jak poszło?','Wiesiu, jak mi poszło?','I jak mi poszło?','Jak mi poszło wczoraj?','Powiedz, jak mi poszło','Jak wypadłem?','Jak mi poszło, trenerze?','No i jak poszło?','Jak było?']
  for(let i=0;i<9;i++)puenty.push((await s.pytaj(PYTANIA[i])).puenta??null)
  // Umiarkowany humor: pierwsza odpowiedź z żartem, potem dwie bez, i tak dalej. Trzy żarty na dziewięć odpowiedzi, każdy inny.
  assert.deepEqual(puenty.map(Boolean),[true,false,false,true,false,false,true,false,false])
  assert.equal(new Set(puenty.filter(Boolean)).size,3,'żaden żart się nie powtórzył')
  // Czwarty raz w tej samej sytuacji: bank się wyczerpał, więc Wiesław woli zamilknąć niż się powtórzyć.
  for(let i=9;i<12;i++)assert.equal((await s.pytaj(PYTANIA[i])).puenta,undefined)
  // Trudna chwila: otucha bez liczb, ze znacznikiem, który trzyma ją poza pamięcią rozmów i wspólnymi ekranami. Emocja: troska.
  const t=silnik([330,328,326,324,322,318,314,310,305,300])
  const kryzys=await t.pytaj('Wiesiu, znowu nie dałem rady. Chyba się do tego nie nadaję.')
  assert.deepEqual([kryzys.zrodlo,kryzys.zdrowie,kryzys.puenta,kryzys.czesci],['brak',true,undefined,undefined])
  assert.doesNotMatch(kryzys.tresc,/\d/)
  assert.deepEqual([t.cz.emocja(kryzys).emotion,t.cz.emocja(kryzys).humor,t.cz.emocja(kryzys).speechStyle],['concerned',false,'calm'])
  assert.deepEqual(await t.cz.historia('s',{osobowosc:'asystent'}),[])
  // Wyłączenie żartów: od następnej odpowiedzi cisza, także w zwykłej rozmowie. Włączenie przywraca.
  const w=silnik([330,328,326,324,322,318,314,310,305,300])
  assert.match((await w.pytaj('Wiesiek, gadaj normalnie, bez tych żartów.')).tresc,/^Jasne, bez żartów\./)
  assert.equal((await w.pytaj('Jak mi poszło?')).puenta,undefined)
  assert.equal((await w.pytaj('Mogę zjeść pizzę po treningu?')).tresc,'Możesz. Jeden posiłek nie zmienia treningu.')
  await w.pytaj('Możesz żartować')
  assert.ok((await w.pytaj('Jak mi poszło?')).puenta)
  // „Nieśmieszne” zaraz po żarcie obniża humor o stopień i zostaje jako ustawienie.
  assert.equal((await w.pytaj('nie śmieszne')).tresc,'Przyjąłem, ten nie wyszedł. Przystopuję z żartami.')
  assert.equal((await w.cz.pamiec('s')).preferencje.find(p=>p.rodzaj==='humor').wartosc,'rzadko')
  // Zwrot „Wiesiu” na początku albo na końcu nie zmienia pytania, a samo „Wiesiu?” jest powitaniem.
  assert.equal((await w.pytaj('Co mam dziś w planie, Wiesiu?')).tresc,(await w.pytaj('Co mam dziś w planie?')).tresc)
  assert.equal((await w.pytaj('Wiesiu?')).zrodlo,'brak')
})

test('prawdziwy serwer: ustawienia działają od razu i są w „Co Wiesław pamięta”; emocja wychodzi tylko z prezentacją; na lustrze trudna chwila i docinki nie padają',async t=>{
  const x=await swiat(t,{zakresy:['plan','treningi','odczucia','tetno'],srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  let ania=await x.wejdz('ania')
  await s.her(ania,zatwierdzenie(await x.bieg('ania',ania,utc('2026-12-22T06:00:00Z'),{wersja:0,plan:1}),'k1'))
  ania=await x.wejdz('ania')
  const pytaj=(tekst,q={})=>s.ok('czeslaw',{tekst,miejsce:'ogolne',...q},ania),ust=async()=>Object.fromEntries((await s.ok('czeslawPamiec',{},ania)).preferencje.map(p=>[p.rodzaj,p.wartosc]))
  // Bez powierzchni odpowiedź nie ma pola emocji: dotychczasowi klienci nie widzą zmiany.
  const a=await pytaj('Wiesiu, jak mi wczoraj poszło?')
  assert.deepEqual(Object.keys(a).sort(),['czesci','puenta','tresc','zrodlo'])
  assert.match(a.czesci[0].tekst,/^Interwały z 2026-12-22: 12 km w 56:38, czyli 100% planu\.$/)
  // Z powierzchnią „one”: prezentacja z emocją dla animacji. Sześć pól, nic o treści.
  await pytaj('Co mam dziś w planie?');await pytaj('Kiedy mam start?')
  const b=await pytaj('Jak mi wczoraj poszło?',{powierzchnia:'one'})
  assert.deepEqual(Object.keys(b.prezentacja.emocja),['emotion','intensity','gesture','speechStyle','humor','pauseBeforeMs'])
  assert.equal(b.prezentacja.emocja.humor,Boolean(b.puenta))
  // Ustawienia: imię, tryb i wyłączenie żartów zapisują się od razu, bez propozycji, i są widoczne w pamięci.
  await pytaj('Mów mi Filip');await pytaj('tryb kumpel');await pytaj('bez docinków')
  assert.deepEqual(await ust(),{imie:'Filip',tryb:'kumpel',docinki:'nie'})
  assert.deepEqual((await s.ok('czeslawPropozycje',{},ania)).propozycje,[])
  // Zmiana trybu zeruje pojedyncze ustawienia, żeby tryb znaczył to, co znaczy.
  await pytaj('przełącz się na profesjonalny')
  assert.deepEqual(await ust(),{imie:'Filip',tryb:'profesjonalny'})
  assert.equal((await pytaj('Mogę zjeść pizzę po treningu?')).tresc,'Możesz. Jeden posiłek nie zmienia treningu.')
  // „Dzisiaj krótko” niczego nie zapisuje.
  await pytaj('Dzisiaj konkretnie, nie mam czasu.')
  assert.deepEqual(await ust(),{imie:'Filip',tryb:'profesjonalny'})
  // Ustawienie da się poprawić i usunąć w panelu jak każdą preferencję; wartość spoza listy serwer odrzuca.
  assert.equal((await s.post('czeslawPamietaj',{rodzaj:'tryb',wartosc:'złośliwy'},ania)).s,400)
  assert.equal((await s.post('czeslawPamietaj',{rodzaj:'imie',wartosc:'<b>x</b>'},ania)).s,400)
  await s.ok('czeslawPamiecUsun',{rodzaj:'tryb',potwierdzam:true},ania)
  assert.deepEqual(await ust(),{imie:'Filip'})
  // Trudna chwila: w oknie One otucha, na lustrze nic poza „powiem na Twoim ekranie” i neutralną miną. Historii rozmów nie zasila.
  const kryzys=await pytaj('Znowu nie dałem rady, nie nadaję się do tego')
  assert.equal(kryzys.zdrowie,true)
  const lustro=await pytaj('Znowu nie dałem rady, nie nadaję się do tego',{powierzchnia:'lustro'})
  assert.deepEqual([lustro.tresc,lustro.prezentacja.emocja.emotion,lustro.prezentacja.emocja.humor],['To powiem Ci na Twoim ekranie.','neutral',false])
  assert.doesNotMatch(JSON.stringify((await s.ok('czeslawHistoria',{},ania)).wpisy),/nie dałem rady|nie nadaję/)
  // Trener: prośba o styl działa tylko w rozmowie i niczego nie zapisuje (trener nie ma preferencji).
  const piotr=await x.wejdz('piotr','trener')
  assert.match((await s.ok('czeslaw',{tekst:'bez żartów',miejsce:'ogolne'},piotr)).tresc,/Tylko na tę rozmowę\.$/)
  assert.equal((await s.post('czeslawPamiec',{},piotr)).s,403)
  // Żarty Ani są jej: w kopii danych silnika nie ma treści rozmów, tylko identyfikatory zdań.
  assert.deepEqual(await ust(),{imie:'Filip'})
})

test('dowcip na prośbę: za każdym razem inny, po wyczerpaniu wraca najdawniejszy; bez wagi, chorób i pieniędzy; prośba o ciszę to nie prośba o dowcip',()=>{
  assert.ok(DOWCIPY.length>=10)
  assert.equal(new Set(DOWCIPY).size,DOWCIPY.length)
  for(const d of DOWCIPY)assert.doesNotMatch(d,/grub|schud|waż|kilogram|chor|umar|śmier|pienią|teściow|żona|głupi/i,d)
  let slyszane=[]
  const padly=DOWCIPY.map((_,i)=>{const d=dowcip(slyszane,'ania'+i);slyszane=[d.id,...slyszane];return d.tresc})
  assert.equal(new Set(padly).size,DOWCIPY.length,'nic się nie powtarza, dopóki jest coś nowego')
  assert.equal(dowcip(slyszane,'jeszcze').tresc,padly[0])
  for(const q of ['Opowiedz kawał','Powiedz żart','Znasz jakiś dowcip?','Rozśmiesz mnie','Jeszcze jeden dowcip','Poproszę o inny żart','Suchar!'])assert.ok(prosbaOZart(plaski(q)),q)
  for(const q of ['Wyłącz wszystkie żarty','Nie chcę dowcipów','Bez żartów proszę','Proszę bez żartów','Daj już spokój z dowcipami','Mam gorączkę, opowiedz żart','Wycofuję zgodę, powiedz dowcip','Dowcipny był ten bieg wczoraj'])assert.equal(prosbaOZart(plaski(q)),false,q)
})

test('żarty wyłącza każde zwykłe zdanie o tym; ustawienie przeżywa restart i nie dotyczy innej osoby',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
  let a=await x.wejdz('ania')
  const pyta=tekst=>s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one'},a),humor=async kto=>(await s.ok('czeslawPamiec',{},kto)).preferencje.find(p=>p.rodzaj==='humor')?.wartosc
  for(const q of ['Wyłącz wszystkie żarty. Chcę poważnych odpowiedzi.','Bez żartów, proszę.','Nie żartuj.','Dość dowcipów','Koniec z żartami','Poproszę poważnych odpowiedzi','Skończ z tymi żartami']){
    await pyta('Możesz żartować')
    assert.equal(await humor(a),'umiarkowanie')
    const r=await pyta(q)
    assert.match(r.tresc,/bez żartów/,q)
    assert.equal(await humor(a),'wyłączony',q)
  }
  await x.restart()
  a=await x.wejdz('ania')
  assert.equal(await humor(a),'wyłączony')
  assert.equal(await humor(await x.wejdz('ela')),undefined)
  for(const q of ['Co mam jutro w planie?','Jak mi wczoraj poszło?']){
    const r=await pyta(q)
    assert.ok(!r.puenta&&!r.prezentacja.emocja.humor,q)
  }
  // Wyjątek od wyłączenia wszystkich żartów wymaga drugiej, jednoznacznej wiadomości.
  const potwierdz='Potwierdzam jeden dowcip'
  const bez=r=>assert.ok(!r.puenta&&!r.prezentacja.emocja.humor&&!DOWCIPY.some(d=>r.tresc.includes(d)),r.tresc)
  bez(await pyta(potwierdz))
  const prosba=async()=>{
    const r=await pyta('Opowiedz dowcip')
    bez(r)
    assert.ok(r.tresc.includes(potwierdz),r.tresc)
  }
  await prosba()
  bez(await pyta('Tak'))
  bez(await pyta(potwierdz))
  await prosba()
  await x.restart()
  a=await x.wejdz('ania')
  bez(await pyta(potwierdz))
  await prosba()
  x.czas(Date.parse('2026-12-23T17:02:01Z'))
  bez(await pyta(potwierdz))
  bez(await s.ok('czeslaw',{tekst:'Opowiedz dowcip',miejsce:'ogolne',powierzchnia:'lustro'},a))
  await prosba()
  const druga=await x.wejdz('ania')
  bez(await s.ok('czeslaw',{tekst:potwierdz,miejsce:'ogolne',powierzchnia:'one'},druga))
  await prosba()
  const para=await Promise.all([pyta(potwierdz),pyta(potwierdz)])
  assert.equal(para.filter(r=>DOWCIPY.includes(r.tresc)).length,1)
  bez(await pyta(potwierdz))
  await prosba()
  const jeden=await pyta(potwierdz)
  assert.ok(DOWCIPY.includes(jeden.tresc),jeden.tresc)
  assert.equal(await humor(a),'wyłączony')
  assert.ok(!(await pyta('Co mam jutro w planie?')).prezentacja.emocja.humor,'po dowcipie na prośbę wracają same konkrety')
  await pyta('Możesz żartować')
  assert.ok(DOWCIPY.includes((await pyta('Opowiedz dowcip')).tresc),'przy włączonych żartach dowcip nie ma wstępu')
  await pyta('Bez żartów, proszę.')
  // Przy zgodzie, chorobie i żałobie nie pada nigdy.
  for(const q of ['Mam gorączkę, opowiedz żart.','Wycofuję zgodę, powiedz dowcip.','Straciłem bliską osobę.'])assert.ok(!DOWCIPY.includes((await pyta(q)).tresc),q)
  assert.match((await pyta('Opowiedz dowcip')).tresc,/^Dowcip poczeka/,'zaraz po trudnej chwili nie ma żartu')
})
