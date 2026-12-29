import {planyStartow,planStartu} from './widok-wyscigu.mjs'
import {wykresStartow} from './widok-osoby.mjs'
import {pusty} from './signature.mjs'
import {klucz,czas,km,dzienPl,ile} from './widok-planu.mjs'
import {DYSTANSE,nazwaDystansu,zCzasu,poleCzasu,dzienRok,przygotowanie,naglowekPrzygotowan} from './widok-samodzielny.mjs'

// Wybór dystansu startu. Zwraca metry albo null, gdy pole jest niepełne.
export function wyborDystansu(r,metry,{el,lista},domyslny='wybierz'){
  const opcje=[['wybierz','Wybierz dystans'],['400','400 m'],['800','800 m'],['1609','1 mila (1609 m)'],...DYSTANSE]
  const znany=opcje.some(d=>d[0]===String(metry))
  const w=lista(r,'Dystans startu',opcje,metry?znany?String(metry):'':domyslny)
  w.setAttribute?.('aria-label','Dystans startu')
  const inny=Object.assign(el(el(r,'label','Dystans w km'),'input'),{type:'text',inputMode:'decimal',maxLength:10,value:metry&&!znany?metry/1000:''})
  const opis=el(r,'output')
  const wartosc=()=>{
    if(w.value==='wybierz')return null
    if(w.value)return Number(w.value)
    const v=inny.value.trim().replace(',','.')
    if(!/^\d{1,4}(?:\.\d{1,4})?$/.test(v))return null
    const m=Math.round(Number(v)*1000)
    return m>=100&&m<=1000000?m:null
  }
  const ustaw=()=>{
    inny.parentElement.hidden=w.value!==''
    const m=wartosc()
    opis.textContent=m?'Do zapisu · '+m+' m ('+(m/1000).toLocaleString('pl-PL')+' km)'+(m===21098?' · półmaraton 21,0975 km po zaokrągleniu':''):'Wybierz dystans lub wpisz kilometry. Zaokrąglamy do metra.'
  }
  w.onchange=inny.oninput=ustaw
  ustaw()
  return ()=>wartosc()||null
}

const STANY=[['plan','Planuję start'],['zapisany','Zapisany'],['ukończony','Ukończony'],['DNF','Bez ukończenia (DNF)'],['DNS','Nie wystartowałem / nie wystartowałam (DNS)'],['rezygnacja','Rezygnacja']]
const nazwaStanu=s=>STANY.find(x=>x[0]===s)[1]
const zeZnakiem=s=>(s<0?'−':'+')+czas(Math.abs(s))
const tempo=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' min/km'

