import {podstawaPrognozy} from './widok-planu.mjs'
import {podgladKopii} from './widok-planu.mjs'
import {klucz,km,km as kmTekst,czas,dodaj,dzienPl,dzis,ile} from './widok-planu.mjs'

export const DYSTANSE=[['5000','5 km','5k','5 km'],['10000','10 km','10k','10 km'],['21098','Półmaraton','half','półmaraton'],['42195','Maraton','marathon','maraton'],['','Inny dystans',null,null]]
export const nazwaDystansu=m=>DYSTANSE.find(d=>d[0]===String(m))?.[1]??km(m)
const KOLIZJE=[['dodaj','Dodaj obok'],['pomin','Pomiń ten dzień'],['zastap','Zastąp moje wcześniejsze treningi']]
export const zCzasu=t=>/^(\d{1,3}:)?[0-5]?\d:[0-5]\d$/.test(t)?t.split(':').reduce((n,v)=>n*60+Number(v),0):null
export const poleCzasu=(r,nazwa,v,{el})=>Object.assign(el(el(r,'label',nazwa),'input'),{type:'text',inputMode:'numeric',pattern:'(\\d{1,3}:)?[0-5]?\\d:[0-5]\\d',placeholder:'45:30 albo 1:45:10',value:v?czas(v):''})
export const dzienRok=d=>dzienPl(d)+' '+d.slice(0,4)

// Pod gotowym planem z generatora: sprawdzenie, a potem zapis do własnego kalendarza. Dane są te same, z których powstał plan na ekranie.
export async function zapisPlanu(root,dane,{el,przycisk,lista,api},poZapisie){
  const {sam}=await api('mojePlany',{}),r=el(root,'section','','zapis')
  r.dataset.zapisPlanu=''
  el(r,'h2','Zapisz w moim kalendarzu')
  if(sam)return el(r,'p','Jesteś swoim trenerem lub trenerką. Ułóż ten plan w roli trenera, w „Warsztat planów”.')
  el(r,'p','Każdy trening możesz potem zmienić, przesunąć albo usunąć. Planu od trenera to nie zmienia.')
  const tryb=lista(r,'Gdy dzień jest już zajęty',KOLIZJE,'dodaj')
  przycisk(r,'Sprawdź przed zapisem',async()=>{
    miejsce.replaceChildren()
    const q={...dane,kolizje:tryb.value},p=await api('podgladPlanu',q),numer=klucz()
    if(!p.ok)return p.powod
    el(miejsce,'h3',dzienPl(p.od)+' – '+dzienRok(p.do))
    el(miejsce,'p',['nowe treningi · '+p.nowe,p.zastapione?'zastąpione · '+p.zastapione:'',p.pominiete?'pominięte · '+p.pominiete:''].filter(Boolean).join(' / '))
    if(p.zajete.length)el(miejsce,'p','Masz już własne treningi · '+p.zajete.map(dzienPl).join(', ')+(p.zajete.length===10?' i dalej':''))
    if(p.zTrenerem)el(miejsce,'p','Dni, w których plan ma też trener · '+p.zTrenerem+'. Uzgodnij z nim, co robisz, albo wybierz pominięcie zajętych dni.','uwaga')
    if(p.twarde.length)return 'Nie da się dodać: '+p.twarde.map(x=>dzienPl(x.data)).join(', ')+'. W tych dniach masz dzień wolny albo taki sam trening. Wybierz pominięcie lub zastąpienie.'
    if(!p.nowe)return 'Nie ma czego dodać. Wszystkie dni planu są zajęte.'
    przycisk(miejsce,'Zapisz plan w kalendarzu',async()=>{
      let w
      try{w=await api('zapiszPlan',{...q,klucz:numer,wersja:p.wersja,podpis:p.podpis})}
      catch(e){if(e.message!=='409')throw e;miejsce.replaceChildren();return 'Kalendarz zmienił się po sprawdzeniu. Nic nie zapisano. Sprawdź ponownie.'}
      await poZapisie(p.od)
      return w.ponowienie?'Ten plan jest już w kalendarzu.':'Plan jest w kalendarzu. Treningów · '+w.wstawiono+'.'
    },'glowny')
  })
  const miejsce=el(r,'div')
  tryb.onchange=()=>miejsce.replaceChildren()
}

