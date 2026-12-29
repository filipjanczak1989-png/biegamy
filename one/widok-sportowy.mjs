import {wyborStartu} from './wybor-startu.mjs'
import {km,czas,dzienPl,ile} from './widok-planu.mjs'

const DNI=['Pon','Wt','Śr','Czw','Pt','Sob','Ndz']
const ZRODLA={dziennik:'z dziennika',zawody:'z zawodów',wpisany:'wpisany ręcznie',odcinek:'odcinek treningu'}
const rekord=r=>r?.czas?czas(r.czas)+' · '+ZRODLA[r.skad]+(r.dzien?' · '+dzienPl(r.dzien)+' '+r.dzien.slice(0,4):''):'brak wyniku'
const zaznacz=(r,nazwa,wybrane,el)=>{
  const l=el(r,'label'),p=Object.assign(el(l,'input'),{type:'checkbox',checked:wybrane})
  l.append(' '+nazwa)
  return p
}

export async function widokProfiluSportowego(cel,{root,el,przycisk,lista,api},otworz){
  el(root,'p',cel?'To, co zawodnik mówi o sobie, i to, co wynika z dziennika z okresu Twojej zgody.':'Dzięki temu trener zna Twój cel i dni, w które możesz trenować. Zobaczy ten profil, gdy ma od Ciebie zgodę na plan i treningi. Inni zawodnicy go nie widzą.')
  const miejsce=el(root,'div')
  async function pokaz(){
    const x=await api('profilSportowy',cel?{cel}:{}),d=x.dane
    if(!miejsce.isConnected)return
    miejsce.replaceChildren()
    if(x.podopieczny)el(miejsce,'p',x.podopieczny)
    const o=el(miejsce,'section','','zapis')
    o.dataset.profilSportowy='od zawodnika'
    el(o,'h2',cel?'Od zawodnika':'O mnie')
    const wiersze=[['Cel',[d.cel,d.opisCelu].filter(Boolean).join(' · ')],['Główny dystans',d.dystans],['Biega od',d.odRoku&&d.odRoku+' roku'],['Dni na trening',d.dni.map(i=>DNI[i]).join(', ')],
      ['Długi bieg',d.dlugiBieg!==null?DNI[d.dlugiBieg]:''],['Pora',d.pora],['Nawierzchnie',d.nawierzchnie.join(', ')],['Zegarek i sprzęt',d.sprzet],['Dla trenera',d.uwagi]].filter(w=>w[1])
    for(const [n,w] of wiersze)el(o,'p',n+' · '+w).style.overflowWrap='anywhere'
    if(!wiersze.length)el(o,'p',cel?'Zawodnik jeszcze niczego nie wpisał.':'Profil jest pusty. Wypełnij tyle, ile chcesz.')
    else if(!cel)el(o,'p','Uzupełniono '+x.wypelniono+' z '+x.pol+' pól','sub')
    if(!cel)formularz(o,x)
    const z=el(miejsce,'section','','zapis'),p=x.dziennik
    z.dataset.profilSportowy='z dziennika'
    el(z,'h2','Z dziennika')
    el(z,'p','W tym roku · '+(x.rok.biegi?km(x.rok.metry)+' · '+ile(x.rok.biegi,'bieg','biegi','biegów')+(x.rok.bezDystansu?' · bez dystansu '+x.rok.bezDystansu:''):'nie ma jeszcze biegów'))
    el(z,'p',p?.tygodni?'Średnio '+km(p.metryTygodnia)+' tygodniowo z '+ile(p.tygodni,'pełnego tygodnia','pełnych tygodni','pełnych tygodni')+' · dni z treningiem w tygodniu · '+p.dniTygodnia.toLocaleString('pl-PL'):'Średnią policzymy po pierwszym pełnym tygodniu w dzienniku.')
    if(p?.najdluzszy)el(z,'p','Najdłuższy bieg w tym okresie · '+km(p.najdluzszy.metry)+' · '+dzienPl(p.najdluzszy.dzien))
    el(z,'h3','Rekordy')
    for(const r of x.rekordy)el(z,'p',r.dystans+' · '+rekord(r))
    el(z,'h3','Najbliższe starty')
    for(const s of x.starty)el(z,'p',dzienPl(s.dzien)+' · '+s.nazwa+' · '+km(s.metry)+(s.cel?' · cel '+czas(s.cel):'')).style.overflowWrap='anywhere'
    if(!x.starty.length)el(z,'p',cel?'Nie ma zapisanych startów.':'Nie masz zaplanowanych startów.')
    const r=el(miejsce,'div','','wiersz')
    if(cel)przycisk(r,'Forma i analiza',()=>otworz('Forma i analiza',cel))
    else for(const n of ['Forma i analiza','Starty','Porównywarka','Profil'])przycisk(r,n==='Profil'?'Nazwa, zdjęcie i widoczność':n,()=>otworz(n,null))
    el(miejsce,'p','Wagi i tętna maksymalnego One nie zapisuje. To dane o zdrowiu, które wymagają osobnej zgody.','sub')
  }
  function formularz(o,x){
    const start=x.wersja?null:wyborStartu(),d=start?{...x.dane,cel:x.cele.includes(start.cel)?start.cel:null,dystans:x.dystanse.includes(start.dystans)?start.dystans:null}:x.dane,f=el(o,'details','','reczny')
    el(f,'summary',x.wersja?'Zmień profil':'Wypełnij profil')
    if(start?.cel)el(f,'p','Podpowiadamy cel wybrany na starcie: '+start.nazwa+'. Zmień go, jeśli chcesz.','sub')
    const r=el(f,'div','','wiersz'),wybor=(nazwa,l,w)=>lista(r,nazwa,[['','Nie podaję'],...l.map(n=>[n,n])],w??'')
    const cele=wybor('Mój cel',x.cele,d.cel),dystans=wybor('Główny dystans',x.dystanse,d.dystans),pora=wybor('Pora treningu',x.pory,d.pora)
    const rok=Object.assign(el(el(r,'label','Biegam od roku'),'input'),{type:'number',min:1940,max:+x.dzis.slice(0,4),step:1,value:d.odRoku??''})
    const pole=(nazwa,ile,w)=>Object.assign(el(el(f,'label',nazwa),'input'),{type:'text',maxLength:ile,value:w})
    const opisCelu=pole('Cel własnymi słowami',200,d.opisCelu)
    const grupa=(nazwa,l,wybrane)=>{const g=el(f,'fieldset','','wiersz');el(g,'legend',nazwa);return l.map(([v,n])=>[v,zaznacz(g,n,wybrane.includes(v),el)])}
    const dni=grupa('Dni, w które mogę trenować',DNI.map((n,i)=>[i,n]),d.dni)
    const dlugi=lista(el(f,'div','','wiersz'),'Dzień długiego biegu',[['','Bez znaczenia'],...DNI.map((n,i)=>[i,n])],d.dlugiBieg??'')
    const nawierzchnie=grupa('Gdzie biegam',x.rodzajeNawierzchni.map(n=>[n,n]),d.nawierzchnie),sprzet=pole('Zegarek i sprzęt',80,d.sprzet)
    const uwagi=Object.assign(el(el(f,'label','Co trener powinien wiedzieć'),'textarea'),{maxLength:500,rows:3,value:d.uwagi})
    el(f,'p','Nie wpisuj tu informacji o zdrowiu. Na ból i dyskomfort jest osobne miejsce, z osobną zgodą.','sub')
    const zebrane=l=>l.filter(([,p])=>p.checked).map(([v])=>v)
    przycisk(f,'Zapisz profil sportowy',async()=>{
      if(!rok.reportValidity())return 'Popraw rok.'
      if(dlugi.value!==''&&!zebrane(dni).includes(+dlugi.value))return 'Dzień długiego biegu musi być jednym z dni, w które możesz trenować.'
      try{await api('zapiszProfilSportowy',{wersja:x.wersja,cel:cele.value||null,opisCelu:opisCelu.value.trim(),dystans:dystans.value||null,odRoku:rok.value?rok.valueAsNumber:null,dni:zebrane(dni),dlugiBieg:dlugi.value===''?null:+dlugi.value,
        pora:pora.value||null,nawierzchnie:zebrane(nawierzchnie),sprzet:sprzet.value.trim(),uwagi:uwagi.value.trim()})}
      catch(e){if(e.message!=='409')throw e;await pokaz();return 'Profil zmienił się w innym oknie. Wczytano aktualny.'}
      await pokaz()
      return 'Zapisano profil sportowy.'
    },'glowny')
  }
  await pokaz()
}

