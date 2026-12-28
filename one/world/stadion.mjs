import {bieg,domyslne,dystans,tryby,wyscig,programy,wskaznik} from './lekko.mjs'
import {linia,konkurencja,obwod,B,W} from './bieznia.mjs'
import {petlaKlatek,czasKlatki} from './gra.mjs'

const zegar=t=>t==null?'—':Math.floor(Math.round(t*100)/6000)+':'+(Math.round(t*100)%6000/100).toFixed(2).padStart(5,'0')
const tempo=t=>!t||!Number.isFinite(t)?'—':Math.floor(Math.round(t)/60)+':'+String(Math.round(t)%60).padStart(2,'0')
const m=t=>Number(t.toFixed(2)).toLocaleString('pl-PL')+' m'
const dyst=d=>d===0?'Cooper · 12 min':d===1609.344?'Mila':m(d)
const nazwa=c=>wyscig(c)?tryby[c.typ]+' · '+dyst(c.d):c.typ===1?programy[c.zestaw]:tryby[c.typ]
// Liczba przekroczonych międzyczasów bez kopiowania tablicy w każdej klatce.
export function miniete(a,t){
 let lo=0,hi=a.length
 while(lo<hi){
   const i=(lo+hi)>>>1
   if(a[i]<=t)lo=i+1
   else hi=i
 }
 return lo
}
export function obiegi(n){
 return n+(n===1?' pełny obieg':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?' pełne obiegi':' pełnych obiegów')
}
export function zawody({$,widok,fx,mow,cisza,wyslij,canvas,one,gra,odswiez,dostep,stan}){
 const pisz=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t}
 let sciezkaRekordu,wyciszenie
 let arch=stan()??{},g,ostatni,odlicz,etap,zapis,alarm,rekord,rywale,koncowka,komentarz,ostatniKadr
 const petla=petlaKlatek(klatka)
 const otwarte=()=>!$('athHUD').hidden
 const opcje=()=>gra().opcje
 const pole=(k,n,v,min,max)=>{
   const el=document.createElement(v?'select':'input'),l=document.createElement('label')
   el.id='at'+k
   if(v)v.forEach((s,i)=>el.add(new Option(s,Array.isArray(s)?s[0]:i)))
   else {el.type='number';el.min=min;el.max=max;el.step=1}
   el.value=domyslne[k]??0
   l.append(n,el);$(['typ','d','zestaw','kmh'].includes(k)?'athMain':'athFields').append(l)
   el.onchange=opis
   return el
 }
 pole('typ','Sesja',tryby)
 pole('tor','Tor',Array.from({length:8},(_,i)=>[i+1]))
 const konkur=pole('d','Dystans',dystans.map(n=>[n]))
 dystans.forEach((d,i)=>konkur.options[i].textContent=dyst(d))
 pole('zestaw','Jednostka',programy)
 pole('cieplo','Rozgrzewka · m',null,0,5000)
 pole('koniec','Schłodzenie · m',null,0,5000)
 pole('odp','Przerwa',['Trucht · m','Trucht · s','Marsz · s','Postój · s'])
 pole('przerwa','Długość przerwy',null,0,1200)
 pole('przyspiesz','Szybciej co odcinek · s/km',null,0,30)
 pole('tempo','Tempo · s/km',null,100,1200)
 pole('partner','Partner · s/km',null,100,1200)
 pole('lampa','Światła',['Wyłączone','Tempo','Czas 400 m','Czas zawodów','Według odcinka'])
 pole('cel','Cel · sekundy',null,1,86400)
 pole('klimat','Stadion',['Poranek','Klub','Wieczór','Mityng','Noc'])
 pole('trybHUD','Widok',['Pełny','Minimum'])
 pole('nap','Symulator',['Stała prędkość','Założenia odcinka']).value=1
 pole('kmh','Prędkość · km/h',null,1,36).value=15
 $('atkmh').oninput=()=>{$('atnap').value=0}
 const cfg=()=>Object.fromEntries(Object.keys(domyslne).map(k=>[k,+$('at'+k).value]))
 const pokaz=(k,tak)=>$('at'+k).parentNode.hidden=!tak
 function opis(){
   const c=cfg(),inter=c.typ===1
   pokaz('d',wyscig(c));pokaz('partner',c.typ===4||c.typ===6||c.typ===7)
   pokaz('zestaw',inter)
   for(const k of ['cieplo','koniec','odp','przerwa'])pokaz(k,inter&&c.zestaw!==10)
   pokaz('przyspiesz',inter);pokaz('cel',c.lampa===2||c.lampa===3)
   pokaz('nap',inter||c.typ===2)
   $('atkmh').parentNode.firstChild.textContent=(inter||c.typ===2)&&+$('atnap').value?'Ręczna zmiana · km/h':'Prędkość · km/h'
   $('athStart').disabled=c.typ===2&&!one().length
   pisz('athOpis',$('athStart').disabled?'Brak odcinków One na dziś.':nazwa(c)+' · '+tempo(c.tempo)+'/km · '+(wyscig(c)&&c.d?'start według konkurencji':'pełny obieg toru '+c.tor+' · '+m(obwod(c.tor))))
   klimat()
   if(!otwarte())odswiez()
 }
 function klimat(){
   const i=+$('atklimat').value
   $('pora').value=['wschod','dzien','wieczor','zlota','noc'][i]
   $('wariantA').value=['Spokojnie','Klub','Zawody','Mityng','Finał'][i]
   document.body.dataset.meteo=i===0?'mgla':'sucho'
   widok();gra().pora($('pora').value)
 }
 function historia(){
   const lista=$('athList')
   lista.replaceChildren()
   $('athResume').hidden=!arch.biegStadionu
   for(const z of arch.probyStadionu??[]){
     const row=document.createElement('details'),head=document.createElement('summary')
     head.textContent=nazwa(z.c)+' · tor '+z.c.tor+' · '+m(z.m)+' · '+zegar(z.t)
     const okrazenia=document.createElement('p')
     okrazenia.textContent='Pełne obiegi · '+z.kola.length+'　'+z.kola.map((t,i)=>zegar(t-(z.kola[i-1]??0))).join(' / ')
     row.append(head,okrazenia)
     for(const [i,[end,t]] of z.etapy.entries()){
       const [p,q]=z.etapy[i-1]??[0,0],el=document.createElement('p')
       el.textContent=(i+1)+' · '+m(end-p)+' · '+zegar(t-q)+' · Σ '+m(end)
       row.append(el)
     }
     const tekst=document.createElement('p')
     tekst.textContent='Międzyczasy co 100 m · '+z.splity.map((t,i)=>(i+1)*100+' m '+zegar(t)).join(' / ')
     row.append(tekst);lista.append(row)
   }
   if(!lista.childElementCount)lista.textContent='Brak ukończonych prób.'
 }
 window.addEventListener('message',e=>{
   if(parent===window||e.source!==parent||e.origin!==location.origin)return
   if(e.data?.typ==='atlas'&&!g){arch=e.data.stan;historia()}
   if(e.data?.typ==='planWorld'&&!$('athMenu').hidden)opis()
   if(e.data?.typ!=='zapisStadionu')return
   if(e.data.nr!==numer)return
   if(!$('athEnd').hidden){
     $('athOne').disabled=false
     pisz('athSave',e.data.blad?'Nie mam potwierdzenia. Sprawdź Atlas One.':e.data.biegStadionu?'Zapis wirtualny w Atlasie One. Możesz wznowić.':'Wynik wirtualny w Atlasie One. Próba zakończona.')
   }
   if(e.data.blad){pauza('One nie potwierdziło zapisu. Zaloguj się ponownie.');pisz('athOpis','Brak potwierdzenia zapisu One.');return}
   arch=e.data;historia()
   if(!otwarte())pisz('athOpis',$('athOpis').textContent.split(' • ')[0]+' • Zapisano w Atlasie One')
 })
 let numer=0
 $('athOne').onclick=()=>wyslij('powrotWorld',{})
 $('athSummary').onclick=()=>{
   const p=$('athDetail')
   p.hidden=!p.hidden
   pisz('athSummary',p.hidden?'Zobacz podsumowanie':'Zwiń podsumowanie')
 }
 function zapisz(){
   const z=structuredClone(g.s)
   z.sym=[+$('atnap').value,+$('atkmh').value]
   zapis=z.t
   if(parent!==window)wyslij('stadionWorld',{z,nr:++numer})
   else if(z.meta){arch.probyStadionu=[z,...(arch.probyStadionu??[])].slice(0,12);arch.biegStadionu=null}
   else arch.biegStadionu=z
 }
 $('ath').disabled=false
 $('ath').onclick=()=>{
   if(!dostep())return
   $('szlak').value='stadion';$('szlak').onchange()
   opcje().stadionMenu=true
   $('menu').hidden=true;$('athMenu').hidden=false
   $('athEnd').hidden=true;historia();opis()
 }
 $('athExit').onclick=()=>{opcje().stadionMenu=false;opcje().wynikAt=null;$('athMenu').hidden=true;$('menu').hidden=false;odswiez()}
 function start(z){
   if(!dostep()||otwarte())return
   if(z&&z.m>=40000-1e-8)return pisz('athOpis','Osiągnięto limit 40 km. Zacznij krótszą jednostkę.')
   if(z?.sym){$('atnap').value=z.sym[0];$('atkmh').value=z.sym[1]}
   for(const [k,v] of Object.entries(z?.c??{}))$('at'+k).value=v
   const c=cfg()
   if(c.lampa===3&&(!wyscig(c)||!c.d))return pisz('athOpis','Czas zawodów wymaga konkurencji na dystansie.')
   if([...$('athMenu').querySelectorAll('input')].some(e=>!e.value||!e.checkValidity()))return pisz('athOpis','Sprawdź zakresy pól liczbowych.')
   try{g=bieg(c,one(),z)}catch(e){pisz('athOpis',e.message);return}
   rekord=(arch.probyStadionu??[]).filter(r=>wyscig(c)&&wyscig(r.c)&&r.c.d===c.d&&r.c.tor===c.tor&&r.meta).sort((a,b)=>c.d?a.t-b.t:b.m-a.m)[0]
   if(c.typ===5&&!rekord){pisz('athOpis','Najpierw ukończ sprawdzian na tym torze i dystansie.');g=null;return}
   clearTimeout(wyciszenie)
   sciezkaRekordu=rekord&&c.d?konkurencja(c.d,c.tor):null
   $('athEnd').hidden=true
   $('athBar').replaceChildren();delete $('athBar').dataset.nr
   const ile=[0,0,0,0,1,0,5,7][c.typ]
   rywale=Array.from({length:ile},(_,j)=>{
     const i=(c.tor+j)%8+1
     return {f:wyscig(c)&&c.d?konkurencja(c.d,i):d=>linia(d,i),v:1000/c.partner*(j?1+(.5-j/7)*.23:1)}
   })
   $('athMenu').hidden=true;$('athHUD').hidden=false;$('ustawienia').hidden=true
   document.body.classList.add('gra','lekko')
   $('athHUD').classList.toggle('mini',+$('attrybHUD').value===1)
   $('athLeft').hidden=$('athRight').hidden=wyscig(c)
   $('athPause').textContent='Pauza'
   $('tekst').textContent=''
   klimat()
   ostatni=0;zapis=g.s.t;odlicz=3;etap=-1;alarm=false;koncowka=-1;komentarz=0;ostatniKadr=-1
   pisz('athCount','3')
   wyslij('krokWorld',{nr:-1})
   const cel=g.kroki[g.s.nr]?.tempo||((c.lampa===2||c.lampa===3)?1000/wskaznik(c):c.tempo)
   mow((z?'Wracamy na stadion. '+m(g.s.m)+'. ':'Witaj na stadionie. ')+nazwa(c)+'. Tempo '+tempo(cel)+' na kilometr.','witaj')
   rysuj(0);petla.start()
 }
 $('athStart').onclick=()=>start()
 $('athResume').onclick=()=>start(arch.biegStadionu)
 function pauza(t){
   if(!otwarte()||g.stoi())return
   g.pauza();petla.stop();fx.ciszej();cisza()
   $('athPause').textContent='Wznów';pisz('athCount',t||'Pauza')
   if(g.s.t>0&&!t?.startsWith('One'))zapisz()
 }
 $('athPause').onclick=()=>{
   if(!g.stoi())return pauza()
   if(!dostep())return
   g.wznow();ostatni=0;pisz('athCount',odlicz>0?String(Math.ceil(odlicz)):'');$('athPause').textContent='Pauza';petla.start()
 }
 function zakoncz(){
   const s=g.s
   petla.stop()
   if(!s.meta&&s.c.typ===0&&s.m>0)s.meta=true
   if(s.t>0)zapisz()
   const tekst=(s.meta?'Meta':'Przerwano')+' · '+m(s.m)+' · '+zegar(s.t)+' · '+obiegi(s.kola.length)+(rekord?' · poprzedni rekord '+(s.c.d?zegar(rekord.t):m(rekord.m)):'')
   if(s.meta){
     opcje().wynikAt={...opcje().at,wynik:true,nr:s.kola.length,czas:zegar(s.t)}
     wyciszenie=setTimeout(()=>{if(!document.body.classList.contains('gra'))fx.ciszej()},600)
   }else fx.ciszej()
   cisza()
   opcje().at=null;document.body.classList.remove('gra','lekko')
   $('athHUD').hidden=true;$('athMenu').hidden=false
   $('athMenu').scrollTop=0;historia()
   $('athEnd').hidden=false
   $('athDetail').hidden=true
   $('athOne').hidden=parent===window
   $('athOne').disabled=!!s.t
   pisz('athSummary','Zobacz podsumowanie')
   pisz('athDetail',nazwa(s.c)+' · '+tekst+' · '+s.etapy.length+' ukończonych odcinków')
   pisz('athSave',!s.t?'Bez zapisu.':parent===window?'Tylko w tym oknie. '+(s.meta?'Próba zakończona.':'Możesz wznowić.'):'Zapisuję wynik wirtualny…')
   pisz('athOpis',tekst+(parent!==window&&s.t?' • Czekam na zapis One':''))
   if(s.meta)mow('Brawo. '+m(s.m)+' w '+s.t.toFixed(1)+' sekund. '+obiegi(s.kola.length)+'.','brawo')
   g=null;odswiez()
 }
 $('athStop').onclick=zakoncz
 for(const [id,n] of [['athLeft',-1],['athRight',1]])$(id).onclick=()=>g.zmien(g.s.tor+n)
 for(const [id,n] of [['athMinus',-1],['athPlus',1]])$(id).onclick=()=>{
   $('atnap').value=0;$('atkmh').value=Math.min(36,Math.max(1,+$('atkmh').value+n))
 }
 window.addEventListener('keydown',e=>{
   if(!otwarte()||['INPUT','SELECT'].includes(e.target.tagName))return
   if(e.code==='KeyC'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){
     const k=$('kamera')
     k.selectedIndex=(k.selectedIndex+1)%k.length;widok()
     return
   }
   const id={ArrowLeft:'athLeft',ArrowRight:'athRight',ArrowUp:'athPlus',ArrowDown:'athMinus',Escape:'athStop',KeyP:'athPause'}[e.code]
   if(id){e.preventDefault();$(id).click()}
 })
 window.addEventListener('pagehide',()=>{pauza('Pauza');petla.stop()})
 window.addEventListener('blur',()=>pauza('Pauza'))
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauza('Pauza')})
 canvas.addEventListener('webglcontextlost',()=>pauza('Brak obrazu'))
 function klatka(t){
   if(!otwarte()||g.stoi())return
   const {baza,dt}=czasKlatki(t,performance.now(),ostatni)
   if(!ostatni){ostatni=baza;return}
   if(dt>.5)return pauza('Obraz zwolnił · pauza')
   if(dt<=0||!gra().gotowa())return
   ostatni=t
   if(odlicz>0){
     odlicz-=dt;pisz('athCount',odlicz>0?String(Math.ceil(odlicz)):'')
     if(odlicz<=0){fx.stadion('start');$('tekst').textContent='';cisza()}
     else if(Math.ceil(odlicz)!==Math.ceil(odlicz+dt))fx.stadion('odlicz')
     return
   }
   const s=g.s,c=s.c,k=g.kroki[s.nr],n=s.kola.length
   const v=k&&+$('atnap').value?1000/(k.tempo||c.tempo):+$('atkmh').value/3.6
   g.krok(dt,v,+$('atnap').value===1)
   if(g.stoi()){g.wznow();return pauza(s.m>=40000-1e-8?'Limit 40 km · Stop':'Sprawdź prędkość')}
   if((s.t-zapis>=10||s.kola.length>n||s.nr!==etap&&etap>=0)&&!s.meta)zapisz()
   if(s.kola.length>n){
     fx.stadion('pomiar')
     const czas=s.kola[n]-(s.kola[n-1]||0)
     const delta=Math.round(czas-(c.lampa===2?c.cel:400*c.tempo/1000))
     const porownaj=c.tor===1&&s.tor===1&&!g.kroki.length&&Math.abs(s.m-s.u)<.001&&(c.lampa===1||c.lampa===2)
     if(!s.meta)mow('Okrążenie '+(n+1)+' w '+czas.toFixed(1)+' sekund.'+
       (porownaj?(delta===0?' Zgodnie z planem.':' '+Math.abs(delta)+' s '+(delta<0?'szybciej.':'wolniej.')):''),'liczy')
   }
   if(!alarm&&wyscig(c)&&c.d>=400&&c.d-s.m<=400){
     alarm=true;fx.stadion('dzwon');mow('Ostatnie okrążenie.','macha')
   }
   if(etap!==s.nr){
     etap=s.nr
     if(c.typ===2)wyslij('krokWorld',{nr:s.nr})
     const b=g.kroki[s.nr]
     if(b){
       fx.stadion('odcinek')
       const ostatnie=b.nazwa.startsWith('Odcinek')&&!g.kroki.slice(s.nr+1).some(x=>x.nazwa.startsWith('Odcinek'))
       mow(ostatnie?'Ostatnie powtórzenie. '+b.m+' metrów.':b.nazwa+' '+(b.m?m(b.m):b.t+' sekund'),'liczy')
     }
   }
   if(k?.t&&k===g.kroki[s.nr]&&k.t+g.granica()[1]-s.t<=10&&koncowka!==etap){
     koncowka=etap;mow('Zostało '+Math.ceil(k.t+g.granica()[1]-s.t)+' sekund.','zegarek')
   }
   if(!s.meta&&s.t>komentarz+16&&s.v>0){
     komentarz=s.t
     const roznica=1000/s.v-(k?.tempo||((c.lampa===2||c.lampa===3)?1000/wskaznik(c,k):c.tempo))
     if(Math.abs(roznica)<3)mow('Trzymasz założone tempo.','brawo')
     else if(s.t<35&&roznica< -8)mow('Za szybki początek. Zwolnij o '+Math.round(-roznica)+' sekund na kilometr.','zegarek')
   }
   rysuj(dt)
   if(s.meta){fx.stadion('koniec');zakoncz()}
 }
 let obiegow=-1,najlepszy=null,ostatniBieg=null
 function rysuj(dt){
   const s=g.s,c=s.c,k=g.kroki[s.nr],p=g.pozycja(),n=s.kola.length
   const inni=[]
   for(const r of rywale){
     const m=s.t*r.v
     if(wyscig(c)&&c.d&&m>=c.d)continue
     const q=r.f(m)
     if(Math.hypot(q.x-p.x,q.z-p.z)<.62||inni.some(a=>Math.hypot(q.x-a.p.x,q.z-a.p.z)<.62))continue
     inni.push({p:q,v:r.v})
   }
   let miejsce=1
   for(const r of rywale)if(s.t*r.v>s.m+1e-7)miejsce++
   let duch=null
   if(rekord){
     const a=rekord.splity,j=miniete(a,s.t)
     const t=a[j-1]||0,mm=Math.min(rekord.m,100*j+((a[j]?100:rekord.m-100*j)*Math.max(0,s.t-t)/Math.max(.001,(a[j]||rekord.t)-t)))
     duch=c.d?sciezkaRekordu(mm):linia(mm,c.tor)
   }
   const sprint=wyscig(c)&&c.d===100,offset=wyscig(c)&&!sprint?(400-c.d%400)%400:0
   opcje().at={p,inni,duch,sprint,konkurencja:wyscig(c),lampa:c.lampa?offset+(wyscig(c)&&c.d?Math.min(c.d,s.lamp):s.lamp):null,czas:zegar(s.t),nr:n+1,etap:k?s.nr+1:0,nazwa:c.typ===7?'BIEGAMY OPEN':'BIEGAMY',split:zegar(s.splity.at(-1)),miejsce}
   const stan={...s,m:p.u,x:0,stan:'gra',tryb:'trening',skok:0,nisko:0}
   gra().rysuj({s:stan,stroj:$('stroj').value,ujecie:999},dt)
   fx.aktualizuj(stan,'stadion')
   if(ostatniKadr===Math.floor(s.t*10)&&!s.meta)return
   ostatniKadr=Math.floor(s.t*10)
   canvas.dataset.scena=JSON.stringify(gra().info())
   const last=s.kola.at(-1)||0,avg=s.m?1000*s.t/s.m:0
   if(ostatniBieg!==s||obiegow!==n){
     najlepszy=null
     for(let j=0;j<n;j++){
       const czas=s.kola[j]-(s.kola[j-1]||0)
       if(najlepszy===null||czas<najlepszy)najlepszy=czas
     }
     ostatniBieg=s;obiegow=n
   }
   const best=najlepszy
   pisz('athTag',nazwa(c)+'　 /　 OKR. '+(n+1))
   pisz('athM',m(s.m));pisz('athT',zegar(s.t));pisz('athP',tempo(1000/s.v)+'/km')
   pisz('athLap','Śr. '+tempo(avg)+'　Teraz '+zegar(s.t-last)+'　Poprz. '+zegar(n?last-(s.kola[n-2]||0):null)+'　Najl. '+zegar(best))
   pisz('athSpeed',(s.v*3.6).toFixed(1)+' km/h')
   const tor=wyscig(c)?c.tor:1+Math.floor((s.x+.30)/W)
   pisz('athLane',wyscig(c)&&(c.d>800||c.d===800&&s.m>=B)?'Open':'Tor '+tor+(tor===s.tor?'':'→'+s.tor))
   const po=g.kroki[s.nr+1],a=g.granica()
   const cel=k?.tempo||((c.lampa===2||c.lampa===3)?1000/wskaznik(c,k):c.tempo),delta=s.v?Math.round(1000/s.v-cel):0
   const odc=k?.nazwa.startsWith('Odcinek')
   let reszta=0
   if(odc)for(let j=s.nr+1;j<g.kroki.length;j++)if(g.kroki[j].nazwa.startsWith('Odcinek'))reszta++
   const roznica=rekord&&s.splity.length&&rekord.splity[s.splity.length-1]?s.splity.at(-1)-rekord.splity[s.splity.length-1]:null
   pisz('athStep',k?k.nazwa+' · '+(k.m?m(k.m)+' · zostało '+m(k.m+a[0]-s.m):Math.ceil(k.t+a[1]-s.t)+' s')+(odc?' · potem '+reszta+' powt.':''):wyscig(c)?(rywale.length?'Miejsce '+miejsce+'/8 · ':'')+(c.d?'Do mety '+m(c.d-s.m)+' · '+Math.ceil((c.d-s.m)/400)+' okr.':zegar(720-s.t))+' · Split '+zegar(s.splity.at(-1))+(roznica!==null?' · Δ PB '+roznica.toFixed(2)+' s':''):'Obieg '+zegar(s.t-last)+' · '+n+' ukończonych')
   pisz('athNext',(k?.nazwa==='Postój'?'Odpoczynek':'Cel '+tempo(cel)+' · '+(delta>0?'+':'')+delta+' s/km')+(po?'　→ '+po.nazwa+' '+(po.m?m(po.m):po.t+' s'):''))
   const bar=$('athBar')
   if(k&&bar.dataset.nr!==String(s.nr)){
     bar.dataset.nr=s.nr;bar.replaceChildren()
     for(const [i,b] of g.kroki.entries()){
       const el=document.createElement('i');el.className=(i===s.nr?'teraz':i<s.nr?'bylo':'')+(b.nazwa.startsWith('Odcinek')?' wysoki':'');bar.append(el)
     }
   }else if(!k&&bar.dataset.nr!==undefined){bar.replaceChildren();delete bar.dataset.nr}
 }
}
