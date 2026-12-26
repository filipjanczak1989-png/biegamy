// Trening siłowy na ekranie: Smart Mirror, tablet przy maszynie i telefon zawodnika rysują to samo i wysyłają te same czynności.
// Przyciski powstają od nowa tylko przy zmianie etapu. Zegar, licznik i zdanie Wiesława zmieniają się w miejscu, więc nic nie ucieka spod palca.
import {zegar} from './wspolny.mjs'
import {postac,ruch,tryb,ustawTryb,TRYBY} from './postac.mjs'

const kg=n=>n.toLocaleString('pl-PL')+' kg'
export const cel=c=>[c.sekundy?c.sekundy+' s':c.powt+' powt.',c.kg===null?null:kg(c.kg),c.rir===null?null:'zapas '+c.rir+' (RPE '+c.rpe+')'].filter(Boolean).join(' · ')
export const seriaPl=([p,k,s,r])=>(s?s+' s':p+' powt.')+(k?' × '+kg(k):'')+(r===null||r===undefined?'':' · zapas '+r)
const UKLAD={serie:'',superseria:' · superseria',obwod:' · obwód'}
export function silaNaEkranie({el,guzik,krok,wieslaw=true}){
  const w=wieslaw?postac({rozmiar:300}):null,rama=document.createElement('section');rama.className='studio-lustro'
  let klucz='',odebrano=0,ostatni=null,wpis=null,czesci={}
  const przelicz=()=>{
    const s=ostatni,ms=performance.now()-odebrano;if(!s||!rama.isConnected)return
    if(czesci.zegar)czesci.zegar.textContent=s.etap==='odliczanie'?String(Math.max(1,Math.ceil((s.zostaloMs-ms)/1000))):s.zostaloMs===null?zegar((s.trwaMs+ms)/1000):zegar(Math.ceil(Math.max(0,s.zostaloMs-ms)/1000))
    if(czesci.licznik&&czesci.licznik.textContent!==String(s.licznik??0))czesci.licznik.textContent=String(s.licznik??0)
    if(czesci.uwaga){const t=s.pewnosc===null?'Powtórzenia możesz dopisać plusem.':s.niepewny?'Licznik nie jest pewny. Policz też samodzielnie.':s.pewnosc===100?'Liczba wpisana ręcznie.':'Licznik lustra, pewność '+s.pewnosc+'%.';if(czesci.uwaga.textContent!==t)czesci.uwaga.textContent=t}
  }
  const licznik=(p,nazwa,v,skok,min,max,zmiana)=>{
    const d=el(p,'div','','studio-skok'),t=el(d,'span',nazwa),r=el(d,'div'),pisz=()=>{o.textContent=v===null?'bez':v.toLocaleString('pl-PL');zmiana(v)}
    guzik(r,'−',()=>{v=v===null||v-skok<min?(min===null?null:min):v-skok;pisz()}).setAttribute('aria-label','Mniej: '+nazwa)
    const o=el(r,'strong');o.setAttribute('aria-live','polite')
    guzik(r,'+',()=>{v=v===null?skok:Math.min(max,v+skok);pisz()}).setAttribute('aria-label','Więcej: '+nazwa)
    pisz();return t
  }
  const ETAP={
    wybor(p,s){
      el(p,'h1','Co dziś ćwiczymy?');const l=el(p,'div','','studio-wybor-planu')
      for(const x of s.plany){const b=guzik(l,x.nazwa,()=>krok({co:'wybierz',plan:x.id}));el(b,'span','około '+x.minuty+' min')}
    },
    prezentacja(p,s){
      tytul(p,s);p.append(ruch(s.cwiczenie.wzorzec));el(p,'small','Rysunek pokazuje ruch w uproszczeniu.')
      if(!w){el(p,'p',s.cwiczenie.opis);el(p,'p',s.cwiczenie.uwaga)}
      const g=guziki(p);guzik(g,'Zaczynam serię',()=>krok({co:'gotowe'}),'glowny');guzik(g,'Pomiń serię',()=>krok({co:'pomin'}))
      inne(p,s)
    },
    odliczanie(p,s){el(p,'span',s.cwiczenie.nazwa,'studio-nad');czesci.zegar=el(p,'strong','','studio-wielki');guzik(guziki(p),'Jeszcze nie',()=>krok({co:'stoj'}))},
    seria(p,s){
      tytul(p,s)
      if(s.cel.sekundy)czesci.zegar=el(p,'strong','','studio-wielki')
      else{czesci.licznik=el(p,'strong','','studio-wielki');czesci.uwaga=el(p,'p','','studio-dopisek')}
      const g=guziki(p);guzik(g,'Koniec serii',()=>krok({co:'koniecSerii'}),'glowny');if(!s.cel.sekundy)guzik(g,'+1',()=>krok({co:'popraw',powt:Math.min(200,(ostatni.licznik??0)+1)}))
    },
    zapis(p,s){
      tytul(p,s)
      wpis={powt:s.licznik||s.cel.powt,sekundy:s.czas??s.cel.sekundy,kg:s.cel.kg,rir:null}
      const g=el(p,'div','','studio-skoki')
      if(s.cel.sekundy)licznik(g,'Sekundy',wpis.sekundy,5,1,3600,v=>wpis.sekundy=v);else licznik(g,'Powtórzenia',wpis.powt,1,0,200,v=>wpis.powt=v)
      licznik(g,'Ciężar, kg',wpis.kg,2.5,null,600,v=>wpis.kg=v!==null&&v<0?null:v)
      const r=el(p,'fieldset','','studio-zapas');el(r,'legend','Ile powtórzeń zostało w zapasie?')
      for(const n of [0,1,2,3,4,5]){const b=guzik(r,n===5?'5 i więcej':String(n),()=>{wpis.rir=wpis.rir===n?null:n;for(const x of r.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b&&wpis.rir===n))});b.setAttribute('aria-pressed','false')}
      guzik(guziki(p),'Zapisz serię',()=>krok({co:'zapisz',...(s.cel.sekundy?{sekundy:wpis.sekundy}:{powt:wpis.powt}),kg:wpis.kg,...(wpis.rir===null?{}:{rir:wpis.rir})}),'glowny')
    },
    przerwa(p,s){
      el(p,'span','Przerwa','studio-nad');czesci.zegar=el(p,'strong','','studio-wielki');el(p,'p','Potem: '+s.cwiczenie.nazwa+' · '+cel(s.cel))
      const g=guziki(p);guzik(g,'Dalej',()=>krok({co:'dalej'}),'glowny');guzik(g,'Jeszcze 15 sekund',()=>krok({co:'dluzej'}));inne(p,s)
    },
    pauza(p){el(p,'h1','Pauza');guzik(guziki(p),'Wracam do treningu',()=>krok({co:'wznow'}),'glowny')},
    podsumowanie(p,s){
      const x=s.podsumowanie;el(p,'h1',x.serii?x.przerwana?'Zapisane':'Cały trening za Tobą':'Bez zapisanych serii')
      if(x.serii){const m=el(p,'div','','studio-suma');for(const [v,n] of [[x.serii+' z '+x.zPlanu,'serie'],[x.powtorzen,'powtórzenia'],[x.kg?kg(x.kg):null,'przeniesione razem'],[x.minut+' min','czas']])if(v){const d=el(m,'div');el(d,'strong',String(v));el(d,'span',n)}}
      if(s.gosc)el(p,'p','Ćwiczysz bez konta, więc nic po tym treningu nie zostaje.')
      guzik(guziki(p),'Zamknij',()=>krok({co:'potwierdz'}),'glowny')
    },
    koniec(p){el(p,'h1','Do zobaczenia!')}
  }
  const guziki=p=>el(p,'div','','studio-guziki')
  function tytul(p,s){el(p,'span','Seria '+s.seria+' z '+s.serii+' · runda '+s.runda+' z '+s.rund+(UKLAD[s.uklad]??''),'studio-nad');el(p,'h1',s.cwiczenie.nazwa);el(p,'p',cel(s.cel)+(s.cwiczenie.zamiast?' · zamiast: '+s.cwiczenie.zamiast:''),'studio-cel')}
  function inne(p,s){
    const d=el(p,'details','','studio-rozwin');el(d,'summary','Zamień albo pomiń ćwiczenie')
    for(const n of s.zamienniki??[])guzik(d,'Zamiast tego: '+n,()=>krok({co:'zamien',nazwa:n}))
    if(!s.zamienniki?.length)el(d,'p','Nic podobnego nie jest teraz wolne.')
    guzik(d,'Pomiń całe ćwiczenie',()=>krok({co:'pominCwiczenie'}))
  }
  const zegarek=setInterval(()=>{if(!rama.isConnected&&ostatni&&performance.now()-odebrano>60000)clearInterval(zegarek);przelicz()},250)
  return {el:rama,rysuj(s,mowi){
    ostatni=s;odebrano=performance.now()
    const k=[s.etap,s.seria,s.cwiczenie?.nazwa,s.plany?.length,(s.zamienniki??[]).join(),tryb()].join('|')
    if(k!==klucz){
      klucz=k;czesci={};rama.replaceChildren();rama.dataset.etap=s.etap
      const p=el(rama,'div','','studio-scena'),pas=el(rama,'progress','','studio-postep');pas.max=Math.max(1,s.serii);pas.value=s.etap==='podsumowanie'?s.podsumowanie.serii:s.seria-1;pas.setAttribute('aria-label','Postęp treningu')
      ETAP[s.etap](p,s)
      if(w)rama.append(w.el)
      const stopka=el(rama,'footer')
      if(!['wybor','pauza','podsumowanie','koniec'].includes(s.etap))guzik(stopka,'Pauza',()=>krok({co:'pauza'}))
      if(!['podsumowanie','koniec'].includes(s.etap))guzik(stopka,'Zakończ trening',()=>krok({co:'zakoncz'}))
      if(w){const t=TRYBY[(TRYBY.findIndex(([x])=>x===tryb())+1)%TRYBY.length];guzik(stopka,'Wiesław: '+t[1].toLowerCase(),()=>{ustawTryb(t[0]);this.rysuj(ostatni,mowi)})}
    }
    w?.mow(mowi??null);przelicz()
  }}
}
