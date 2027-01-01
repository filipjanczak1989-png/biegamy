// Pola daty, godziny i miesiąca po polsku na każdym urządzeniu. Wbudowane pole przeglądarki bierze zapis z systemu, więc przy angielskim systemie
// pokazuje „12/28/2026” i „06:30 PM”. Zostaje ono źródłem prawdy (wartość, granice, zdarzenia), ale człowiek widzi i wypełnia pole obok.
// Dzięki temu żaden formularz nie musi wiedzieć, że coś się zmieniło.
import {DNI,DNI_KROTKO,RODZAJE,dzienSlownie,dzisiaj,jestDniem,miesiacSlownie,uwaga} from './polski.mjs'
const STYL=`
.pl-plik{box-sizing:border-box;position:relative;display:block;width:100%;min-width:0;max-width:100%;border-radius:10px}
.pl-plik-opis{display:flex;align-items:center;gap:.7em;flex-wrap:wrap;font:inherit;line-height:1.35}
.pl-plik-opis::before{content:attr(data-wybor);background:#ff8426;color:#171412;display:grid;align-items:center;min-height:44px;font-weight:700;padding:0 .8rem;border:1px solid transparent;border-radius:10px}
.pl-plik-opis::after{content:attr(data-stan);min-width:0;overflow-wrap:anywhere;unicode-bidi:plaintext}
.pl-plik>input[type=file]{opacity:0!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-width:0!important;max-width:100%!important;min-height:0!important;box-sizing:border-box!important;margin:0!important;cursor:pointer}
.pl-plik:focus-within{outline:3px solid currentColor;outline-offset:3px}
.pl-plik:has(input:disabled){opacity:.65}
.pl-plik:has(input[hidden]){display:none}
.pl-ogloszenie{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(forced-colors:active){.pl-plik-opis::before{border-color:ButtonText;color:ButtonText;background:ButtonFace}}
.pl-pole{display:flex;position:relative;align-items:stretch;gap:6px;min-width:0;width:100%}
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
// Jedynym polem formularza i celem klawiatury zostaje natywny input.
// Tekst wizualny poza nazwą etykiety, opis dla czytnika i komunikat po wyborze.
function polePliku(p){
  if(zrobione.has(p)||!p.parentNode)return
  zrobione.add(p)
  const box=document.createElement('span'),opis=document.createElement('span')
  box.className='pl-plik'
  opis.className='pl-plik-opis'
  opis.setAttribute('aria-hidden','true')
  const fokus=p===document.activeElement,tytul=p.title,opisPola=p.getAttribute('aria-description')||''
  p.before(box)
  box.append(opis,p)
  const odswiez=()=>{
    const n=p.files?.length||0
    const tekst=n===0?'Nie wybrano pliku':n===1?p.files[0].name:'Wybrano plików: '+n
    const wybierz=p.multiple?'Wybierz pliki':'Wybierz plik'
    opis.dataset.wybor=wybierz
    opis.dataset.stan=tekst
    p.title=tytul||wybierz
    p.setAttribute('aria-description',[opisPola,wybierz,tekst].filter(Boolean).join('. '))
  }
  p.addEventListener('change',()=>{
    odswiez()
    oglos(p.files.length?'Wybrano plików: '+p.files.length:'Nie wybrano pliku')
  },true)
  p.addEventListener('cancel',odswiez)
  for(const name of ['value','files']){
    const prop=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,name)
    if(!prop?.set||Object.hasOwn(p,name))continue
    Object.defineProperty(p,name,{configurable:true,get(){return prop.get.call(this)},set(v){prop.set.call(this,v);odswiez()}})
  }
  new MutationObserver(odswiez).observe(p,{attributes:true,attributeFilter:['multiple']})
  odswiez()
  if(fokus)p.focus({preventScroll:true})
}
function oglos(tekst){
  let pole=document.querySelector('.pl-ogloszenie')
  if(!pole){
    pole=document.createElement('span')
    pole.className='pl-ogloszenie'
    pole.setAttribute('role','status')
    document.body.append(pole)
  }
  pole.textContent=tekst
  clearTimeout(oglos.timer)
  oglos.timer=setTimeout(()=>{pole.textContent=''},4000)
}
document.addEventListener('reset',e=>{
  const pliki=[...(e.target.elements??[])].filter(p=>p.type==='file')
  queueMicrotask(()=>{for(const p of pliki)if(!e.defaultPrevented&&p.isConnected&&!p.files.length)p.value=''})
},true)
function podlacz(zrodlo){
  if(zrodlo.type==='file')return polePliku(zrodlo)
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
  widoczne.addEventListener('focus',()=>setTimeout(()=>document.activeElement===widoczne&&widoczne.select()))
  new MutationObserver(dostepnosc).observe(zrodlo,{attributes:true,attributeFilter:['disabled','readonly','required']})
  nazwij()
  dostepnosc()
  odswiez()
  sprawdz()
  if(mialFokus)widoczne.focus({preventScroll:true})
}
const ZAPIS=/^\d{4}-\d\d(?:-\d\d)?$/
const SZUKAJ='input[type=file],input[type=date],input[type=time],input[type=month]'
const przejrzyj=w=>{if(w.nodeType!==1)return;if(w.matches(SZUKAJ))podlacz(w);for(const p of w.querySelectorAll(SZUKAJ))podlacz(p)}
if(!globalThis.__poPolsku){
  globalThis.__poPolsku=true
  const arkusz=new CSSStyleSheet()
  arkusz.replaceSync(STYL)
  document.adoptedStyleSheets=[...document.adoptedStyleSheets,arkusz]
  new MutationObserver(lista=>{for(const m of lista)if(m.type==='attributes')przejrzyj(m.target);else for(const w of m.addedNodes)przejrzyj(w)})
    .observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['type']})
  przejrzyj(document.documentElement)
  document.addEventListener('pointerdown',e=>{if(otwarty&&!otwarty.pudlo.contains(e.target))zamknij()},true)
}

// Tekst błędu tworzy widok. Przeglądarka zachowuje wszystkie reguły validity.
// Osobne pola dat i własne podpowiedzi aplikacji obsługują swój polski komunikat.
function bladFormularza(p){
  const v=p.validity
  if(v.valueMissing){
    if(p.type==='file')return p.multiple?'Wybierz pliki.':'Wybierz plik.'
    if(p.type==='checkbox')return 'Zaznacz wymagane pole.'
    if(p.type==='radio'||p.tagName==='SELECT')return 'Wybierz jedną z opcji.'
    return 'Uzupełnij to pole.'
  }
  if(v.typeMismatch)return p.type==='email'?'Wpisz poprawny adres e-mail.':'Wpisz pełny adres strony.'
  if(v.tooShort)return 'Wpisz co najmniej tyle znaków: '+p.minLength+'.'
  if(v.tooLong)return 'Maksymalna liczba znaków: '+p.maxLength+'.'
  if(v.patternMismatch)return 'Sprawdź format wpisanej wartości.'
  if(v.rangeUnderflow)return 'Najmniejsza dopuszczalna wartość: '+p.min.replace('.',',')+'.'
  if(v.rangeOverflow)return 'Największa dopuszczalna wartość: '+p.max.replace('.',',')+'.'
  if(v.stepMismatch)return p.step?'Wpisz wartość zgodną z krokiem '+p.step.replace('.',',')+'.':'Podaj liczbę całkowitą.'
  return v.badInput?'Wpisz poprawną liczbę.':'Sprawdź wpisaną wartość.'
}
const bledyPol=new WeakMap()
let bladNr=0,pierwszyBlad
function wyczyscBlad(p){
  const blad=bledyPol.get(p)
  if(!blad)return
  const ids=(p.getAttribute('aria-describedby')||'').split(/\s+/).filter(x=>x&&x!==blad.id)
  if(ids.length)p.setAttribute('aria-describedby',ids.join(' '))
  else p.removeAttribute('aria-describedby')
  blad.remove()
  bledyPol.delete(p)
}
document.addEventListener('invalid',e=>{
  const p=e.target
  if(e.defaultPrevented||!p.validity||p.validity.customError||p.closest('.pl-pole')||!p.matches('input,textarea,select'))return
  e.preventDefault()
  let blad=bledyPol.get(p)
  if(!blad){
    blad=document.createElement('span')
    blad.id='pl-uwaga-'+(++bladNr)
    blad.setAttribute('role','alert')
    const box=p.closest('label')||p.closest('.pl-plik')||p
    box.after(blad)
    p.setAttribute('aria-describedby',((p.getAttribute('aria-describedby')||'')+' '+blad.id).trim())
    bledyPol.set(p,blad)
  }
  blad.textContent=bladFormularza(p)
  if(!pierwszyBlad){
    pierwszyBlad=p
    setTimeout(()=>{
      pierwszyBlad=null
      if(p.isConnected&&!p.validity.valid&&p.matches(':user-invalid'))p.focus()
    })
  }
},true)
for(const typ of ['input','change'])document.addEventListener(typ,e=>wyczyscBlad(e.target),true)
document.addEventListener('reset',e=>{for(const p of e.target.elements??[])wyczyscBlad(p)},true)
document.addEventListener('submit',e=>{for(const p of e.target.elements??[])wyczyscBlad(p)},true)