// Pod tygodniem w „Plan i wykonanie”: kopia własnego tygodnia i cofnięcie całego zapisu.
export async function kopieIplany(root,t,{el,przycisk,lista,api},odswiez){
  const {plany}=await api('mojePlany',{}),moje=t.jednostki.filter(j=>j.autor==='zawodnik')
  const zapisz=async(typ,q,co)=>{
    let w
    try{w=await api(typ,q)}catch(e){if(e.message!=='409')throw e;await odswiez();return 'Nie zapisano. Dzień docelowy jest zajęty przez dzień wolny lub taki sam trening albo plan się zmienił.'}
    await odswiez()
    return co(w)
  }
  if(moje.length){
    const d=el(root,'details','','reczny'),numer=klucz()
    el(d,'summary','Skopiuj ten tydzień')
    el(d,'p','Kopiujemy Twoje własne treningi z tego tygodnia, a nie plan trenera ani wykonanie.','sub')
    const r=el(d,'div','','wiersz'),teraz=dodaj(t.od,7)>t.dzis?dodaj(t.od,7):t.od
    const doT=lista(r,'Do tygodnia od',Array.from({length:26},(_,i)=>dodaj(teraz,7*i)).filter(x=>x!==t.od&&dodaj(x,6)>=t.dzis).map(x=>[x,dzienRok(x)]))
    const proc=Object.assign(el(el(r,'label','Objętość w procentach'),'input'),{type:'number',min:30,max:200,step:1,value:100,required:true})
    const tryb=lista(r,'Gdy dzień jest już zajęty',KOLIZJE,'pomin')
    podgladKopii(d,proc,moje,el)
    el(d,'small','Przed uwzględnieniem kolizji w docelowym tygodniu.')
    przycisk(d,'Skopiuj tydzień',()=>proc.reportValidity()?zapisz('kopiujTydzien',{z:t.od,do:doT.value,procent:proc.valueAsNumber,kolizje:tryb.value,klucz:numer,wersja:t.wersje.wlasny},
      w=>'Skopiowano treningów · '+(w.wstawiono??0)+(w.pominieto?', pominięto · '+w.pominieto:'')+'.'):'Podaj objętość od 30 do 200 procent.','glowny')
  }
  if(plany.length){
    const d=el(root,'details','','reczny')
    el(d,'summary','Zapisane plany i kopie · '+plany.length)
    for(const x of plany){
      const l=el(d,'div','','linia')
      l.dataset.planWlasny=x.nr
      el(l,'b',x.nazwa)
      el(l,'span',dzienPl(x.od)+' – '+dzienRok(x.do)+(x.cofnieto?' · cofnięte':''))
      if(!x.cofnieto)przycisk(l,'Cofnij zapis',()=>zapisz('cofnijPlan',{nr:x.nr},w=>'Usunięto z planu · '+w.odwolano+(w.przywrocono?', przywrócono · '+w.przywrocono:'')+(w.zostalo?'. Bez zmian zostało · '+w.zostalo+', bo te treningi minęły, są wykonane albo je zmieniono':'')+'.'))
        .setAttribute('aria-label','Cofnij zapis · '+x.nazwa)
    }
  }
}

export function przygotowanie(b,p,{el}){
  const d=el(b,'details'),z=p.tygodnie
  el(d,'summary','Przygotowania tydzień po tygodniu')
  for(const t of z){
    const l=el(d,'div','','linia')
    el(l,'b',dzienPl(t.od)+(t.trwa?' · trwa':''))
    el(l,'span','plan · '+(t.plan.jednostek?ile(t.plan.jednostek,'trening','treningi','treningów')+(t.plan.metry?' · bieganie '+km(t.plan.metry):''):'brak'))
    if(t.wykonano)el(l,'span','dziennik · '+(t.wykonano.biegow?ile(t.wykonano.biegow,'bieg','biegi','biegów')+' · '+km(t.wykonano.metry)+' · najdłuższy '+km(t.wykonano.najdluzszy):'brak biegów'))
  }
  el(d,'p','To zestawienie planu i dziennika, a nie ocena przygotowania.','sub')
}
export function naglowekPrzygotowan(b,p,w,prognozy,cel,{el}){
  el(b,'p',p.dni===0?'Start jest dziś.':'Do startu · '+ile(p.dni,'dzień','dni','dni')+' ('+ile(Math.floor(p.dni/7),'pełny tydzień','pełne tygodnie','pełnych tygodni')+')')
  const plan=p.tygodnie.filter(t=>!t.wykonano||t.trwa).reduce((n,t)=>n+t.plan.jednostek,0)
  el(b,'p',plan?'W planie od tego tygodnia do tygodnia startu · '+ile(plan,'trening','treningi','treningów'):'Od tego tygodnia do startu nie ma jeszcze planu.')
  const g=prognozy.find(x=>x.dystans===DYSTANSE.find(d=>d[0]===String(w.metry))?.[3])
  if(g)el(b,'p',g.od==null?'Przewidywanego czasu nie podajemy. Potrzebny jest wynik z ostatnich 6 miesięcy na sąsiednim dystansie.':'Przewidywany czas · '+czas(g.od)+' – '+czas(g.do)+' · '+podstawaPrognozy(g.zrodlo))
}

