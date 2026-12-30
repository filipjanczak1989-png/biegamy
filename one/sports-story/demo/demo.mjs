// Demonstrator „Moja historia biegania”: karty sportowe, analiza z wyróżnionymi momentami, prezentacje dla Wiesława i Replay.
// Wszystkie dane są zmyślone. Nic stąd nie wychodzi: plik karty powstaje w przeglądarce i trafia tylko tam, gdzie wskaże użytkownik.
import {el,wykres,KOLORY} from '../../signature.mjs'
import {los} from '../../swiat-przebieg.mjs'
import * as silnik from '../../../native-run/wzorzec/silnik.mjs'
import {analiza,porownaj} from '../../mapy/analiza.mjs'
import {mapaTrasy} from '../../mapy/mapa.mjs'
import {sterowaniePodkladem,zgodaUlotna,objasnienie} from '../../mapy/podklad.mjs'
import {nowaStrefa,ukryj} from '../../mapy/prywatnosc.mjs'
import {scena,prezentacja} from '../../mapy/kontrakty.mjs'
import {SCENARIUSZE,zbuduj as scenariusz} from '../../mapy/scenariusze.mjs'
import {MIEJSCA,przenies} from '../../mapy/trasy-probne.mjs'
import {FORMATY,MOTYWY,AKCENTY,KROJE,UKLADY,RODZAJE,POLA,modelKarty,rysujKarte,doPng,dostepnePola,domyslnePola,plikKarty,mozeUdostepnic,udostepnij,zegar} from '../karty.mjs'
import {zTreningu} from '../dane.mjs'
import {momenty} from '../momenty.mjs'
import {PREZENTACJE,zbuduj,pokaz} from '../prezentacje.mjs'
import {replay} from '../replay.mjs'
import {ramkaTrasy,podkladKarty} from '../karta-mapa.mjs'
import * as probne from '../dane-probne.mjs'

const adres=new URLSearchParams(location.search),korzen=document.getElementById('demo'),ile=(x,n=0)=>x.toLocaleString('pl-PL',{minimumFractionDigits:n,maximumFractionDigits:n})
const BIBLIOTEKA={skrypt:'/mapy/biblioteka/maplibre-gl.js',robotnik:'/mapy/biblioteka/maplibre-gl-worker.js',arkusz:'/mapy/biblioteka/maplibre-gl.css'},DOSTAWCA='/mapy/podklad/openfreemap.json'
const stan={zakladka:adres.get('z')??'karty',id:adres.get('s')??'spokojny-10km',miejsce:adres.get('miejsce'),rodzaj:adres.get('rodzaj')??'mapa',format:adres.get('format')??'4:5',motyw:adres.get('motyw')??'ciemny',akcent:adres.get('akcent')??'pomarancz',kroj:adres.get('kroj')??'stride',uklad:adres.get('uklad')??'gora',
  pola:null,opis:adres.get('opis')??'',zdjecie:null,zTetnem:false,podklad:false,mapaKarty:null,prez:adres.get('prez')??'tydzien',telefon:adres.has('telefon'),drugi:adres.get('drugi')??'polmaraton'}
