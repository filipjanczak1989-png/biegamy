import {el,ikona,rysuj} from './signature.mjs'
import {dzienPl,km,czas,opis} from './widok-planu.mjs'
import {wpisReczny} from './wpis-biegu.mjs'

const PLAN='Plan i wykonanie', HIST='Dziennik treningów', LUDZIE='Społeczność', CHAT='Wiesław', DOM='Dzisiaj'
const trening={'Kalendarz':PLAN,Historia:HIST,Analiza:'Forma i analiza','Cele i zawody':'Cele'}
const profil=['Profil','Profil sportowy','Odznaki','Sprzęt','Ból i dyskomfort','Jedzenie','Dziennik żywieniowy']
const ludzie=[LUDZIE,'Powiadomienia','Wiadomości','Wyzwania','Pojedynki','Miasto Dobra']
const etykieta={'Profil':'Mój profil i znajomi','Historia':'Importy i mobilność','Kalendarz':'Wszystkie wydarzenia','Odznaki':'Medale i odznaki','Jedzenie':'Posiłki','Generator planu':'Ułóż plan','Mój dzień':'Szczegóły dnia'}
export function dzisiaj({t,tr,startDzis}){
 if(!t)return ['Nie udało się odczytać planu','Spróbuj odświeżyć dzień.','Odśwież',DOM]
 const plan=t.jednostki.filter(j=>j.data===t.dzis),w=tr?.wpisy[0]
 const bieg=w?.dzien===t.dzis?w:plan.find(j=>j.wykonanie)?.wykonanie??t.pozaPlanem.find(j=>j.dzien===t.dzis)
 const czeka=plan.find(j=>['zaplanowany','brak danych'].includes(j.stan))
 if(bieg||plan.some(j=>j.stan==='wykonany'))return [bieg?.metry?km(bieg.metry)+' za Tobą':'Trening za Tobą',[bieg?.czas?czas(bieg.czas):'Zapisano wykonanie',czeka?'Sprawdź też pozostały plan.':'Zobacz wynik i zapisz, jak Ci poszło.'].join(' · '),'Zobacz trening',HIST,'wynik']
 if(startDzis)return [startDzis.nazwa,'Dziś start. Sprawdź szczegóły zawodów.','Zobacz start','Starty']
 if(czeka)return [czeka.typ,opis(czeka).split(' · ').slice(1).join(' · ')||'Sprawdź szczegóły i zapisz wykonanie.','Otwórz trening',PLAN]
 if(plan.some(j=>j.stan==='niewykonany'))return ['Zmiana planów','Trening oznaczono jako pominięty. Sprawdź kolejny dzień.','Przejrzyj tydzień',PLAN]
 if(plan.length)return ['Dzień odpoczynku','Dziś masz wolne. Możesz zajrzeć do planu na kolejne dni.','Zobacz tydzień',PLAN]
 if(tr?.ile===0)return ['Pierwszy bieg','Wybierz dzień na krótki bieg lub spacer. Dystans możesz ustalić później.','Wybierz dzień',PLAN,'poczatek']
 if(w&&Date.parse(t.dzis)-Date.parse(w.dzien)>=14*86400000)return ['Dobrze Cię widzieć','Dziś bez planu. Wybierz, kiedy chcesz wrócić do treningu.','Zaplanuj trening',PLAN]
 return ['Dziś bez planu','Masz wolny dzień. Możesz też dopisać własny trening.','Zaplanuj trening',PLAN]
}
const btn=(p,label,run,cls='')=>{
 const b=el(p,'button',label,cls)
 b.type='button'; b.onclick=run
 return b
}
const rozwin=(p,n)=>{const d=el(p,'details','','pf-more');el(d,'summary',n);return d}
const cel=e=>{e.tabIndex=-1;e.focus({preventScroll:true});e.scrollIntoView({block:'start'})}
export function start({root,nav,pokaz,api,wykonaj,przycisk,lista,sekcja,signal,doJa}){
 const centrum=root.querySelector('.sig-centrum')
 if(!centrum?.dane||!nav||signal.aborted)return
 const {tr,a,pora,dzien}=centrum.dane
 const menu=[...root.querySelectorAll('#sciezki button')],pas=root.querySelector(':scope>.so-pas')
 const dostepne=n=>menu.find(b=>b.textContent.trim()===n)
 const doSceny=n=>[...pas?.children??[]].find(b=>b.textContent===n)
 const wejdz=async(n,d)=>{
   if(n===DOM||n==='Ja')await pokaz(n)
   else await sekcja(n,null,d)
   const post=root.querySelector('.pf-post[data-wybrany]')
   if(post)cel(post)
   else scrollTo(0,0)
 }
 const idz=(n,d)=>{
   if(root.inert||signal.aborted)return
   if(n==='Dodaj')return dodaj(d)
   if(n!==stan())history.pushState({pf:n},'')
   return wykonaj(()=>wejdz(n,d))
 }
 const stan=()=>root.dataset.ekran||DOM
 const obecny=()=>stan()===DOM?DOM:stan()===CHAT?CHAT:ludzie.includes(stan())?LUDZIE:[...profil,'Ja'].includes(stan())?'Ja':'Trening'
 function dodaj(data){
   const okno=el(root,'dialog','','pf-add')
   okno.setAttribute('aria-label','Dodaj aktywność')
   const komunikat=el(okno,'output')
   const siec=el(okno,'output')
   const ostrzez=()=>{siec.textContent=navigator.onLine?'':'Brak sieci. Zostaw formularz otwarty. Zapis wymaga potwierdzenia serwera.'}
   const lacze=new AbortController()
   for(const stan of ['offline','online'])addEventListener(stan,ostrzez,{signal:lacze.signal})
   ostrzez()
   const status=document.querySelector('body>aside')
   const zmiany=new MutationObserver(()=>{
     komunikat.textContent=status.textContent
     if(komunikat.textContent&&komunikat.textContent!=='Aktualizuję…')okno.scrollTop=0
     else if(okno.querySelector('[aria-live] button'))okno.scrollTop=okno.scrollHeight
   })
   if(status)zmiany.observe(status,{childList:true,subtree:true})
   let zmiana=false
   const przedWyjsciem=e=>{if(zmiana&&okno.open){e.preventDefault();e.returnValue=true}}
   addEventListener('beforeunload',przedWyjsciem,{signal})
   const zamknij=()=>{lacze.abort();removeEventListener('beforeunload',przedWyjsciem);signal.removeEventListener('abort',zamknij);zmiany.disconnect();okno.remove()}
   okno.onclose=zamknij
   signal.addEventListener('abort',zamknij,{once:true})
   const r=el(okno,'div','','pf-row')
   el(r,'h2','Dodaj aktywność')
   okno.addEventListener('input',()=>{zmiana=true})
   const zamknac=()=>!zmiana||confirm('Porzucić niezapisany trening? Wybierz Anuluj, aby wrócić do wpisu.')
   okno.oncancel=e=>{if(!zamknac())e.preventDefault()}
   btn(r,'Zamknij',()=>{if(zamknac())okno.close()})
   const opcje=el(okno,'div','','pf-links')
   const inne=(tytul,sel)=>btn(opcje,tytul,async()=>{
     if(!zamknac())return
     okno.close();await idz(HIST)
     const x=root.querySelector(sel)
     if(x){
       const rodzic=x.parentElement.closest('details')
       if(rodzic)rodzic.open=true
       x.open=true
       const dzien=x.querySelector('input[type=date]')
       if(data&&dzien)dzien.value=data
       cel(x)
     }
   })
   inne('Rower, siła i inne','[data-wpis="inny"]')
   if(document.documentElement.hasAttribute('data-beta'))inne('Analizuj plik FIT, GPX lub TCX','[data-blok=analiza-pliku]')
   // Zapis odtwarza ekran dnia i usuwa dialog. Podsumowanie należy do nowego widoku.
   wpisReczny(okno,async()=>(await api('porownaj')).wersja,{
     el,przycisk,lista,api,odswiez:pokaz,poZapisie:()=>root.querySelector(':scope > .pf-view'),
     idz:(typ,kto,opcje)=>{
       history.pushState({pf:typ},'')
       return sekcja(typ,kto,null,false,opcje?.pytanie)
     }
   })
   okno.querySelector('details').open=true
   const dataBiegu=okno.querySelector('input[type=date]')
   dataBiegu.value=data||dzien
   const czasStartu=okno.querySelector('input[type=time]')
   const [,czasBiegu,sekundy]=okno.querySelectorAll('input[type=number]')
   let zmienionoGodzine=false
   czasStartu.oninput=()=>{zmienionoGodzine=true}
   const poczatek=()=>{
     if(zmienionoGodzine)return
     if(dataBiegu.value!==dzien){czasStartu.value='';return}
     const teraz=new Date(Number(document.documentElement.dataset.director)||Date.now()).toLocaleTimeString('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit'})
     const [h,m]=teraz.split(':').map(Number),min=h*60+m-Math.ceil(Number(czasBiegu.value)+Number(sekundy.value)/60)
     czasStartu.value=min<0?'':String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0')
   }
   for(const pole of [czasBiegu,sekundy,dataBiegu])pole.addEventListener('input',poczatek)
   poczatek()
   czasStartu.parentElement.append(' · sprawdź godzinę')
   const rzad=okno.querySelector('.reczny .wiersz')
   const dodatki=rozwin(rzad,'Sekundy i rodzaj biegu')
   dodatki.append(sekundy.parentElement,rzad.querySelector('select').parentElement)
   rzad.insertBefore(dodatki,rzad.querySelector('button'))
   okno.querySelector('input[data-pole=dystans]').autofocus=true
   const ulica=okno.querySelector('.reczny>button')
   if(ulica)ulica.addEventListener('click',e=>{
     if(!zamknac()){e.stopImmediatePropagation();return}
     okno.close()
   },true)
   okno.showModal()
 }
 root.pf={idz,dodaj,signal}
 root.classList.add('pf')
 nav.obserwator?.disconnect()
 nav.replaceChildren();nav.classList.add('pf-nav')
 const nazwy=[DOM,'Trening','Dodaj',LUDZIE,'Ja',CHAT]
 for(const [i,n] of nazwy.entries()){
   const b=btn(nav,'',()=>idz(n==='Trening'?PLAN:n))
   if(i===2)rysuj(rysuj(b,'svg',{viewBox:'0 0 24 24','aria-hidden':'true',class:'sig-ikona'}),'path',{d:'M12 3v18M3 12h18'})
   else ikona(b,['bieg','tydzien','','ludzie','cel','wiadomosc'][i])
   b.append(n)
 }
 const oznacz=()=>[...nav.children].forEach((b,i)=>nazwy[i]===obecny()?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))
 nav.obserwator=new MutationObserver(oznacz)
 nav.obserwator.observe(root,{attributes:true,attributeFilter:['data-ekran']})
 const konto=document.querySelector('header>nav')
 if(konto){
   const elementy=[...konto.children]
   const panel=rozwin(konto,'Konto i rola')
   panel.classList.add('pf-account')
   const zawartosc=el(panel,'div')
   zawartosc.append(...elementy)
   document.addEventListener('click',e=>{if(!panel.contains(e.target))panel.open=false},{signal})
   document.addEventListener('keydown',e=>{if(e.key==='Escape')panel.open=false},{signal})
 }
 const trasy=[DOM,'Ja',...menu.map(b=>b.textContent.trim()).filter(n=>!['Moje studio','Generator planu'].includes(n))]
 addEventListener('popstate',e=>{if(root.querySelector('dialog[open]')){history.pushState({pf:obecny()},'');return}
   if(!root.inert&&konto?.children.length)wykonaj(()=>wejdz(trasy.includes(e.state?.pf)?e.state.pf:DOM))},{signal})
 signal.addEventListener('abort',()=>{nav.obserwator.disconnect();nav.classList.remove('pf-nav');root.classList.remove('pf');delete root.pf},{once:true})
 const linki=(p,nazwy)=>{
   const w=el(p,'div','','pf-links')
   for(const n of nazwy){
     const x=dostepne(n)??doSceny(n)
     if(x)btn(w,etykieta[n]??n,()=>x.click())
   }
 }
 const scena=root.querySelector(':scope>.so-scena')
 scena?.replaceChildren()
 const widok=el(root,'div','','pf-view')
 const wiecej=rozwin(root,'Wszystkie narzędzia')
 const stare=rozwin(wiecej,'Pełny widok tygodnia i ustawienia dnia')
 const starsze=[...root.children].filter(e=>![scena,widok,wiecej].includes(e))
 for(const x of starsze)stare.append(x)
 for(const [n,l] of [['Trening i planowanie',['Mój dzień','Kalendarz',PLAN,HIST,'Generator planu','Siła','Historia','Starty','Sprzęt','Moje wizyty','Moje studio']],['Postępy i wyniki',['Forma i analiza','Porównywarka','Cele','Wyzwania','Odznaki','Kronika','Po treningu']],['Zdrowie i żywienie',['Jedzenie','Dziennik żywieniowy','Ból i dyskomfort']],['Ludzie i konto',[...ludzie,'Profil','Profil sportowy','Mój start']]]){
   const d=rozwin(wiecej,n)
   linki(d,l);wiecej.insertBefore(d,stare)
 }
 root.prepend(widok)
 if(scena)root.prepend(scena)
 const narzedzia=(p,n,nazwy)=>linki(rozwin(p,n),nazwy)
 if(doJa){
   root.dataset.ekran='Ja'
   el(widok,'h1','Ja')
   linki(widok,['Odznaki','Kronika','Profil sportowy','Cele'])
   narzedzia(widok,'Zdrowie, żywienie i sprzęt',['Ból i dyskomfort','Jedzenie','Dziennik żywieniowy','Sprzęt'])
   narzedzia(widok,'Konto i prywatność',['Profil','Mój start'])
   const ustawienia=widok.lastElementChild
   btn(widok.querySelector('.pf-links'),'Ustawienia',()=>{ustawienia.open=true;cel(ustawienia)})
   if(dostepne('Profil'))btn(widok.querySelector('.pf-links'),'Znajomi',()=>idz('Profil'))
   const zgoda=root.querySelector('.sig-dostep')
   if(zgoda)widok.lastChild.append(zgoda)
   const id=doSceny('Moja historia')
   if(id){
     widok.children[1].after(scena);id.click()
   }
   else linki(widok,['Profil'])
 }else{
   const [tytul,opisDnia,akcja,n,etap]=dzisiaj(centrum.dane)
   const wynik=etap==='wynik',poczatek=etap==='poczatek'
   const gora=el(widok,'div','','pf-row')
   el(gora,'h1',pora==='Wieczór'?'Dobry wieczór':'Dzień dobry')
   el(gora,'span',dzienPl(dzien))
   const grid=el(widok,'div','','pf-grid'),hero=el(grid,'section','','pf-hero')
   el(hero,'small',wynik?'Wynik dnia':pora==='Wieczór'?'Na koniec dnia':'Twój dzień')
   el(hero,'h2',tytul);el(hero,'p',opisDnia)
   btn(hero,akcja,()=>idz(n),'pf-primary')
   const celKm=root.querySelector('.cel-tygodnia')
   if(poczatek){
     const start=el(widok,'section','','pf-start')
     grid.after(start)
     el(start,'h2','Jak chcesz zacząć?')
     const drogi=el(start,'div','','pf-links')
     if(celKm){
       if(!a.wersjaCelu)celKm.querySelector('input').value=''
       btn(drogi,'Zaczynam biegać',()=>{celKm.open=true;celKm.querySelector('input').focus()})
       start.append(celKm)
       el(celKm,'p','Wybierz własny dystans na cały tydzień. Możesz też usunąć cel i zacząć bez liczb.')
     }
     btn(drogi,'Już trenuję',()=>dodaj())
     const trener=root.querySelector('.sig-dostep')
     const pomoc=rozwin(start,'Mam trenera')
     if(trener)pomoc.append(trener)
     else el(pomoc,'p','Nie masz jeszcze połączenia z trenerem. Poproś klub o przypisanie do grupy. Do tego czasu możesz prowadzić własny dziennik.')
   }
   const {kolejny,jutro}=centrum.dane
   const planJutra=kolejny?.jednostki.filter(j=>j.data===jutro)??[]
   const jutroTekst=!kolejny?'Sprawdź plan':planJutra.length?planJutra.map(j=>j.stan==='odpoczynek'?'Odpoczynek':opis(j).split(' · ').slice(0,2).join(' · ')).join(' + '):'Bez planu'
   const jutroBtn=btn(widok,'Jutro · '+jutroTekst+' →',()=>idz(PLAN,jutro),'pf-next')
   if(pora==='Wieczór'||wynik)jutroBtn.classList.add('pf-evening')
   const zaplanowany=centrum.dane.t?.jednostki.find(x=>x.data===dzien&&x.stan==='zaplanowany')
   if(!wynik&&zaplanowany?.odcinki){
     const etapy=centrum.querySelector('.sig-odcinki')
     if(etapy){const d=rozwin(hero,'Etapy treningu');d.append(etapy.cloneNode(true))}
   }
   const boczny=el(grid,'div','','pf-side')
   const brief=centrum.querySelector('.s4-brief')
   if(brief)boczny.append(brief)
   const tydz=btn(boczny,'',()=>idz(PLAN),'pf-week')
   const m=a.metry.reduce((s,v)=>s+v,0)
   el(tydz,'small','Ten tydzień · bieganie')
   el(tydz,'strong',km(m))
   if(poczatek&&!a.wersjaCelu)el(tydz,'span',' · Twój pierwszy tydzień')
   else if(a.cel){
     el(tydz,'span',' z '+km(a.cel))
     const pr=el(tydz,'progress');pr.max=a.cel;pr.value=Math.min(m,a.cel);pr.setAttribute('aria-label','Cel tygodniowy')
   }else el(tydz,'span',' · otwórz kalendarz')
   const w=tr?.wpisy[0]
   if(!poczatek&&celKm)widok.append(celKm)
   const dol=el(widok,'div','','pf-row pf-last')
   if(w){
     const b=btn(dol,'',()=>idz(HIST))
     el(b,'small','Ostatni trening · '+dzienPl(w.dzien))
     el(b,'b',[w.rodzaj||w.nazwa||w.grupa,w.metry?km(w.metry):'',w.czas?czas(w.czas):''].filter(Boolean).join(' · ')+' →')
   }else btn(dol,'Zobacz kalendarz',()=>idz(PLAN))
   if(wynik&&w?.dzien===dzien&&w.grupa==='bieg')btn(dol,'Udostępnij znajomym',()=>{root.pf.udostepnij=true;idz(LUDZIE)})
   const nowe=centrum.querySelector('.sig-nowe')
   if(nowe)dol.append(nowe)
   const zawod=centrum.dane.st?.starty?.find(x=>x.dzien>dzien&&['plan','zapisany'].includes(x.stan))
   if(zawod)btn(dol,zawod.nazwa+' · '+dzienPl(zawod.dzien),()=>idz('Starty'))
   // Tylko bieżąca, autoryzowana strona. Licznik nie ujawnia autora reakcji.
   void api('heritage',{typ:'strona',lista:'wpisy',po:null,szukaj:''}).then(r=>{
     if(!dol.isConnected||signal.aborted)return
     const x=r.wpisy.find(w=>w.autor===r.kto&&!w.ukryty&&w.brawa)
     if(x)btn(dol,'Brawa za wpis · '+x.brawa,()=>{root.pf.wpis=x.id;idz(LUDZIE)})
   }).catch(()=>{})
   const jezioro=centrum.querySelector('[data-drzwi=jezioro]')
   const szybkie=el(widok,'div','','pf-links')
   if(jezioro)btn(szybkie,['World',...[...jezioro.children[0].children].map(x=>x.textContent)].join(' · '),()=>jezioro.click())
   if(dostepne('Miasto Dobra'))btn(szybkie,'Miasto Dobra',()=>idz('Miasto Dobra'))
   const z=centrum.querySelector('.s4-powrot')
   if(z)widok.prepend(z)
 }
 oznacz()
}
export function zakladki(root,typ){
 if(!root.pf)return
 const w=el(root,'div','','pf-links')
 const grupa=[...Object.values(trening),'Starty','Kalendarz','Historia','Porównywarka','Siła'].includes(typ)?trening:
 ludzie.includes(typ)||typ==='Profil'?{'Aktualności':LUDZIE,'Znajomi':'Profil','Wiadomości':'Wiadomości','Powiadomienia':'Powiadomienia','Miasto Dobra':'Miasto Dobra'}:null
 if(grupa){
   for(const [n,t] of Object.entries(grupa)){
     const b=btn(w,n,()=>root.pf.idz(t))
     if(t===typ)b.setAttribute('aria-current','page')
   }
   if(typ==='Cele')btn(w,'Moje starty',()=>root.pf.idz('Starty'))
   if(typ===HIST)btn(w,'Udostępnij trening',()=>{root.pf.udostepnij=true;root.pf.idz(LUDZIE)})
   if(typ==='Profil')btn(w,'Moja historia',()=>root.pf.idz('Ja'))
   if(typ===LUDZIE)btn(w,'Wyzwania',()=>root.pf.idz('Wyzwania'))
   if(typ===PLAN)btn(w,'Wydarzenia',()=>root.pf.idz('Kalendarz'))
 }else if(typ===CHAT){
   btn(w,'Otwórz kalendarz',()=>root.pf.idz(PLAN))
   btn(w,'Historia treningów',()=>root.pf.idz(HIST))
 }
 else btn(w,'Wróć do profilu',()=>root.pf.idz('Ja'))
}
