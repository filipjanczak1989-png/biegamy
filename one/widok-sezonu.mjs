import {ulozSezon} from './sezon.mjs'
import {dodaj,dzienPl,km,ile} from './widok-planu.mjs'
import {pole} from './widok-okresu.mjs'
import {wykres,KOLORY} from './signature.mjs'
// Oś sezonu i układanie bloków wstecz od startu. Liczy sezon.mjs. Nic nie zapisuje się bez zatwierdzenia trenera.
const KROTKO={'Zejście z obciążenia':'Zejście',Regeneracja:'Regen.'}
export const celTygodnia=(bloki,od)=>{const b=bloki.find(b=>b.od<=dodaj(od,6)&&b.do>=od);if(!b)return null;const i=Math.round((Date.parse(od)-Date.parse(b.od))/604800000);return b.celeTygodni?.[i]??b.metryTygodnia??null}
export function osSezonu(root,o,{el}){
  const s=el(root,'section','','os-sezonu'),t=o.tygodnie,n=t.length,cele=t.map(x=>celTygodnia(o.bloki,x.od))
  s.dataset.blok='os-sezonu'
  const L=(x)=>[...o.starty.filter(v=>v.dzien>=t[x].od&&v.dzien<=dodaj(t[x].od,6)).map(v=>'start '+(v.priorytet?v.priorytet+' ':'')+v.nazwa),...o.przerwy.filter(v=>v.od<=dodaj(t[x].od,6)&&v.do>=t[x].od).map(v=>v.rodzaj+(v.nazwa?' '+v.nazwa:'')),o.bloki.find(b=>b.od<=dodaj(t[x].od,6)&&b.do>=t[x].od)?.nazwa].filter(Boolean).join(' · ')
  // Tydzień jeszcze przed nami nie ma wykonania. Zero byłoby nieprawdą.
  wykres(s,{tytul:'Oś sezonu',opis:'Kilometry biegu w tygodniu',x:t.map(x=>x.od),etykieta:d=>'Tydzień od '+dzienPl(d),krotko:d=>+d.slice(8)+'.'+d.slice(5,7),niepelny:t.flatMap((x,i)=>x.od<=o.dzis&&dodaj(x.od,6)>=o.dzis?[i]:[]),
    wartosc:v=>km(Math.round(v)),osY:v=>String(v/1000),dodatkowo:L,serie:[{nazwa:'Wykonane',rodzaj:'slupek',kolor:KOLORY.forma,wartosci:t.map(x=>x.od>o.dzis?null:x.bieg.metry)},{nazwa:'Plan',rodzaj:'slupek',kolor:KOLORY.druga,wartosci:t.map(x=>x.plan.jednostek?x.bieg.planMetry:null)},...(cele.some(x=>x!==null)?[{nazwa:'Cel bloku',kolor:'#c7c8ce',wartosci:cele}]:[])]})
  const pas=el(s,'ol','','pas-blokow')
  pas.setAttribute('aria-label','Bloki i starty w tym okresie')
  const dni=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000,ca=dni(o.od,o.do)+1
  for(const b of o.bloki.filter(b=>b.od<=o.do&&b.do>=o.od)){
    const x=el(pas,'li',KROTKO[b.rodzaj]??b.rodzaj),a=b.od<o.od?o.od:b.od,z=b.do>o.do?o.do:b.do
    x.dataset.rodzaj=b.rodzaj
    x.title=b.nazwa+' · '+dzienPl(b.od)+' – '+dzienPl(b.do)
    x.setAttribute('aria-label',x.title)
    x.style.left=dni(o.od,a)/ca*100+'%'
    x.style.width=(dni(a,z)+1)/ca*100+'%'
  }
  for(const v of o.starty.filter(v=>v.dzien>=o.od&&v.dzien<=o.do)){
    const x=el(pas,'li','▲')
    x.dataset.start=v.priorytet??''
    x.title='Start'+(v.priorytet?' '+v.priorytet:'')+' · '+v.nazwa+' · '+dzienPl(v.dzien)
    x.setAttribute('aria-label',x.title)
    x.style.left=dni(o.od,v.dzien)/ca*100+'%'
  }
  if(!pas.children.length)pas.remove()
}
export function ukladSezonu(root,cel,o,{el,przycisk,lista,api},gotowe){
  const d=el(root,'details','','reczny'),przyszle=o.starty.filter(x=>x.dzien>dodaj(o.dzis,13)&&x.stan!=='odwołany')
  d.dataset.blok='uklad-sezonu'
  el(d,'summary','Ułóż sezon do startu')
  el(d,'p','One liczy tygodnie wstecz od startu: baza, budowa, szczyt, zejście z obciążenia i powrót. To propozycja według jawnych reguł, nie prognoza formy. Każdy tydzień możesz poprawić.','sub')
  if(!przyszle.length)return el(d,'p','Zawodnik nie ma zapisanego startu dalej niż za dwa tygodnie. Dodaj start, a potem wróć tutaj.')
  const r=el(d,'div','','wiersz'),p=pole(r,el),start=lista(r,'Najważniejszy start',przyszle.map(x=>[x.id,x.nazwa+' · '+dzienPl(x.dzien)+' · '+km(x.metry)]),(przyszle.find(x=>x.priorytet==='A')??przyszle[0]).id)
  const teraz=p('Kilometry na tydzień teraz','number',{min:1,max:500,step:'any',required:true}),szczyt=p('Kilometry w najcięższym tygodniu','number',{min:1,max:500,step:'any',required:true}),ileT=p('Treningów w tygodniu','number',{min:1,max:14,step:1,value:4,required:true}),cykl=lista(r,'Tydzień lżejszy',[['3','co trzeci'],['4','co czwarty'],['5','co piąty']],'4'),wynik=el(d,'div')
  wynik.setAttribute('aria-live','polite')
  // Podpowiedź z dziennika: średnia z ostatnich czterech pełnych tygodni. Bez danych pole zostaje puste.
  d.ontoggle=()=>{if(d.open&&!teraz.value)przycisk.wykonaj(async()=>{const x=(await api('trendy',{cel,skala:'tydzien',ile:5})).okresy.filter(t=>!t.trwa&&!t.niepelny).slice(-4);if(x.length===4&&!teraz.value){const s=x.reduce((n,t)=>n+t.bieg.metry,0)/4000;if(s>=1){teraz.value=String(Math.round(s));szczyt.value=String(Math.round(s*1.4));return 'Wpisano średnią z ostatnich czterech tygodni: '+Math.round(s)+' km. Popraw, jeśli trzeba.'}}return ''})}
  przycisk(d,'Pokaż propozycję',()=>{
    if(![teraz,szczyt,ileT].every(x=>x.reportValidity()))return 'Uzupełnij pola.'
    const s=przyszle.find(x=>x.id===start.value)
    let x
    try{x=ulozSezon({dzis:o.dzis,start:s,inne:o.starty.filter(v=>v!==s&&v.dzien>o.dzis&&v.stan!=='odwołany'),teraz:teraz.valueAsNumber*1000,szczyt:szczyt.valueAsNumber*1000,treningow:ileT.valueAsNumber,cykl:+cykl.value,przerwy:o.przerwy})}catch(e){if(e.kod!==400)throw e;return e.message}
    wynik.replaceChildren()
    for(const u of x.uwagi)el(wynik,'p',u,'uwaga')
    const pola=[]
    for(const b of x.bloki){
      const w=el(wynik,'section','','zapis'),nazwa=pole(w,el)('Nazwa bloku','text',{maxLength:60,value:b.nazwa,required:true}),tyg=x.tygodnie.filter(t=>t.od>=b.od&&t.do<=b.do)
      w.dataset.blok=b.nazwa
      el(w,'p',b.rodzaj+' · '+dzienPl(b.od)+' – '+dzienPl(b.do)+' · '+ile(b.tygodni,'tydzień','tygodnie','tygodni'),'sub')
      const g=el(w,'div','','wiersz')
      pola.push({b,nazwa,cele:tyg.map(t=>{
        const c=pole(g,el)('Od '+dzienPl(t.od)+(t.lekki?', lżejszy':'')+(t.starty?', start '+t.starty.map(v=>v.priorytet).join(' i '):'')+(t.przerwy?', '+t.przerwy.join(' i ').toLowerCase():'')+' (km)','number',{min:0,max:500,step:'any',value:t.metry/1000,required:true})
        return c
      })})
    }
    const od=x.bloki[0].od,koniec=x.bloki.at(-1).do,stare=o.bloki.filter(b=>b.od<=koniec&&b.do>=od)
    if(stare.length)el(wynik,'p','Zastąpi obecne bloki: '+stare.map(b=>b.nazwa).join(', ')+'. Treningi w kalendarzu zostaną.','uwaga')
    przycisk(wynik,stare.length?'Zastąp bloki i zapisz sezon':'Zapisz bloki sezonu',async()=>{
      if(!pola.every(f=>f.nazwa.reportValidity()&&f.nazwa.value.trim()&&f.cele.every(c=>c.reportValidity())))return 'Sprawdź nazwy i kilometry.'
      try{await api('zapiszSezon',{cel,bloki:pola.map(({b,nazwa,cele})=>({nazwa:nazwa.value.trim(),rodzaj:b.rodzaj,od:b.od,do:b.do,cele:cele.map(c=>Math.round(c.valueAsNumber*1000))})),zastap:stare.map(b=>({id:b.id,wersja:b.wersja}))})}
      catch(e){if(e.message!=='409')throw e;return gotowe('Bloki zmieniły się w innym oknie. Nic nie zapisano.')}
      return gotowe('Zapisano sezon · bloki '+pola.length+'. Treningi dodasz z warsztatu planów albo kalendarza.')
    },'glowny')
    return ''
  },'glowny')
}