const pamiec=new Map
await document.fonts.load('800 40px Stride').catch(()=>{})
const glowa=el(korzen,'div','','ss-wybor'),wybor=el(glowa,'select');wybor.setAttribute('aria-label','Trening zmyślony')
for(const s of SCENARIUSZE){const o=el(wybor,'option',s.nazwa);o.value=s.id}
wybor.value=stan.id
const zakladki=el(korzen,'div','','ss-zakladki');zakladki.setAttribute('role','tablist')
const tresc=el(korzen,'div');tresc.setAttribute('role','tabpanel')
for(const [id,nazwa] of [['karty','Karty'],['analiza','Analiza'],['prezentacje','Prezentacje'],['replay','Replay']]){const b=el(zakladki,'button',nazwa);b.type='button';b.dataset.id=id;b.setAttribute('role','tab');b.onclick=()=>{stan.zakladka=id;rysuj()}}
wybor.onchange=()=>{stan.id=wybor.value;stan.pola=null;stan.mapaKarty=null;stan.podklad=false;rysuj()}
document.getElementById('ds-jasny').addEventListener('change',()=>rysuj())
let sprzataj=[]
function trening(){
  const sc0=scenariusz(stan.id,{silnik}),pelny=stan.miejsce?przenies(sc0.przebieg,MIEJSCA[stan.miejsce]):sc0.przebieg
  const start=pelny.probki.find(x=>x.lat!==undefined),strefy=start?[nowaStrefa({lat:start.lat,lon:start.lon,promien:300},los(5))]:[]
  return {sc:sc0,pelny,strefy,a:analiza(pelny,{tetno:{maks:186}})}
}
const grupa=(p,nazwa,opcje,klucz,po)=>{
  const f=el(p,'fieldset','','ss-pole');el(f,'legend',nazwa)
  const g=el(f,'div','','ss-grupa')
  for(const [id,etyk,wyl] of opcje){const b=el(g,'button',etyk);b.type='button';b.disabled=!!wyl;b.setAttribute('aria-pressed',stan[klucz]===id);b.onclick=()=>{stan[klucz]=id;po?.();rysuj()}}
  return f
}
function daneKarty(t,rodzaj=stan.rodzaj){
  const d=zTreningu(t.pelny,t.a,{strefy:t.strefy,zTetnem:stan.zTetnem}),czas=d.liczby.czasRuchu?Math.round(d.liczby.czasRuchu.wartosc):null
  // Każda karta dostaje tylko dane swojego rodzaju: karta tygodnia nie zna liczb jednego biegu, a karta biegu nie zna wyzwania.
  return rodzaj==='tydzien'?{okres:probne.tydzienProbny()}:rodzaj==='miesiac'?{okres:probne.miesiacProbny()}:rodzaj==='wyzwanie'?{dzien:d.dzien,wyzwanie:probne.WYZWANIE}:rodzaj==='fabianka'?{dzien:d.dzien,fabianka:probne.FABIANKA}
    :rodzaj==='zawody'?{...d,zawody:{...probne.ZAWODY,...(czas?{czas,poprzedni:czas+67}:{}),dystans:d.liczby.dystans?ile(d.liczby.dystans.wartosc/1000,d.liczby.dystans.wartosc%1000>50?1:0)+' km':probne.ZAWODY.dystans}}
    :rodzaj==='pierwszy'?{...d,pierwszy:{co:t.a.dyscyplina==='marsz'?'spacer':'trening'}}:d
}
function karty(p){
  const t=trening(),d=daneKarty(t)
  el(p,'p','Karta powstaje z gotowych liczb treningu. Trasa jest na niej samym kształtem, bez miejsca i bez okolic domu. Zanim plik powstanie, zawsze widzisz podgląd.','ss-opis')
  const studio=el(p,'div','','ss-studio'),podglad=el(studio,'div','','ss-podglad'),ust=el(studio,'div','','ss-ustawienia')
  const model=modelKarty({rodzaj:stan.rodzaj,dane:d,format:stan.format,motyw:stan.motyw,akcent:stan.akcent,kroj:stan.kroj,uklad:stan.uklad,pola:stan.pola,opis:stan.opis,zdjecie:!!stan.zdjecie,podklad:stan.podklad&&!!stan.mapaKarty})
  globalThis.demoStory={...globalThis.demoStory,model,dane:d}
  if(model.stan==='gotowa'){
    const c=el(podglad,'canvas');c.width=model.w;c.height=model.h;c.setAttribute('role','img');c.setAttribute('aria-label','Podgląd karty. '+model.alt)
    const raport=rysujKarte(c.getContext('2d'),model,{zdjecie:stan.zdjecie,mapa:stan.mapaKarty})
    globalThis.demoStory.raport=raport
    el(podglad,'p',FORMATY[stan.format][2]+' · '+model.w+' × '+model.h+' px'+(raport.sciete.length?' · tekst skrócony: '+raport.sciete.join(', '):''))
  }else el(podglad,'p',model.powod,'ss-brak').setAttribute('role','status')
  grupa(ust,'Rodzaj karty',Object.entries(RODZAJE).map(([k,r])=>[k,r.nazwa,!r.wymaga(daneKarty(t,k))]),'rodzaj',()=>{stan.pola=null})
  grupa(ust,'Format',Object.entries(FORMATY).map(([k,f])=>[k,k==='poziomy'?'Poziomy':k]),'format')
  grupa(ust,'Motyw',Object.entries(MOTYWY).map(([k,m])=>[k,m.nazwa]),'motyw')
  grupa(ust,'Kolor',Object.entries(AKCENTY).map(([k,m])=>[k,m.nazwa]),'akcent')
  grupa(ust,'Krój liczb',Object.entries(KROJE).map(([k,m])=>[k,m.nazwa]),'kroj')
  if(RODZAJE[stan.rodzaj].obraz&&stan.rodzaj!=='zdjecie'&&stan.format!=='poziomy')grupa(ust,'Układ',Object.entries(UKLADY),'uklad')
  // Pola: wybór właściciela. Tętno jest daną o zdrowiu, więc domyślnie go nie ma.
  const fp=el(ust,'fieldset','','ss-pole');el(fp,'legend','Widoczne liczby (do '+(stan.format==='poziomy'?3:4)+')')
  const lista=el(fp,'div','','ss-pola'),wybrane=stan.pola??domyslnePola(stan.rodzaj,d)
  const tetno=el(lista,'label'),zt=el(tetno,'input');zt.type='checkbox';zt.checked=stan.zTetnem;tetno.append('Dołącz tętno (dana o zdrowiu)');zt.onchange=()=>{stan.zTetnem=zt.checked;if(!zt.checked&&stan.pola)stan.pola=stan.pola.filter(k=>k!=='tetno');rysuj()}
  for(const k of dostepnePola(stan.rodzaj,d)){const l=el(lista,'label'),i=el(l,'input');i.type='checkbox';i.checked=wybrane.includes(k);i.dataset.pole=k;l.append(POLA[k].nazwa);i.onchange=()=>{stan.pola=i.checked?[...wybrane,k]:wybrane.filter(x=>x!==k);rysuj()}}
  const fo=el(ust,'label','','ss-pole');el(fo,'span','Własny opis (do 140 znaków)')
  const opis=el(fo,'input');opis.type='text';opis.maxLength=140;opis.value=stan.opis;opis.onchange=()=>{stan.opis=opis.value;rysuj()}
  if(stan.rodzaj==='zdjecie'){
    const fz=el(ust,'fieldset','','ss-pole');el(fz,'legend','Zdjęcie')
    const a=el(fz,'div','','ss-akcje'),plik=el(fz,'input');plik.type='file';plik.accept='image/jpeg,image/png,image/webp';plik.hidden=true
    el(a,'button','Wybierz zdjęcie').onclick=()=>plik.click()
    el(a,'button','Zdjęcie próbne').onclick=()=>{stan.zdjecie=probne.zdjecieProbne();rysuj()}
    if(stan.zdjecie)el(a,'button','Usuń zdjęcie').onclick=()=>{stan.zdjecie=null;rysuj()}
    // Zdjęcie zostaje na urządzeniu. Na kartę trafiają same piksele, bez miejsca, daty i nazwy aparatu zapisanych w pliku.
    plik.onchange=async()=>{const f=plik.files[0];if(!f)return;try{const b=await createImageBitmap(f,{imageOrientation:'from-image'}),s=Math.min(1,2400/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*s);c.height=Math.round(b.height*s);c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close();stan.zdjecie=c;rysuj()}catch{uwaga.textContent='Tego pliku nie da się otworzyć jako zdjęcia.'}}
    el(fz,'p','Zdjęcie nie opuszcza urządzenia. Na karcie są tylko jego piksele: miejsce, data i aparat zapisane w pliku zdjęcia nie przechodzą do karty.','ss-uwaga')
  }
  const uwaga=el(ust,'p','','ss-uwaga');uwaga.setAttribute('role','status');uwaga.hidden=true
  const mowi=t=>{uwaga.textContent=t;uwaga.hidden=!t}
  if(model.stan==='gotowa'&&model.elementy.some(e=>e.typ==='trasa')){
    const fm=el(ust,'fieldset','','ss-pole');el(fm,'legend','Podkład mapy pod trasą')
    const l=el(fm,'label'),i=el(l,'input');i.type='checkbox';i.checked=stan.podklad&&!!stan.mapaKarty;i.dataset.rola='podklad-karty';l.append('Pokaż okolicę (styl BiegaMy Minimal)')
    el(fm,'p',zgodaUlotna.czy()?'Karta z podkładem pokazuje, gdzie biegasz. Okolice domu i końce trasy pozostają ucięte.':'Najpierw włącz mapę online w zakładce Analiza: tam jest wyjaśnienie, co trafia do dostawcy kafli. Bez tej zgody karta zostaje bez podkładu.','ss-uwaga')
    i.disabled=!zgodaUlotna.czy()
    i.onchange=async()=>{
      if(!i.checked){stan.podklad=false;stan.mapaKarty=null;return rysuj()}
      mowi('Pobieram podkład dla tej karty…')
      try{stan.mapaKarty=await podkladKarty(modelKarty({rodzaj:stan.rodzaj,dane:d,format:stan.format,motyw:stan.motyw,uklad:stan.uklad,pola:stan.pola,opis:stan.opis,podklad:true}),ramkaTrasy(t.pelny,{strefy:t.strefy}),{biblioteka:BIBLIOTEKA,dostawca:DOSTAWCA,zgoda:zgodaUlotna});stan.podklad=true;rysuj()}
      catch(e){i.checked=false;mowi(e.message)}
    }
  }
  const ak=el(ust,'div','','ss-akcje'),dalej=el(ak,'button','Podgląd i zapis','ss-glowny');dalej.disabled=model.stan!=='gotowa'
  dalej.onclick=async()=>{
    const wynik=await doPng(model,{zdjecie:stan.zdjecie,mapa:stan.mapaKarty}),plik=plikKarty(wynik),url=URL.createObjectURL(wynik.blob)
    globalThis.demoStory.ostatni=wynik
    const okno=el(document.body,'dialog','','ss-okno');okno.setAttribute('aria-labelledby','ss-okno-tytul')
    const h=el(okno,'h2','Tak wygląda Twoja karta');h.id='ss-okno-tytul'
    const img=el(okno,'img');img.src=url;img.alt=model.alt
    const co=el(okno,'ul')
    el(co,'li','Liczby: '+model.alt)
    el(co,'li',model.elementy.some(e=>e.typ==='trasa')?(model.podklad?'Trasa z podkładem mapy: widać okolicę. Okolice domu i końce trasy są ucięte.':'Sam kształt trasy, bez mapy i bez nazw miejsc. Okolice domu i końce trasy są ucięte.'):'Bez trasy i bez miejsca.')
    if(model.zeZdjeciem)el(co,'li','Twoje zdjęcie: same piksele, bez danych zapisanych w pliku zdjęcia.')
    el(co,'li',model.pola.includes('tetno')?'Karta pokazuje tętno, bo to zaznaczono.':'Bez tętna i innych danych o zdrowiu.')
    el(co,'li','Plik: '+wynik.nazwa+', '+ile(wynik.blob.size/1024)+' kB. Karta nie zostanie nigdzie wysłana bez Twojego ruchu.')
    const a=el(okno,'div','','ss-akcje'),wroc=el(a,'button','Wróć do edycji'),pobierz=el(a,'button','Pobierz PNG','ss-glowny')
    pobierz.onclick=()=>{const l=document.createElement('a');l.href=url;l.download=wynik.nazwa;l.click()}
    if(mozeUdostepnic(plik))el(a,'button','Udostępnij…').onclick=()=>udostepnij(plik).catch(()=>{})
    else el(okno,'p','Ta przeglądarka nie ma systemowego udostępniania plików. Pobierz kartę i wyślij ją sam, komu chcesz.','ss-uwaga')
    wroc.onclick=()=>okno.close()
    okno.onclose=()=>{URL.revokeObjectURL(url);okno.remove()}
    okno.showModal();wroc.focus()
  }
}
function widokAnalizy(p){
  const t=trening(),{pelny,a,strefy}=t
  el(p,'p',t.sc.opis+' Źródło: '+a.zrodlo+'. Widok właściciela: cała trasa, strefa domu zaznaczona.','ss-opis')
  const uklad=el(p,'div','','ss-analiza'),lewa=el(uklad,'div'),prawa=el(uklad,'div'),host=el(lewa,'div')
  const mapa=mapaTrasy(host,{przebieg:pelny,analiza:a,barwa:adres.get('barwa')??'tempo',strefy,opis:'Mapa trasy: '+t.sc.nazwa,pamiec,klucz:stan.id})
  const podklad=pelny.slad?sterowaniePodkladem(mapa,{biblioteka:BIBLIOTEKA,dostawca:DOSTAWCA,pamiec}):null
  sprzataj.push(()=>{podklad?.zniszcz();mapa.zniszcz()})
  globalThis.demoStory={...globalThis.demoStory,mapa,analiza:a}
  // Wykresy na wspólnej osi czasu, spięte z mapą w obie strony.
  const obraz=el(lewa,'div','','ss-wykresy'),N=Math.min(360,pelny.probki.length),dl=pelny.czas/N,x=Array.from({length:N},(_,i)=>i),czas=i=>(i+.5)*dl
  const seria=(pole,f=v=>v)=>{const s=Array(N).fill(0),n=Array(N).fill(0);for(const q of pelny.probki){const v=q[pole]===undefined?null:f(q[pole]);if(v===null)continue;const i=Math.min(N-1,Math.floor(q.t/dl));s[i]+=v;n[i]++}return s.map((v,i)=>n[i]?v/n[i]:null)}
  const brakuje=[],plaskie=[]
  for(const [tytul,opis,w,fmt,odwrotnie,kolor] of [['Tempo','min/km',seria('v',v=>v>.8?v:null).map(v=>v===null?null:1000/v),zegar,true,KOLORY.forma],['Tętno','ud./min',seria('tetno'),v=>ile(v),false,KOLORY.druga],['Wysokość','m n.p.m.',seria('wys'),v=>ile(v),false,KOLORY.reszta],['Nachylenie','%',seria('nach'),v=>ile(v,1),false,KOLORY.reszta],['Kadencja','kroków/min',seria('kad'),v=>ile(v),false,KOLORY.druga]]){
    if(!w.some(v=>v!==null)){brakuje.push(tytul.toLowerCase());continue}
    const jest=w.filter(v=>v!==null);if((tytul==='Wysokość'||tytul==='Nachylenie')&&Math.max(...jest)-Math.min(...jest)<(tytul==='Wysokość'?3:1)){plaskie.push(tytul.toLowerCase());continue}
    wykres(obraz,{tytul,opis,x,etykieta:i=>zegar(czas(i)),krotko:i=>zegar(czas(i)),serie:[{nazwa:tytul,wartosci:w,kolor}],wartosc:v=>fmt(v)+(tytul==='Tempo'?'/km':' '+opis),osY:fmt,wysokosc:130,odwrotnie})
  }
  if(brakuje.length)el(obraz,'p','Bez wykresu: '+brakuje.join(', ')+'. Źródło treningu nie zapisało tych pomiarów, więc nie ma czego pokazać.','ss-opis')
  if(plaskie.length)el(obraz,'p','Teren płaski: '+plaskie.join(' i ')+' nie zmienia się w tym treningu, więc wykres byłby pustą kreską.','ss-opis')
  obraz.addEventListener('ds-odczyt',e=>{if(e.detail.k!==host&&e.detail.x===x)mapa.ustaw({wskaz:e.detail.i===null?null:czas(e.detail.i)})})
  host.addEventListener('mapa-wskaz',e=>{const c=e.detail.t;mapa.ustaw({wskaz:c});obraz.dispatchEvent(new CustomEvent('ds-odczyt',{detail:{i:c===null?null:Math.min(N-1,Math.floor(c/dl)),x,k:host}}))})
  // Najważniejsze momenty: kliknięcie podświetla fragment na mapie i przybliża do niego.
  el(prawa,'h2','Najważniejsze momenty')
  const m=momenty(a),ul=el(prawa,'ul','','ss-momenty')
  for(const mo of m.momenty){const b=el(el(ul,'li'),'button');b.type='button';b.dataset.moment=mo.id;b.setAttribute('aria-pressed','false');el(b,'b',mo.tytul);el(b,'span',mo.opis)
    b.onclick=()=>{const wl=b.getAttribute('aria-pressed')==='true';for(const q of ul.querySelectorAll('button'))q.setAttribute('aria-pressed','false');b.setAttribute('aria-pressed',!wl);mapa.ustaw({zaznaczenie:wl?null:[mo.od,mo.do]});if(!wl&&pelny.probki.some(q=>q.lat!==undefined&&q.t>=mo.od&&q.t<=mo.do))mapa.dopasuj([mo.od,mo.do]);else mapa.dopasuj()}}
  if(!m.momenty.length)el(prawa,'p','W tym treningu nie ma czego wyróżnić.','ss-brak')
  if(m.brak.length){const u=el(prawa,'ul','','ss-braki');for(const b of m.brak)el(u,'li',b)}
  // Plan kontra wykonanie: tylko gdy trening niósł plan.
  el(prawa,'h2','Plan i wykonanie')
  const plan=Array.isArray(a.plan)?a.plan.filter(o=>o.plan):[]
  if(plan.length){
    const tb=el(prawa,'table','','ss-tabela'),g=el(el(tb,'thead'),'tr');for(const n of ['Odcinek','Plan','Wykonanie','Ocena'])el(g,'th',n)
    const c=el(tb,'tbody')
    for(const o of plan){const r=el(c,'tr');el(r,'td',String(o.nr));el(r,'td',(o.plan.metry?ile(o.plan.metry)+' m':zegar(o.plan.sekundy))+(o.plan.tempo?' w '+zegar(o.plan.tempo[0])+'–'+zegar(o.plan.tempo[1])+'/km':''),'ss-l');el(r,'td',o.wykonano?ile(o.wykonano.metry)+' m w '+zegar(o.wykonano.czas)+(o.wykonano.tempo?', '+zegar(o.wykonano.tempo)+'/km':''):'–','ss-l');el(r,'td',o.stan==='wykonany'?(o.wTempie??'wykonany'):o.stan)}
  }else el(prawa,'p','Ten trening nie miał zapisanego planu, więc nie ma z czym porównać wykonania. Plan przyjdzie tu z kontraktu silnika treningowego.','ss-brak')
  // Porównanie dwóch treningów.
  el(prawa,'h2','Porównanie z innym treningiem')
  const w=el(prawa,'select');w.setAttribute('aria-label','Drugi trening');for(const s of SCENARIUSZE)if(s.id!==stan.id){const o=el(w,'option',s.nazwa);o.value=s.id}
  if(stan.drugi===stan.id)stan.drugi=w.options[0].value
  w.value=stan.drugi
  const por=el(prawa,'div')
  const porownanie=()=>{
    por.replaceChildren()
    const drugi=scenariusz(w.value,{silnik}).przebieg,r=porownaj(pelny,drugi)
    const tb=el(por,'table','','ss-tabela'),g=el(el(tb,'thead'),'tr');for(const n of ['Miara','Ten','Drugi','Różnica'])el(g,'th',n)
    const c=el(tb,'tbody'),f={dystans:v=>ile(v/1000,2)+' km',czasRuchu:zegar,tempoSrednie:v=>zegar(v)+'/km',tetnoSrednie:v=>ile(v),podejscia:v=>ile(v)+' m'}
    for(const [k,n] of [['dystans','Dystans'],['czasRuchu','Czas ruchu'],['tempoSrednie','Tempo'],['tetnoSrednie','Tętno'],['podejscia','Podejścia']]){const q=r.miary[k],wr=el(c,'tr');el(wr,'td',n)
      if(q.roznica===null){const td=el(wr,'td','Brak w: '+q.brakuje.join(' i ')+'. Nie porównuję.');td.colSpan=3}
      else{el(wr,'td',f[k](q.pierwszy),'ss-l');el(wr,'td',f[k](q.drugi),'ss-l');el(wr,'td',(q.roznica>0?'+':q.roznica<0?'−':'')+f[k](Math.abs(q.roznica)),'ss-l')}}
    if(r.przebieg.length>=2)wykres(por,{tytul:'Różnica czasu na wspólnym dystansie',opis:'s; powyżej zera drugi trening jest wolniejszy',x:r.przebieg.map((_,i)=>i),etykieta:i=>ile(r.przebieg[i].metry/1000,1)+' km',krotko:i=>ile(r.przebieg[i].metry/1000,1),serie:[{nazwa:'Drugi minus ten',wartosci:r.przebieg.map(q=>q.roznica),kolor:KOLORY.forma}],wartosc:v=>(v>0?'+':v<0?'−':'')+zegar(Math.abs(v)),osY:v=>ile(v),wysokosc:150,odniesienie:0})
    else el(por,'p','Treningi nie mają wspólnego dystansu, więc nie ma przebiegu różnicy.','ss-opis')
    el(por,'p',r.taSamaTrasa===null?'Co najmniej jeden trening nie ma śladu GPS, więc nie wiem, czy to ta sama trasa.':r.taSamaTrasa?'To ta sama trasa.':'To różne trasy: różnica mówi o czasie na dystansie, nie o tym samym terenie.','ss-opis')
  }
  w.onchange=()=>{stan.drugi=w.value;porownanie()}
  porownanie()
}
function widokPrezentacji(p){
  const t=trening()
  el(p,'p','Krótka prezentacja z gotowych liczb. Zdania Wiesława przyjdą z jego modułu: tu jest dla nich miejsce na każdym ekranie.','ss-opis')
  grupa(p,'Prezentacja',Object.entries(PREZENTACJE).map(([k,x])=>[k,x.nazwa]),'prez')
  const f=el(p,'div','','ss-wybor'),l=el(f,'label'),i=el(l,'input');i.type='checkbox';i.checked=stan.telefon;l.append(' Podgląd w szerokości telefonu');i.onchange=()=>{stan.telefon=i.checked;rysuj()}
  const dane={tydzien:{okres:probne.tydzienProbny()},dni30:{okres:probne.dni30Probne()},zawody:{okres:probne.przygotowaniaProbne(),start:probne.START},forma:{okres:probne.przygotowaniaProbne(),sprawdziany:probne.SPRAWDZIANY},bieg:{bieg:prezentacja(t.a)},sezon:{okres:probne.sezonProbny(),rekordy:probne.REKORDY}}[stan.prez]
  const pr=zbuduj(stan.prez,dane,{komentarze:adres.has('komentarz')?{[adres.get('komentarzDo')??'suma']:adres.get('komentarz')}:{}})
  const host=el(p,'div');if(stan.telefon)host.classList.add('ss-telefon')
  const st=pokaz(host,pr,{wykres,kolor:KOLORY.forma})
  if(stan.telefon)host.classList.add('ss-telefon')
  if(adres.has('ekran'))st.idz(Number(adres.get('ekran')))
  globalThis.demoStory={...globalThis.demoStory,pokaz:st,prezentacja:pr}
}
function widokReplay(p){
  const t=trening(),inni=adres.get('widok')!=='wlasciciel',u=inni?ukryj(t.pelny,t.strefy):t.pelny,a=inni?analiza(u,{tetno:{maks:186}}):t.a
  el(p,'p','Laboratorium: lekkie odtwarzanie na płótnie ze sceny treningu. '+(inni?'To widok dla innych: okolica domu jest wycięta przy każdym przejściu.':'Widok właściciela: cała trasa.')+' Przez lukę GPS znacznik znika, bo położenie jest nieznane.','ss-opis')
  const r=replay(el(p,'div'),scena(t.pelny,a,{dla:inni?'inni':'wlasciciel',strefy:t.strefy,klatek:1200}),{predkosc:Number(adres.get('predkosc'))||60})
  sprzataj.push(()=>r.zniszcz())
  globalThis.demoStory={...globalThis.demoStory,replay:r}
}
function rysuj(){
  for(const f of sprzataj)f()
  sprzataj=[]
  for(const b of zakladki.children)b.setAttribute('aria-selected',b.dataset.id===stan.zakladka)
  tresc.replaceChildren()
  ;({karty,analiza:widokAnalizy,prezentacje:widokPrezentacji,replay:widokReplay})[stan.zakladka](tresc)
  globalThis.demoStory={...globalThis.demoStory,stan,gotowe:true}
}
rysuj()
