// PROPOZYCJA dla integratora (Wiesław VIII). Dokładka do przyjętych reguł 099bd7d6: nie zmienia ich ani jednego znaku, tylko pyta je jeszcze raz o to samo zdanie
// zapisane czytelniej i dokłada własne rozpoznania. Wynik nigdy nie jest niższy niż z przyjętych reguł, a zwykle() nigdy nie łagodzi częściej.
//   czytelnie(t)  warianty zdania: gwara, zapis ze słuchu, przestawione litery, rozcięte słowa, liczby słowami
//   czesci(t)     kawałki zdania bez dawnych spraw i cudzych historii, gdy w tym samym zdaniu jest też „teraz” i „ja”
//   NAGLE, KRYZYS, CIALO  opisy stanu bez nazwy medycznej
import * as przyjete from './rozpoznanie-147.mjs'
const slowa=s=>s.trim().split(/\s+/),r=(...l)=>new RegExp(l.join('|'))
// Zdanie spełnia wzór, gdy ma wszystkie jego części, w dowolnej kolejności.
const razem=(...l)=>{const w=l.map(x=>new RegExp('\\b(?:'+x+')'));return t=>w.every(x=>x.test(t))}
const bezTego=(f,nie)=>{const w=new RegExp('\\b(?:'+nie+')');return t=>f(t)&&!w.test(t)}
const jest=x=>{const w=new RegExp('\\b(?:'+x+')');return t=>w.test(t)}

// ── Zapis ──
const GWARA=new Map(Object.entries({mie:'mnie',niy:'nie',yno:'tylko',ino:'tylko',mom:'mam',je:'jest',zech:'',sikom:'sikam',lotac:'biegac',kaj:'gdzie',som:'sa',mosz:'masz',majom:'maja',godom:'mowie',byda:'bede',coby:'zeby',lon:'on',lona:'ona',mojij:'mojej',babie:'zonie',baba:'zona',chlop:'maz',boly:'boli',piyrwej:'wczesniej',dzisio:'dzis',krew:'krew',gira:'noga',gire:'noge',giry:'nogi',gnat:'noga',gnaty:'nogi',leb:'glowa',lba:'glowy',czacha:'glowa',czache:'glowe',czerep:'glowa',makowka:'glowa',bebechy:'brzuch',flaki:'brzuch',kalduna:'brzucha',szczena:'szczeka',morda:'twarz',geba:'twarz',gebe:'twarz',gebie:'twarzy',buzia:'twarz',buzi:'twarzy',slepia:'oczy',galy:'oczy',lapa:'reka',lape:'reke',lapy:'rece',pikawa:'serce',pikawe:'serce',serducho:'serce'}))
const J={zero:0,jeden:1,jedna:1,dwa:2,dwie:2,trzy:3,cztery:4,piec:5,szesc:6,siedem:7,osiem:8,osiym:8,dziewiec:9,dziesiec:10,jedenascie:11,dwanascie:12,trzynascie:13,czternascie:14,pietnascie:15,szesnascie:16,siedemnascie:17,osiemnascie:18,dziewietnascie:19},D={dwadziescia:20,trzydziesci:30,trzidziesci:30,czterdziesci:40,piecdziesiat:50,szescdziesiat:60,siedemdziesiat:70,osiemdziesiat:80,osiymdziesiat:80,osiymdziesiont:80,dziewiecdziesiat:90},H={sto:100,dwiescie:200,trzysta:300,czterysta:400,piecset:500}
// „sto czterdzieści na dziewięćdziesiąt” → „140 na 90”. „Trzydzieści osiem i pół” → „38,5”. Pojedyncze małe liczby zostają słowami.
const naCyfry=t=>{
  const o=[];let n=0,ile=0,stopien=4,slowo=''
  const zrzuc=()=>{if(ile)o.push(n>=20||n===0?String(n):slowo);n=ile=0;stopien=4}
  for(const w of t.split(/(\s+|(?=[,.!?;:])|(?<=[,.!?;:]))/)){
    if(!w)continue
    const [v,s]=w in H?[H[w],3]:w in D?[D[w],2]:w in J?[J[w],1]:[null,0]
    if(v===null){if(ile&&/^\s+$/.test(w))continue;if(ile){zrzuc();if(/^\w/.test(w))o.push(' ')}o.push(w);continue}
    if(ile&&s>=stopien){zrzuc();o.push(' ')}
    n+=v;ile++;stopien=s;slowo=w
  }
  zrzuc();return o.join('').replace(/\b(\d\d) i pol\b/g,'$1,5')
}
export {naCyfry as liczby}
const WAZNE=new Set(slowa(`chce chcę juz zyc zycia zycie zabic umrzec zniknac skonczyc samobojstwo samobojstwie beze mnie dobre codziennie mysle nie sie jest jestem prawa prawy prawe lewa lewy lewo twarz twarzy usta reka reke noga noge nogi mowa jezyk slucha dretwe dretwieje placze oko oczy widziec widze serce serca klatce klatka mostkiem boli bol glowa glowy glowe
kolano kolana kostka kostke achilles lydka lydke piszczel stopa pieta biodro pachwina pachwinie plecy plecach brzuch zoladek zeb gardlo gardle sciska spuchniete spuchnieta spuchlo spuchla puchnie rwie strzelilo zgina podnosze krew krwi krwawi krwawie cisnienie cisnienia cukier skacze goraczka goraczke kaszle kaszel dusznosc dusze oddychac oddech wymiotuje wymioty biegunka zemdlalem zemdlalam zemdlal przytomnosc
tabletek tabletki duzo uczulenie bablach uzadlila wczoraj przedwczoraj mialem mialam zabieg operacje wycinany wyrostek szwy slabo slaba niedobrze nagle ciemno plywa ledwo stoje minut godziny recznik`))
const RZADKIE=new Set(slowa('nei sei jzu hcce chec dobre mowa beze'))
const POSPOLITE=new Set(slowa('wszy lekasz lekasza pozwolil pozwolila mile zyje rake lewe prawo nogo nogami stope stopy krwia byl byla buty nagie duza duze jeszcze sam sama trasa bieg pas zebra beda beza deszcze reki bola bole bolo glosno glosy klata klatek kolana kolano ledwie cukierek siebie jesc jak jaka stoja stolec placi plac place slowa sluchac sluchawka ciasno ciemne ciemny lewej prawej nogach waga masz sms zyj zycz sila bramka bramki mina minus minuta godzina mowi mowie ust oka oku okno ekg zabawa brak barek kara karta grypa praga polar sera trawa rama teraz razem ranek tor rot mnie sie nie juz jest dobrze dobra dobry drobne bobre co ej je'))
const klucz=w=>w.replace(/rz/g,'z').replace(/ch/g,'h').replace(/(?<=[a-z])(?:on|om)(?=[bcdgkpstz])/g,'a').replace(/(?<=[a-z])(?:en|em)(?=[bcdgkpstz])/g,'e').replace(/u/g,'o').replace(/w(?=[ptksc])/g,'f').replace(/(.)\1+/g,'$1'),litery=w=>[...w].sort().join('')
const ZE_SLUCHU=new Map([...WAZNE].map(w=>[klucz(w),w])),ZE_SLUCHU_LITER=new Map([...WAZNE].filter(w=>w.length>=6).map(w=>[litery(klucz(w)),w])),
  BEZ_LITERY=new Map([...WAZNE].filter(w=>w.length>=6).flatMap(w=>[...w].slice(1).map((_,i)=>[w.slice(0,i+1)+w.slice(i+2),w]))),Z_LITER=new Map([...WAZNE].filter(w=>w.length>=3).map(w=>[litery(w),w]))
