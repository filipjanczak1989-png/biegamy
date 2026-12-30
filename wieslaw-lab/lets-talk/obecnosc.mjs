// Potwierdzenie obecności klienta. Strona trzyma otwarty kanał zdarzeń; zanim serwer wywoła model, pyta tym kanałem „jesteś?”,
// a strona odpowiada od razu osobnym żądaniem. Bez odpowiedzi w 500 ms serwer modelu nie woła. Plik dołącza serwer do każdej strony.
const token=document.querySelector('meta[name="lab"]')?.content
if(token&&typeof EventSource==='function'){
  const kanal=new EventSource('/obecnosc?t='+encodeURIComponent(token))
  kanal.onmessage=e=>{fetch('/obecnosc',{method:'POST',headers:{'content-type':'application/json','x-lab':token},body:JSON.stringify({nr:e.data})}).catch(()=>{})}
}
