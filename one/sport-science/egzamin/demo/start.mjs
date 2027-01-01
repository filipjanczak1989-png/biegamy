// Demonstrator: lewa strona to prawdziwy ekran One, prawa pokazuje, co policzyły narzędzia i co dostałby Wiesław. Wszystkie treningi są zmyślone.
import {PRZYKLADY,zbudujPrzyklad} from '../../przyklady-biegu.mjs'
import {calaAnaliza} from '../../calosc-biegu.mjs'
import {pakietBiegu} from '../../pakiet-biegu.mjs'
import {odpowiedzBiegu} from '../../odpowiedzi-biegu.mjs'
import {sprawdzOdpowiedz} from '../../walidator-biegu.mjs'
import {porownajZPrawda} from '../../przyklady-opis.mjs'
import {zapomnijPrzebiegi,panelBiegu} from '../../panel-biegu.mjs'
import {widokPrzebiegu} from '../../../widok-przebiegu.mjs'
const el=(p,t,v='',c='')=>{const n=document.createElement(t);n.textContent=v;if(c)n.className=c;p.append(n);return n}
const wykonaj=async a=>{const r=await a();if(typeof r==='string')stan.textContent=r},przycisk=(p,v,a,c='')=>{const b=el(p,'button',v,c);b.type='button';b.onclick=()=>wykonaj(a);return b}
przycisk.wykonaj=wykonaj
const lista=(p,n,o,v)=>{const s=el(el(p,'label',n),'select');for(const [i,t] of o)el(s,'option',t).value=i;if(v!==undefined)s.value=v;return s}
const tabela=(r,n,w)=>{const t=el(el(r,'div','','demo-przewin'),'table'),h=el(el(t,'thead'),'tr'),b=el(t,'tbody');for(const x of n)el(h,'th',x);for(const x of w){const tr=el(b,'tr');for(const y of x)el(tr,'td',y)}}
const root=document.getElementById('demo');root.replaceChildren()
const g=el(root,'header');el(g,'h1','Co sądzisz o tym biegu?');el(g,'p','Demonstrator Sports Brain. Dwadzieścia cztery zmyślone treningi, prawdziwe narzędzia. Działa bez internetu, bez Wiesława i bez modelu. Niczego nie zapisuje.')
const wybor=lista(g,'Wybierz trening',PRZYKLADY.map(x=>[x.id,x.nazwa]),location.hash.slice(1)||'09-6x1km'),bez=el(el(g,'label','Pokaż, jak to wygląda bez pliku z zegarka '),'input');bez.type='checkbox'
const stan=el(g,'p');stan.setAttribute('role','status')
const uklad=el(root,'div','','demo-uklad')
const jednostka=(x,w)=>{const l=x.wersjePlanu;if(!l.length)return [];const o=l.at(-1),h=l.map(v=>({wersja:v.wersja,czas:v.kiedy,decyzja:v.decyzja,data:v.data,typ:v.typ,metry:v.metry??null,...(v.sekundy?{minuty:v.sekundy/60}:{}),odcinki:v.odcinki??[],autor:v.autor})).reverse();return [{id:1,...h[0],historia:h,wykonanie:{dostawca:w.dostawca,id:w.id}}]}
function serwer(x){const w={...x.wpis,rewizja:x.wpis.wersja},wszystkie=[...x.dziennik.filter(y=>y.id!==w.id).map(y=>({...y,rewizja:y.wersja??1})),w].sort((a,b)=>b.utc-a.utc)
  return {w,api:async(typ,q={})=>{if(typ==='kontekst')return {org:'demo',konto:'demo',rola:'zawodnik'};if(typ==='tydzienPlanu')return {jednostki:jednostka(x,w)};if(typ==='treningi')return q.id?{wpisy:wszystkie.filter(y=>y.id===q.id)}:{wpisy:wszystkie.slice(q.od??0,(q.od??0)+200),...((q.od??0)+200<wszystkie.length?{dalej:(q.od??0)+200}:{})};throw Error('Demonstrator niczego nie zapisuje.')}}}
