import {ikona,obraz,metale,stempel,rzadkosc} from './medal.mjs'
import {el,btn,wybor,km,plakat} from './pracownia.mjs'
const kalendarz=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw'})
const roczny=new Intl.DateTimeFormat('pl-PL',{year:'numeric',timeZone:'Europe/Warsaw'})
const data=t=>kalendarz.format(new Date(t))
export const rok=t=>roczny.format(new Date(t))
export const prywatne=()=>({ulubione:new Set(),profil:new Set()})
export async function odczytajGablote(api){
 if(!document.documentElement.hasAttribute('data-ulice'))return
 const dane=await api('udzialUlica',{op:'gablota'})
 api.gablota={wersja:dane.wersja,profil:new Set(dane.profil),ulubione:new Set(dane.ulubione)}
}
export function profil(root,zestaw,sport){
 const wybrane=sport.katalog.filter(b=>zestaw.has(b.id)&&sport.historia.some(h=>h.id===b.id&&h.stan==='ważna'))
 if(!wybrane.length)return
 const p=el(root,'section','','bm-skarb')
 el(p,'small','Moje wyróżnienia · tylko dla mnie')
 for(const b of wybrane){ikona(p,b,96);el(p,'strong',b.name)}
}
async function charakter(api){
 if(globalThis.document?.documentElement?.classList?.contains('so-cicho')||!api||!globalThis.document?.documentElement||!document.documentElement.hasAttribute('data-czeslaw'))return null
 try{return (await api('czeslawPamiec',{})).sposob}catch{return null}
}
export function slowa(id,sposob){
 if(!sposob)return 'Gratulacje! Masz nowy ślad w swojej historii.'
 const zdanie=({pierwsza_5tka:'Pierwsza piątka za Tobą!',dystans_1000:'Tysiąc kilometrów w nogach!',maratonczyk:'Masz swój maraton.',half_marathon:'Półmaraton w kolekcji!',miasto:'Razem domknęliście wirtualną ulicę.'})[id]||'Ten moment należy do Ciebie.'
 return 'Wiesław · '+zdanie+(sposob.krotko?'':sposob.zarty?id==='dystans_1000'?' Jeszcze trochę i zapytam o paszport.':' I gdzie ja teraz powieszę mój stoper?':' Zatrzymaj tę chwilę. Daj sobie też czas na odpoczynek.')
}
function obrot(p,b,h){
 const pok=el(p,'div','','bm-obrot'),pole=el(pok,'div','','bm-moneta')
 for(const tyl of [false,true]){
  const img=ikona(pole,b,420)
  if(tyl)img.src=obraz(b,'C',true)
  img.loading='eager'
 }
 const rewers=el(p,'div','','so-rewers')
 if(h?.stan==='ważna'){
  el(rewers,'strong',b.name+' · '+data(h.czas))
  el(rewers,'p',h.ocena?.opis||'Ważne przyznanie')
  for(const z of h.decyzje||[])if(z.czas&&z.stan)el(rewers,'p',data(z.czas)+' · '+z.stan)
 }
 rewers.hidden=true
 const a=el(p,'div','','bm-akcje')
 if(document.documentElement.dataset.soul)btn(a,'Powiększ',()=>{
  const dialog=el(p,'dialog','','so-lupa')
  const zamknij=btn(dialog,'Zamknij',()=>dialog.close())
  const img=ikona(dialog,b,680)
  img.alt=b.name;img.loading='eager'
  let tyl=false
  btn(dialog,'Obróć',()=>{tyl=!tyl;img.src=obraz(b,'C',tyl);podpis.hidden=!tyl})
  const podpis=rewers.cloneNode(true);dialog.append(podpis)
  dialog.onclose=()=>dialog.remove()
  dialog.showModal();zamknij.focus()
 })
 const suwak=el(el(a,'label','Obrót '),'input')
 Object.assign(suwak,{type:'range',min:0,max:360,value:0})
 const widok=el(a,'span','Awers')
 function ustaw(v){
  rewers.hidden=!(v>90&&v<270)
  suwak.value=v
  pole.style.transform='rotateY('+suwak.value+'deg)'
  widok.textContent=v>90&&v<270?'Rewers · '+stempel(b).nr:'Awers'
 }
 suwak.oninput=()=>ustaw(+suwak.value)
 btn(a,'Odwróć',()=>ustaw(+suwak.value>90&&+suwak.value<270?0:180))
 let start
 pok.onpointerdown=e=>{pok.setPointerCapture(e.pointerId);start=e.clientX-Number(suwak.value)}
 pok.onpointermove=e=>{if(start!==undefined)ustaw((e.clientX-start+3600)%360)}
 pok.onpointercancel=pok.onpointerup=()=>{start=undefined}
}
export function ceremonia(p,lista,sposob,{pierwszy=false,powtorka=false,bieg='',wklad='',koniec=false}={}){
 const s=el(p,'section','','bm-toast')
 s.setAttribute('aria-label','Podsumowanie osiągnięć')
 btn(s,'Pomiń',()=>s.remove())
 el(s,'small',powtorka?' POWTÓRKA':' PO TRENINGU')
 if(bieg)el(s,'p',bieg)
 const tarcza=el(s,'div','','bm-blask')
 if(document.documentElement.dataset.soul&&lista.length){
  const rekord=lista.some(({b})=>/rekord|pb_run/.test(b.id))
  tarcza.classList.add(rekord?'so-rekord':'so-debiut')
  if(pierwszy)el(s,'strong','Twój pierwszy medal')
  if(rekord)el(s,'strong','Rekord życiowy')
 }
 for(const {b} of lista.slice(0,3))ikona(tarcza,b,270)
 for(const {b,h} of lista){
  el(s,'h2',b.name)
  el(s,'p',b.desc+' · przyznano '+data(h.czas))
 }
 if(wklad)el(s,'strong',wklad)
 if(koniec)el(s,'p',sposob?'Wiesław · Wspólnymi siłami ukończyliście wirtualną ulicę.':'Wirtualna ulica ukończona.')
 const m=(lista.find(a=>['maratonczyk','half_marathon','pierwsza_5tka','dystans_1000'].includes(a.b.id))||lista[0])?.b
 if(m||koniec){
  const slowo=slowa(m?.id||'miasto',sposob)
  el(s,'p',slowo)
  if(sposob)plakat(s,8,[['Wiesław',slowo.replace('Wiesław · ','')]],lista.map(a=>a.b))
 }
 if(m)plakat(s,0,[['Medal',m.name],['Data',data(lista.find(a=>a.b===m).h.czas)]],[m])
 if(wklad)plakat(s,4,[['Wkład',wklad]])
 return s
}
export function muzeum(root,zdobyte,ile,stan,api){
 const s=el(root,'section','','bm-skarb')
 el(s,'small','BIEGAMY   /   OSIĄGNIĘCIA')
 el(s,'h2','Moja gablota')
 el(s,'p',zdobyte.length+' z '+ile+' widocznych odznak · ważne przyznania')
 const trwala=Number.isInteger(stan.wersja)
 const komunikat=el(s,'div')
 komunikat.setAttribute('role','status')
 let zajete=false
 async function zapisz(q){
  if(zajete)return
  zajete=true
  try{
   const d=await api('udzialUlica',{...q,wersja:stan.wersja})
   if(!s.isConnected||api.gablota!==stan)return
   stan.wersja=d.wersja
   for(const pole of ['profil','ulubione']){
    stan[pole].clear()
    for(const id of d[pole])stan[pole].add(id)
   }
   for(const f of s.querySelectorAll('[data-zbior]'))f.setAttribute('aria-pressed',String(stan[f.dataset.zbior].has(f.dataset.medal)))
   komunikat.textContent='Zapisano na Twoim koncie.'
   s.dispatchEvent(new Event('bm-filtr'))
  }catch{komunikat.textContent='Nie potwierdzono zapisu. Otwórz ponownie gablotę, aby sprawdzić ustawienia.'}
  finally{zajete=false}
 }
 const pas=el(s,'div','','bm-pas')
 const panel=el(s,'div','','bm-ekspozycja')
 const wyborMedalu=wybor(s,'Ostatnio przyznane',zdobyte.map(({b})=>b.name))
 if(!zdobyte.length){
  wyborMedalu.parentElement.remove()
  el(s,'p','Tu pojawi się Twój pierwszy medal. Poniżej możesz obejrzeć wzory i warunki.')
 }
 function pokaz(b,h){
  panel.replaceChildren()
  const prawa=el(panel,'div')
  obrot(prawa,b,h)
  const lewa=el(panel,'div'),typ=stempel(b).typ
  el(lewa,'small',(h?.stan==='ważna'?data(h.czas):'WZÓR')+'   /   '+rzadkosc(b)+' · '+metale[typ-1])
  el(lewa,'h2',b.name)
  el(lewa,'p',b.desc)
  if(h?.stan!=='ważna'){
   el(lewa,'p',h?.stan|| (b.bez_reguly?'Brak aktywnej reguły':'Wzór katalogowy'))
   return
  }
  const przyciski=el(lewa,'div','','bm-akcje')
  const pf=root.closest('main')?.pf
  if(pf?.ostatnieMedale?.ids.has(b.id))btn(przyciski,'Wróć do biegu',()=>{
    pf.doWpisu={id:pf.ostatnieMedale.wpis}
    return pf.idz('Dziennik treningów')
  })
  function przelacz(k,n){
   const f=btn(przyciski,n,()=>{
    if(trwala)return zapisz({op:'wyroznij',pole:f.dataset.zbior,id:b.id,tak:!k.has(b.id)})
    if(k.has(b.id))k.delete(b.id)
    else k.add(b.id)
    f.setAttribute('aria-pressed',String(k.has(b.id)))
    s.dispatchEvent(new Event('bm-filtr'))
   })
   f.dataset.zbior=k===stan.profil?'profil':'ulubione'
   f.dataset.medal=b.id
   f.setAttribute('aria-pressed',String(k.has(b.id)))
  }
  przelacz(stan.ulubione,'Ulubione')
  przelacz(stan.profil,'Wyróżnij w profilu')
  btn(przyciski,'Obejrzyj ponownie',async()=>{
   const styl=await charakter(api)
   if(!lewa.isConnected)return
   lewa.querySelector('.bm-toast')?.remove()
   ceremonia(lewa,[{b,h}],styl,{powtorka:true}).scrollIntoView({block:'center'})
  })
  plakat(lewa,0,[['Odznaka',b.name],['Data',data(h.czas)]],[b],/rekord|pb_run/.test(b.id)?[0,2]:/plan_ukonczony/.test(b.id)?[0,1]:[0])
 }
 for(const {b,h} of zdobyte.slice(0,5)){
  const a=btn(pas,'',()=>{wyborMedalu.selectedIndex=zdobyte.findIndex(o=>o.b===b);pokaz(b,h)})
  ikona(a,b,82);a.setAttribute('aria-label',b.name)
 }
 if(zdobyte.length){
  wyborMedalu.onchange=()=>{const {b,h}=zdobyte[wyborMedalu.selectedIndex];pokaz(b,h)}
  wyborMedalu.onchange()
  plakat(s,5,[['Ważne medale',String(zdobyte.length)]],zdobyte.map(a=>a.b))
  const roczniki=new Map()
  for(const a of zdobyte){
   const y=rok(a.h.czas)
   if(!roczniki.has(y))roczniki.set(y,[])
   roczniki.get(y).push(a)
  }
  for(const [y,r] of roczniki){
   const d=el(s,'details')
   el(d,'summary','Rok '+y+' · '+r.length)
   plakat(d,6,[['Rok',y],['Medale',String(r.length)]],r.map(a=>a.b))
  }
 }
 if(trwala){
  const ustaw=el(s,'details')
  el(ustaw,'summary','Prywatność gabloty')
  el(ustaw,'p','Ulubione i wyróżnienia widzisz tylko Ty w tym klubie. Są w kopii danych konta.')
  btn(ustaw,'Pobierz preferencje',()=>{
   const a=document.createElement('a')
   a.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({ulubione:[...stan.ulubione],profil:[...stan.profil]}))
   a.download='moja-gablota.json';a.click()
  })
  const opcja=el(ustaw,'details')
  el(opcja,'summary','Usuń preferencje')
  btn(opcja,'Potwierdzam usunięcie wyróżnień i ulubionych',()=>zapisz({op:'wyczysc'}))
 }else el(s,'p','Ulubione i wyróżnienia są prywatne do zmiany konta, roli lub przeładowania.')
 el(s,'p','Wykończenie nie zmienia XP. Zaplanuj odpoczynek, nawet jeśli przerwie serię.')
 return (b,h)=>{pokaz(b,h);panel.scrollIntoView({block:'center'});panel.querySelector('input').focus({preventScroll:true})}
}
// Przed i po wyłącznie na żądanie osoby dodającej bieg. Ocenę prowadzi Heritage.
export async function ocena(api){
 const sport=await api('heritage',{typ:'sport'})
 const m=await api('heritage',{typ:'akcje'}).catch(()=>null)
 return {sport,m}
}
export async function podsumuj(api,przed,w,bieg){
 const {sport,m}=await ocena(api)
 const nowe=sport.historia.filter(h=>h.stan==='ważna'&&!przed.sport.historia.some(z=>z.id===h.id))
  .map(h=>({h,b:sport.katalog.find(b=>b.id===h.id)})).filter(a=>a.b)
 const udzial=m?.udzial&&m.udzial.id===przed.m?.udzial?.id&&przed.m.wklad
 // Port dziennika zwraca inny identyfikator niż Heritage. Połącz wyłącznie
 // jednoznaczną nową aktywność z tego samego odczytu, bez zgadywania po dacie.
 const znane=new Set(przed.sport.biegi.map(b=>b.id))
 const dodane=sport.biegi.filter(a=>!znane.has(a.id))
 const b=dodane.length===1&&dodane[0]
 if(!b||b.zrodlo!=='recznie'||b.utc!==w.utc||b.metry!==w.metry||w.powtorzenie)return null
 const pozycja=udzial&&m.wklad?.pozycje.find(a=>a.id===b.id&&a.brutto===w.metry)
 const wk=pozycja?'Z tego biegu · '+km(pozycja.metry)+' dla '+m.udzial.nazwa:''
 const koniec=wk&&pozycja.metry>0&&przed.m.ulica?.metry!=null&&przed.m.ulica.metry<m.ulica?.celM&&m.ulica.metry>=m.ulica.celM
 return {pierwszy:nowe.length>0&&!przed.sport.historia.length,nowe,m,wk,bieg,biegId:b.id,koniec,sposob:await charakter(api)}
}
export async function wynik(root,{pierwszy,nowe,m,wk,bieg,koniec,sposob}){
 if(!nowe.length&&!wk)return
 const s=ceremonia(root,nowe,sposob,{pierwszy,bieg,wklad:wk,koniec})
 root.prepend(s)
 if(wk){
  const d=el(s,'details')
  el(d,'summary','Zobacz budowę')
  d.ontoggle=async()=>{
   if(!d.open)return
   d.ontoggle=null
   const {atlas}=await import('./atlas.mjs')
   if(d.isConnected)atlas(d,m)
  }
 }
 s.scrollIntoView({block:'start'})
}
