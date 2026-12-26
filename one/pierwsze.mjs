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
 if(tr?.ile===0)return ['Twój pierwszy krok','Nie masz jeszcze planu. Zacznij od zapisania jednej aktywności.','Dodaj aktywność','Dodaj']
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
export function start({root,nav,pokaz,api,wykonaj,przycisk,sekcja,signal,doJa}){
 const centrum=root.querySelector('.sig-centrum')
 if(!centrum?.dane||!nav)return
 const {t,tr,a,pora,dzien}=centrum.dane
 const menu=[...root.querySelectorAll('#sciezki button')],pas=root.querySelector(':scope>.so-pas')
 const dostepne=n=>menu.find(b=>b.textContent.trim()===n)
 const doSceny=n=>[...pas?.children??[]].find(b=>b.textContent===n)
 const wejdz=async(n,d)=>{
   if(n===DOM||n==='Ja')await pokaz(n)
   else await sekcja(n,null,d)
   scrollTo(0,0)
 }
 const idz=(n,d)=>{
   if(n==='Dodaj')return dodaj()
   if(root.inert)return
   if(n!==stan())history.pushState({pf:n},'')
   return wykonaj(()=>wejdz(n,d))
 }
 const stan=()=>root.dataset.ekran||DOM
 const obecny=()=>stan()===DOM?DOM:stan()===CHAT?CHAT:ludzie.includes(stan())?LUDZIE:[...profil,'Ja'].includes(stan())?'Ja':'Trening'
 function dodaj(data){
   const okno=el(root,'dialog','','pf-add')
   okno.setAttribute('aria-label','Dodaj aktywność')
   okno.onclose=()=>okno.remove()
   const r=el(okno,'div','','pf-row')
   el(r,'h2','Dodaj aktywność')
   btn(r,'Zamknij',()=>okno.close())
   const opcje=el(okno,'div','','pf-links')
   const inne=(tytul,sel)=>btn(opcje,tytul,async()=>{
     okno.close();await idz(HIST)
     const x=root.querySelector(sel)
     if(x){x.open=true;cel(x)}
   })
   inne('Rower, siła i inne','[data-wpis="inny"]')
   inne('Z pliku FIT, GPX lub TCX','details:has(input[type=file])')
   wpisReczny(okno,async()=>(await api('porownaj')).wersja,{el,przycisk,api,odswiez:pokaz})
   okno.querySelector('details').open=true
   if(data)okno.querySelector('input[type=date]').value=data
   okno.showModal()
 }
 root.pf={idz,dodaj,dom:()=>wejdz(DOM)}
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
 const trasy=[DOM,'Ja',...menu.map(b=>b.textContent.trim()).filter(n=>!['Moje studio','Generator planu'].includes(n))]
 addEventListener('popstate',e=>{if(!root.inert)wykonaj(()=>wejdz(trasy.includes(e.state?.pf)?e.state.pf:DOM))},{signal})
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
 const wiecej=rozwin(root,'Więcej opcji i ustawień')
 const starsze=[...root.children].filter(e=>![scena,widok,wiecej].includes(e))
 for(const x of starsze)wiecej.append(x)
 root.prepend(widok)
 if(scena)root.prepend(scena)
 const narzedzia=(p,n,nazwy)=>linki(rozwin(p,n),nazwy)
 if(doJa){
   root.dataset.ekran='Ja'
   el(widok,'h1','Ja')
   linki(widok,['Moja historia','Odznaki','Kronika','Profil sportowy','Cele'])
   narzedzia(widok,'Zdrowie, żywienie i sprzęt',['Ból i dyskomfort','Jedzenie','Dziennik żywieniowy','Sprzęt'])
   narzedzia(widok,'Konto i prywatność',['Profil','Mój start'])
   const zgoda=root.querySelector('.sig-dostep')
   if(zgoda)widok.lastChild.append(zgoda)
   const id=doSceny('Moja historia')
   if(id){widok.firstChild.after(scena);id.click()}
   else linki(widok,['Profil'])
 }else{
   const [tytul,opisDnia,akcja,n,wynik]=dzisiaj(centrum.dane)
   const gora=el(widok,'div','','pf-row')
   el(gora,'h1',pora==='Wieczór'?'Dobry wieczór':'Dzień dobry')
   el(gora,'span',dzienPl(dzien))
   const grid=el(widok,'div','','pf-grid'),hero=el(grid,'section','','pf-hero')
   el(hero,'small',wynik?'Wynik dnia':'Twój dzień')
   el(hero,'h2',tytul);el(hero,'p',opisDnia)
   btn(hero,akcja,()=>idz(n),'pf-primary')
   const boczny=el(grid,'div','','pf-side')
   const brief=centrum.querySelector('.s4-brief')
   if(brief)boczny.append(brief)
   const tydz=btn(boczny,'',()=>idz(PLAN),'pf-week')
   const m=a.metry.reduce((s,v)=>s+v,0)
   el(tydz,'small','Ten tydzień · bieganie')
   el(tydz,'strong',km(m))
   if(a.cel){
     el(tydz,'span',' z '+km(a.cel))
     const pr=el(tydz,'progress');pr.max=a.cel;pr.value=Math.min(m,a.cel);pr.setAttribute('aria-label','Cel tygodniowy')
   }else el(tydz,'span',' · otwórz kalendarz')
   const w=tr?.wpisy[0]
   const dol=el(widok,'div','','pf-row pf-last')
   if(w){
     const b=btn(dol,'',()=>idz(HIST))
     el(b,'small','Ostatni trening · '+dzienPl(w.dzien))
     el(b,'b',[w.rodzaj||w.nazwa||w.grupa,w.metry?km(w.metry):'',w.czas?czas(w.czas):''].filter(Boolean).join(' · ')+' →')
   }else btn(dol,'Zobacz kalendarz',()=>idz(PLAN))
   if(wynik)btn(dol,'Udostępnij znajomym',()=>idz(LUDZIE))
   const nowe=centrum.querySelector('.sig-nowe')
   if(nowe)dol.append(nowe)
   const zawod=centrum.dane.st?.starty?.find(x=>x.dzien>dzien&&['plan','zapisany'].includes(x.stan))
   if(zawod)btn(dol,zawod.nazwa+' · '+dzienPl(zawod.dzien),()=>idz('Starty'))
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
   if(typ===HIST)btn(w,'Udostępnij trening',()=>root.pf.idz(LUDZIE))
   if(typ===CHAT)return
 }else if(typ===CHAT)btn(w,'Otwórz kalendarz',()=>root.pf.idz(PLAN))
 else btn(w,'Wróć do profilu',()=>root.pf.idz('Ja'))
}
