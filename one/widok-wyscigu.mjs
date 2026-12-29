import {km,czas,ile} from './widok-planu.mjs'
import {pole} from './widok-okresu.mjs'
import {zCzasu,poleCzasu} from './widok-samodzielny.mjs'
import {miedzyczasy,porownanieStartu,godzinowy,odliczanie,PRIORYTETY,STRATEGIE} from './wyscig.mjs'

// Plan jednego startu: ważność, strategia, punkty na trasie, wyposażenie i raport po biegu. Liczby pochodzą z wyscig.mjs.
const tempo=s=>{const n=Math.round(s);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')+' min/km'}
const zegar=s=>czas(Math.round(s))
const NOWY={priorytet:'B',strategia:'rowno',rozrzut:3,limit:null,punkty:[],wyposazenie:[],logistyka:'',raport:null}
export const planyStartow=async(api,cel)=>new Map((await api('teczka',{rodzaj:'planStartu',...(cel?{cel}:{})})).wpisy.map(w=>[w.id,w]))
export function planStartu(b,w,zapisany,{el,przycisk,lista,api},odswiez,{cel,dzis}){
  const d=el(b,'details','','reczny'),x=zapisany??NOWY,o=odliczanie(dzis,w.dzien)
  d.dataset.blok='plan-startu'
  el(d,'summary','Plan startu'+(zapisany?' · '+PRIORYTETY[x.priorytet].toLowerCase():''))
  if(o.dni>=0)el(d,'p',o.dni===0?'Start jest dziś.':'Do startu '+ile(o.dni,'dzień','dni','dni')+(o.tygodni?' ('+ile(o.tygodni,'pełny tydzień','pełne tygodnie','pełnych tygodni')+')':'')+'.')
  if(w.cel){
    const t=el(d,'details'),punkty=x.punkty.filter(p=>p.metr<w.metry)
    el(t,'summary','Międzyczasy na '+zegar(w.cel))
    try{
      const m=miedzyczasy({metry:w.metry,cel:w.cel,krok:w.metry<=5000?400:w.metry<=21100?1000:5000,strategia:x.strategia,rozrzut:x.rozrzut,punkty}),tab=el(t,'table'),g=el(el(tab,'thead'),'tr')
      tab.dataset.blok='miedzyczasy'
      for(const n of ['Miejsce','Czas','Tempo odcinka'])el(g,'th',n)
      const c=el(tab,'tbody')
      for(const s of m.odcinki){
        const r=el(c,'tr')
        el(r,'td',km(s.do)+(s.punkt?' · '+s.punkt.nazwa:''))
        el(r,'td',zegar(s.narastajaco)+(s.punkt?.postoj?' (wyjście '+zegar(s.wyjscie)+')':''))
        el(r,'td',tempo(s.tempo))
      }
      el(t,'p','Średnie tempo biegu '+tempo(m.tempo)+(m.postoje?', z postojami '+tempo(m.zPostojami):'')+'. '+STRATEGIE[x.strategia].nazwa+'.'+(punkty.some(p=>p.wGore)?' Każde 10 m w górę liczymy jak dodatkowe 100 m po płaskim. To umowne przybliżenie, zbiegów nie uwzględnia.':''),'sub')
      if(w.cel>=21600){
        const h=el(t,'details')
        el(h,'summary','Godzina po godzinie')
        for(const g of godzinowy({godzin:Math.min(48,Math.floor(w.cel/3600)),metry:Math.round(w.metry*Math.floor(w.cel/3600)*3600/w.cel)}))el(h,'p',g.godzina+'. godzina · '+km(g.metry))
      }
    }catch(e){if(e.kod!==400)throw e;el(t,'p',e.message)}
  }else el(d,'p','Wpisz docelowy czas przy starcie, a policzę międzyczasy.','sub')
  if(x.raport||w.wynik){
    const r=porownanieStartu({metry:w.metry,cel:w.cel,wynik:w.wynik,plan:x}),s=el(d,'section')
    s.dataset.blok='raport-startu'
    el(s,'h4','Założenia i wykonanie')
    el(s,'p',r.wynik?'Wynik '+zegar(r.wynik)+(r.roznica===null?'. Celu nie było.':r.roznica===0?', dokładnie według celu.':', '+(r.roznica<0?'szybciej':'wolniej')+' od celu o '+zegar(Math.abs(r.roznica))+'.'):'Wyniku jeszcze nie wpisano.')
    for(const p of r.punkty)el(s,'p',km(p.metr)+' · '+zegar(p.czas)+(p.roznica===null?' · bez założonego czasu w tym miejscu':' · założenie '+zegar(p.zalozony)+' ('+(p.roznica<0?'−':'+')+zegar(Math.abs(p.roznica))+')'))
    if(x.raport?.dobrze)el(s,'p','Poszło dobrze · '+x.raport.dobrze).style.overflowWrap='anywhere'
    if(x.raport?.inaczej)el(s,'p','Następnym razem inaczej · '+x.raport.inaczej).style.overflowWrap='anywhere'
  }
  if(x.wyposazenie.length)el(d,'p','Wyposażenie · '+x.wyposazenie.map(v=>(v.mam?'✓ ':'')+v.nazwa).join(', ')).style.overflowWrap='anywhere'
  if(x.logistyka)el(d,'p','Dojazd i organizacja · '+x.logistyka).style.overflowWrap='anywhere'
  if(cel)return
  const e=el(d,'details','','reczny')
  el(e,'summary',zapisany?'Zmień plan startu':'Ułóż plan startu')
  const r=el(e,'div','','wiersz'),p=pole(r,el),priorytet=lista(r,'Ważność',Object.entries(PRIORYTETY).map(([k,n])=>[k,k+' · '+n]),x.priorytet)
  if(x.priorytet!=='C'){
    const skrot=el(d,'button','Ustaw jako start treningowy')
    skrot.type='button'
    e.before(skrot)
    skrot.onclick=()=>{
      e.open=true
      priorytet.value='C'
      priorytet.dispatchEvent(new Event('input',{bubbles:true}))
      priorytet.dispatchEvent(new Event('change',{bubbles:true}))
      priorytet.focus()
    }
  }
  const strategia=lista(r,'Strategia',Object.entries(STRATEGIE).map(([k,n])=>[k,n.nazwa]),x.strategia),rozrzut=p('Różnica tempa między początkiem i końcem (%)','number',{min:0,max:20,step:1,value:x.rozrzut,required:true}),limit=poleCzasu(r,'Limit czasu organizatora (opcjonalny)',x.limit,{el})
  const tekst=(n,v,o)=>{const t=el(el(e,'label',n),'textarea');Object.assign(t,{rows:3,value:v,...o});return t}
  const punkty=tekst('Punkty na trasie, jeden w wierszu: km; nazwa; postój w min; metry w górę od poprzedniego; jedzenie',x.punkty.map(v=>[(v.metr/1000).toLocaleString('pl-PL',{maximumFractionDigits:3,useGrouping:false}),v.nazwa,v.postoj/60,v.wGore,v.jedzenie].join('; ')).join('\n'),{maxLength:2500,placeholder:'12,5; Schronisko; 3; 450; żel i woda'})
  const wyposazenie=tekst('Wyposażenie, po przecinku. Znak + na początku: już mam',x.wyposazenie.map(v=>(v.mam?'+':'')+v.nazwa).join(', '),{maxLength:1600}),logistyka=tekst('Dojazd i organizacja',x.logistyka,{maxLength:600})
  const plik=Object.assign(el(el(e,'label','Profil trasy z pliku GPX (zostaje na tym urządzeniu)'),'input'),{type:'file',accept:'.gpx'})
  przycisk(e,'Dopisz punkty z profilu',async()=>{
    if(!plik.files[0])return 'Wybierz plik GPX z trasą.'
    const {profilTrasy}=await import('./przebieg.mjs')
    let t
    try{t=profilTrasy(new Uint8Array(await plik.files[0].arrayBuffer()),w.metry>=30000?5000:w.metry>=10000?2500:1000)}catch(z){if(z.kod!==400)throw z;return z.message}
    if(t.wGore===null)return 'W tym pliku nie ma wysokości, więc podejść nie da się policzyć.'
    const byly=punkty.value.trim(),sa=byly.split('\n').map(l=>Math.round(parseFloat(l.replace(',','.'))*1000))
    punkty.value=[...(byly?[byly]:[]),...t.odcinki.slice(0,-1).filter(o=>o.do<w.metry&&!sa.some(m=>Math.abs(m-o.do)<200)).map(o=>(o.do/1000).toLocaleString('pl-PL',{maximumFractionDigits:2,useGrouping:false})+'; Profil; 0; '+o.wGore+';')].join('\n')
    return 'Dopisano punkty. Trasa w pliku ma '+km(t.metry)+' i '+t.wGore+' m podejść'+(Math.abs(t.metry-w.metry)>w.metry*.03?'. Długość różni się od startu o więcej niż 3%, sprawdź plik':'')+'. Zapisz plan, żeby je zachować.'
  })
  let dobrze,inaczej,trasa
  if(w.dzien<=dzis){
    dobrze=tekst('Po starcie: co poszło dobrze',x.raport?.dobrze??'',{maxLength:400})
    inaczej=tekst('Po starcie: co następnym razem inaczej',x.raport?.inaczej??'',{maxLength:400})
    trasa=tekst('Czasy z trasy, jeden w wierszu: km; czas',(x.raport?.punkty??[]).map(v=>(v.metr/1000).toLocaleString('pl-PL',{maximumFractionDigits:3,useGrouping:false})+'; '+zegar(v.czas)).join('\n'),{maxLength:1500,placeholder:'5; 22:10'})
  }
  const liczba=t=>/^\d+([.,]\d+)?$/.test(t??'')?Number(t.replace(',','.')):NaN,wiersze=t=>t.value.split('\n').map(v=>v.split(';').map(s=>s.trim())).filter(v=>v[0])
  przycisk(e,'Zapisz plan startu',async()=>{
    if(!rozrzut.reportValidity()||!limit.reportValidity())return 'Sprawdź pola planu.'
    const P=wiersze(punkty).map(([k,n='',m='0',g='0',j=''])=>({metr:Math.round(liczba(k)*1000),nazwa:n,postoj:Math.round(liczba(m||'0')*60),wGore:Math.round(liczba(g||'0')),jedzenie:j})).sort((a,b)=>a.metr-b.metr)
    if(P.some(v=>![v.metr,v.postoj,v.wGore].every(Number.isFinite)||!v.nazwa||v.metr<1||v.metr>w.metry))return 'Każdy punkt ma mieć kilometr z trasy i nazwę, na przykład: 12,5; Schronisko; 3; 450; żel.'
    const T=trasa?wiersze(trasa).map(([k,c=''])=>({metr:Math.round(liczba(k)*1000),czas:zCzasu(c)})):[]
    if(T.some(v=>!Number.isFinite(v.metr)||!v.czas))return 'Czasy z trasy wpisz jako: 5; 22:10.'
    const raport=dobrze&&(dobrze.value.trim()||inaczej.value.trim()||T.length)?{dobrze:dobrze.value.trim(),inaczej:inaczej.value.trim(),punkty:T}:dobrze?null:x.raport
    const dane={priorytet:priorytet.value,strategia:strategia.value,rozrzut:rozrzut.valueAsNumber,limit:limit.value?zCzasu(limit.value):null,punkty:P,logistyka:logistyka.value.trim(),raport,
      wyposazenie:wyposazenie.value.split(',').map(v=>v.trim()).filter(Boolean).map(v=>({nazwa:v.replace(/^\+\s*/,'').slice(0,40),mam:v.startsWith('+')})).filter(v=>v.nazwa)}
    try{await api('zapiszTeczke',{rodzaj:'planStartu',id:w.id,wersja:zapisany?.wersja??0,dane})}catch(z){if(z.message==='400')return 'Plan jest za długi albo ma błąd. Skróć opisy i sprawdź kolejność punktów.';if(z.message!=='409')throw z;await odswiez();return 'Plan zmienił się w innym oknie. Wczytano aktualny.'}
    await odswiez()
    return 'Zapisano plan startu.'
  },'glowny')
}
