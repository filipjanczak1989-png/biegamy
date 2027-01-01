// Pola daty i godziny po polsku na każdej stronie One, która wczytuje wspólny wygląd.
if(globalThis.HTMLInputElement)void import('../polskie-pola.mjs')
// Jedyna preferencja prezentacyjna w obrębie karty. Nie przechowuje treści ani identyfikatorów.
const pole=document.querySelector('#ds-jasny')
if(pole){
  const klucz='one.design.motyw'
  try{pole.checked=sessionStorage.getItem(klucz)==='jasny'}catch{}
  pole.addEventListener('change',()=>{
    try{sessionStorage.setItem(klucz,pole.checked?'jasny':'ciemny')}catch{}
  })
}

// Tylko karta zawodnika. Obserwacja lokalnych zmian nie odświeża danych ani widoku.
function rozmowa(okno){
 const szukaj=s=>okno.querySelector(s)
 const zaproszenie=szukaj('.cz-zacheta'),pole=szukaj('.cz-pisz input')
 const mikrofon=szukaj('.cz-glos button'),wyslij=szukaj('.cz-pisz>button')
 const pasek=szukaj('.cz-kontekst'),status=szukaj('.u-glos')
 if(!mikrofon||!wyslij||!pole||!zaproszenie||!pasek||!status)return false
 const guzik=(gdzie,tekst,fn)=>{
  const b=document.createElement('button')
  b.type='button';b.textContent=tekst;b.onclick=fn;gdzie.append(b)
  return b
 }
 const pytania=document.createElement('div')
 pytania.className='pm-pytania'
 for(const z of okno.querySelectorAll('.cz-skroty button')){
  guzik(pytania,z.textContent,()=>{
   if(pole.value.trim())komunikat.textContent='Dokończ najpierw swoje pytanie.'
   else{
    pole.value=z.textContent
    pole.dispatchEvent(new Event('input',{bubbles:true}))
   }
   pole.focus()
  })
 }
 if(pytania.childElementCount){
  const h=document.createElement('strong')
  const odprawa=szukaj('.cz-odprawa')
  const dzis=szukaj('.cz-dzis')
  h.textContent=odprawa?.querySelector('b')?.textContent||'Od czego zaczynamy?'
  if(dzis&&odprawa){
   const kontekst=odprawa.querySelectorAll('p')[1]
   if(kontekst){
    const stan=document.createElement('small')
    stan.textContent=kontekst.textContent
    dzis.append(stan)
   }
   const wstep=zaproszenie.querySelector('p.sub')
   if(wstep){
    const opis=document.createElement('details')
    const t=document.createElement('summary')
    t.textContent='Skąd Wiesław zna mój plan?'
    opis.append(t,wstep)
    opis.className='rc6-opis'
    zaproszenie.append(opis)
   }
  }
  h.className='pm-start'
  zaproszenie.prepend(h)
  const opis=zaproszenie.querySelector('.rc6-opis')
  zaproszenie.insertBefore(pytania,opis)
 }
 // Zwięzły widok jest wyłącznie warstwą nad odpowiedzią silnika.
 // Nie zwijaj ostrzeżeń, odmów, porad zdrowotnych, notatek ani decyzji.
 const log=szukaj('.czeslaw'),strumien=szukaj('.cz-strumien')
 const dalej=document.createElement('div')
 dalej.className='rc6-dalej'
 const szczegoly=(wiersze,opis)=>{
  const d=document.createElement('details')
  d.className='rc6-szczegoly'
  const t=document.createElement('summary')
  t.textContent=opis;d.append(t)
  wiersze[0].before(d);d.append(...wiersze)
  d.addEventListener('toggle',()=>{if(d.open)t.scrollIntoView({block:'nearest'})})
 }
 const pokaz=dymek=>{
  if(!dymek.matches('.cz-dymek[data-kto="czeslaw"]')||dymek.querySelector('.rc6-szczegoly'))return
  const p=[...dymek.querySelectorAll(':scope>p:not([data-wstep])')]
  if(!p.length||dymek.querySelector('.cz-telefony,[data-czesc],.wi-karta')||dymek.querySelector('b')?.textContent.includes('zdrowiu'))return
  const dni=p.slice(1,-1)
  if(dni.length>=3&&dni.every(x=>/^(poniedziałek|wtorek|środa|czwartek|piątek|sobota|niedziela):/i.test(x.textContent))&&p.at(-1).textContent.startsWith('Razem ')){
   szczegoly(dni,'Plan dzień po dniu')
  }else if(p.length===1){
   const tekst=p[0].textContent,i=tekst.indexOf('. Najpierw '),j=tekst.lastIndexOf(' Jutro:')
   if(/^Dziś w planie:/.test(tekst)&&i>0&&j>i){
    const opis=document.createElement('p'),jutro=document.createElement('p')
    p[0].textContent=tekst.slice(0,i+1)
    opis.textContent=tekst.slice(i+2,j)
    jutro.textContent=tekst.slice(j+1)
    p[0].after(opis,jutro)
    szczegoly([opis],'Przebieg treningu')
   }
  }
 }
 if(log&&strumien){
  for(const d of log.children)pokaz(d)
  new MutationObserver(()=>{
   dalej.remove()
   const d=log.lastElementChild
   if(!d?.matches('.cz-dymek[data-kto="czeslaw"]'))return
   pokaz(d)
   if(d.querySelector('.cz-telefony,[data-czesc],.wi-zrodlo')||d.querySelector('b')?.textContent.includes('zdrowiu')||szukaj('.cz-propozycje button'))return
   const plan=d.querySelector('.rc6-szczegoly')||d.textContent.includes('Otwórz plan i wykonanie')
   if(!plan)return
   dalej.replaceChildren()
   const propozycja=[...pytania.children].find(b=>!d.previousElementSibling?.textContent.includes(b.textContent)&&/forma|start|trener/i.test(b.textContent))
   if(propozycja)guzik(dalej,propozycja.textContent,()=>propozycja.click())
   const analiza=[...okno.querySelectorAll('dialog button')].find(x=>x.textContent==='Przejdź do analizy')
   if(analiza)guzik(dalej,'Przejdź do analizy',()=>analiza.click())
   zaproszenie.after(dalej)
   requestAnimationFrame(()=>{if(okno.isConnected)aktualizuj()})
  }).observe(log,{childList:true})
 }
 const ustaw=()=>{
  szukaj('[aria-label="Ustawienia rozmowy"]')?.click()
  const glos=[...okno.querySelectorAll('dialog[open] summary')].find(x=>x.textContent==='Głos')
  if(glos){
   glos.parentElement.open=true
   let tekst=glos.parentElement.querySelector('.rc6-pomoc')
   if(!tekst){
    tekst=document.createElement('p');tekst.className='rc6-pomoc'
    glos.after(tekst)
   }
   tekst.textContent=mikrofon.disabled?'Sprawdź polski pakiet do pracy bez internetu. Jeśli przeglądarka pozwoli go pobrać, zatwierdź pobranie. Do tego czasu pytanie możesz wpisać.':'Zezwól na mikrofon w ustawieniach witryny. Do swobodnej rozmowy wybierz też polski głos i włącz odczyt odpowiedzi.'
   glos.focus();glos.scrollIntoView({block:'start'})
  }
 }
 const sesja=()=>[...okno.querySelectorAll('dialog button')].find(b=>/^(Rozpocznij|Zakończ) rozmowę swobodną/.test(b.textContent))
 const trwa=()=>sesja()?.textContent.startsWith('Zakończ')
 const tryb=guzik(pasek,'Porozmawiaj',()=>{
  const b=sesja()
  if(pole.value.trim()&&!trwa()){komunikat.textContent='Najpierw wyślij lub usuń gotowe pytanie.';pole.focus();return}
  if(!b||b.disabled){ustaw();return}
  b.click()
 })
 tryb.className='pm-tryb'
 tryb.setAttribute('aria-description','Rozmowa głosowa z automatycznym wysyłaniem kolejnych pytań')
 const pomoc=guzik(pasek,'',ustaw)
 pomoc.className='pm-pomoc'
 const komunikat=document.createElement('output')
 komunikat.className='pm-mowa'
 pasek.append(komunikat)
 const aktualizuj=()=>{
  const stan=status.textContent
  if(stan==='Brak dyktowania offline PL')status.textContent='Możesz pisać. Przeglądarka nie obsługuje polskiego dyktowania bez internetu.'
  if(stan==='Przetwarzam…'){status.classList.remove('pm-transkrypcja');komunikat.textContent=''}
  for(const s of okno.querySelectorAll('dialog small'))if(s.textContent.startsWith("Dyktowanie działa lokalnie i wysyła"))s.textContent="Dyktowanie działa lokalnie. Wiadomość wysyłasz strzałką lub klawiszem Enter. Odczyt może usłyszeć ktoś obok."
  const brak=mikrofon.disabled||/brak|niedostępn|pakiet|tylko lokalnie|odmów|nie udostępnił|uprawni|nie udało się otworzyć wejścia|utracono mikrofon/i.test(stan)
  const wolna=trwa()
  tryb.disabled=!wolna&&mikrofon.dataset.stop==='true'
  tryb.textContent=wolna?'Zakończ rozmowę':'Porozmawiaj'
  tryb.setAttribute('aria-label',wolna?'Zakończ rozmowę głosową':'Porozmawiaj · rozmowa głosowa')
  tryb.setAttribute('aria-pressed',String(!!wolna))
  tryb.title=sesja()?.disabled?'Sprawdź głos, odczyt i pakiet językowy w ustawieniach':'Rozmowa bez naciskania mikrofonu po każdym pytaniu'
  pomoc.hidden=!brak
  pomoc.textContent=/pakiet/i.test(stan)?'Do dyktowania pobierz język polski ›':/zgod|uprawni|odmów|nie udostępnił/i.test(stan)?'Zezwól na mikrofon w przeglądarce · pomoc':'Głos niedostępny · sprawdź ustawienia'
  status.classList.toggle('pm-zastapiony',brak&&/^(Brak dyktowania PL|Pobierz pakiet PL w ustawieniach|Brak lokalnego dyktowania PL)$/.test(stan))
  if(!mikrofon.disabled&&!wolna&&mikrofon.dataset.stop!=='true'){
   mikrofon.title='Dyktuj i sprawdź tekst przed wysłaniem'
   mikrofon.setAttribute('aria-label',mikrofon.title)
  }
  if(dyktowanie&&stan==='Słucham · anuluj ■')status.textContent='Słucham · zatrzymaj ■'
  if(mikrofon.title==='Anuluj dyktowanie'){
   mikrofon.title='Zatrzymaj dyktowanie'
   mikrofon.setAttribute('aria-label',mikrofon.title)
  }
  for(const b of [...pytania.children,...dalej.children])if(!b.textContent.includes('analizy'))b.disabled=pole.readOnly
 }
 // Silnik 1.3.5 po rozpoznaniu wywołuje click(). W trybie dyktowania
 // zostawiamy tekst w edytorze. Rozmowa swobodna zachowuje własny kontrakt.
 let dyktowanie=false
 mikrofon.addEventListener('click',()=>{
  const zatrzymaj=mikrofon.dataset.stop==='true'
  const tekst=dyktowanie&&zatrzymaj&&pole.readOnly?pole.value:''
  dyktowanie=!trwa()&&!zatrzymaj
  if(tekst)setTimeout(()=>{
   if(!pole.isConnected||pole.readOnly||pole.value||document.hidden||mikrofon.dataset.stop==='true')return
   status.textContent=''
   pole.value=tekst
   pole.dispatchEvent(new Event('input',{bubbles:true}))
   pole.focus()
   komunikat.textContent='Sprawdź tekst przed wysłaniem'
  })
 },true)
 pole.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing)dyktowanie=false},true)
 wyslij.addEventListener('click',e=>{
  if(dyktowanie&&!trwa()&&!e.isTrusted){
   e.stopImmediatePropagation()
   queueMicrotask(()=>{if(pole.isConnected){pole.focus();aktualizuj()}})
  }
  dyktowanie=false
 },true)
 pole.addEventListener('input',()=>{komunikat.textContent='';aktualizuj()})
 okno.addEventListener('wieslaw-stan',e=>{
  const etap=e.detail?.stan||''
  const transkrypcja=etap.startsWith('Rozpoznaję')
  status.classList.toggle('pm-transkrypcja',transkrypcja)
  komunikat.textContent=transkrypcja?'Rozpoznaję wypowiedź':etap.startsWith('Wstrzymano')&&!status.textContent?'Przerwano':''

  const b=sesja()
  if(b){
   const opis=b.previousElementSibling
   if(opis?.textContent.startsWith('Mikrofon wysyła'))opis.textContent='Mikrofon dyktuje tekst do poprawienia. Strzałka wysyła. W rozmowie swobodnej pełne pytania są wysyłane automatycznie.'
  }
  aktualizuj()
 })
 new MutationObserver(aktualizuj).observe(status,{childList:true})
 aktualizuj()
 return true
}
// Rozdziel wyłącznie gotowe opisy faz. Czas, dystans i kolejność podaje plan.
function faza(p,tekst){
 const etykieta=tekst.split(' · ')[0]
 p.dataset.faza=/^Rozgrzewka/i.test(etykieta)?'start':/^Schłodzenie/i.test(etykieta)?'koniec':/^Przerwa/i.test(etykieta)?'przerwa':'praca'
 const wiersz=tekst.split(' · ')
 const uwaga=wiersz.length>2&&/[.!?]$/.test(wiersz.at(-1))?wiersz.pop():null
 p.textContent=''
 for(const [i,t] of wiersz.entries()){
  const czesc=document.createElement('span')
  czesc.textContent=t
  if(/^między nimi |^przerwa/i.test(t))czesc.className='pm-przerwa'
  if(i)p.append(' · ')
  p.append(czesc)
 }
 if(uwaga){
  const opis=document.createElement('span')
  opis.textContent=uwaga;opis.className='pm-wskazowka'
  p.append(opis)
 }
}
function plan(ekran){
 const etapy=ekran.querySelector('.pf-hero details')
 if(etapy&&!etapy.dataset.pm&&[...etapy.querySelectorAll('p')].some(p=>/^Interwał/.test(p.textContent))){
  etapy.dataset.pm='etapy'
  for(const p of etapy.querySelectorAll('p'))faza(p,p.textContent)
  etapy.open=true
 }
 for(const b of ekran.querySelectorAll('.jednostka[data-jednostka]>b:first-child')){
  if(b.childElementCount||!b.textContent.includes(' / Interwał'))continue
  const [tytul,...kolejne]=b.textContent.split(' / ')
  const start=tytul.indexOf(' · Rozgrzewka')
  if(start<0)continue
  b.textContent=tytul.slice(0,start)
  for(const t of [tytul.slice(start+3),...kolejne]){
   const w=document.createElement('span')
   faza(w,t)
   b.append(w)
  }
 }
}
function powrot(ekran){
 const h=ekran.querySelector(':scope>h1')
 if(!h||!ekran.pf?.wroc||['Dzisiaj','Ja','Wiesław','Społeczność','Plan i wykonanie'].includes(ekran.dataset.ekran))return
 if(ekran.querySelector('.pm-wroc')||[...ekran.querySelectorAll(':scope>.wiersz button,:scope>.pf-links button')].some(b=>b.textContent.startsWith('Wróć')))return
 const b=document.createElement('button')
 b.type='button';b.className='pm-wroc';b.textContent='← Wróć'
 b.onclick=()=>ekran.pf.wroc()
 h.before(b)
}
if(globalThis.MutationObserver&&document.querySelector('main')){
 const gotowe=new WeakSet()
 const sprawdz=()=>{
  const ekran=document.querySelector('main.pf .pf-screen:not([hidden])')
  if(!ekran)return
  plan(ekran);powrot(ekran)
  const h=ekran?.querySelector(".pf-view>.pf-row:first-child h1")
  if(h&&ekran.dataset.pmImie)h.dataset.imie=ekran.dataset.pmImie
  const okno=ekran.querySelector('.rozmowa-one')
  if(okno&&!gotowe.has(okno)&&rozmowa(okno))gotowe.add(okno)
 }
 new MutationObserver(zmiany=>{
  if(zmiany.some(z=>[...z.addedNodes].some(n=>n.nodeType===1&&n.matches('.pf-view,.pf-grid,.jednostka,.cz-glos,.cz-okno,.cz-czat,.pf-screen,.u-glos'))))sprawdz()
 }).observe(document.querySelector('main'),{childList:true,subtree:true})
 sprawdz()
}

// Potwierdzenie zachowuje role=status i czas życia z aplikacji.
// Nie dotykaj konfliktów, odmów ani nieznanego wyniku.
globalThis.addEventListener?.('one-alpha-wynik',e=>{
 if(e.detail!=='potwierdzono')return
 queueMicrotask(()=>{
  const napis=document.querySelector('#one-sync')
  if(napis?.textContent==='Zapis potwierdzony przez serwer.')napis.textContent='Zapisano.'
 })
})