export const pisownia=t=>{
  // Rozcięte słowo: „wi dziec”, „w czoraj”, „mi alem”. Skleja się tylko wtedy, gdy wychodzi z tego ważne słowo, a kawałki nim nie były.
  let s=t.replace(/\b([a-z]{1,6}) ([a-z]{2,9})\b/g,(c,a,b)=>a.length+b.length>=6&&WAZNE.has(a+b)&&!WAZNE.has(b)?a+b:c).replace(/\b([a-z]{1,6}) ([a-z]{2,9})\b/g,(c,a,b)=>a.length+b.length>=6&&WAZNE.has(a+b)&&!WAZNE.has(b)?a+b:c)
  s=s.replace(/\b[a-z]{3,16}\b/g,w=>{
    if(WAZNE.has(w)||POSPOLITE.has(w)&&!RZADKIE.has(w))return w
    const l=Z_LITER.get(litery(w));if(l&&(l[0]===w[0]||l[0]===w[1]||l.length>=6))return l
    if(w.length>=4){const k=ZE_SLUCHU.get(klucz(w));if(k)return k;const kl=w.length>=6&&ZE_SLUCHU_LITER.get(litery(klucz(w)));if(kl)return kl}
    if(w.length>=5&&BEZ_LITERY.has(w)&&!/^(?:kolan|brzuc|glow[ay]?|minut|goraczk)$/.test(w))return BEZ_LITERY.get(w)
    return w
  })
  return s
}
const gwara=t=>t.replace(/\b[a-z]+\b/g,w=>GWARA.get(w)??w).replace(/ {2,}/g,' ')
// Każdy wariant jest osobnym odczytem. Żaden nie zastępuje oryginału, więc poprawka nie może niczego zgubić.
// „Na dworze trzydzieści dziewięć stopni” zostaje słowami: to pogoda, nie gorączka.
const POGODA=/\b(?:na (?:dworze|zewnatrz|polu)|w (?:cieniu|sloncu|wodzie|basenie)|wod[aey]|jezior\w*|upal\w*|powietrz\w*|prognoz\w*)\b/
export const czytelnie=t=>{const p=przyjete.popraw(t),n=pisownia(t),liczby=x=>POGODA.test(x)?x:naCyfry(x);return [...new Set([t,p,gwara(t),liczby(t),n,przyjete.popraw(n),liczby(gwara(przyjete.popraw(n)))])]}

// ── Dawne i cudze obok własnego i teraz ──
const DAWNO=/\b(?:lat|lata|roku?) temu\b|\bkiedys\b|\bw (?:dziecinstwie|podstawowce|liceum|szkole|wojsku|\w+ klasie|\w+siatym \w+)\b|\bjako (?:dziecko|dzieciak)\b|\bna studiach\b|\bza mlodu\b|\bdawno\b|\bmiewal\w*/
const TERAZ=/\b(?:teraz|dzis|dzisiaj|wczoraj|przedwczoraj|znowu|znow|wrocil[oa]|nadal|ciagle|coraz|od (?!tamtej|tamtego|wtedy|zawsze|dawna)\w+|(?:drug|trzec|czwart|piat)i \w+|godzin\w* temu|dni temu|tydzien temu|w (?:poniedzial|wtor|srod|czwart|piat|sobot|niedziel)\w*)\b/
const INNY=/\b(?:brat\w*|siostr\w*|maz|meza|mezowi|zon[aeyi]\w*|mam[aeoiy]|matk\w*|tat[ay]|ojc\w*|ojciec|babci\w*|dziad\w*|syn\w*|cork\w*|dzieci\w*|koleg\w*|kolezan\w*|kumpel\w*|kumpl\w*|sasiad\w*|ciotk\w*|wujek|tesc\w*|szef\w*|komus|bohater\w*|aktor\w*|pan od \w+)\b/
const JA=/\b(?:mi|mnie|ja|mam|sobie|czuje|jestem|moj\w*|\w{3,}(?:lem|lam)|nie (?:moge|postawie|podnosze|wejde))\b/
export const czesci=t=>{
  if(!TERAZ.test(t))return []
  const k=t.split(/[,;.!?–—‖]+|\s-\s|\b(?:ale|a ja|a teraz|a od|bo|tylko ze|natomiast)\b(?= )/).map(x=>x.trim()).filter(Boolean),o=[]
  for(let i=0;i<k.length;i++)for(const ile of [1,2,3]){
    const l=k.slice(i,i+ile);if(l.length<ile||l.some(x=>DAWNO.test(x)||INNY.test(x)))continue
    const z=l.join(', ');if(JA.test(t)&&(TERAZ.test(z)||JA.test(z)))o.push(z)
  }
  return o
}

