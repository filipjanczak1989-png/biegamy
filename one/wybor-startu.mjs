// Wybór ze strony „Zacznij”: rola i cel. Zostaje w tej karcie przeglądarki, nie trafia na serwer i niczego nie nadaje.
// Podpowiada tylko następny krok. Rolę daje zaproszenie albo założenie organizacji, jak zawsze.
export const WYBORY={
  'zawodnik/start':{nazwa:'Zacząć biegać regularnie',cel:'Zdrowie i regularność'},
  'zawodnik/10km':{nazwa:'Przebiec 5 lub 10 km',cel:'Pierwszy start',dystans:'10 km'},
  'zawodnik/polmaraton':{nazwa:'Przebiec półmaraton',cel:'Dłuższy dystans',dystans:'półmaraton'},
  'zawodnik/maraton':{nazwa:'Przebiec maraton',cel:'Dłuższy dystans',dystans:'maraton'},
  'zawodnik/dla-siebie':{nazwa:'Biegać dla siebie',cel:'Zdrowie i regularność'},
  'trener/zespol':{nazwa:'Prowadzić zawodników',rodzaj:'trener'},
  'trener/dolaczam':{nazwa:'Dołączyć do klubu lub studia'},
  'studio/klub':{nazwa:'Prowadzić klub biegowy',rodzaj:'klub'},
  'studio/studio':{nazwa:'Prowadzić studio treningowe',rodzaj:'studio'},
  'powrot/konto':{nazwa:'Wrócić z kontem BiegaMy.run'}
}
const MIEJSCE='one-start'
export function zapamietajStart(hash){
  const w=new URLSearchParams(hash.slice(1)).get('start')
  if(w===null)return false
  try{if(Object.hasOwn(WYBORY,w))sessionStorage.setItem(MIEJSCE,w)}catch{}
  return true
}
export function wyborStartu(){
  let w=null
  try{w=sessionStorage.getItem(MIEJSCE)}catch{}
  return w&&Object.hasOwn(WYBORY,w)?{rola:w.split('/')[0],id:w,...WYBORY[w]}:null
}
