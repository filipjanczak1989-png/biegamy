// Strona na prywatnym serwerze: mówi serwerowi, że ktoś pisze, więc aktualizacja poczeka, i pokazuje numer wersji, czas aktualizacji i opis zmian.
// Sygnał pisania na podstawie host/edycja.js Wicedyrektora (wicedyrektor/one-oracle 8b132d23). Wysyła sam fakt, bez treści i bez nazwy pola.
const zmienione=new Set()
// Ekran One sam wie, czy trwa zapis, niezapisana zmiana albo prowadzone ćwiczenie (panel.mjs).
export const zajete=()=>!dispatchEvent(new Event('one-przed-aktualizacja',{cancelable:true}))
let wyslano=0
function sygnal(){
  for(const p of zmienione)if(!p.isConnected)zmienione.delete(p)
  if(!zmienione.size&&!zajete()||Date.now()-wyslano<5000)return
  wyslano=Date.now()
  fetch('/edycja-live',{method:'POST',keepalive:true,cache:'no-store'}).catch(()=>{})
}
const pisze=e=>{if(e.target.matches?.('input:not([type=search]),textarea,[contenteditable]')&&!e.target.closest('[data-tylko-widok],#wieslaw-sport')){zmienione.add(e.target);sygnal()}}
for(const t of ['input','change'])document.addEventListener(t,pisze,true)
setInterval(sygnal,20000)
document.addEventListener('visibilitychange',sygnal)
const chwila=ms=>new Date(ms).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})
const dzien=d=>new Date(d+'T12:00:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long',timeZone:'UTC'})
export async function wersja(){
  const r=await fetch('/wersja-live',{cache:'no-store',signal:AbortSignal.timeout(8000)})
  if(!r.ok)throw Error('Serwer nie podał wersji. Spróbuj za chwilę.')
  return r.json()
}
// Pasek o nowej wersji (convergence/pwa.mjs) dostaje numer i pierwsze zdanie o tym, co się zmieniło.
export async function opiszNowa(p){
  const w=await wersja(),z=w.zmiany[0]
  p.textContent='Jest nowa wersja BiegaMy '+w.version+'.'+(z?.zmiany[0]?' '+z.zmiany[0]:'')+' Dokończ to, co piszesz, i odśwież.'
}
export async function sekcjaAplikacja(n,s,{ja,zawodnik}){
  const w=await wersja()
  n.el(s,'h2','BiegaMy '+w.version)
  n.el(s,'p','Zaktualizowano '+chwila(w.uruchomiona)+'. Nowe wersje przychodzą same. Zanim zastąpią obecną, serwer robi kopię i sprawdza na niej Wasze dane.')
  if(w.zawody?.do&&w.zawody.do-Date.now()<5*86400000)n.el(s,'p',w.zawody.do<Date.now()?'Kalendarz zawodów na serwerze się skończył. Poproś osobę od serwera o nowy, bo BiegaMy może być wyłączone.':'Kalendarz zawodów na serwerze kończy się '+chwila(w.zawody.do)+'. Osoba od serwera musi go przedłużyć, inaczej BiegaMy się wyłączy.','uwaga')
  const d=n.el(s,'details');n.el(d,'summary','Co się zmieniło')
  for(const z of w.zmiany){
    n.el(d,'h3',z.wersja+' · '+dzien(z.dzien))
    const u=n.el(d,'ul')
    for(const t of z.zmiany)n.el(u,'li',t)
  }
  n.el(d,'p','Numer kodu: '+w.sha.slice(0,8),'cichy')
  if(!zawodnik)return
  const m=await import('/wieslaw-sport.mjs'),r=n.el(s.parentElement,'section'),tak=m.wlaczony(ja.konto)
  r.dataset.blok='wieslaw'
  n.el(r,'h2','Wiesław, pomocnik tekstowy')
  n.el(r,'p',tak?'Włączony na tym urządzeniu. Znajdziesz go na dolnym pasku i przy swoich biegach.':'Wyłączony. Po włączeniu możesz pisać z nim o swoich treningach: o tempie, kilometrach, powtórzeniach i planie.')
  n.el(r,'p','Czyta Twój dziennik i plan, niczego w nich nie zmienia. Liczy w Twojej przeglądarce, bez modelu i bez internetowych usług. Nie ocenia zdrowia. BiegaMy działa tak samo z nim i bez niego.','cichy')
  n.przycisk(r,tak?'Wyłącz Wiesława':'Włącz Wiesława',async()=>m.ustawWieslawa(ja.konto,!tak)?tak?'Wiesław jest wyłączony.':'Wiesław czeka na dolnym pasku.':'Ta przeglądarka nie pozwala zapisać ustawienia.',tak?'drugi':'')
}
