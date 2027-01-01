// Pasek nad rozmową: wyłącznik, udostępnianie planu, droga do One. Dokładany do każdej strony bez zmiany jej plików, także do widoku Astry II.
// Wyłączenie działa w każdej karcie i w każdym stanie: najpierw cisza tutaj (lektor, mikrofon, żądania w drodze), potem wiadomość do serwera i innych kart.
const lab=document.querySelector('[name=lab]')?.content??'',konto=()=>(document.getElementById('konto')??document.getElementById('account'))?.value??document.querySelector('[name=konto]')?.value??(location.hash.slice(1)||'ania')
const pasek=document.createElement('section'),kanal='BroadcastChannel' in globalThis?new BroadcastChannel('wieslaw-wylacznik'):null
pasek.id='obok';pasek.setAttribute('aria-label','Wiesław i One')
const el=(n,t,o={})=>Object.assign(document.createElement(n),{textContent:t,...o}),opis=el('p','Łączę z One…'),on=el('button','Włącz Wiesława',{type:'button'}),dane=el('button','Plan i dziennik',{type:'button'}),one=el('a','Otwórz One',{target:'_blank',rel:'noreferrer'}),prosba=el('p',''),sprawdz=el('button','Sprawdź w One',{type:'button'})
opis.setAttribute('role','status');prosba.hidden=sprawdz.hidden=true;pasek.append(on,dane,one,opis,prosba,sprawdz);document.body.prepend(pasek)
let bylo=null,numer=0
// „Kończę” i „wyłącz się” powiedziane w rozmowie zamykają także mikrofon i lektora tej strony, zaraz po pokazaniu odpowiedzi.
const siec=globalThis.fetch.bind(globalThis)
globalThis.fetch=async(...a)=>{const r=await siec(...a);if(String(a[0]).endsWith('/turn')&&r.ok)r.clone().json().then(x=>{if(['koniec','wylacz'].includes(x.answer?.sterowanie))setTimeout(()=>{cisza();stan()},80)}).catch(()=>{});return r}
const wyslij=async(co,wartosc)=>{const r=await fetch('/obok',{method:'POST',headers:{'content-type':'application/json','x-lab':lab},body:JSON.stringify({account:konto(),co,wartosc}),signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error();return (await r.json()).wynik}
// Cisza nie czeka na serwer. Zdarzenie dostaje sterownik strony; lektor przeglądarki i przycisk zakończenia są zapasem dla widoków, które zdarzenia nie znają.
export function cisza(){dispatchEvent(new CustomEvent('wieslaw:wylaczony'));try{speechSynthesis.cancel()}catch{};document.getElementById('zakoncz')?.click()}
function pokaz(s){
  const o=s.ochrona;document.body.dataset.wieslaw=s.wlaczony?'wlaczony':'wylaczony'
  on.textContent=s.wlaczony?'Wyłącz Wiesława':'Włącz Wiesława';on.setAttribute('aria-pressed',String(s.wlaczony))
  dane.hidden=!s.wlaczony;dane.textContent=s.dane?'Plan i dziennik: widzi. Ukryj':'Plan i dziennik: nie widzi. Pokaż';one.href=s.one
  opis.textContent=!s.zalogowany?'Nie jesteś zalogowany w One.':o.czekaNaOne?'One nie potwierdziło jeszcze wstrzymania treningów. Zgłoś to też w One: „Pomoc i bezpieczeństwo”.':!o.znana?'Nie mogę sprawdzić ochrony w One.':o.aktywna?'One trzyma sprawę zdrowotną. Wyjaśnisz ją w One: „Pomoc i bezpieczeństwo”.':s.wlaczony?'Wiesław jest włączony. One działa także bez niego.':'Wiesław jest wyłączony. One działa bez niego.'
  prosba.hidden=sprawdz.hidden=!s.prosba;if(s.prosba)prosba.textContent='Twoja prośba: „'+s.prosba.slowa+'”. Zrobisz to w One, ekran '+s.prosba.ekran+'.'
  if(bylo===true&&!s.wlaczony)cisza();bylo=s.wlaczony
}
async function stan(){const n=++numer;try{const s=await wyslij('stan');if(n===numer)pokaz(s)}catch{if(n===numer){opis.textContent='Wiesław nie odpowiada. One działa dalej.';if(bylo)cisza();bylo=false}}}
on.onclick=async()=>{const wylacz=bylo===true;if(wylacz){cisza();bylo=false;kanal?.postMessage('wylacz')}numer++;on.disabled=true;try{pokaz(await wyslij(wylacz?'wylacz':'wlacz'))}catch{opis.textContent=wylacz?'Tu jest cisza, ale serwer Wiesława nie potwierdził wyłączenia. Spróbuj jeszcze raz albo zamknij jego okno.':'Nie udało się włączyć.'}on.disabled=false;kanal?.postMessage('stan')}
dane.onclick=async()=>{try{pokaz(await wyslij('dane',!dane.textContent.includes(': widzi')))}catch{};kanal?.postMessage('stan')}
sprawdz.onclick=async()=>{try{prosba.textContent=(await wyslij('sprawdz')).tekst??''}catch{}}
if(kanal)kanal.onmessage=e=>{if(e.data==='wylacz'){cisza();bylo=false}stan()}
// Karta w innej przeglądarce dowiaduje się z serwera: co dwie sekundy, a po powrocie z uśpienia od razu.
setInterval(stan,2000);addEventListener('focus',stan);addEventListener('online',stan);document.addEventListener('visibilitychange',stan);(document.getElementById('konto')??document.getElementById('account'))?.addEventListener('change',()=>{bylo=null;stan()});stan()