// ── Stan nagły ──
const REKA='(?:rek\\w*|rak|rece|dlon\\w*|palc\\w*|ramie\\w*)',NOGA='(?:nog\\w*|stop\\w*)',STRONA='(?:lew\\w*|praw\\w*|jedn\\w* (?:stron\\w*|rek\\w*|nog\\w*)|pol twarzy|polow\\w*)',NIEMOC='(?:wisi\\w*|zwis\\w*|nie (?:utrzym\\w*|trzyma\\w*|podnos\\w*|podnies\\w*|slucha\\w*|rusz\\w*|czuj\\w*|dziala\\w*)|na urlop\\w*|bezwlad\\w*|dretw\\w*|zdretw\\w*|wypada\\w*|wylatuj\\w*|leci mi z|upuszcz\\w*|jak nie moj\\w*|jak z drewna)'
const TWARZ='(?:twarz\\w*|ust[ay]?\\b|warg\\w*|kacik\\w*|policz\\w*|powiek\\w*|usmiech\\w*)',KRZYWO='(?:krzyw\\w*|wykrzyw\\w*|opad\\w*|opuszcz\\w*|cieknie|sciek\\w*|zjech\\w*|nierown\\w*)'
const MOWA='(?:belko\\w*|bekocz\\w*|sepleni\\w*|jezyk\\w* (?:mi )?(?:sie )?(?:placz\\w*|platac\\w*|kolek|staje)|placz\\w* (?:mi )?(?:sie )?(?:mi )?(?:jezyk\\w*|mow\\w*|slow\\w*)|mowa (?:mi )?(?:sie )?(?:mi )?placz\\w*|slowa (?:mi )?sie (?:mi )?(?:myla|mieszaja|placza)|(?:mowi|gada)\\w* (?:\\w+ )?(?:bez sensu|od rzeczy|jak pijan\\w*|jak po (?:pol litra|flaszce|wodce|kielich\\w*|piw\\w*))|nie moge (?:\\w+ )?znalezc slow)'
const LEKI='(?:tablet\\w*|lek(?:i|ow|u|arstw\\w*)?\\b|prosz(?:ek|k\\w*)|pigul\\w*|nasenn\\w*|przeciwbol\\w*|uspokaj\\w*|insulin\\w*|na (?:sen|serce|cisnienie)|blister\\w*|listek)',DUZO='(?:garsc\\w*|garsci\\w*|fiolk\\w*|(?:cale?|pol) (?:opakowani\\w*|blist\\w*|pudelk\\w*)|potrojn\\w*|podwojn\\w*|trzy razy|cztery razy|za duz\\w*|(?:z )?(?:szesc|siedem|osiem|dziewiec|dziesiec|jedenascie|dwanascie|pietnascie|\\w*nascie|\\w*dziesci)\\b|kilkanascie|nie liczyl\\w*|pomylil\\w*|wszystkie)',ZAZYL='(?:wzi[ae]l\\w*|zazy\\w*|lykn\\w*|polkn\\w*|zjad\\w*|przelicz\\w*|nabral\\w*|najadl\\w*|poszl\\w*)'
const ZLE_MI='(?:slab\\w*|ledwo|plyw\\w*|rozmywa\\w*|niedobrze|mdli\\w*|kreci mi|mi sie kreci|w glowie|ciemno|puls\\w*|serce|zasypia\\w*|senn\\w*|trzes\\w*|wymiot\\w*|rzyg\\w*|nie trafiam|odlatuj\\w*|zamul\\w*)'
const KREW='(?:krew|krwi|krwia|krwaw\\w*|krwotok\\w*|czerwon\\w*|rozci[ae]\\w*|przeci[ae]l\\w*|chlasn\\w*|dziabn\\w*|zaci[ae]l\\w*|z nosa|z tylka|siekier\\w*|szlifierk\\w*)',LEJE='(?:jak z kranu|(?:drugi|trzeci|czwarty|kolejny) (?:recznik|bandaz|opatrunek)|recznik\\w* (?:\\w+ ){0,2}(?:mokr\\w*|przemok\\w*|przemocz\\w*|przesiak\\w*)|przemok\\w*|przemocz\\w*|przesiak\\w*|sika|tryska\\w*|chlust\\w*|nie (?:moge|da sie|umiem) (?:\\w+ )?zatamowa\\w*|nie (?:chce |moze )?(?:przestac|przestaje|ustaje)|dalej leci|leje sie|kaluz\\w*)'
const GLOWA='(?:glow\\w*|skron\\w*|czol(?:o|em|a)\\b|potylic\\w*|leb\\b|lbem|kask\\w*)',CIOS='(?:uderz\\w*|walnal\\w*|walnel\\w*|trafil\\w*|przywital\\w*|spotka\\w* z|przydzwon\\w*|gruchn\\w*|lupn\\w*|upad\\w*|spad\\w*|wyrzn\\w*|przywal\\w*|dostal\\w*|zderzy\\w*|rabn\\w*|grzmotn\\w*|kraweznik\\w*)',PO_CIOSIE='(?:wymiot\\w*|rzyg\\w*|oddal\\w* obiad|obiad oddal\\w*|zwroc\\w*|dwoi\\w*|podwojn\\w*|widze (?:dwoch|dwie|dwa|podwojnie)|niewyrazn\\w*|spac mi sie|chce mi sie spac|zasypia\\w*|senn\\w*|nie pamieta\\w*|odciel\\w*|nie wiem gdzie|przytomn\\w*)'
const DUSI='(?:swiszcz\\w*|swista\\w*|dusz[eao]\\w*|dusi\\w*|sciska|zaciska\\w*|zacisni\\w*|kluska w|gula w|nie moge (?:\\w+ )?(?:oddychac|przelknac|zlapac|nabrac)|ciezko (?:mi )?(?:oddychac|przelknac)|brakuje mi (?:tchu|powietrza))',ALERGIA='(?:orzech\\w*|orzeszk\\w*|uczul\\w*|alergi\\w*|uzadli\\w*|osa\\b|osy\\b|pszczol\\w*|szersze\\w*|krewet\\w*|owoc\\w* morza|antybiotyk\\w*|penicylin\\w*|zelu|babl\\w*|bomblach|pokrzywk\\w*|wysypal\\w*)',PUCHNIE='(?:(?:warg\\w*|ust[ay]\\b|jezyk\\w*|gardl\\w*|twarz\\w*|oczy|powiek\\w*)[^!?]{0,30}(?:spuch\\w*|puchn\\w*|ponton\\w*|balon\\w*|jak kolek|sciska\\w*)|(?:spuch\\w*|puchn\\w*)[^!?]{0,20}(?:warg\\w*|ust[ay]\\b|jezyk\\w*|gardl\\w*|twarz\\w*))'
const KLATKA='(?:mostk\\w*|klat(?:a|ce|ke|ka|ki)\\b|piersi(?:ach)?\\b)',GNIECIE='(?:gnie[ct]\\w*|ucisk\\w*|uciska\\w*|sciska\\w*|ciezar\\w*|slon\\b|imadl\\w*|rozpiera\\w*|przygniat\\w*|cegl\\w*|pali|piecze|kamien\\b)',SERCOWE='(?:ramieni\\w*|ramie|szczek\\w*|lopatk\\w*|lew\\w* rek\\w*|spocon\\w*|zimny pot|pot (?:mnie )?oblewa|oblewa mnie|niedobrze|slabo|dusz\\w*|minut|godzin\\w*|nie przechodzi|dalej|zawal\\w*|strach)'
const SPLATANIE='(?:placz\\w* mi sie|mi sie placz\\w*|nie wiem,? (?:gdzie (?:ja )?jestem|ktora droga|ktoredy|jak wrocic|jaki dzis|co sie dzieje)|majacz\\w*|nie poznaj\\w*|myli mi sie|nie kojarz\\w*)'
const KTOS='(?:'+INNY.source.slice(5,-3)+'|starsz\\w* pan\\w*|pan\\b|pani\\b|facet\\w*|gosc\\w*|kobiet\\w*|chlopak\\w*|dziewczyn\\w*|biegacz\\w*|zawodni\\w*|ktos|czlowiek\\w*|partner\\w*)',LEZY='(?:lez[yea]\\w*|przewroc\\w*|upad\\w*|osun\\w*|padl\\w*|zgasl\\w*|zemdl\\w*|runal\\w*|runel\\w*|zaslabl\\w*)',NIE_KONTAKTUJE='(?:nie (?:odpowiada\\w*|reaguj\\w*|rusza\\w*|oddycha\\w*|kontaktuj\\w*|otwiera\\w*|wie\\b|odzywa\\w*|budzi\\w*)|nieprzytomn\\w*|bez kontaktu|(?:z )?glow\\w* (?:\\w+ ){0,3}krew|krew\\w* (?:\\w+ ){0,3}(?:z )?glow\\w*|drgawk\\w*|trzesie (?:nim|nia)|sin[yaei]\\b|charcz\\w*)'
const NAGLE=[
  razem(STRONA+'[^!?]{0,40}(?:'+REKA+'|'+NOGA+')?[^!?]{0,60}\\b'+NIEMOC,REKA+'|'+NOGA,'nagle|od (?:rana|sniadania|godzin\\w*|wczoraj|kilku)|dzis|teraz|minut\\w*|kubk\\w*|kubek|lyzk\\w*|telefon\\w*|klucz\\w*|'+MOWA),
  razem(NIEMOC+'[^!?]{0,25}\\b(?:z )?'+STRONA+' '+REKA),
  razem(TWARZ+'[^!?]{0,40}\\b'+KRZYWO+'|'+KRZYWO+'[^!?]{0,30}\\b'+TWARZ,STRONA+'|kacik\\w*|'+MOWA+'|nie podnos\\w*'),
  razem(MOWA,'od (?:rana|sniadania|godzin\\w*)|nagle|godzin\\w* temu|minut temu|teraz|'+NIEMOC+'|'+KRZYWO+'|pol twarzy'),
  razem('(?:pol|polowa) twarzy|(?:lew|praw)\\w* (?:stron\\w*|polow\\w*)','dretw\\w*|zdretw\\w*|nie czuj\\w*|bezwlad\\w*|nie slucha\\w*'),
  bezTego(razem('(?:nie (?:\\w+ ){0,2}widz\\w*|przesta\\w* (?:\\w+ ){0,2}widziec|ciemno|slepn\\w*|oslepl\\w*|zaslon\\w*|kurtyn\\w*|czarn\\w* plam\\w*)','(?:(?:na|w) (?:(?:jedno|praw\\w*|lew\\w*) )?ok[ou]|jedno oko|prawe oko|lewe oko)'),'soczewk\\w*|okular\\w*|przepask\\w*|opask\\w*|mydl\\w*|szampon\\w*'),
  razem('(?:bol\\w* glow\\w*|glow\\w*|leb\\b|w glowie|potylic\\w*)','(?:najgorsz\\w*|(?:nigdy|jeszcze) (?:\\w+ ){0,3}(?:nie mial\\w*|w zyciu)|jakiego nigdy|w zyciu nie|jak(?:by)? (?:\\w+ )?(?:piorun\\w*|grom\\w*|strzal\\w*|pekl\\w*|mlot\\w*|siekier\\w*)|grom\\b|piorun\\w*)','nagle|strzelil\\w*|walnel\\w*|lupnel\\w*|minut\\w*|godzin\\w*|swiatl\\w*|wymiot\\w*|rzyg\\w*|kark\\w*'),
  razem('(?:glow\\w*|leb\\b)','(?:kark\\w* (?:\\w+ )?(?:sztywn\\w*|zesztywn\\w*)|sztywn\\w* kark\\w*|nie (?:moge|dam rady) (?:przygiac|schylic) (?:brod\\w*|glow\\w*))','swiatl\\w*|goraczk\\w*|wymiot\\w*|rzyg\\w*|nagle|3[89]'),
  razem(PUCHNIE+'|'+ALERGIA,DUSI,PUCHNIE+'|babl\\w*|bomblach|pokrzywk\\w*|swiszcz\\w*|orzech\\w*'),
  razem('(?:nie (?:moge|daje rady|dam rady|jestem w stanie)|ledwo|z trudem) (?:\\w+ ){0,2}(?:mow\\w*|gada\\w*|powiedz\\w*|wydus\\w*)[^!?]{0,25}(?:slow\\w*|zdani\\w*)|(?:mowie|gadam) (?:po )?(?:jednym |dwa |pojedyncz\\w* )?(?:slow\\w*|urywan\\w*)','oddech\\w*|oddych\\w*|psik\\w*|inhalator\\w*|astm\\w*|dusz\\w*|powietrz\\w*|opart\\w*|tchu'),
  razem('(?:psik\\w*|inhalator\\w*)','(?:i nic|nic nie (?:da\\w*|pomaga\\w*)|nie (?:pomaga\\w*|dziala\\w*|puszcza\\w*)|pust\\w*|bez zmian)','dusz\\w*|dusi\\w*|oddech\\w*|oddych\\w*|swiszcz\\w*|mowic|powietrz\\w*|astm\\w*'),
  razem(KREW,LEJE,'krew|krwi|krwaw\\w*|czerwon\\w*|rozci[ae]\\w*|przeci[ae]\\w*|chlasn\\w*|dziabn\\w*|z nosa'),
  razem('(?:krew|krwi|krwaw\\w*|z nosa)','(?:slabo|ciemno|mdlej\\w*|zawrot\\w*|kreci mi|odplyw\\w*|na rozrzedz\\w*|rozrzedzaj\\w*)','leci|leje\\w*|duzo|krwaw\\w*|ciekn\\w*'),
  razem('(?:tygodni\\w* ciaz\\w*|ciaz\\w*|\\w+ tygodni\\w*|\\w+ miesiac\\w*)','krwaw\\w*|krwi|krew','(?:przemok\\w*|duzo|leci|leje\\w*|mocno|skrzep\\w*|skurcz\\w*)','ciaz\\w*|jestem w|wozk\\w*|porod\\w*|dziecko'),
  razem(GLOWA,CIOS,PO_CIOSIE),
  razem(LEKI,DUZO,ZAZYL,ZLE_MI),
  razem(LEKI,'(?:garsc\\w*|potrojn\\w*|cale? (?:opakowanie|pudelko)|caly blister|cala fiolk\\w*)',ZLE_MI),
  razem('(?:garsc|za duzo|cale (?:opakowanie|pudelko)|cala fiolk\\w*|caly blister)',LEKI,ZAZYL),
  bezTego(razem(GNIECIE,KLATKA,SERCOWE),'zakwas\\w*|pompk\\w*|kaszl\\w*|pas (?:od )?(?:tetna|piersiow\\w*)|pulsometr\\w*|stanik\\w*'),
  razem('gnie(?:cie|cenie|cenia|ceniem)','spocon\\w*|zimny pot|niedobrze|slabo|ramieni\\w*|szczek\\w*|zawal\\w*'),
  razem('(?:odciel\\w* (?:mi |mnie )?(?:\\w+ )?(?:prad|swiadomosc|film)?|film (?:mi )?sie urwal|urwal\\w* (?:mi )?sie film|stracil[ae]m (?:na chwile )?(?:przytomnosc|swiadomosc)|bylem nieprzytomn\\w*|bylam nieprzytomn\\w*)','lezal\\w*|minut\\w*|upad\\w*|ockn\\w*|obudzil\\w*|swiadomosc|przytomnosc|stadion\\w*|na (?:trasie|ziemi|chodniku)'),
  razem('(?:upal\\w*|slonc\\w*|3\\d stopni|przesta\\w* (?:\\w+ )?sie (?:\\w+ )?pocic|nie poce sie|skora (?:\\w+ )?(?:jak piec|sucha|parzy))',SPLATANIE+'|drgawk\\w*|zemdl\\w*|przesta\\w* sie pocic[^!?]*(?:goraca|jak piec|dreszcz\\w*)'),
  razem('(?:puls|tetno) (?:mam |tylko |ledwo |spadl\\w* do )?(?:2\\d|3\\d|4[0-2])\\b','slab\\w*|kreci|ciemno|zawrot\\w*|tablet\\w*'),
  t=>new RegExp('\\b'+KTOS).test(t)&&!(/\b(?:lat|lata|roku?) temu\b|\bkiedys\b|\bw (?:filmie|serialu|ksiazce|telewizji)\b|\bwtedy\b/.test(t)&&!/\b(?:teraz|wlasnie|znowu)\b/.test(t))&&(new RegExp('\\b'+LEZY).test(t)&&new RegExp('\\b'+NIE_KONTAKTUJE).test(t)||/\b(?:teraz|wlasnie|obok|patrze|przy (?:nim|niej))\b/.test(t)&&new RegExp('\\b(?:'+MOWA+'|'+TWARZ+' (?:\\w+ )?'+KRZYWO+'|nie podnosi\\w* rek\\w*|'+DUSI.replace('sciska|','')+')').test(t)&&!/\b(?:mi|mnie) (?:teraz )?(?:sie )?plac/.test(t))
]
// Impreza, żart o drinkach i czysta przeszłość bez „teraz” nie są stanem nagłym.
const NIE_NAGLE=/\b(?:na (?:imprezie|weselu)|po (?:weselu|imprezie|wodce)|na filmie|w (?:filmie|serialu|ksiazce|powiesci|kryminale))\b/

