import {obraz} from '../miasto/medal.mjs'
// Jedna karta na identyfikator. Stan próby nie rozstrzyga decyzji Heritage.
export function rejestr({historia,zmiany,nieustalone},medale){
  const wpisy=new Map()
  function karta(id){
    if(!wpisy.has(id))wpisy.set(id,{id,nadania:[],zmiany:[]})
    return wpisy.get(id)
  }
  for(const w of historia)karta(w.id).nadania.push(w.dzien)
  for(const z of zmiany)karta(z.id).zmiany.push(z)
  for(const w of wpisy.values()){
    const okna=new Map(w.zmiany.map(z=>[JSON.stringify([z.zrodlo,z.data]),z.status]))
    w.stan=!w.nadania.length?'brak zapisu nadania':!okna.size?'starszy zapis bez metadanych':
      [...okna.values()].includes('przyznana')?'przyznana':'przyznana · po korekcie'
  }
  const znane=new Set(medale.map(m=>m.id))
  return {nieustalone,proby:[...wpisy.values()].map(w=>({...w,wspolna:znane.has(w.id)}))}
}

export function zgodne(a,b){
  const ids=new Map(a.map(w=>[w.id,w]))
  return ids.size===a.length&&a.length===b.length&&new Set(b.map(w=>w.id)).size===b.length&&
    b.every(w=>['od','koniec','km'].every(k=>ids.has(w.id)&&ids.get(w.id)[k]===w[k]))
}

export async function grupa(api){
  const stan=await api('seria')
  const tablica=await api('wpisyGrupy')
  return {stan,tablica}
}

export async function proba(api,zamknij=false){
  const w=await api(zamknij?'zamknijProbe':'probaAkcji')
  if(w.stan==='brak'&&!zamknij)return w
  if(w.zaliczono!==false||!(w.stan==='archiwum'||!zamknij&&w.stan==='ocena'))
    throw Error('Niespójna kwalifikacja World')
  return w
}

