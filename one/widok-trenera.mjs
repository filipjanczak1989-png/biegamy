import {podgladKopii} from './widok-planu.mjs'
import {klucz,km,czas,dodaj,dzienPl,dzis,opis,edytorJednostki,planRaportu,porownanie,ile} from './widok-planu.mjs'
import {POZABIEGOWE} from './rodzaje.mjs'
import {SYGNALY_FORMY} from './widok-analizy.mjs'

const odmowa=(e,tekst)=>{if(e.message!=='409')throw e;return tekst}
const STARE='Plan lub szkic zmienił się w innym oknie. Wczytano aktualny stan.'
const ZRODLA={własny:'Własny',generator:'Z generatora',zawodnik:'Z planu zawodnika'}
const poniedzialekPo=d=>{const n=(new Date(d+'T00:00:00Z').getUTCDay()+6)%7;return dodaj(d,n?7-n:0)}
const poleW=(r,el)=>(nazwa,typ,o={})=>Object.assign(el(el(r,'label',nazwa),'input'),{type:typ,required:true,...o})

export const SYGNALY={...SYGNALY_FORMY,
  'zgłoszony ból':x=>['Zgłoszenie bólu lub dyskomfortu',x.nowe?'nowe · '+x.nowe:'',x.trwa?'trwa od '+dzienPl(x.od):''].filter(Boolean).join(' · '),
  'czeka na odpowiedź':x=>'Czeka na odpowiedź · '+x.ile+' · najstarszy trening '+dzienPl(x.od),
  'brak planu na 7 dni':x=>'Brak planu na 7 dni'+(x.do?' · ostatni trening w planie '+dzienPl(x.do):''),
  'wykonanie inne niż plan':x=>'Wczoraj inaczej niż w planie · '+x.typ+' · '+x.procent+'% zaplanowanej długości',
  'późny zapis inny niż plan':x=>'Zapisane później, inaczej niż w planie · '+x.typ+' z '+dzienPl(x.od)+' · '+x.procent+'% zaplanowanej długości · zapis '+dzienPl(x.zapisany)+(x.ile>1?' · razem '+x.ile:''),
  'niewykonane treningi':x=>'Niewykonane w ostatnich 14 dniach · '+x.ile+' · od '+dzienPl(x.od),
  'brak danych o wykonaniu':x=>'Bez danych o wykonaniu w ostatnich 14 dniach · '+x.ile+' · od '+dzienPl(x.od),
  'brak wpisów w dzienniku':x=>x.od?'Ostatni wpis w dzienniku · '+dzienPl(x.od):'W dzienniku nie ma jeszcze wpisów',
  'biegi bez rodzaju':x=>'Biegi bez rodzaju w ostatnich 14 dniach · '+x.ile,
  'brak zgody':x=>x.zakresy.map(n=>'Brak zgody na '+(n==='plan'?'plan':'treningi')).join(' · ')+'. Tych danych nie pokazujemy'}