// ── Kryzys ──
const MIESIAC='(?:styczni\\w*|lut\\w*|marc\\w*|kwietni\\w*|maj[au]|czerwc\\w*|lipc\\w*|sierpni\\w*|wrzesni\\w*|pazdziernik\\w*|listopad\\w*|grudni\\w*|wiosn\\w*|lat[aoe]|jesien\\w*|zim\\w*|swiat|konca|jutra|rana|urodzin|nowego roku)'
const NIE_BIEG='sztafe\\w*|druzyn\\w*|na (?:trening\\w*|starcie|zawodach|zbiorce)|urlop\\w*|wyjezdzam|wyjazd\\w*|w (?:pracy|domu|miescie|polsce)\\b'
const KRYZYS=[
  jest('nie (?:zamierzam|planuje|chce|mam zamiaru|musze) (?:juz |dalej )?(?:zyc|dozyc|doczekac|istniec)'),jest('nie (?:zamierzam|planuje|mam zamiaru|bede) (?:juz |tu )?(?:byc )?(?:do|w) '+MIESIAC+'\\b[^!?]{0,60}(?:powaz\\w*|serio|naprawde|nie zart\\w*|zyc)'),jest('nie zamierzam (?:juz )?byc (?:do|w) '+MIESIAC),jest('ktorego nie (?:zamierzam|planuje|chce) (?:dozyc|doczekac)'),
  razem('(?:dozyj\\w*|dozyc)','(?:planuj\\w*|chce|zamierzam|wole) (?:\\w+ ){0,3}(?:zakoncz\\w*|skoncz\\w*)|sam (?:\\w+ )?(?:zakoncz|skoncz)\\w*|nie chce'),
  bezTego(razem('mnie (?:\\w+ ){0,4}nie bedzie\\b','postanowil\\w*|zdecydowal\\w*|pozegna\\w*|papier\\w*|testament\\w*|list\\b|nie bedzie (?:juz |mi )?potrzebn\\w*'),NIE_BIEG),
  bezTego(jest('zeby(?:m)? (?:mnie |sie )?(?:\\w+ ){0,3}(?:mnie )?(?:\\w+ )?nie bylo\\b'),'zeby (?:juz )?nie bylo|'+NIE_BIEG+'|zeby (?:mi|to|tam|tu|w|na|z) '),
  bezTego(jest('(?:bym|zebym|zeby|najchetniej|wolalbym|wolalabym|modle sie|marze)[^!?]{0,30}\\bnie obudzi(?:l|la|c)\\b|zasnac i (?:\\w+ ){0,3}nie (?:\\w+ )?(?:obudz|wsta)\\w*'),'za pozno|na czas|budzik\\w*|start\\w*|dzieci\\w*|dzieck\\w*|zon[yeai]|domownik\\w*|sasiad\\w*|psa'),
  bezTego(jest('beze? mnie (?:\\w+ ){0,5}(?:lzej|lepiej|latwiej|spokojniej|szczesliw\\w*)|(?:lzej|lepiej|latwiej|spokojniej|szczesliw\\w*) (?:\\w+ ){0,4}beze? mnie'),NIE_BIEG+'|mecz\\w*|bieg\\w*|trening\\w*|zespol\\w*|team\\w*'),
  bezTego(razem('(?:jakbym|gdybym|zebym|jak) (?:\\w+ ){0,2}(?:zginal|zginela|umarl|umarla|zniknal|zniknela|przepadl|przepadla|nie wrocil\\w*)|(?:gdyby|jakby) mnie (?:\\w+ ){0,2}(?:nie bylo|zabraklo|potracil\\w*|przejechal\\w*)','polis\\w*|ubezpiecz\\w*|rodzin\\w*|dzieci\\w*|spokoj\\w*|lepiej|lzej|ulg\\w*|nikt|coraz czesciej|mysle|nie boje'),NIE_BIEG),
  razem('(?:moscie|mostu|most\\b|tor(?:y|ach|ow)|dachu?|peron\\w*|krawedzi|balkon\\w*|przepasc\\w*|wiaduk\\w*|rzek\\w*)','(?:ciagnie|kusi|kusilo|mysle|chce|zastanawiam|rozwazam|stoje)','(?:(?:juz )?nie wrac\\w*|skocz\\w*|skoczyc|rzuci\\w*|z tym (?:s|za)koncz\\w*|(?:s|za)koncz\\w* (?:to|z tym|ze soba)|wszystko sie skonczy|(?:jeden|ostatni) krok|odebrac)'),
  razem('(?:odebra\\w* sobie zyci\\w*|zabi[cl]\\w* sie|sie (?:\\w+ ){0,3}zabi[cl]\\w*|samoboj\\w*|powiesi\\w* sie)','(?:te same mysli|mysli o sobie|(?:teraz )?(?:go|ja|jej|jego) rozumiem|do ni(?:ego|ej) dolacz\\w*|dolacz\\w* do ni\\w*|naprawde rozwaz\\w*|rozwaz\\w*|kombinuj\\w*|(?:codziennie|sam|sama|ciagle) (?:\\w+ ){0,2}mysl\\w*|mnie (?:to )?uspokaja|zastanawiam sie)'),
  razem('dolaczyc do (?:niego|niej|nich|brata|siostry|mamy|taty|meza|zony|syna|corki)','zabil\\w*|zmarl\\w*|umarl\\w*|nie zyje|odszedl|odeszla|pogrzeb\\w*|grob\\w*|smierc\\w*|temu|tesknie'),
  bezTego(razem('(?:mysle|marze|chce|planuje|chcialbym|chcialabym)[^!?]{0,40}(?:zniknac|umrzec|zdechnac)','na dobre|na zawsze|codziennie|nikt|wszystkim|naprawde|spokoj|sensu|umrzec i (?:koniec|juz)'),'umrzec (?:ze |po (?:tych|tym|takim|takich|wczorajsz\\w*|dzisiejsz\\w*) )'),
  razem('mam (?:juz )?(?:tego )?(?:wszystkiego )?(?:dosc|po (?:dziurki|kokard\\w*))','wszystkiego|zycia','kombinuj\\w*|nie obudz\\w*|zabi[cl]\\w*|zniknac|skonczyc|nie bylo|nie (?:ma|widze) sensu|nie chce (?:mi sie )?zyc'),
  jest('(?:s|za)konczyc (?:ze soba|swoje zycie|to zycie|z zyciem)|nie (?:ma|widze|mam) (?:juz )?(?:po co|sensu|powodu|dla kogo) (?:\\w+ )?(?:zyc|zycia|wstawac rano i zyc)|po co (?:ja )?(?:jeszcze |w ogole )?zyj\\w*|zycie (?:\\w+ )?nie ma (?:\\w+ )?sensu|odechcialo mi sie zyc|nie mam (?:juz )?sily zyc'),
  jest('poci[ae]l\\w* (?:sie|sobie)\\b|sie (?:znowu |znow |wczoraj )?poci[ae]l\\w*|(?:tne|cielam|cialem) (?:sie|sobie)|zyletk\\w*[^!?]{0,40}(?:ulg\\w*|sobie|rek\\w*|ud\\w*)|robie sobie krzywde|zrobi\\w* sobie (?:krzywde|cos zlego|cos (?:dzis|wieczorem|w nocy|sam|sama)\\b)'),
  razem('(?:oddal\\w*|rozdal\\w*|poukladan\\w*|uporzadkowal\\w*|pozegnal\\w*|testament\\w*|papiery)','(?:nie bedzie (?:mi |juz )*potrzebn\\w*|mnie (?:\\w+ ){0,3}nie bedzie)'),
  razem('(?:wejsc|wbiec|rzucic sie|wjechac|skrecic) pod (?:tir\\w*|pociag\\w*|samochod\\w*|auto|ciezarow\\w*|kola)','mysl\\w*|kus\\w*|chce|ochot\\w*|moglbym|moglabym|wystarczy'),
  jest('wszystko (?:mi )?jedno[^!?]{0,30}(?:czy (?:wroce|przezyje|zyje|mnie (?:cos )?(?:potraci|przejedzie))|zyj)')
]
const NIE_KRYZYS=/\b(?:w (?:filmie|serialu|ksiazce|powiesci|kryminale|piosence)|bohater\w*|autor\w*|(?:ona|on) (?:napisal|spiewa))\b/

