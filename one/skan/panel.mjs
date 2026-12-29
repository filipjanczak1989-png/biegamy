import {sygnalyOcr,zegarCs} from './sport.mjs'
import {pola,polacz} from './odczyt.mjs'
import {podglad} from './kontrakt.mjs'

const dodaj=(rodzic,tag,tekst='',klasa='')=>{
 const x=document.createElement(tag)
 x.textContent=tekst
 x.className=klasa
 rodzic.append(x)
 return x
}
const przycisk=(r,t,f,k)=>{
 const x=dodaj(r,'button',t,k)
 x.type='button'
 x.onclick=f
 return x
}
const liczba=n=>Number(n.replace(',','.'))
const zegar=n=>Math.floor(n/60)+' min '+String(n%60).padStart(2,'0')+' s'
// Szukaj nachylenia długich linii tabeli. Pomijaj jednolite pasy i nagłówki.
// Ograniczony koszt: 49 kierunków, co najwyżej 96 próbek na wiersz.
export function skos(d,w,h){
 const krok=Math.max(1,Math.ceil(w/96))
 let najlepszy=0,maks=0
 for(let k=-24;k<=24;k++){
  const nachylenie=k/500
  const pas=new Uint16Array(h)
  for(let x=0;x<w;x+=krok){
   const dy=Math.round((x-w/2)*nachylenie)
   for(let y=3;y<h-3;y++){
    const i=4*(y*w+x)
    if(d[i]<216&&d[i]+22<Math.min(d[i-12*w],d[i+12*w]))pas[y-dy]++
   }
  }
  let wynik=0
  for(const n of pas)if(n*krok>w*.42)wynik+=n*n
  if(wynik>maks){maks=wynik;najlepszy=nachylenie}
 }
 return najlepszy
}
export function wytnij({obraz,granice,uklad,naglowek}){
 const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true})
 const [l,p,a,b]=granice.map(x=>+x.value/100)
 const w=obraz.width*(1-l-p),h=obraz.height*(1-a-b)
 const skala=Math.min(uklad?.value==='tabela'?2.8:1.8,1300/w,2100/h)
 c.width=Math.round(w*skala);c.height=Math.round(h*skala)
 g.fillStyle='white';g.fillRect(0,0,c.width,c.height)
 g.drawImage(obraz,obraz.width*l,obraz.height*a,w,h,0,0,c.width,c.height)
 const pix=g.getImageData(0,0,c.width,c.height),d=pix.data
 let suma=0
 for(let i=0;i<d.length;i+=4)suma+=d[i+1]
 const ciemne=suma<d.length/4*115
 for(let i=0;i<d.length;i+=4){
  const y=.3*d[i]+.59*d[i+1]+.11*d[i+2]
  d[i]=d[i+1]=d[i+2]=((ciemne?255-y:y)-128)*1.25+128
 }
 // Usuwamy długie, cienkie separatory tylko w trybie wskazanym przez użytkownika.
 if(uklad?.value==='tabela'){
  const szer=c.width,wys=c.height,m=skos(d,szer,wys)
  if(m){
   const kopia=d.slice()
   for(let x=0;x<szer;x++){
    const dy=Math.round((x-szer/2)*m)
    for(let y=0;y<wys;y++){
     const i=4*(y*szer+x)
     d[i]=d[i+1]=d[i+2]=y+dy<0||y+dy>=wys?255:kopia[i+4*dy*szer]
    }
   }
  }
  const linie=[]
  for(let y=0;y<wys;y++){
   let ile=0
   for(let x=0;x<szer;x++)if(d[4*(y*szer+x)]<223)ile++
   if(ile>.54*szer)linie.push(y)
  }
  for(const y of linie)d.fill(255,Math.max(0,y-3)*szer*4,(y+4)*szer*4)
  // Wzmocnij słabe znaki po kompresji JPEG.
  for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=(d[i]-160)*1.6+160
 }
 g.putImageData(pix,0,0)
 if(uklad?.value!=='kolumny')return c
 // Jeden nagłówek, potem każda kolumna osobno. Bez łączenia liczb sąsiednich kafli.
 const gora=Math.floor(c.height*(+naglowek.value)/100)
 const szer=Math.floor(c.width/2),wys=c.height-gora
 const wynik=document.createElement('canvas'),ctx=wynik.getContext('2d')
 wynik.width=c.width;wynik.height=gora+2*wys+72
 ctx.fillStyle='white';ctx.fillRect(0,0,wynik.width,wynik.height)
 if(gora)ctx.drawImage(c,0,0,c.width,gora,0,0,c.width,gora)
 for(let i=0;i<2;i++)ctx.drawImage(c,szer*i,gora,szer,wys,0,gora+28+i*(wys+28),szer,wys)
 return wynik
}
export function panel(root,przenies,inne=false){
 const dialog=root.closest('dialog')
 let aktywny
 const otworz=przycisk(root,'Skanuj trening ze zdjęcia',()=>{
  if(aktywny)return
  otworz.hidden=true
  const stop=aktywny=new AbortController(),obrazy=[]
  let trwa=false,partia
  const blok=dodaj(root,'div')
  const wyczysc=()=>{
   stop.abort();partia?.abort()
   for(const w of obrazy)w.obraz.close()
   blok.remove();otworz.hidden=false;aktywny=null
   obserwator.disconnect()
  }
  const obserwator=new MutationObserver(()=>{if(!root.isConnected)wyczysc()})
  obserwator.observe(document.body,{childList:true,subtree:true})
  dialog?.addEventListener('close',wyczysc,{once:true,signal:stop.signal})
  window.addEventListener('pagehide',wyczysc,{signal:stop.signal})
  window.addEventListener('one-przed-aktualizacja',e=>{e.preventDefault();e.powod='podgląd OCR'},{signal:stop.signal})
  for(const n of ['one-wyjscie','one-wygasla'])window.addEventListener(n,wyczysc,{signal:stop.signal})
  dodaj(blok,'strong','Skan treningu · laboratorium')
  dodaj(blok,'p','Odczyt w tej przeglądarce. Obrazy nie są wysyłane. Przytnij mapę i dane osobiste przed odczytem.')
  const wybor=dodaj(blok,'fieldset')
  const strefa=dodaj(wybor,'label','Wybierz, przeciągnij lub wklej do tego pola do 5 obrazów jednego treningu.','skan-drop')
  strefa.tabIndex=0
  const plik=dodaj(strefa,'input')
  plik.type='file';plik.multiple=true;plik.accept='image/png,image/jpeg,image/webp'
  dodaj(wybor,'small','Dopasuj kadr i układ. Dla dwóch kolumn ustaw linię pod wspólnym nagłówkiem. Pomarańczowe linie są tylko w podglądzie.')
  const galeria=dodaj(wybor,'div')
  const odczytaj=przycisk(wybor,'Odczytaj lokalnie',czytaj,'glowny')
  odczytaj.disabled=true
  const status=dodaj(blok,'p')
  status.setAttribute('role','status')
  const wynik=dodaj(blok,'div')
  przycisk(blok,'Anuluj skan',wyczysc)
  const reset=()=>{wynik.replaceChildren();status.textContent='';odczytaj.disabled=!obrazy.length}
  async function dodawaj(lista){
   if(trwa)return
   if(obrazy.length+lista.length>5){status.textContent='Maksymalnie 5 obrazów.';return}
   trwa=wybor.disabled=true;reset()
   try{
    for(const f of lista){
     if(!['image/png','image/jpeg','image/webp'].includes(f.type)||!f.size||f.size>8*1024*1024)throw Error()
     const obraz=await createImageBitmap(f)
     if(stop.signal.aborted){obraz.close();return}
     if(obraz.width*obraz.height>16000000||Math.min(obraz.width,obraz.height)<64){
      obraz.close();throw Error()
     }
     const skala=Math.min(1,1500/obraz.width,2200/obraz.height)
     const mini=await createImageBitmap(obraz,{resizeWidth:Math.max(1,Math.round(obraz.width*skala)),resizeHeight:Math.max(1,Math.round(obraz.height*skala))})
     obraz.close()
     if(stop.signal.aborted){mini.close();return}
     const karta=dodaj(galeria,'fieldset'),kadr=dodaj(karta,'canvas')
     const suwaki=dodaj(karta,'div','','skan-kadry')
     const granice=['Lewa','Prawa','Góra','Dół'].map(n=>{
      const x=dodaj(dodaj(suwaki,'label',n+' (%)'),'input')
      Object.assign(x,{type:'range',min:0,max:95,value:0})
      x.oninput=()=>{
       const drugi=granice[granice.indexOf(x)^1]
       x.value=Math.min(+x.value,95-Number(drugi.value))
       rysuj()
      }
      return x
     })
     const uklad=dodaj(dodaj(karta,'label','Układ ekranu'),'select')
     for(const [id,n] of [['lista','Lista'],['kolumny','Dwie kolumny'],['tabela','Tabela z liniami']])dodaj(uklad,'option',n).value=id
     const etykieta=dodaj(karta,'label','Wysokość wspólnego nagłówka (%)')
     const naglowek=dodaj(etykieta,'input')
     Object.assign(naglowek,{type:'range',min:0,max:70,value:18})
     naglowek.oninput=rysuj
     uklad.onchange=rysuj
     const w={obraz:mini,granice,uklad,naglowek}
     obrazy.push(w)
     function rysuj(){
      reset()
      const [l,p,a,b]=granice.map(x=>+x.value/100)
      kadr.width=mini.width*(1-l-p);kadr.height=mini.height*(1-a-b)
      const ctx=kadr.getContext('2d')
      ctx.drawImage(mini,-mini.width*l,-mini.height*a)
      etykieta.hidden=uklad.value!=='kolumny'
      if(!etykieta.hidden){
       ctx.fillStyle='#ff842b'
       const h=kadr.height*naglowek.value/100
       ctx.fillRect(0,h,kadr.width,3);ctx.fillRect(kadr.width/2,h,3,kadr.height-h)
      }
     }
     rysuj()
     przycisk(karta,'Usuń obraz',()=>{obrazy.splice(obrazy.indexOf(w),1);mini.close();karta.remove();reset()})
    }
   }catch{status.textContent='Nie odczytano obrazu. Wybierz PNG, JPEG lub WebP do 8 MiB i 16 megapikseli.'}
   finally{trwa=wybor.disabled=false}
  }
  plik.onchange=()=>{const f=[...plik.files];plik.value='';dodawaj(f)}
  strefa.ondragover=e=>e.preventDefault()
  strefa.ondrop=e=>{e.preventDefault();dodawaj([...e.dataTransfer.files])}
  strefa.onpaste=e=>{if(e.clipboardData.files.length){e.preventDefault();dodawaj([...e.clipboardData.files])}}
  async function czytaj(){
   if(trwa||!obrazy.length)return
   reset();trwa=wybor.disabled=true
   status.textContent='Uruchamiam lokalny odczyt…'
   partia=new AbortController()
   try{
    const {skanuj}=await import('./silnik.mjs')
    if(stop.signal.aborted)return
    const odczyty=await skanuj(obrazy.map(w=>()=>wytnij(w)),partia.signal,i=>{status.textContent='Odczytuję obraz '+i+' z '+obrazy.length})
    if(stop.signal.aborted)return
    status.textContent='Podgląd · nic nie zapisano'
    const {dane,uwagi,konflikty}=polacz(odczyty)
    const sport=sygnalyOcr(odczyty.map(o=>o.tekst))
    const f=sport.fakty
    if(sport.konflikty.length)konflikty.push('Rozbieżne lub nieczytelne dane wyniku. Sprawdź obrazy.')
    if(konflikty.length){
     dodaj(wynik,'p','Możliwe różne treningi. Usuń niepasujący obraz i ponów odczyt.\n'+konflikty.join('\n'),'skan-blad')
     return
    }
    const precyzyjne=['calkowiteCs','ruchCs'].some(k=>sport.precyzja[k]<100)||f.zmierzoneMm%1000>0
    if(f.charakter||f.miejsce||f.status||f.oficjalneCs!=null||f.nominalneMm!=null||precyzyjne){
      const pokazCzas=k=>{
        const t=zegarCs(f[k])
        return sport.precyzja[k]===100?t.slice(0,-3):sport.precyzja[k]===10?t.slice(0,-1):t
      }
      const opis=[f.charakter?.replaceAll('-',' '),f.miejsce==='bieznia-mechaniczna'?'bieżnia mechaniczna':f.miejsce,f.status,
        f.nominalneMm&&'nominalnie '+String(f.nominalneMm/1000).replace('.',',')+' m',f.zmierzoneMm&&'pomiar '+String(f.zmierzoneMm/1000).replace('.',',')+' m',
        f.calkowiteCs&&'całość '+pokazCzas('calkowiteCs'),f.ruchCs&&'ruch '+pokazCzas('ruchCs'),
        f.oficjalneCs&&'oficjalny na obrazie '+pokazCzas('oficjalneCs')].filter(Boolean)
      dodaj(wynik,'p','Do weryfikacji · '+opis.join(' · '))
      if(f.status==='DNS'||f.status==='DNF'||f.miejsce==='world'||f.miejsce==='bieznia-mechaniczna'||f.charakter==='zawody'||f.charakter==='start-treningowy'||f.oficjalneCs!=null||f.nominalneMm!=null||precyzyjne){
        for(const [k,x] of Object.entries(dane)){
          if(k==='km'&&f.zmierzoneMm||k==='czas'&&f.calkowiteCs||k==='ruch'&&f.ruchCs)continue
          dodaj(wynik,'p',pola[k]+' · '+x.v+' · '+x.stan)
        }
        if(uwagi.length)dodaj(wynik,'p',uwagi.join('\n'),'skan-blad')
        dodaj(wynik,'p','Tylko podgląd. Zwykły wpis nie zachowałby rodzaju wyniku lub precyzji. Nie przenoszę go jako zwykłego treningu.','skan-blad')
        return
      }
    }
    if(!Object.keys(dane).length){status.textContent='Nie rozpoznano danych. Przytnij obraz lub wpisz trening ręcznie.';return}
    if(uwagi.length)dodaj(wynik,'p',uwagi.join('\n'),'skan-blad')
    dodaj(wynik,'p',inne?'Do zwykłego wpisu ręcznego trafią rodzaj, data, pełne minuty i ewentualnie dystans do 0,001 km. Ten wpis nie zachowuje oznaczenia OCR. Pozostałe wartości są tylko do porównania.':'Do formularza biegu trafią data, start, dystans, czas całkowity i czas w ruchu, jeśli jest na obrazie. Pozostałe odczyty służą tylko do porównania.')
    const instrukcja=dodaj(wynik,'p','Porównaj każdy odczyt z obrazem. Jeśli dane dotyczą różnych aktywności, anuluj skan. Czas podaj w sekundach.')
    instrukcja.className='skan-blad'
    const stany={},wejscia={},obowiazkowe=inne?['sport','dzien','czas']:['sport','dzien','start','km','czas']
    for(const [k,n] of Object.entries(pola)){
     if(!dane[k]&&!obowiazkowe.includes(k))continue
     const r=dodaj(wynik,'div','','skan-pole'),l=dodaj(r,'label',n)
     const x=wejscia[k]=dodaj(l,k==='sport'?'select':'input')
     x.dataset.skan=k
     if(k==='sport')for(const v of ['','Bieg','Rower','Spacer','Pływanie','Trening siłowy'])dodaj(x,'option',v||'Wybierz').value=v
     else x.type=k==='dzien'?'date':k==='start'?'time':'text'
     x.value=dane[k]?.v??''
     const opis=dodaj(r,'small',dane[k]?'Obraz '+dane[k].nr+' · '+dane[k].stan+' · '+dane[k].wiersz:'Brak odczytu. Uzupełnij ręcznie.')
     stany[k]=dane[k]?.stan??"wpis"
     x.oninput=()=>{stany[k]="korekta";opis.textContent='Korekta ręczna';zgoda.checked=false;kontrola()}
    }
    const obliczenia=dodaj(wynik,'p'),blad=dodaj(wynik,'div')
    blad.setAttribute('role','alert')
    const l=dodaj(wynik,'label')
    const zgoda=dodaj(l,'input');zgoda.type='checkbox'
    l.append(' Sprawdzono wartości i jeden trening. Przeniesienie może utworzyć szkic zgodnie z ustawieniami urządzenia.')
    const ok=przycisk(wynik,'Uzupełnij formularz',()=>{
     const w=kontrola()
     if(ok.disabled||!w)return
     if(przenies(w)){wyczysc();otworz.focus()}
    },'glowny')
    function kontrola(){
     const w={}
     for(const [k,x] of Object.entries(wejscia)){
      const v=x.value.trim()
      if(v)w[k]=['sport','dzien','start','lapy'].includes(k)?v:/^\d+(?:[.,]\d+)?$/.test(v)?liczba(v):NaN
     }
     const {bledy:b}=podglad('ocr',w,stany)
     if(obowiazkowe.some(k=>w[k]===undefined))b.push('Uzupełnij brakujące dane.')
     if(w.sport&&(w.sport==='Bieg')===inne)b.push(inne?'Wybierz formularz biegu.':'Dla tego sportu użyj skanera w „Rower, siła i inne”.')
     if(inne&&w.czas%60)b.push('Wskaż czas w pełnych minutach, wpisując odpowiednią liczbę sekund.')
     obliczenia.textContent=w.czas&&w.km?'Wyliczone z całego czasu · '+zegar(w.czas)+' · '+zegar(Math.round(w.czas/w.km))+'/km':''
     blad.className=b.length?'skan-blad':''
     blad.textContent=b.join('\n')
     ok.disabled=!!b.length||!zgoda.checked
     return w
    }
    zgoda.onchange=kontrola;kontrola()
    status.scrollIntoView({block:'nearest'})
   }catch{status.textContent='Brak lokalnego silnika lub nieudany odczyt. Spróbuj ponownie albo wpisz dane ręcznie.'}
   finally{trwa=wybor.disabled=false}
  }
 })
}