let nr=0
async function pokaz(){
  const moj=++nr
  uklad.replaceChildren();zapomnijPrzebiegi();stan.textContent='Liczę…';location.hash=wybor.value
  await new Promise(r=>setTimeout(r,20));if(moj!==nr)return
  const t0=performance.now(),x=zbudujPrzyklad(PRZYKLADY.find(y=>y.id===wybor.value)),{w,api}=serwer(x),t1=performance.now()
  const a=calaAnaliza({wpis:{...x.wpis},przebieg:bez.checked?null:x.przebieg,dziennik:x.dziennik,wersjePlanu:x.wersjePlanu}),t2=performance.now()
  const lewo=el(uklad,'section'),prawo=el(uklad,'section','','demo-zaplecze')
  el(lewo,'h2','Ekran One')
  if(bez.checked)panelBiegu(lewo,{el,przycisk,api},{wpis:w,otwarty:true})
  else await widokPrzebiegu(null,{root:lewo,el,przycisk,lista,api},{zapamietany:{bajty:x.bajty,nazwa:x.id+'.fit'},wpis:w})
  if(moj!==nr)return
  stan.textContent='Policzone na tym urządzeniu w '+Math.round(t2-t1)+' ms.'
  el(prawo,'h2','Co policzyły narzędzia')
  const pr=porownajZPrawda(x,a)
  if(pr.length&&!bez.checked){el(prawo,'h3','Oczekiwane i policzone');tabela(prawo,['Co','Włożono do biegu','Policzono','Zgodne'],pr.map(y=>[y.co,y.oczekiwane,y.policzone,y.zgodne?'tak':'nie']))}
  const p=pakietBiegu(a,{poziom:'standardowy',zgody:{model:true,sport:true,zdrowie:false,historia:true},pytanie:'Co sądzisz o tym biegu?'}),o=odpowiedzBiegu({...a,pytanie:'Co sądzisz o tym biegu?',zgody:{zdrowie:true}})
  const d=(n,f,otw=false)=>{const q=el(prawo,'details');q.open=otw;el(q,'summary',n);f(q)}
  d('Wszystkie liczby i ich pochodzenie · '+a.raport.fakty.length,q=>tabela(q,['Liczba','Wartość','Źródło','Sposób','Jakość'],[...a.raport.fakty,...(a.plan?.fakty??[]),...(a.historia?.fakty??[])].map(f=>[f.nazwa,f.wartosc===null?'brak: '+(f.powod??''):f.zapis,f.zrodlo,f.metoda,f.jakosc])))
  d('Wiarygodność i ograniczenia',q=>{for(const u of a.raport.jakosc.uwagi??[])el(q,'p',typeof u==='string'?u:u.zdanie??u.opis??JSON.stringify(u));if(!(a.raport.jakosc.uwagi??[]).length)el(q,'p','Nic nie budzi wątpliwości.')},true)
  d('Momenty na mapie i wykresie · '+a.raport.momenty.length,q=>tabela(q,['Moment','Od','Do','Mapa'],a.raport.momenty.map(m=>[m.opis,Math.round(m.odS)+' s',Math.round(m.doS)+' s',m.dzialania.mapa?'tak':'brak położenia'])))
  d('Co dostałby Wiesław, za zgodą, bez tętna · około '+p.rozmiar.tokeny+' tokenów',q=>{el(q,'p','Bez współrzędnych, bez trasy i bez pliku. To jest cały pakiet:');el(q,'pre',JSON.stringify(p.pakiet,null,1))})
  d('Próba oszustwa: czy strażnik liczb złapie błąd',q=>{const pole=Object.assign(el(el(q,'label','Zmień liczbę w odpowiedzi i sprawdź'),'textarea'),{rows:5,value:o.tresc}),w2=el(q,'p');przycisk(q,'Sprawdź',()=>{const s=sprawdzOdpowiedz(pole.value,o.fakty);w2.textContent=s.zgodne?'Każda liczba ma pokrycie w danych.':'Zatrzymane: '+s.bledy.map(b=>b.typ+' ('+b.zapis+')').join('; ')})})
}
wybor.onchange=bez.onchange=()=>pokaz();pokaz().catch(e=>{stan.textContent='Błąd: '+e.message})
