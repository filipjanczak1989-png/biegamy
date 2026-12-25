import {dodaj,dzienPl,opis,km,czas} from './widok-planu.mjs'
// Siatka dni planu z przenoszeniem. Myszą: przeciągnij. Dotykiem i klawiaturą: wybierz trening, potem dzień. Zapis idzie zwykłą drogą: podgląd, potem zatwierdzenie.
const DNI=['pon','wt','śr','czw','pt','sob','ndz']
const OPIS='Przeciągnij trening na inny dzień albo wybierz go i wskaż dzień.'
const krotko=j=>[j.metry?km(j.metry):j.sekundy?czas(j.sekundy):'',j.typ].filter(Boolean).join(' ')
export function siatka(root,o,{el,przycisk,lista},{mozna,moja,upusc}){
  const s=el(root,'section','','siatka-planu'),ruch=Object.values(o.dni).some(x=>x.plan.some(j=>moja(j)))?lista(s,'Po wskazaniu dnia',[['przesun','Przenieś trening'],['kopiuj','Skopiuj trening']],'przesun'):null,stan=el(s,'p',ruch?OPIS:'W tym okresie nie ma treningów, które możesz przenieść.','sub'),pasek=el(s,'div'),t=el(s,'div','','siatka-dni')
  s.dataset.blok='siatka'
  stan.setAttribute('role','status')
  pasek.dataset.podgladSiatki=''
  let wybrany=null
  const wolno=(d,j)=>moja(j)&&mozna(d,j),miejsca=[]
  const wybierz=(w,przyciskJ)=>{
    wybrany=wybrany?.j.id===w?.j.id?null:w
    for(const b of t.querySelectorAll('[data-trening]'))b.setAttribute('aria-pressed',String(wybrany?.j.id===+b.dataset.trening))
    for(const m of miejsca)m.b.hidden=!wybrany||m.d===wybrany.d
    stan.textContent=wybrany?'Wybrany: '+krotko(wybrany.j)+', '+dzienPl(wybrany.d)+'. Wskaż dzień, na który ma trafić.':OPIS
    if(!wybrany)przyciskJ?.focus()
  }
  const poloz=(d,w=wybrany)=>{if(w&&d!==w.d&&d>=o.dzis){
    const n=Math.round((Date.parse(d)-Date.parse(w.d))/86400000)
    wybierz(null)
    przycisk.wykonaj(()=>ruch.value==='kopiuj'&&n<1?'Kopię można położyć tylko na późniejszy dzień.':upusc(pasek,w,n,ruch.value))
  }}
  for(const n of DNI)Object.assign(el(t,'div',n,'siatka-naglowek')).setAttribute('aria-hidden','true')
  for(let d=dodaj(o.od,-((new Date(o.od+'T00:00:00Z').getUTCDay()+6)%7)),koniec=dodaj(o.do,6-(new Date(o.do+'T00:00:00Z').getUTCDay()+6)%7);d<=koniec;d=dodaj(d,1)){
    const dz=d,k=el(t,'div','','siatka-dzien'),x=o.dni[d],w=d>=o.od&&d<=o.do
    k.dataset.dzien=d
    k.setAttribute('role','group')
    k.setAttribute('aria-label',dzienPl(d))
    if(!w)k.dataset.poza=''
    if(d===o.dzis)k.dataset.dzis=''
    el(k,'span',d.endsWith('-01')||d===o.od?+d.slice(8)+'.'+d.slice(5,7):String(+d.slice(8)),'siatka-nr')
    if(!w)continue
    for(const v of o.starty.filter(v=>v.dzien===d))el(k,'b','Start · '+v.nazwa)
    for(const v of o.przerwy.filter(v=>v.od<=d&&v.do>=d))el(k,'i',v.nazwa||v.rodzaj).dataset.przerwa=v.rodzaj
    for(const j of x?.plan??[]){
      const b=el(k,wolno(d,j)?'button':'span',krotko(j),'siatka-trening')
      b.dataset.stan=j.stan
      b.title=opis(j)
      if(b.tagName!=='BUTTON')continue
      b.type='button'
      b.draggable=true
      b.dataset.trening=j.id
      b.setAttribute('aria-pressed','false')
      b.setAttribute('aria-label',krotko(j)+', '+dzienPl(d)+'. Wybierz, żeby przenieść')
      b.onclick=()=>wybierz({j,d:dz},b)
      b.ondragstart=e=>{e.dataTransfer.setData('text/plain',String(j.id));e.dataTransfer.effectAllowed='move';wybrany=null;wybierz({j,d:dz})}
      b.ondragend=()=>{if(wybrany)wybierz(null)}
    }
    for(const v of x?.poza??[])el(k,'span',krotko({...v,typ:v.rodzaj??'bieg'}),'siatka-trening').dataset.stan='poza'
    if(d<o.dzis)continue
    const b=el(k,'button','Tutaj','siatka-tu')
    b.type='button'
    b.hidden=true
    b.setAttribute('aria-label','Przenieś tutaj · '+dzienPl(d))
    b.onclick=()=>poloz(dz)
    miejsca.push({d,b})
    k.ondragover=e=>{if(wybrany&&wybrany.d!==dz){e.preventDefault();k.dataset.nad=''}}
    k.ondragleave=()=>{delete k.dataset.nad}
    k.ondrop=e=>{e.preventDefault();delete k.dataset.nad;poloz(dz)}
  }
  s.onkeydown=e=>{if(e.key==='Escape'&&wybrany)wybierz(null)}
}
