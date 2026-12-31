// Dwa urządzenia zmierzyły jeden bieg. Osoba widzi oba pomiary i wybiera, a podpowiedź mówi, dlaczego akurat ten (zasada pomiaru 1, Dyrektor, 31.12.2026).
const km=w=>(w.metry/1000).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:3})+' km',dwie=n=>String(n).padStart(2,'0')
const ile=t=>Math.floor(t/3600)+':'+dwie(Math.floor(t/60)%60)+':'+dwie(t%60)
const CZEMU={'pełniejszy':'obejmuje więcej biegu','źródło':'pochodzi z dokładniejszego źródła'}
// Zwraca listę odpowiedzi [co, napis, komunikat], podpowiadana jest pierwsza. podpowiedz null: wpisu z dziennika nie da się tu zamienić.
export function odpowiedzi(nowy,podpowiedz){
  const osobny=['osobny','To osobny trening','Dodano osobny wpis.']
  if(!podpowiedz)return {zdanie:'',lista:[['duplikat','To ten sam trening','Został jeden wpis.'],osobny]}
  const stary=['duplikat','Ten sam trening, zostaw '+km(podpowiedz)+' z dziennika','Został jeden wpis. Pomiar w dzienniku bez zmian.']
  const inny=['nowy','Ten sam trening, weź '+km(nowy)+' z nowego pomiaru','Został jeden wpis z nowym pomiarem. Poprzednie liczby są w historii wpisu.']
  const lista=podpowiedz.co==='nowy'?[inny,stary,osobny]:[stary,inny,osobny]
  return {zdanie:'W dzienniku: '+km(podpowiedz)+', '+ile(podpowiedz.czas)+'. Nowy pomiar: '+km(nowy)+', '+ile(nowy.czas)+'. '+
    (podpowiedz.powod?'Podpowiadamy '+(podpowiedz.co==='nowy'?'nowy':'ten z dziennika')+', bo '+CZEMU[podpowiedz.powod]+'. Wybierasz Ty.':'Oba są tak samo dobre. Wybierasz Ty.'),lista}
}
// Pytanie o bieg z innej pory musi powiedzieć, skąd się wzięło: zegar przestawiony o równe godziny.
export const roznicaZegara=w=>w.zegar?' · start różni się o około '+String(w.zegar).replace('.',',')+' godz., dystans i czas są zbliżone':''
export function pytanieOPomiar(miejsce,{nowy,podpowiedz,wybierz,el,przycisk}){
  const {zdanie,lista}=odpowiedzi(nowy,podpowiedz)
  if(zdanie)el(miejsce,'span',zdanie)
  const a=el(miejsce,'span','','akcje')
  lista.forEach(([co,napis,po],i)=>przycisk(a,napis,async()=>{await wybierz(co);return po},i?'drugi':''))
}

// Trening, który u zewnętrznego dostawcy zniknął, zmienił chwilę albo dane. Osoba widzi, co jest w dzienniku i co podaje źródło, i wybiera (Dyrektor, 31.12.2026).
const chwila=w=>w.utc===undefined?new Date(w.dzien+'T12:00Z').toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
  :new Date(w.utc).toLocaleString('pl-PL',{weekday:'short',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:w.strefa})+(w.strefa==='Europe/Warsaw'?'':' ('+w.strefa+')')
export const opisPomiaru=w=>[chwila(w),w.rodzaj,w.metry?km(w):'',w.czas?ile(w.czas):''].filter(Boolean).join(' · ')
const PRZYJMIJ='Przyjmij zmianę',PRZYJETO='Przyjęto zmianę. Poprzednie dane zostają w historii dziennika.'
const ROZNICE={
  'zniknęła u źródła':['Tego treningu nie ma już w intervals.icu.','Usuń też z dziennika','Usunięto z dziennika. Możesz go przywrócić.'],
  'aktywność zniknęła':['Tej aktywności nie ma już w intervals.icu.','Usuń też z dziennika','Usunięto z dziennika. Możesz ją przywrócić.'],
  'inny rodzaj':['W intervals.icu to już nie jest bieg.','Usuń z dziennika biegów','Usunięto z dziennika biegów. Możesz dodać ten trening jako inną aktywność.'],
  'teraz bieg':['W intervals.icu to teraz bieg i jako bieg jest już w dzienniku. Ta aktywność byłaby drugim wpisem.','Usuń tę aktywność','Usunięto aktywność. Bieg zostaje.'],
  'inny start':['W intervals.icu zmieniła się chwila startu.',PRZYJMIJ,PRZYJETO],
  'inne dane':['W intervals.icu ta aktywność ma teraz inne dane.',PRZYJMIJ,PRZYJETO],
  'poprawka człowieka':['Twoja poprawka różni się od zegarka i to ona obowiązuje.','Weź liczby z zegarka','Dziennik ma teraz liczby z zegarka. Twoja poprawka jest w historii wpisu.']}
export const zajete=kolizje=>'O tej porze masz już w dzienniku inny trening: '+kolizje.map(k=>opisPomiaru({dzien:k.dzien,metry:k.metry})).join(', ')+'. Dziennik bez zmian. Najpierw popraw albo usuń tamten wpis.'
export function roznicaZeZrodlem(miejsce,w,{wybierz,el,przycisk}){
  const [zdanie,napis,po]=ROZNICE[w.uwaga]
  el(miejsce,'strong',zdanie)
  el(miejsce,'span','W dzienniku: '+opisPomiaru(w.jest)+'.')
  if(w.zrodlo)el(miejsce,'span','W intervals.icu: '+opisPomiaru(w.zrodlo)+'.')
  const a=el(miejsce,'span','','akcje')
  przycisk(a,'Zostaw jak w dzienniku',async()=>{await wybierz('zostaw');return 'Dziennik bez zmian.'},'')
  przycisk(a,napis,async()=>{try{await wybierz('zrodlo')}catch(e){throw e.kolizje?Error(zajete(e.kolizje)):e}return po},[PRZYJMIJ,'Weź liczby z zegarka'].includes(napis)?'drugi':'grozny')
}