// Kalendarz zawodów organizacji. Zawodnik zapisuje się tu w One, a zgłoszenie u organizatora robi sam.
export async function widokZawodow({root,el,przycisk,lista,api},poZmianie=()=>{}){
  const miejsce=el(root,'section')
  miejsce.dataset.zawody=''
  const zmien=async(typ,q,co)=>{
    try{await api(typ,q)}catch(e){if(!['404','409'].includes(e.message))throw e;await pokaz();return 'Kalendarz zmienił się w innym oknie. Sprawdź go i spróbuj ponownie.'}
    await pokaz()
    await poZmianie()
    return co
  }
  function edytor(d,w){
    const id=w?.id??klucz(),r=el(d,'div','','wiersz'),pole=(o,typ,a)=>Object.assign(el(el(r,'label',o),'input'),{type:typ,...a})
    const nazwa=pole('Nazwa zawodów','text',{required:true,maxLength:120,value:w?.nazwa??''}),dzien=pole('Dzień zawodów','date',{required:true,min:'2000-01-01',max:'2099-12-31',value:w?.dzien??''})
    const miejsceZ=pole('Miejsce (opcjonalnie)','text',{maxLength:120,value:w?.miejsce??''}),strona=pole('Strona organizatora (opcjonalnie)','url',{maxLength:300,placeholder:'https://',value:w?.strona??''})
    const dystanse=pole('Dystanse w km, po przecinku ze spacją','text',{maxLength:120,placeholder:'5, 10, 21,098',value:(w?.dystanse??[]).map(m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:3,useGrouping:false})).join(', ')})
    const zapisz=(stan,co)=>{
      if(![nazwa,dzien,strona].every(p=>p.reportValidity())||!nazwa.value.trim())return 'Podaj nazwę i dzień zawodów.'
      const m=dystanse.value.trim()?dystanse.value.trim().split(/[;,]\s+/).map(x=>/^\d{1,3}([.,]\d{1,3})?$/.test(x.trim())?Math.round(Number(x.trim().replace(',','.'))*1000):NaN):[]
      if(m.some(x=>!(x>=100)))return 'Wpisz dystanse w kilometrach, na przykład 5, 10, 21,098.'
      return zmien('zapiszZawody',{id,wersja:w?.wersja??0,nazwa:nazwa.value.trim(),dzien:dzien.value,miejsce:miejsceZ.value.trim()||null,strona:strona.value.trim()||null,dystanse:[...new Set(m)].sort((a,b)=>a-b),stan},co)
    }
    przycisk(d,w?'Zapisz zmiany':'Dodaj zawody',()=>zapisz(w?.stan??'ogłoszone',w?'Zapisano zmiany.':'Dodano zawody.'),'glowny')
    if(w)przycisk(d,w.stan==='odwołane'?'Przywróć zawody':'Oznacz jako odwołane',()=>zapisz(w.stan==='odwołane'?'ogłoszone':'odwołane',w.stan==='odwołane'?'Zawody przywrócone.':'Zawody oznaczone jako odwołane. Zapisani zobaczą to przy swoim starcie.'))
  }
  function zapisy(b,w){
    const d=el(b,'details','','reczny')
    el(d,'summary','Zapisz się · '+w.nazwa)
    const r=el(d,'div','','wiersz'),wybor=w.dystanse.length?lista(r,'Dystans',[['','Wybierz dystans'],...w.dystanse.map(m=>[String(m),nazwaDystansu(m)])]):null,wlasny=wybor?null:wyborDystansu(r,null,{el,lista}),id=klucz()
    const docelowy=poleCzasu(r,'Docelowy czas (opcjonalny)',null,{el})
    el(d,'p','To Twój zapis w One. U organizatora zgłoś się osobno.','sub')
    przycisk(d,'Zapisz się',()=>{
      const metry=wybor?+wybor.value:wlasny()
      if(!metry||!docelowy.reportValidity())return 'Podaj dystans.'
      const c=docelowy.value?zCzasu(docelowy.value):null
      if(c!==null&&(c/metry*1000<120||c/metry*1000>1800))return 'Ten czas nie pasuje do dystansu. Dłuższy czas wpisz razem z sekundami, na przykład 1:45:10.'
      return zmien('zapiszSie',{id,zawody:w.id,metry,cel:c},'Zapisano. Start jest na Twojej liście.')
    },'glowny')
  }
  async function pokaz(){
    const x=await api('kalendarzZawodow',{})
    if(!miejsce.isConnected)return
    miejsce.replaceChildren()
    el(miejsce,'h2','Kalendarz zawodów')
    const trener=x.zawody.some(w=>w.zapisani)||root.dataset.ekran==='Zawody'
    if(trener)el(miejsce,'p','Kalendarz widzą wszyscy zawodnicy i trenerzy organizacji. Pod zawodami widzisz swoich podopiecznych, którzy dali Ci zgodę na plan.')
    if(!x.zawody.length)el(miejsce,'p',trener?'Kalendarz jest pusty. Dodaj pierwsze zawody.':'Trener nie dodał jeszcze zawodów. Własny start dodasz wyżej.')
    for(const w of x.zawody){
      const b=el(miejsce,'section','','zapis')
      b.dataset.zawodyNazwa=w.nazwa
      el(b,'h3',w.nazwa+(w.stan==='odwołane'?' · odwołane':'')).style.overflowWrap='anywhere'
      el(b,'p',[dzienRok(w.dzien),w.miejsce,w.dystanse.map(nazwaDystansu).join(', ')].filter(Boolean).join(' · '))
      if(w.strona){
        const a=el(b,'a','Strona organizatora · '+new URL(w.strona).hostname)
        a.href=w.strona
        a.target='_blank'
        a.rel='noopener noreferrer'
      }
      if(trener){
        el(b,'p',w.zapisani.length?'Podopieczni · '+w.zapisani.map(z=>z.nazwa+' ('+nazwaDystansu(z.metry)+', '+nazwaStanu(z.stan).toLowerCase()+')').join(', '):'Żaden z podopiecznych nie jest zapisany.','sub')
        if(w.skad==='one'){const d=el(b,'details','','reczny');el(d,'summary','Zmień zawody');edytor(d,w)}
      }else if(w.moj)el(b,'p','Twój start · '+nazwaStanu(w.moj.stan).toLowerCase())
      else if(w.stan==='ogłoszone')zapisy(b,w)
    }
    if(trener){const d=el(miejsce,'details','','reczny');el(d,'summary','Dodaj zawody');edytor(d,null)}
  }
  await pokaz()
}

