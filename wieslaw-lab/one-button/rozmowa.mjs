// Strona „jeden przycisk”: łączy sterownik z uchem, ustami i serwerem demonstratora. Sama niczego nie rozstrzyga o bezpieczeństwie.
import {rozmowaGlosowa,STANY} from './sterownik.mjs'
const el=id=>document.getElementById(id),meta=n=>document.querySelector('[name='+n+']').content
const PROBA=meta('proba')==='tak'
const {ucho,usta}=PROBA?await import('./proba.mjs'):{ucho:(await import('./ucho-chrome.mjs')).uchoChrome(),usta:(await import('./usta-chrome.mjs')).ustaChrome()}
const zegar={teraz:()=>performance.now(),sciana:()=>Date.now(),za:(ms,fn)=>{const id=setTimeout(fn,ms);return()=>clearTimeout(id)}}
const konto=el('konto'),zgoda=el('zgoda'),lista=el('lista')
let epoka=0
const POWODY={
  lektor:'Odczyt przerwany. Sprawdź słuchawki i uruchom rozmowę ponownie.',
  sprawdzam:'Sprawdzam mikrofon…',odmowa:'Mikrofon jest zablokowany. Zezwól tej stronie na mikrofon albo napisz.',mikrofon:'Straciłem mikrofon. Sprawdź urządzenie i kliknij, żeby wrócić do rozmowy.',
  'pakiet-do-pobrania':'Chrome nie ma jeszcze pakietu mowy polskiej. Zainstaluj go w ustawieniach głosu albo napisz.','pakiet-pobierany':'Chrome pobiera pakiet mowy polskiej. Spróbuj za chwilę albo napisz.',
  pakiet:'Ten Chrome nie rozpoznaje polskiej mowy lokalnie. Możesz pisać.','brak-rozpoznawania':'Ta przeglądarka nie ma lokalnego rozpoznawania mowy. Możesz pisać.',
  bezczynnosc:'Długo było cicho, więc wyłączyłem mikrofon. Kliknij, żeby rozmawiać dalej.',halas:'Słabo Cię słyszę. Spróbuj w cichszym miejscu albo napisz.',
  ochrona:'Ochrona jest aktywna. Trening czeka. W razie zagrożenia dzwoń pod 112. Gdy sprawa będzie wyjaśniona, potwierdź to przyciskiem poniżej.',stop:'STOP. Rozmowa wstrzymana.',uzytkownik:'Mikrofon wyłączony.',glos:'Mikrofon wyłączony.',
  'limit-sesji':'Sesja trwała długo, więc ją zakończyłem. Mikrofon wyłączony.','zmiana-konta':'Zmieniono konto. Mikrofon wyłączony.','karta-ukryta':'Karta była w tle. Mikrofon wyłączony.'
}
async function serwer(action,dane={}){
  const kto=konto.value,e=epoka
  const res=await fetch('/turn',{method:'POST',headers:{'content-type':'application/json','x-lab':meta('lab')},body:JSON.stringify({account:kto,action,consent:zgoda.checked,offline:!navigator.onLine,...dane})})
  if(!res.ok)throw Object.assign(Error('serwer'),{status:res.status})
  const {answer,state}=await res.json()
  if(e!==epoka||kto!==konto.value)return {stale:true}
  pokazStanSerwera(state)
  return answer??{}
}
function pokazStanSerwera(s){
  document.body.dataset.ochrona=s.held?'tak':'nie'
  pokazWyjasnienie(s)
  el('tryb').textContent='Tryb: '+s.mode+' • '+(s.held?'aktywna ochrona':zgoda.checked?'model dozwolony':'tylko lokalnie')
  el('koszt').textContent='Koszt tej rozmowy '+s.spent.toFixed(6)+' USD • konto z rezerwami '+s.reserved.toFixed(6)+' USD'
}
// Zamknięcie alarmu: tylko z ekranu, dwoma świadomymi kliknięciami, pełnym zdaniem i dla alarmu o tym numerze. Głos i tekst rozmowy tu nie sięgają.
let alarmNr=null
function pokazWyjasnienie(s){
  const w=s.explain,pudlo=el('wyjasnij')
  pudlo.hidden=!w
  if(!w){alarmNr=null;el('potwierdzenie').hidden=true;if(s.held)el('podpowiedz').textContent='Ochrona jest aktywna i nie da się jej teraz sprawdzić. Trening czeka. W razie zagrożenia dzwoń pod 112.';return}
  if(w.nr===alarmNr)return
  alarmNr=w.nr
  el('wyjasnione').textContent=w.przycisk;el('potwierdzenie').hidden=true;el('pytanieAlarmu').textContent=w.pytanie
  el('opcje').replaceChildren(...w.opcje.map(o=>{
    const b=document.createElement('button');b.type='button';b.textContent=o.tekst
    b.onclick=async()=>{
      for(const x of el('opcje').children)x.disabled=true
      try{
        const odp=await serwer('resolve',{nr:w.nr,powod:o.powod,potwierdzam:true})
        if(odp.tresc)wpis({kto:'wieslaw',tekst:odp.tresc,zrodlo:'lokalna'})
        if(odp.zamkniete)el('podpowiedz').textContent='Sprawa zamknięta. Kliknij, żeby wrócić do rozmowy.'
      }catch(e){
        el('podpowiedz').textContent=e.status===409?'W międzyczasie coś się zmieniło. Przeczytaj pytanie jeszcze raz.':'Nie udało się tego zapisać. Trening dalej czeka.'
        alarmNr=null;serwer('state').catch(()=>{})
      }
      for(const x of el('opcje').children)x.disabled=false
    }
    return b
  }))
}
el('wyjasnione').onclick=()=>{s.zakoncz('uzytkownik');el('potwierdzenie').hidden=!el('potwierdzenie').hidden}
el('nieteraz').onclick=()=>{el('potwierdzenie').hidden=true}
function wpis(z){
  const a=document.createElement('article'),m=document.createElement('small')
  a.className=z.kto==='ty'?'ty':'on';m.textContent=z.kto==='ty'?'Ty'+(z.niepewny?' • niepewny zapis':''):'Wiesław'+(z.zrodlo?' • '+z.zrodlo:'')
  a.append(m,z.tekst);lista.append(a);lista.scrollTop=lista.scrollHeight
  if(z.kto==='ty'){el('pytanie').textContent=z.tekst;return}
  el('odpowiedz').textContent=z.tekst
  const d=el('dodatki');d.replaceChildren()
  if(z.zrodloDanych){const s=document.createElement('small');s.textContent='Źródło: '+z.zrodloDanych;d.append(s)}
  if(z.raport){const p=document.createElement('pre');p.textContent=JSON.stringify(z.raport,null,2);d.append(p)}
  // Przekazanie propozycji zatwierdza się wyłącznie przyciskiem, nigdy głosem.
  if(z.propozycja){const b=document.createElement('button');b.textContent='Zatwierdź przekazanie';b.onclick=async()=>{b.disabled=true;try{const o=await serwer('confirm',{id:z.propozycja});if(o.text)wpis({kto:'wieslaw',tekst:o.text,zrodlo:o.source})}catch{}};d.append(b)}
}
// Wyłącznie próba słuchawkowa. Checkbox nie potwierdza sprzętowego AEC.
const s=rozmowaGlosowa({ucho,usta,zegar,ustawienia:{przerywanieGlosem:true},
  pytaj:(text,o)=>serwer('ask',{text,voice:!o.pisane,detail:o.rozwin,brief:o.krotko}),
  anuluj:()=>{serwer('interrupt').catch(()=>{})},
  stopTreningu:()=>serwer('stop'),
  naStan(x){
    document.body.dataset.stan=x.stan
    el('stan').textContent=x.powod==='sprawdzam'?POWODY.sprawdzam:STANY[x.stan]
    el('mikrofon').hidden=!x.sluchanie
    el('rozmowa').textContent=['gotowy','zakonczona'].includes(x.stan)?'Porozmawiaj z Wiesławem':x.stan==='wstrzymana'?'Wróć do rozmowy':'Zakończ rozmowę'
    el('przerwij').hidden=!['odpowiadam','przetwarzam'].includes(x.stan)
    el('podpowiedz').textContent=['wstrzymana','zakonczona'].includes(x.stan)?POWODY[x.powod]??'':x.stan==='slucham'&&x.powod!=='sprawdzam'?'Mów swobodnie. Sam wyczuję, kiedy skończysz.':x.stan==='czekam'?'Jestem. Mów, kiedy chcesz.':''
    liczniki()
  },
  naZapis:wpis,
  naZdarzenie(z){
    if(z.rodzaj==='slysze')el('pytanie').textContent=z.tekst+' …'
    else if(z.rodzaj==='ekran'){el('historia').open=true;el('historia').scrollIntoView({block:'nearest'})}
    else if(z.rodzaj==='bez-lektora')el('podpowiedz').textContent='Brak lokalnego polskiego głosu. Odpowiedź jest na ekranie.'
    else if(z.tekst)el('podpowiedz').textContent=z.tekst
  }
})
function liczniki(){const l=s.licznik();el('liczniki').textContent='Wysłane wypowiedzi '+l.wyslane+' • odpowiedzi '+l.odpowiedzi+' • odrzucone spóźnione '+l.odrzuconeSpoznione+' • odsiane echo '+l.echo+' • szum '+l.szum+' • dopytania '+l.dopytania+' • STOP '+l.stop}
el('rozmowa').onclick=()=>s.kliknij()
el('przerwij').onclick=()=>s.przerwij()
// STOP nie zależy od rozmowy: działa w każdym stanie, także bez sesji i bez sieci (wtedy widać brak potwierdzenia).
el('stop').onclick=()=>s.stop()
el('formularz').onsubmit=e=>{e.preventDefault();const t=el('tekst').value.trim();if(t&&s.napisz(t))el('tekst').value=''}
el('tekst').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();el('formularz').requestSubmit()}}
zgoda.onchange=()=>{if(!zgoda.checked)serwer('revoke').catch(()=>{});else serwer('state').catch(()=>{})}
function utrataTrasy(){
  ucho.ustawEcho?.(false)
  el('sluchawki').checked=false
  s.zakoncz('uzytkownik')
}
el('sluchawki').onchange=()=>{
  if(!el('sluchawki').checked)return utrataTrasy()
  ucho.ustawEcho?.(true)
}
navigator.mediaDevices?.addEventListener?.('devicechange',utrataTrasy)
el('usun').onclick=async()=>{s.zakoncz('uzytkownik');try{await serwer('forget')}catch{};lista.replaceChildren();el('pytanie').textContent=el('odpowiedz').textContent='—';el('dodatki').replaceChildren()}
konto.onchange=()=>{
  utrataTrasy();epoka++
  zgoda.checked=false;lista.replaceChildren();el('pytanie').textContent=el('odpowiedz').textContent='—';el('dodatki').replaceChildren()
  serwer('state').catch(()=>{})
}
document.onvisibilitychange=()=>{if(document.hidden)utrataTrasy()}
window.onpagehide=()=>s.zakoncz('karta-ukryta')
function glosy(){
  const g=el('glos'),nazwy=usta.glosy?.()??[]
  g.replaceChildren(...nazwy.map(n=>Object.assign(document.createElement('option'),{textContent:n})))
  if(!nazwy.length)g.append(Object.assign(document.createElement('option'),{textContent:'Brak lokalnego głosu PL'}))
  el('mowa').textContent='Lektor: '+(nazwy.length?nazwy.join(', '):'brak')+' • rozpoznawanie: lokalne pl-PL'
}
el('glos').onchange=()=>usta.wybierz?.(el('glos').value)
window.speechSynthesis?.addEventListener('voiceschanged',glosy);glosy()
if(PROBA)window.__proba={s,ucho,usta}
serwer('state').catch(()=>{el('tryb').textContent='Brak połączenia z serwerem demonstratora.'})