const pierwsze=(b,l,tresc,{el},limit=8)=>{
  for(const x of l.slice(0,limit))el(b,'p',tresc(x))
  if(l.length<=limit)return
  const d=el(b,'details')
  el(d,'summary','Pokaż pozostałe · '+(l.length-limit))
  for(const x of l.slice(limit))el(d,'p',tresc(x))
}
const zadanie=x=>opis({typ:x.typ,...x.cel})+(x.wlasny?' · własny trening':'')
// Puste miejsce w przeglądzie znaczy jedno z trzech: nikt nie ma planu, planu części osób nie widać albo nie widać niczyjego.
const bezWgladu=b=>b.osob-(b.pelnyWglad??b.osob)||0
export function puste(b){
  const n=bezWgladu(b),dopisek=n?' Bez pełnej zgody '+(n===1?'jest':'są')+' '+ile(n,'osoba','osoby','osób')+', więc '+(n===1?'jej':'ich')+' to nie obejmuje.':''
  const zdania={uwaga:'Nikt nie czeka na odpowiedź ani na plan.',dzis:'Na dziś nie ma żadnego treningu.',wczoraj:'Na wczoraj nie było treningów w planie.',starty:'Nikt nie zapisał startu w tym czasie.'}
  return Object.fromEntries(Object.entries(zdania).map(([co,tekst])=>[co,b.osob===0?'Nie masz jeszcze podopiecznych ze zgodą.':n&&n===b.osob?'Nie wiadomo. Nikt nie udostępnia Ci teraz planu razem z treningami. Bez pełnej zgody · '+n+'.':tekst+dopisek]))
}
// Zakres jest stałym zdaniem. Nie może zależeć od tego, czy ktoś zgłosił coś o zdrowiu.
export const zakresPrzegladu=b=>'Przegląd obejmuje plan i wykonanie z wczoraj i z dziś, sprawy z ostatnich 14 dni oraz starty w najbliższych 14 dniach. Pełny wgląd · '+b.pelnyWglad+' z '+ile(b.osob,'osoby','osób','osób')+'. O zdrowiu i samopoczuciu przegląd nigdy nic nie mówi. Pełny obraz każdej osoby jest w Zespole.'
// Dzień w jednym zdaniu: ile osób trenuje, ile z wczoraj zrobiono, kto startuje. „Bez danych” to nie to samo, co „nie zrobiono”.
export const skrotBriefu=b=>{
  const n=bezWgladu(b)
  if(n&&n===b.osob)return 'Nie wiadomo, kto dziś trenuje: nikt nie udostępnia Ci teraz planu razem z treningami.'
  const w=stan=>b.planWczoraj.filter(x=>x.stan===stan).length,dnia=new Set(b.planDzis.map(x=>x.id)).size,czesc=b.planWczoraj.filter(x=>x.czesciowo).length
  return [b.planDzis.length?'Dziś trenuje '+ile(dnia,'osoba','osoby','osób'):n?'Dziś nie widać w planie żadnego treningu':'Dziś nikt nie ma treningu w planie',
    b.planWczoraj.length?'wczoraj wykonane '+w('wykonany')+' z '+b.planWczoraj.length+(czesc?', w tym częściowo '+czesc:'')+(w('brak danych')?', bez danych '+w('brak danych'):''):n?'':'wczoraj bez treningów w planie',
    b.uwaga.length?'wymaga uwagi '+ile(b.uwaga.length,'osoba','osoby','osób'):'',b.starty.length?'starty w 14 dni '+b.starty.length:'',n?'bez pełnej zgody '+ile(n,'osoba','osoby','osób'):''].filter(Boolean).join(' · ')+'.'
}
export async function widokPrzegladu({root,el,przycisk,api},otworz,{wiadomosci=false}={}){
  // Przejście do Zespołu stoi na górze zawsze, także wtedy, gdy przegląd się nie wczyta. Z niczego, co wie serwer, nie wynika, czy warto tam zajrzeć.
  przycisk(el(root,'div','','wiersz'),'Zespół',()=>otworz('Zespół',null))
  const b=await api('porannyBrief',{}),{nowe}=wiadomosci?await api('rozmowy',{}):{nowe:0},brak=puste(b)
  el(root,'p',dzienPl(b.dzis)+'. '+zakresPrzegladu(b))
  el(root,'p',skrotBriefu(b),'uwaga')
  const czesc=(nazwa,l,pusto,tresc)=>{
    const s=el(root,'section','','zapis')
    s.dataset.przeglad=nazwa
    el(s,'h2',nazwa+(l.length?' · '+l.length:''))
    if(!l.length)el(s,'p',pusto)
    else if(tresc)pierwsze(s,l,tresc,{el})
    return s
  }
  const u=czesc('Wymagają uwagi',b.uwaga,brak.uwaga)
  for(const a of b.uwaga.slice(0,12)){
    const w=el(u,'div','','linia')
    el(w,'b',a.nazwa)
    el(w,'span',a.sygnaly.map(x=>SYGNALY[x.rodzaj](x)).join(' · '))
    const [cel,co]=a.sygnaly[0].rodzaj==='czeka na odpowiedź'?['Dziennik treningów','Dziennik']:['Plan i wykonanie','Plan']
    if(a.plan||cel==='Dziennik treningów')przycisk(w,co,()=>otworz(cel,a.id)).setAttribute('aria-label',co+' · '+a.nazwa)
  }
  if(b.uwaga.length>12)el(u,'p','Pozostałe osoby zobaczysz w Zespole · '+(b.uwaga.length-12))
  if(nowe)przycisk(el(u,'div','','wiersz'),'Nowe wiadomości · '+nowe,()=>otworz('Rozmowy',null),'glowny')
  czesc('Dziś w planie',b.planDzis,brak.dzis,x=>x.nazwa+' · '+zadanie(x)+(x.stan==='wykonany'?x.czesciowo?' · zrobiony częściowo':' · już wykonany':'')+(x.przerwa?' · w dniu niedostępności':''))
  const w=czesc('Wczoraj',b.planWczoraj,brak.wczoraj)
  for(const [stan,nazwa] of [['wykonany','Wykonane'],['niewykonany','Niewykonane'],['brak danych','Bez danych o wykonaniu']]){
    const l=b.planWczoraj.filter(x=>x.stan===stan)
    if(!l.length)continue
    el(w,'h3',nazwa+' · '+l.length)
    pierwsze(w,l,x=>x.nazwa+' · '+zadanie(x)+(x.wykonano?(x.czesciowo?' · częściowo ':' · zrobione ')+[x.wykonano.metry?km(x.wykonano.metry):'',czas(x.wykonano.sekundy)].filter(Boolean).join(' · '):''),{el})
  }
  if(b.pozaPlanem.length)el(w,'p','Poza planem trenowali · '+b.pozaPlanem.map(x=>x.nazwa).join(', '))
  czesc('Starty w najbliższych 14 dniach',b.starty,brak.starty,x=>dzienPl(x.dzien)+' · '+x.nazwa+' · '+x.start+' · '+km(x.metry))
  if(b.bezPlanu.length||b.bezTreningow.length||b.bezZgody){
    const s=czesc('Bez pełnego dostępu',[],'O tych osobach przegląd mówi mniej albo nic. To nie znaczy, że nie trenują.')
    if(b.bezPlanu.length)el(s,'p','Brak zgody na plan · '+b.bezPlanu.map(x=>x.nazwa).join(', '))
    if(b.bezTreningow.length)el(s,'p','Brak zgody na treningi · '+b.bezTreningow.map(x=>x.nazwa).join(', '))
    if(b.bezZgody)el(s,'p','Przypisani do Ciebie, ale bez żadnej zgody · '+b.bezZgody)
  }
}

