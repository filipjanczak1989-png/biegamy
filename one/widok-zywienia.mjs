import {MIKRO} from './mikro.mjs'
import {PRODUKTY,PRZEPISY,ZRODLO} from './biblioteka-jedzenia.mjs'
import {prosbaOZgode} from './odczucia.mjs'
import {widokJadlospisu} from './widok-jadlospisu.mjs'
import {wykres,kafel,plytki,pierscien,karta,KOLORY} from './signature.mjs'
import {widokNawodnienia} from './widok-teczki.mjs'
import '../js/tekst.mjs'
import '../js/przepisy-szukaj.mjs'

const klucz=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
const l=n=>Number(n).toLocaleString('pl-PL',{maximumFractionDigits:2})
const dodaj=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)
const dzienPl=d=>new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'long',timeZone:'UTC'})
const MAKRO=['Białko','Tłuszcz','Węglowodany']
const makro=m=>MAKRO.map((n,i)=>n+' '+l(m[i])+' g').join(' · ')
// Przy niepełnych danych suma jest dolną granicą, więc tak jest nazwana.
const mikro=(m,wpisow)=>Object.entries(m).map(([n,{suma,znane}])=>MIKRO[n][0]+' '+(znane<wpisow?'co najmniej ':'')+l(suma)+' '+MIKRO[n][1]+(znane<wpisow?' (z '+znane+' z '+wpisow+')':''))

