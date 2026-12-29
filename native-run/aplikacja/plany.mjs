// Rodzaje treningu na ekranie startu. Plan w kształcie native-run-v1. Zakres tempa to 3:56/km z tolerancją 3 %, taką jak w One.
const powtorz=(n,co,przerwa)=>Array.from({length:n},(_,i)=>i<n-1?[co,przerwa]:[co]).flat()
export const TRENINGI=Object.freeze([
  {nazwa:'Spacer',skrot:'Spacer',opis:'Bez celu. Telefon w kieszeni.',plan:null},
  {nazwa:'Bieg swobodny',skrot:'Bieg swobodny',opis:'Bez celu dystansowego.',plan:null},
  {nazwa:'Interwały',skrot:'6 × 800 m',opis:'Po 3:49–4:03/km, przerwy 400 m truchtu. Razem 9,8 km.',plan:{id:'lab-6x800',wersja:1,odcinki:[
    {rodzaj:'rozgrzewka',metry:2000},...powtorz(6,{rodzaj:'praca',metry:800,tempo:[229,243]},{rodzaj:'przerwa',metry:400}),{rodzaj:'schlodzenie',metry:1000}]}},
  {nazwa:'Marszobieg',skrot:'Marszobieg',opis:'8 × 3 min biegu, 2 min marszu pomiędzy.',plan:{id:'lab-marszobieg',wersja:1,odcinki:powtorz(8,{rodzaj:'bieg',sekundy:180},{rodzaj:'przerwa',sekundy:120})}},
])
