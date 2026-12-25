// Sport Intelligence Pro (Czesław Next, etap 9). Trzy analizy z danych, które One już ma: jeden trening, kilkanaście tygodni
// i regeneracja na tle obciążenia. Każda odpowiedź ma pięć osobnych części:
//   fakt          liczba albo stan prosto z danych
//   hipoteza      możliwe wyjaśnienie, zawsze z liczbą, z której wynika
//   brak          czego w danych nie ma, a zmieniłoby odpowiedź
//   rekomendacja  co zrobić dalej; nigdy leczenie i nigdy zmiana planu bez człowieka
//   granica       czego z tych danych nie wolno wnioskować
// Czesław nie diagnozuje i nie nazywa współwystępowania przyczyną. Progi (PROGI_PRO) decydują wyłącznie o tym, kiedy mówi o hipotezie.
// Punktem odniesienia są własne wcześniejsze dane osoby, nie normy z tabel.
// Liczby, które tu powstają (rozrzut tempa, połowy biegu, dryf tętna, bloki tygodni, przerwy), są kandydatami do centralnej
// analityki One. Lista dla Klaudiusza III: CZESLAW-SPORT.md.

// rowno: rozrzut tempa, poniżej którego bieg jest równy. polowy: różnica tempa połówek, od której mówimy o szybszej albo wolniejszej końcówce.
// dryf: wzrost tętna drugiej połowy przy równym tempie. wzrost: średni tygodniowy przyrost kilometrów w bloku. obciazenie: zmiana obciążenia
// tygodnia wobec własnej średniej. hrv, tetno, sen: zmiana wobec własnych wcześniejszych pomiarów. pomiary: ile pomiarów daje średnią.
export const PROGI_PRO=Object.freeze({rowno:.03,polowy:.02,dryf:.05,wzrost:.1,obciazenie:.15,hrv:.1,tetno:5,sen:30,pomiary:4})
const ODCZUCIA={great:'świetnie',good:'dobrze',mid:'średnio',bad:'ciężko'}

