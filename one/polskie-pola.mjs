// Pola daty, godziny i miesiąca po polsku na każdym urządzeniu. Wbudowane pole przeglądarki bierze zapis z systemu, więc przy angielskim systemie
// pokazuje „12/28/2026” i „06:30 PM”. Zostaje ono źródłem prawdy (wartość, granice, zdarzenia), ale człowiek widzi i wypełnia pole obok.
// Dzięki temu żaden formularz nie musi wiedzieć, że coś się zmieniło.
import {DNI,DNI_KROTKO,RODZAJE,dzienSlownie,dzisiaj,jestDniem,miesiacSlownie,uwaga} from './polski.mjs'
const STYL=`.pl-pole{display:flex;position:relative;align-items:stretch;gap:6px;min-width:0;width:100%}
.pl-pole>input:not([type]){flex:1 1 auto;min-width:0;width:100%}
.pl-pole>input[type]{position:absolute!important;inset:auto auto 0 0!important;width:2px!important;height:2px!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;opacity:0!important;pointer-events:none!important}
.pl-pole>button{flex:none!important;width:46px!important;min-width:46px!important;min-height:44px!important;margin:0!important;padding:0!important;display:grid;place-items:center}
.pl-pole>button svg{width:20px;height:20px;pointer-events:none}
.pl-kalendarz{position:absolute;z-index:60;top:calc(100% + 6px);left:0;box-sizing:border-box;width:min(320px,86vw);padding:12px;border-radius:16px;border:1px solid #6a625b;background:#15141a;color:#f6f4f1;box-shadow:0 18px 48px #000a;font:15px/1.3 system-ui,sans-serif}
.pl-kalendarz.w-lewo{left:auto;right:0}
.pl-kalendarz header{all:unset;display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
.pl-kalendarz table{display:table!important;width:100%!important;margin:0!important;border-collapse:collapse;table-layout:fixed}
.pl-kalendarz tr,.pl-kalendarz tr:hover{display:table-row!important;background:none!important;border:0!important}
.pl-kalendarz th{display:table-cell!important;font-weight:600;padding:4px 0!important;color:#cfc9c2;text-align:center!important}
.pl-kalendarz td{display:table-cell!important;padding:1px!important;border:0!important;background:none!important;text-align:center!important}
.pl-kalendarz td button{width:100%!important;min-width:0!important;min-height:40px!important;margin:0!important;padding:0!important;font:inherit!important}
.pl-kalendarz button{all:unset;box-sizing:border-box;cursor:pointer;display:grid;place-items:center;width:100%;min-height:40px;border-radius:10px;text-align:center}
.pl-kalendarz header button{width:44px;font-size:22px}
.pl-kalendarz button:hover{background:#2a2730}
.pl-kalendarz button:focus-visible{outline:3px solid #ffb27d;outline-offset:-2px}
.pl-kalendarz button[aria-current]{box-shadow:inset 0 0 0 1px #ff803c}
.pl-kalendarz button[aria-pressed=true]{background:#ff803c;color:#160a02;font-weight:700}
.pl-kalendarz button:disabled{opacity:.35;cursor:default}

.pl-plik{display:flex;position:relative;flex-wrap:wrap;align-items:center;gap:6px 12px;min-width:0;max-width:100%;padding:6px;border-radius:12px;border:1px dashed color-mix(in srgb,currentColor 38%,transparent)}
.pl-plik>button{flex:none!important;min-height:44px!important;margin:0!important}
.pl-plik>span{min-width:0;overflow-wrap:anywhere;font-size:.95em}
.pl-plik.nad{border-style:solid;border-color:#ff803c}
.pl-plik>input[type=file]{position:absolute!important;inset:auto auto 0 0!important;width:2px!important;height:2px!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;opacity:0!important;pointer-events:none!important}
@media(prefers-color-scheme:light){html[data-jasny] .pl-kalendarz{background:#fff;color:#1b1712}}`
const IKONA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'
const wlasciwosc=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value'),zrobione=new WeakSet(),przesun=(iso,n)=>new Date(Date.parse(iso+'T12:00Z')+n*864e5).toISOString().slice(0,10)
const innyMiesiac=(rm,n)=>{const [r,m]=rm.split('-').map(Number),x=r*12+m-1+n;return Math.floor(x/12)+'-'+String(x%12+1).padStart(2,'0')}
let otwarty=null
function zamknij(wroc=false){
  const o=otwarty
  otwarty=null
  o?.okno.remove()
  o?.przycisk.setAttribute('aria-expanded','false')
  if(wroc)o?.przycisk.focus()
}
function kalendarz(pudlo,zrodlo,widoczne,przycisk,wybierz){
  if(otwarty?.przycisk===przycisk)return zamknij(true)
  zamknij()
  const okno=document.createElement('div'),zMiesiacem=zrodlo.type==='month'
  okno.className='pl-kalendarz'
  okno.setAttribute('role','dialog')
  okno.setAttribute('aria-label',przycisk.getAttribute('aria-label'))
  let fokus=zMiesiacem?zrodlo.value||dzisiaj().slice(0,7):jestDniem(zrodlo.value)?zrodlo.value:dzisiaj()
  const poza=v=>zrodlo.min&&v<zrodlo.min||zrodlo.max&&v>zrodlo.max
  if(poza(fokus))fokus=zrodlo.max&&fokus>zrodlo.max?zrodlo.max:zrodlo.min
  const guzik=(rodzic,tekst,opis,fn)=>{
    const b=document.createElement('button')
    b.type='button';b.textContent=tekst
    if(opis)b.setAttribute('aria-label',opis)
    b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();fn()})
    rodzic.append(b)
    return b
  }
  function rysuj(skup=true){
    okno.replaceChildren()
    const rm=fokus.slice(0,7),h=document.createElement('header'),krok=zMiesiacem?12:1,tytul=document.createElement('strong')
    const przejdz=n=>{const cel=innyMiesiac(rm,n);fokus=zMiesiacem?cel:cel+'-'+fokus.slice(8);while(!zMiesiacem&&!jestDniem(fokus))fokus=cel+'-'+String(fokus.slice(8)-1).padStart(2,'0');rysuj(false)}
    guzik(h,'‹',zMiesiacem?'Poprzedni rok':'Poprzedni miesiąc',()=>przejdz(-krok))
    tytul.textContent=zMiesiacem?fokus.slice(0,4):miesiacSlownie(rm)
    tytul.setAttribute('aria-live','polite')
    h.append(tytul)
    guzik(h,'›',zMiesiacem?'Następny rok':'Następny miesiąc',()=>przejdz(krok))
    okno.append(h)
    const tabela=okno.appendChild(document.createElement('table'))
    const pole=(tr,v,tekst,opis)=>{
      const b=guzik(tr.insertCell(),tekst,opis,()=>{wybierz(v);zamknij();widoczne.focus()})
      b.dataset.v=v
      b.disabled=!!poza(v)
      b.tabIndex=v===fokus?0:-1
      if(v===zrodlo.value)b.setAttribute('aria-pressed','true')
      if(v===(zMiesiacem?dzisiaj().slice(0,7):dzisiaj()))b.setAttribute('aria-current','date')
    }
    if(zMiesiacem)for(let i=0;i<12;i+=3){
      const tr=tabela.insertRow()
      for(let j=i;j<i+3;j++){const v=fokus.slice(0,4)+'-'+String(j+1).padStart(2,'0');pole(tr,v,miesiacSlownie(v).split(' ')[0],miesiacSlownie(v))}
    }else{
      const gl=tabela.createTHead().insertRow()
      DNI_KROTKO.forEach((d,i)=>{const th=document.createElement('th');th.scope='col';th.textContent=d;th.abbr=DNI[i];gl.append(th)})
      const cialo=tabela.createTBody(),pierwszy=rm+'-01',wstecz=(new Date(pierwszy+'T12:00Z').getUTCDay()+6)%7
      for(let d=przesun(pierwszy,-wstecz);d.slice(0,7)<=rm;d=przesun(d,7)){
        const tr=cialo.insertRow()
        for(let i=0;i<7;i++){const v=przesun(d,i);if(v.slice(0,7)===rm)pole(tr,v,String(Number(v.slice(8))),dzienSlownie(v,{dzien:true}));else tr.insertCell()}
      }
    }
    if(skup)okno.querySelector('[data-v="'+fokus+'"]')?.focus()
  }
  okno.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();return zamknij(true)}
    const skok=zMiesiacem?{ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[e.key]:{ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key]
    if(!skok||!e.target.dataset.v)return
    e.preventDefault()
    const cel=zMiesiacem?innyMiesiac(fokus,skok):przesun(fokus,skok)
    if(!poza(cel)){fokus=cel;rysuj()}
  })
  otwarty={okno,przycisk,pudlo}
  przycisk.setAttribute('aria-expanded','true')
  pudlo.append(okno)
  rysuj()
  const r=okno.getBoundingClientRect()
  if(r.right>innerWidth-8)okno.classList.add('w-lewo')
  if(r.bottom>innerHeight-8)okno.scrollIntoView({block:'nearest'})
}
function podlacz(zrodlo){
  const rodzaj=zrodlo.type,r=RODZAJE[rodzaj]
  if(!r||zrobione.has(zrodlo)||!zrodlo.parentNode)return
  zrobione.add(zrodlo)
  const mialFokus=document.activeElement===zrodlo,pudlo=document.createElement('span'),widoczne=document.createElement('input')
  pudlo.className='pl-pole'
  zrodlo.before(pudlo)
  Object.assign(widoczne,{inputMode:'numeric',autocomplete:'off',placeholder:r.wzor})
  widoczne.dataset.pl=rodzaj
  for(const n of ['aria-label','aria-labelledby','aria-describedby'])if(zrodlo.hasAttribute(n))widoczne.setAttribute(n,zrodlo.getAttribute(n))
  if(zrodlo.id){
    // Etykieta wskazująca pole numerem ma prowadzić do tego, które człowiek widzi.
    for(const l of document.querySelectorAll('label[for="'+CSS.escape(zrodlo.id)+'"]'))l.htmlFor=widoczne.id=zrodlo.id+'-pl'
  }
  pudlo.append(widoczne)
  // Pole stoi w etykiecie razem z przyciskiem kalendarza. Czytnik ekranu ma przeczytać samą nazwę pola, a nie obie naraz.
  const nazwij=()=>{
    const l=zrodlo.hasAttribute('aria-label')||zrodlo.hasAttribute('aria-labelledby')?null:pudlo.closest('label')
    const n=l&&[...l.childNodes].filter(w=>w!==pudlo&&!w.contains(pudlo)).map(w=>w.textContent).join(' ').replace(/\s+/g,' ').trim()
    if(n)widoczne.setAttribute('aria-label',n)
  }
  const wartosc=()=>wlasciwosc.get.call(zrodlo)
  let moje=false
  const odswiez=()=>{if(!moje&&(document.activeElement!==widoczne||r.czytaj(widoczne.value)!==wartosc()))widoczne.value=wartosc()?r.pokaz(wartosc()):''}
  const dostepnosc=()=>{widoczne.disabled=zrodlo.disabled;widoczne.readOnly=zrodlo.readOnly;widoczne.required=zrodlo.required;if(guzik)guzik.disabled=zrodlo.disabled||zrodlo.readOnly}
  const sprawdz=()=>{const u=uwaga(rodzaj,widoczne.value,{wymagane:zrodlo.required,min:zrodlo.min,max:zrodlo.max});widoczne.setCustomValidity(u);return u}
  const zdarzenie=n=>zrodlo.dispatchEvent(new Event(n,{bubbles:true}))
  let guzik=null,przed=wartosc()
  const ustaw=v=>{
    if(v===wartosc())return
    wlasciwosc.set.call(zrodlo,v)
    // Niepoprawny tekst zostaje w polu, żeby było co poprawić.
    moje=true
    try{zdarzenie('input')}finally{moje=false}
  }
  if(r.przycisk){
    guzik=document.createElement('button')
    Object.assign(guzik,{type:'button',innerHTML:IKONA})
    guzik.setAttribute('aria-label',r.przycisk)
    guzik.setAttribute('aria-haspopup','dialog')
    guzik.setAttribute('aria-expanded','false')
    guzik.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();kalendarz(pudlo,zrodlo,widoczne,guzik,v=>{widoczne.value=r.pokaz(v);sprawdz();ustaw(v);przed=wartosc();zdarzenie('change')})})
    pudlo.append(guzik)
  }
  pudlo.append(zrodlo)
  Object.assign(zrodlo,{tabIndex:-1})
  zrodlo.setAttribute('aria-hidden','true')
  Object.defineProperty(zrodlo,'value',{configurable:true,enumerable:true,get:wartosc,set(v){wlasciwosc.set.call(zrodlo,v);odswiez();sprawdz()}})
  // Kod, który wypełnia pierwsze pole formularza zapisem komputera, trafia na pole widoczne. Ma zmienić to samo, co zmieniłby w polu przeglądarki.
  Object.defineProperty(widoczne,'value',{configurable:true,enumerable:true,get:()=>wlasciwosc.get.call(widoczne),set(v){
    if(ZAPIS.test(v)&&r.czytaj(v)===v){wlasciwosc.set.call(zrodlo,v);v=r.pokaz(v)}
    wlasciwosc.set.call(widoczne,v)
  }})
  zrodlo.focus=o=>widoczne.focus(o)
  zrodlo.select=()=>widoczne.select()
  zrodlo.scrollIntoView=o=>pudlo.scrollIntoView(o)
  // Tekst, którego nie da się odczytać jako daty, nie może udawać pustego pola nieobowiązkowego.
  const czyste=zrodlo.checkValidity.bind(zrodlo)
  zrodlo.checkValidity=()=>!sprawdz()&&czyste()
  zrodlo.reportValidity=()=>{if(sprawdz()){widoczne.reportValidity();return false}return czyste()||(widoczne.setCustomValidity(r.blad),widoczne.reportValidity(),false)}
  zrodlo.addEventListener('invalid',e=>{e.preventDefault();sprawdz();if(!document.querySelector(':focus:invalid'))widoczne.reportValidity()})
  zrodlo.addEventListener('input',e=>{if(e.isTrusted!==undefined)odswiez()})
  zrodlo.addEventListener('change',odswiez)
  widoczne.addEventListener('input',e=>{
    e.stopPropagation()
    // Dwukropek i kropki dopisują się same przy pisaniu cyfr na klawiaturze telefonu.
    const t=widoczne.value
    if(e.inputType==='insertText'&&widoczne.selectionStart===t.length){
      if(rodzaj==='time'&&/^\d{3,4}$/.test(t)&&t.length===4)widoczne.value=t.slice(0,2)+':'+t.slice(2)
      else if(rodzaj==='date'&&/^\d{8}$/.test(t))widoczne.value=t.slice(0,2)+'.'+t.slice(2,4)+'.'+t.slice(4)
    }
    sprawdz()
    const v=r.czytaj(widoczne.value)
    if(!e.isTrusted&&v===wartosc()){moje=true;try{zdarzenie('input')}finally{moje=false}}else ustaw(v)
  })
  widoczne.addEventListener('change',e=>{
    e.stopPropagation()
    const v=r.czytaj(widoczne.value)
    if(v)widoczne.value=r.pokaz(v)
    sprawdz()
    ustaw(v)
    if(!e.isTrusted||przed!==wartosc()){przed=wartosc();moje=!v;try{zdarzenie('change')}finally{moje=false}}
  })
  // Dotknięcie wypełnionego pola zaznacza całość: nowa godzina zastępuje dawną, zamiast się do niej dopisywać.
  widoczne.addEventListener('focus',nazwij)
  // Na obciążonym komputerze pierwsza cyfra potrafi przyjść przed tym zaznaczeniem. Zaznaczona, znikała po drugiej i 28.12 zamieniało się w 8.12.
  let pisze=false
  widoczne.addEventListener('keydown',()=>{pisze=true})
  widoczne.addEventListener('focus',()=>{pisze=false;setTimeout(()=>!pisze&&document.activeElement===widoczne&&widoczne.select())})
  new MutationObserver(dostepnosc).observe(zrodlo,{attributes:true,attributeFilter:['disabled','readonly','required']})
  nazwij()
  dostepnosc()
  odswiez()
  sprawdz()
  if(mialFokus)widoczne.focus({preventScroll:true})
}
// Pole pliku. Przeglądarka podpisuje je we własnym języku („Choose File”, „No file chosen”), więc człowiek dostaje zwykły przycisk i zwykłe zdanie.
// Pole przeglądarki zostaje źródłem prawdy: pliki, zdarzenia, accept i multiple. Okno wyboru pliku należy do systemu.
let nrPliku=0
function podlaczPlik(zrodlo){
  if(zrobione.has(zrodlo)||!zrodlo.parentNode||zrodlo.hidden)return
  zrobione.add(zrodlo)
  const mialFokus=document.activeElement===zrodlo,pudlo=document.createElement('span'),guzik=document.createElement('button'),opis=document.createElement('span'),l=zrodlo.closest('label')??(zrodlo.id?document.querySelector('label[for="'+CSS.escape(zrodlo.id)+'"]'):null)
  const nazwa=()=>zrodlo.multiple?'Wybierz pliki':'Wybierz plik',pole=(zrodlo.getAttribute('aria-label')??l?.textContent??'').replace(/\s+/g,' ').trim()
  pudlo.className='pl-plik'
  zrodlo.before(pudlo)
  guzik.type='button'
  opis.id='pl-plik-'+(++nrPliku)
  opis.setAttribute('aria-live','polite')
  guzik.setAttribute('aria-describedby',[opis.id,zrodlo.getAttribute('aria-describedby')].filter(Boolean).join(' '))
  pudlo.append(guzik,opis,zrodlo)
  zrodlo.tabIndex=-1
  zrodlo.setAttribute('aria-hidden','true')
  if(pole)zrodlo.setAttribute('aria-label',pole)
  const pokaz=()=>{
    const f=[...zrodlo.files??[]]
    guzik.textContent=nazwa()
    guzik.setAttribute('aria-label',nazwa()+(pole?' · '+pole:''))
    opis.textContent=!f.length?zrodlo.dataset.wczytany?'Otwarty: '+zrodlo.dataset.wczytany:(zrodlo.multiple?'Nie wybrano plików':'Nie wybrano pliku'):f.length===1?f[0].name:'Wybrane pliki · '+f.length+' · '+f.map(x=>x.name).join(', ')
  }
  const dostepnosc=()=>{guzik.disabled=zrodlo.disabled;pokaz()}
  guzik.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();zrodlo.click()})
  zrodlo.addEventListener('click',e=>e.stopPropagation())
  // Nasłuch przed kodem formularza: formularz potrafi od razu wyczyścić pole, a wtedy pokazujemy „Nie wybrano”.
  zrodlo.addEventListener('change',pokaz,true)
  zrodlo.addEventListener('invalid',e=>{e.preventDefault();opis.textContent='Najpierw wybierz plik.';guzik.focus()})
  Object.defineProperty(zrodlo,'value',{configurable:true,enumerable:true,get:()=>wlasciwosc.get.call(zrodlo),set(v){wlasciwosc.set.call(zrodlo,v);pokaz()}})
  zrodlo.focus=o=>guzik.focus(o)
  for(const [n,nad] of [['dragenter',true],['dragover',true],['dragleave',false],['drop',false]])pudlo.addEventListener(n,e=>{
    e.preventDefault();pudlo.classList.toggle('nad',nad)
    if(n!=='drop'||zrodlo.disabled||!e.dataTransfer?.files.length)return
    const d=new DataTransfer();for(const f of [...e.dataTransfer.files].slice(0,zrodlo.multiple?undefined:1))d.items.add(f)
    zrodlo.files=d.files;zrodlo.dispatchEvent(new Event('change',{bubbles:true}))
  })
  new MutationObserver(dostepnosc).observe(zrodlo,{attributes:true,attributeFilter:['disabled','multiple']})
  dostepnosc()
  if(mialFokus)guzik.focus({preventScroll:true})
}
// Dymek przy niepoprawnym polu też jest w języku przeglądarki. Własny komunikat formularza ma pierwszeństwo.
const KROK=n=>String(n).replace('.',',')
function powod(p){
  const v=p.validity,x=p.type==='number'||p.type==='range'
  if(v.valueMissing)return p.type==='checkbox'?'Zaznacz to pole, jeśli chcesz przejść dalej.':p.tagName==='SELECT'||p.type==='radio'?'Wybierz jedną z możliwości.':'Wypełnij to pole.'
  if(v.badInput)return 'Wpisz liczbę.'
  if(v.typeMismatch)return p.type==='email'?'Wpisz adres e-mail, na przykład anna@przyklad.pl.':p.type==='url'?'Wpisz pełny adres strony, zaczynający się od https.':'Popraw wpis w tym polu.'
  if(v.rangeUnderflow)return x?'Najmniej można wpisać '+KROK(p.min)+'.':'Wybierz późniejszą wartość.'
  if(v.rangeOverflow)return x?'Najwięcej można wpisać '+KROK(p.max)+'.':'Wybierz wcześniejszą wartość.'
  if(v.stepMismatch)return Number(p.step||1)===1?'Wpisz liczbę całkowitą.':'Wpisz wartość co '+KROK(p.step)+'.'
  if(v.tooShort)return 'Wpisz co najmniej '+p.minLength+' znaków. Teraz jest '+p.value.length+'.'
  if(v.tooLong)return 'Wpisz najwyżej '+p.maxLength+' znaków. Teraz jest '+p.value.length+'.'
  if(v.patternMismatch)return p.title||'Popraw zapis w tym polu.'
  return ''
}
const nadane=new WeakSet()
function niepoprawne(e){
  const p=e.target
  if(!p.setCustomValidity||p.type==='file'||p.dataset?.pl||p.closest?.('.pl-pole')||p.validity.customError&&!nadane.has(p))return
  p.setCustomValidity('')
  const t=powod(p)
  if(!t)return
  p.setCustomValidity(t);nadane.add(p)
}
// Nadany przez nas komunikat znika przy pierwszej zmianie, inaczej poprawione pole nadal uchodziłoby za błędne.
function zdejmij(e){const p=e.target;if(nadane.has(p)){p.setCustomValidity('');nadane.delete(p)}}
const ZAPIS=/^\d{4}-\d\d(?:-\d\d)?$/
const SZUKAJ='input[type=date],input[type=time],input[type=month],input[type=file]'
const jedno=p=>p.type==='file'?podlaczPlik(p):podlacz(p)
const przejrzyj=w=>{if(w.nodeType!==1)return;if(w.matches(SZUKAJ))jedno(w);for(const p of w.querySelectorAll(SZUKAJ))jedno(p)}
if(!globalThis.__poPolsku){
  globalThis.__poPolsku=true
  const arkusz=new CSSStyleSheet()
  arkusz.replaceSync(STYL)
  document.adoptedStyleSheets=[...document.adoptedStyleSheets,arkusz]
  new MutationObserver(lista=>{for(const m of lista)if(m.type==='attributes')przejrzyj(m.target);else for(const w of m.addedNodes)przejrzyj(w)})
    .observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['type']})
  przejrzyj(document.documentElement)
  document.addEventListener('invalid',niepoprawne,true)
  for(const n of ['input','change'])document.addEventListener(n,zdejmij,true)
  // W przeglądarce po angielsku pole liczbowe odrzuca przecinek. Kto pisze po polsku, wpisze 10,5 i dostanie 10,5 km, a nie 105.
  if(Intl.NumberFormat().format(1.5)==='1.5')document.addEventListener('beforeinput',e=>{
    if(e.inputType!=='insertText'||e.data!==','||e.target.type!=='number')return
    e.preventDefault()
    document.execCommand('insertText',false,'.')
  },true)
  // Ponowna próba zapisu bez żadnej zmiany (na przykład po wypełnieniu przez kod) liczy poprawność od nowa.
  document.addEventListener('click',e=>{for(const p of e.target.closest?.('form')?.elements??[])if(nadane.has(p))zdejmij({target:p})},true)
  document.addEventListener('pointerdown',e=>{if(otwarty&&!otwarty.pudlo.contains(e.target))zamknij()},true)
}
