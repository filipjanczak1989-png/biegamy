// Opcjonalny Wiesław tekstowy na prywatnym serwerze. Okno rozmowy: Wicedyrektor (wicedyrektor/one-oracle 8b132d23), liczby: silnik biegu Cloud II,
// rozumienie polskich pytań: moduły Cloud III, które są już w One (one/czeslaw). Włącznik w ustawieniach i droga do pomocy: Klaudiusz I.
// Jedna rozmowa w pamięci otwartego okna. Treść pytań nigdzie nie idzie, nie ma modelu, mikrofonu ani zapisu. Tylko odczyt: planu ani treningu nie zmieni.
// Zdrowia nie ocenia. Przy objawach i w kryzysie kieruje do ludzi i do „Pomoc i bezpieczeństwo”, które działa bez niego.
const KLUCZ='one-wieslaw-',klucz=konto=>KLUCZ+konto
export const wlaczony=konto=>{try{return localStorage.getItem(klucz(konto))==='tak'}catch{return false}}
export function ustawWieslawa(konto,tak){
 try{tak?localStorage.setItem(klucz(konto),'tak'):localStorage.removeItem(klucz(konto))}catch{return false}
 dispatchEvent(new Event('one-wieslaw-ustawienie'))
 return wlaczony(konto)===tak
}
import {dodatkowy} from '/czeslaw/rozpoznanie.mjs'
import {plaski,czas} from '/czeslaw/lokalne.mjs'
import {zdanieOTempie,zdanieOPostojach,podstawaTempa,O_POSTOJE} from '/czeslaw/tempo.mjs'
import {pytanieOOkres,odpowiedzOOkresie} from '/czeslaw/okresy.mjs'
import {zWpisu,dziennikDo,wersjeZPlanu,trzymanyPrzebieg} from '/sport-science/panel-biegu.mjs'
import {calaAnaliza} from '/sport-science/calosc-biegu.mjs'
import {odpowiedzBiegu} from '/sport-science/odpowiedzi-biegu.mjs'
const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km'
const dzien=d=>new Date(d+'T12:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long',...(d.slice(0,4)===dzis().slice(0,4)?{}:{year:'numeric'}),timeZone:'UTC'})
const opis=w=>dzien(w.dzien)+' · '+(w.metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km · '+czas(w.czas)
const dzis=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())
const el=(p,n,text='',cls='')=>{const x=document.createElement(n);x.className=cls;x.textContent=text;p.append(x);return x}
const btn=(p,label,fn)=>{const b=el(p,'button',label);b.type='button';b.onclick=fn;return b}
export function rozmowa({api,k,signal,wybrany,idz}){
 if(signal.aborted||k.rola!=='zawodnik'||!wlaczony(k.konto)||document.querySelector('#wieslaw-sport'))return
 if(!document.querySelector('#wieslaw-sport-css'))Object.assign(el(document.head,'link'),{id:'wieslaw-sport-css',rel:'stylesheet',href:'/wieslaw-sport.css'})
 const box=el(document.body,'dialog');box.id='wieslaw-sport';box.setAttribute('aria-label','Rozmowa z Wiesławem')
 const top=el(box,'div','','wl-row')
 const imie=el(top,'strong','Wiesław')
 let twarz
 const ustawienia=el(box,'details','','wl-options')
 el(ustawienia,'summary','Wygląd i ustawienia')
 void import('/widok-postaci.mjs').then(({portretAlive,wybor,ustawWybor})=>{
   if(!box.isConnected)return
   twarz=portretAlive(top)
   const ruch=el(ustawienia,'select')
   ruch.setAttribute('aria-label','Wygląd Wiesława')
   for(const [v,t] of [['auto','Automatycznie'],['lite','Lite · oszczędna mimika'],['static','Bez animacji'],['text','Tylko tekst']])ruch.add(new Option(t,v))
   ruch.value=wybor()
   ruch.onchange=()=>{ustawWybor(ruch.value);twarz.tryb()}
 }).catch(()=>{imie.textContent='Wiesław'})

 const sos=el(top,'a','112');sos.href='tel:112';sos.setAttribute('aria-label','Zadzwoń pod numer 112')
 const end=()=>{box.close();box.replaceChildren();box.remove();signal.removeEventListener('abort',end);window.removeEventListener('pagehide',end)}
 signal.addEventListener('abort',end,{once:true});window.addEventListener('pagehide',end,{once:true})
 box.oncancel=e=>{e.preventDefault();end()}
 const stop=btn(top,'STOP',end)
 stop.setAttribute('aria-label','STOP · zakończ rozmowę')
 stop.className='wl-stop'
 const body=el(box,'div','','wl-body')
 box.showModal()
 void start().catch(()=>{if(box.isConnected)body.textContent='Nie mogę odczytać dziennika. Zamknij okno i otwórz je jeszcze raz.'})
 async function check(){
  if(!box.open||!box.isConnected||signal.aborted)throw Error()
  const z=await api('kontekst')
  if(!box.isConnected||signal.aborted||k.konto!==z.konto||k.org!==z.org||z.rola!=='zawodnik'){end();throw Error()}
 }
 async function start(){
  body.textContent='Otwieram dziennik…'
  await check()
  const r=await api('treningi',{})
  await check()
  body.replaceChildren()
  const pick=el(body,'select');pick.setAttribute('aria-label','Wybierz bieg')
  const runs=[],add=w=>{
   if(w?.grupa!=='bieg'||!w.metry||!w.czas||runs.some(x=>x.id===w.id&&x.dostawca===w.dostawca))return
   runs.push(w);el(pick,'option',opis(w)).value=String(runs.length-1)
  }
  add(wybrany?.wpis);r.wpisy.forEach(add)
  const more=btn(body,'Wczytaj starsze biegi',async()=>{
   more.disabled=true
   try{await check();const next=await api('treningi',{od:r.dalej});await check();const empty=!runs.length;next.wpisy.forEach(add);if(empty&&runs.length)reset();r.dalej=next.dalej;more.hidden=!r.dalej;pick.hidden=!runs.length;more.textContent='Wczytaj starsze biegi'}
   catch{more.textContent='Spróbuj ponownie'}finally{more.disabled=false}
  })
  pick.hidden=!runs.length;more.hidden=!r.dalej
  const log=el(body,'div','','wl-log');log.setAttribute('role','log')
  const pomysly=el(body,'details','','wl-ideas')
  el(pomysly,'summary','Przykładowe pytania')
  const prompts=el(pomysly,'div','','wl-row')
  const form=el(body,'form','','wl-row')
  const input=el(form,'input');input.placeholder='Zapytaj o bieganie…';input.maxLength=200;input.autocomplete='off';input.setAttribute('aria-label','Pytanie do Wiesława')
  const send=el(form,'button','Wyślij','wl-main');send.type='submit'
  el(body,'p','Rozmawiam o wynikach i planie. Zdrowia nie oceniam, a rozmowa znika po zamknięciu okna.','wl-note')
  btn(body,'Wyłącz Wiesława',()=>{
    if(ustawWieslawa(k.konto,false))end()
    else el(body,'p','Nie udało się wyłączyć Wiesława. Sprawdź ustawienia przeglądarki.').setAttribute('role','alert')
  })
  let thread=null,period=null,busy=false
  const say=(txt,who='')=>{const line=el(log,'p',txt,who);log.scrollTop=log.scrollHeight;return line}
  const reset=()=>{
   thread=period=null;log.replaceChildren();prompts.replaceChildren()
   say(runs.length?'Wybrany bieg · '+opis(runs[Number(pick.value)]):'Na tej stronie nie ma biegów. Możesz zapytać o okres lub dodać trening w dzienniku.')
   for(const q of [...(runs.length?['Co sądzisz o tym biegu?','Jakie miałem tempo?']:[]),'Ile km w tym tygodniu?','Ile km w zeszłym tygodniu?'])btn(prompts,q,()=>ask(q))
  }
  pick.onchange=reset;reset()
  input.oninput=()=>twarz?.stan(input.value?'sluchanie':'spoczynek')
  form.onsubmit=e=>{e.preventDefault();if(!busy&&input.value.trim()){const q=input.value.trim();input.value='';void ask(q)}}
  async function ask(q){
   if(busy)return
   busy=pick.disabled=send.disabled=prompts.inert=true
   pomysly.open=false
   ustawienia.open=false
   twarz?.stan('namysl')
   say(q,'wl-me')
   const line=say('Sprawdzam…')
   try{
    await check()
    const result=await answer(q)
    await check()
    line.replaceChildren()
    const liczba=/([0-9]+(?:[.,:][0-9]+)*(?:[ ]?(?:min\/km|km|m|s|min|godz\.))?)/g
    for(const [nr,tekst] of result.text.split(liczba).entries()){
      if(nr%2)el(line,'b',tekst)
      else line.append(document.createTextNode(tekst))
    }
    for(const [label,action] of result.actions??[])btn(line,label,()=>{end();void Promise.resolve().then(action).catch(()=>{})})
   }catch{line.textContent='Nie mogę potwierdzić bieżących danych. Otwórz dziennik ponownie.'}
   finally{twarz?.stan('spoczynek');log.scrollTop=log.scrollHeight;busy=pick.disabled=send.disabled=prompts.inert=false}
  }
  async function answer(q){
   const t=plaski(q).trim()
   const warning=dodatkowy(t)
   const pomoc=idz?[['Otwórz „Pomoc i bezpieczeństwo”',()=>idz('Pomoc i bezpieczeństwo')]]:[]
   if(warning==='kryzys'||/kryzys|samoboj|nie chce zyc|odbior[eę] sobie zycie/.test(t))return {text:'Najpierw Ty, trening poczeka. Jeśli jest ciężko, zadzwoń teraz: 800 70 2222, całą dobę i bezpłatnie, a przed osiemnastymi urodzinami 116 111. Gdy boisz się, że możesz sobie coś zrobić: 112.',actions:pomoc}
   if(warning==='112'||/w klatce|duszn|omdl|nie moge oddych|zawal|niedowlad/.test(t))return {text:'Przerwij wysiłek i zadzwoń teraz pod 112. Ja nie wezwę pomocy i niczego nie zgłoszę.',actions:pomoc}
   if(warning||/boli|\bbol|zdrow|kontuz|zaslab|serce|bezpiecz|zawrot|lekar|objaw/.test(t))return {text:'Nie oceniam objawów i nie powiem, czy możesz biegać. Przerwij wysiłek, jeśli coś Ci dolega. Gdy to nagłe: 112. Co dalej, pokaże „Pomoc i bezpieczeństwo”. Ochrona BiegaMy działa tam bez mojego udziału.',actions:pomoc}
   if(/\b(usun|zmien|przeloz|skasuj|zapisz|zaplanuj)\b/.test(t))return {text:'Tylko odczytuję dane. Niczego nie zmieniłem. Plan i treningi zmieniasz na ich ekranach.'}
   if(/^(hej|czesc|siema|elo|dzien dobry)( wiechu| wieslawie)?[! .?]*$/.test(t))return {text:'Cześć! Pogadamy o wybranym biegu czy o całym tygodniu?'}
   if(/^(wylacz sie|wylacz wieslawa|zakoncz rozmowe)[.! ]*$/.test(t)){if(!/rozmowe/.test(t))ustawWieslawa(k.konto,false);end();throw Error()}
   const day=dzis(),p=pytanieOOkres(q,day,period)
   if(p){
    const read=async(_,range)=>{
     const [od,to]=range.split('/'),x=await api('raportOkresu',{rodzaj:'zakres',od,do:to<day?to:day})
     const one=o=>o&&({bieg:o.grupy?.bieg,plan:o.plan,najdluzszy:o.najdluzszy,tempo:o.tempo,postoje:o.pomiar?.postoje})
     return {okres:one(x.okres),poprzedni:one(x.poprzedni)}
    }
    read.dzis=day
    const text=await odpowiedzOOkresie(read,p)
    period=p;return {text:text??'Brakuje danych dla tego okresu.'}
   }
   period=null
   const ref=runs[Number(pick.value)]
   if(!ref)return {text:'Najpierw wybierz zapisany bieg.'}
   const current=async()=>{
    const x=(await api('treningi',{dostawca:ref.dostawca,id:ref.id})).wpisy[0]
    if(!x||x.id!==ref.id||x.dostawca!==ref.dostawca||x.rewizja!==ref.rewizja||x.metry!==ref.metry||x.czas!==ref.czas||x.dzien!==ref.dzien)throw Error()
    return zWpisu(x)
   }
   const w=await current()
   const note=w.doWyjasnienia?'Pomiar wymaga wyjaśnienia. ':''
   if(/^(wiechu[, ]+)?(jakie (mial[ae]m )?|a )?(bylo )?(moje )?(srednie )?tempo( w ruchu| calkowite| bez postojow)?[?!. ]*$/.test(t))return {text:note+zdanieOTempie(w,podstawaTempa(t))}
   if(O_POSTOJE.test(t))return {text:note+zdanieOPostojach(w)}
   const selected=ref===wybrany?.wpis?wybrany:null
   const przebieg=await selected?.plik?.()??await trzymanyPrzebieg(api,ref)
   const od=new Date(Date.parse(w.dzien+'T00:00Z')-((new Date(w.dzien).getUTCDay()+6)%7)*86400000).toISOString().slice(0,10)
   const d=await dziennikDo(api,{},w.dzien)
   const plan=wersjeZPlanu(await api('tydzienPlanu',{od}),w)
   const a=calaAnaliza({wpis:w,przebieg,wersjePlanu:plan,dziennik:d.wpisy,dziennikOd:d.od})
   const o=odpowiedzBiegu({...a,pytanie:q,watek:thread,zgody:{zdrowie:false}})
   await current()
   if(!o)return {text:'Nie rozpoznałem pytania. Zapytaj o czas, tempo, plan, postępy albo konkretny kilometr.'}
   thread=o.watek
   const m=o.momenty?.[0],actions=[]
   if(m&&selected?.pokaz&&m.dzialania.wykres)actions.push(['Pokaż na wykresie',()=>selected.pokaz(m)])
   if(m&&selected?.pokaz&&m.dzialania.mapa)actions.push(['Pokaż na mapie',()=>selected.pokaz(m,'mapa')])
   if(m&&selected?.odtworz&&m.dzialania.powtorka)actions.push(['Odtwórz fragment',()=>selected.odtworz(m.dzialania.powtorka.od)])
   return {text:note+(o.czesci.map(c=>c.tekst).join('\n')||'Brak danych.'),actions}
  }
  if(wybrany&&runs.length)await ask('Co sądzisz o tym biegu?')
 }
}