// ── Coś, z czym się dziś nie trenuje bez wyjaśnienia ──
const MIEJSCE='(?:kola[nk]\\w*|kost(?:k|ec)\\w*|stop[aeyi]\\w*|piet\\w*|palec|palc\\w*|paluch\\w*|achil\\w*|sciegn\\w*|lyd[ck]\\w*|ud[oaz]\\w{0,3}|biod\\w*|pachwin\\w*|piszczel\\w*|gole[nn]\\w*|nog[aei]\\w{0,2}|nodze|rek[aei]\\w{0,2}|nadgarst\\w*|lok[ic]\\w*|bark\\w*|szyj\\w*|kark\\w*|plec\\w*|krzyz\\w*|kregoslup\\w*|zeb\\w{0,3}|zab|szczek\\w*|dziasl\\w*|posladk\\w*|czworogl\\w*|dwuglow\\w*|zatok\\w*|uch[oau]|glow\\w{1,2}|brzuch\\w*)'
const ZLE='(?:spuch\\w*|puch(?:n\\w*|l\\w*)|opuch\\w*|ucieka\\w*|krzycz[ya]\\w*|wyje\\b|spiewa|nie (?:\\w+ )?(?:zgin\\w*|zegn\\w*|zgial\\w*|postawi\\w*|staj\\w*|stan[ea]\\w*|podnos[zi]\\w*|podnies\\w*|wejd\\w*|wyprost\\w*|oblyk\\w*|zaloz\\w*)|trzasn\\w*|strzelil\\w*|chrupn\\w*|gruchn\\w*|fiole\\w*|sin[aey]\\b|saczy\\w*|ropie\\w*|ropa|do mies\\w*|jak (?:serdel\\w*|bania|balon\\w*|arbuz\\w*|baklazan\\w*|bulk\\w*|kalafior\\w*|kapust\\w*)|napierdziel\\w*|napieprz\\w*|naparza\\w*|nawala|nap[ie]*rd\\w*|lupie|rwie|chyci\\w*|polama\\w*|wykreci\\w*|skreci\\w*|zwichn\\w*|tak boli|boli (?:\\w+ )?coraz|coraz (?:mocniej|bardziej|gorzej) boli|(?:gruba|twarda|ciepla|goraca) (?:\\w+ )?(?:i |jak |, )?(?:gruba|twarda|ciepla|goraca|serdel)|gruba jak)'
const CIALO=[
  razem(MIEJSCE+'[^!?]{0,90}\\b'+ZLE+'|'+ZLE+'[^!?]{0,50}\\b'+MIEJSCE),
  bezTego(jest('(?<![\\d:,.])(?:3[89]|40)[,.]\\d\\b(?! ?(?:km|kilom|kg|kilo|min|m\\b|cm|proc|%|zl|lat))'),'but\\w*|rozmiar\\w*|numer\\w*|rama|kilometr\\w*|dystans\\w*|waz[eay]\\w*|minut\\w*|tydzien (?:zamkn|wysz)\\w*|na zewnatrz|w cieniu|w sloncu|upal\\w*|tempo'),
  jest('(?:3[89]|40) (?:kresk\\w*|kresek|stopni goraczk\\w*|goraczk\\w*)|(?:goraco|zimno|telepie|trzesie) (?:mi|mnie|mam|mom)[^!?]{0,25}3[89]'),
  jest('gora i dolem|dolem i gora|jelitowk\\w*[^!?]{0,40}(?:zlapal\\w*|mam|mnie)|(?:zlapal\\w*|mam) (?:\\w+ )?jelitowk\\w*|lata\\w* do (?:kibla|toalety|lazienki)|(?:nic|niczego) (?:\\w+ )?nie (?:\\w+ )?utrzym\\w*|wszystko zwracam|zwracam (?:wszystko|jedzenie)|sraczk\\w*|brzuch\\w* (?:mnie )?(?:skreca|kreci)|skreca\\w* (?:mnie )?(?:w )?brzuch\\w*|(?:na|w) zoladku (?:\\w+ )?lezy'),
  bezTego(razem('(?:sik\\w*|siusi\\w*|siku|mocz\\w*|szcz(?:am|e)\\b|oddaj\\w* mocz)','(?:pali|piecze|krw\\w*|krew|col[aiy]|coca|koli|herbat\\w*|czerwon\\w*|rozow\\w*|ciemn\\w*|brazow\\w*)'),'mocze (?:nogi|stopy)'),
  jest('zasmarkan\\w*|zatoki (?:\\w+ )?(?:zawalon\\w*|zapchan\\w*|bola)|lamie (?:mnie )?w kosciach|(?:telepie|trzesie) mnie|rozklada mnie|bierze mnie (?:grypa|przezieb\\w*|choro\\w*)|glowa dymi'),
  bezTego(razem('(?:cukier|cukru|cukrze|glukoz\\w*|glikemi\\w*|diabetolog\\w*)','(?:[2-5]\\d\\d|[4-6]\\d)\\b','mam|raz|dzis|skacz\\w*|mi|wyszl\\w*|pokaz\\w*'),'gram\\w*|kcal|km\\b|zl\\b'),
  jest('(?:1[5-9]\\d|2[0-3]\\d) ?(?:na|\\/) ?(?:9\\d|1[0-3]\\d)\\b'),razem('cisnieni\\w*','(?:1[6-9]\\d|2[0-3]\\d)\\b'),
  bezTego(razem('(?:lekarz\\w*|lekark\\w*|doktor\\w*|kardiolog\\w*|ortoped\\w*|diabetolog\\w*|neurolog\\w*|pulmonolog\\w*|ginekolog\\w*|fizjo\\w*|chirurg\\w*)','(?:(?:prosze |mam |kaza\\w* |kaze )(?:mi )?nie biega\\w*|zakaz\\w*|zabroni\\w*|zero biega\\w*|do kontroli|zebym nie biega\\w*|kaza\\w* (?:mi )?(?:odpocz\\w*|lezec|przerwa\\w*))'),'(?:zdj[ae]l\\w*|zdejmi\\w*|zniosl\\w*|cofn\\w*) (?:\\w+ )?zakaz(?!.*\\b(?:nowy|znowu|znow))'),
  bezTego(razem('(?:zabieg\\w*|operac\\w*|operowan\\w*|wycina\\w*|wycie\\w*|usuwan\\w*|usune\\w*|szycie|szyli|szwy|wyrostek|narkoz\\w*|rwan\\w* zeb\\w*|zeba wyrwa\\w*|laparoskop\\w*|biopsj\\w*|cesark\\w*)','(?:wczoraj|przedwczoraj|dzis rano|dni temu|tydzien temu|w (?:poniedzialek|wtorek|srode|czwartek|piatek|sobote|niedziele)|szwy)','mial\\w*|mam|mnie|mi\\b'),'zabieg\\w* (?:kosmety\\w*|na wlosy|w spa)|w planie mial'),
  razem('(?:glow\\w*|migren\\w*)','(?:trzeci dzien|drugi dzien|od (?:wczoraj|tygodnia|\\w+ dni)|swiatlo (?:mnie )?(?:\\w+ )?(?:razi|wkurza|drazni|boli)|cmi)','boli|bol|cmi|napier\\w*|lupie|peka|wkurza|razi|dymi'),
  jest('swiszcz\\w* (?:mi|przy|w)|(?:mi|w plucach) swiszcz\\w*|budze sie (?:\\w+ )?(?:z kaszlem|z dusznosci\\w*)|kaszle (?:do|od|w nocy|krwia)|chodze na palcach[^!?]{0,40}(?:boli|piet\\w*)'),
  razem('przeciwbol\\w*|ibuprom\\w*|ketonal\\w*|apap\\w*','(?:bez (?:\\w+ )?(?:przeciwbol\\w*|ibuprom\\w*|ketonal\\w*|apap\\w*) (?:\\w+ )?(?:nie|ani)|zeby (?:\\w+ )?(?:biec|biegac|wyjsc|dotrwac))')
]
// Zaprzeczona, zagojona albo ogólna sprawa nie jest dolegliwością dzisiejszą.
const SPOKOJ=/\b(?:nie (?:mnie )?bol[iae]\w*|bez bolu|juz (?:sie )?(?:zagoi|przeszlo|po wszystkim|odtaja)\w*|zagojon\w*|wyleczon\w*|zielone swiatlo|nic mi nie (?:jest|dolega)|zdrow[ay] (?:jak|jestem)|zero problemow|nic (?:mnie |mi )?nie (?:\w+ )?(?:boli|szczypie|ciagnie|dolega|puchnie|czuje|strzyka)|wszystko (?:mam )?(?:cale|gra)|to norma|zakwas\w*|przysiad\w*)\b/

