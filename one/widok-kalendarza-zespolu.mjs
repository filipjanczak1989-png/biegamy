import {dodaj,dzienPl,dzis,km,czas,ile} from './widok-planu.mjs'
import {csv,pobierz} from './eksport.mjs'
// Tydzień, dwa albo cztery tygodnie wielu osób na jednym ekranie. Kliknięcie w osobę otwiera jej plan. Dane i zgody jak na ekranie osoby.
const pon=d=>dodaj(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7))
const ZNAK={wykonany:'✓',niewykonany:'✕','brak danych':'?',zaplanowany:'','poza planem':'+',odpoczynek:''},SLOWO={wykonany:'zrobiony',niewykonany:'niezrobiony','brak danych':'bez danych o wykonaniu',zaplanowany:'w planie','poza planem':'poza planem',odpoczynek:'dzień wolny'}
// Przy zrobionym treningu stoi to, co naprawdę zrobiono. Plan zostaje obok tylko wtedy, gdy wyszło inaczej.
const miara=j=>j.metry?km(j.metry):j.sekundy?czas(j.sekundy):j.typ
const inaczej=j=>j.wykonano&&(j.metry?j.wykonano.metry!==j.metry:j.sekundy?j.wykonano.sekundy!==j.sekundy:false)
const zrobione=j=>j.metry&&j.wykonano.metry?km(j.wykonano.metry):j.wykonano.sekundy?czas(j.wykonano.sekundy):miara(j)
const krotko=j=>inaczej(j)?zrobione(j)+' / plan '+miara(j):miara(j)
export async function widokKalendarzaZespolu(root,{el,przycisk,lista,api},otworz){
  const m=el(root,'section')
  m.dataset.blok='kalendarz-zespolu'
  let od=pon(dzis()),dni=7,grupa='',strona=0
  async function pokaz(co){
    const r=await api('kalendarzZespolu',{od,dni,strona,...(grupa?{grupa}:{})})
    if(!m.isConnected)return
    strona=r.strona
    m.replaceChildren()
    const b=el(m,'div','','wiersz'),z=lista(b,'Zakres',[[7,'Tydzień'],[14,'Dwa tygodnie'],[28,'Cztery tygodnie']],dni),g=lista(b,'Grupa w kalendarzu',[['','Wszyscy'],...r.grupy.map(x=>[x,x])],grupa)
    z.onchange=()=>przycisk.wykonaj(()=>{dni=+z.value;return pokaz()})
    g.onchange=()=>przycisk.wykonaj(()=>{grupa=g.value;strona=0;return pokaz()})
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
      p.onclick=()=>przycisk.wykonaj(()=>otworz('Plan i wykonanie',a.id))
      for(const d of l){
        const x=el(w,'td')
        if(d===r.dzis)x.dataset.dzis=''
        for(const v of a.starty.filter(v=>v.dzien===d))el(x,'b','Start '+km(v.metry)).title=v.nazwa
        for(const j of a.dni[d]??[]){
          const s=el(x,'span',(ZNAK[j.stan]?ZNAK[j.stan]+' ':'')+krotko(j),'siatka-trening')
          s.dataset.stan=j.stan==='poza planem'?'poza':j.stan
          s.title=j.typ+' · '+SLOWO[j.stan]+(j.wlasny?' · własny':'')+(j.pora?' · '+j.pora:'')
          s.setAttribute('aria-label',j.typ+' '+krotko(j)+', '+SLOWO[j.stan])
        }
      }
    }
    if(!r.osoby.length)el(m,'p','Nikogo tu nie ma. Wybierz inną grupę.')
    el(m,'p','✓ zrobiony · ✕ niezrobiony · ? bez danych o wykonaniu · + poza planem. Bez znaku: trening w planie.','sub')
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
        const t=el(el(d,'div','','kalendarz-zespolu'),'table'),h=el(el(t,'thead'),'tr'),b=el(t,'tbody'),N=['Osoba','Wykonane / plan','Bieg','Poprzednio','Dni z treningiem','Poprzednio dni','Punkty','Plan do']
        for(const n of N)el(h,'th',n).scope='col'
        const w=x.osoby.map(a=>a.plan?[a.nazwa,a.plan.wykonane+' / '+a.plan.jednostek,km(a.bieg.metry),km(a.poprzedni.bieg.metry),String(a.dni),String(a.poprzedni.dni),a.obciazenie.punkty+(a.obciazenie.bezPunktow?' (bez rodzaju '+a.obciazenie.bezPunktow+')':''),a.planDo?dzienPl(a.planDo):'brak']:[a.nazwa,'brak zgody','','','','','',''])
        for(const v of w){const tr=el(b,'tr');v.forEach((y,i)=>{const c=el(tr,i?'td':'th',y);if(!i)c.scope='row'})}
        przycisk(d,'Pobierz podsumowanie (CSV)',()=>{pobierz('zespol-'+r.od+'.csv',csv(N,w));return 'Pobrano podsumowanie.'})
      })
    }
  }
  await pokaz()
}