const chwilaPl=ms=>new Date(ms).toLocaleString('pl-PL',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Warsaw'})
// Trener nie dowiaduje się, czy przed zgodą coś było. Dowiaduje się tylko, czego pusty dzień nie znaczy.
const PRZED_ZGODA='Brak wpisów, które możesz zobaczyć. Ten dzień zaczął się przed zgodą zawodnika, więc nie wiadomo, czy dziennik był wtedy prowadzony.'
const PO_ZGODZIE='Brak wpisów w tym dniu. To nie znaczy zero kalorii: zawodnik mógł nie zapisać posiłków.'
function sumy(r,d,cel,{el},brak='Brak wpisów w tym dniu. To nie znaczy zero kalorii.'){
  const b=el(r,'div','','uwaga')
  b.dataset.suma=''
  if(!d.lista.length)return el(b,'p',brak)
  const p=plytki(b),e=kafel(p,{nazwa:'Energia',wartosc:l(d.kcal),jednostka:'kcal',opis:cel.kcal?'cel · '+l(cel.kcal)+' kcal':'bez ustalonego celu',znak:'jedzenie'})
  if(cel.kcal){
    e.classList.add('z-pierscieniem')
    pierscien(e,{wartosc:d.kcal,cel:cel.kcal,opis:'Energia względem celu dnia'})
  }
  if(d.makro)for(const [i,n] of MAKRO.entries())kafel(p,{nazwa:n,wartosc:l(Math.round(d.makro[i])),jednostka:'g',opis:cel.makro?'cel · '+l(cel.makro[i])+' g':d.porcje<d.lista.length?'z '+d.porcje+' z '+d.lista.length+' wpisów':''})
  el(b,'b','Razem · '+l(d.kcal)+' kcal'+(cel.kcal?' z '+l(cel.kcal):''))
  if(d.makro)el(b,'p',makro(d.makro)+(d.porcje<d.lista.length?' · skład znany w '+d.porcje+' z '+d.lista.length+' wpisów':''))
  if(cel.makro)el(b,'p','Cel · '+makro(cel.makro))
  const m=mikro(d.mikro,d.lista.length)
  if(m.length){
    const s=el(b,'details')
    el(s,'summary','Błonnik, sól, witaminy i minerały')
    for(const t of m)el(s,'p',t)
    el(s,'p','Liczymy tylko to, co jest podane przy produkcie. Brak wartości nie oznacza zera ani niedoboru.','sub')
  }
}
function tydzienJedzenia(r,t,{el},od=null){
  const b=el(r,'details','','zapis')
  b.dataset.tydzien=''
  el(b,'summary','Siedem dni do wybranego dnia · dni z wpisami '+t.dni.filter(d=>d.wpisy).length)
  if(t.dni.some(d=>d.kcal!==null)){
    const cele=[...new Set(t.dni.map(d=>d.cel??null))],staly=cele.length===1&&cele[0]?{wartosc:cele[0],opis:'Linia przerywana · cel '+l(cele[0])+' kcal'}:undefined
    wykres(b,{tytul:'Energia dzień po dniu',opis:'Dzień bez wpisów zostaje pusty. To nie jest zero.',x:t.dni.map(d=>d.data),etykieta:dzienPl,krotko:d=>new Date(d+'T12:00Z').toLocaleDateString('pl-PL',{weekday:'short',timeZone:'UTC'}).replace('.',''),wartosc:v=>l(v)+' kcal',osY:l,odniesienie:staly,serie:[{nazwa:'Energia',rodzaj:'slupek',kolor:KOLORY.forma,wartosci:t.dni.map(d=>d.kcal)}]})
  }
  for(const d of t.dni){
    const w=el(b,'div','','linia')
    el(w,'b',dzienPl(d.data))
    el(w,'span',d.kcal===null?(!od||d.data>od.dzien?'brak wpisów':d.data<od.dzien?'sprzed zgody':'brak wpisów od chwili zgody'):l(d.kcal)+' kcal'+(d.cel&&(!od||d.data>od.dzien)?' z '+l(d.cel):'')+(d.makro?' · '+makro(d.makro)+(d.porcje<d.wpisy?' (niepełny skład)':''):''))
  }
  if(t.energia.ile)el(b,'p','Dni z wpisem i celem · '+t.energia.ile+' · zapisano '+l(t.energia.zapis)+' kcal, suma celów '+l(t.energia.cel)+' kcal')
  if(t.porownanieMakro.ile)el(b,'p','Dni z celem i pełnym składem · '+t.porownanieMakro.ile+' · zapisano '+makro(t.porownanieMakro.zapis)+' · cele '+makro(t.porownanieMakro.cel))
  for(const x of mikro(t.mikro,t.wpisy))el(b,'p',x)
}
function wpisy(r,d,{el},akcje){
  const siatka=el(r,'div','','sig-posilki')
  for(const w of d.lista){
    const b=el(siatka,'section','','zapis')
    b.dataset.posilek=w.nazwa||w.pora
    el(b,'b',w.pora+(w.nazwa?' · '+w.nazwa:'')+' · '+l(w.kcal)+' kcal')
    if(w.makro)el(b,'p',l(w.gramy)+' g · '+makro(w.makro))
    akcje?.(b,w)
  }
}
export async function widokDiety(cel,n){
  const {root,el,przycisk,api}=n,miejsce=el(root,'div')
  let data=null
  async function pokaz(){
    const x=await api('zywienie',{cel,data:data??new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})})
    if(!miejsce.isConnected)return
    data=x.dzien.data
    miejsce.replaceChildren()
    el(miejsce,'h2',x.podopieczny+' · '+dzienPl(data))
    const r=el(miejsce,'div','','wiersz')
    przycisk(r,'Poprzedni dzień',()=>{data=dodaj(data,-1);return pokaz()})
    if(data<x.dzis)przycisk(r,'Następny dzień',()=>{data=dodaj(data,1);return pokaz()})
    const od=x.widoczneOd,przed=d=>!!od&&d<=od.dzien
    if(od){
      const b=el(miejsce,'section','','zapis')
      b.dataset.widoczneOd=''
      el(b,'b','Widzisz posiłki zapisane po '+chwilaPl(od.chwila))
      el(b,'p','Wtedy zaczęła się obecna zgoda zawodnika na wgląd w żywienie. Posiłki dopisane później za wcześniejsze dni też tu będą.')
      if(przed(data)&&x.dzien.lista.length)el(b,'p','Ten dzień zaczął się przed zgodą, więc suma może nie obejmować całego dnia. Dlatego nie porównujemy jej z celem.'+(x.cel.kcal?' Cel dnia · '+l(x.cel.kcal)+' kcal.':''))
    }
    sumy(miejsce,x.dzien,przed(data)?{kcal:null,makro:null}:x.cel,n,przed(data)?PRZED_ZGODA:PO_ZGODZIE)
    wpisy(miejsce,x.dzien,n)
    tydzienJedzenia(miejsce,x.tydzien,n,od)
    el(miejsce,'p','Widzisz te dane za zgodą zawodnika. Może ją cofnąć w każdej chwili. Dziennik nie musi być pełny.','sub')
  }
  await pokaz()
}

