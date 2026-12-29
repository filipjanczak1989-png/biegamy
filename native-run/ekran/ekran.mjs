// Szkielet bazy 2: pokazuje stan z mostu most-1 i wysyła polecenia. Niczego nie liczy. Dalej rozwija go NR-03.
const el=id=>document.getElementById(id),wyslij=(typ,x={})=>JSON.parse(globalThis.NativeRun.wyslij(JSON.stringify({v:1,typ,...x})))
const zegar=ms=>{const s=Math.floor(ms/1000),d=n=>String(n).padStart(2,'0');return s>=3600?Math.floor(s/3600)+':'+d(Math.floor(s%3600/60))+':'+d(s%60):Math.floor(s/60)+':'+d(s%60)}
const km=m=>(m/1000).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2})+' km'
const POWOD={'jest-przerwana':'Najpierw zdecyduj, co z przerwanym treningiem.','trwa-inny':'Trening już trwa.','ekran-niewidoczny':'Otwórz aplikację na ekranie i spróbuj ponownie.'}
let akcje='',uwaga=''
const ustaw=(id,t)=>{if(el(id).textContent!==t)el(id).textContent=t}
// Przyciski powstają od nowa tylko wtedy, gdy zmienia się ich zestaw. Inaczej dotknięcie w chwili odświeżenia by przepadło.
function przyciski(lista){
  const klucz=lista.map(p=>p[0]).join('|')
  if(klucz===akcje)return
  akcje=klucz
  el('akcje').replaceChildren(...lista.map(([nazwa,f,drugi])=>{
    const b=document.createElement('button')
    b.textContent=nazwa;b.type='button';if(drugi)b.className='drugi'
    b.addEventListener('click',()=>{const r=f();uwaga=r&&!r.ok?POWOD[r.powod]??'Nie udało się ('+r.powod+').':'';pokaz()})
    return b
  }))
}
let koniec=false
function pokaz(){
  const {stan:s,przerwana,blad}=wyslij('stan')
  if(s){
    ustaw('stan',s.stan==='pauza'?'Pauza':s.sygnal==='brak'?'Bez sygnału GPS, czas biegnie dalej':s.sygnal==='slaby'?'Słaby sygnał GPS':s.sygnal==='szukam'?'Szukam GPS':'Pomiar trwa')
    ustaw('czas',zegar(s.czasAktywnyMs));ustaw('dystans',km(s.metryZmierzone+s.metrySzacowane))
    ustaw('tempo','Tempo: '+(s.tempoChwilowe?zegar(s.tempoChwilowe*1000)+' na km':'brak'))
    ustaw('uwaga',uwaga||(s.metrySzacowane>0?'W tym '+km(s.metrySzacowane)+' oszacowane bez sygnału.':''))
    przyciski(koniec?[['Tak, zakończ trening',()=>{koniec=false;return wyslij('zakoncz')}],['Biegnę dalej',()=>{koniec=false},true]]
      :[s.stan==='pauza'?['Wznów',()=>wyslij('wznow')]:['Pauza',()=>wyslij('pauza')],['Okrążenie',()=>wyslij('okrazenie'),true],['Zakończ',()=>{koniec=true},true]])
  }else if(przerwana){
    ustaw('stan','Pomiar został przerwany. Zapisana część jest bezpieczna.');ustaw('czas','');ustaw('dystans','');ustaw('tempo','');ustaw('uwaga',uwaga)
    przyciski([['Wznów trening',()=>wyslij('wznowPrzerwana',{sesja:przerwana})],['Zakończ i zapisz',()=>wyslij('zakonczPrzerwana',{sesja:przerwana}),true],['Usuń ten trening',()=>wyslij('wycofaj',{sesja:przerwana}),true]])
  }else{
    const o=wyslij('sesje').sesje.find(x=>x.stan==='zakonczona')
    ustaw('stan',o?'Ostatni trening':'Gotowy do pierwszego pomiaru');ustaw('czas',zegar(o?.czasAktywnyMs??0));ustaw('dystans',km((o?.metryZmierzone??0)+(o?.metrySzacowane??0)));ustaw('tempo','')
    ustaw('uwaga',uwaga||(blad?'Pomiar się nie uruchomił ('+blad+').':'Zapis zostaje w tym telefonie.'))
    przyciski([['Rozpocznij spacer',()=>wyslij('start',{rodzaj:'Spacer',plan:null})],['Rozpocznij bieg',()=>wyslij('start',{rodzaj:'Spokojny bieg',plan:null}),true]])
  }
}
if(globalThis.NativeRun){pokaz();setInterval(()=>{if(document.visibilityState==='visible')pokaz()},1000)}
else ustaw('stan','Ten ekran działa w aplikacji na telefonie.')
