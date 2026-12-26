// Wspólne klocki ekranów Studio OS. Tekst trafia na stronę wyłącznie przez textContent.
export const klucz=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
export const dzisiaj=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
export const dodaj=(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*86400000).toISOString().slice(0,10)
export const poniedzialek=d=>dodaj(d,-((new Date(d+'T12:00Z').getUTCDay()+6)%7))
export const dzien=(d,o={weekday:'short',day:'numeric',month:'short'})=>d?new Date(d+'T12:00Z').toLocaleDateString('pl-PL',{timeZone:'UTC',...o}):'—'
export const chwila=t=>new Date(t).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
export const godzina=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
export const minuty=g=>Number(g.slice(0,2))*60+Number(g.slice(3))
export const zamkniecie=g=>g==='23:59'?1440:minuty(g)
export const zegar=s=>Math.floor(Math.max(0,s)/60)+':'+String(Math.max(0,Math.floor(s))%60).padStart(2,'0')
export const ile=(n,j,k,w)=>n+' '+(n===1?j:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?k:w)
export const liczba=n=>n===null||n===undefined?'—':n.toLocaleString('pl-PL')
export const DNI=['Pon','Wt','Śr','Czw','Pt','Sob','Ndz']
export const RODZAJE=[['bieznia','Bieżnia'],['rower','Rower'],['trenazer','Trenażer'],['orbitrek','Orbitrek'],['wioslarz','Wioślarz'],['schody','Schody'],['lustro','Smart Mirror'],['sila','Siła'],['mata','Mata'],['sala','Sala albo strefa'],['inne','Inne']]
export const OBEJMUJE=[['wszystko','Wszystko'],['grupowe','Zajęcia grupowe'],['indywidualne','Treningi indywidualne'],['sala','Wejście na salę']]
export const nazwaZ=(opcje,id)=>opcje.find(x=>x[0]===id)?.[1]??id
export const krotko=t=>t.length>60?t.slice(0,57)+'…':t