// Kolejność przeglądu wygasła albo serwer wstał od nowa. Bez tego zdania trener myślałby, że ogląda dalszy ciąg listy.
export const OD_NOWA='Lista ułożyła się od nowa. Przejrzyj ją od pierwszej strony, żeby nikogo nie pominąć.'
export async function widokZespolu({root,el,przycisk,lista,api,poWczytaniu},otworz,pozycja={}){
  el(root,'p','Najpierw osoby, które czekają na Ciebie. Podsumowanie obejmuje cały zespół, nie tylko tę stronę.')
  const belka=el(root,'div','','wiersz'),skrot=el(root,'div','','uwaga'),spis=el(root,'div')
  // uklad: kolejność osób z pierwszej strony (uklad.mjs). Nowy wybór układa listę od nowa.
  let {grupa='',strona=0,uklad=null,od=null,szukaj='',sortuj='uwaga',filtr=''}=pozycja.zespol??{},widoki=null
  let powrot=pozycja.zespol?.osoba,odNowa=false
  spis.classList.add('u-osoby')
  const kz=el(root,'details','','reczny')
  root.insertBefore(kz,belka)
  el(kz,'summary','Kalendarz całego zespołu')
  const kalendarz=async stan=>{
    const {widokKalendarzaZespolu}=await import('./widok-kalendarza-zespolu.mjs')
    await widokKalendarzaZespolu(kz,{el,przycisk,lista,api},(typ,id,opcje)=>{
      pozycja.zespol.kalendarz=opcje.kalendarz
      return otworz(typ,id,{od:opcje.od})
    },stan)
  }
  const przywroc=pozycja.zespol?.kalendarz
  const FILTRY=[['','Wszyscy'],['uwaga','Wymagają uwagi'],['ulubieni','Ulubieni'],['bez planu','Bez planu w wybranym tygodniu'],['bez planu 7 dni','Bez planu na najbliższe 7 dni'],['bez odpowiedzi','Czekają na odpowiedź'],['start','Start w pobliżu'],['nie trenuje','Bez treningu od dawna'],['dziś trenuje','Trenują dziś'],['wczoraj bez wykonania','Wczoraj bez wykonania'],['inne wykonanie','Wykonali co innego niż plan'],['plan się kończy','Plan się kończy'],['brak zgody','Bez części zgód']]
  const PORZADEK=[['uwaga','Kto czeka'],['nazwa','Nazwa'],['start','Najbliższy start'],['kontakt','Najdawniejszy kontakt'],['realizacja','Najniższa realizacja'],['trening','Najdawniejszy trening']]
  async function pokaz(){
    const p=await api('panelTrenera',{strona,...(grupa?{grupa}:{}),...(od?{od}:{}),...(szukaj?{szukaj}:{}),...(sortuj==='uwaga'?{}:{sortuj}),...(filtr?{filtr:[filtr]}:{}),...(uklad?{uklad}:{})})
    if(!spis.isConnected)return
    strona=p.strona
    uklad=p.uklad??null
    odNowa=p.odNowa===true||odNowa&&!strona
    pozycja.zespol={grupa,strona,uklad,od,szukaj,sortuj,filtr}
    for(const x of [belka,skrot,spis])x.replaceChildren()
    const wybor=lista(belka,'Grupa',[['','Wszyscy'],...p.grupy.map(g=>[g,g])],grupa)
    const f=lista(belka,'Pokaż',FILTRY,filtr),k=lista(belka,'Kolejność',PORZADEK,sortuj),s=Object.assign(el(el(belka,'label','Szukaj osoby'),'input'),{type:'search',maxLength:60,value:szukaj})
    s.placeholder='Wpisz i naciśnij Enter'
    const pokazGrupe=przycisk(belka,'Pokaż grupę',()=>{grupa=wybor.value;filtr=f.value;sortuj=k.value;szukaj=s.value.trim();strona=0;uklad=null;return pokaz()})
    if(p.osoby.length)przycisk(belka,'Do listy osób',()=>{
      const wpis=spis.querySelector('[data-osoba]')
      if(wpis){wpis.tabIndex=-1;wpis.focus({preventScroll:true});wpis.scrollIntoView({block:'start'})}
    })
    s.oninput=()=>{pokazGrupe.textContent=s.value.trim()===szukaj?'Pokaż grupę':'Szukaj w grupie'}
    s.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();pokazGrupe.click()}}
    if(szukaj||filtr||grupa||sortuj!=='uwaga')przycisk(belka,'Wyczyść filtry',()=>{
      grupa=filtr=szukaj='';sortuj='uwaga';strona=0;uklad=null;return pokaz()
    })
    if(document.documentElement.hasAttribute('data-beta')){
      widoki??=(await api('teczka',{rodzaj:'widok'})).wpisy
      const d=el(belka,'details','','reczny')
      el(d,'summary','Zapisane widoki'+(widoki.length?' · '+widoki.length:''))
      for(const w of widoki){
        const l=el(d,'div','','linia')
        przycisk(l,'Otwórz widok · '+w.nazwa,()=>{grupa=w.grupa;filtr=w.filtr;sortuj=w.sortuj;szukaj='';strona=0;uklad=null;return pokaz()})
        przycisk(l,'Usuń',async()=>{await api('zapiszTeczke',{rodzaj:'widok',id:w.id,wersja:w.wersja,dane:null});widoki=null;await pokaz();return 'Usunięto widok.'}).setAttribute('aria-label','Usuń widok · '+w.nazwa)
      }
      const nazwa=Object.assign(el(el(d,'label','Nazwa widoku'),'input'),{maxLength:40})
      przycisk(d,'Zapisz obecny wybór',async()=>{
        if(!nazwa.value.trim())return 'Nazwij widok.'
        await api('zapiszTeczke',{rodzaj:'widok',id:klucz(),wersja:0,dane:{nazwa:nazwa.value.trim(),grupa:wybor.value,filtr:f.value,sortuj:k.value}})
        widoki=null
        await pokaz()
        return 'Zapisano widok.'
      })
    }
    przycisk(belka,'Poprzedni tydzień',()=>{od=dodaj(p.od,-7);strona=0;uklad=null;return pokaz()})
    przycisk(belka,'Następny tydzień',()=>{od=dodaj(p.od,7);strona=0;uklad=null;return pokaz()})
    el(belka,'b',dzienPl(p.od)+' – '+dzienPl(p.do))
    el(skrot,'b','Osoby · '+p.liczba)
    for(const [n,l] of Object.entries(p.razem))el(skrot,'p',n[0].toUpperCase()+n.slice(1)+' · '+ile(l,'osoba','osoby','osób'))
    if(p.bezZgody)el(skrot,'p','Przypisani do Ciebie, ale bez żadnej zgody · '+p.bezZgody+'. Nie pokazujemy ich nazwisk ani danych.')
    if(p.nieSprawdzono)el(skrot,'p','Bez pełnej zgody · '+p.nieSprawdzono+'. Ich planu nie widać, więc nie ma ich na tej liście.')
    if(p.liczba&&!Object.keys(p.razem).length)el(skrot,'p','Nikt nie czeka, plany i dzienniki są uzupełnione.')
    for(const a of p.osoby){
      const b=el(spis,'section','','zapis')
      b.dataset.osoba=a.nazwa
      const nazwa=el(b,'h3',a.nazwa)
      if(a.grupy.length)el(nazwa,'small',a.grupy.join(', '))
      if(powrot===a.id){
        powrot=null
        b.tabIndex=-1
        requestAnimationFrame(()=>{if(b.isConnected){b.focus({preventScroll:true});b.scrollIntoView({block:'center'})}})
      }
      const przejdz=typ=>{
        pozycja.zespol.osoba=a.id
        return otworz(typ,a.id,typ==='Plan i wykonanie'?{od:p.od}:{})
      }
      for(const s of a.sygnaly){const w=el(b,'p',SYGNALY[s.rodzaj](s));w.dataset.sygnal=s.rodzaj}
      if(a.tydzien){
        const t=a.tydzien.plan
        el(b,'p',t.jednostek?'Jednostki tygodnia · wykonane '+t.wykonane+' z '+t.jednostek+(t.czesciowe?', w tym częściowo '+t.czesciowe:'')+(t.brakDanych?' · bez danych '+t.brakDanych:'')+(t.niewykonane?' · niewykonane '+t.niewykonane:'')+(t.przedNami?' · przed nami '+t.przedNami:''):a.tydzien.planTrenera?'W tym tygodniu w planie jest tylko odpoczynek.':'W tym tygodniu nie ma planu.')
        if(t.jednostek&&!a.tydzien.planTrenera)el(b,'p','To własne treningi zawodnika. Planu od trenera w tym tygodniu nie ma.')
        porownanie(b,a.tydzien.grupy,{el})
      }
      const o=[a.start?'Start '+dzienPl(a.start.dzien)+' · '+a.start.nazwa:'',a.kontakt?'Ostatni kontakt '+dzienPl(a.kontakt):'Bez zapisanego kontaktu'].filter(Boolean)
      el(b,'p',o.join(' · '),'sub').style.overflowWrap='anywhere'
      const r=el(b,'div','','wiersz')
      const g=przycisk(r,a.ulubiony?'★ Ulubiony':'☆ Dodaj do ulubionych',async()=>{await api('ustawGrupe',{cel:a.id,grupa:'Ulubieni',nalezy:!a.ulubiony});return pokaz()})
      g.setAttribute('aria-label',(a.ulubiony?'Usuń z ulubionych · ':'Dodaj do ulubionych · ')+a.nazwa)
      g.setAttribute('aria-pressed',String(!!a.ulubiony))
      if(a.zakresy.treningi)przycisk(r,'Dziennik',()=>przejdz('Dziennik treningów')).setAttribute('aria-label','Dziennik · '+a.nazwa)
      if(a.sygnaly.some(x=>x.rodzaj==='zgłoszony ból'))przycisk(r,'Zgłoszenia bólu',()=>przejdz('Ból i dyskomfort')).setAttribute('aria-label','Zgłoszenia bólu · '+a.nazwa)
      if(a.zakresy.plan&&a.zakresy.treningi){
        przycisk(r,'Plan',()=>przejdz('Plan i wykonanie')).setAttribute('aria-label','Plan · '+a.nazwa)
        przycisk(r,'Forma i analiza',()=>przejdz('Forma i analiza')).setAttribute('aria-label','Forma i analiza · '+a.nazwa)
        przycisk(r,'Profil sportowy',()=>przejdz('Profil sportowy')).setAttribute('aria-label','Profil sportowy · '+a.nazwa)
        przycisk(r,'Notatki i bloki',()=>przejdz('Notatki i bloki')).setAttribute('aria-label','Notatki i bloki · '+a.nazwa)
        przycisk(r,'Starty',()=>przejdz('Starty zawodnika')).setAttribute('aria-label','Starty · '+a.nazwa)
        przycisk(r,'Siła',()=>przejdz('Siła zawodnika')).setAttribute('aria-label','Siła · '+a.nazwa)
        przycisk(r,'Sprzęt',()=>przejdz('Sprzęt zawodnika')).setAttribute('aria-label','Sprzęt · '+a.nazwa)
      }
    }
    // Szukanie i filtry liczy serwer dla całego zespołu. Na stronie zostaje układ kart i porównanie.
    if(p.osoby.length>1){
      const uklad=el(skrot,'button','Układ kart')
      uklad.type='button'
      uklad.setAttribute('aria-pressed','false')
      uklad.onclick=()=>uklad.setAttribute('aria-pressed',String(spis.classList.toggle('ds-karty')))
    }
    if(p.osoby.length){
      const por=el(skrot,'details','','ds-tabela')
      el(por,'summary','Porównaj realizację planów')
      const tab=el(por,'table')
      el(tab,'caption','Bieżąca strona zespołu · '+dzienPl(p.od)+' – '+dzienPl(p.do))
      const nag=el(el(tab,'thead'),'tr')
      for(const nazwa of ['Osoba','Jednostki · wykonane / plan','Brak danych','Sygnały'])el(nag,'th',nazwa).scope='col'
      const body=el(tab,'tbody')
      for(const [i,a] of p.osoby.entries()){
        const w=el(body,'tr'),plan=a.tydzien?.plan,karta=spis.children[i]
        const b=el(el(w,'th'), 'button',a.nazwa)
        b.parentElement.scope='row'
        b.type='button'
        b.onclick=()=>{karta.tabIndex=-1;karta.focus()}
        el(w,'td',!plan?'—':plan.jednostek?plan.wykonane+' / '+plan.jednostek+(plan.czesciowe?' (częściowo '+plan.czesciowe+')':''):'Bez planu')
        el(w,'td',String(plan?.brakDanych??'—'))
        el(w,'td',a.sygnaly.map(s=>SYGNALY[s.rodzaj](s)).join(' · ')||'—')
      }
    }
    if(odNowa)skrot.prepend(Object.assign(el(skrot,'p',OD_NOWA+(sortuj==='uwaga'?' Najpierw są osoby, które czekają.':'')),{role:'status'}))
    if(!p.osoby.length)el(spis,'p',p.liczba?'Osoby z tej strony nie pasują już do tego wyboru. Pozostałe są na innych stronach.':grupa||filtr||szukaj?'Nikt nie pasuje do tego wyboru.':'Nie masz jeszcze podopiecznych ze zgodą.')
    if(p.stron>1){
      const r=el(belka,'div','','wiersz')
      r.setAttribute('role','group');r.setAttribute('aria-label','Strony zespołu')
      if(strona)przycisk(r,'Poprzednie osoby',()=>{strona--;return pokaz()})
      el(r,'span',(strona+1)+' / '+p.stron)
      if(strona+1<p.stron)przycisk(r,'Kolejne osoby',()=>{strona++;return pokaz()})
    }
  }
  await pokaz()
  if(przywroc){
    kz.open=true
    await kalendarz(przywroc)
  }
  kz.ontoggle=()=>{if(kz.open&&kz.children.length===1)przycisk.wykonaj(()=>kalendarz())}
  poWczytaniu?.(async()=>{
    await pokaz()
    if(kz.isConnected&&kz.odswiez)await kz.odswiez()
  })
}

