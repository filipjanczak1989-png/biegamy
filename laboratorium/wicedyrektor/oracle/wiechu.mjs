// Jedna rozmowa w pamięci otwartego okna. Bez wysyłania treści pytań.
import {dodatkowy} from './rozpoznanie.mjs'
import {plaski,czas} from './lokalne.mjs'
import {zdanieOTempie,zdanieOPostojach,podstawaTempa,O_POSTOJE} from './tempo.mjs'
import {pytanieOOkres,odpowiedzOOkresie} from './okresy.mjs'
import {zWpisu,dziennikDo,wersjeZPlanu,trzymanyPrzebieg} from '/sport-science/panel-biegu.mjs'
import {calaAnaliza} from '/sport-science/calosc-biegu.mjs'
import {odpowiedzBiegu} from '/sport-science/odpowiedzi-biegu.mjs'
const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km'
const opis=w=>w.dzien+' · '+km(w.metry)+' · '+czas(w.czas)
const dzis=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())
const el=(p,n,text='',cls='')=>{const x=document.createElement(n);x.className=cls;x.textContent=text;p.append(x);return x}
const btn=(p,label,fn)=>{const b=el(p,'button',label);b.type='button';b.onclick=fn;return b}
export function rozmowa({api,k,signal,wybrany}){
 if(signal.aborted||k.rola!=='zawodnik'||document.querySelector('#wiechu-live'))return
 if(!document.querySelector('#wiechu-css'))Object.assign(el(document.head,'link'),{id:'wiechu-css',rel:'stylesheet',href:'/wiechu/wiechu.css'})
 const box=el(document.body,'dialog');box.id='wiechu-live';box.setAttribute('aria-label','Rozmowa z Wiesławem')
 const top=el(box,'div','','wl-row')
 el(top,'strong','Wiesław · bieganie')
 const sos=el(top,'a','112');sos.href='tel:112';sos.setAttribute('aria-label','Zadzwoń pod numer 112')
 const end=()=>{box.close();box.replaceChildren();box.remove();signal.removeEventListener('abort',end);window.removeEventListener('pagehide',end)}
 signal.addEventListener('abort',end,{once:true});window.addEventListener('pagehide',end,{once:true})
 box.oncancel=e=>{e.preventDefault();end()}
 const off=btn(top,'Zamknij',end)
 const body=el(box,'div','','wl-body')
 el(body,'p','Cześć! Wybierz bieg albo zapytaj, ile kilometrów masz w tym miesiącu.')
 el(body,'p','Po włączeniu odczytam Twój dziennik i plan. Pytania zostają w tej karcie. Wyłączenie usuwa rozmowę.','wl-note')
 el(body,'p','Rozmawiam tylko o wynikach. Nie oceniam zdrowia ani bezpieczeństwa treningu. Czat nie zapisuje alarmów.','wl-note')
 btn(body,'Włącz Wiesława',()=>{start().catch(()=>{if(box.isConnected)body.textContent='Nie mogę odczytać dziennika. Zamknij okno i zaloguj się ponownie.'})}).className='wl-main'
 box.showModal()
 async function check(){
  if(!box.open||!box.isConnected||signal.aborted)throw Error()
  const z=await api('kontekst')
  if(!box.isConnected||signal.aborted||k.konto!==z.konto||k.org!==z.org||z.rola!=='zawodnik'){end();throw Error()}
 }
 async function start(){
  off.textContent='Wyłącz';body.textContent='Otwieram dziennik…'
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
  const prompts=el(body,'div','','wl-row')
  const form=el(body,'form','','wl-row')
  const input=el(form,'input');input.placeholder='Zapytaj o bieganie…';input.maxLength=200;input.autocomplete='off';input.setAttribute('aria-label','Pytanie do Wiesława')
  const send=el(form,'button','Wyślij','wl-main');send.type='submit'
  el(body,'small','Tylko analiza sportowa. Rozmowa znika po wyłączeniu.','wl-note')
  let thread=null,period=null,busy=false
  const say=(txt,who='')=>{const line=el(log,'p',txt,who);log.scrollTop=log.scrollHeight;return line}
  const reset=()=>{
   thread=period=null;log.replaceChildren();prompts.replaceChildren()
   say(runs.length?'Wybrany bieg · '+opis(runs[Number(pick.value)]):'Na tej stronie nie ma biegów. Możesz zapytać o okres lub dodać trening w dzienniku.')
   for(const q of [...(runs.length?['Co sądzisz o tym biegu?','Jakie miałem tempo?']:[]),'Ile km w tym tygodniu?','Ile km w zeszłym tygodniu?'])btn(prompts,q,()=>ask(q))
  }
  pick.onchange=reset;reset()
  form.onsubmit=e=>{e.preventDefault();if(!busy&&input.value.trim()){const q=input.value.trim();input.value='';void ask(q)}}
  async function ask(q){
   if(busy)return
   busy=pick.disabled=send.disabled=prompts.inert=true
   say(q,'wl-me')
   const line=say('Sprawdzam…')
   try{
    await check()
    const result=await answer(q)
    await check()
    line.textContent=result.text
    for(const [label,action] of result.actions??[])btn(line,label,()=>{end();void Promise.resolve().then(action).catch(()=>{})})
   }catch{line.textContent='Nie mogę potwierdzić bieżących danych. Otwórz dziennik ponownie.'}
   finally{log.scrollTop=log.scrollHeight;busy=pick.disabled=send.disabled=prompts.inert=false}
  }
  async function answer(q){
   const t=plaski(q).trim()
   const warning=dodatkowy(t)
   if(['112','kryzys'].includes(warning)||/w klatce|duszn|omdl|nie moge oddych|nie chce zyc|odbior[eę] sobie zycie|zawal|niedowlad/.test(t))return {text:'Przerwij wysiłek i zadzwoń teraz pod 112. Ta rozmowa nie wzywa pomocy i nie zapisuje alarmu.'}
   if(warning||/boli|\bbol|zdrow|omdl|duszn|klatce|kontuz|kryzys|samoboj|zaslab|serce|zawal|bezpiecz|zawrot|lekar|objaw|nie moge oddych|nie chce zyc/.test(t))return {text:'Nie oceniam objawów. Przerwij wysiłek. W razie zagrożenia życia lub zdrowia dzwoń pod 112.'}
   if(/\b(usun|zmien|przeloz|skasuj|zapisz|zaplanuj)\b/.test(t))return {text:'Tylko odczytuję dane. Niczego nie zmieniłem.'}
   if(/^(hej|czesc|siema|elo|dzien dobry)( wiechu| wieslawie)?[! .?]*$/.test(t))return {text:'Cześć! Pogadamy o wybranym biegu czy o całym tygodniu?'}
   if(/^(wylacz sie|wylacz wieslawa|zakoncz rozmowe)[.! ]*$/.test(t)){end();throw Error()}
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