// Błąd serwera, a nie odmowa: człowiek dostaje numer, który może podać w zgłoszeniu (diagnostyka.mjs).
export const zepsute=e=>e.numer?'Coś zepsuło się po stronie serwera. Zanim powtórzysz, sprawdź, czy zmiana już się zapisała. Numer zgłoszenia: '+e.numer+'.':null
export function klocki({root,el,przycisk,sygnal},os){
  // Odmowa z opisem zostaje na ekranie jako zdanie. Zerwana sesja i brak sieci idą zwykłą drogą One.
  const bezpiecznie=fn=>async()=>{
    try{return await fn()}
    catch(e){
      if(e.message==='401'||e.name==='TypeError')throw e
      return e.opis??zepsute(e)??({'403':'To konto nie ma dostępu do tej czynności.','404':'Tego wpisu już nie ma. Odśwież ekran.','409':'Coś się w tym czasie zmieniło. Odśwież ekran i spróbuj ponownie.','429':'Za dużo prób. Odczekaj minutę.'})[e.message]??'Nie udało się. Sprawdź dane i spróbuj ponownie.'
    }
  }
  const guzik=(p,nazwa,fn,klasa='')=>{const b=przycisk(p,nazwa,bezpiecznie(fn),klasa);b.type='button';return b}
  const chip=(p,t,stan='')=>el(p,'span',t,'studio-chip'+(stan?' '+stan:''))
  const karta=(p,tytul,klasa='')=>{const k=el(p,'section','','studio-karta'+(klasa?' '+klasa:''));if(tytul)el(k,'h2',tytul);return k}
  const pusto=(p,t)=>el(p,'p',t,'studio-pusto')
  const rozwin=(p,tytul,otwarte=false)=>{const d=el(p,'details','','studio-rozwin');d.open=otwarte;el(d,'summary',tytul);return d}
  function miary(p,l){
    const m=el(p,'div','','studio-miary')
    for(const [nazwa,v,opis] of l){const d=el(m,'div');el(d,'span',nazwa);el(d,'strong',String(v??'—'));if(opis)el(d,'small',opis,'studio-dopisek')}
    return m
  }
  function tabela(p,naglowki,wiersze,opis){
    const o=el(p,'div','','studio-tabela'),t=el(o,'table')
    o.tabIndex=0
    o.setAttribute('role','region')
    o.setAttribute('aria-label',opis)
    const g=el(el(t,'thead'),'tr')
    for(const n of naglowki)el(g,'th',n).scope='col'
    const b=el(t,'tbody')
    for(const w of wiersze){
      const r=el(b,'tr')
      w.forEach((x,i)=>{const c=el(r,'td',typeof x==='function'?'':String(x??'—'));c.dataset.nazwa=naglowki[i];if(typeof x==='number')c.className='liczba';if(typeof x==='function')x(c)})
    }
    return o
  }
  // Długa lista osób dostaje pole szukania. Zaznaczone zostają na widoku, choćby szukano już kogoś innego.
  const DLUGA=25,bezOgonkow=t=>t.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l')
  function szukaj(p,etykieta,filtr){
    const l=el(p,'label','Szukaj · '+etykieta),i=el(l,'input')
    i.type='search';i.autocomplete='off';i.placeholder='Wpisz część nazwy'
    i.oninput=()=>filtr(bezOgonkow(i.value.trim()))
    return i
  }
  // Pola formularza: n nazwa w poleceniu, e etykieta, t rodzaj, v wartość, o opcje.
  function formularz(p,pola,nazwa,akcja,{klasa='glowny'}={}){
    const f=el(p,'div','','studio-formularz'),wej={},id=klucz()
    for(const x of pola){
      if(x.t==='wiele'){
        const g=el(f,'fieldset');el(g,'legend',x.e)
        wej[x.n]=x.o.map(([v,t])=>{const l=el(g,'label','','studio-znacznik'),i=el(l,'input');i.type='checkbox';i.checked=(x.v??[]).includes(v);l.append(t);return [v,i]})
        if(x.o.length>DLUGA){
          const filtr=s=>{let n=0;for(const [i,[,c]] of wej[x.n].entries())c.parentElement.hidden=!c.checked&&(!s||!bezOgonkow(x.o[i][1]).includes(s)||n++>=20)}
          g.insertBefore(szukaj(g,x.e,filtr).parentElement,g.children[1]);filtr('')
        }
        continue
      }
      if(x.t==='wybor'&&x.o.length>DLUGA)szukaj(f,x.e,s=>{
        const w=[...wej[x.n].options].filter(o=>!(o.hidden=o.disabled=Boolean(s)&&!bezOgonkow(o.text).includes(s)))
        if(w.length&&!w.includes(wej[x.n].selectedOptions[0])){wej[x.n].value=w[0].value;wej[x.n].dispatchEvent(new Event('change'))}
      })
      const l=el(f,'label',x.t==='tak'?'':x.e,x.t==='tak'?'studio-znacznik':x.t==='dlugi'?'studio-szeroki':'')
      const i=el(l,x.t==='wybor'?'select':x.t==='dlugi'?'textarea':'input')
      if(x.t==='tak'){i.type='checkbox';i.checked=!!x.v;l.append(x.e)}
      else if(x.t==='wybor')for(const [v,t] of x.o){const w=el(i,'option',t);w.value=v;w.selected=String(v)===String(x.v??x.o[0]?.[0])}
      else{
        if(x.t!=='dlugi')i.type=({liczba:'number',data:'date',godzina:'time',kolor:'color'})[x.t]??'text'
        // Pole godziny nie zna 24:00. Zapisuje je jako 23:59.
        i.value=x.t==='godzina'&&x.v==='24:00'?'23:59':x.v??''
        if(x.min!==undefined)i.min=x.min
        if(x.max!==undefined)i[x.t==='liczba'||x.t==='data'?'max':'maxLength']=x.max
        i.required=!x.puste
        if(x.t==='godzina')i.step=i.value==='23:59'?60:900
        if(x.p)i.placeholder=x.p
      }
      wej[x.n]=i
      i.dataset.pole=x.n
    }
    const dane=()=>Object.fromEntries(pola.map(x=>{
      const i=wej[x.n]
      return [x.n,x.t==='wiele'?i.filter(([,c])=>c.checked).map(([v])=>v):x.t==='tak'?i.checked:x.t==='liczba'?(i.value===''?undefined:i.valueAsNumber):x.t==='wybor'&&i.value===''?null:i.value.trim()]
    }).filter(([,v])=>v!==undefined))
    guzik(f,nazwa,()=>{
      for(const i of f.querySelectorAll('input,select,textarea'))if(!i.checkValidity()){i.focus();return 'Popraw pole „'+(i.closest('label')?.firstChild.textContent||'zaznaczone')+'”.'}
      return akcja(dane(),id)
    },klasa)
    f.wej=wej
    return f
  }
  // Odświeżanie w tle dla ekranów na żywo. Milknie, gdy karta jest schowana albo osoba właśnie coś wpisuje w tym miejscu.
  function co(ms,miejsce,fn){
    let trwa=false
    const t=setInterval(async()=>{
      if(sygnal.aborted||!miejsce.isConnected)return clearInterval(t)
      if(trwa||document.hidden||miejsce.contains(document.activeElement)&&['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName))return
      trwa=true
      try{await fn()}catch{}finally{trwa=false}
    },ms)
    sygnal.addEventListener('abort',()=>clearInterval(t),{once:true})
  }
  function pobierz(nazwa,tresc){
    const a=document.createElement('a'),u=URL.createObjectURL(new Blob([tresc],{type:'text/csv;charset=utf-8'}))
    a.href=u;a.download=nazwa
    a.click()
    setTimeout(()=>URL.revokeObjectURL(u),10000)
  }
  const wybor=(p,etykieta,opcje,v,fn)=>{
    const s=el(el(p,'label',etykieta),'select')
    for(const [w,t] of opcje){const o=el(s,'option',t);o.value=w}
    s.value=v??opcje[0]?.[0]
    if(fn)s.onchange=()=>przycisk.wykonaj(bezpiecznie(()=>fn(s.value)))
    return s
  }
  return {root,el,guzik,chip,karta,pusto,rozwin,miary,tabela,formularz,co,pobierz,wybor,bezpiecznie,os,sygnal}
}