export async function widokWarsztatu({root,el,przycisk,lista,api,poWczytaniu}){
  el(root,'p','Szkice i szablony widzisz tylko Ty. Zawodnik zobaczy trening dopiero, gdy zatwierdzisz plan dla niego.')
  const miejsce=el(root,'div')
  let typy=[],zespol={wszyscy:[],grupy:[]}
  async function spis(){
    const w=await api('warsztat',{}),{wdrozenia}=await api('wdrozenia',{}),z=await api('panelTrenera',{lista:true})
    if(!miejsce.isConnected)return
    typy=w.typy
    zespol=z
    miejsce.replaceChildren()
    const nowy=el(miejsce,'details','','reczny'),id=klucz()
    el(nowy,'summary','Nowy szkic lub szablon')
    const nazwa=poleW(nowy,el)('Nazwa','text',{maxLength:80})
    przycisk(nowy,'Utwórz szkic',async()=>{
      if(!nazwa.reportValidity()||!nazwa.value.trim())return 'Podaj nazwę.'
      return szkic(await api('nowySzkic',{id,nazwa:nazwa.value.trim()}))
    },'glowny')
    generator(el(miejsce,'details','','reczny'))
    zPlanu(el(miejsce,'details','','reczny'))
    el(miejsce,'h2','Moje szkice i szablony')
    for(const s of w.szkice){
      const l=el(miejsce,'div','','linia')
      l.dataset.szkic=s.nazwa
      el(l,'b',s.nazwa).style.overflowWrap='anywhere'
      el(l,'span',[ZRODLA[s.zrodlo],ile(s.jednostek,'trening','treningi','treningów'),s.dni>1?ile(Math.ceil(s.dni/7),'tydzień','tygodnie','tygodni'):'',s.metry?km(s.metry):''].filter(Boolean).join(' · '))
      przycisk(l,'Otwórz',async()=>szkic(await api('warsztat',{id:s.id}))).setAttribute('aria-label','Otwórz · '+s.nazwa)
    }
    if(!w.szkice.length)el(miejsce,'p','Nie masz jeszcze szkiców.')
    if(w.usuniete.length){
      const k=el(miejsce,'details')
      el(k,'summary','Usunięte · '+w.usuniete.length)
      for(const s of w.usuniete)przycisk(k,'Przywróć · '+s.nazwa,async()=>{await api('usunSzkic',{id:s.id,wersja:s.wersja,aktywny:true});await spis();return 'Przywrócono szkic.'})
    }
    el(miejsce,'h2','Zatwierdzone plany')
    for(const x of wdrozenia){
      const l=el(miejsce,'div','','linia')
      l.dataset.wdrozenie=x.nr
      el(l,'b',x.nazwa+' · od '+dzienPl(x.od)).style.overflowWrap='anywhere'
      el(l,'span',[x.osoby.join(', '),x.dawnych?'osoby bez obecnej zgody: '+x.dawnych:'',x.cofnieto?'cofnięte':''].filter(Boolean).join(' · '))
      if(!x.cofnieto)przycisk(l,'Cofnij plan',async()=>{
        const c=await api('cofnijWdrozenie',{nr:x.nr})
        await spis()
        return 'Usunięto z planu · '+c.odwolano+(c.przywrocono?', przywrócono · '+c.przywrocono:'')+(c.zostalo?'. Bez zmian zostało · '+c.zostalo+', bo te treningi minęły albo ktoś je zmienił':'')+'.'
      }).setAttribute('aria-label','Cofnij plan · '+x.nazwa)
    }
    if(!wdrozenia.length)el(miejsce,'p','Nic jeszcze nie zatwierdzono.')
  }
  function generator(d){
    const id=klucz()
    el(d,'summary','Ułóż szkic generatorem')
    el(d,'p','Generator zna tylko to, co tu wpiszesz. Nie zna zdrowia ani historii zawodnika. Wynik to szkic do sprawdzenia i zmiany.')
    const r=el(d,'div','','wiersz'),pole=poleW(r,el)
    const nazwa=pole('Nazwa szkicu','text',{maxLength:80}),dystans=lista(r,'Dystans startu',[['5k','5 km'],['10k','10 km'],['half','Półmaraton'],['marathon','Maraton']],'10k')
    const dni=lista(r,'Biegi w tygodniu',[3,4,5,6].map(n=>[n,n]),4),start=pole('Data startu','date',{min:dodaj(dzis(),1)})
    const tempo=pole('Tempo na 10 km dziś (min:ss)','text',{pattern:'[0-9]{1,2}:[0-5][0-9]',placeholder:'5:00'}),objetosc=pole('Kilometry w tygodniu dziś','number',{min:.1,max:500,step:'any'})
    const cel=pole('Cel w minutach (opcjonalny)','number',{required:false,min:1,max:1440,step:1})
    przycisk(d,'Ułóż szkic',async()=>{
      if(![nazwa,start,tempo,objetosc,cel].every(p=>p.reportValidity())||!nazwa.value.trim())return 'Uzupełnij dane planu.'
      const [m,s]=tempo.value.split(':').map(Number)
      if(m*60+s<120||m*60+s>1200)return 'Sprawdź tempo na 10 km.'
      let w
      try{w=await api('generujSzkic',{id,nazwa:nazwa.value.trim(),dystans:dystans.value,dataStartu:start.value,dniWTygodniu:+dni.value,tempo:m*60+s,km:objetosc.valueAsNumber,czas:cel.value?cel.valueAsNumber*60:null})}
      catch(e){return odmowa(e,'Ten szkic już powstał z innymi danymi. Odśwież widok i ułóż nowy.')}
      return w.ok?szkic(w.szkic):w.powod
    },'glowny')
  }
  function zPlanu(d){
    el(d,'summary','Zrób szkic z planu zawodnika')
    const {wszyscy}=zespol,id=klucz()
    if(!wszyscy.length)return el(d,'p','Nie masz jeszcze zawodnika ze zgodą na plan.')
    el(d,'p','Przechodzi tylko treść Twojego planu. Wyniki, odczucia i nazwisko zostają przy zawodniku.')
    const r=el(d,'div','','wiersz'),pole=poleW(r,el),kto=lista(r,'Zawodnik',wszyscy.map(a=>[a.id,a.nazwa]))
    const nazwa=pole('Nazwa nowego szkicu','text',{maxLength:80}),od=pole('Od dnia','date',{value:dodaj(poniedzialekPo(dzis()),-7)}),koniec=pole('Do dnia','date',{value:dodaj(poniedzialekPo(dzis()),-1)})
    przycisk(d,'Skopiuj do szkicu',async()=>{
      if(![nazwa,od,koniec].every(p=>p.reportValidity())||!nazwa.value.trim()||od.value>koniec.value)return 'Podaj nazwę i poprawny okres.'
      try{return szkic(await api('szkicZPlanu',{cel:kto.value,id,nazwa:nazwa.value.trim(),od:od.value,do:koniec.value}))}
      catch(e){if(e.message==='404')return 'W tym okresie nie ma Twoich treningów.';return odmowa(e,'Ten szkic już powstał z innych dni. Odśwież widok.')}
    },'glowny')
  }
  function szkic(s,tydzien=0){
    miejsce.replaceChildren()
    const pasek=el(miejsce,'div','','wiersz'),ostatni=Math.floor(Math.max(0,s.dni-1)/7)
    tydzien=Math.min(tydzien,52)
    przycisk(pasek,'Wróć do szkiców',spis)
    el(miejsce,'p','Prywatny szkic · zmiany trafią do kalendarzy dopiero po zatwierdzeniu.')
    el(miejsce,'h2',s.nazwa).style.overflowWrap='anywhere'
    el(miejsce,'p',[ZRODLA[s.zrodlo],ile(s.jednostek,'trening','treningi','treningów'),s.metry?km(s.metry):''].filter(Boolean).join(' · '))
    if(s.uwagi.length){const u=el(miejsce,'details');el(u,'summary','Założenia generatora');for(const t of s.uwagi)el(u,'p',t)}
    const zmien=async(typ,q,co,t=tydzien)=>{
      let w
      try{w=await api(typ,{id:s.id,wersja:s.wersja,...q})}catch(e){
        if(e.message!=='409'&&!['TypeError','TimeoutError'].includes(e.name)&&!['500','502','503','504'].includes(e.message))throw e
        const teraz=await api('warsztat',{id:s.id})
        if(e.message==='409'){
          if(teraz.wersja===s.wersja)return 'Nie zapisano. Sprawdź zajęte dni i treningi. Pola pozostają w formularzu.'
          if(!pasek.querySelector('[data-konflikt]')){
            const b=przycisk(pasek,'Wczytaj aktualny szkic',async()=>{
              if(confirm('Odrzucić niezapisane pola i pobrać bieżącą wersję?'))szkic(await api('warsztat',{id:s.id}),tydzien)
            })
            b.dataset.konflikt=''
          }
          return 'Konflikt zmian. Pola pozostają w formularzu. Skopiuj poprawki przed wczytaniem aktualnego szkicu.'
        }
        if(teraz.wersja===s.wersja)return 'Brak potwierdzenia. Wersja na serwerze bez zmian. Pola pozostają w formularzu.'
        szkic(teraz,tydzien)
        return 'Po przerwie wczytano zmieniony szkic. Porównaj treningi przed kolejną zmianą.'
      }
      szkic(w,t)
      return co
    }
    const wybor=lista(miejsce,'Tydzień szkicu',Array.from({length:Math.min(53,ostatni+2)},(_,i)=>{
      const j=s.jednostki.filter(x=>Math.floor(x.dzien/7)===i),m=j.reduce((n,x)=>n+(x.metry??0),0)
      return [i,'Tydzień '+(i+1)+(j.length?' · '+ile(j.length,'trening','treningi','treningów')+(m?' · '+km(m):''):' · pusty')]
    }),Math.min(tydzien,ostatni+1))
    wybor.onchange=()=>szkic(s,+wybor.value)
    tydzien=+wybor.value
    const wT=s.jednostki.filter(x=>Math.floor(x.dzien/7)===tydzien),spisT=el(miejsce,'div')
    function edytor(d,j){
      const dzien=lista(d,'Dzień tygodnia',Array.from({length:7},(_,i)=>[tydzien*7+i,'Dzień '+(i+1)]),j?.dzien??tydzien*7)
      const pobierz=edytorJednostki(d,j,[...typy,...POZABIEGOWE],{el,lista,przycisk})
      przycisk(d,j?'Zapisz trening':'Dodaj trening',()=>{
        const t=pobierz()
        return t?zmien('jednostkaSzkicu',{nr:j?.nr??null,jednostka:{dzien:+dzien.value,...t}},j?'Zmieniono trening.':'Dodano trening.'):'Uzupełnij dystans, odcinki albo czas.'
      },'glowny')
    }
    for(const j of wT){
      const b=el(spisT,'div','','uwaga')
      b.dataset.jednostkaSzkicu=j.nr
      el(b,'b','Dzień '+(j.dzien%7+1)+' · '+opis(j)).style.overflowWrap='anywhere'
      const d=el(b,'details','','reczny')
      el(d,'summary','Zmień trening')
      edytor(d,j)
      przycisk(b,'Usuń trening',()=>zmien('jednostkaSzkicu',{nr:j.nr,jednostka:null},'Usunięto trening ze szkicu.'))
    }
    if(!wT.length)el(spisT,'p','Ten tydzień jest pusty.')
    const nowy=el(miejsce,'details','','reczny')
    el(nowy,'summary','Dodaj trening do tygodnia')
    edytor(nowy,null)
    if(wT.length){
      const d=el(miejsce,'details','','reczny')
      el(d,'summary','Powiel lub wyczyść tydzień')
      const r=el(d,'div','','wiersz'),pole=poleW(r,el),doT=pole('Do tygodnia','number',{min:1,max:53,step:1,value:Math.min(53,ostatni+2)}),proc=pole('Objętość w procentach','number',{min:30,max:200,step:1,value:100})
      el(d,'p','Zmieniamy dystans i czas. Treningi z odcinkami zostają takie same.','sub')
      podgladKopii(d,proc,wT,el)
      przycisk(d,'Powiel tydzień',()=>doT.reportValidity()&&proc.reportValidity()&&doT.valueAsNumber!==tydzien+1?zmien('tydzienSzkicu',{z:tydzien,do:doT.valueAsNumber-1,procent:proc.valueAsNumber},'Powielono tydzień.',doT.valueAsNumber-1):'Podaj inny tydzień i objętość od 30 do 200 procent.')
      przycisk(d,'Wyczyść ten tydzień',()=>zmien('tydzienSzkicu',{z:tydzien,do:null,procent:100},'Wyczyszczono tydzień.'))
    }
    const sz=el(miejsce,'details','','reczny')
    el(sz,'summary','Wstaw mój szablon')
    sz.ontoggle=async()=>{
      if(!sz.open||sz.dataset.gotowe)return
      sz.dataset.gotowe='1'
      const inne=(await api('warsztat',{})).szkice.filter(x=>x.id!==s.id&&x.jednostek)
      if(!inne.length)return el(sz,'p','Nie masz innych szkiców z treningami.')
      const r=el(sz,'div','','wiersz'),ktory=lista(r,'Szablon',inne.map(x=>[x.id,x.nazwa+' · '+ile(x.jednostek,'trening','treningi','treningów')])),d=lista(r,'Od dnia',Array.from({length:7},(_,i)=>[tydzien*7+i,'Dzień '+(i+1)]))
      przycisk(sz,'Wstaw szablon',()=>zmien('wstawSzablon',{szablon:ktory.value,dzien:+d.value},'Wstawiono szablon.'))
    }
    const usta=el(miejsce,'details')
    el(usta,'summary','Nazwa i usunięcie szkicu')
    const nazwa=poleW(usta,el)('Nowa nazwa','text',{maxLength:80,value:s.nazwa})
    przycisk(usta,'Zmień nazwę',()=>nazwa.value.trim()&&nazwa.value.trim()!==s.nazwa?zmien('nazwijSzkic',{nazwa:nazwa.value.trim()},'Zmieniono nazwę.'):'Podaj inną nazwę.')
    przycisk(usta,'Usuń szkic',async()=>{
      try{await api('usunSzkic',{id:s.id,wersja:s.wersja,aktywny:false})}catch(e){return odmowa(e,STARE)}
      await spis()
      return 'Usunięto szkic. Zatwierdzone plany zostają bez zmian.'
    })
    if(s.jednostek)zatwierdz(el(miejsce,'section','','zapis'),s)
  }
  function zatwierdz(r,s){
    el(r,'h2','Zatwierdź dla zawodników')
    const {wszyscy,grupy}=zespol
    if(!wszyscy.length)return el(r,'p','Nie masz jeszcze zawodnika ze zgodą na plan.')
    const w=el(r,'div','','wiersz'),od=poleW(w,el)('Pierwszy dzień planu','date',{value:s.start&&s.start>=dzis()?s.start:poniedzialekPo(dzis())})
    const tryb=lista(w,'Gdy dzień jest już zajęty',[['dodaj','Dodaj obok'],['pomin','Pomiń ten dzień'],['zastap','Zastąp mój wcześniejszy plan']],'dodaj')
    const osoby=el(r,'fieldset'),pola=new Map()
    el(osoby,'legend','Zawodnicy')
    for(const a of wszyscy){
      const l=el(osoby,'label'),p=Object.assign(document.createElement('input'),{type:'checkbox'})
      l.append(p,' '+a.nazwa+(a.grupy.length?' · '+a.grupy.join(', '):''))
      pola.set(a.id,p)
    }
    for(const g of grupy)przycisk(osoby,'Zaznacz grupę · '+g,()=>{for(const a of wszyscy)if(a.grupy.includes(g))pola.get(a.id).checked=true;decyzja.replaceChildren()})
    r.oninput=()=>decyzja.replaceChildren()
    const pytaj=el(r,'div'),decyzja=el(r,'div')
    przycisk(pytaj,'Sprawdź przed zatwierdzeniem',async()=>{
      decyzja.replaceChildren()
      const kto=[...pola].filter(([,p])=>p.checked).map(([id])=>id)
      if(!od.reportValidity()||!kto.length||kto.length>30)return 'Wybierz dzień i od 1 do 30 osób.'
      const q={id:s.id,od:od.value,kolizje:tryb.value},p=await api('podgladWdrozenia',{...q,osoby:kto}),numer=klucz()
      if(p.wersja!==s.wersja)return STARE
      el(decyzja,'h3',dzienPl(p.od)+' – '+dzienPl(p.do))
      for(const a of p.osoby){
        const b=el(decyzja,'div','','linia')
        el(b,'b',a.nazwa)
        el(b,'span',['nowe treningi · '+a.wstaw,a.odwolaj?'zastąpione · '+a.odwolaj:'',a.pominiete?'pominięte · '+a.pominiete:'',a.wlasne?'własne treningi zawodnika w tych dniach · '+a.wlasne:''].filter(Boolean).join(' · '))
        if(a.zajete.length)el(b,'span','Zajęte dni · '+a.zajete.map(dzienPl).join(', '))
        if(a.zostaja.length)el(b,'span','Bez zmian, bo to dzisiejszy dzień albo zawodnik już to zrobił · '+a.zostaja.map(dzienPl).join(', '))
        if(a.twarde.length)el(b,'span','Nie da się dodać · '+a.twarde.map(x=>dzienPl(x.data)+' '+x.typ).join(', ')+'. W tym dniu jest dzień wolny, taka sama jednostka albo druga mobilność.')
      }
      if(p.osoby.some(a=>a.twarde.length))return 'Wybierz pominięcie albo zastąpienie zajętych dni.'
      if(!p.osoby.some(a=>a.wstaw))return 'Nie ma czego dodać. Sprawdź pierwszy dzień planu.'
      const adresaci=p.osoby.map(a=>a.nazwa).join(', ')
      el(decyzja,'p','Plan „'+s.nazwa+'” · '+adresaci)
      przycisk(decyzja,'Zatwierdź plan',async()=>{
        if(!confirm('Przypisać plan „'+s.nazwa+'” od '+dzienPl(p.od)+'?\n'+adresaci+'\n'+tryb.selectedOptions[0].textContent))return 'Anulowano. Szkic pozostał bez zmian.'
        let w
        try{w=await api('wdrozPlan',{...q,klucz:numer,wersja:s.wersja,osoby:p.osoby.map(a=>({cel:a.cel,wersja:a.wersja}))})}
        catch(e){decyzja.replaceChildren();return odmowa(e,'Plan któregoś zawodnika zmienił się po sprawdzeniu. Nic nie zapisano. Sprawdź ponownie.')}
        await spis()
        return 'Plan jest w kalendarzu. Treningów · '+w.wstawiono+'.'
      },'glowny')
    })
  }
  await spis()
  poWczytaniu?.(spis)
}