const NAZWY={kilometry:'Kilometry, liczba biegów i najdłuższy bieg',rekordy:'Rekordy na 5 km, 10 km, w półmaratonie i maratonie'}
// Zestawienie w kartach, a nie w szerokiej tabeli: na telefonie każda osoba ma swój wiersz pod tą samą miarą.
function zestawienie(r,x,{el}){
  const miara=(tytul,wiersze,opis='')=>{
    const b=el(r,'section','','zapis')
    b.dataset.miara=tytul
    el(b,'h3',tytul)
    if(opis)el(b,'p',opis,'sub')
    for(const [nazwa,w] of wiersze){const l=el(b,'div','','linia');el(l,'b',nazwa);el(l,'span',w)}
  }
  if(x.kategorie.includes('kilometry'))x.okresy.forEach((o,i)=>miara(o.nazwa,x.strony.map(s=>{
    const w=s.okresy[i],p=s.plan?.[i]
    return [s.nazwa,[w.metry===null?w.biegi?'biegi bez dystansu':'brak biegów':km(w.metry),w.biegi?ile(w.biegi,'bieg','biegi','biegów'):'',w.najdluzszy?'najdłuższy '+km(w.najdluzszy):'',w.metry!==null&&w.bezDystansu?'bez dystansu '+w.bezDystansu:'',
      p?.jednostek?'plan '+p.wykonane+' z '+p.jednostek+(p.brakDanych?' (bez danych '+p.brakDanych+')':''):''].filter(Boolean).join(' · ')]
  }),dzienPl(o.od)+' – '+dzienPl(o.do)))
  if(x.kategorie.includes('rekordy'))for(const d of x.dystanse)miara('Rekord · '+d,x.strony.map(s=>[s.nazwa,rekord(s.rekordy[d])]))
  el(r,'p','Liczby pochodzą z dzienników obu stron. Rekord wpisany ręcznie podał sam zawodnik. Brak wyniku nie oznacza słabszego wyniku.','sub')
}
export async function widokPorownywarki({root,el,przycisk,api}){
  el(root,'p','Porównujesz się tylko ze znajomymi i tylko w tym, co oboje włączyliście. Domyślnie wszystko jest wyłączone. Nigdy nie pokazujemy tętna, odczuć, bólu, żywienia ani regeneracji.')
  const miejsce=el(root,'div')
  async function pokaz(){
    const x=await api('porownanie',{})
    if(!miejsce.isConnected)return
    miejsce.replaceChildren()
    const u=el(miejsce,'section','','zapis')
    u.dataset.porownania=''
    el(u,'h2','Co pokazuję znajomym')
    const pola=Object.entries(NAZWY).map(([k,n])=>[k,zaznacz(u,n,x.kategorie.includes(k),el)])
    el(u,'p','Znajomy zobaczy daną kategorię dopiero, gdy sam ją włączy. Wyłączenie działa od razu.','sub')
    przycisk(u,'Zapisz wybór',async()=>{
      const kategorie=pola.filter(([,p])=>p.checked).map(([k])=>k)
      try{await api('ustawPorownania',{wersja:x.wersja,kategorie})}catch(e){if(e.message!=='409')throw e;await pokaz();return 'Ustawienie zmieniło się w innym oknie. Sprawdź je i zapisz ponownie.'}
      await pokaz()
      return kategorie.length?'Zapisano. Porównywać mogą się z Tobą znajomi, którzy włączyli to samo.':'Porównywanie jest wyłączone.'
    },'glowny')
    el(miejsce,'h2','Znajomi do porównania')
    const wynik=el(miejsce,'div')
    if(!x.osoby.length)return el(wynik,'p',x.kategorie.length?'Żaden znajomy nie włączył jeszcze tych samych kategorii.':'Włącz co najmniej jedną kategorię, żeby zobaczyć znajomych, którzy też ją włączyli.')
    const r=el(wynik,'div','','wiersz'),pole=el(wynik,'div')
    for(const o of x.osoby)przycisk(r,'Porównaj · '+o.nazwa,async()=>{
      const w=await api('porownanie',{z:o.id})
      pole.replaceChildren()
      zestawienie(pole,w,{el})
    })
  }
  await pokaz()
}
export async function widokPorownaniaOsob({root,el,przycisk,api}){
  const {osoby,najwiecej}=await api('porownajOsoby',{})
  el(root,'p','Widać tylko podopiecznych ze zgodą na treningi, od początku ich obecnej zgody. Porównanie nie obejmuje danych o zdrowiu i nie jest pokazywane zawodnikom.')
  if(osoby.length<2)return el(root,'p','Do porównania potrzeba co najmniej dwóch osób ze zgodą na treningi.')
  const g=el(root,'fieldset','','wiersz'),wynik=el(root,'div')
  el(g,'legend','Wybierz od 2 do '+najwiecej+' osób')
  const pola=osoby.map(o=>[o.id,zaznacz(g,o.nazwa,false,el)]),r=el(root,'div','','wiersz')
  root.insertBefore(r,wynik)
  przycisk(r,'Porównaj wybrane',async()=>{
    const wybrane=pola.filter(([,p])=>p.checked).map(([id])=>id)
    if(wybrane.length<2||wybrane.length>najwiecej)return 'Wybierz od 2 do '+najwiecej+' osób.'
    const x=await api('porownajOsoby',{osoby:wybrane})
    wynik.replaceChildren()
    zestawienie(wynik,x,{el})
  },'glowny')
}
