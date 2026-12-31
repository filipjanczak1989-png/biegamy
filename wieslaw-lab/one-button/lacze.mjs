// Łącze strony z serwerem rozmowy. Jedno miejsce, w którym żądanie dostaje konto i zgodę z chwili wysłania, a odpowiedź jest sprawdzana
// z chwilą odbioru: po zmianie konta, cofnięciu zgody, STOP albo usunięciu rozmowy wynik starej tury jest nieważny i nie trafia na ekran ani do lektora.
// Niczego nie rozstrzyga o bezpieczeństwie: ochrona, STOP i unieważnianie tur działają na serwerze niezależnie od tej strony.
const SEN=90000
export function lacze({token,konto,pobierz=(...a)=>fetch(...a),online=()=>navigator.onLine,naStan=()=>{},naLacze=()=>{},naOchrone=()=>{},lokalnie=null}){
  let epoka=0,zgoda=false,zaleglyStop=null,zgodaNr=null,zgodaWDrodze=null
  // Unieważnienie działa w dwóch miejscach naraz: tu (wynik nie trafi na ekran ani do lektora) i w obecności karty (serwer nie dostanie potwierdzenia,
  // więc nie zawoła modelu), także gdy żądanie STOP albo cofnięcia zgody nie przeszło przez sieć.
  const uniewaznij=k=>{epoka++;try{globalThis.wieslawObecnosc?.uniewaznij(k)}catch{}}
  const stopy=new Map()
  // Operacja IX. lokalnie(konto,tekst): reguły w karcie, dla chwili bez serwera. Rozpoznany poziom (sam kod, bez słów) czeka na połączenie jak zaległy STOP.
  let zgodaOchrony=false
  const zalegla=new Map(),pozna=(k,o)=>{if(k===konto)try{naOchrone(o,k)}catch{}}
  // Druga połowa odpowiedzi: wynik drugiego czytnika. Unieważnienie tury go nie dotyczy, zmiana konta tak: alarm zostaje na koncie, którego dotyczy.
  async function dogon(k,nr){try{const o=await wyslij(k,'odczyt',{nr});if(k!==konto)return;naStan(o.state,k);naLacze({odczyt:o.answer?.odczyt??{nr,stan:'odebrany',powod:null},konto:k});if(o.answer?.pozny)pozna(k,o.answer)}catch{if(k===konto)naLacze({odczyt:{nr,stan:'niedostepny',powod:'awaria'},konto:k})}}
  async function wyslij(account,action,dane={},url='/turn'){
    const res=await pobierz(url,{method:'POST',headers:{'content-type':'application/json','x-lab':token},body:JSON.stringify({account,action,...dane})})
    if(!res.ok)throw Object.assign(Error('serwer'),{status:res.status})
    return res.json()
  }
  // STOP, którego serwer nie potwierdził, idzie jako pierwszy przy następnym połączeniu. Dopóki nie przejdzie, żadna tura nie rusza.
  async function wyrownaj(){
    for(const [k,m] of [...zalegla]){const o=await wyslij(k,'ochrona',{poziom:m.poziom});if(zalegla.get(k)===m)zalegla.delete(k);if(k===konto&&o.state)naStan(o.state,k)}
    if(!zaleglyStop)return
    const k=zaleglyStop
    await wyslij(k,'stop')
    if(zaleglyStop===k)zaleglyStop=null
    naLacze({stop:'potwierdzony',konto:k})
  }
  async function tura(action,dane={}){
    const kto=konto,e=epoka,z=zgoda,zo=zgodaOchrony,od=Date.now()
    let o
    try{
      await wyrownaj();if(e!==epoka)return {stale:true}
      // Zgoda ma numer. Po cofnięciu jej w innej karcie numer się zmienia i serwer traktuje starą zgodę jak brak zgody.
      if(z&&action==='ask'&&zgodaWDrodze){await zgodaWDrodze;if(e!==epoka)return {stale:true}}
      o=await wyslij(kto,action,{consent:z,offline:!online(),...((z||zo)&&zgodaNr!==null?{zgodaNr}:{}),...(zo&&action==='ask'?{zgodaOchrony:true}:{}),...dane})
    }
    catch(err){if(e!==epoka||kto!==konto)return {stale:true};throw err}
    if(Number.isInteger(o.answer?.odczyt?.nr)&&o.answer.odczyt.stan==='w-toku')dogon(kto,o.answer.odczyt.nr)
    if(e!==epoka||kto!==konto)return {stale:true}
    if((z||zo)&&zgodaNr===null&&action==='state')zgodaNr=o.state?.zgodaNr??null
    if((z||zo)&&zgodaNr!==null&&o.state?.zgodaNr&&o.state.zgodaNr!==zgodaNr){zgoda=zgodaOchrony=false;zgodaNr=null;naLacze({zgoda:'cofnieta',konto:kto})}
    naStan(o.state,kto)
    // Komputer spał w trakcie tury: odpowiedź jest sprzed snu. Bez potwierdzenia doręczenia serwer usunie ją z rozmowy. Ochrona przechodzi.
    if(action==='ask'&&Date.now()-od>SEN&&!o.answer?.held)return {stale:true}
    // Odpowiedź przeszła kontrolę epoki, więc trafi na ekran i do lektora: potwierdzenie doręczenia idzie od razu, osobnym lekkim żądaniem.
    // Odpowiedź unieważniona (STOP, zmiana konta, cofnięta zgoda, brak sieci) potwierdzenia nie dostaje i serwer usunie ją z rozmowy.
    if(Number.isInteger(o.answer?.receipt))wyslij(kto,'state',{ack:o.answer.receipt}).catch(()=>{})
    return o.answer??{}
  }
  const api=Object.freeze({
    konto:()=>konto,zgoda:()=>zgoda,zgodaOchrony:()=>zgodaOchrony,zaleglaOchrona:(k=konto)=>zalegla.get(k)??null,zaleglyStop:()=>zaleglyStop,
    async pytaj(text,o={}){
      const k=konto,tu=lokalnie?.(k,text)??null
      try{return await tura('ask',{text,receipts:true,...o})}
      catch(err){
        // Serwer nie odpowiada, a człowiek zgłosił zagrożenie: karta sama podaje komunikat i pamięta poziom do wysłania. Kolejne pytania też nie udają zwykłej rozmowy.
        if(tu?.held){if(tu.ochrona.stopien>(zalegla.get(k)?.stopien??0))zalegla.set(k,tu.ochrona);return tu}
        if(zalegla.has(k))return {text:'Nie mam połączenia, a ochrona działa dalej. '+zalegla.get(k).ekran,source:'lokalna',held:true,ochrona:zalegla.get(k)}
        throw err
      }
    },
    // Osobna zgoda na drugie sprawdzanie wypowiedzi pod kątem zdrowia. Cofnięcie zmienia numer zgody na serwerze, więc działa też dla innych kart.
    ustawZgodeOchrony(tak){
      const byla=zgodaOchrony,k=konto;zgodaOchrony=tak===true
      if(byla&&!zgodaOchrony)return wyslij(k,'revoke-ochrona').then(o=>{if(k===konto){zgodaNr=o.state?.zgodaNr??null;naStan(o.state,k)}},()=>{})
      if(!zgoda)zgodaNr=null
      return tura('state').catch(()=>null)
    },
    stan:()=>tura('state'),
    wyslij:(action,dane)=>tura(action,dane),
    // Przerwanie odpowiedzi: dotyczy tury tego konta, które ją zaczęło. Nie unieważnia następnych.
    przerwij(){const k=konto;wyslij(k,'interrupt').catch(()=>{})},
    // Zmiana konta: najpierw unieważnienie wszystkiego, co czeka, potem przerwanie tury STAREGO konta, dopiero potem nowe konto.
    zmienKonto(nowe){const stare=konto;uniewaznij(stare);konto=nowe;zgoda=zgodaOchrony=false;zgodaNr=null;if(stare&&stare!==nowe)wyslij(stare,'interrupt').catch(()=>{});return tura('state').catch(()=>null)},
    // Cofnięcie zgody unieważnia oczekującą turę od razu, także gdy odpowiedź jest już w drodze. Włączenie niczego nie wysyła wstecz.
    ustawZgode(tak){
      const bylo=zgoda;zgoda=tak===true;if(!bylo&&!zgodaOchrony)zgodaNr=null
      if(bylo&&!zgoda){const k=konto;uniewaznij(k);return wyslij(k,'revoke').then(o=>{if(k!==konto)return;if(zgodaOchrony)zgodaNr=o.state?.zgodaNr??null;naStan(o.state,k)},()=>{})}
      const w=tura('state').catch(()=>null).finally(()=>{if(zgodaWDrodze===w)zgodaWDrodze=null})
      zgodaWDrodze=w;return w
    },
    // Usunięcie rozmowy unieważnia oczekującą turę jak cofnięcie zgody.
    usunRozmowe(){const k=konto;uniewaznij(k);return wyslij(k,'forget').then(o=>{if(k===konto)naStan(o.state,k);return o.answer})},
    // STOP: lokalne zatrzymanie i potwierdzenie serwera to dwie różne rzeczy. Brak potwierdzenia jest jawny i zostaje do wyrównania.
    // Kilka kliknięć STOP naraz to jedno żądanie: kolejne dostają wynik tego, które już leci.
    stop(){
      const k=konto
      uniewaznij(k)
      if(stopy.has(k))return stopy.get(k)
      const p=api.stopRaz(k).finally(()=>stopy.delete(k))
      stopy.set(k,p);return p
    },
    async stopRaz(k){
      try{const o=await wyslij(k,'stop');if(zaleglyStop===k)zaleglyStop=null;if(k===konto)naStan(o.state,k);return {...(o.answer??{}),potwierdzony:true}}
      catch{zaleglyStop=k;naLacze({stop:'niepotwierdzony',konto:k});return {text:'STOP lokalny: mikrofon i lektor wyłączone. Serwer nie potwierdził zatrzymania, bo nie ma z nim połączenia. Wyślę STOP ponownie, zanim ruszy cokolwiek innego.',potwierdzony:false}}
    }
  })
  return api
}
