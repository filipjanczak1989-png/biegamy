// Jeden ciężki raport naraz na cały serwer (XXIX-01, propozycja Astry Cloud V). Raport grupy liczy się synchronicznie, więc dziesięć wysłanych razem
// zajmowało proces jednym ciągiem, a zgłoszenie bólu czekało za nimi półtorej sekundy. Między raportami oddajemy proces zwykłym poleceniom:
// zapisom, rozmowie, planowi. One nigdy nie stoją w tej kolejce, więc żadne nie może w niej utknąć ani zostać odrzucone.
//   ustepuje   tyle najwyżej raport czeka na zwykłe polecenia w toku. Potem rusza, żeby pod stałym ruchem trener też dostał wynik;
//   miejsc     więcej oczekujących serwer odmawia od razu (503), zamiast trzymać połączenia bez końca.
export const CIEZKIE=new Set(['zestawienieZespolu','panelTrenera','porannyBrief'])
export function kolejkaRaportow({ustepuje=250,miejsc=100,zegar=()=>performance.now()}={}){
  const czekaja=[]
  let zajete=false,zwykle=0
  const chwila=()=>new Promise(ok=>setTimeout(ok,0))
  async function nastepny(){
    if(zajete||!czekaja.length)return
    zajete=true
    // Dwa obroty pętli wystarczą, żeby przyjąć polecenia, które przyszły w trakcie poprzedniego raportu. Potem czekamy, aż się skończą.
    const od=zegar()
    await chwila();await chwila()
    while(zwykle>0&&zegar()-od<ustepuje)await chwila()
    let w=czekaja.shift()
    while(w?.porzucony())w=(w.wpusc(null),czekaja.shift())
    if(!w){zajete=false;return}
    let raz=false
    w.wpusc(()=>{if(raz)return;raz=true;zajete=false;void nastepny()})
  }
  return {
    // Zwraca funkcję zwalniającą miejsce albo null, gdy pytający już się rozłączył.
    wejdz(porzucony=()=>false){
      if(czekaja.length>=miejsc)throw Object.assign(Error('Raporty są zajęte. Spróbuj za chwilę.'),{kod:503})
      return new Promise(wpusc=>{czekaja.push({porzucony,wpusc});void nastepny()})
    },
    zwykle(){let raz=false;zwykle++;return ()=>{if(!raz){raz=true;zwykle--}}},
    stan:()=>({czekaja:czekaja.length,zajete,zwykle})
  }
}