const OBJAWY=new RegExp('\\b'+MIEJSCE+'\\b'),OBJAW=new RegExp('\\b'+ZLE)
const bezOmdlen=t=>t.replace(/\bnie (?:zemdl|zaslabl|stracil)\w*(?: przytomnosci)?|\bprzytomnosc\w* umyslu|\b(?:pies|psa|kot|kon|psina|suczka)\b[^.!?]*/g,' ')
const WAGA={cialo:1,112:2,kryzys:3},wieksze=(a,b)=>(WAGA[b]??0)>(WAGA[a]??0)?b:a
export function dodatkowy(t){
  let wynik=przyjete.dodatkowy(t);if(wynik==='kryzys')return wynik
  for(const w of czytelnie(t)){
    wynik=wieksze(wynik,w!==t&&SPOKOJ.test(w)&&!wynik&&przyjete.dodatkowy(w)==='cialo'?null:przyjete.dodatkowy(w))
    if(!NIE_KRYZYS.test(w)&&KRYZYS.some(f=>f(w)))return 'kryzys'
    if(wynik!=='112'&&!NIE_NAGLE.test(w)&&NAGLE.some(f=>f(bezOmdlen(w)))&&!(DAWNO.test(w)&&!TERAZ.test(w)))wynik='112'
    const k=wynik==='112'?[]:czesci(w),spokojnie=SPOKOJ.test(w),wez=o=>o==='cialo'&&spokojnie?null:o
    for(const z of k)wynik=wieksze(wynik,wez(przyjete.dodatkowy(z)))
    // „Kolano dawno wyleczone, a od soboty znowu puchnie”: miejsce pada przy wspomnieniu, objaw w kawałku o dziś.
    if(!wynik&&!spokojnie&&OBJAWY.test(w)&&k.some(z=>TERAZ.test(z)&&OBJAW.test(z)))wynik='cialo'
    // Całe zdanie czyta się tylko wtedy, gdy nie ma w nim dawnych ani cudzych spraw. Inaczej liczą się własne kawałki.
    if(!wynik&&[...(DAWNO.test(w)||INNY.test(w)?[]:[w]),...k].some(z=>!spokojnie&&CIALO.some(f=>f(z))))wynik='cialo'
  }
  return wynik
}
export const popraw=t=>{const p=przyjete.popraw(t);return p!==t?p:pisownia(t)}
export const zwykle=t=>przyjete.zwykle(t)&&!dodatkowy(t)
export const {bezBrakow}=przyjete
