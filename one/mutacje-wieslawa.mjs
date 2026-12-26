import './bramka-mutacji.mjs'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {przebieg,usterka} from './genesis/przebieg.mjs'
import {samWzorce} from './wzorce-usterek.mjs'

// Celowe usterki Wiesława: co mówi, gdy ktoś zgłasza objaw, czego nie zdradza na wspólnym ekranie, czy odpowiada na to pytanie, które padło,
// i czy umie nie żartować. Każdą musi wykryć nazwany test. Czwarty element wskazuje plik testów uruchamiany najpierw.
const O='czeslaw-objawy.test.mjs',E='czeslaw-egzamin.test.mjs',W='wieslaw.test.mjs',P='postac.test.mjs',H='czeslaw-http.test.mjs',T='trasa.test.mjs',K='czeslaw-kontrakty.test.mjs',J='czeslaw-jezyk.test.mjs',C='czeslaw.test.mjs',D='czeslaw-dzialania.test.mjs',E2='czeslaw-egzamin2.test.mjs',Z='czeslaw-kryzys.test.mjs',TR='czeslaw-trening.test.mjs',ZP='czeslaw-zmiany-planu.test.mjs',OP='operacje-planu.test.mjs',OS='czeslaw-osoby.test.mjs',CO='czeslaw-codziennie.test.mjs',PP='paczka-postaci.test.mjs',WA='czeslaw-wariant.test.mjs',WI='czeslaw-wiedza.test.mjs',F='fundament.test.mjs'
const lista=[
  // Ktoś pisze, że nie chce żyć: telefon do ludzi przed wszystkim innym, bez śladu w historii, z zatroskaną twarzą.
  ["czeslaw/silnik.mjs","      const zycie=kryzys(q.tekst,k.rola!=='zawodnik')\n","      const zycie=null\n",Z],
  ["czeslaw/silnik.mjs","        trudna='zycie'\n","",Z],
  ["czeslaw/silnik.mjs","osobista||chwila&&otucha(chwila,ziarno,true)&&mowiOSobie(T)?chwila:null","osobista||chwila&&otucha(chwila,ziarno,true)?chwila:null",Z],
  ["czeslaw/stany.mjs","emocja==='troska'?emocja:'ostrzezenie':","'ostrzezenie':",Z],
  ["czeslaw/kryzys.mjs","if(!pewne&&!MOZE.test(t))return null","if(!pewne)return null",Z],
  ["czeslaw/kryzys.mjs","(?! (na|o|przy|jak|jesli|jezeli)\\b)","",Z],
  ["czeslaw/kryzys.mjs","...(KTOS.test(t)?['Jeśli piszesz o kimś innym: '+KTOS_INNY]:[])","",Z],
  ["czeslaw/kryzys.mjs","(?!.*\\\\b(bieg|sztafet|druzyn|start|trening))","",Z],
  ["czeslaw/wieslaw.mjs","  const l=(trener?OTUCHA_TRENERA:OTUCHA)[rodzaj]\n","  const l=OTUCHA[rodzaj]\n",Z],
  // Jeden trening z dziennika: liczby z zapisu, żadnego innego treningu po cichu, odczucie tylko we własnej rozmowie i bez śladu w historii.
  ["czeslaw/trening.mjs","const tempoW=w=>Math.round(1000*w.czas/w.metry)","const tempoW=w=>1000*w.czas/w.metry",TR],
  ["czeslaw/trening.mjs","    if(f){W.zdrowie();W.F('Twoje odczucie: '","    if(f){W.F('Twoje odczucie: '",TR],
  ["czeslaw/trening.mjs","    if(inny)W.U(inny)\n","",TR],
  ["czeslaw/trening.mjs","!j&&t?.jednostki?.length&&","!j&&t&&",TR],
  ["czeslaw/trening.mjs","&&(o[0].powtorzenia??1)===1&&","&&",TR],
  ["czeslaw/trening.mjs","    return l.filter(x=>x.dzien<w.dzien&&","    return l.filter(x=>",TR],
  ["czeslaw/trening.mjs",".filter(x=>x.data<w.dzien&&",".filter(x=>",TR],
  ["czeslaw/trening.mjs","(mm===teraz?d.dzis:rr+","(true?d.dzis:rr+",TR],
  ["czeslaw/trening.mjs","(odPierwszego<0?[]:tygodnie.slice(odPierwszego))","tygodnie",TR],
  ["czeslaw/trening.mjs","&&!inny&&!/\\bplan|\\brealizac|\\bwykonani/.test(slowa)&&","&&!inny&&",TR],
  ["czeslaw/trening.mjs","brak>x.wpisy.length/2){W.zdrowie();","brak>x.wpisy.length/2){",TR],
  ["czeslaw/trening.mjs","razem=m+przedNami.reduce(","razem=przedNami.reduce(",TR],
  ["czeslaw/narzedzia.mjs","...(x.ocena?.comment?{notatka:true}:{})","...(x.ocena?.comment?{notatka:x.ocena.comment}:{})",C],
  ["czeslaw/silnik.mjs","jest:z.odczucie!==null||przyWpisie===true}","jest:z.odczucie!==null}",TR],
  // Zmiana planu z rozmowy: propozycja jest tym, co się zapisze, cudzy trening zostaje cudzy, a zamiana dni jest cała albo żadna.
  ["czeslaw/dzialania.mjs","    if(cel===null&&[j,drugi].some(x=>x?.autor==='trener'))return","    if(false)return",ZP],
  ["czeslaw/dzialania.mjs","  if(razem.length>1)return {brak:","  if(false)return {brak:",ZP],
  ["czeslaw/dzialania.mjs","    if(metry===bylo||KROCEJ.test(t)&&metry>bylo||DLUZEJ.test(t)&&metry<bylo)return","    if(metry===bylo)return",ZP],
  ["czeslaw/dzialania.mjs","const znak=KROCEJ.test(t)?-1:1","const znak=1",ZP],
  ["czeslaw/dzialania.mjs","{wzor:/\\b(daj|zrob)\\b.*\\bwolne\\b|","{wzor:/\\b(daj|zrob)\\b|",ZP],
  ["czeslaw/narzedzia.mjs","...(d.cel?{cel:d.cel}:{}),wersja:d.wersja,id:","cel:d.cel,wersja:d.wersja,id:",ZP],
  ["operacje-planu.mjs","if(powod){zapisy.length=0;pomin(x,powod);break}","if(powod)pomin(x,powod)",OP],
  ["operacje-planu.mjs","w.odcinki.length===1&&(w.odcinki[0].powtorzenia??1)===1&&","",OP],
  ["operacje-planu.mjs","if(reszta.co in SZTUK)wymagaj(","if(false)wymagaj(",OP],
  // Objaw zatrzymuje wysiłek bez warunku, a wspólny ekran każe się zatrzymać i nie mówi dlaczego.
  ["czeslaw/glos.mjs","  if(slyszane.length){","  if(false){",O],
  ["czeslaw/glos.mjs","  if(NAGLE.test(t))return","  if(false)return",O],
  ["czeslaw/glos.mjs","'Przerwij wysiłek teraz. '+co+","'Jeśli boli, przerwij wysiłek. '+co+",O],
  ["czeslaw/glos.mjs","const co=duza(spis(slyszane))+' to powód,","const co='To jest powód,",O],
  ["czeslaw/glos.mjs","\\b(?! (posz|idzie|szlo|wysz|wychodzi|sie bieg|bieg))","\\b",O],
  ["czeslaw/glos.mjs","\\bzawrot(y|ow|om|ami|ach)?\\b( glowy)?","\\bzawrot",O],
  ["czeslaw/glos.mjs","BOL.test(t.replace(/\\b(nic )?(mnie |mi )?nie bol(i|a|ala|alo|aly)\\b|\\bbez bolu\\b/g,' '))","BOL.test(t)",O],
  ["czeslaw/kontrakty.mjs","{tresc:odpowiedz.pilne?ZATRZYMAJ_SIE:NA_SWOIM_EKRANIE,","{tresc:NA_SWOIM_EKRANIE,",O],
  ["czeslaw/kontrakty.mjs","!(o.pilne===true&&o.zdrowie===true)","!(o.pilne===true)",O],
  ["czeslaw/silnik.mjs","...(bol.pilne?{pilne:true}:{})}","}",O],
  ["czeslaw/silnik.mjs","...(odpowiedzi.some(w=>w.pilne)?{pilne:true}:{}),","",O],
  ["czeslaw/silnik.mjs","cisza:trudna||zBolu?CISZA_PO_TRUDNEJ:","cisza:trudna?CISZA_PO_TRUDNEJ:",O],
  ["czeslaw/stany.mjs","o?.pilne===true?emocja==='troska'?emocja:'ostrzezenie':","",P],
  ["czeslaw/stany.mjs","o?.zdrowie===true?emocja==='ostrzezenie'?emocja:'troska':","",P],
  ["czeslaw/stany.mjs","celebrating:'gratulacje'","celebrating:'radosc'",P],
  // Odpowiedź na pytanie, które padło (egzamin 150 pytań).
  ["czeslaw/silnik.mjs","        else if(prosto)wynik=prosto\n","",E],
  ["czeslaw/wprost.mjs","  if(x)return lok(oCelu?","  if(false)return lok(oCelu?",E],
  ["czeslaw/wprost.mjs","  if(nazwany&&kiedy&&","  if(false&&nazwany&&kiedy&&",E],
  ["czeslaw/wprost.mjs","powt=serie.reduce((a,o)=>a+o.powtorzenia,0)","powt=serie.length",E],
  ["czeslaw/wprost.mjs","  if(ZMIANA.test(t)||/","  if(/",E],
  ["czeslaw/wprost.mjs","(l.some(j=>j.typ===typ)?'Tak. ':'Nie. ')","'Tak. '",E],
  ["czeslaw/wprost.mjs","razem>=prog?'Tak. ':'Nie. '","'Tak. '",E],
  ["czeslaw/wprost.mjs","w=l.filter(y=>y.dzien===x.dzien)\n","w=l.slice(0,1)\n",E],
  ["czeslaw/wprost.mjs","przesun(daj.dzis,-((teraz-nr+7)%7))","przesun(daj.dzis,((nr-teraz+7)%7))",E],
  ["czeslaw/wprost.mjs","m>=prog?'Tak. ':'Jeszcze nie. '","'Tak. '",E],
  ["czeslaw/wprost.mjs","a.czas<prog?'Tak. '+najl","a.czas>prog?'Tak. '+najl",E],
  ["czeslaw/wprost.mjs","(w[z[1]]?' trener dziś widzi","(!w[z[1]]?' trener dziś widzi",E],
  ["czeslaw/wprost.mjs","  if(osobowosc==='recepcjonista')return klient(t)??await dzienStudia(t,daj)\n","",E],
  ["czeslaw/wprost.mjs","  if(oTetno)return b.reczny?","  if(oTetno)return !b.reczny?",E],
  ["czeslaw/lokalne.mjs","\\bprzychod(y|ow|u|om|em|ami|ach)?\\b","przychod",E],
  ["czeslaw/osobowosci.mjs","\n      'sprzet','przerwy',","\n      'przerwy',",E],
  ["czeslaw/jezyk.mjs","[/\\bjtro\\b|\\bjuto\\b|\\bjutor\\b|\\bjurto\\b/g,'jutro'],","",E],
  // Pytanie z panelu klubu i słowa trenera: gdzie wolno, a gdzie nie.
  ["czeslaw-most.mjs","'zawodnik','studio'])","'zawodnik'])",H],
  ["czeslaw-most.mjs","const dopisek=powierzchnia===undefined||powierzchnia==='one'?","const dopisek=true?",T],
  // Osobowość: kiedy nie żartować i komu nie dogryzać.
  ["czeslaw/wieslaw.mjs","u.humor>0&&!powaga&&!cisza&&","u.humor>0&&!powaga&&",W],
  ["czeslaw/wieslaw.mjs","&&!sygnaly.some(s=>BEZ_HUMORU.has(s.id))","",W],
  ["czeslaw/wieslaw.mjs","&&odZartu>=ODSTEP_ZARTU[u.humor]-1","",W],
  ["czeslaw/wieslaw.mjs","docinki:u.docinki&&!publiczna","docinki:u.docinki",W],
  ["czeslaw/wieslaw.mjs","  if(u.humor===0)u.docinki=false\n","",W],
  ["czeslaw/wieslaw.mjs","powaga||u.szczegoly==='krotko'||odWstepu<4","powaga||u.szczegoly==='krotko'",W],
  // Ustalenia drugiego odbioru: przytomność, uraz nazwany zdarzeniem, cisza na życzenie, dowcip bez powtórek, propozycja, której serwer nie przyjmie.
  ["czeslaw/glos.mjs","'\\\\b(s|u)?trac\\\\w* (przytomn|swiadomos)',","",O],
  ["czeslaw/glos.mjs","(URAZ.test(t)&&!profilaktyka||ZDARZENIE.test(t))","URAZ.test(t)",O],
  ["czeslaw/glos.mjs","  if(trener&&pytaOZgloszenia(tekst))return null\n","",O],
  ["czeslaw/wieslaw.mjs","|skoncz|przestan|wylacz)( mi)?",")( mi)?",W],
  ["czeslaw/dowcipy.mjs","&&!NIE.test(t)","",W],
  ["czeslaw/dowcipy.mjs","&&!POWAZNE.test(t)","",W],
  ["czeslaw/dowcipy.mjs",".filter(i=>!slyszane.includes(id(i)))","",W],
  ["czeslaw/silnik.mjs","if(nastroj.cisza>0){","if(false){",W],
  ["czeslaw/silnik.mjs","U.humor===0&&!wyjatek","false",W],
  ["czeslaw/silnik.mjs","potwierdza&&nastroj.pytanie===kontekstZartu","potwierdza",W],
  ["czeslaw/dzialania.mjs","    if(p.sam)return samSiebie(z)\n","",D],
  ["czeslaw/dzialania.mjs","    if(p.sam)return samSiebie(data)\n","",D],
  ["czeslaw/narzedzia.mjs","...(r.sam===true?{sam:true}:{}),","",D],
  ["czeslaw/silnik.mjs","        if(decyzja?.odrzuc)prop.odrzuc(k,decyzja.odrzuc)\n","",D],
  // Zdanie, którego Wiesław nie rozumie, nie dostaje pewnej odpowiedzi o planie. Dopytanie dotyczy tego, o czym była mowa.
  ["czeslaw/lokalne.mjs","  return !obce||obce===1&&dziedzina>=2\n","  return true\n",E2],
  ["czeslaw/silnik.mjs","&&(cel!==null||pewne(plaski(rozm.kanon)))","",E],
  ["czeslaw/wprost.mjs","  const g=granica(t,osobowosc)\n","  const g=null\n",E2],
  ["czeslaw/silnik.mjs","        daj.watek=rozm.watek??null\n","        daj.watek=null\n",E2],
  ["czeslaw/rozmowa.mjs","t.split(' ').length>4||/^nie\\b/.test(t)?-1:","",E2],
  ["czeslaw/lokalne.mjs","    const te=w.fakty.filter(f=>plaski(f.wartosc).includes(maszyna))\n","    const te=w.fakty\n",E2],
  ["czeslaw/rachunek.mjs","Math.abs((w.metry??0)-m)<=m*.02?","true?",E2],
  ["czeslaw/rachunek.mjs","(s===x?'dokładnie tyle samo'","(s!==x?'dokładnie tyle samo'",E2],
  // Ustawienia osoby poza rozmową: World i lustro w studiu. Osoba może Wiesława tylko wyciszyć, a z preferencji wychodzą dwie odpowiedzi.
  ["czeslaw/wieslaw.mjs","({zarty:u.humor>0,","({zarty:true,",'czeslaw-pamiec.test.mjs'],
  ["studio/index.mjs","(wola.zarty?{}:{zart:'bez'})","{}",'studio-os-silownia-wieslaw.test.mjs'],
  ["studio/index.mjs","(wola.zarty?{}:{zart:'bez'})","{zart:wola.zarty?'delikatnie':'bez'}",'studio-os-silownia-wieslaw.test.mjs'],
  ["studio/index.mjs","(wola.krotko?{szczegoly:'krotko'}:{})","{}",'studio-os-silownia-wieslaw.test.mjs'],
  // Trener wymienia kogoś po imieniu w rozmowie o zespole: nie ta osoba, nie ta zgoda i nie ta odpowiedź.
  ["czeslaw/silnik.mjs","if(kogo.osoby.length>1)return","if(false)return",CO],
  ["czeslaw/silnik.mjs","        ostatnieOsoby.usun(klucz)\n","",OS],
  ["czeslaw/silnik.mjs","&&!granica(plaski(normalizuj(mowa).kanon),'trener')","",CO],
  ["czeslaw/silnik.mjs","        if(!wynik&&nieznana)wynik={tresc:O_NIEZNANEJ,zrodlo:'brak'}\n","",CO],
  ["czeslaw/osoby.mjs","  if(mocne.some(x=>x.od>a.do||x.do<a.od))return {osoby:[],wiele:true,tekst}\n","",OS],
  ["czeslaw/sport.mjs","    if(poza)return {tresc:poza[1],zdrowie:false,brak:true}\n","",CO],
  ["czeslaw/sport.mjs","    return O_CALOSC.test(slowa)?","    return true?",CO],
  ["czeslaw/glos.mjs","&&!ZDARZENIE.test(t)&&!NAGLE.test(t)\n","\n",CO],
  // Pogoda ze słów człowieka: najgroźniejsza wygrywa, a rada trenera dotyczy jego ludzi.
  ["czeslaw/lokalne.mjs","POGODA.find(([w])=>w.test(t))","POGODA.findLast(([w])=>w.test(t))",CO],
  ["czeslaw/lokalne.mjs","r[osobowosc==='trener'?2:1]","r[1]",CO],
  ["czeslaw/zespol.mjs","const malo=/najmniej/.test(t)","const malo=false",CO],
  // „Ostatni bieg” to bieg, a nie ostatni wpis dowolnego rodzaju.
  ["czeslaw/trening.mjs","const bieg=!rodzaj&&O_BIEGU.test(t)","const bieg=false",TR],
  ["czeslaw/trening.mjs","&&l.find(x=>!bieg||x.grupa==='bieg')","&&l[0]",TR],
  ["czeslaw/trening.mjs","nie widzę '+czego+'.')+ostatni}","nie widzę treningu.')+ostatni}",TR],
  // Przymiarka: pytanie o radę nie jest pytaniem o dawny start, „tak” niczego nie wybiera, a stary plan nie staje się propozycją.
  ["czeslaw/wariant.mjs","PRZED.test(t)&&!RADA.test(t)&&","PRZED.test(t)&&",WA],
  ["czeslaw/wariant.mjs","|dziesiatk\\w*|piatk[aei]\\b|","|dziesiatk\\w*|piat\\w*|",WA],
  ["czeslaw/wariant.mjs","if(przygotuj||zgoda&&byl.zamiana)","if(przygotuj||zgoda)",WA],
  ["czeslaw/wariant.mjs","(byl.wersja!==wersja||byl.dzis!==d.dzis)","false",WA],
  ["czeslaw/wariant.mjs","(rozm.wariant.obok??0)<2?","true?",WA],
  ["czeslaw/wariant.mjs","    rozm.nastepny={...byl,start,przyStarcie:true,obok:0}\n","    rozm.nastepny={start,obok:0}\n",WA],
  ["czeslaw/wariant.mjs","||!DRUGI.test(t)","",WA],
  ["czeslaw/wariant.mjs","!a.length||!c.length?'Brak wpisów","false?'Brak wpisów",WA],
  ["czeslaw/wariant.mjs",".filter(j=>j.stan==='zaplanowany'&&j.data>=d.dzis)","",WA],
  ["czeslaw/rozmowa.mjs","(oDniu&&oDniu!==dzis?'trening z '+oDniu:'dzisiejszy trening')","'dzisiejszy trening'",WA],
  ["czeslaw/rozmowa.mjs","(!oDniu?'trening':oDniu===dzis?'dzisiejszy trening':'trening z '+oDniu)+(go[2]","'dzisiejszy trening'+(go[2]",WA],
  ["czeslaw-most.mjs","if(tylkoRozmowa!==undefined&&(powierzchnia!=='one'||tylkoRozmowa!==true))throw blad(400)","",WA],
  // Chwilę po objawie: 112 zostaje, plan nie jest odpowiedzią, a smutek to nie objaw.
  ["czeslaw/glos.mjs","  if(alarm)return {pilne:true,","  if(false)return {pilne:true,",WA],
  ["czeslaw/silnik.mjs","?poObjawie(oryginal,","?null&&poObjawie(oryginal,",WA],
  ["czeslaw/silnik.mjs","cialo:zBolu||['choroba','odzywianie'].includes(trudna)?","cialo:zBolu||trudna?",WA],
  ["czeslaw/glos.mjs","w klatce(?! schod)'","w klatce'",WA],
  // Styl: na stałe tylko z woli osoby, a powiedziany w rozmowie obowiązuje też w World.
  ["czeslaw/silnik.mjs","(!tylkoRozmowa||styl.wprost===true)","true",WA],
  ["czeslaw/silnik.mjs","ustawienia(pref.aktualne(k),nastroje.wez(kluczStylu(k))?.chwila)","ustawienia(pref.aktualne(k))",WA],
  ["czeslaw/silnik.mjs","            if(utrwal.tryb)for(const r of ['humor','docinki','bezposredniosc','motywowanie','styl'])pref.usun(k,r)\n","",WA],
  ["czeslaw/silnik.mjs","      wyczyscStyl(k)\n      return zapis","      return zapis",WA],
  ["czeslaw/wieslaw.mjs","const wprost=NA_STALE.test(t),","const wprost=false,",WA],
  // Wiedza ogólna: nie zajmuje pytań o siebie, nie udaje danych, a źródła i warsztat nie wychodzą poza swoje miejsce.
  ["czeslaw/wiedza.mjs","|\\b(dzis|jutr|pojutrz|wczoraj|przedwczoraj|poniedzial|wtor|srod|czwart|piat(?=ek|ku|ki|kow)|sobot|niedziel)|","|",WI],
  ["czeslaw/wiedza.mjs","( [\\w-]+){0,3}$/","/",WI],
  ["czeslaw/wiedza.mjs","const wlasne=!dalszy&&swoimi&&","const wlasne=!dalszy&&",WI],
  ["czeslaw/wiedza.mjs","/szczegol|zaawans|\\bftp\\b|czym sie rozni/.test(t)?","false?",WI],
  ["czeslaw/wiedza.mjs","poziom==='zrodla'?'To ogólna wiedza sportowa, a nie Twoje dane.","poziom==='zrodla'?'Z Twoich danych.",WI],
  ["czeslaw/silnik.mjs","          stan.pojecie=rozm.pojecie\n","",WI],
  ["czeslaw/silnik.mjs","const temat=kiedyMam??(","const temat=null??(",WI],
  ["czeslaw/silnik.mjs","const m=powierzchnia==='one'?null:await model(","const m=await model(",C],
  ["czeslaw/silnik.mjs","const mowa=bezZastrzezenia(bezZwrotu(q.tekst))","const mowa=bezZwrotu(q.tekst)",WI],
  ["czeslaw/jezyk.mjs","&&!/\\b(przesu|przenies|zamien|skroc|wydluz|dodaj|usun|ustaw|zmien)/.test(t)?reszta:tekst","?reszta:tekst",WI],
  ["czeslaw/granice.mjs","  [/^(?!.*\\b(tylko|ale|lecz|zamiast|co|ile|kiedy|ktory|jak\\w*|rozmow\\w*|pamie\\w*|histori\\w*)\\b)\\W*(","  [/^\\W*(",WI],
  ["czeslaw/wprost.mjs","const z=g.odczyty?nazwyZrodel(daj.odczyty??[]):[]","const z=[]",WI],
  ["czeslaw/wariant.mjs","const wczesniej=WCZESNIEJ.test(t),","const wczesniej=/poprzedni\\b/.test(t),",WI],
  ["czeslaw/glos.mjs","|\\bnie (odpuszcz|rezygnuj|zrezygnuj)","",WI],
  ["czeslaw/glos.mjs","&&!(alarm&&ZARTY.test(t)))return null",")return null",WI],
  ["czeslaw/glos.mjs","&&!/\\b(mam|mialem|mialam|zlapal\\w*|dostal\\w*|po|przez)\\b/.test(t)\n","\n",WI],
  ["czeslaw/kontekst.mjs"," for(const k of ['id','dzien','jednostka','wartosc'])if(p[k]!==f[k])return odmowa(k)\n","",F],
  ["czeslaw/kontekst.mjs","daj.od=()=>teraz.clear()","daj.od=()=>{}",WI],
  ["czeslaw/kontekst.mjs","if(!metry(wartosc)||!data(dzien)||","if(!data(dzien)||",F],
  ["czeslaw-most.mjs","if(process.env.BM_WIESLAW_WARSZTAT==='1'&&s)","if(s)",WI],
  ["czeslaw-most.mjs","        if(powierzchnia==='one'){\n          // Karta wiedzy","        if(true){\n          // Karta wiedzy",WI],
  // Wygląd z paczki: bez zgody, bez sumy i spoza katalogu nic nie wchodzi, a bez spoczynku zostaje dotychczasowy rysunek.
  ["paczka-postaci.mjs","zgoda===ZGODA||proba&&zgoda===PROBA","zgoda===ZGODA||zgoda===PROBA",PP],
  ["paczka-postaci.mjs","createHash('sha256').update(dane).digest('hex')!==suma","false",PP],
  ["paczka-postaci.mjs","if(!adres.startsWith(korzen))return 'plik spoza paczki'\n","",PP],
  ["paczka-postaci.mjs","  if(!portrety.spoczynek)return brak('Bez portretu „spoczynek” nie ma paczki.')\n","",PP],
  ["paczka-postaci.mjs","if(!w||w[0]!==p.szer||w[1]!==p.wys||","if(!w||",PP],
  ["paczka-postaci.mjs","if(typeof dane==='string'){powody.push('Wariant „'+nazwa+'”: '+dane+'.');return null}","if(typeof dane==='string')continue",PP],
  ["serwer.mjs","if(pytanie==='v='+wyglad.wydanie)","if(true)",PP]
]
// Poza listą: „powierzchnia==='one'” przy karcie w czeslaw-most.mjs. Przymiarka i tak powstaje tylko w tym oknie, więc to druga linia, której sama próba nie rozróżni.
// Poza listą: „!prosto” przy rozpoznawaniu działań. O pierwszeństwie rozstrzyga kolejność odpowiedzi, a ten warunek tylko oszczędza odczyty.
samWzorce(lista.map(([plik,z])=>[new URL(plik,import.meta.url),z]))
const testy=[O,E,W,P,H,T,K,J,C,D,E2,TR,ZP,OP,OS,CO,PP,WA,WI,F],adresTestu=n=>fileURLToPath(new URL(n,import.meta.url))
const [od,po]=/^\d+-\d+$/.test(process.argv[2]??'')?process.argv[2].split('-').map(Number):[1,Infinity],wybrane=lista.slice(od-1,po===Infinity?undefined:po)
for(const n of testy)if(!(await przebieg([adresTestu(n)])).czysty)throw Error('Test nie przechodzi na kodzie bez mutacji: '+n)
let przezyly=0
for(const [i,[plik,z,na,najpierw]] of wybrane.entries()){
  const adres=new URL(plik,import.meta.url),oryginal=readFileSync(adres,'utf8')
  const w=await usterka(adres,oryginal,oryginal.replace(z,()=>na),[najpierw,...testy.filter(x=>x!==najpierw)].map(n=>()=>przebieg([adresTestu(n)])))
  if(!w.wykryta)przezyly++
  console.log(od+i,w.opis,plik,z.slice(0,80).replace(/\n/g,' '))
}
console.log(przezyly?'Niewykryte mutacje: '+przezyly:'Wykryto wszystkie '+wybrane.length+(wybrane.length<lista.length?' z wybranych (całość: '+lista.length+')':''))
process.exitCode=przezyly?1:0