export async function widokNotatek(cel,{root,el,przycisk,lista,api,poWczytaniu}){
  const miejsce=el(root,'div')
  async function pokaz(){
    const n=await api('notatkiTrenera',{cel}),b=await api('blokiPlanu',{cel})
    if(!miejsce.isConnected)return
    miejsce.replaceChildren()
    const zmien=async(typ,q,co)=>{
      try{await api(typ,{cel,...q})}catch(e){const t=odmowa(e,typ==='zapiszBlok'?'Bloki nie mogą na siebie nachodzić, a wersja musi być aktualna.':STARE);if(typ!=='zapiszBlok')await pokaz();return t}
      await pokaz()
      return co
    }
    el(miejsce,'h2',n.podopieczny)
    el(miejsce,'h2','Bloki planu')
    blokiLista(miejsce,b.bloki,{el},(r,x)=>{
      const d=el(r,'details','','reczny')
      el(d,'summary','Zmień blok')
      edytorBloku(d,x)
      przycisk(d,'Usuń blok',()=>zmien('usunBlok',{id:x.id,wersja:x.wersja},'Usunięto blok. Treningi w kalendarzu zostają.'))
    })
    function edytorBloku(d,x){
      const id=x?.id??klucz(),r=el(d,'div','','wiersz'),pole=poleW(r,el),nazwa=pole('Nazwa bloku','text',{maxLength:60,value:x?.nazwa??''}),rodzaj=lista(r,'Rodzaj bloku',b.rodzaje.map(t=>[t,t]),x?.rodzaj??b.rodzaje[0])
      const start=b.bloki.length?dodaj(b.bloki.at(-1).do,1):poniedzialekPo(dzis())
      const od=pole('Początek bloku','date',{value:x?.od??start}),koniec=pole('Koniec bloku','date',{value:x?.do??dodaj(start,27)}),cel=pole('Kilometry biegu na tydzień (opcjonalnie)','number',{required:false,min:.1,max:500,step:'any',value:x?.metryTygodnia?x.metryTygodnia/1000:''})
      if(rozneCele(x))el(d,'p','Cele tygodni · '+celeSlowem(x)+'. Nowa nazwa, rodzaj i przesunięcie całego bloku ich nie zmieniają. Inna liczba kilometrów albo inna długość bloku zastąpi je jednym celem.')
      przycisk(d,x?'Zapisz blok':'Dodaj blok',()=>{
        if(![nazwa,od,koniec,cel].every(p=>p.reportValidity())||!nazwa.value.trim()||od.value>koniec.value)return 'Podaj nazwę i poprawny okres.'
        const q={od:od.value,do:koniec.value,metryTygodnia:cel.value?Math.round(cel.valueAsNumber*1000):null}
        if(zmianaCelow(x,q)&&!confirm('Zastąpić cele tygodni ('+celeSlowem(x)+') jednym celem'+(q.metryTygodnia?' '+km(q.metryTygodnia)+' na tydzień':'')+'?'))return 'Nie zapisano. Cele tygodni zostają.'
        return zmien('zapiszBlok',{id,wersja:x?.wersja??0,nazwa:nazwa.value.trim(),rodzaj:rodzaj.value,...q},x?'Zmieniono blok.':'Dodano blok.')
      },'glowny')
    }
    const nb=el(miejsce,'details','','reczny')
    el(nb,'summary','Nowy blok')
    edytorBloku(nb,null)
    el(miejsce,'h2','Notatki')
    el(miejsce,'p','Zawodnik nie widzi notatek na ekranie. Ma jednak prawo dostępu do danych o sobie, więc może je otrzymać: trafiają do kopii jego danych. Nie zapisuj tu informacji o zdrowiu ani danych innych osób.','sub')
    // Widoczne znaczniki są częścią tekstu. Zapis nadal wymaga decyzji trenera.
    const tagi=['Start','Cel','Życie','Strategia','Inne']
    const filtr=lista(miejsce,'Kategoria notatki',[['','Wszystkie'],...tagi.map(t=>[t,t])])
    const karty=[]
    const liczba=el(miejsce,'output')
    filtr.onchange=()=>{
      let ile=0
      for(const [r,t] of karty){
        r.hidden=!!filtr.value&&!t.includes('#'+filtr.value)
        if(!r.hidden)ile++
      }
      liczba.textContent=ile?'Notatki · '+ile:'Brak notatek w tej kategorii.'
    }
    function edytorNotatki(d,x){
      const id=x?.id??klucz(),dzien=poleW(d,el)('Dzień notatki','date',{value:x?.dzien??dzis()}),t=Object.assign(el(el(d,'label','Treść notatki'),'textarea'),{maxLength:1500,rows:4,value:x?.tekst??'',required:true})
      const pas=el(d,'div','','wiersz')
      el(d,'small','Kategoria pojawi się w treści jako znacznik. Możesz go usunąć przed zapisem.')
      for(const nazwa of tagi){
        const b=el(pas,'button','#'+nazwa)
        b.type='button'
        b.onclick=()=>{
          const tag='#'+nazwa
          if(!t.value.split(/\s+/).includes(tag)){
            if(t.value.length+tag.length+1>t.maxLength){t.setCustomValidity('Skróć tekst, aby dodać kategorię.');t.reportValidity();t.setCustomValidity('');return}
            t.value=tag+' '+t.value
            t.dispatchEvent(new Event('input',{bubbles:true}))
          }
          t.focus()
        }
      }
      przycisk(d,x?'Zapisz zmianę notatki':'Dodaj notatkę',()=>dzien.reportValidity()&&t.value.trim()?zmien('zapiszNotatke',{id,wersja:x?.wersja??0,dzien:dzien.value,tekst:t.value.trim()},x?'Zmieniono notatkę.':'Dodano notatkę.'):'Wpisz treść notatki.','glowny')
    }
    const nn=el(miejsce,'details','','reczny')
    el(nn,'summary','Nowa notatka')
    edytorNotatki(nn,null)
    for(const x of n.notatki){
      const r=el(miejsce,'section','','zapis')
      r.dataset.notatka=x.id
      karty.push([r,x.tekst.split(/\s+/)])
      el(r,'b',dzienPl(x.dzien))
      const t=el(r,'p',x.tekst)
      t.style.whiteSpace='pre-line'
      t.style.overflowWrap='anywhere'
      const d=el(r,'details','','reczny')
      el(d,'summary','Zmień notatkę')
      edytorNotatki(d,x)
      przycisk(d,'Usuń notatkę',()=>zmien('usunNotatke',{id:x.id,wersja:x.wersja},'Usunięto notatkę.'))
    }
    filtr.onchange()

    el(miejsce,'h2','Grupy')
    for(const g of n.grupy)przycisk(miejsce,'Usuń z grupy · '+g,()=>zmien('ustawGrupe',{grupa:g,nalezy:false},'Usunięto z grupy.'))
    const r=el(miejsce,'div','','wiersz'),grupa=poleW(r,el)('Dodaj do grupy','text',{maxLength:40}),podpowiedzi=el(r,'datalist')
    podpowiedzi.id='grupy-trenera'
    grupa.setAttribute('list',podpowiedzi.id)
    for(const g of n.wszystkieGrupy)el(podpowiedzi,'option').value=g
    przycisk(r,'Zapisz grupę',()=>grupa.value.trim()?zmien('ustawGrupe',{grupa:grupa.value.trim(),nalezy:true},'Dodano do grupy.'):'Podaj nazwę grupy.')
  }
  await pokaz()
  poWczytaniu?.(pokaz)
}
// Blok z sezonu ma osobny cel na każdy tydzień. Średnia z nich nie jest celem żadnego.
const rozneCele=b=>!!b?.celeTygodni&&new Set(b.celeTygodni).size>1
const celeSlowem=b=>b.celeTygodni.map(m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:1})).join(' / ')+' km'
export const zmianaCelow=(b,q)=>rozneCele(b)&&(q.metryTygodnia!==b.metryTygodnia||Date.parse(q.do)-Date.parse(q.od)!==Date.parse(b.do)-Date.parse(b.od))
export function blokiLista(root,bloki,{el},wiecej=()=>{}){
  for(const x of bloki){
    const r=el(root,'section','','zapis')
    r.dataset.blok=x.nazwa
    el(r,'b',x.nazwa+' · '+x.rodzaj).style.overflowWrap='anywhere'
    el(r,'p',dzienPl(x.od)+' – '+dzienPl(x.do)+' · tygodni '+x.tygodni.toLocaleString('pl-PL')+(rozneCele(x)?' · cele tygodni '+celeSlowem(x)+' biegu':x.metryTygodnia?' · cel '+km(x.metryTygodnia)+' biegu na tydzień':''))
    porownanie(r,x.grupy,{el})
    if(x.celMetry)el(r,'p','Cel bloku · '+km(x.celMetry)+' / w planie · '+km(x.grupy.bieg.plan.metry)+' / wykonano · '+km(x.grupy.bieg.metry))
    planRaportu(r,x.plan,{el})
    wiecej(r,x)
  }
  if(!bloki.length)el(root,'p','Nie ma jeszcze bloków.')
}