// Ekran generatora. Bez wspólnych kont (samo One) zostaje podgląd i plik, bo tam nie ma własnego planu.
export async function widokGeneratora({root,el,przycisk,lista,api},{start,beta,prosbaOZgode,naPlan}){
  const bezBolu=(await api('kontekst')).zdrowie?.odczucia===false
  el(root,'h1','Generator planu')
  el(root,'p',beta?'Plan powstaje z tego, co tu wpiszesz. Do kalendarza trafi dopiero, gdy go zapiszesz. Trener nie jest do tego potrzebny.':'Pobierz własny plan do konsultacji. Plan w kalendarzu pozostanie bez zmian.')
  const r=el(root,'div','','wiersz')
  const dystans=lista(r,'Dystans',[['5k','5 km'],['10k','10 km'],['half','Półmaraton'],['marathon','Maraton']],start.dystans)
  const dni=lista(r,'Treningi w tygodniu',[3,4,5,6].map(n=>[n,n]))
  function pole(n,typ,opcje={}){
    return Object.assign(el(el(r,'label',n),'input'),{type:typ,required:true,...opcje})
  }
  const data=pole('Data zawodów','date',{value:start.data??''})
  const tempo=pole('Obecne tempo na 10 km (min:ss/km)','text',{pattern:'[0-9]{1,2}:[0-5][0-9]',placeholder:'5:00'})
  const km=pole('Obecna objętość (km/tydzień)','number',{min:0.1,max:500,step:'any'})
  const cel=poleCzasu(r,'Docelowy czas (opcjonalny)',start.cel,{el})
  const bol=bezBolu?null:lista(r,'Odczuwany ból',[['','Wybierz'],[0,'Brak'],[1,'Lekki'],[2,'Umiarkowany'],[3,'Silny']])
  if(bol)bol.required=true
  else prosbaOZgode(r,el,'bol')
  if(beta)await zDziennika(root,tempo,km,{el,przycisk,api})
  const wynik=el(root,'section')
  let wersja=0
  r.oninput=()=>{wersja++;wynik.replaceChildren()}
  przycisk(r,'Ułóż plan',async()=>{
    wynik.replaceChildren()
    if(![data,tempo,km,cel,bol].every(p=>!p||p.reportValidity()))return 'Sprawdź dane planu.'
    const [m,s]=tempo.value.split(':').map(Number)
    if(m*60+s<120||m*60+s>1200)return 'Sprawdź tempo na 10 km.'
    const v=++wersja
    const dane={dataStartu:data.value,dystans:dystans.value,dniWTygodniu:+dni.value,km:+km.value,tempo:m*60+s,cel:cel.value?zCzasu(cel.value):null,bol:bol?+bol.value:null}
    const plan=await api('generator',dane)
    if(v!==wersja||!wynik.isConnected)return
    if(!plan.ok){el(wynik,'p',plan.sciana.komunikat);return}
    el(wynik,'p',plan.plan.ai_warnings)
    el(wynik,'p',plan.plan.ai_summary)
    const link=el(wynik,'a','Pobierz plan (JSON)')
    link.download='BiegaMy-'+data.value+'.json'
    link.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(plan,null,2))
    for(const z of plan.meta.zalozenia)el(wynik,'p',z)
    if(beta)await zapisPlanu(wynik,dane,{el,przycisk,lista,api},naPlan)
    let tydzien
    for(const w of plan.treningi){
      if(tydzien!==w.week_number){
        tydzien=w.week_number
        el(wynik,'h2','Tydzień '+tydzien)
      }
      el(wynik,'strong',[w.date,w.workout_type,w.target_distance_km?w.target_distance_km+' km':'',w.target_pace].filter(Boolean).join(' · '))
      el(wynik,'p',w.description??w.title??'')
    }
  })
}
// Podpowiedź z dziennika: prawdziwy wynik i średnia z pełnych tygodni. Nic nie wpisujemy bez kliknięcia.
async function zDziennika(root,tempo,km,{el,przycisk,api}){
  const {rekordy,profil}=await api('analiza',{}),w=rekordy.find(x=>x.dystans==='10 km')?.wyniki.find(x=>x.dzien&&x.dzien>=dodaj(dzis(),-183))
  if(!w&&!profil?.metryTygodnia)return
  const r=el(root,'div','','uwaga')
  r.dataset.zDziennika=''
  el(r,'p',[w?'10 km w '+czas(w.czas)+' ('+dzienRok(w.dzien)+')':'',profil?.metryTygodnia?'średnio '+kmTekst(profil.metryTygodnia)+' biegu tygodniowo z pełnych tygodni dziennika':''].filter(Boolean).join(' · '))
  przycisk(r,'Wstaw te dane',()=>{
    if(w)tempo.value=czas(Math.round(w.czas/10))
    if(profil?.metryTygodnia)km.value=Math.round(profil.metryTygodnia/100)/10
    tempo.dispatchEvent(new Event('input',{bubbles:true}))
    return 'Wstawiono dane z dziennika. Sprawdź je.'
  })
}
