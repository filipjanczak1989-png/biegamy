// Powrót z intervals.icu. Kod znika z paska adresu od razu. Łączenie kończy karta, która je zaczęła, bo tylko ona
// ma sesję tej osoby. Ta strona nie wysyła niczego na serwer.
const q=new URLSearchParams(location.search),kod=q.get('code'),stan=q.get('state')
history.replaceState(null,'','/zegarek')
const co=document.getElementById('co')
if(!kod)co.textContent='Nie połączono zegarka. Wróć do karty BiegaMy One.'
const kanal=new BroadcastChannel('biegamy-zegarek')
const recznie=setTimeout(()=>{
  if(!kod||!stan)return
  co.textContent=''
  document.getElementById('kod').value=kod+'~'+stan
  document.getElementById('recznie').hidden=false
},2500)
kanal.onmessage=e=>{
  if(e.data?.typ!=='odebrane')return
  clearTimeout(recznie)
  document.getElementById('recznie').hidden=true
  co.textContent=kod?'Gotowe. Wróć do karty BiegaMy One, tę możesz zamknąć.':'Nie połączono zegarka. Wróć do karty BiegaMy One.'
}
kanal.postMessage({typ:'powrot',kod,stan,odmowa:!kod})