// Statystyki własnych startów i kilometrów. Każda liczba ma podane źródło, a brak danych nie jest zerem.
export async function widokStatystyk(cel,{root,el,przycisk,lista,api}){
  const zakres=cel?{cel}:{},x=await api('statystykiStartow',zakres),b=el(root,'section')
  b.dataset.statystyki=''
  el(b,'h2','Statystyki startów')
  if(!x.dystanse.length&&!x.lata.length)el(b,'p',cel?'Nie ma jeszcze zapisanych wyników.':'Wpisz wynik przy swoim starcie, a zobaczysz tu porównania.')
  if(x.bezWyniku)el(b,'p','Minione starty bez wpisanego wyniku · '+x.bezWyniku,'uwaga')
  if(x.rekordy.length){
    el(b,'h3','Rekordy życiowe')
    const r=el(b,'div','','zapis'),SKAD={zawody:'wynik z zawodów',dziennik:'bieg z dziennika',wpisany:'wpisany ręcznie',odcinek:'odcinek treningu'}
    r.dataset.rekordyZyciowe=''
    for(const w of x.rekordy){const l=el(r,'div','','linia');el(l,'b',w.dystans+' · '+czas(w.czas));el(l,'span',[SKAD[w.skad],w.nazwa,w.dzien?dzienRok(w.dzien):'bez daty'].filter(Boolean).join(' · '))}
  }
  wykresStartow(b,x)
  if(x.dystanse.length)el(b,'h3','Wyniki według dystansu')
  for(const d of x.dystanse){
    const r=el(b,'div','','zapis')
    r.dataset.dystansStartow=d.metry
    el(r,'h3',nazwaDystansu(d.metry))
    el(r,'p',['startów · '+d.starty.length,'najlepszy · '+czas(d.najlepszy),'ostatni · '+czas(d.ostatni)+(d.zmiana===undefined?'':d.zmiana===0?' (tak samo jak poprzednio)':' ('+zeZnakiem(d.zmiana)+' do poprzedniego)')].join(' / '))
    for(const w of [...d.starty].reverse()){
      const l=el(r,'div','','linia')
      el(l,'b',czas(w.wynik)+' · '+tempo(Math.round(w.wynik/d.metry*1000)))
      el(l,'span',[dzienRok(w.dzien),w.nazwa,w.wynik===d.najlepszy?'najlepszy':zeZnakiem(w.wynik-d.najlepszy)+' do najlepszego',w.cel?'cel '+czas(w.cel)+(w.wynik<=w.cel?' osiągnięty':' nieosiągnięty'):'',w.skad==='organizator'?'potwierdzony przez organizatora w BiegaMy.run':''].filter(Boolean).join(' · ')).style.overflowWrap='anywhere'
    }
    const swoje=d.starty.filter(w=>w.id)
    if(swoje.length>1){
      const p=el(r,'details','','reczny')
      el(p,'summary','Porównaj dwa starty')
      const opcje=[...swoje].reverse().map(w=>[w.id,dzienRok(w.dzien)+' · '+w.nazwa]),w1=lista(p,'Pierwszy start',opcje,opcje[1][0]),w2=lista(p,'Drugi start',opcje,opcje[0][0])
      przycisk(p,'Porównaj',async()=>{
        wynik.replaceChildren()
        if(w1.value===w2.value)return 'Wybierz dwa różne starty.'
        const z=await api('porownajStarty',{...zakres,a:w1.value,b:w2.value}),[s1,s2]=z.starty
        for(const s of z.starty){
          const l=el(wynik,'div','','linia')
          el(l,'b',dzienRok(s.dzien)+' · '+czas(s.wynik)+' · '+tempo(s.tempo))
          el(l,'span',z.tygodni+' tygodni przed startem · '+(s.przed?km(s.przed.metry)+', '+ile(s.przed.biegow,'bieg','biegi','biegów')+', najdłuższy '+km(s.przed.najdluzszy):'dziennik nie obejmuje tego okresu'))
        }
        el(wynik,'p','Różnica · '+(s2.wynik===s1.wynik?'ten sam czas':zeZnakiem(s2.wynik-s1.wynik)+' w późniejszym starcie')+'. Trasy, pogody i przewyższeń One nie porównuje.')
      })
      const wynik=el(p,'div')
      wynik.dataset.porownanie=''
    }
  }
  if(x.bezCzasu)el(b,'p','Ukończone bez wpisanego czasu · '+x.bezCzasu)
  if(x.lata.length){
    el(b,'h3','Rok po roku')
    const r=el(b,'div','','zapis')
    for(const w of x.lata){const l=el(r,'div','','linia');el(l,'b',w.rok+' · ukończone '+w.ukonczone);el(l,'span',[km(w.metry)+' na zawodach',w.dnf?'DNF '+w.dnf:'',w.dns?'DNS '+w.dns:'',w.celow?'cele osiągnięte '+w.osiagniete+' z '+w.celow:''].filter(Boolean).join(' · '))}
  }
  const g=x.bieganie
  if(!g)return
  el(b,'h3','Bieganie w '+g.rok+' i '+g.pop)
  const r=el(b,'div','','zapis'),opis=(w,z=true)=>!w?'brak danych':km(w.metry)+' · '+ile(w.biegow,'bieg','biegi','biegów')+(z&&w.czas?' · '+czas(w.czas):'')+(w.bezDystansu?' · bez dystansu '+w.bezDystansu:'')
  r.dataset.bieganie=''
  for(const [n,w] of [[g.rok+' do dziś',g.teraz],[g.pop+' do tego samego dnia',g.poprzednio]]){const l=el(r,'div','','linia');el(l,'b',n);el(l,'span',opis(w))}
  if(g.pierwszy>g.pop+'-01-01')el(r,'p','Dziennik zaczyna się '+dzienRok(g.pierwszy)+'. Wcześniejszych biegów w tym porównaniu nie ma.','sub')
  const d=el(r,'details')
  el(d,'summary','Miesiąc po miesiącu')
  for(const m of g.miesiace){
    if(!m.teraz&&!m.poprzednio)continue
    const l=el(d,'div','','linia')
    el(l,'b',new Date('2026-'+m.miesiac+'-15T12:00Z').toLocaleDateString('pl-PL',{month:'long'}))
    el(l,'span',g.rok+' · '+(m.teraz?opis(m.teraz,false):g.rok+'-'+m.miesiac>x.dzis.slice(0,7)?'jeszcze przed nami':'brak danych'))
    el(l,'span',g.pop+' · '+opis(m.poprzednio,false))
  }
}

