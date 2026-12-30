// Potwierdzenie obecności klienta. Strona trzyma jedno dwukierunkowe połączenie; zanim serwer wywoła model, pyta nim „jesteś?”,
// a strona odpowiada tym samym połączeniem od razu. Bez odpowiedzi w 500 ms serwer modelu nie woła. Plik dołącza serwer do każdej strony.
// Przeglądarka, która sama zgłasza brak sieci, obecności nie potwierdza.
const token=document.querySelector('meta[name="lab"]')?.content
function polacz(){
  const kanal=new WebSocket('ws://'+location.host+'/obecnosc?t='+encodeURIComponent(token))
  kanal.onmessage=e=>{if(navigator.onLine!==false)kanal.send(e.data)}
  kanal.onclose=()=>setTimeout(polacz,1000)
}
if(token&&typeof WebSocket==='function')polacz()