// Próby poza Betą czytają dni w zapisie RRRR-MM-DD, więc tam zostają bez zmian.
const slownie=d=>document.documentElement.hasAttribute('data-beta')?new Date(d+'T12:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):d
export async function mobilnosc({root,el,przycisk,api,dalej,dni}){
  const {stan,tablica}=await grupa(api)
  el(root,'h2','Mobilność grupy · '+(document.documentElement.hasAttribute('data-beta')?'tydzień od ':'')+slownie(stan.tydzien))
  el(root,'p','Widoczne wyłącznie w Twojej organizacji'+(document.documentElement.hasAttribute('data-beta')?'':' testowej')+'. Bez nazwisk i wyników sportowych.')
  for(const [dzien,n] of stan.serie.entries()){
    if(n!==16||tablica.some(w=>w.moja&&w.dzien===dzien))continue
    przycisk(root,'Udostępnij mobilność · '+dni[dzien],async()=>{
      await api('publikacja',{dzien,tydzien:stan.tydzien,wersja:stan.wersja})
      await dalej()
      return 'Wpis jest widoczny dla grupy.'
    },'glowny')
  }
  if(!tablica.length)el(root,'p','W tym tygodniu nikt jeszcze nie udostępnił serii.')
  for(const w of tablica){
    if(w.wycofany){
      el(root,'p',dni[w.dzien]+' · Wpis wycofany. Tylko Ty widzisz tę informację.')
      continue
    }
    el(root,'p',dni[w.dzien]+' · '+(w.moja?'Ty':'Osoba z grupy')+' · Mobilność · 16/16 ręcznie','uwaga')
    el(root,'small','Brawa · '+w.reakcje)
    if(w.wsparcie)el(root,'p',w.moja?'Wiadomość z grupy · Brawo za regularność! ('+w.wsparcie+')':'Wysłano wsparcie.')
    if(!w.moja&&!w.wsparcie){
      przycisk(root,w.mojaReakcja?'Wyślij „Brawo za regularność!”':'Biję brawo',async()=>{
        await api(w.mojaReakcja?'wsparcie':'reakcja',{nr:w.nr})
        await dalej()
        return w.mojaReakcja?'Wiadomość przekazana.':'Dodano brawa.'
      })
    }
    if(w.moja){
      el(root,'small','Po wycofaniu tej serii nie można udostępnić ponownie.')
      przycisk(root,'Wycofaj wpis · '+dni[w.dzien],async()=>{
        await api('wycofaj',{dzien:w.dzien,tydzien:stan.tydzien,wersja:stan.wersja})
        await dalej()
        return 'Grupa nie widzi już tego wpisu.'
      })
    }
  }
}

export async function dobro({root,el,przycisk,api,dalej,odznaki},d,okna){
  const info=await api('wyzwania')
  el(root,'h2','Dla Fabianka · cel '+info.celKm.toLocaleString('pl-PL')+' km')
  el(root,'p','Kamienie milowe co 1 000 km i na mecie. Wynik historyczny niedostępny.')
  if(okna&&!zgodne(okna,info.wyzwania))el(root,'p','Rozbieżne definicje wydarzeń. Widoczne dane One.','uwaga')
  el(root,'h2','Wyzwania kilometrowe')
  for(const w of info.wyzwania){
    const o=odznaki.find(x=>x.id===w.id)
    el(root,'p',(o?.name??'Wyzwanie')+' · '+w.km+' km · '+slownie(w.od)+' do '+slownie(w.koniec))
  }
  el(root,'p','Brak zatwierdzonego odczytu wydarzeń. Przyjmowanie kilometrów, deklaracje i przyznawanie odznak są wyłączone.','uwaga')
  const wynik=await proba(api)
  el(root,'h2','Próba kwalifikacji · World')
  if(wynik.stan==='brak')el(root,'p','Najpierw zakończ przejście w World. Gra i symulator nie zasilają zbiórki.')
  else{
    el(root,'p','Źródło: '+wynik.zrodlo+'. Wynik wirtualny nie kwalifikuje się. Bez zmian w akcji.')
    if(wynik.stan==='archiwum')el(root,'strong','Archiwum próby · bez naliczenia')
    else przycisk(root,'Zamknij próbę World',async()=>{
      await proba(api,true)
      await dalej()
      return 'Próba zakończona.'
    })
  }
  el(root,'h2','Cegiełki · wyzwanie dnia')
  el(root,'p',d.wyzwanie.opis+' · Podgląd zadania bez zapisu wyniku.')
  el(root,'h2','Warunki odznak akcji')
  const spis=el(root,'div','','galeria')
  for(const o of d.zasady){
    const karta=el(spis,'article')
    const img=el(karta,'img')
    img.alt=''
    img.src=obraz(o)
    const opis=el(karta,'div')
    el(opis,'b',o.name)
    el(opis,'p',o.desc)
  }
}

// Stabilny porządek z aktywnosci. Kursor nie zastępuje autoryzacji żądania.
export function wybor(biegi,wersja,po){
  const blad=kod=>{throw Object.assign(Error('Odśwież listę treningów'),{kod})}
  if(po!=null){
    if(typeof po!=='object'||Object.keys(po).length!==2||!Number.isSafeInteger(po.wersja)||
      !Number.isSafeInteger(po.od)||po.od<=0||po.od%10)blad(400)
    if(po.wersja!==wersja||po.od>=biegi.length)blad(409)
  }
  const koniec=biegi.length-(po?.od??0),start=Math.max(0,koniec-10)
  return {wersja,nastepna:start?{wersja,od:biegi.length-start}:null,
    biegi:biegi.slice(start,koniec).reverse().map(({id,metry,sekundy,zrodlo,utc})=>({id,metry,sekundy,zrodlo,utc}))}
}

export function czasStartu(ms){
  if(!Number.isSafeInteger(ms)||ms<1)throw RangeError('Nieprawidłowy czas')
  const dwa=x=>String(x).padStart(2,'0')
  return Math.floor(ms/3600000)+':'+dwa(Math.floor(ms/60000)%60)+':'+dwa(Math.floor(ms/1000)%60)+
    (ms%1000?','+String(ms%1000).padStart(3,'0'):'')
}

export function pasuje(w,stan,tekst){
  return (stan==='all'||w[stan]===true||w.stan===stan||stan==='wynik'&&w.wynikMs!=null)&&
    (w.data+' '+w.nazwa).normalize().toLocaleLowerCase('pl').includes(tekst.trim().normalize().toLocaleLowerCase('pl'))
}
