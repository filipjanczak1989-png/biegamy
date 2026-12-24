import {klucz,czas} from './widok-planu.mjs'
import {DYSTANSE,nazwaDystansu,zCzasu,poleCzasu,dzienRok,przygotowanie,naglowekPrzygotowan} from './widok-samodzielny.mjs'

// Wybór dystansu startu. Zwraca metry albo null, gdy pole jest niepełne.
export function wyborDystansu(r,metry,{el,lista}){
  const znany=DYSTANSE.some(d=>d[0]===String(metry)),w=lista(r,'Dystans startu',DYSTANSE.map(d=>[d[0],d[1]]),metry?znany?String(metry):'':'10000')
  const inny=Object.assign(el(el(r,'label','Dystans w km'),'input'),{type:'number',min:.1,max:1000,step:.001,value:metry&&!znany?metry/1000:''})
  const ustaw=()=>{inny.parentElement.hidden=w.value!==''}
  w.onchange=ustaw
  ustaw()
  return ()=>{
    if(w.value)return +w.value
    inny.required=true
    return inny.reportValidity()?Math.round(inny.valueAsNumber*1000):null
  }
}

// Zawody i cele startowe: jedna lista na koncie. Trener widzi ją tylko do odczytu, w okresie swojej zgody na plan.
export async function widokStartow(cel,{root,el,przycisk,lista,api},generator){
  const miejsce=el(root,'section')
  const zmien=async(typ,q,co)=>{
    try{await api(typ,q)}catch(e){if(!['404','409'].includes(e.message))throw e;await pokaz();return 'Dane zmieniły się w innym oknie. Sprawdź je i spróbuj ponownie.'}
    await pokaz()
    return co
  }
  function edytor(d,w){
    const id=w?.id??klucz(),r=el(d,'div','','wiersz'),pole=(o,typ,a)=>Object.assign(el(el(r,'label',o),'input'),{type:typ,...a})
    const nazwa=pole('Nazwa zawodów','text',{required:true,maxLength:120,value:w?.nazwa??''}),dzien=pole('Dzień startu','date',{required:true,min:'2000-01-01',max:'2099-12-31',value:w?.dzien??''})
    const dystans=wyborDystansu(r,w?.metry,{el,lista}),docelowy=poleCzasu(r,'Docelowy czas startu (opcjonalny)',w?.cel,{el})
    przycisk(d,w?'Zapisz start':'Dodaj start',()=>{
      const metry=dystans()
      if(![nazwa,dzien,docelowy].every(p=>p.reportValidity())||!nazwa.value.trim()||!metry)return 'Podaj nazwę, dzień i dystans.'
      const c=docelowy.value?zCzasu(docelowy.value):null
      if(c!==null&&(c/metry*1000<120||c/metry*1000>1800))return 'Ten czas nie pasuje do dystansu. Dłuższy czas wpisz razem z sekundami, na przykład 1:45:10.'
      return zmien('zapiszStart',{id,wersja:w?.wersja??0,nazwa:nazwa.value.trim(),dzien:dzien.value,metry,cel:c},w?'Zmieniono start.':'Dodano start.')
    },'glowny')
  }
  function karta(r,w,x){
    const b=el(r,'section','','zapis'),p=x.przygotowania.find(z=>z.id===w.id),dys=DYSTANSE.find(d=>d[0]===String(w.metry))
    b.dataset.start=w.nazwa
    el(b,'h3',w.nazwa).style.overflowWrap='anywhere'
    el(b,'p',[dzienRok(w.dzien),nazwaDystansu(w.metry),w.cel?'cel '+czas(w.cel):''].filter(Boolean).join(' · '))
    if(p){naglowekPrzygotowan(b,p,w,x.prognozy,cel,{el});przygotowanie(b,p,{el})}
    if(cel)return
    if(p&&dys?.[2]&&w.dzien>x.dzis)przycisk(b,'Ułóż plan do startu',()=>generator({dystans:dys[2],data:w.dzien,cel:w.cel})).setAttribute('aria-label','Ułóż plan do startu · '+w.nazwa)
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
  async function pokaz(){
    const x=await api('mojeStarty',cel?{cel}:{})
    if(!miejsce.isConnected)return
    miejsce.replaceChildren()
    el(miejsce,'h2',cel?x.podopieczny+' · cele startowe':'Moje cele startowe')
    el(miejsce,'p',cel?'Widzisz starty zapisane w okresie Twojej zgody na plan.':'Dodaj zawody, do których się przygotowujesz. Trener zobaczy je, jeśli ma Twoją zgodę na plan.')
    const przed=x.starty.filter(w=>w.dzien>=x.dzis),po=x.starty.filter(w=>w.dzien<x.dzis).reverse()
    for(const w of przed)karta(miejsce,w,x)
    if(!przed.length)el(miejsce,'p','Nie ma zaplanowanych startów.')
    if(!cel){const d=el(miejsce,'details','','reczny');el(d,'summary','Dodaj start');edytor(d,null)}
    if(po.length){const d=el(miejsce,'details');el(d,'summary','Minione · '+po.length);for(const w of po)karta(d,w,x)}
  }
  await pokaz()
}
