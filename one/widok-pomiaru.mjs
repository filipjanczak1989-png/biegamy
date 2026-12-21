import {formularzOceny,odczucia} from './odczucia.mjs'
// Widok na żądanie. Historia odwołanej lub zmienionej jednostki jest tylko do odczytu.
export function rozwinPomiar(root,b,cel,archiwum,{el,lista,przycisk,api}){
  if(!b.odcinki||b.decyzja==='odwołano')return
  const panel=el(root,'div')
  const edycja=!cel&&!archiwum
  const nazwa=archiwum?'Pomiary z wersji '+b.wersja:'Odcinki z biegu nr '+b.id
  const otworz=przycisk(panel,nazwa,()=>pokaz())
  const opis=(etap,raz)=>etap?etap+'. '+b.odcinki[etap-1].rodzaj+' · '+raz+'/'+b.odcinki[etap-1].powtorzenia:'Dodatkowy nr '+raz
  const wynik=w=>[w.metry===null?'':w.metry+' m',w.sekundy===null?'':w.sekundy+' s'].filter(Boolean).join(' · ')
  async function pokaz(wybor){
    const plan=b.wersja
    const r=await api('pomiary',{plan,...(cel?{cel}:{})})
    if(!panel.isConnected)return
    panel.replaceChildren()
    panel.style.flexBasis='100%'
    const t=el(panel,'h3','Zapis ręczny · wersja '+plan)
    t.tabIndex=-1
    el(panel,'p','Wskazanie zawodnika. Bez doliczania kilometrów. Brak wpisu nie oznacza pominięcia odcinka.')
    const razem=b.odcinki.reduce((s,x)=>s+x.powtorzenia,0)
    el(panel,'strong','Opisane powtórzenia · '+r.wpisy.filter(x=>x.etap).length+' z '+razem)
    const minuty=tempo=>{
      const s=Math.round(tempo)
      return s?Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' min/km':'poniżej 1 s/km'
    }
    for(const seria of r.serie){
      const celEtapu=b.odcinki[seria.etap-1]
      const opisSerii=[seria.etap+'. '+celEtapu.rodzaj+' · zapisano '+seria.zapisano+' z '+celEtapu.powtorzenia]
      if(seria.tempo===null)opisSerii.push('Do obliczenia tempa podaj czas i dystans razem')
      else{
        opisSerii.push('Tempo łączne '+minuty(seria.tempo))
        opisSerii.push('Z czasem i dystansem '+seria.zTempem)
        if(seria.wCelu!==null)opisSerii.push('W zakresie tempa '+seria.wCelu+' z '+seria.zTempem)
      }
      el(panel,'p',opisSerii.join(' · '))
    }
    const klucz=x=>x.etap+'/'+x.raz
    const wpisy=new Map(r.wpisy.map(x=>[klucz(x),x]))
    for(const w of r.wpisy){
      const linia=el(panel,'div','','linia')
      el(linia,'b',opis(w.etap,w.raz))
      el(linia,'span',wynik(w))
      if(w.tempo!=null)el(linia,'span',minuty(w.tempo))
      el(linia,'span',w.ocena)
      if(w.roznica!==null)el(linia,'span','Odchylenie '+(w.roznica>0?'+':'')+w.roznica+(w.miara==='metry'?' m':' s'))
    }
    if(edycja&&r.nr>=3000)el(panel,'p','Osiągnięto limit wpisów dla tego biegu. Historia pozostaje dostępna.')
    if(edycja&&r.nr<3000){
      const pola=el(panel,'div','','wiersz')
      const opcje=b.odcinki.map((x,i)=>[i+1,(i+1)+'. '+x.rodzaj+' · '+(x.metry?x.metry+' m':x.sekundy+' s')])
      const etap=lista(pola,'Etap',[...opcje,[0,'Poza planem']],wybor?.etap??1)
      const raz=lista(pola,'Powtórzenie',[])
      function liczba(n,max){
        const x=el(el(pola,'label',n),'input')
        x.type='number'
        x.min=1
        x.max=max
        return x
      }
      const m=liczba('Metry',10000000),s=liczba('Sekundy',172800)
      const akcje=el(panel,'div','','wiersz')
      const zapisz=przycisk(akcje,'Zapisz odcinek',async()=>{
        if(!m.reportValidity()||!s.reportValidity())return
        if(!m.value&&!s.value)return 'Podaj dystans lub czas odcinka.'
        const q={plan,nr:r.nr,etap:+etap.value,raz:+raz.value,metry:m.valueAsNumber||null,sekundy:s.valueAsNumber||null}
        const stary=wpisy.get(klucz(q))
        if(stary&&stary.metry===q.metry&&stary.sekundy===q.sekundy)return 'Pomiar już zapisany.'
        await api('pomiar',q)
        await pokaz(q)
        return 'Zapisano ręczny pomiar odcinka.'
      },'glowny')
      function stan(){
        const stary=wpisy.get(etap.value+'/'+raz.value)
        m.value=stary?.metry??''
        s.value=stary?.sekundy??''
        zapisz.textContent=stary?'Zapisz korektę odcinka':'Zapisz odcinek'
      }
      function zmianaEtapu(){
        raz.replaceChildren()
        const ile=b.odcinki[+etap.value-1]?.powtorzenia??100
        for(let i=1;i<=ile;i++)el(raz,'option',String(i)+(wpisy.has(etap.value+'/'+i)?' · zapisano':'')).value=i
        stan()
      }
      etap.onchange=zmianaEtapu
      raz.onchange=stan
      zmianaEtapu()
      if(wybor){raz.value=wybor.raz;stan()}
    }
    if(r.historia.length){
      const d=el(panel,'details')
      el(d,'summary','Historia pomiarów · '+r.nr)
      d.ontoggle=()=>{
        if(!d.open||d.children.length>1)return
        for(const x of r.historia)el(d,'p',x.nr+' · '+opis(x.etap,x.raz)+' · '+wynik(x))
      }
    }
    if(r.nr&&cel&&r.ocena){
      el(panel,'h4','Samopoczucie zawodnika · '+odczucia[r.ocena.feel])
      if(r.ocena.comment)el(panel,'p',r.ocena.comment)
    }
    if(r.nr&&!cel){
      const zapiszOcene=(_,q)=>api('ocenaBiegu',{...q,plan})
      formularzOceny(panel,{nr:r.nr,ocena:r.ocena,mozna:true},
        {el,lista,przycisk,api:zapiszOcene},()=>pokaz(wybor))
    }
    przycisk(panel,'Zamknij odcinki',()=>{panel.style.flexBasis='';panel.replaceChildren(otworz);requestAnimationFrame(()=>otworz.focus())})
    requestAnimationFrame(()=>{
      if(!t.isConnected)return
      t.focus({preventScroll:true})
      t.style.scrollMarginTop='6rem'
      t.scrollIntoView({block:'start'})
    })
  }
}