export async function widokZywienia(n){
  const {root,el,przycisk,lista,api}=n,miejsce=el(root,'div'),plan=el(root,'div'),biblioteka=el(root,'div')
  let planowanie
  const {zdrowie}=await api('kontekst'),wolno=zdrowie?.zywienie!==false
  let data=document.documentElement.dataset.soul||new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),formularz,k
  async function pokaz(){
    const x=await api('zywienie',{data})
    if(!miejsce.isConnected)return
    miejsce.replaceChildren()
    const r=el(miejsce,'div','','wiersz'),pole=Object.assign(el(el(r,'label','Dzień'),'input'),{type:'date',required:true,max:x.dzis,min:dodaj(x.dzis,-366),value:data})
    przycisk(r,'Pokaż dzień',()=>{if(!pole.reportValidity())return 'Wybierz dzień z ostatniego roku.';data=pole.value;return pokaz()})
    przycisk(r,'Poprzedni dzień',()=>{data=dodaj(data,-1);return pokaz()})
    if(data<x.dzis)przycisk(r,'Następny dzień',()=>{data=dodaj(data,1);return pokaz()})
    el(miejsce,'h2',dzienPl(data))
    sumy(miejsce,x.dzien,x.cel,n)
    if(!wolno)prosbaOZgode(miejsce,el,'zywienie')
    else{
      // Pory dnia jako skróty: widać, co już zapisane, a dotknięcie pustej otwiera wpis na tę porę.
      const pory=plytki(miejsce)
      pory.classList.add('sig-pory')
      for(const [i,p] of x.posilki.entries()){
        const swoje=x.dzien.lista.filter(w=>w.pora===p)
        kafel(pory,{nazwa:p,wartosc:swoje.length?l(swoje.reduce((s,w)=>s+w.kcal,0)):'+',jednostka:swoje.length?'kcal':'',opis:swoje.length?'dodaj kolejny':'dodaj',ton:swoje.length?'jest':'',akcja:()=>formularz.naPore(i)})
      }
    }
    wpisy(miejsce,x.dzien,n,(b,w)=>{
      const a=el(b,'div','','wiersz'),nazwa=w.nazwa||w.pora
      if(wolno)przycisk(a,'Popraw',()=>formularz.wypelnij(w)).setAttribute('aria-label','Popraw · '+nazwa)
      if(wolno&&data<x.dzis)przycisk(a,'Zapisz też dziś',async()=>{
        const {mikro,...e}=w.na100??{}
        await api('wpisPosilku',{data:x.dzis,klucz:klucz(),wersja:null,pora:x.posilki.indexOf(w.pora),nazwa:w.nazwa??'',kcal:w.na100?null:w.kcal,etykieta:w.na100?{gramy:w.gramy,...e}:null,mikro:mikro&&Object.keys(mikro).length?mikro:null})
        await planowanie?.odswiez()
        return 'Skopiowano na dziś.'
      }).setAttribute('aria-label','Zapisz też dziś · '+nazwa)
      let pewne=false
      const u=przycisk(a,'Usuń',async()=>{
        if(!pewne){pewne=true;u.textContent='Potwierdź usunięcie';return 'Usuniętego wpisu nie da się przywrócić.'}
        try{await api('usunPosilek',{klucz:w.klucz,wersja:w.wersja})}catch(e){if(e.message!=='409')throw e;await pokaz();return 'Ten wpis zmienił się w innym oknie. Wczytano aktualny stan.'}
        await pokaz()
        await planowanie?.odswiez()
        return 'Usunięto wpis.'
      })
      u.setAttribute('aria-label','Usuń · '+nazwa)
    })
    if(document.documentElement.hasAttribute('data-beta'))await widokNawodnienia(miejsce,data,n,wolno)
    formularz=wolno?wpisz(miejsce,x):null
    tydzienJedzenia(miejsce,x.tydzien,n)
  }
  function wpisz(r,x){
    const f=el(r,'details','','reczny'),naglowek=el(f,'summary','Dodaj posiłek na ten dzień')
    const pora=lista(f,'Pora posiłku',x.posilki.map((p,i)=>[i,p])),pole=(gdzie,nazwa,o)=>Object.assign(el(el(gdzie,'label',nazwa),'input'),o)
    const nazwa=pole(f,'Nazwa (opcjonalnie)',{type:'text',maxLength:80})
    const rodzaj=lista(f,'Co znasz',[['sklad','Masę i wartości na 100 g'],['kcal','Tylko kalorie całości']],'sklad')
    const sama=el(f,'div'),kcal=pole(sama,'Kalorie całości',{type:'number',min:1,max:10000,step:1})
    const sklad=el(f,'div'),pola={gramy:pole(sklad,'Masa porcji w gramach',{type:'number',min:1,max:5000,step:1})}
    for(const [k,t,max] of [['kcal','Kalorie w 100 g',1000],['bialko','Białko w 100 g',100],['tluszcz','Tłuszcz w 100 g',100],['wegle','Węglowodany w 100 g',100]])pola[k]=pole(sklad,t,{type:'number',min:0,max,step:'any'})
    const wiecej=el(sklad,'details'),dodatki={}
    el(wiecej,'summary','Więcej składników na 100 g (opcjonalnie)')
    el(wiecej,'p','Puste pole oznacza, że wartości nie znasz.')
    for(const [k,[t,j,max]] of Object.entries(MIKRO))dodatki[k]=pole(wiecej,t+' ('+j+')',{type:'number',min:0,max,step:'any'})
    let id=klucz(),wersja=null
    rodzaj.onchange=()=>{
      const s=rodzaj.value==='sklad'
      sklad.hidden=!s
      sama.hidden=s
      kcal.required=!s
      for(const p of Object.values(pola))p.required=s
    }
    rodzaj.onchange()
    const wartosci=(w,mikro)=>{
      for(const n of ['kcal','bialko','tluszcz','wegle'])pola[n].value=w[n]
      for(const [n,p] of Object.entries(dodatki))p.value=mikro?.[n]??''
    }
    const zapisz=przycisk(f,'Zapisz posiłek',async()=>{
      const s=rodzaj.value==='sklad',wszystkie=s?[...Object.values(pola),...Object.values(dodatki)]:[kcal],zly=wszystkie.find(p=>!p.checkValidity())
      if(zly){if(wiecej.contains(zly))wiecej.open=true;zly.reportValidity();return 'Popraw zaznaczone pole.'}
      const e=s?Object.fromEntries(Object.entries(pola).map(([n,p])=>[n,p.valueAsNumber])):null,m=s?Object.fromEntries(Object.entries(dodatki).filter(([,p])=>p.value!=='').map(([n,p])=>[n,p.valueAsNumber])):{}
      if(e&&e.bialko+e.tluszcz+e.wegle>100.00001)return 'Białko, tłuszcz i węglowodany przekraczają razem 100 g.'
      if(e&&((m.cukry??0)>e.wegle+.1||(m.nasycone??0)>e.tluszcz+.1))return 'Cukry nie mogą przekraczać węglowodanów, a tłuszcze nasycone tłuszczu.'
      try{await api('wpisPosilku',{data:x.dzien.data,klucz:id,wersja,pora:Number(pora.value),nazwa:nazwa.value.trim(),kcal:s?null:kcal.valueAsNumber,etykieta:e,mikro:Object.keys(m).length?m:null})}
      catch(b){if(b.message!=='409')throw b;await pokaz();return 'Ten wpis zmienił się w innym oknie. Wczytano aktualny stan.'}
      const zmiana=wersja!==null
      await pokaz()
      await planowanie?.odswiez()
      return zmiana?'Zmieniono wpis.':'Dodano posiłek.'
    },'glowny')
    const otworz=()=>{f.open=true;f.scrollIntoView({block:'start'})}
    return {
      wypelnij(w){
        id=w.klucz
        wersja=w.wersja
        naglowek.textContent='Poprawiasz wpis · '+(w.nazwa||w.pora)
        zapisz.textContent='Zapisz zmianę'
        pora.value=String(x.posilki.indexOf(w.pora))
        nazwa.value=w.nazwa??''
        rodzaj.value=w.na100?'sklad':'kcal'
        rodzaj.onchange()
        if(w.na100){wartosci(w.na100,w.na100.mikro);pola.gramy.value=w.gramy}else kcal.value=w.kcal
        otworz()
        return 'Popraw dane i zapisz zmianę.'
      },
      naPore(i){if(wersja===null)pora.value=String(i);otworz();nazwa.focus({preventScroll:true})},
      // Zaplanowany posiłek bez wartości: ten sam klucz, więc po zapisie jadłospis pozna, że jest już w dzienniku.
      zPlanu(w){
        id=w.klucz
        pora.value=String(w.pora)
        nazwa.value=w.nazwa
        rodzaj.value='kcal'
        rodzaj.onchange()
        otworz()
        return 'Podaj kalorie albo skład i zapisz posiłek.'
      },
      zProduktu(p){
        nazwa.value=p.title
        rodzaj.value='sklad'
        rodzaj.onchange()
        wartosci(p,p.mikro)
        pola.gramy.value=p.gramy??100
        otworz()
        return 'Wybierz porę, popraw masę i zapisz posiłek.'
      }
    }
  }
  const zmienKuchnie=async q=>{k=await api('kuchnia',{...q,wersja:k.wersja,data:new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})})}
  // Przepis z biblioteki potrzebuje swoich produktów. Produkt o tej samej nazwie, który już masz, zostaje bez zmian.
  async function doKuchni(p){
    const ma=t=>k.produkty.find(x=>x.title.toLowerCase()===t.toLowerCase()),dodajProdukt=({title,kcal,bialko,tluszcz,wegle,mikro})=>zmienKuchnie({title,kcal,bialko,tluszcz,wegle,mikro})
    if(!p.ingredients){
      if(ma(p.title))return 'Masz już taki produkt.'
      await dodajProdukt(p)
      return 'Dodano do Twoich produktów.'
    }
    if(k.przepisy.some(x=>x.title.toLowerCase()===p.title.toLowerCase()))return 'Masz już taki przepis.'
    for(const x of p.ingredients)if(!ma(x.item))await dodajProdukt(PRODUKTY.find(y=>y.title===x.item))
    await zmienKuchnie({title:p.title,instrukcja:p.instrukcja,ingredients:p.ingredients.map(x=>({id:ma(x.item).id,gramy:x.gramy}))})
    return 'Dodano przepis razem z produktami.'
  }
  // Źródło widać przy każdym produkcie. Kopia z biblioteki zachowuje je, dopóki nikt nie zmienił wartości.
  const zrodloProduktu=p=>{
    const b=p.zrodlo?p:PRODUKTY.find(x=>x.title===p.title&&['kcal','bialko','tluszcz','wegle'].every(n=>x[n]===p[n]))
    return b?'Źródło · USDA SR Legacy, „'+b.zrodlo+'”':'Źródło · wartości wpisane przez Ciebie'
  }
  function nowyProdukt(r){
    const d=el(r,'details','','reczny')
    el(d,'summary','Nowy produkt')
    el(d,'p','Przepisz wartości na 100 g z etykiety. Składniki dodatkowe uzupełnisz potem przy produkcie.')
    const pole=(nazwa,o)=>Object.assign(el(el(d,'label',nazwa),'input'),o),nazwa=pole('Nazwa produktu',{type:'text',maxLength:60,required:true})
    const pola=[['kcal','Kalorie na 100 g',1000],['bialko','Białko na 100 g',100],['tluszcz','Tłuszcz na 100 g',100],['wegle','Węglowodany na 100 g',100]].map(([k,t,max])=>[k,pole(t,{type:'number',min:0,max,step:'any',required:true})])
    przycisk(d,'Zapisz produkt',async()=>{
      if(![nazwa,...pola.map(p=>p[1])].every(p=>p.reportValidity())||!nazwa.value.trim())return 'Uzupełnij nazwę i wartości.'
      const w=Object.fromEntries(pola.map(([k,p])=>[k,p.valueAsNumber]))
      if(w.bialko+w.tluszcz+w.wegle>100.00001)return 'Białko, tłuszcz i węglowodany przekraczają razem 100 g.'
      if(k.produkty.some(x=>x.title.toLowerCase()===nazwa.value.trim().toLowerCase()))return 'Masz już produkt o tej nazwie.'
      await zmienKuchnie({title:nazwa.value.trim(),...w})
      await pokazBiblioteke('produkty')
      return 'Zapisano produkt.'
    },'glowny')
  }
  // Przepis powstaje z produktów własnych i z biblioteki. Wartości liczy serwer ze składników.
  function nowyPrzepis(r){
    const d=el(r,'details','','reczny'),skladniki=[]
    el(d,'summary','Nowy przepis')
    const nazwa=Object.assign(el(el(d,'label','Nazwa przepisu'),'input'),{type:'text',maxLength:60,required:true})
    const instrukcja=Object.assign(el(el(d,'label','Przygotowanie (opcjonalnie, do 500 znaków)'),'textarea'),{maxLength:500,rows:3})
    const w=el(d,'div','','wiersz'),szukaj=Object.assign(el(el(w,'label','Znajdź składnik'),'input'),{type:'search',maxLength:60}),wybor=lista(w,'Składnik',[])
    const gramy=Object.assign(el(el(w,'label','Masa składnika w gramach'),'input'),{type:'number',min:1,max:5000,step:1,value:100})
    const wszystkie=()=>[...k.produkty,...PRODUKTY.filter(b=>!k.produkty.some(x=>x.title.toLowerCase()===b.title.toLowerCase()))]
    const pokazWybor=()=>{
      const x=(szukaj.value.trim()?globalThis.BM_SZUKAJ.szukajPrzepisow(wszystkie(),szukaj.value).map(v=>v.p):wszystkie()).slice(0,50)
      wybor.replaceChildren()
      for(const p of x)el(wybor,'option',p.title).value=p.title
    }
    szukaj.oninput=pokazWybor
    pokazWybor()
    const spis=el(d,'div'),rysujSpis=()=>{
      spis.replaceChildren()
      skladniki.forEach((s,i)=>{const c=el(spis,'div','','linia');el(c,'b',s.p.title+' · '+s.gramy+' g');przycisk(c,'Usuń składnik',()=>{skladniki.splice(i,1);rysujSpis()}).setAttribute('aria-label','Usuń składnik · '+s.p.title)})
    }
    przycisk(w,'Dodaj składnik',()=>{
      const p=wszystkie().find(x=>x.title===wybor.value)
      if(!p||!gramy.reportValidity())return 'Wybierz składnik i podaj masę.'
      if(skladniki.some(s=>s.p.title===p.title))return 'Ten składnik już jest. Usuń go, żeby zmienić masę.'
      if(skladniki.length===20)return 'Przepis może mieć najwyżej 20 składników.'
      if(skladniki.reduce((n,s)=>n+s.gramy,gramy.valueAsNumber)>5000)return 'Przepis może ważyć najwyżej 5 kg.'
      skladniki.push({p,gramy:gramy.valueAsNumber})
      rysujSpis()
    })
    przycisk(d,'Zapisz przepis',async()=>{
      if(!nazwa.reportValidity()||!nazwa.value.trim()||!skladniki.length)return 'Podaj nazwę i co najmniej jeden składnik.'
      const t=await doKuchni({title:nazwa.value.trim(),instrukcja:instrukcja.value.trim(),ingredients:skladniki.map(s=>({item:s.p.title,gramy:s.gramy}))})
      if(t.startsWith('Masz'))return t
      await pokazBiblioteke('przepisy')
      return 'Zapisano przepis.'
    },'glowny')
  }
  async function pokazBiblioteke(zbiorPo){
    k=await api('kuchnia',{})
    if(!biblioteka.isConnected)return
    biblioteka.replaceChildren()
    el(biblioteka,'h2','Produkty i przepisy')
    const r=el(biblioteka,'div','','wiersz'),zbior=lista(r,'Pokaż',[['ulubione','Ulubione przepisy'],['przepisy','Moje przepisy'],['produkty','Moje produkty'],['przepisyB','Przepisy z biblioteki'],['produktyB','Produkty z biblioteki']],zbiorPo??(k.przepisy.length||k.produkty.length?'przepisy':'przepisyB'))
    const szukane=Object.assign(el(el(r,'label','Szukaj produktu lub składnika'),'input'),{type:'search',maxLength:60}),wynik=el(biblioteka,'div')
    wynik.dataset.biblioteka=''
    zbior.dataset.zbior=''
    const ulubiony=p=>(k.ulubione??[]).some(f=>f.rodzaj==='reczny'&&f.przepis_id===p.id)
    function rysuj(){
      wynik.replaceChildren()
      const wlasne=!zbior.value.endsWith('B'),l0={ulubione:k.przepisy.filter(ulubiony),przepisy:k.przepisy,produkty:k.produkty,przepisyB:PRZEPISY,produktyB:PRODUKTY}[zbior.value]
      const pasuja=szukane.value.trim()?globalThis.BM_SZUKAJ.szukajPrzepisow(l0,szukane.value).map(w=>w.p):l0
      if(!pasuja.length)el(wynik,'p',szukane.value.trim()?'W tym zbiorze nic nie pasuje.':'Tu jeszcze nic nie ma.')
      if(pasuja.length>20)el(wynik,'p','Pierwsze 20 z '+pasuja.length+'. Wpisz nazwę, aby zawęzić listę.')
      for(const p of pasuja.slice(0,20)){
        const b=el(wynik,'details','','zapis')
        b.dataset.pozycja=p.title
        el(b,'summary',p.title+' · '+l(p.kcal)+' kcal na 100 g'+(wlasne&&p.ingredients&&ulubiony(p)?' · ulubiony':''))
        el(b,'p','Na 100 g · '+makro([p.bialko,p.tluszcz,p.wegle]))
        if(!p.ingredients)el(b,'p',zrodloProduktu(p),'sub')
        if(p.mikro&&Object.keys(p.mikro).length)el(b,'p',Object.entries(p.mikro).map(([n,x])=>MIKRO[n][0]+' '+l(x)+' '+MIKRO[n][1]).join(' · '))
        if(p.ingredients){
          el(b,'p','Całość · '+p.gramy+' g · '+l(Math.round(p.kcal*p.gramy/100))+' kcal')
          el(b,'p',p.ingredients.map(x=>x.item+' '+x.gramy+' g').join(', '))
          if(p.instrukcja)el(b,'p',p.instrukcja)
          if(p.zmianaEtykiety)el(b,'p','Zmieniono etykietę składnika. Ten przepis nadal korzysta z poprzednich wartości.')
        }
        if(!wolno)continue
        const a=el(b,'div','','wiersz')
        przycisk(a,'Wstaw do posiłku',()=>formularz.zProduktu(p))
        planowanie.zaplanuj(b,p)
        if(!wlasne)przycisk(a,'Dodaj do moich',async()=>{const t=await doKuchni(p);rysuj();return t})
        else{
          if(p.ingredients)przycisk(a,ulubiony(p)?'Usuń z ulubionych':'Dodaj do ulubionych',async()=>{const bylo=ulubiony(p);await zmienKuchnie({rodzaj:'reczny',przepis_id:p.id,ulubiony:!bylo});rysuj();return bylo?'Usunięto z ulubionych.':'Dodano do ulubionych.'})
          else skladnikiProduktu(b,p)
          let pewne=false
          const u=przycisk(a,'Usuń z moich',async()=>{
            if(!p.ingredients&&k.przepisy.some(x=>x.ingredients.some(y=>y.id===p.id)))return 'Ten produkt jest w Twoim przepisie. Najpierw usuń lub zmień przepis.'
            if(!pewne){pewne=true;u.textContent='Potwierdź usunięcie';return 'Zapisane posiłki zostaną bez zmian.'}
            await zmienKuchnie({usun:p.id,rodzaj:p.ingredients?'przepis':'produkt'})
            rysuj()
            return 'Usunięto z Twojej kuchni.'
          })
        }
      }
      if(!wlasne)el(wynik,'p',ZRODLO,'sub')
    }
    function skladnikiProduktu(b,p){
      const d=el(b,'details')
      el(d,'summary','Uzupełnij błonnik, sól, witaminy i minerały')
      const pola=Object.entries(MIKRO).map(([n,[t,j,max]])=>[n,Object.assign(el(el(d,'label',t+' ('+j+' na 100 g)'),'input'),{type:'number',min:0,max,step:'any',value:p.mikro?.[n]??''})])
      przycisk(d,'Zapisz składniki',async()=>{
        if(!pola.every(([,x])=>x.reportValidity()))return 'Popraw zaznaczone pole.'
        const m=Object.fromEntries(pola.filter(([,x])=>x.value!=='').map(([n,x])=>[n,x.valueAsNumber]))
        if((m.cukry??0)>p.wegle+.1||(m.nasycone??0)>p.tluszcz+.1)return 'Cukry nie mogą przekraczać węglowodanów, a tłuszcze nasycone tłuszczu.'
        await zmienKuchnie({title:p.title,kcal:p.kcal,bialko:p.bialko,tluszcz:p.tluszcz,wegle:p.wegle,produktId:p.id,mikro:m})
        rysuj()
        return 'Zapisano składniki produktu.'
      })
    }
    zbior.onchange=szukane.oninput=rysuj
    rysuj()
    if(wolno){nowyProdukt(biblioteka);nowyPrzepis(biblioteka)}
    el(biblioteka,'p','Cele kalorii i makroskładników ustawisz w „Jedzenie”, w części „Produkty, przepisy i cel”.')
  }
  await pokaz()
  planowanie=await widokJadlospisu(plan,n,{wolno,poZapisie:d=>{data=d;return pokaz()},uzupelnij:async w=>{data=w.data;await pokaz();return formularz.zPlanu(w)}})
  await pokazBiblioteke()
}
