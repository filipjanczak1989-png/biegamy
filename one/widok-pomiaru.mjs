import {formularzOceny,odczucia} from './odczucia.mjs'
import {metryka,raportFit,edytujFit} from './widok-fit.mjs'
import {opisSerii as rownosc,opisPrzebiegu} from './widok-nauki.mjs'
// Widok na żądanie. Historia odwołanej lub zmienionej jednostki jest tylko do odczytu.
export function rozwinPomiar(root,b,cel,archiwum,{el,lista,przycisk,api,zmianaFit,wSkrzynce=false}){
  if(!b.odcinki||b.decyzja==='odwołano')return
  const panel=el(root,'div')
  const edycja=!cel&&!archiwum
  const nazwa=archiwum?'Pomiary z wersji '+b.wersja:'Odcinki z biegu nr '+b.id
  const otworz=przycisk(panel,nazwa,()=>pokaz())
  const opis=(etap,raz)=>etap<0?'Przerwa po '+(-etap)+'. etapie · '+raz:etap?etap+'. '+b.odcinki[etap-1].rodzaj+' · '+raz+'/'+b.odcinki[etap-1].powtorzenia:'Dodatkowy nr '+raz
  const wynik=w=>[w.metry===null?'':w.metry+' m',w.sekundy===null?'':w.sekundy+' s'].filter(Boolean).join(' · ')
  // Skrót z raportu wskazuje ten sam panel. Nie kasuj rozpoczętej korekty.
  let wczytano
  const wczytaj=()=>api('pomiary',{plan:b.wersja,...(cel?{cel}:{})})
  const stan=r=>JSON.stringify([r.nr,r.znacznik,r.ocena?.wersja,r.uwagi.length])
  return async()=>{
    const naglowek=panel.querySelector('h3')
    if(!naglowek)return pokaz()
    const aktualne=await wczytaj()
    if(!panel.isConnected)return
    if(stan(aktualne)!==wczytano){
      await pokaz(undefined,aktualne)
      return 'Zmieniono pomiary lub dostęp. Sprawdź aktualne dane.'
    }
    requestAnimationFrame(()=>naglowek.focus())
    naglowek.scrollIntoView({block:'start'})
  }
  async function pokaz(wybor,odczyt){
    const plan=b.wersja
    const r=odczyt??await wczytaj()
    wczytano=stan(r)
    if(!panel.isConnected)return
    panel.replaceChildren()
    panel.style.flexBasis='100%'
    const t=el(panel,'h3',(r.plik?.format==='gpx'?'Segmenty GPX · wersja ':r.plik?'Okrążenia FIT · wersja ':'Zapis ręczny · wersja ')+plan)
    t.tabIndex=-1
    let opisy
    if(r.plik){
      el(panel,'p','Pomiary opisują wykonanie tej wersji planu. Nie dodają kilometrów do dziennika ani nie potwierdzają realizacji planu.')
      opisy=raportFit(panel,r,b,el)
    }
    else el(panel,'p','Wskazanie zawodnika. Bez doliczania kilometrów. Brak wpisu nie oznacza pominięcia odcinka.')
    const odpowiedz=r.uwagi.find(x=>x.aktualna)
    if(odpowiedz&&!wSkrzynce){
      el(panel,'h4','Odpowiedź trenera')
      el(panel,'p',odpowiedz.tekst)
    }
    const razem=b.odcinki.reduce((s,x)=>s+x.powtorzenia,0)
    if(!r.plik)el(panel,'strong','Opisane powtórzenia · '+r.wpisy.filter(x=>x.etap>0).length+' z '+razem)
    const minuty=tempo=>{
      const s=Math.round(tempo)
      return s?Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' min/km':'poniżej 1 s/km'
    }
    for(const seria of r.serie){
      const celEtapu=b.odcinki[seria.etap-1]
      const opisSerii=[seria.etap+'. '+celEtapu.rodzaj+' · zapisano '+seria.zapisano+' z '+celEtapu.powtorzenia]
      if(seria.tempo===null)opisSerii.push(r.plik?'Brak pełnego pomiaru czasu stopera i dystansu':'Do obliczenia tempa podaj czas i dystans razem')
      else{
        opisSerii.push('Tempo łączne '+minuty(seria.tempo))
        opisSerii.push('Z czasem i dystansem '+seria.zTempem)
        if(seria.wCelu!==null)opisSerii.push('W zakresie tempa '+seria.wCelu+' z '+seria.zTempem)
      }
      const rowno=rownosc(r.wpisy.filter(x=>x.etap===seria.etap))
      if(rowno)opisSerii.push(rowno)
      el(panel,'p',opisSerii.join(' · '))
    }
    // Bieg jednym ciągiem: połowy, równość i dryf z okrążeń ostatniego pliku.
    if(r.plik&&b.odcinki.length===1&&b.odcinki[0].powtorzenia===1){
      const partia=Math.max(...r.historia.map(x=>x.partia??0))
      opisPrzebiegu(panel,r.historia.filter(x=>x.partia===partia),b.typ,{el})
    }
    const klucz=x=>x.etap+'/'+x.raz
    const wpisy=new Map(r.wpisy.map(x=>[klucz(x),x]))
    for(const w of r.wpisy){
      const linia=el(panel,'div','','linia')
      el(linia,'b',opis(w.etap,w.raz))
      el(linia,'span',wynik(w))
      if(w.tempo!=null)el(linia,'span',minuty(w.tempo))
      el(linia,'span',w.etap<0?'Przerwa':w.ocena)
      if(w.lap)el(linia,'span',metryka(w))
      if(opisy?.has(w))el(linia,'span',opisy.get(w))
      if(w.roznica!==null)el(linia,'span','Odchylenie '+(w.roznica>0?'+':'')+w.roznica+(w.miara==='metry'?' m':' s'))
    }
    if(edycja&&r.nr>=3000)el(panel,'p','Osiągnięto limit wpisów dla tego biegu. Historia pozostaje dostępna.')
    if(edycja&&!r.plik&&r.nr<3000){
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
    if(edycja&&(!r.nr||r.plik))edytujFit(panel,b,r,{el,lista,przycisk,api},()=>{zmianaFit?.();return pokaz()})
    if(r.historia.length){
      const d=el(panel,'details')
      el(d,'summary','Historia pomiarów · '+r.historia.length)
      d.ontoggle=()=>{
        if(!d.open||d.children.length>1)return
        for(const x of r.historia)el(d,'p',x.nr+' · '+opis(x.etap,x.raz)+' · '+wynik(x)+(x.lap?' · '+metryka(x):''))
      }
    }
    if(!r.nr&&cel)el(panel,'p','Brak udostępnionych pomiarów.')
    if(r.nr&&cel&&r.ocena){
      el(panel,'h4',r.ocena.feel?'Samopoczucie zawodnika · '+odczucia[r.ocena.feel]:'Zawodnik pokazał okrążenia bez oceny samopoczucia')
      if(r.ocena.comment)el(panel,'p',r.ocena.comment)
    }
    const poprzednie=r.uwagi.filter(x=>!x.aktualna)
    if(poprzednie.length){
      const arch=el(panel,'details')
      el(arch,'summary','Wcześniejsze odpowiedzi · '+poprzednie.length)
      for(const w of poprzednie)el(arch,'p','Po wpisie nr '+w.nr+' · '+w.tekst)
    }
    if(cel&&r.znacznik&&!odpowiedz){
      const pole=el(el(panel,'label','Odpowiedz zawodnikowi'),'textarea')
      pole.maxLength=500
      pole.rows=2
      pole.required=true
      const status=el(panel,'p','Jedna odpowiedź do tej wersji oceny i pomiarów. Zawodnik znajdzie ją w wiadomościach i przy odcinkach.')
      status.setAttribute('role','status')
      przycisk(panel,'Wyślij odpowiedź',async()=>{
        const tekst=pole.value.trim()
        if(!tekst)return 'Wpisz odpowiedź dla zawodnika.'
        try{
          await api('uwagaBiegu',{plan,cel,znacznik:r.znacznik,tekst})
        }catch(e){
          if(e.message!=='409')throw e
          // Nie zostawiaj poprzedniej oceny, gdy dostęp zdążył się zmienić.
          await pokaz()
          return 'Dane zmieniły się. Sprawdź aktualny pomiar i odpowiedź.'
        }
        await pokaz()
        return 'Zapisano odpowiedź przy odcinkach.'
      },'glowny')
    }
    if(r.nr&&!cel&&!wSkrzynce){
      const zapiszOcene=(_,q)=>api('ocenaBiegu',{...q,plan})
      formularzOceny(panel,{nr:r.nr,ocena:r.ocena,mozna:!r.plik||r.plik.mapa.some(Boolean),fit:!!r.plik,gpx:r.plik?.format==='gpx',zgoda:r.zdrowie?.odczucia,wglad:r.wgladTrenera},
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
