import {el,btn,wybor,km,plakat,ileTreningow,ileDni} from './pracownia.mjs'
import {formularzOceny} from '../odczucia.mjs'
const data=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'})
const dzien=b=>data.format(b.utc)
const biegi=s=>s.biegi.slice().sort((a,b)=>a.utc-b.utc)
const tytuly=['Po swojemu','Pierwszy bieg','Pierwsza piątka','Pierwsza dycha','Półmaraton','Maraton','Najdłuższy bieg','Cel tygodnia','Po przerwie','Ciężki trening','Przerwany trening','Powrót po chorobie','Cel poza zasięgiem','Wspólny wysiłek']
const reakcje=['Zapisane. Daj sobie chwilę na spokojny oddech.','Pierwszy wpis jest Twój. Następnym razem będziesz mieć do czego wrócić.','Piątka za Tobą! Zapamiętaj, jak się dziś biegło.','Pierwsze dziesięć. Jest co wspominać!','Półmaraton za Tobą. Zostaw sobie czas na odpoczynek.','Maraton za Tobą. Dziś niczego więcej nie musisz udowadniać.','To Twój najdłuższy bieg w tym dzienniku.','Masz już tygodniowy cel. Teraz możesz odpocząć.','Dobrze Cię znów widzieć. Bez odrabiania zaległości.','Dziś było ciężko. To też część Twojej historii.','Możesz skończyć wcześniej. Nie trzeba nadrabiać dystansu.','Daj sobie czas. W razie wątpliwości omów powrót ze specjalistą.','Cel może poczekać. Warto zapisać, co dziś było trudne.','Ten bieg zostawił ślad w mieście.']
export function scena(b,poprzednie,cel,wklad){
 if(!poprzednie.length)return 1
 const max=poprzednie.reduce((m,b)=>Math.max(m,b.metry),0)
 if(b.utc-poprzednie.at(-1).utc>=14*86400000)return 8
 for(const [m,i] of [[42195,5],[21097,4],[10000,3],[5000,2]])if(b.metry>=m&&max<m)return i
 return b.metry>max?6:cel?7:wklad?13:0
}
export function wspomnienia(s,powiaz=()=>{}){
 const lista=biegi(s),w=[],miesiace=new Map(),lata=new Map()
 function dodaj(id,n,b){if(b){powiaz(id,b);w.push({id,n,v:km(b.metry),k:dzien(b)})}}
 dodaj('pierwszy','Pierwszy zapisany bieg',lista[0])
 dodaj('piatka','Pierwsze 5 km',lista.find(b=>b.metry>=5000))
 dodaj('polowa','Pierwszy półmaraton',lista.find(b=>b.metry>=21097))
 dodaj('najdluzszy','Najdłuższy bieg',lista.find(b=>b.metry===s.maksimum))
 dodaj('powrot','Pierwszy bieg po co najmniej 14 dniach',lista.find((b,i)=>i&&b.utc-lista[i-1].utc>=14*86400000))
 for(const b of lista)for(const [mapa,id] of [[lata,dzien(b).slice(0,4)],[miesiace,dzien(b).slice(0,7)]]){
  if(!mapa.has(id))mapa.set(id,{dni:new Set(),m:0,n:0})
  const a=mapa.get(id);a.dni.add(dzien(b));a.m+=b.metry;a.n++
 }
 const top=[...miesiace].sort((a,b)=>b[1].dni.size-a[1].dni.size)[0]
 if(top)w.push({id:'regularny',n:'Najwięcej dni z biegiem',k:top[0],v:ileDni(top[1].dni.size)})
 for(const mapa of [lata,miesiace])for(const [id,a] of [...mapa].reverse())w.push({id,n:id.length===4?'Rok '+id:'Miesiąc '+id,k:ileTreningow(a.n)+' · '+ileDni(a.dni.size),v:km(a.m)})
 return w
}
export async function kronika(s,{api,port,ustawienia,idz}){
 const sport=await api('heritage',{typ:'sport'}),plan=await port({op:'plan'})
 let a=await port({op:'moje'})
 if(!s.isConnected)return
 const pochodzenie=new Map(),wpisy=wspomnienia(sport,(id,b)=>pochodzenie.set(id,b))
 const moje=plan.ulice.filter(x=>x.moj)
 if(moje.length)wpisy.push({id:'ulica',n:'Moje ulice',v:moje.map(x=>x.d.nazwa).join(', '),k:'Aktualne uczestnictwo'})
 const wspolny=moje.filter(x=>x.wklad>0&&x.metry>=x.d.celM).sort((a,b)=>a.etapy.at(-1)?.kiedy-b.etapy.at(-1)?.kiedy)[0]
 if(wspolny)wpisy.push({id:'wspolny',n:'Pierwszy odnotowany wspólny cel',v:wspolny.d.nazwa,k:'Wśród bieżących zapisów z wkładem'})
 el(s,'p','Tylko dla Ciebie · według dostępnych biegów One. Remisy rozstrzyga wcześniejszy wpis. Ukrycie karty nie usuwa treningu.')
 if(!wpisy.length){el(s,'p','Tu pojawią się biegi z dziennika. Wyniki zawodów znajdziesz w historii startów.');btn(s,'Otwórz dziennik',()=>idz('Dziennik treningów'));return}
 const filtr=wybor(s,'Pokaż',['Chwile','Miesiące','Lata','Ukryte'])
 const lista=el(s,'div','','so-lista')
 const stan=el(s,'p');stan.setAttribute('role','status')
 function rysuj(){
  lista.replaceChildren()
  const grupy=new Map()
  for(const w of wpisy){
   const ukryty=a.ukryte?.includes(w.id)
   if(filtr.selectedIndex!==(ukryty?3:/^20\d\d-/.test(w.id)?1:/^20\d\d$/.test(w.id)?2:0))continue
   const b=pochodzenie.get(w.id)
   let grupa=b&&grupy.get(b)
   if(!grupa){
    grupa=el(lista,'article')
    if(b)grupy.set(b,grupa)
    el(grupa,'small',ukryty?'UKRYTE':w.k)
    if(!ukryty)el(grupa,'strong',w.v,'so-wynik')
   }
   const c=el(grupa,'div','','rc6-moment')
   el(c,'h3',w.n)
   btn(c,ukryty?'Przywróć':'Ukryj',async()=>{
    const d=ustawienia(a)
    d.ukryte=ukryty?d.ukryte.filter(i=>i!==w.id):[...d.ukryte,w.id]
    try{a=await port({op:'preferencje',wersja:a.wersja,d});rysuj()}
    catch{stan.textContent='Otwórz kronikę ponownie, żeby sprawdzić zmiany.'}
   })
   if(!ukryty)plakat(c,w.id==='ulica'||w.id==='wspolny'?3:1,[['Wspomnienie',w.n],['Wynik',w.v],['Opis',w.k]])
  }
  if(!lista.children.length)el(lista,'p','Nie ma tu jeszcze wpisów.')
 }
 filtr.onchange=rysuj;rysuj()
}
export async function powrot(s,{api,port,idz,lista,przycisk},id=null){
 const sport=await api('heritage',{typ:'sport'}),wszystkie=biegi(sport)
 const b=id?wszystkie.find(x=>x.id===id):wszystkie.at(-1)
 if(!b){btn(s,'Zapisz trening',()=>idz('Dziennik treningów'));return}
 const poprzednie=wszystkie.slice(0,wszystkie.indexOf(b)),pop=poprzednie.at(-1)
 const plan=await port({op:'plan'})
 const u=plan.ulice.find(x=>x.wpisy?.some(z=>z.id===b.id&&z.metry>0))
 const we= u?.wpisy.find(z=>z.id===b.id)
 const sposob=document.documentElement.hasAttribute('data-czeslaw')?await api('czeslawPamiec',{}).then(x=>x.sposob).catch(()=>null):null
 if(!s.isConnected)return
 const t=sport.cele.find(c=>c.okres==='tydzien')
 const cel=t&&sport.celOne>0&&t.metry>=sport.celOne
 const i=scena(b,poprzednie,cel,we)
 const tytul=el(s,'h3',tytuly[i])
 el(s,'small',dzien(b)+'  /  BIEG')
 el(s,'div',km(b.metry),'so-wynik')
 if(b.sekundy)el(s,'p',Math.floor(b.sekundy/60)+' min '+b.sekundy%60+' s')
 if(t&&sport.celOne>0)el(s,'p','Bieżący tydzień · '+km(t.metry)+' z '+km(sport.celOne))
 const reakcja=el(s,'p')
 const wariant=wybor(s,'Jak zapamiętasz ten bieg?',['Bez zmian',...tytuly.slice(9,13)])
 const porownanie=el(s,'p')
 function pokaz(){
  const n=wariant.selectedIndex?8+wariant.selectedIndex:i
  tytul.textContent=tytuly[n]
  reakcja.textContent=sposob&&!plan.moje.cisza?'Wiesław · '+reakcje[n]+(sposob.zarty&&!sposob.krotko&&[2,3,6].includes(n)?' Gwizdek odkładam. Dziś biję brawo.':''):''
  porownanie.textContent=pop&&!wariant.selectedIndex?'Poprzedni bieg · '+km(pop.metry)+' ('+(b.metry>=pop.metry?'+':'−')+km(Math.abs(b.metry-pop.metry))+')':''
 }
 wariant.onchange=pokaz;pokaz()
 el(s,'p','Wybór kontekstu zostaje tylko na tym ekranie.')
 if(we)el(s,'strong',u.d.nazwa+' · z tego biegu '+km(we.metry))
 const akcje=el(s,'div','','so-pas')
 btn(akcje,'Analiza',()=>idz('Forma i analiza'))
 btn(akcje,'Osiągnięcia',()=>idz('Odznaki'))
 if(s.closest('main.pf'))btn(akcje,'Miasto Dobra',()=>idz('Miasto Dobra'))
 btn(akcje,'Wpis w dzienniku',()=>idz('Dziennik treningów'))
 await ocenaPoBiegu(s,{api,idz,lista,przycisk},b)
 plakat(s,4,[['Dystans',km(b.metry)],['Dzień',dzien(b)],...(we?[['Wkład',km(we.metry)]]:[])])
}

export async function ocenaPoBiegu(s,{api,idz,lista,przycisk},b,wpis=null){
 const ocena=el(s,'div')
 async function odczyt(){
  const r=await api('treningi',wpis??{})
  const znalezione=r.wpisy.filter(w=>w.utc===b.utc&&w.metry===b.metry&&(!wpis||w.id===wpis.id&&w.dostawca===wpis.dostawca))
  const w=znalezione[0]
  if(znalezione.length!==1||!w||!s.isConnected)return
  ocena.replaceChildren()
  formularzOceny(ocena,{ocena:w.ocena,mozna:w.mozna,zgoda:r.zdrowie?.odczucia,wglad:r.wgladTrenera,trening:true},{el,lista,przycisk,
   api:(_,q)=>api('ocenaTreningu',{dostawca:w.dostawca,id:w.id,feel:q.feel,comment:q.comment,wersja:q.wersja,dlaTrenera:q.dlaTrenera})},odczyt)
 }
 await odczyt().catch(()=>{})
 if(!ocena.children.length)btn(ocena,'Zapisz samopoczucie w dzienniku',()=>idz('Dziennik treningów'))
 return ocena
}