export function regulyPro({wynik,tempo,ile,lp,srednia,km,godz,czas,formaOpis,NIE_MEDYCZNE}){
  const minut=s=>Math.round(s/60)
  const procent=u=>lp((u*100).toFixed(1))+'%'
  // Odchylenie tempa odniesione do średniej. Mówi, jak równo biegły kolejne okrążenia, niezależnie od tego, jak szybkie były.
  const rozrzut=l=>{
    const m=srednia(l)
    return l.length>1&&m>0?Math.sqrt(srednia(l.map(x=>(x-m)**2)))/m:null
  }
  // Tempo połowy biegu liczone z czasu i dystansu okrążeń, nie ze średniej temp: długie okrążenie waży więcej niż krótkie.
  const tempoCzesci=l=>{
    const m=l.reduce((a,x)=>a+x.metry,0)
    return m>0?1000*l.reduce((a,x)=>a+x.sekundy,0)/m:null
  }
  const polowy=l=>{
    const razem=l.reduce((a,x)=>a+x.sekundy,0)
    let czas=0
    const pierwsza=l.filter(x=>(czas+=x.sekundy)-x.sekundy/2<=razem/2),druga=l.slice(pierwsza.length)
    return pierwsza.length&&druga.length?{pierwsza,druga,a:tempoCzesci(pierwsza),b:tempoCzesci(druga)}:null
  }
  // Ostatnia wykonana jednostka z okrążeniami: ten tydzień i do czterech wcześniejszych. Najwyżej osiem odczytów okrążeń.
  async function sesja(d,dzien){
    const p=await d('plan-tygodnia')
    if(!p)return null
    let odczyty=0
    for(let t=0;t<=4;t++){
      const plan=t===0?p:await d('plan-wstecz',t)
      if(!plan)break
      for(const j of plan.jednostki.filter(x=>x.id!=null&&x.data<=p.dzis&&x.stan==='wykonany'&&(!dzien||x.data===dzien)).sort((a,b)=>a.data<b.data?1:-1)){
        if(odczyty++>=8)return {dzis:p.dzis,j:null}
        const o=await d('odcinki',j.id)
        if(o?.wpisy.length)return {dzis:p.dzis,j,o,tydzien:t}
      }
      if(dzien&&dzien>=plan.od)break
    }
    return {dzis:p.dzis,j:null}
  }
  // Wcześniejsza wykonana jednostka tego samego rodzaju, z dystansem i czasem. Tylko z planu: tam rodzaj nadał człowiek.
  async function podobna(d,j,odTygodnia){
    for(let t=odTygodnia;t<=4;t++){
      const plan=t===0?await d('plan-tygodnia'):await d('plan-wstecz',t)
      if(!plan)return null
      const k=plan.jednostki.filter(x=>x.typ===j.typ&&x.stan==='wykonany'&&x.data<j.data&&x.wykonano?.metry>0&&x.wykonano?.sekundy>0).sort((a,b)=>a.data<b.data?1:-1)[0]
      if(k)return k
    }
    return null
  }

  // Co się w treningu wydarzyło, w znacznikach dla osobowości. Tylko z liczb: plan, okrążenia, seria.
  const SPOKOJNE=/spokojn|regenerac|rozbiegan|wybiegan|dlugi|długi/i
  function sygnalyTreningu(w,{j,praca,seria,r,p}){
    if(praca.length<3)return
    const sr=tempoCzesci(praca),pierwszy=praca[0].tempo,ostatni=praca.at(-1).tempo
    // Spokojny bieg wyraźnie szybszy od zakresu z planu.
    const blok=(j.odcinki??[]).find(b=>b.tempo>0)
    if(!seria&&SPOKOJNE.test(j.typ)&&blok&&sr<blok.tempo*(1-PROGI_PRO.rowno))w.sygnal('za-szybko-spokojny',{plan:blok.tempo,bylo:sr})
    else if(pierwszy<sr*(1-PROGI_PRO.rowno)&&ostatni>sr*(1+PROGI_PRO.rowno)&&p&&(p.b-p.a)/p.a>=PROGI_PRO.polowy)w.sygnal('za-szybki-start',{pierwszy,ostatni})
    else if(p&&(p.b-p.a)/p.a<=-PROGI_PRO.polowy)w.sygnal('ujemny-split',{a:p.a,b:p.b})
    else if(seria&&seria.wCelu!=null&&seria.wCelu===seria.zTempem&&r!==null&&r<=PROGI_PRO.rowno)w.sygnal('seria-w-zakresie')
    else if(r!==null&&r<=PROGI_PRO.rowno)w.sygnal('rowno')
  }
  // „Jak mi dzisiaj poszło?”: trzy zdania o przebiegu, z liczbami. Pełny rozbiór daje analiza treningu.
  async function opowiedzTrening(d){
    const s=await sesja(d,d.kiedy?.dzien??null)
    if(!s?.j)return null
    const w=wynik(d.trener),{j,o}=s,lapy=o.wpisy.filter(x=>x.etap>0&&x.metry>0&&x.sekundy>0&&x.tempo>0).sort((a,b)=>a.etap-b.etap||a.raz-b.raz)
    const seria=[...o.serie].sort((a,b)=>b.zapisano-a.zapisano)[0]??null,praca=seria?lapy.filter(x=>x.etap===seria.etap):lapy
    if(praca.length<3)return null
    const sr=tempoCzesci(praca),r=rozrzut(praca.map(x=>x.tempo)),p=polowy(praca),pierwszy=praca[0].tempo,ostatni=praca.at(-1).tempo
    w.F(j.typ+' z '+j.data+(j.wykonano?.metry?': '+km(j.wykonano.metry)+(j.wykonano.sekundy?' w '+czas(j.wykonano.sekundy):''):'')+(j.metry&&j.wykonano?.metry?', czyli '+Math.round(j.wykonano.metry/j.metry*100)+'% planu.':'.'))
    const poczatek=pierwszy<sr*(1-PROGI_PRO.rowno)?'Początek mocny ('+tempo(pierwszy)+')':pierwszy>sr*(1+PROGI_PRO.polowy)?'Początek spokojny ('+tempo(pierwszy)+')':'Początek w tempie całości ('+tempo(pierwszy)+')'
    // Bieg, który z okrążenia na okrążenie tylko przyspiesza albo tylko zwalnia, nie „faluje”: ma kierunek.
    const coraz=znak=>praca.every((x,i)=>!i||znak*(x.tempo-praca[i-1].tempo)<=praca[i-1].tempo*.01)
    const srodek=r<=PROGI_PRO.rowno?(seria?'powtórzenia równe':'potem równo'):coraz(1)?'potem coraz szybciej':coraz(-1)?'potem coraz wolniej':'potem tempo falowało, od '+tempo(Math.min(...praca.map(x=>x.tempo)))+' do '+tempo(Math.max(...praca.map(x=>x.tempo)))
    const koniec=coraz(-1)&&r>PROGI_PRO.rowno?'aż do '+tempo(ostatni)+' na końcu':ostatni<sr*(1-PROGI_PRO.polowy)?'a na końcu jeszcze było z czego dołożyć ('+tempo(ostatni)+')':ostatni>sr*(1+PROGI_PRO.rowno)?'a końcówka już wolniejsza ('+tempo(ostatni)+')':'i tak do końca ('+tempo(ostatni)+')'
    // Bieg bez kierunku i bez wyraźnej różnicy połów: jedno zdanie o falowaniu, bez opowieści o początku i końcu.
    const bezObrazu=r>PROGI_PRO.rowno&&!coraz(1)&&!coraz(-1)&&p&&Math.abs(p.b-p.a)/p.a<PROGI_PRO.polowy
    w.F(bezObrazu?'Tempo falowało przez cały bieg, od '+tempo(Math.min(...praca.map(x=>x.tempo)))+' do '+tempo(Math.max(...praca.map(x=>x.tempo)))+', a obie połowy wyszły podobnie.':poczatek+', '+srodek+', '+koniec+'.')
    if(seria&&seria.wCelu!=null)w.F('W zadanym zakresie tempa: '+seria.wCelu+' z '+seria.zTempem+' powtórzeń.')
    sygnalyTreningu(w,{j,praca,seria,r,p})
    w.R('Chcesz szczegóły? Powiedz „przeanalizuj ten trening”, a rozbiorę go na części.')
    w.RT('Pełny rozbiór dostaniesz po „przeanalizuj jej trening”.')
    return w.koniec()
  }

  // 1. Jeden trening: założenia, równość tempa, połowy, rozkład czasu, tętno, powtórzenia, przerwy, podobny trening wcześniej, odczucie.
  async function analizaTreningu(d){
    const s=await sesja(d,d.kiedy?.dzien??null)
    if(!s)return null
    const w=wynik(d.trener)
    if(!s.j){
      w.F(d.kiedy?.dzien?'Z dnia '+d.kiedy.dzien+' nie widzę wykonanej jednostki z planu, która ma zapisane okrążenia.':'W ostatnich pięciu tygodniach nie widzę wykonanej jednostki z planu, która ma zapisane okrążenia.')
      w.B('Do analizy potrzebuję treningu z pliku z zegarka albo okrążeń wpisanych przy jednostce z planu.')
      w.R('Wczytaj plik z zegarka do jednostki z planu. Wtedy rozbiorę trening na części.')
      return w.koniec()
    }
    const {j,o}=s,lapy=o.wpisy.filter(x=>x.etap>0&&x.metry>0&&x.sekundy>0&&x.tempo>0).sort((a,b)=>a.etap-b.etap||a.raz-b.raz)
    const seria=[...o.serie].sort((a,b)=>b.zapisano-a.zapisano)[0]??null,praca=seria?lapy.filter(x=>x.etap===seria.etap):lapy
    // Założenia: dystans z planu i z wykonania, a przy serii liczba powtórzeń w zadanym zakresie tempa.
    w.F('Trening '+j.typ+' z '+j.data+(j.metry?': plan '+km(j.metry):'')+(j.wykonano?.metry?', wykonane '+km(j.wykonano.metry)+(j.metry?' ('+Math.round(j.wykonano.metry/j.metry*100)+'%)':''):'')
      +(j.wykonano?.sekundy?' w '+czas(j.wykonano.sekundy):'')+'.')
    if(seria)w.F('Główna część: '+ile(seria.zapisano,'powtórzenie','powtórzenia','powtórzeń')+', średnio '+tempo(seria.tempo)+(seria.wCelu!=null?', w zadanym zakresie tempa '+seria.wCelu+' z '+seria.zTempem:'')+'.')
    else if(o.bilans?.ile)w.F('Okrążeń z celem: '+o.bilans.ile+', zgodnych z planem: '+(o.bilans.zgodne??0)+'.')
    // Równość tempa w części głównej.
    const r=rozrzut(praca.map(x=>x.tempo))
    if(r!==null){
      const naj=praca.reduce((a,b)=>b.tempo<a.tempo?b:a),slab=praca.reduce((a,b)=>b.tempo>a.tempo?b:a)
      w.F('Rozrzut tempa '+(seria?'między powtórzeniami':'między okrążeniami')+': '+procent(r)+' (od '+tempo(naj.tempo)+' do '+tempo(slab.tempo)+').'+(r<=PROGI_PRO.rowno?seria?' To równa seria.':' To równy bieg.':''))
    }
    // Połowy: przy serii pierwsza i druga połowa powtórzeń, przy biegu ciągłym pierwsza i druga połowa czasu.
    const p=praca.length>=2?polowy(praca):null
    if(p){
      const roznica=(p.b-p.a)/p.a
      w.F((seria?'Pierwsza połowa powtórzeń':'Pierwsza połowa biegu')+': '+tempo(p.a)+', druga: '+tempo(p.b)+'.')
      if(roznica>=PROGI_PRO.polowy)w.H('Druga połowa była wolniejsza o '+procent(roznica)+'. Możliwe, że początek był za szybki albo zmęczenie narosło pod koniec. Z samego tempa tego nie rozstrzygnę.')
      else if(roznica<=-PROGI_PRO.polowy)w.H('Druga połowa była szybsza o '+procent(-roznica)+'. Tak wygląda bieg z zapasem na początku.')
    }
    // Rozkład czasu: praca, przerwy i reszta (rozgrzewka, schłodzenie). To podział z okrążeń, nie strefy tętna.
    if(seria){
      const pracaS=praca.reduce((a,x)=>a+x.sekundy,0),resztaS=lapy.filter(x=>x.etap!==seria.etap).reduce((a,x)=>a+x.sekundy,0),przerwy=o.bilans?.przerwy??0,razem=pracaS+resztaS+przerwy
      if(razem>0)w.F('Rozkład czasu: praca '+minut(pracaS)+' min ('+Math.round(pracaS/razem*100)+'%), przerwy '+minut(przerwy)+' min ('+Math.round(przerwy/razem*100)+'%), rozgrzewka i schłodzenie '
        +minut(resztaS)+' min ('+Math.round(resztaS/razem*100)+'%).')
      const przerw=o.wpisy.filter(x=>x.etap===-seria.etap&&x.sekundy>0)
      if(przerw.length)w.F('Przerwy między powtórzeniami: '+przerw.length+', średnio '+Math.round(srednia(przerw.map(x=>x.sekundy)))+' s.')
    }
    else if(o.bilans?.przerwy>0)w.F('Przerwy w biegu: razem '+minut(o.bilans.przerwy)+' min.')
    // Tętno i odczucie: tylko własna rozmowa zawodnika i tylko gdy serwer oddał te dane.
    if(d.trener)w.B('Tętno i odczucie zawodnika nie są częścią tej rozmowy. Zobaczysz je na jego ekranie treningu, jeśli dał Ci taki zakres.')
    else{
      const z=await d('odcinki-tetno',j.id),hr=new Map((z?.wpisy??[]).filter(x=>x.etap>0&&x.tetno>0).map(x=>[x.etap+':'+x.raz,x.tetno]))
      const zTetnem=praca.filter(x=>hr.has(x.etap+':'+x.raz))
      if(zTetnem.length>=4){
        w.zdrowie()
        const h=polowy(zTetnem),ta=srednia(h.pierwsza.map(x=>hr.get(x.etap+':'+x.raz))),tb=srednia(h.druga.map(x=>hr.get(x.etap+':'+x.raz))),dryf=(tb-ta)/ta,rownoTempo=Math.abs(h.b-h.a)/h.a<PROGI_PRO.polowy
        w.F('Tętno: pierwsza połowa średnio '+Math.round(ta)+', druga '+Math.round(tb)+' ('+(dryf>=0?'+':'')+procent(dryf)+').')
        if(dryf>=PROGI_PRO.dryf&&rownoTempo)w.H('Tętno rosło przy równym tempie. Możliwe wyjaśnienia to narastające zmęczenie, upał albo za mało płynów. Dane nie mówią, które z nich.')
        else if(dryf>=PROGI_PRO.dryf)w.H('Tętno rosło, ale tempo też się zmieniało, więc nie da się oddzielić jednego od drugiego.')
      }
      else w.B(z?'Za mało okrążeń z tętnem, żeby porównać połowy biegu (mam '+zTetnem.length+', potrzebuję 4).':'Nie mam tętna z tego treningu.')
      if(z?.odczucie&&ODCZUCIA[z.odczucie]){
        w.zdrowie()
        w.F('Twoje odczucie po treningu: '+ODCZUCIA[z.odczucie]+'.')
      }
      else w.B('Nie mam Twojego odczucia po tym treningu. Liczby mówią, co się stało, a odczucie, ile to kosztowało.')
    }
    w.B('One nie ma z tego treningu danych wysokości, więc nie rozdzielę podbiegów i zbiegów.')
    // Podobny trening wcześniej: ten sam rodzaj z planu, całe tempo i dystans.
    const wczesniej=await podobna(d,j,s.tydzien)
    if(wczesniej&&j.wykonano?.metry>0&&j.wykonano?.sekundy>0){
      const teraz=1000*j.wykonano.sekundy/j.wykonano.metry,wtedy=1000*wczesniej.wykonano.sekundy/wczesniej.wykonano.metry,roznica=Math.round(teraz-wtedy)
      w.F('Poprzedni trening tego rodzaju ('+wczesniej.data+'): '+km(wczesniej.wykonano.metry)+', całość średnio '+tempo(wtedy)+'. Teraz '+tempo(teraz)
        +(roznica===0?', tak samo.':', o '+Math.abs(roznica)+' s/km '+(roznica<0?'szybciej.':'wolniej.')))
    }
    else w.B('W ostatnich pięciu tygodniach nie ma wcześniejszego wykonanego treningu tego rodzaju, więc nie mam z czym porównać.')
    if(seria&&seria.wCelu!=null&&seria.wCelu<seria.zTempem)w.R('Na kolejnej takiej jednostce pilnuj zakresu tempa od pierwszego powtórzenia.')
    if(r!==null&&r>PROGI_PRO.rowno&&!seria)w.R('Następny bieg tego rodzaju spróbuj pobiec równiej: pierwsze kilometry w tempie, które utrzymasz do końca.')
    w.R('Jeżeli po tej analizie chcesz coś zmienić w planie, zrób to z trenerem albo poproś mnie o propozycję do zatwierdzenia.')
    w.RT('Decyzja o korekcie następnej jednostki należy do Ciebie. Mogę przygotować propozycję zmiany do zatwierdzenia.')
    sygnalyTreningu(w,{j,praca,seria,r,p})
    w.G('To jeden trening. O formie mówi dopiero kilka podobnych jednostek z rzędu.')
    w.G('Tempo pochodzi z okrążeń zegarka. Trasa, wiatr i sygnał GPS potrafią je zmienić o kilka sekund na kilometr.')
    if(w.maZdrowie())w.G(NIE_MEDYCZNE)
    return w.koniec()
  }

  // 2. Kilkanaście tygodni: objętość, regularność, obciążenie, forma, bloki, przerwa i powrót, start, historia rekordów.
  async function analizaDlugoterminowa(d,tekst){
    const a=await d('forma')
    if(!a)return null
    const w=wynik(d.trener),pelne=a.tygodnie.filter(t=>!t.trwa)
    if(pelne.length<4||!pelne.some(t=>t.treningi>0)){
      w.F('W dzienniku jest za mało pełnych tygodni z treningami, żeby mówić o trendzie.')
      w.B('Potrzebuję co najmniej czterech pełnych tygodni. Mam '+pelne.filter(t=>t.treningi>0).length+'.')
      return w.koniec()
    }
    const kmT=t=>t.metry/1000,sr=l=>l.length?srednia(l):0,opis=l=>l.map(t=>Math.round(kmT(t))).join(', ')
    // Objętość: bloki po cztery tygodnie, od najstarszego. To zastępuje widok miesięczny bez udawania granic miesiąca.
    const bloki=[]
    for(let i=pelne.length;i>0;i-=4)bloki.unshift(pelne.slice(Math.max(0,i-4),i))
    w.F('Objętość w kolejnych okresach po cztery tygodnie (średnio na tydzień): '+bloki.map(b=>lp(sr(b.map(kmT)).toFixed(1))+' km').join(', ')+'. Ostatni okres kończy się '+pelne.at(-1).do+'.')
    const ostatnie=pelne.slice(-4),wczesniejsze=pelne.slice(-8,-4)
    if(wczesniejsze.length===4){
      const x=sr(ostatnie.map(kmT)),y=sr(wczesniejsze.map(kmT))
      if(y>0)w.F('Ostatnie cztery tygodnie wobec czterech wcześniejszych: '+(x>=y?'+':'')+Math.round((x-y)/y*100)+'% kilometrów.')
      const px=sr(ostatnie.map(t=>t.punkty)),py=sr(wczesniejsze.map(t=>t.punkty))
      if(py>0)w.F('Obciążenie tygodnia (punkty One): średnio '+Math.round(px)+', wcześniej '+Math.round(py)+' ('+(px>=py?'+':'')+Math.round((px-py)/py*100)+'%).')
    }
    // Regularność: tygodnie z treningiem i dni z treningiem w tygodniu.
    const aktywne=pelne.filter(t=>t.treningi>0)
    w.F('Regularność: '+aktywne.length+' z '+pelne.length+' pełnych tygodni z treningiem, średnio '+lp(sr(aktywne.map(t=>t.dni)).toFixed(1))+' dnia treningowego w takim tygodniu.')
    // Forma: liczby One, bez przeliczania.
    if(a.forma?.dzis){
      const f=a.forma.dzis,dawniej=a.forma.dawniej?.[0]
      w.F('Forma według One: CTL '+lp(f.ctl)+', ATL '+lp(f.atl)+', TSB '+lp(f.tsb)+(dawniej?'. '+dawniej.dzien+' było: CTL '+lp(dawniej.ctl)+', TSB '+lp(dawniej.tsb):'')+'.')
    }
    else{
      const brak=formaOpis(a.forma??{},d.trener)
      if(brak)w.B(brak)
    }
    // Blok budowania albo schodzenia: co najmniej trzy kolejne tygodnie zmiany w tę samą stronę, licząc od końca.
    let seria=1
    const kierunek=Math.sign(kmT(pelne.at(-1))-kmT(pelne.at(-2)))
    // Blok nie sięga przez pusty tydzień: pierwszy tydzień po przerwie to powrót, nie budowanie od zera.
    while(kierunek!==0&&seria<pelne.length-1&&pelne.at(-seria-2).treningi>0&&Math.sign(kmT(pelne.at(-seria-1))-kmT(pelne.at(-seria-2)))===kierunek)seria++
    if(kierunek!==0&&seria>=2){
      const blok=pelne.slice(-seria-1),przyrost=(kmT(blok.at(-1))/Math.max(kmT(blok[0]),1))**(1/seria)-1
      if(kierunek>0&&przyrost<=PROGI_PRO.wzrost)w.sygnal('blok-budowania')
      w.F((kierunek>0?'Blok budowania':'Schodzenie z objętości')+': '+ile(seria+1,'tydzień','tygodnie','tygodni')+' z rzędu ('+opis(blok)+' km).')
      if(kierunek>0&&przyrost>PROGI_PRO.wzrost)w.H('Kilometry rosły średnio o '+Math.round(przyrost*100)+'% na tydzień. Przy takim tempie przyrostu łatwo o przeciążenie; dane nie mówią, czy do niego doszło.')
    }
    // Przerwa i powrót: dwa albo więcej pustych tygodni, po których znów są treningi.
    const pusty=t=>t.treningi===0
    let koniecPrzerwy=-1
    for(let i=pelne.length-1;i>=2;i--)if(!pusty(pelne[i])&&pusty(pelne[i-1])&&pusty(pelne[i-2])){koniecPrzerwy=i;break}
    if(koniecPrzerwy>0){
      let poczatek=koniecPrzerwy-1
      while(poczatek>0&&pusty(pelne[poczatek-1]))poczatek--
      const przed=pelne.slice(Math.max(0,poczatek-4),poczatek).filter(t=>!pusty(t)),po=pelne.slice(koniecPrzerwy)
      w.sygnal('powrot-po-przerwie')
      w.F('Przerwa: '+ile(koniecPrzerwy-poczatek,'tydzień','tygodnie','tygodni')+' bez treningu, do '+pelne[koniecPrzerwy-1].do+'. Po powrocie: '+opis(po)+' km w kolejnych tygodniach'
        +(przed.length?', a przed przerwą średnio '+lp(sr(przed.map(kmT)).toFixed(1))+' km.':'.'))
      if(przed.length&&po.length&&kmT(po[0])>sr(przed.map(kmT))*.8)w.H('Pierwszy tydzień po przerwie miał prawie tyle kilometrów, co tygodnie przed nią. Powrót od razu na dawną objętość bywa za szybki; to obserwacja z liczb, nie ocena zdrowia.')
    }
    for(const s of a.sygnaly??[])if(s.rodzaj==='mało zróżnicowany tydzień')w.H('One oznaczył ostatni tydzień jako mało zróżnicowany (monotonia '+lp(s.monotonia)+'). Podobne dni dzień po dniu męczą bardziej niż ta sama praca rozłożona nierówno.')
    // Start: ile tygodni zostało i jak wyglądają ostatnie tygodnie.
    const st=await d('starty'),start=(st?.starty??[]).filter(x=>x.dzien>=st.dzis).sort((x,y)=>x.dzien<y.dzien?-1:1)[0]
    if(start){
      const dni=Math.round((Date.parse(start.dzien)-Date.parse(st.dzis))/86400000)
      w.F('Najbliższy start: '+start.nazwa+', '+start.dzien+', '+km(start.metry)+'. Zostało '+ile(dni,'dzień','dni','dni')+'.')
      if(dni<=14&&kierunek>0&&seria>=2)w.H('Do startu mniej niż dwa tygodnie, a objętość nadal rośnie. Zwykle w tym czasie się ją zmniejsza; czy tak ma być, wie trener.')
    }
    else w.B('Nie ma zapisanego startu, więc nie odniosę tych tygodni do przygotowań.')
    // Historia rekordów: ostatni wynik na tle poprzedniego, na każdym dystansie, na którym są co najmniej dwa.
    const h=await d('rekordy-historia')
    // One podaje wyniki od najlepszego. Poprzedni najlepszy to najlepszy spośród starszych od rekordu.
    let historii=0
    for(const x of h?.rekordy??[]){
      const nowy=x.wyniki[0],stary=nowy?x.wyniki.slice(1).filter(v=>v.dzien<nowy.dzien)[0]:null
      if(nowy&&stary&&++historii)w.F('Rekord '+x.dystans+': '+czas(nowy.czas)+' ('+nowy.dzien+'). Poprzedni najlepszy wynik: '+czas(stary.czas)+' ('+stary.dzien+'), poprawa o '+czas(stary.czas-nowy.czas)+'.')
    }
    if(h&&!historii)w.B('Na żadnym dystansie nie ma rekordu z wcześniejszym wynikiem do porównania, więc nie pokażę historii rekordów.')
    w.B('Trendu tempa i tętna na spokojnych biegach One jeszcze nie liczy. Bez niego nie powiem, czy to samo tempo kosztuje dziś mniej.')
    w.R('Pokaż to zestawienie trenerowi przy planowaniu następnego okresu.')
    w.RT('Mogę zestawić to z realizacją planu albo przygotować propozycję kolejnego tygodnia do Twojej oceny.')
    w.G('To obraz z '+pelne.length+' pełnych tygodni dziennika. Treningu, którego nie ma w dzienniku, tu nie widać.')
    w.G('Wzrost kilometrów i zmiana formy występują obok siebie. Z tych danych nie wynika, że jedno powoduje drugie.')
    return w.koniec()
  }

  // 3. Regeneracja na tle obciążenia. Punktem odniesienia są własne wcześniejsze pomiary osoby. Tylko własna rozmowa zawodnika.
  async function regeneracjaObciazenie(d){
    const r=await d('regeneracja'),w=wynik(d.trener)
    if(!r){
      w.B('Nie mam danych o śnie, HRV ani tętnie spoczynkowym. One przyjmuje je dopiero po Twojej osobnej zgodzie na ten rodzaj danych.')
      w.G('Bez tych pomiarów mogę mówić tylko o obciążeniu, nie o regeneracji.')
      return w.koniec()
    }
    const zmiany={}
    for(const [n,nazwa,f] of [['sen','Sen',godz],['hrv','HRV',x=>String(Math.round(x))],['tetno','Tętno spoczynkowe',x=>String(Math.round(x))]]){
      const t=r.trendy[n]
      if(t.tydzien.pomiarow>0||t.wczesniej.pomiarow>0)w.zdrowie()
      if(t.tydzien.srednia==null){w.B(nazwa+': za mało pomiarów z ostatnich 7 dni (mam '+(t.tydzien.pomiarow??0)+', potrzebuję '+PROGI_PRO.pomiary+').');continue}
      if(t.wczesniej.srednia==null){w.F(nazwa+': średnio '+f(t.tydzien.srednia)+' z ostatnich 7 dni.');w.B(nazwa+': nie mam Twoich wcześniejszych pomiarów, więc nie wiem, czy to dla Ciebie dużo, czy mało.');continue}
      zmiany[n]=t.tydzien.srednia-t.wczesniej.srednia
      w.F(nazwa+': średnio '+f(t.tydzien.srednia)+' z ostatnich 7 dni, Twoja wcześniejsza średnia to '+f(t.wczesniej.srednia)+'.')
    }
    // Obciążenie: ostatni pełny tydzień wobec własnej średniej z czterech wcześniejszych.
    const a=await d('forma'),pelne=(a?.tygodnie??[]).filter(t=>!t.trwa),ostatni=pelne.at(-1),tlo=pelne.slice(-5,-1).filter(t=>t.treningi>0)
    let wzrost=null
    if(ostatni&&tlo.length>=2){
      const sr=srednia(tlo.map(t=>t.punkty))
      wzrost=sr>0?(ostatni.punkty-sr)/sr:null
      if(wzrost!==null)w.F('Obciążenie ostatniego pełnego tygodnia (do '+ostatni.do+'): '+Math.round(ostatni.punkty)+' punktów One, Twoja średnia z wcześniejszych tygodni to '+Math.round(sr)+' ('+(wzrost>=0?'+':'')+Math.round(wzrost*100)+'%).')
    }
    else w.B('Mam za mało pełnych tygodni w dzienniku, żeby odnieść regenerację do obciążenia.')
    const gorzej=[zmiany.hrv!==undefined&&-zmiany.hrv/(r.trendy.hrv.wczesniej.srednia||1)>=PROGI_PRO.hrv&&'niższe HRV',zmiany.tetno>=PROGI_PRO.tetno&&'wyższe tętno spoczynkowe',zmiany.sen<=-PROGI_PRO.sen&&'krótszy sen'].filter(Boolean)
    if(wzrost!==null&&wzrost>=PROGI_PRO.obciazenie&&gorzej.length)w.H('Obciążenie wzrosło, a jednocześnie widzę: '+gorzej.join(', ')+'. To się zdarzyło w tym samym czasie. Dane nie mówią, że jedno wynika z drugiego: na te pomiary wpływa też praca, stres, podróż i pora pomiaru.')
    else if(gorzej.length)w.H('Wobec Twoich wcześniejszych pomiarów widzę: '+gorzej.join(', ')+'. Obciążenie treningowe nie wzrosło wyraźnie, więc przyczyny trzeba szukać także poza treningiem.')
    else if(Object.keys(zmiany).length)w.H('Pomiary są blisko Twoich wcześniejszych średnich. W liczbach nie widać sygnału, że regeneracja nie nadąża za treningiem.')
    w.B('Nie mam Twojego samopoczucia ani oceny zmęczenia z ostatnich dni. To one mówią najwięcej o tym, jak znosisz trening.')
    if(gorzej.length)w.R('Powiedz o tym trenerowi przed następną mocną jednostką. Jeżeli źle się czujesz, decyzja o treningu należy do Ciebie i lekarza, nie do liczb.')
    else w.R('Zapisuj pomiary dalej, najlepiej o tej samej porze. Im dłuższa własna historia, tym więcej znaczy każda zmiana.')
    w.G('Porównuję Cię z Twoimi wcześniejszymi pomiarami, nie z normami. Siedem dni to krótki okres i jedna zarwana noc potrafi zmienić średnią.')
    w.G(NIE_MEDYCZNE)
    return w.koniec()
  }
  return {analizaTreningu,analizaDlugoterminowa,regeneracjaObciazenie,opowiedzTrening}
}
