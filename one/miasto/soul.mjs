import {el,btn,wybor} from './pracownia.mjs'
import {kronika,powrot} from './kronika.mjs'
const poziomy=['Zaczynam','Biegam regularnie','Trenuję do startu','Wyczynowo']
const dyscypliny=['Bieganie','Rower','Siła','Mobilność']
const cele=['Pierwszy trening','Regularność','Start w zawodach','Wspólny cel']
export const ustawienia=a=>({poziom:a.poziom??0,sport:a.sport??[],cel:a.cel??0,jasny:a.jasny??document.querySelector('#ds-jasny').checked,cisza:a.cisza??false,lekki:a.lekki??false,ukryte:a.ukryte??[]})
function zastosuj(d){
 const h=document.documentElement
 h.classList.toggle('so-cicho',!!d.cisza)
 h.classList.toggle('so-lekko',!!d.lekki)
 const pole=document.querySelector('#ds-jasny')
 if(pole&&d.jasny!==undefined&&pole.checked!==d.jasny){pole.checked=d.jasny;pole.dispatchEvent(new Event('change',{bubbles:true}))}
}
function check(s,n,tak=false){
 const l=el(s,'label','','so-check'),i=el(l,'input');i.type='checkbox';i.checked=tak;l.append(n);return i
}
export async function wejscie({root,k,t,api,wykonaj,pokaz,sekcja,studioOs,lista,przycisk,akcje=null}){
 const sport=t==='zawodnik',trener=t==='trener'
 const port=q=>api('udzialUlica',q)
 let a=await port({op:'moje'})
 if(!root.isConnected)return
 zastosuj(a)
 const idz=n=>wykonaj(()=>sekcja(n))
 const droga=()=>trener?root.querySelector('main h1')?.scrollIntoView():sport?idz(['Dziennik treningów','Plan i wykonanie','Starty','Miasto Dobra'][a.cel||0]):wykonaj(studioOs)
 const pas=akcje?null:el(root,'div','','so-pas')
 if(pas)root.prepend(pas)
 const dodaj=(n,fn)=>{if(akcje)akcje.set(n,fn);else return btn(pas,n,fn)}
 // Nazwa wyłącznie z własnego, uprawnionego profilu. Bez zapisu między ekranami.
 if(akcje&&sport&&root.matches?.('[data-ekran="Dzisiaj"]')){
  const stan=await api('heritage',{typ:'stan'}).catch(e=>{
   if(['401','403','409'].includes(e.message))throw e
   return null
  })
  if(!root.isConnected)return
  const nazwa=stan?.osoby?.find(o=>o.id===stan.kto)?.nazwa||stan?.nazwaKonta
  if(nazwa&&!nazwa.includes('@'))root.dataset.pmImie=nazwa.trim().split(/\s+/)[0]
 }
 const scena=el(root,'div','','so-scena')
 pas?.before(scena)
 const ekran=(tytul)=>{
  scena.replaceChildren();const s=el(scena,'section','','so-karta')
  el(s,'small','BIEGAMY  /  ONE');el(s,'h2',tytul)
  btn(s,'Zamknij',()=>scena.replaceChildren())
  s.scrollIntoView({block:'start'});return s
 }
 function start(){
  const s=el(scena,'section','','so-karta so-start')
  const d=ustawienia(a),pierwotne={...d}
  let krok=0,styl='',zgoda=false
  const pomocnik=document.documentElement.hasAttribute('data-czeslaw')
  function rysuj(){
   s.replaceChildren()
   btn(s,'Pomiń',()=>{zastosuj(pierwotne);s.remove();api.pominieto=k.konto}).style.float='right'
   el(s,'small','BIEGAMY   /   '+(sport?'ZAWODNIK':trener?'TRENER':'STUDIO')+'   /   0'+(krok+1)+' — 03')
   const blad=el(s,'p');blad.setAttribute('role','status')
   if(!krok){
    if(!d.cisza&&pomocnik){
     const img=el(s,'img','','so-wieslaw');img.src='/media/czeslaw.webp';img.alt='Wiesław';img.style.clear='right'
    }
    el(s,'h2',trener?'Twój zespół':sport?'Twój pierwszy krok':'Twoje studio')
    el(s,'p',trener?'Zacznij od planu. Dane zawodnika zobaczysz w granicach udzielonych zgód.':sport?(pomocnik?'Wiesław pomoże Ci czytać plan i dziennik. ':'Plan i dziennik są w jednym miejscu. ')+'Ty wybierasz tempo.':'Zacznij od grafiku i sprawdź, co czeka dziś Twój klub.')
    if(sport){
     const p=wybor(s,'Mój poziom',poziomy,d.poziom)
     const opis=el(s,'p')
     p.onchange=()=>{d.poziom=p.selectedIndex;opis.textContent=d.poziom>1?'Po starcie możesz od razu przejść do analizy obciążeń.':'Zacznij od jednego wpisu. Może to być krótki trening.'}
     p.onchange()
     const g=el(s,'fieldset');el(g,'legend','Co trenujesz?')
     dyscypliny.forEach((v,i)=>{const c=check(g,v,d.sport.includes(i));c.onchange=()=>{d.sport=c.checked?[...d.sport,i]:d.sport.filter(x=>x!==i)}})
     const cel=wybor(s,'Na czym chcesz się skupić?',cele,d.cel)
     cel.onchange=()=>{d.cel=cel.selectedIndex}
    }
   }else if(krok===1){
    el(s,'h2','Po Twojemu')
    for(const [n,p] of [['Jasny motyw','jasny'],['Oszczędny ruch','lekki'],...(pomocnik?[['Wycisz podpowiedzi Wiesława','cisza']]:[])]){
     const c=check(s,n,d[p]);c.onchange=()=>{d[p]=c.checked;zastosuj(d)}
    }
    if(sport&&pomocnik){
     const w=wybor(s,'Styl Wiesława',['Bez zmian','przyjazny','swojski','analityk','minimalista','motywator'])
     w.value=styl||'Bez zmian';w.onchange=()=>{styl=w.selectedIndex?w.value:'';zgoda=false;rysuj()}
     if(styl){const c=check(s,'Chcę zapisać ten wybór w pamięci Wiesława.',zgoda);c.onchange=()=>{zgoda=c.checked}}
     el(s,'p','Humor i pamięć możesz zmienić w rozmowie z Wiesławem.')
    }
   }else{
    el(s,'h2','Ty decydujesz')
    el(s,'p','Zapis obejmuje ustawienia startu na tym koncie. Niczego nie opublikujemy.')
    if(sport){
     el(s,'p',poziomy[d.poziom]+' · '+cele[d.cel]+' · '+d.sport.map(i=>dyscypliny[i]).join(', '))
     el(s,'p','Do ulicy dołączasz osobno. Treningu nie przeliczamy na pieniądze. Zgody zdrowotne i dostęp trenera są niezależne.')
     el(s,'a','Sprawdź zgody na koncie').href='/genesis#zdrowie'
    }else el(s,'p','Uprawnienia do danych klientów i zawodników pozostają bez zmian.')
   }
   const nav=el(s,'div','','so-pas')
   if(krok)btn(nav,'Wstecz',()=>{krok--;rysuj()})
   if(krok<2)btn(nav,'Dalej',()=>{krok++;rysuj();s.scrollIntoView()}).className='so-akcja'
   else btn(nav,'Zapisz i zacznij',async e=>{
    e.currentTarget.disabled=true
    try{
     if(styl&&zgoda)await api('czeslawPamietaj',{rodzaj:'tryb',wartosc:styl})
     a=await port({op:'preferencje',wersja:a.wersja,d})
     if(!s.isConnected)return
     zastosuj(a);s.remove()
     if(sport&&a.poziom>1&&a.cel===0)idz('Forma i analiza')
     else if(sport&&a.sport[0]===2&&a.cel===0)idz('Siła')
     else droga()
    }catch{blad.textContent='Sprawdź ustawienia ponownie. Nie potwierdzono wszystkich zmian.';nav.lastElementChild.disabled=false}
   }).className='so-akcja'

  }
  rysuj()
 }
 dodaj('Mój start',async()=>{a=await port({op:'moje'});scena.replaceChildren();start();scena.scrollIntoView()})
 if(sport){
  const n=()=>({api,port,idz,ekran,ustawienia,lista,przycisk})
  if(document.documentElement.hasAttribute('data-identity')){
   const startIdentity=async()=>{const {otworz}=await import('./identity.mjs');await otworz({scena,pas,api,port,idz})}
   dodaj('Moja historia',startIdentity)?.classList.add('so-akcja')
  }
  dodaj('Po treningu',()=>wykonaj(()=>powrot(ekran('Po treningu'),n())))
  dodaj('Kronika',()=>wykonaj(()=>kronika(ekran('Moja kronika'),n())))
  if(pas)btn(pas,'Miasto Dobra',()=>idz('Miasto Dobra'))
  api.soul=n()
 }else if(trener)btn(pas,'Przejdź do planowania',droga)
 else btn(pas,'Otwórz Studio OS',droga)
 if(!akcje&&a.poziom===undefined&&api.pominieto!==k.konto)start()
}
