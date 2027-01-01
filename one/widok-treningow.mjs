import {zapytaj} from './pytanie.mjs'
import {panelBiegu,trzymanyPrzebieg} from './sport-science/panel-biegu.mjs'
import {km,opisOdcinka} from './wartosci-treningu.mjs'
import {share} from './design3/share.mjs'
import {filtrStrony} from './signature.mjs'
import {formularzOceny,odczucia} from './odczucia.mjs'
import {rozwinPomiar} from './widok-pomiaru.mjs'
import {AKTYWNOSCI,BIEGI,GRUPY,tempoBiegu} from './rodzaje.mjs'
import {wpisReczny} from './wpis-biegu.mjs'
import {szczegolyTreningu,szablony,wstawSzablon} from './widok-teczki.mjs'
import {komentarzeFragmentow} from './widok-przebiegu.mjs'
import {csv,pobierz,NAGLOWKI,wierszeTreningow} from './eksport.mjs'

const ZRODLA={fit:'plik FIT',gpx:'GPX · szacunek',telefon:'telefon',reczny:'wpis ręczny',biegamy:'BiegaMy.run',aktywnosc:'wpis ręczny'}
const klucz=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
const kiedy=ms=>new Date(ms).toLocaleString('pl-PL',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Warsaw'})
const dzienPelny=d=>new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
const dzienMiesiaca=d=>d.slice(8)+'.'+d.slice(5,7)
const dwa=n=>String(n).padStart(2,'0')
const czas=s=>s>=3600?Math.floor(s/3600)+':'+dwa(Math.floor(s%3600/60))+':'+dwa(s%60):Math.floor(s/60)+':'+dwa(s%60)
const oddech=(w,brak)=>w.feel?odczucia[w.feel]:brak

// Jeden wiersz tekstu, w którym liczby są duże. Kropki zostają w treści dla czytnika ekranu i kopiowania, a znikają z widoku.
function wiersz(p,czesci,{el}){
  const w=el(p,'p','','sig-wynik')
  czesci.filter(Boolean).forEach((c,i)=>{
    if(i)el(w,'i',' · ')
    Array.isArray(c)?el(w,'strong',c[0]).dataset.miara=c[1]:el(w,'span',c)
  })
}
const tempo=w=>w.grupa==='bieg'&&w.metry>=100?czas(Math.round(tempoBiegu(w)))+'/km':''
// Dziennik zawodnika: każdy trening z odczuciami i rozmową. Trener (cel) widzi to samo bez tego, czego zawodnik mu nie pokazał.
export async function widokTreningow(cel,{root,el,przycisk,lista,api,idz,pozycja={},powrot}){
  const zakres=cel?{cel}:{},narzedzia={el,lista,przycisk,api}
  const wstep=el(root,'p',cel?'Treningi z okresu bieżącej zgody. Odczucia widzisz tylko pod tymi, które zawodnik Ci pokazał.':
    'Bieganie, rower, siła i pozostałe treningi. Pod każdym możesz zapisać, jak poszło, i pokazać to trenerowi.')
  const beta=document.documentElement.hasAttribute('data-beta')
  // Trener ogląda plik podopiecznego bez zapisu. Zawodnik ma jedno wejście dla pliku, na samej górze dziennika.
  if(beta&&cel){
    const d=el(root,'details','','reczny')
    d.dataset.blok='analiza-pliku'
    el(d,'summary','Analiza treningu z pliku FIT, GPX lub TCX')
    d.ontoggle=()=>{if(d.open&&d.children.length===1)przycisk.wykonaj(async()=>(await import('./widok-przebiegu.mjs')).widokPrzebiegu(cel,{root:d,el,przycisk,lista,api}))}
  }
  const skroty=el(root,'div'),spis=el(root,'div','','treningi'),stopka=el(root,'div','','wiersz')
  if(root.pf&&!cel){
    const d=el(root,'details','','pf-more')
    el(d,'summary','Filtry, import i wpisy ręczne')
    d.append(wstep,...root.querySelectorAll('[data-blok=analiza-pliku]'),skroty)
    spis.before(d)
  }
  let zdrowie,wglad,czekaja,bezOdczuc=false,teczka={szczegoly:[],sprzety:[],odpowiedzi:[],czesci:[],fragmenty:[]},naEkranie=[]
  const slady=new Set()
  if(!cel&&beta){
    const celPliku=el(root,'div')
    root.insertBefore(celPliku,root.firstChild)
    const {samodzielnyGpx}=await import('./widok-fit.mjs')
    let zapis=false
    try{zapis=(await api('prawoImportu')).zapis}catch{}
    samodzielnyGpx(celPliku,{api,el,przycisk,lista,zapis,poZapisie:()=>strona(0),karta:poZapisieZPliku})
  }
  const wczytajTeczke=async()=>{
    if(!beta)return
    const [s,g,o,c,f]=await Promise.all([api('teczka',{...zakres,rodzaj:'szczegoly'}),api('teczka',{...zakres,rodzaj:'sprzet'}),cel?api('teczka',{rodzaj:'odpowiedz'}):null,api('teczka',{...zakres,rodzaj:'czesc'}),api('teczka',{...zakres,rodzaj:'fragment'})])
    teczka={szczegoly:s.wpisy,sprzety:g.wpisy,odpowiedzi:o?.wpisy??[],czesci:c.wpisy,fragmenty:f.wpisy}
  }
  function pokazCzekajace(lista){
    if(!cel||!lista)return
    czekaja.replaceChildren()
    if(lista.length)el(czekaja,'p','Czekają na Twoją odpowiedź · '+lista.length+' · '+lista.slice(0,5).map(w=>dzienMiesiaca(w.dzien)).join(', ')+(lista.length>5?' i wcześniejsze':''),'uwaga')
  }
  // Dziennik zmienił się w innej karcie albo wpis już wycofano: pokazujemy stan z serwera i mówimy o tym.
  const zmien=async(typ,q,co)=>{
    try{await api(typ,q)}catch(e){
      if(!['404','409'].includes(e.message))throw e
      await strona(0)
      return 'Dziennik w międzyczasie się zmienił. Sprawdź go i spróbuj ponownie.'
    }
    await strona(0)
    return co
  }
  function formularzAktywnosci(rodzic,tytul,w){
    const d=el(rodzic,'details','','reczny')
    if(!w)d.dataset.wpis='inny'
    el(d,'summary',tytul)
    const r=el(d,'div','','wiersz'),rodzaj=lista(r,'Rodzaj treningu',Object.keys(AKTYWNOSCI).map(x=>[x,x]),w?.rodzaj??'Trening siłowy')
    const pole=(opis,typ,atrybuty)=>Object.assign(el(el(r,'label',opis),'input'),{type:typ,...atrybuty})
    const dzis=root.pf?.dzis?.()??new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
    const dzien=pole('Dzień','date',{required:true,min:'2000-01-01',max:dzis,value:w?.dzien??dzis})
    const minuty=pole('Czas trwania (minuty)','number',{required:true,min:1,max:2880,step:1,value:w?Math.max(1,Math.round(w.czas/60)):''})
    minuty.dataset.pole='minuty'
    const dystans=pole('Dystans (km, opcjonalnie)','number',{min:.001,max:1000,step:.001,value:w?.metry?w.metry/1000:''})
    const zDystansem=()=>{dystans.parentElement.hidden=!AKTYWNOSCI[rodzaj.value].metry}
    let zeSkanu=false
    const skaner=globalThis.document?.querySelector?.('meta[name=one-ocr-lab]')?.content
    if(!w&&skaner){
      const skan=el(d,'div','','one-skan')
      d.insertBefore(skan,r)
      import(skaner).then(({panel})=>panel(skan,async wynik=>{
        if((minuty.value||dystans.value)&&!await zapytaj('Zastąpić wprowadzone dane?'))return false
        zeSkanu=true
        rodzaj.value=wynik.sport
        zDystansem()
        dzien.value=wynik.dzien
        minuty.value=wynik.czas/60
        dystans.value=wynik.km??''
        minuty.dispatchEvent(new Event('input',{bubbles:true}))
        return true
      },true)).catch(()=>{skan.textContent='Skaner niedostępny.'})
    }
    const podglad=el(d,'output','','u-wysilek')
    const opis=()=>[rodzaj.value,minuty.value+' min',!dystans.parentElement.hidden&&dystans.value?km(Math.round(dystans.valueAsNumber*1000)):''].filter(Boolean).join(' · ')
    const odswiezPodglad=()=>{
      podglad.textContent=minuty.value&&minuty.validity.valid&&(dystans.parentElement.hidden||dystans.validity.valid)?opis():''
    }
    r.addEventListener('input',odswiezPodglad)
    rodzaj.onchange=()=>{zDystansem();odswiezPodglad()}
    zDystansem()
    // Numer powstaje raz na formularz, więc drugie kliknięcie po utracie sieci nie zapisze treningu drugi raz.
    const id=w?.id??klucz()
    async function potwierdzSkan(q){
      // Kontrola pomocnicza. Przy ponowieniu tej samej operacji o wyniku rozstrzyga też id formularza.
      let od=0
      do{
        const strona=await api('treningi',{od})
        const podobny=[...strona.wpisy,...(strona.propozycje??[])].find(x=>
          x.id!==id&&x.dzien===q.dzien&&x.rodzaj===q.rodzaj&&Math.abs(x.czas-q.minuty*60)<=60)
        if(podobny){
          if(!await zapytaj('Jest podobny trening lub propozycja z zegarka. Czy to osobna aktywność?'))return 'Przerwano zapis. Sprawdź dziennik.'
          break
        }
        od=strona.dalej
      }while(od!==undefined)
      if(!d.isConnected||q.dzien!==dzien.value||q.rodzaj!==rodzaj.value||q.minuty!==minuty.valueAsNumber||
        q.metry!==(dystans.parentElement.hidden||!dystans.value?null:Math.round(dystans.valueAsNumber*1000)))return 'Wpis się zmienił. Sprawdź go jeszcze raz.'
      return zmien('zapiszAktywnosc',q,'Trening zapisany.')
    }
    przycisk(d,w?'Zapisz poprawkę':'Zapisz trening',async()=>{
      const m=dystans.parentElement.hidden||dystans.value===''?null:Math.round(dystans.valueAsNumber*1000)
      if(![dzien,minuty,...(m===null?[]:[dystans])].every(x=>x.reportValidity()))return 'Uzupełnij dane treningu.'
      const q={id,wersja:w?.rewizja??0,rodzaj:rodzaj.value,dzien:dzien.value,minuty:minuty.valueAsNumber,metry:m}
      const wysilek=opis()
      const komunikat=zeSkanu?await potwierdzSkan(q):await zmien('zapiszAktywnosc',q,w?'Poprawka zapisana.':'Trening zapisany.')
      if(komunikat!=='Trening zapisany.'||!root.pf||w||!root.isConnected)return komunikat
      root.querySelector('.u-zapis')?.remove()
      const wynik=el(root,'section','','pf-wynik zapis u-zapis')
      root.prepend(wynik)
      el(wynik,'h2',wysilek)
      el(wynik,'p','Trening zapisany.')
      const akcje=el(wynik,'div','','pf-links')
      const krok=(opis,fn)=>{const b=el(akcje,'button',opis);b.type='button';b.onclick=fn}
      krok('Zobacz dzień',()=>root.pf.idz('Dzisiaj'))
      krok('Historia treningów',()=>{wynik.remove();spis.tabIndex=-1;spis.focus();spis.scrollIntoView({block:'start'})})
      krok('Dodaj aktywność',()=>root.pf.dodaj())
      root.pf.fokus=wynik
    },'glowny')
  }
  function rodzajBiegu(blok,w){
    const d=el(blok,'details')
    el(d,'summary',w.rodzaj?'Zmień rodzaj biegu':'Oznacz rodzaj biegu')
    const wybor=lista(d,'Rodzaj biegu',BIEGI.map(x=>[x,x]),BIEGI.includes(w.rodzaj)?w.rodzaj:BIEGI[0])
    przycisk(d,'Zapisz rodzaj',async()=>{
      if(wybor.value===w.rodzaj&&w.skad==='zawodnik')return 'Rodzaj bez zmian.'
      return zmien('rodzajBiegu',{dostawca:w.dostawca,id:w.id,rodzaj:wybor.value,wersja:w.rewizja},'Rodzaj biegu zapisany.')
    })
  }
  function podsumowanie(t){
    const s=el(skroty,'section','','uwaga')
    el(s,'b','Ten tydzień · od '+dzienMiesiaca(t.od))
    for(const [g,nazwa] of Object.entries(GRUPY)){
      const x=t.grupy[g]
      if(x.ile)wiersz(s,[nazwa,[String(x.ile),'treningi'],x.metry?[km(x.metry),'dystans']:null,[czas(x.czas),'czas']],{el})
    }
    if(!Object.values(t.grupy).some(x=>x.ile))el(s,'p','W tym tygodniu nie zapisano jeszcze treningu.')
    if(t.bezRodzaju)el(s,'p','Biegi bez oznaczonego rodzaju · '+t.bezRodzaju)
    el(s,'p','Do kilometrów biegowych liczą się tylko biegi. Formę i obciążenie znajdziesz w „Forma i analiza”.','sub')
  }
  function zZegarka(lista){
    const d=el(skroty,'details','','zapis')
    el(d,'summary','Poza dziennikiem · '+lista.length)
    el(d,'p','Treningi inne niż bieg z zegarka albo z BiegaMy.run. Do dziennika trafią dopiero, gdy je dodasz. Trener ich do tego czasu nie widzi.')
    for(const w of lista.slice(0,20)){
      const r=el(d,'div','','linia')
      el(r,'b',dzienPelny(w.dzien)+' · '+w.rodzaj)
      el(r,'span',[w.metry&&AKTYWNOSCI[w.rodzaj].metry?km(w.metry):'',czas(w.czas),w.dawna?'z BiegaMy.run':'z zegarka',w.podobna?'masz już podobny wpis tego dnia':''].filter(Boolean).join(' · '))
      const id=klucz()
      przycisk(r,'Dodaj do dziennika',()=>zmien('przyjmijZZegarka',{id,zegarek:w.id},'Trening dodany do dziennika.'))
    }
    if(lista.length>20)el(d,'p','Starszych · '+(lista.length-20)+'. Pokażą się, gdy dodasz te powyżej.')
  }
  function tekst(pole,t){el(pole,'p',t).style.overflowWrap='anywhere'}
  function rozmowaTrenera(blok,w,odswiez){
    if(!w.ocena)return bezOdczuc?null:el(blok,'p','Zawodnik nie pokazał Ci odczuć po tym treningu.','sub')
    el(blok,'b','Samopoczucie · '+oddech(w.ocena,'bez oceny'))
    if(w.ocena.comment)tekst(blok,w.ocena.comment)
    for(const o of w.odpowiedzi)tekst(blok,(o.aktualna?'Twoja odpowiedź · ':'Twoja odpowiedź do wcześniejszego wpisu · ')+kiedy(o.czas)+' · '+o.tekst)
    if(!w.znacznik)return
    const pole=el(el(blok,'label','Odpowiedz zawodnikowi'),'textarea')
    pole.maxLength=500
    pole.rows=2
    wstawSzablon(pole,teczka.odpowiedzi,{el,lista})
    el(blok,'p','Jedna odpowiedź do tego wpisu. Zawodnik zobaczy ją pod treningiem i dostanie znak w Moim dniu.','sub')
    przycisk(blok,'Wyślij odpowiedź',async()=>{
      const t=pole.value.trim()
      if(!t)return 'Wpisz odpowiedź dla zawodnika.'
      try{await api('odpowiedzTreningu',{cel,dostawca:w.dostawca,id:w.id,znacznik:w.znacznik,tekst:t})}
      catch(e){
        if(e.message!=='409')throw e
        await odswiez()
        return 'Zawodnik zmienił wpis. Przeczytaj go i odpowiedz jeszcze raz.'
      }
      await odswiez()
      return 'Odpowiedź zapisana.'
    },'glowny')
  }

  // Dwa zapisy jednego treningu. Łączy je zawodnik, oba zostają w dzienniku, a kilometry nie liczą się podwójnie.
  function polacz(blok,w){
    const id=x=>x.dostawca+'/'+x.id,moj=teczka.czesci.find(c=>c.id===id(w)),moje=teczka.czesci.filter(c=>c.do===id(w))
    if(moj)el(blok,'p','To część innego treningu z tego dnia.','sub').dataset.czesc=''
    if(moje.length)el(blok,'p','Ten trening składa się z '+(moje.length+1)+' wpisów. Plan widzi ich sumę.','sub').dataset.zlozony=''
    if(cel)return
    if(moj)return przycisk(blok,'Rozłącz',()=>zmien('zapiszTeczke',{rodzaj:'czesc',id:moj.id,wersja:moj.wersja,dane:null},'Wpisy są znowu osobno.'))
    const inne=naEkranie.filter(x=>x!==w&&id(x)!==id(w)&&x.dzien===w.dzien&&x.grupa===w.grupa&&(w.grupa==='bieg'||x.rodzaj===w.rodzaj)&&!teczka.czesci.some(c=>c.id===id(x)))
    if(!inne.length||moje.length)return
    const d=el(blok,'details','','reczny')
    el(d,'summary','To część innego treningu')
    const wybor=lista(d,'Główny wpis',inne.map(x=>[id(x),[x.metry?km(x.metry):'',czas(x.czas),ZRODLA[x.dostawca]??'zegarek'].filter(Boolean).join(' · ')]))
    przycisk(d,'Połącz wpisy',()=>zmien('zapiszTeczke',{rodzaj:'czesc',id:id(w),wersja:0,dane:{do:wybor.value}},'Połączono. W planie liczą się razem.'))
  }
  function karta(blok,w){
    blok.replaceChildren()
    blok.dataset.trening=w.dostawca+'/'+w.id
    const dzien=dzienPelny(w.dzien)
    el(blok,'h2',dzien+(w.nazwa?' · '+w.nazwa:''))
    for(const o of w.odcinkiReczne??[])el(blok,"p",opisOdcinka(o))
    blok.dataset.grupa=w.grupa
    wiersz(blok,[w.grupa==='bieg'?'Bieg · '+(w.rodzaj?w.rodzaj+(w.skad==='plan'?' (z planu)':''):'rodzaj nieoznaczony'):w.rodzaj,w.metry?[km(w.metry),'dystans']:null,[czas(w.czas),'czas'],w.grupa==='bieg'&&w.ruch>0&&w.ruch!==w.czas?'w ruchu '+czas(w.ruch):null,
      w.zegarek?'zegarek':w.dawny?'BiegaMy.run':w.zrodloImportu==='ocr'?'OCR':w.zrodloImportu==='tcx'?'TCX · szacunek':w.zrodloImportu==='fit'?'plik FIT':ZRODLA[w.dostawca]??'zegarek',tempo(w)?[tempo(w),'tempo']:null],{el})
    if(w.tylkoMoj)el(blok,'p','Widzisz to tylko Ty. Ten trening jest sprzed zgody, którą ma teraz trener, więc on go nie dostał.','sub')
    if(w.sprzedZgody)el(blok,'p','Trener widzi ten trening. Jest sprzed Twojej obecnej zgody, ale zapisał się po niej.','sub')
    if(w.doWyjasnienia){
      const pytanie=el(blok,'div')
      pytanie.dataset.watpliwy=''
      el(pytanie,'p',(w.doWyjasnienia==='telefon'?'Przez dużą część biegu telefon nie miał dobrego sygnału GPS, więc dystans jest mniej pewny.':'Ślad GPS i licznik zegarka się nie zgadzały.')+' Bieg liczy się w dzienniku, ale '+(w.czekaOdznaka?'rekord, nowa odznaka i wkład do akcji czekają':'sam nie ustanawia rekordu')+', dopóki '+(cel?'zawodnik nie potwierdzi dystansu.':'nie potwierdzisz dystansu.'),'sub')
      // Potwierdza tylko osoba, która biegła. Liczby zostają te same, zmienia się tylko to, że dystans jest pewny.
      if(!cel)przycisk(pytanie,'Dystans '+km(w.metry)+' się zgadza',async()=>zmien('koryguj',{operacja:'potwierdz',dostawca:w.dostawca,id:w.id,wersja:(await api('porownaj')).wersja},'Dystans potwierdzony. Ten bieg może ustanowić rekord.'))
    }
    if(w.wPlikuCm)el(blok,'p','W pliku zegarka były dwa dystanse. Zapisany jest ten, który wybrano, drugi to '+km(w.wPlikuCm/100)+'.','sub')
    // Najpierw to, co o treningu mówią ludzie: odczucie i odpowiedź trenera. Poprawki i dodatki stoją niżej, w jednym rzędzie.
    const odswiez=()=>jeden(blok,w),uzupelnij=gdzie=>{szczegolyTreningu(gdzie,w,teczka,narzedzia,odswiez,cel);polacz(gdzie,w)}
    if(beta)komentarzeFragmentow(blok,w,teczka.fragmenty,narzedzia,odswiez,cel)
    if(beta&&cel)uzupelnij(blok)
    if(w.odcinki){
      el(blok,'p','Ten bieg jest przypisany do planu z odcinkami. Odczucia i odpowiedź są przy odcinkach.','sub')
      rozwinPomiar(blok,w.odcinki,cel,false,narzedzia)
    }else (cel?rozmowaTrenera:rozmowaZawodnika)(blok,w,odswiez,{...narzedzia,odpisz:!cel&&beta&&idz?b=>{
      pozycja.wybrany=b.dataset.trening
      return idz('Wiadomości')
    }:null},zdrowie,wglad)
    if(cel)return
    // Poprawka tam, gdzie widać liczbę. Bieg przypisany do odcinków planu poprawia się przy odcinkach.
    if(beta&&w.grupa==='bieg'&&w.dostawca!=='fit'){
      const d=el(blok,'details','','reczny')
      d.dataset.poprawDystans=''
      el(d,'summary','Popraw dystans')
      const p=el(el(d,'label','Dystans biegu (km)'),'input')
      // Zwykłe pole z przecinkiem: pole liczbowe w przeglądarce ustawionej po angielsku pokazuje kropkę i nie przyjmuje przecinka.
      Object.assign(p,{type:'text',required:true,autocomplete:'off',inputMode:'decimal',value:w.metry?String(w.metry/1000).replace('.',','):''})
      przycisk(d,'Zapisz dystans',async()=>{
        const t=p.value.trim().replace(',','.'),metry=/^\d{1,4}(\.\d{1,3})?$/.test(t)?Math.round(t*1000):0
        if(metry<1||metry>1e6){p.focus();return 'Podaj dystans w kilometrach, na przykład 10,2.'}
        if(metry===w.metry)return 'Dystans bez zmian.'
        await api('koryguj',{operacja:'dystans',dostawca:w.dostawca,id:w.id,wersja:(await api('porownaj')).wersja,metry})
        await strona(pozycja.strona??0)
        return 'Dystans poprawiony na '+km(metry)+'.'
      })
      el(d,'p','Zmieni się liczba w dzienniku, sumach, rekordach i u trenera. Poprzednia zostaje w historii wpisu, a trasa na mapie się nie zmienia.','sub')
    }
    if(idz){
      const opcje=el(blok,'details')
      opcje.dataset.analizaWpisu=''
      el(opcje,'summary','Analiza i porównanie')
      if(root.pf){
        const jutro=new Date(Date.parse(w.dzien)+86400000).toISOString().slice(0,10)
        const b=el(opcje,'button','Plan na następny dzień')
        b.type='button'
        b.onclick=()=>{
          root.pf.dzienNaStart=true
          root.pf.idz('Plan i wykonanie',jutro)
        }
      }
      const porownaj=naEkranie.filter(i=>i!==w&&i.grupa===w.grupa&&i.czas&&w.czas)
      if(porownaj.length){
        const pole=el(el(opcje,'label','Porównaj z treningiem z tej strony'),'select')
        for(const i of porownaj)el(pole,'option',dzienPelny(i.dzien)+' · '+(i.metry?km(i.metry)+' · ':'')+czas(i.czas))
        const wynik=el(opcje,'p')
        wynik.setAttribute('role','status')
        const opis=i=>czas(i.czas)+(i.metry?' · '+km(i.metry):'')+(tempo(i)?' · '+tempo(i):'')
        pole.onchange=()=>{wynik.textContent='Wybrany trening: '+opis(w)+'. Dla porównania: '+opis(porownaj[pole.selectedIndex])+'.'}
        pole.onchange()
      }else el(opcje,'p','Do porównania potrzeba drugiego treningu tej samej dyscypliny na tej stronie.')
      if(!cel&&!pozycja.strona&&document.documentElement.hasAttribute('data-czeslaw')&&w.grupa==='bieg'&&w.metry&&w.czas){
        przycisk(opcje,'Zapytaj o ten bieg',()=>{
          pozycja.wybrany=blok.dataset.trening
          return idz('Wiesław',null,{pytanie:'Podsumuj bieg z '+w.dzien+' ('+w.metry+' m, '+w.czas+' s).'})
        })
      }
    }
    // Trasa jest na serwerze nieobecna z zasady. Otwiera się z zapamiętanego na tym urządzeniu pliku albo ze wskazanego. Wpis ręczny nie ma z czego jej mieć.
    // Zaraz po zapisie z pliku przycisk „Co sądzisz o tym biegu?” ma już otwarty plik pod spodem.
    if(beta&&w.grupa==='bieg'&&!blok.dataset.zPliku){
      const zPlikiem=w.dostawca!=='reczny',trasa={}
      if(!cel&&w.metry&&w.czas)trasa.panel=panelBiegu(blok,{el,przycisk,api},{wpis:w,...(zPlikiem?{przebieg:()=>znanyPrzebieg(w),plik:async()=>{await trasa.otworz();trasa.d.scrollIntoView({block:'start'})},pokaz:async(m,gdzie)=>(await trasa.otworz()).pokaz(m,gdzie),odtworz:async t=>(await trasa.otworz()).odtworz(t)}:{})})
      if(zPlikiem)trasaWpisu(blok,w,trasa)
    }
    const dodatki=el(blok,'div','','dodatki-wpisu')
    share(dodatki,w.grupa==='bieg'?'Mój bieg':'Mój trening',[
      ...(w.metry?[['Dystans',km(w.metry)]]:[]),...(w.czas?[['Czas',czas(w.czas)]]:[])
    ],'bieg')
    if(w.grupa==='bieg'&&w.dostawca!=='fit')rodzajBiegu(dodatki,w)
    if(beta)uzupelnij(dodatki)
    if(w.grupa==='bieg'||w.odcinki)return
    formularzAktywnosci(dodatki,'Popraw trening',w)
    przycisk(dodatki,'Wycofaj z dziennika',()=>zmien('wycofajAktywnosc',{id:w.id,wersja:w.rewizja,aktywna:false},'Trening wycofany. Możesz go przywrócić na dole dziennika.'))
  }
  let konto=null
  const mojeKonto=async()=>konto??=(await api('kontekst')).konto
  const numer=w=>w.dostawca+'/'+w.id
  const SAMO={telefon:'Telefon przekazał samo podsumowanie, bez trasy. Jest ona w telefonie: zapisz tam ten trening do pliku „Z trasą” i wskaż go tutaj.',intervals:'Zegarek przekazał samo podsumowanie, bez trasy i wykresów. Wskaż plik tego biegu z zegarka.',biegamy:'Z poprzedniej aplikacji przeszło samo podsumowanie. Jeśli masz plik z zegarka, wskaż go tutaj.'}
  // Plik otwarty w tej karcie przeglądarki albo zapamiętany za zgodą na tym urządzeniu.
  async function znanyPrzebieg(w){
    const p=await trzymanyPrzebieg(api,w)
    if(p||!slady.has(numer(w)))return p
    const [S,{jedenPlik},{przebieg},{zgodnyZWpisem}]=await Promise.all([import('./slad-lokalny.mjs'),import('./jeden-plik.mjs'),import('./przebieg.mjs'),import('./widok-przebiegu.mjs')]),jest=await S.odczytaj(await mojeKonto(),numer(w)),plik=jest&&jedenPlik(jest.bajty,jest.nazwa).plik
    return plik?.czesci.map(c=>przebieg(plik,c.nr)).find(p=>zgodnyZWpisem(p,w)==='zgodny')??null
  }
  function trasaWpisu(blok,w,trasa={}){
    const d=el(blok,'details'),tytul=el(d,'summary','Trasa, wykresy i odtwarzanie')
    d.dataset.trasaWpisu=''
    if(slady.has(numer(w)))tytul.textContent+=' · na tym urządzeniu'
    let ekran=null
    d.ontoggle=()=>{if(d.open&&!ekran)przycisk.wykonaj(async()=>{await trasa.otworz()})}
    trasa.d=d
    trasa.otworz=()=>{
      d.open=true
      return ekran??=(async()=>{
        const r=el(d,'div'),S=await import('./slad-lokalny.mjs'),k=await mojeKonto(),jest=await S.odczytaj(k,numer(w)).catch(()=>null),{widokPrzebiegu,zgodnyZWpisem}=await import('./widok-przebiegu.mjs')
        if(jest){
          const widok=await widokPrzebiegu(null,{root:r,el,przycisk,lista,api},{wpis:w,zapamietany:jest,panel:trasa.panel})
          const a=el(r,'div','','wiersz')
          przycisk(a,'Pobierz oryginalny plik',async()=>{const {pobierz}=await import('./eksport.mjs');pobierz(jest.nazwa,jest.bajty,'application/octet-stream');return 'Plik pobrany.'})
          przycisk(a,'Usuń trasę z tego urządzenia',async()=>{
            if(!await zapytaj('Usunąć trasę tego biegu z tego urządzenia? Trening w dzienniku zostaje.',{tak:'Usuń'}))return
            await S.usun(k,numer(w));slady.delete(numer(w));await jeden(blok,w);return 'Trasa usunięta z tego urządzenia.'
          })
          return widok
        }
        if(!await trzymanyPrzebieg(api,w))el(r,'p',(SAMO[w.dostawca]??'Trasy nie wysyłamy na serwer i nie została zapamiętana na tym urządzeniu. Wskaż jeszcze raz plik tego biegu.')+(w.zegarek&&!SAMO[w.dostawca]?' '+SAMO.intervals:''),'sub')
        const zgoda=el(r,'div')
        return widokPrzebiegu(null,{root:r,el,przycisk,lista,api},{wpis:w,panel:trasa.panel,poOdczycie:(wejscie,p)=>{zgoda.replaceChildren();if(p&&zgodnyZWpisem(p,w)!=='start')void proponujSlad(zgoda,w,wejscie)}})
      })().catch(e=>{ekran=null;while(d.children.length>1)d.lastChild.remove();throw e})
    }
  }
  // Osobna zgoda, przy konkretnym treningu i dopiero po zapisie. Odmowa niczego nie zabiera: wszystko działa do zamknięcia strony.
  async function proponujSlad(gdzie,w,wejscie){
    const S=await import('./slad-lokalny.mjs'),mozna=S.mozna(),r=el(gdzie,'section')
    r.dataset.blok='zapamietaj-trase'
    if(slady.has(numer(w)))return void el(r,'p','Trasa tego biegu jest zapamiętana na tym urządzeniu.','sub')
    el(r,'h4','Wrócić do trasy później?')
    if(mozna!=='tak')return void el(r,'p',(mozna==='wspolne'?'To urządzenie jest oznaczone jako wspólne, więc trasa tu nie zostanie.':'Ta przeglądarka nie pozwala zapamiętać trasy.')+' Teraz zobaczysz wszystko, a później wskażesz ten sam plik jeszcze raz.','sub')
    el(r,'p','Trasę i wykresy widzisz teraz, do zamknięcia tej strony. Jeśli chcesz wrócić do nich jutro albo za rok bez szukania pliku, możesz go zapamiętać na tym urządzeniu.')
    el(r,'p','Plik zostaje tylko tutaj, zaszyfrowany. Nie trafia na serwer, do trenera ani na inne Twoje urządzenia. Przeglądarka może go usunąć, gdy zabraknie miejsca albo gdy ktoś wyczyści dane strony, więc zachowaj też oryginał.','sub')
    przycisk(r,'Zapamiętaj trasę na tym urządzeniu',async()=>{
      await S.zapamietaj(await mojeKonto(),numer(w),wejscie.bajty,{nazwa:wejscie.nazwa,dzien:w.dzien})
      slady.add(numer(w))
      r.replaceChildren()
      el(r,'p','Trasa zapamiętana. Otworzysz ją z tego treningu w dzienniku, przyciskiem „Trasa, wykresy i odtwarzanie”.','sub')
      return 'Trasa zapamiętana na tym urządzeniu.'
    })
  }
  async function poZapisieZPliku(panel,wpis,wejscie){
    const r=await api('treningi',{dostawca:wpis.dostawca,id:wpis.id}),w=r.wpisy[0]
    if(!w||!panel.isConnected)return
    el(panel,'h3','Szczegóły treningu')
    const s=el(panel,'section','','zapis')
    s.dataset.zPliku='tak'
    karta(s,w)
    await rekordyBiegu(s,w)
    panel.dispatchEvent(new Event('zapisano',{bubbles:true}))
    if(wejscie.plik)await proponujSlad(panel,w,wejscie)
  }
  // Tylko to, co One naprawdę policzyło po zapisie. Wątpliwy pomiar rekordu nie daje, dopóki osoba go nie potwierdzi.
  async function rekordyBiegu(gdzie,w){
    if(w.grupa!=='bieg'||w.doWyjasnienia)return
    try{
      const {rekordy}=await api('analiza'),l=rekordy.filter(r=>{const n=r.wyniki?.[0];return n&&n.dzien===w.dzien&&Math.abs(n.czas-w.czas)<1}).map(r=>r.dystans)
      if(l.length)el(gdzie,'p','Ten bieg to teraz Twój najlepszy wynik: '+l.join(', ')+'.','uwaga').dataset.nowyRekord=''
    }catch{}
  }
  // Co leży na tym urządzeniu i jak się tego pozbyć. Tylko dzień i rozmiar.
  async function listaSladow(gdzie){
    const S=await import('./slad-lokalny.mjs'),k=await mojeKonto(),l=await S.spis(k).catch(()=>[])
    if(!l.length||!gdzie.isConnected)return
    const d=el(gdzie,'details'),mb=n=>(n/1e6).toLocaleString('pl-PL',{maximumFractionDigits:1})+' MB'
    d.dataset.blok='slady-urzadzenia'
    el(d,'summary','Trasy na tym urządzeniu · '+l.length+' · '+mb(l.reduce((a,x)=>a+x.rozmiar,0)))
    for(const x of l){const z=el(d,'div','','linia');el(z,'span',dzienPelny(x.dzien)+' · '+mb(x.rozmiar));przycisk(z,'Usuń',async()=>{await S.usun(k,x.wpis);await strona(pozycja.strona??0);return 'Trasa usunięta z tego urządzenia.'})}
    przycisk(d,'Usuń wszystkie trasy',async()=>{if(!await zapytaj('Usunąć wszystkie trasy z tego urządzenia? Treningi w dzienniku zostają.',{tak:'Usuń wszystkie'}))return;await S.usunWszystkie(k);await strona(pozycja.strona??0);return 'Trasy usunięte z tego urządzenia.'})
  }
  async function jeden(blok,w){
    const [r]=await Promise.all([api('treningi',{...zakres,dostawca:w.dostawca,id:w.id}),wczytajTeczke()])
    zdrowie=r.zdrowie
    wglad=r.wgladTrenera
    if(!blok.isConnected)return
    if(!r.wpisy.length)return strona(pozycja.strona??0)
    naEkranie=naEkranie.map(i=>i.dostawca===w.dostawca&&i.id===w.id?r.wpisy[0]:i)
    karta(blok,r.wpisy[0])
    // Odpowiedź skraca listę czekających od razu, bez odświeżania ekranu.
    if(cel)pokazCzekajace((await api('treningi',{cel})).czekaja)
  }
  async function strona(od){
    const [r]=await Promise.all([api('treningi',{...zakres,...(od?{od}:{})}),wczytajTeczke()])
    if(!spis.isConnected)return
    zdrowie=r.zdrowie
    wglad=r.wgladTrenera
    bezOdczuc=!!cel&&r.odczucia===false
    if(bezOdczuc)wstep.textContent='Treningi z okresu bieżącej zgody. Zawodnik nie dał Ci zgody na odczucia, więc nie widzisz ocen ani notatek. Może ją włączyć w Moim koncie, w zakładce Zgody.'
    skroty.replaceChildren()
    spis.replaceChildren()
    stopka.replaceChildren()
    // Trener musi widzieć, czyj to dziennik, także po odświeżeniu strony i wejściu z linku.
    if(cel&&r.podopieczny)el(skroty,'h2',r.podopieczny).style.overflowWrap='anywhere'
    if(cel)czekaja=el(skroty,'div')
    pokazCzekajace(r.czekaja)
    if(r.nowe)el(skroty,'p','Nowe odpowiedzi trenera · '+r.nowe+(r.noweDni?.length?' · '+r.noweDni.map(dzienMiesiaca).join(', '):''),'uwaga')
    if(r.tydzien)podsumowanie(r.tydzien)
    if(!cel&&!od){
      if(document.documentElement.hasAttribute('data-heritage'))wpisReczny(skroty,async()=>(await api('porownaj')).wersja,{el,przycisk,api,odswiez:()=>strona(0),idz})
      formularzAktywnosci(skroty,'Dodaj trening inny niż bieg')
      if(r.zegarekCzeka){
        const p=el(skroty,'p',r.zegarekCzeka===1?'Jeden trening w intervals.icu różni się od dziennika. ':'Treningi, które w intervals.icu różnią się od dziennika · '+r.zegarekCzeka+'. ','uwaga')
        el(p,'a','Zobacz i wybierz','centrum-link').href='/genesis#zegarek'
      }
      if(r.propozycje.length)zZegarka(r.propozycje)
    }
    if(!r.ile)el(spis,'p',cel?'Brak treningów z okresu bieżącej zgody.':'Nie masz jeszcze zapisanych treningów.')
    pozycja.strona=od
    if(root.pf&&!cel)root.stronaDziennika=od
    if(beta&&!cel){
      slady.clear()
      try{for(const x of await (await import('./slad-lokalny.mjs')).spis(await mojeKonto()))slady.add(x.wpis)}catch{}
      if(!spis.isConnected)return
      if(slady.size&&!od)void listaSladow(skroty)
    }
    naEkranie=r.wpisy
    const karty=[]
    for(const w of r.wpisy){
      const sekcja=el(spis,'section','','zapis')
      karta(sekcja,w)
      karty.push([sekcja,[w.dzien,dzienPelny(w.dzien),w.rodzaj,GRUPY[w.grupa],ZRODLA[w.zrodlo]].filter(Boolean).join(' ')])
    }
    filtrStrony(skroty,'Filtruj stronę po dacie lub rodzaju',karty)
    for(const w of r.wycofane??[]){
      const b=el(spis,'details','','zapis')
      el(b,'summary','Notatka przy wycofanym wpisie · '+dzienPelny(w.dzien))
      tekst(b,oddech(w,'bez oceny')+(w.comment?' · '+w.comment:''))
      for(const o of w.odpowiedzi)tekst(b,'Odpowiedź trenera · '+kiedy(o.czas)+' · '+o.tekst)
      el(b,'p','Ten trening jest wycofany z dziennika. Trener nie widzi ani jego, ani notatki.','sub')
    }
    for(const w of r.wycofaneAktywnosci??[]){
      const b=el(spis,'div','','linia')
      el(b,'span',dzienPelny(w.dzien)+' · '+w.rodzaj+' · wycofany')
      przycisk(b,'Przywróć · '+w.rodzaj+' · '+dzienPelny(w.dzien),()=>zmien('wycofajAktywnosc',{id:w.id,wersja:w.rewizja,aktywna:true},'Trening wrócił do dziennika.'))
    }
    if(beta&&r.ile)przycisk(stopka,'Pobierz dziennik (CSV)',async()=>{
      const w=[]
      for(let o=0,x;;o=x.dalej){
        x=await api('treningi',{...zakres,...(o?{od:o}:{})})
        w.push(...x.wpisy)
        if(!x.dalej)break
      }
      pobierz('BiegaMy-dziennik.csv',csv(NAGLOWKI.treningi,wierszeTreningow(w)))
      return 'Plik gotowy. Zapisane treningi · '+w.length+'.'
    })
    if(od)przycisk(stopka,'Nowsze treningi',()=>strona(Math.max(0,od-10)))
    if(r.dalej)przycisk(stopka,'Wcześniejsze treningi · '+(r.ile-r.dalej),()=>strona(r.dalej))
  }
  const celPowrotu=root.pf?.doWpisu
  await strona(powrot?.strona??celPowrotu?.strona??0)
  if(root.pf)delete root.pf.doWpisu
  const kluczPowrotu=powrot?.wybrany??celPowrotu?.id
  if(kluczPowrotu){
    let celWidoku=[...spis.querySelectorAll('[data-trening]')].find(x=>x.dataset.trening===kluczPowrotu)
    if(!celWidoku&&celPowrotu?.reczny&&!cel){
      const r=await api('treningi',{id:celPowrotu.reczny,dostawca:'reczny'})
      const w=r.wpisy.find(x=>x.dostawca+'/'+x.id===kluczPowrotu)
      if(w){
        celWidoku=el(spis,'section','','zapis')
        karta(celWidoku,w)
        spis.prepend(celWidoku)
      }
    }
    if(celWidoku){
      if(celPowrotu?.bieznia&&!cel){
        const teren=celWidoku.querySelector('select[data-teren]')
        if(teren){
          teren.closest('details').open=true
          if(!teren.value)teren.value='Bieżnia mechaniczna'
          teren.dataset.wybrany=''
        }
      }
      if(celPowrotu?.analiza){
        const analiza=celWidoku.querySelector('[data-analiza-wpisu]')
        if(analiza)analiza.open=true
      }
      celWidoku.tabIndex=-1
      if(celPowrotu?.ocen){
        const ocena=celWidoku.querySelector('details.odczucia')
        if(ocena)ocena.open=true
      }
      if(root.pf){if(!celWidoku.querySelector('[data-wybrany]'))celWidoku.dataset.wybrany=''}
      else requestAnimationFrame(()=>{celWidoku.scrollIntoView({block:'center'});celWidoku.focus({preventScroll:true})})
    }else{
      const info=el(skroty,'p','Nie widzę tego treningu na tej stronie. Mógł zostać przesunięty lub wycofany.','uwaga')
      info.setAttribute('role','status')
      if(root.pf)info.dataset.wybrany=''
      przycisk(skroty,'Pokaż najnowsze treningi',()=>strona(0))
    }
  }
  if(cel&&beta)await szablony(root,{el,przycisk,api})
}

export function rozmowaZawodnika(blok,w,odswiez,narzedzia,zdrowie,wglad){
    const {el,przycisk,api}=narzedzia
    const tekst=(p,t)=>{el(p,'p',t).style.overflowWrap='anywhere'}
    if(w.ocena){
      el(blok,'b','Samopoczucie · '+oddech(w.ocena,'bez oceny'))
      if(w.ocena.comment)tekst(blok,w.ocena.comment)
      el(blok,'p',!w.ocena.dlaTrenera?'Ten wpis widzisz tylko Ty.':wglad?.odczucia===false?'Trener nie ma dziś zgody na odczucia. Gdy mu ją dasz, zapisz ten wpis jeszcze raz, żeby go zobaczył.':'Trener widzi ten wpis.','sub')
    }
    for(const o of w.odpowiedzi){
      const r=el(blok,'div','','uwaga')
      el(r,'b',(o.nowa?'Nowa odpowiedź trenera · ':'Odpowiedź trenera · ')+kiedy(o.czas)+(o.aktualna?'':' · do wcześniejszego wpisu'))
      tekst(r,o.tekst)
      if(o.nowa)przycisk(r,'Przeczytane',async()=>{
        await api('odczytTreningu',{dostawca:w.dostawca,id:w.id,nr:o.nr})
        await odswiez()
      })
    }
    if(w.odpowiedzi.length&&narzedzia.odpisz)przycisk(blok,'Odpowiedz w wiadomościach',()=>narzedzia.odpisz(blok))
    formularzOceny(blok,{ocena:w.ocena,mozna:w.mozna,zgoda:zdrowie?.odczucia,wglad,trening:true},{...narzedzia,
      api:(_,q)=>api('ocenaTreningu',{dostawca:w.dostawca,id:w.id,feel:q.feel,comment:q.comment,wersja:q.wersja,dlaTrenera:q.dlaTrenera})},odswiez)
    if(w.historia.length){
      const h=el(blok,'details')
      el(h,'summary','Wcześniejsze wersje wpisu · '+w.historia.length)
      for(const x of w.historia)tekst(h,kiedy(x.czas)+' · '+oddech(x,'bez oceny')+(x.comment?' · '+x.comment:''))
    }
  }
