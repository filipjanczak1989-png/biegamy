import {dzienPl,dodaj} from './widok-planu.mjs'

const klucz=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
const l=n=>Number(n).toLocaleString('pl-PL',{maximumFractionDigits:1})
const ilosc=g=>g>=1000?(g/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' kg':l(g)+' g'
const makro=m=>['Białko','Tłuszcz','Węglowodany'].map((n,i)=>n+' '+l(m[i])+' g').join(' · ')

// Jadłospis i lista zakupów pod dziennikiem żywieniowym. poZapisie odświeża dziennik, gdy zaplanowany posiłek staje się zjedzony.
export async function widokJadlospisu(root,{el,przycisk,lista,api},{wolno,poZapisie,uzupelnij}){
  const s=el(root,'section')
  s.dataset.jadlospis=''
  let od=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),x
  const zmien=async(typ,q,co)=>{
    let w
    try{w=await api(typ,q)}catch(e){
      if(e.message==='404'&&typ==='kopiujJadlospis')return 'W tych dniach nie ma czego skopiować.'
      if(e.message!=='409')throw e
      await pokaz()
      return 'Jadłospis zmienił się w innym oknie. Sprawdź go i spróbuj ponownie.'
    }
    await pokaz()
    return typeof co==='function'?co(w):co
  }
  // produkt: pozycja z kuchni lub biblioteki. Składniki przepisu przeliczamy na wybraną porcję.
  const porcja=(p,gramy)=>({nazwa:p.title.slice(0,80).trim(),gramy,etykieta:{kcal:p.kcal,bialko:p.bialko,tluszcz:p.tluszcz,wegle:p.wegle,...(p.mikro&&Object.keys(p.mikro).length?{mikro:p.mikro}:{})},
    skladniki:p.ingredients?p.ingredients.map(i=>({nazwa:i.item,gramy:Math.max(1,Math.round(i.gramy*gramy/p.gramy))})):[{nazwa:p.title,gramy}]})
  async function pokaz(){
    x=await api('planPosilkow',{od})
    if(!s.isConnected)return
    s.replaceChildren()
    el(s,'h2','Jadłospis')
    el(s,'p','Zaplanuj posiłki na kolejne dni. Do kalorii dnia liczą się dopiero po kliknięciu „Zjedzone”.')
    const r=el(s,'div','','wiersz')
    przycisk(r,'Wcześniejszy tydzień',()=>{od=dodaj(od,-7);return pokaz()})
    if(od!==x.dzis)przycisk(r,'Od dziś',()=>{od=x.dzis;return pokaz()})
    if(dodaj(od,7)<=dodaj(x.dzis,60))przycisk(r,'Następny tydzień',()=>{od=dodaj(od,7);return pokaz()})
    const siatka=el(s,'div','','sig-kalendarz')
    for(const d of x.dni){
      const b=el(siatka,'div','','zapis')
      b.dataset.dzienJadlospisu=d.dzien
      el(b,'h3',dzienPl(d.dzien)+(d.dzien===x.dzis?' · dziś':''))
      if(!d.lista.length){el(b,'p','Nic nie zaplanowano.','sub');continue}
      el(b,'p',(d.kcal===null?'Posiłki bez podanych wartości':'Razem · '+l(d.kcal)+' kcal'+(d.cel?' z '+l(d.cel):'')+' · '+makro(d.makro))+(d.bezWartosci&&d.kcal!==null?' · bez wartości '+d.bezWartosci:''))
      for(const w of d.lista){
        const c=el(b,'div','','linia')
        c.dataset.planowany=w.nazwa
        el(c,'b',x.posilki[w.pora]+' · '+w.nazwa)
        el(c,'span',(w.etykieta?w.gramy+' g · '+l(w.kcal)+' kcal':'bez podanych wartości')+(w.zjedzony?' · zapisany w dzienniku':''))
        const a=el(c,'div','','wiersz')
        if(!w.zjedzony&&wolno&&d.dzien<=x.dzis)przycisk(a,'Zjedzone',async()=>{
          if(!w.etykieta)return uzupelnij({klucz:w.id,data:d.dzien,pora:w.pora,nazwa:w.nazwa})
          const {mikro=null,...e}=w.etykieta
          try{await api('wpisPosilku',{data:d.dzien,klucz:w.id,wersja:null,pora:w.pora,nazwa:w.nazwa,kcal:null,etykieta:{gramy:w.gramy,...e},mikro})}catch(b){if(b.message!=='409')throw b;await pokaz();return 'Ten posiłek jest już w dzienniku.'}
          await poZapisie(d.dzien)
          await pokaz()
          return 'Zapisano w dzienniku.'
        }).setAttribute('aria-label','Zjedzone · '+w.nazwa)
        if(!w.zjedzony)przycisk(a,'Usuń z jadłospisu',()=>zmien('usunZJadlospisu',{id:w.id,wersja:w.wersja},'Usunięto z jadłospisu.')).setAttribute('aria-label','Usuń z jadłospisu · '+w.nazwa)
      }
      if(wolno&&dodaj(d.dzien,1)>=dodaj(x.dzis,-7))przycisk(b,'Skopiuj na następny dzień',()=>zmien('kopiujJadlospis',{z:d.dzien,do:dodaj(d.dzien,1),dni:1},w=>'Skopiowano posiłków · '+w.skopiowano+(w.byly?', były już wcześniej · '+w.byly:'')+'.')).setAttribute('aria-label','Skopiuj na następny dzień · '+dzienPl(d.dzien))
    }
    if(wolno){
      if(x.dni.some(d=>d.lista.length)&&dodaj(od,13)<=dodaj(x.dzis,60)&&dodaj(od,7)>=dodaj(x.dzis,-7))przycisk(s,'Skopiuj te 7 dni na kolejne',()=>zmien('kopiujJadlospis',{z:od,do:dodaj(od,7),dni:7},w=>'Skopiowano posiłków · '+w.skopiowano+(w.byly?', były już wcześniej · '+w.byly:'')+'.'))
      const f=el(s,'details','','reczny'),id=klucz()
      el(f,'summary','Zaplanuj posiłek bez składników')
      const g=el(f,'div','','wiersz'),dzien=lista(g,'Dzień posiłku',x.dni.map(d=>[d.dzien,dzienPl(d.dzien)])),pora=lista(g,'Pora planowanego posiłku',x.posilki.map((p,i)=>[i,p]))
      const nazwa=Object.assign(el(el(g,'label','Nazwa planowanego posiłku'),'input'),{type:'text',maxLength:80,required:true})
      przycisk(f,'Dodaj do jadłospisu',()=>nazwa.reportValidity()&&nazwa.value.trim()?zmien('zapiszWJadlospisie',{id,wersja:0,dzien:dzien.value,pora:Number(pora.value),nazwa:nazwa.value.trim(),gramy:null,etykieta:null,skladniki:[]},'Dodano do jadłospisu.'):'Podaj nazwę posiłku.','glowny')
      el(f,'p','Posiłek z wartościami i składnikami zaplanujesz z listy produktów i przepisów poniżej.','sub')
    }
    await zakupy()
  }
  async function zakupy(){
    const z=await api('listaZakupow',{od,dni:7}),b=el(s,'details','','zapis'),razem=z.pozycje.length+z.wlasne.length
    b.dataset.zakupy=''
    b.open=otwarte
    b.ontoggle=()=>{otwarte=b.open}
    el(b,'summary','Lista zakupów · '+dzienPl(z.od)+' – '+dzienPl(z.do)+(razem?' · pozycji '+razem:''))
    const zapisz=wlasne=>zmien('zapiszZakupy',{wersja:z.wersja,wlasne})
    if(!razem)el(b,'p','Lista powstaje z zaplanowanych posiłków, które mają składniki.')
    for(const p of z.pozycje){
      const c=el(b,'label',''),pole=el(c,'input')
      c.dataset.zakup=p.nazwa
      pole.type='checkbox'
      pole.checked=p.mam>=p.gramy
      pole.disabled=!wolno
      el(c,'span',' '+p.nazwa+' · '+ilosc(p.gramy)+(p.mam&&p.mam<p.gramy?' · brakuje '+ilosc(p.gramy-p.mam):'')+' · '+p.do.join(', '))
      pole.onchange=()=>przycisk.wykonaj(()=>zmien('odhaczZakup',{nazwa:p.nazwa,posilki:p.posilki,kupione:pole.checked}))
    }
    z.wlasne.forEach((w,i)=>{
      const c=el(b,'div','','wiersz'),e=el(c,'label',''),pole=el(e,'input')
      pole.type='checkbox'
      pole.checked=w.kupione
      pole.disabled=!wolno
      el(e,'span',' '+w.nazwa+' · dopisane')
      pole.onchange=()=>przycisk.wykonaj(()=>zapisz(z.wlasne.map((v,j)=>j===i?{...v,kupione:pole.checked}:v)))
      if(wolno)przycisk(c,'Usuń z listy',()=>zapisz(z.wlasne.filter((_,j)=>j!==i))).setAttribute('aria-label','Usuń z listy · '+w.nazwa)
    })
    if(z.bezSkladnikow.length)el(b,'p','Bez składników, więc nie ma ich na liście · '+z.bezSkladnikow.join(', '),'uwaga')
    if(wolno){
      const r=el(b,'div','','wiersz'),nazwa=Object.assign(el(el(r,'label','Dopisz do listy'),'input'),{type:'text',maxLength:80})
      przycisk(r,'Dopisz',()=>nazwa.value.trim()?zapisz([...z.wlasne,{nazwa:nazwa.value.trim(),kupione:false}]):'Wpisz, co dopisać.')
    }
    if(razem)przycisk(b,'Skopiuj listę jako tekst',async()=>{
      const t=[...z.pozycje.filter(p=>p.mam<p.gramy).map(p=>p.nazwa+' '+ilosc(p.gramy-p.mam)),...z.wlasne.filter(w=>!w.kupione).map(w=>w.nazwa)].join('\n')
      if(!t)return 'Wszystko jest odhaczone.'
      try{await navigator.clipboard.writeText(t)}catch{return 'Przeglądarka nie pozwoliła na skopiowanie.'}
      return 'Skopiowano to, co zostało do kupienia.'
    })
    el(b,'p','Ilości są w gramach składnika z przepisu. Ugotowany ryż lub makaron waży więcej niż suchy.','sub')
  }
  let otwarte=false
  await pokaz()
  // Formularz przy produkcie lub przepisie z listy poniżej.
  return {odswiez:pokaz,zaplanuj(b,p){
    const f=el(b,'details','','reczny')
    let id=klucz()
    el(f,'summary','Zaplanuj').setAttribute('aria-label','Zaplanuj · '+p.title)
    const g=el(f,'div','','wiersz'),dzien=lista(g,'Dzień',Array.from({length:14},(_,i)=>dodaj(x.dzis,i)).map(d=>[d,dzienPl(d)])),pora=lista(g,'Pora',x.posilki.map((n,i)=>[i,n]))
    const gramy=Object.assign(el(el(g,'label','Porcja w gramach'),'input'),{type:'number',min:1,max:5000,step:1,required:true,value:p.ingredients?p.gramy:100})
    przycisk(f,'Dodaj do jadłospisu',async()=>{
      if(!gramy.reportValidity())return 'Podaj masę porcji.'
      const t=await zmien('zapiszWJadlospisie',{id,wersja:0,dzien:dzien.value,pora:Number(pora.value),...porcja(p,gramy.valueAsNumber)},'Dodano do jadłospisu · '+p.title+'.')
      id=klucz()
      f.open=false
      return t
    },'glowny')
  }}
}