// Zawody i cele startowe: jedna lista na koncie. Trener widzi ją tylko do odczytu, w okresie swojej zgody na plan.
export async function widokStartow(cel,{root,el,przycisk,lista,api},generator){
  let plany=new Map()
  const miejsce=el(root,'section')
  const zmien=async(typ,q,co)=>{
    try{await api(typ,q)}catch(e){if(!['404','409'].includes(e.message))throw e;await pokaz();return 'Dane zmieniły się w innym oknie. Sprawdź je i spróbuj ponownie.'}
    await pokaz()
    await reszta()
    return co
  }
  function edytor(d,w){
    const id=w?.id??klucz(),r=el(d,'div','','wiersz'),pole=(o,typ,a)=>Object.assign(el(el(r,'label',o),'input'),{type:typ,...a})
    const nazwa=pole('Nazwa zawodów','text',{required:true,maxLength:120,value:w?.nazwa??''}),dzien=pole('Dzień startu','date',{required:true,min:'2000-01-01',max:'2099-12-31',value:w?.dzien??''})
    const dystans=wyborDystansu(r,w?.metry,{el,lista}),docelowy=poleCzasu(r,'Docelowy czas startu (opcjonalny)',w?.cel,{el})
    przycisk(d,w?'Zapisz start':'Dodaj start',()=>{
      const metry=dystans()
      if(![nazwa,dzien,docelowy].every(p=>p.reportValidity())||!nazwa.value.trim())return 'Sprawdź nazwę i dzień zawodów.'
      if(!metry){
        const pole=r.querySelector('select')
        const brak=pole.value==='wybierz'
        const cel=brak?pole:r.querySelector('input[inputmode=decimal]')
        requestAnimationFrame(()=>cel?.isConnected&&cel.focus())
        return brak?'Wybierz dystans startu i ponownie dodaj zawody.':'Wpisz dystans od 0,1 do 1000 km.'
      }
      const c=docelowy.value?zCzasu(docelowy.value):null
      if(c!==null&&(c/metry*1000<120||c/metry*1000>1800))return 'Ten czas nie pasuje do dystansu. Dłuższy czas wpisz razem z sekundami, na przykład 1:45:10.'
      return zmien('zapiszStart',{id,wersja:w?.wersja??0,nazwa:nazwa.value.trim(),dzien:dzien.value,metry,cel:c},w?'Zmieniono start.':'Dodano start.')
    },'glowny')
  }
  // Wynik wpisuje zawodnik. Po dniu startu pokazujemy najpierw ukończenie, a przed nim tylko zapis i rezygnację.
  function wynik(b,w,x){
    const d=el(b,'details','','reczny'),po=w.dzien<=x.dzis
    el(d,'summary',po?'Wpisz wynik':'Zapis i rezygnacja').setAttribute('aria-label',(po?'Wpisz wynik · ':'Zapis i rezygnacja · ')+w.nazwa)
    const r=el(d,'div','','wiersz'),stan=lista(r,'Co ze startem',STANY.filter(s=>po||!['ukończony','DNF','DNS'].includes(s[0])),po&&['plan','zapisany'].includes(w.stan)?'ukończony':w.stan)
    const pole=poleCzasu(r,'Wynik (opcjonalny)',w.wynik,{el}),ustaw=()=>{pole.parentElement.hidden=stan.value!=='ukończony'}
    stan.onchange=ustaw
    ustaw()
    przycisk(d,'Zapisz stan startu',()=>{
      const c=stan.value==='ukończony'&&pole.value?zCzasu(pole.value):null
      if(stan.value==='ukończony'&&!pole.reportValidity())return 'Podaj czas w formacie 45:30 albo 1:45:10.'
      if(c!==null&&(c/w.metry*1000<120||c/w.metry*1000>1800))return 'Ten czas nie pasuje do dystansu. Dłuższy czas wpisz razem z sekundami, na przykład 1:45:10.'
      return zmien('zapiszWynik',{id:w.id,wersja:w.wersja,stan:stan.value,wynik:c},'Zapisano stan startu.')
    },'glowny')
  }
  function karta(r,w,x){
    const b=el(r,'section','','zapis'),p=x.przygotowania.find(z=>z.id===w.id),dys=DYSTANSE.find(d=>d[0]===String(w.metry))
    b.dataset.start=w.nazwa
    el(b,'h3',w.nazwa).style.overflowWrap='anywhere'
    el(b,'p',[dzienRok(w.dzien),nazwaDystansu(w.metry),w.cel?'cel '+czas(w.cel):''].filter(Boolean).join(' · '))
    if(w.stan!=='plan')el(b,'p',nazwaStanu(w.stan)+(w.wynik?' · '+czas(w.wynik)+' · '+tempo(Math.round(w.wynik/w.metry*1000)):w.stan==='ukończony'?' · bez wpisanego czasu':''))
    if(w.zmiana){
      el(b,'p',w.zmiana.stan==='odwołane'?'Te zawody są oznaczone w kalendarzu jako odwołane.':'W kalendarzu jest nowy termin · '+dzienRok(w.zmiana.dzien),'uwaga')
      if(!cel&&w.zmiana.stan!=='odwołane')przycisk(b,'Przyjmij nowy termin',()=>zmien('przyjmijTermin',{id:w.id,wersja:w.wersja},'Zmieniono termin startu. Plan treningów zostaje bez zmian.'))
    }
    if(p){naglowekPrzygotowan(b,p,w,x.prognozy,cel,{el});przygotowanie(b,p,{el})}
    if(!cel||plany.has(w.id))planStartu(b,w,plany.get(w.id),{el,przycisk,lista,api},pokaz,{cel,dzis:x.dzis})
    if(cel)return
    if(p&&dys?.[2]&&w.dzien>x.dzis)przycisk(b,'Ułóż plan do startu',()=>generator({dystans:dys[2],data:w.dzien,cel:w.cel})).setAttribute('aria-label','Ułóż plan do startu · '+w.nazwa)
    wynik(b,w,x)
    const d=el(b,'details','','reczny')
    el(d,'summary','Zmień start')
    edytor(d,w)
    let pewny=false
    const u=przycisk(b,'Usuń start',()=>{
      if(!pewny){pewny=true;u.textContent='Usuń na pewno';return 'Kliknij jeszcze raz, żeby usunąć ten start. Plan treningów zostanie.'}
      return zmien('usunStart',{id:w.id,wersja:w.wersja},'Usunięto start.')
    })
    u.setAttribute('aria-label','Usuń start · '+w.nazwa)
  }
  // Zapis albo cel z BiegaMy.run bez dystansu. Pola nie podpowiadamy, bo z nazwy nie wiadomo, ile to kilometrów.
  function uzupelnij(c){
    const d=el(miejsce,'details','','reczny')
    d.dataset.dawnyCel=c.nazwa
    el(d,'summary','Uzupełnij dystans · '+c.nazwa+' · '+dzienRok(c.dzien)).style.overflowWrap='anywhere'
    el(d,'p',(c.stan==='zapisany'?'To Twój zapis':'To Twój cel')+' z BiegaMy.run. Nie było przy nim dystansu, a bez niego start nie ma przygotowań ani porównań.','sub')
    const dystans=wyborDystansu(el(d,'div','','wiersz'),null,{el,lista},'')
    przycisk(d,'Dodaj do moich startów',()=>{
      const metry=dystans()
      if(!metry)return 'Podaj dystans.'
      return c.zawody?zmien('zapiszSie',{id:c.id,zawody:c.zawody,metry,cel:null},'Dodano start.'):zmien('zapiszStart',{id:c.id,wersja:0,nazwa:c.nazwa,dzien:c.dzien,metry,cel:null},'Dodano start.')
    },'glowny')
  }
  async function pokaz(){
    const [x,p]=await Promise.all([api('mojeStarty',cel?{cel}:{}),planyStartow(api,cel)])
    plany=p
    if(!miejsce.isConnected)return
    miejsce.replaceChildren()
    el(miejsce,'h2',cel?x.podopieczny+' · cele startowe':'Moje cele startowe')
    el(miejsce,'p',cel?'Widzisz starty zapisane w okresie Twojej zgody na plan.':'Dodaj zawody, do których się przygotowujesz. Trener zobaczy je, jeśli ma Twoją zgodę na plan.')
    const przed=x.starty.filter(w=>w.dzien>=x.dzis),po=x.starty.filter(w=>w.dzien<x.dzis).reverse()
    if(!cel&&root.pf&&x.starty.some(w=>w.stan==='ukończony'&&w.wynik)){
      const podsumowanie=el(miejsce,'div','','zapis')
      el(podsumowanie,'p','Wyniki zawodów liczą się do rekordów startowych. Przed dodaniem biegu sprawdź dziennik. Medale mają osobne warunki.')
      const skroty=el(podsumowanie,'div','','wiersz')
      // Zwykła nawigacja. Wrapper operacji danych czasowo blokuje interakcje w root.
      const krok=(opis,fn)=>{
        const b=el(skroty,'button',opis)
        b.type='button'
        b.onclick=fn
      }
      krok('Zobacz statystyki startów',()=>{
        const naglowek=nizej.querySelector('[data-statystyki] h2')
        if(naglowek){naglowek.tabIndex=-1;naglowek.focus();naglowek.scrollIntoView({block:'center'})}
      })
      for(const [etykieta,trasa] of [['Sprawdź dziennik','Dziennik treningów'],['Warunki medali','Odznaki']]){
        if(root.pf.trasy.includes(trasa))krok(etykieta,()=>root.pf.idz(trasa))
      }
      // Kronika to akcja Soul, a nie samodzielna trasa sekcja().
      if(api.soul){
        const kontener=el(podsumowanie,'div')
        const otworz=przycisk(skroty,'Otwórz kronikę',async()=>{
          const soul=api.soul
          const {kronika}=await import('./miasto/kronika.mjs')
          if(!soul||api.soul!==soul||!kontener.isConnected)return
          kontener.replaceChildren()
          const karta=el(kontener,'section','','so-karta')
          const tytul=el(karta,'h3','Moja kronika')
          const zamknij=el(karta,'button','Zamknij kronikę')
          zamknij.type='button'
          zamknij.onclick=()=>{kontener.replaceChildren();otworz.focus()}
          await kronika(karta,soul)
          if(karta.isConnected&&root.pf&&api.soul===soul){
            tytul.dataset.wybrany=''
            root.pf.fokus=tytul
          }
        })
      }
    }
    for(const w of przed)karta(miejsce,w,x)
    if(!przed.length)pusty(miejsce,{znak:'puchar',tytul:'Nie ma zaplanowanych startów.'})
    for(const c of x.dawneCele??[])uzupelnij(c)
    if(!cel){const d=el(miejsce,'details','','reczny');d.dataset.dodajStart='';el(d,'summary','Dodaj start');edytor(d,null)}
    if(po.length){
      const d=el(miejsce,'details')
      el(d,'summary','Historia startów · '+po.length)
      const dystanse=[...new Set(po.map(w=>w.metry))].sort((a,b)=>a-b),karty=[]
      if(dystanse.length>1){
        const f=lista(d,'Pokaż dystans',[['','Wszystkie'],...dystanse.map(m=>[String(m),nazwaDystansu(m)])])
        f.onchange=()=>{for(const [k,w] of karty)k.hidden=f.value!==''&&f.value!==String(w.metry)}
      }
      for(const w of po){const k=el(d,'div');karty.push([k,w]);karta(k,w,x)}
    }
  }
  const nizej=el(root,'div')
  async function reszta(){
    const n=el(root,'div'),s={root:n,el,przycisk,lista,api}
    n.remove()
    nizej.replaceChildren(n)
    if(!cel)await widokZawodow(s,async()=>{await pokaz();await statystyki()})
    const st=el(n,'div'),statystyki=async()=>{st.replaceChildren();await widokStatystyk(cel,{...s,root:st})}
    await statystyki()
  }
  await pokaz()
  await reszta()
}
