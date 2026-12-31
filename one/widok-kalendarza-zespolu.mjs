import {dodaj,dzienPl,dzis,km,czas,ile} from './widok-planu.mjs'
import {csv,pobierz} from './eksport.mjs'
import {CZESC} from './rodzaje.mjs'
// Tydzień, dwa albo cztery tygodnie wielu osób na jednym ekranie. Kliknięcie w osobę otwiera jej plan. Dane i zgody jak na ekranie osoby.
const pon=d=>dodaj(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7))
const miary=j=>[Number.isFinite(j?.metry)?km(j.metry):'',Number.isFinite(j?.sekundy)?czas(j.sekundy):''].filter(Boolean).join(' · ')
export function opisJednostki(j){
  const plan=miary(j)||j.typ
  if(j.stan==='poza planem')return ['Poza planem',plan]
  if(j.stan==='odpoczynek')return ['Odpoczynek']
  const wynik=j.zrobione??j.wykonano
  const wiersze=['Plan · '+plan]
  if(j.stan==='wykonany'){
    const m=Number.isFinite(j.metry)?'metry':'sekundy',czesc=j[m]>0&&Number.isFinite(wynik?.[m])&&100*wynik[m]/j[m]<=CZESC
    wiersze.push(miary(wynik)?(czesc?'Wykonano częściowo · ':'Wykonano · ')+miary(wynik):j.szczegoly?'Wykonano · zobacz pomiary':'Wykonano · brak pomiaru')
    for(const [k,nazwa,f] of [['metry','Dystans',km],['sekundy','Czas',czas]]){
      if(!Number.isFinite(j[k]))continue
      if(!Number.isFinite(wynik?.[k])){
        if(miary(wynik))wiersze.push(nazwa+' · brak danych')
        continue
      }
      const d=wynik[k]-j[k]
      if(d)wiersze.push(nazwa+' '+(d>0?'+':'−')+(k==='metry'&&Math.abs(d)<10?Math.abs(d)+' m':f(Math.abs(d))))
    }
  }else if(j.stan!=='zaplanowany')wiersze.push(j.stan==='niewykonany'?'Nie wykonano':'Brak danych')
  return wiersze
}
function jednostka(x,j,el){
  const s=el(x,'span','','siatka-trening rc-jednostka')
  s.dataset.stan=j.stan==='poza planem'?'poza':j.stan
  const opis=[j.typ,j.wlasny?'własny':'',j.pora].filter(Boolean).join(' · ')
  if(j.stan!=='odpoczynek')el(s,'b',opis)
  for(const w of opisJednostki(j))el(s,'span',w)
}
export async function widokKalendarzaZespolu(root,{el,przycisk,lista,api},otworz,stan={}){
  const m=el(root,'section')
  m.dataset.blok='kalendarz-zespolu'
  let {od=pon(dzis()),dni=7,grupa='',strona=0,uklad=null,osoba,lewo}=stan,odNowa=false
  async function pokaz(co){
    const r=await api('kalendarzZespolu',{od,dni,strona,...(grupa?{grupa}:{}),...(uklad?{uklad}:{})})
    if(!m.isConnected)return
    strona=r.strona
    uklad=r.uklad??null
    odNowa=r.odNowa===true||odNowa&&!strona
    m.replaceChildren()
    if(odNowa)el(m,'p','Lista ułożyła się od nowa. Przejrzyj ją od pierwszej strony, żeby nikogo nie pominąć.','uwaga').role='status'
    const b=el(m,'div','','wiersz'),z=lista(b,'Zakres',[[7,'Tydzień'],[14,'Dwa tygodnie'],[28,'Cztery tygodnie']],dni),g=lista(b,'Grupa w kalendarzu',[['','Wszyscy'],...r.grupy.map(x=>[x,x])],grupa)
    z.onchange=()=>przycisk.wykonaj(()=>{dni=+z.value;return pokaz()})
    g.onchange=()=>przycisk.wykonaj(()=>{grupa=g.value;strona=0;uklad=null;return pokaz()})
    przycisk(b,'Wcześniejsze dni',()=>{od=dodaj(od,-dni);return pokaz()})
    przycisk(b,'Bieżący tydzień',()=>{od=pon(dzis());return pokaz()})
    przycisk(b,'Późniejsze dni',()=>{od=dodaj(od,dni);return pokaz()})
    const l=Array.from({length:dni},(_,i)=>dodaj(od,i)),okno=el(m,'div','','kalendarz-zespolu'),t=el(okno,'table')
    okno.tabIndex=0
    okno.setAttribute('role','region')
    okno.setAttribute('aria-label','Kalendarz zespołu, przewijany w bok')
    el(t,'caption',dzienPl(r.od)+' – '+dzienPl(r.do)+' · '+ile(r.liczba,'osoba','osoby','osób'))
    const h=el(el(t,'thead'),'tr')
    el(h,'th','Osoba').scope='col'
    for(const d of l){const c=el(h,'th',new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'numeric',timeZone:'UTC'}));c.scope='col';if(d===r.dzis)c.dataset.dzis=''}
    const c=el(t,'tbody')
    for(const a of r.osoby){
      const w=el(c,'tr'),n=el(w,'th')
      n.scope='row'
      w.dataset.osoba=a.nazwa
      if(a.brakZgody){
        n.textContent=a.nazwa
        const x=el(w,'td','Brak zgody na '+a.brakZgody.map(x=>x==='plan'?'plan':'treningi').join(' i '))
        x.colSpan=dni
        continue
      }
      const p=el(n,'button',a.nazwa)
      p.type='button'
      if(osoba===a.id){
        osoba=null
        requestAnimationFrame(()=>{
          if(!p.isConnected)return
          okno.scrollLeft=lewo
          p.focus({preventScroll:true})
          p.scrollIntoView({block:'center',inline:'nearest'})
        })
      }
      p.onclick=()=>przycisk.wykonaj(()=>otworz('Plan i wykonanie',a.id,{
        od,kalendarz:{od,dni,grupa,strona,uklad,osoba:a.id,lewo:okno.scrollLeft}
      }))
      const komorki=new Map()
      for(const d of l){
        const x=el(w,'td')
        if(d===r.dzis)x.dataset.dzis=''
        for(const v of a.starty.filter(v=>v.dzien===d))el(x,'b','Start '+km(v.metry)).title=v.nazwa
        const przerwa=(a.przerwy??[]).find(v=>v.od<=d&&v.do>=d)
        if(przerwa){const s=el(x,'span',a.dni[d]?.some(j=>j.stan==='zaplanowany')?'Plan w dniu: '+przerwa.rodzaj.toLowerCase():przerwa.rodzaj);s.dataset.przerwa=przerwa.rodzaj}
        const plan=el(x,'div')
        komorki.set(d,plan)
        if(a.dni[d]?.length>1)el(plan,'strong','Jednostki · '+a.dni[d].length)
        for(const j of a.dni[d]??[])jednostka(plan,j.stan==='wykonany'&&!j.zrobione&&!j.wykonano?{...j,szczegoly:true}:j,el)
      }
      // Starsza odpowiedź zespołu zawiera tylko plan. Pobierz jeden uprawniony
      // wiersz na żądanie, bez parowania treningów po nazwie lub kolejności.
      if(Object.values(a.dni).some(l=>l.some(j=>j.stan==='wykonany'&&!j.zrobione&&!j.wykonano))){
        const szczegoly=przycisk(n,'Pokaż pomiary',async()=>{
          const o=await api('kalendarzOkresu',{cel:a.id,od:r.od,do:r.do})
          if(!w.isConnected)return
          for(const [d,komorka] of komorki){
            const fragment=document.createDocumentFragment()
            for(const j of o.dni[d]?.plan??[])jednostka(fragment,j,el)
            for(const v of o.dni[d]?.poza??[])jednostka(fragment,{...v,typ:v.rodzaj??'Bieg',stan:'poza planem'},el)
            komorka.replaceChildren(fragment)
          }
          szczegoly.hidden=true
          p.focus()
          const info=el(n,'span','Wczytano pomiary','sig-ukryte')
          info.setAttribute('role','status')
        })
        szczegoly.setAttribute('aria-label','Pokaż pomiary · '+a.nazwa)
      }
    }
    if(!r.osoby.length)el(m,'p','Nikogo tu nie ma. Wybierz inną grupę.')
    el(m,'p','Wykonanie jednostki nie oznacza realizacji całego dystansu. Pomiary pokazujemy tylko dla powiązanych wpisów.','sub')
    const s=el(m,'div','','wiersz')
    if(r.strona)przycisk(s,'Poprzednie osoby w kalendarzu',()=>{strona--;return pokaz()})
    if(r.stron>1)el(s,'span',(r.strona+1)+' / '+r.stron)
    if(r.strona+1<r.stron)przycisk(s,'Kolejne osoby w kalendarzu',()=>{strona++;return pokaz()})
    raport(el(m,'details','','reczny'),r)
    return co
  }
  // Podsumowanie grupy za ten sam okres, z porównaniem do poprzedniego o tej samej długości.
  function raport(d,r){
    el(d,'summary','Podsumowanie grupy w tym okresie')
    d.dataset.blok='raport-grupy'
    d.ontoggle=()=>{
      if(!d.open||d.children.length>1)return
      przycisk.wykonaj(async()=>{
        const x=await api('zestawienieZespolu',{od:r.od,do:r.do,...(grupa?{grupa}:{})}),z=x.razem,zm=(a,b)=>b&&r.do<r.dzis?' ('+(a>=b?'+':'−')+Math.round(Math.abs(a/b-1)*100)+'% wobec poprzedniego okresu)':''
        el(d,'p','Trenowało '+z.trenowalo+' z '+z.osob+' osób · treningi '+z.treningi+zm(z.treningi,z.poprzednio.treningi)+' · bieg '+km(z.metry)+zm(z.metry,z.poprzednio.metry)+' · plan: wykonane '+z.wykonane+' z '+z.jednostek+(z.przedNami?', przed nami '+z.przedNami:'')+(r.do<r.dzis?'':'. Okres jeszcze trwa, więc nie porównujemy go z poprzednim.'))
        const t=el(el(d,'div','','kalendarz-zespolu'),'table'),h=el(el(t,'thead'),'tr'),b=el(t,'tbody'),N=['Osoba','Jednostki · wykonane / plan','Bieg łącznie, także poza planem','Poprzednio','Dni z treningiem','Poprzednio dni','Punkty','Plan do']
        for(const n of N)el(h,'th',n).scope='col'
        const w=x.osoby.map(a=>a.plan?[a.nazwa,a.plan.wykonane+' / '+a.plan.jednostek,km(a.bieg.metry),km(a.poprzedni.bieg.metry),String(a.dni),String(a.poprzedni.dni),a.obciazenie.punkty+(a.obciazenie.bezPunktow?' (bez rodzaju '+a.obciazenie.bezPunktow+')':''),a.planDo?dzienPl(a.planDo):'brak']:[a.nazwa,'brak zgody','','','','','',''])
        for(const v of w){const tr=el(b,'tr');v.forEach((y,i)=>{const c=el(tr,i?'td':'th',y);if(!i)c.scope='row'})}
        przycisk(d,'Pobierz podsumowanie (CSV)',()=>{pobierz('zespol-'+r.od+'.csv',csv(N,w));return 'Pobrano podsumowanie.'})
      })
    }
  }
  await pokaz()
  root.odswiez=pokaz
}
