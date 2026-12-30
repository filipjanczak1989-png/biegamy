// Karty sportowe BiegaMy. Jedna karta to opis (modelKarty): lista elementów do narysowania w pikselach karty. Opis powstaje bez przeglądarki,
// więc da się go sprawdzić testem; rysujKarte() maluje go na płótnie, a doPng() oddaje plik. Karta niczego nie liczy: dostaje gotowe liczby
// z kontraktu karty (mapy/kontrakty.mjs) albo z podsumowania okresu i tylko je układa. Brak pomiaru znaczy brak pola, nigdy zero.
// Prywatność: karta nie ma miejsca, godziny startu ani współrzędnych. Kształt trasy przychodzi już ucięty o strefy prywatne.
export const WERSJA='biegamy-karta-obraz-v1'
export const FORMATY={'1:1':[1080,1080,'Kwadrat'],'4:5':[1080,1350,'Post 4:5'],'9:16':[1080,1920,'Relacja 9:16'],'poziomy':[1200,630,'Poziomy']}
export const MOTYWY={
  ciemny:{nazwa:'Ciemny',tlo:'#07070a',karta:'#17181c',tusz:'#fcf9f1',cichy:'#b6b7bf',linia:'#34353b',naAkcencie:'#07070a'},
  jasny:{nazwa:'Jasny',tlo:'#f8f5ee',karta:'#ffffff',tusz:'#191813',cichy:'#55544e',linia:'#d9d4c8',naAkcencie:'#ffffff'},
  kontrast:{nazwa:'Wysoki kontrast',tlo:'#000000',karta:'#000000',tusz:'#ffffff',cichy:'#ffffff',linia:'#ffffff',naAkcencie:'#000000'}
}
// Akcent ma osobny odcień dla każdego motywu, żeby na każdym tle trzymał kontrast co najmniej 4,5:1 (wysoki kontrast: 7:1).
export const AKCENTY={pomarancz:{nazwa:'Pomarańcz BiegaMy',ciemny:'#ff7138',jasny:'#b23c0c',kontrast:'#ffb000'},turkus:{nazwa:'Turkus',ciemny:'#94dae5',jasny:'#00677d',kontrast:'#7fe9ff'},
  limonka:{nazwa:'Limonka',ciemny:'#c6e45a',jasny:'#4d6608',kontrast:'#d8ff5c'},tusz:{nazwa:'Bez koloru',ciemny:'#fcf9f1',jasny:'#191813',kontrast:'#ffffff'}}
export const KROJE={stride:{nazwa:'Stride',rodzina:'Stride, "Arial Narrow", Arial, sans-serif',wielkie:true,scisk:1},prosty:{nazwa:'Prosty',rodzina:'Arial, "Segoe UI", sans-serif',wielkie:false,scisk:.82}}
export const UKLADY={gora:'Liczby u góry',dol:'Liczby na dole'}

const ile=(x,n=0)=>x.toLocaleString('pl-PL',{minimumFractionDigits:n,maximumFractionDigits:n})
export const zegar=s=>{s=Math.round(s);const g=Math.floor(s/3600),m=Math.floor(s%3600/60);return (g?g+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')}
const dzien=d=>{if(!d)return null;const [r,m,dd]=d.split('-').map(Number);return dd+' '+['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'][m-1]+' '+r}
// Pola, które karta umie pokazać. Każde czyta gotową liczbę; gdy jej nie ma, pola nie ma.
export const POLA={
  dystans:{nazwa:'Dystans',z:d=>d.liczby?.dystans?[ile(d.liczby.dystans.wartosc/1000,2),'km']:null},
  czas:{nazwa:'Czas',z:d=>d.liczby?.czasRuchu?[zegar(d.liczby.czasRuchu.wartosc),'']:null},
  tempo:{nazwa:'Tempo',z:d=>d.liczby?.tempoSrednie?[zegar(d.liczby.tempoSrednie.wartosc),'/km']:null},
  podejscia:{nazwa:'Podejścia',z:d=>d.liczby?.podejscia?.wartosc?[ile(d.liczby.podejscia.wartosc),'m']:null},
  tetno:{nazwa:'Tętno',wrazliwe:true,z:d=>d.liczby?.tetnoSrednie?[ile(d.liczby.tetnoSrednie.wartosc),'ud./min']:null},
  kadencja:{nazwa:'Kadencja',z:d=>d.liczby?.kadencja?[ile(d.liczby.kadencja.wartosc),'kroków/min']:null},
  treningi:{nazwa:'Treningi',z:d=>d.okres?[String(d.okres.treningow),'']:null},
  dni:{nazwa:'Dni w ruchu',z:d=>d.okres?[String(d.okres.dni.filter(x=>x.metry>0).length),'z '+d.okres.dni.length]:d.wyzwanie?.dni!==undefined?[String(d.wyzwanie.dni),'']:null},
  najdluzszy:{nazwa:'Najdłuższy',z:d=>d.okres&&Math.max(...d.okres.dni.map(x=>x.metry))>0?[ile(Math.max(...d.okres.dni.map(x=>x.metry))/1000,1),'km']:null},
  powtorzenia:{nazwa:'Powtórzenia',z:d=>d.interwaly?.powtorzenia?.length?[String(d.interwaly.powtorzenia.length),'× '+ile(Math.round(d.interwaly.powtorzenia.reduce((s,x)=>s+x.metry,0)/d.interwaly.powtorzenia.length/10)*10)+' m']:null},
  sredniePowt:{nazwa:'Tempo odcinków',z:d=>d.interwaly?.powtorzenia?.length?[zegar(d.interwaly.powtorzenia.reduce((s,x)=>s+x.czas,0)/d.interwaly.powtorzenia.reduce((s,x)=>s+x.metry,0)*1000),'/km']:null},
  poprawa:{nazwa:'Poprawa',z:d=>d.zawody?.rekord&&d.zawody.poprzedni>d.zawody.czas?['−'+zegar(d.zawody.poprzedni-d.zawody.czas),'']:null}
}
// Rodzaje kart: nadtytuł, wielka liczba, obraz i pola domyślne. „wymaga” mówi, bez czego karta nie powstanie.
export const RODZAJE={
  minimal:{nazwa:'Minimalistyczna',obraz:null,pola:['czas','tempo'],wymaga:d=>!!d.liczby?.dystans||!!d.liczby?.czasRuchu,hero:d=>POLA.dystans.z(d)??POLA.czas.z(d),nad:d=>d.dyscyplina??'Trening'},
  mapa:{nazwa:'Z mapą',obraz:'trasa',pola:['czas','tempo','podejscia'],wymaga:d=>!!d.ksztalt&&!!d.liczby?.dystans,hero:d=>POLA.dystans.z(d),nad:d=>d.dyscyplina??'Trening'},
  zdjecie:{nazwa:'Ze zdjęciem',obraz:'zdjecie',pola:['czas','tempo'],wymaga:d=>!!d.liczby?.dystans||!!d.liczby?.czasRuchu,hero:d=>POLA.dystans.z(d)??POLA.czas.z(d),nad:d=>d.dyscyplina??'Trening'},
  zawody:{nazwa:'Zawody i rekord',obraz:'trasa',pola:['tempo','poprawa'],wymaga:d=>!!d.zawody?.czas,hero:d=>[zegar(d.zawody.czas),''],nad:d=>d.zawody.rekord?'Rekord życiowy · '+d.zawody.dystans:d.zawody.dystans,tytul:d=>d.zawody.nazwa},
  interwaly:{nazwa:'Interwały',obraz:'powtorzenia',pola:['sredniePowt','dystans','czas'],wymaga:d=>d.interwaly?.powtorzenia?.length>=2,hero:d=>POLA.powtorzenia.z(d),nad:()=>'Interwały'},
  tydzien:{nazwa:'Tydzień',obraz:'dni',pola:['treningi','czasOkresu','najdluzszy'],wymaga:d=>d.okres?.dni?.length===7,hero:d=>[ile(d.okres.metry/1000,1),'km'],nad:()=>'Mój tydzień'},
  miesiac:{nazwa:'Miesiąc',obraz:'dni',pola:['treningi','czasOkresu','dni'],wymaga:d=>d.okres?.dni?.length>=28,hero:d=>[ile(d.okres.metry/1000,0),'km'],nad:d=>d.okres.nazwa??'Mój miesiąc'},
  wyzwanie:{nazwa:'Wyzwanie',obraz:'postep',pola:['dni'],wymaga:d=>d.wyzwanie?.cel>0,hero:d=>[ile(d.wyzwanie.wykonano,d.wyzwanie.wykonano%1?1:0),d.wyzwanie.jednostka],nad:d=>d.wyzwanie.wykonano>=d.wyzwanie.cel?'Wyzwanie ukończone':'Wyzwanie',tytul:d=>d.wyzwanie.nazwa},
  fabianka:{nazwa:'Ulica Fabianka',obraz:'ulica',pola:['dni'],wymaga:d=>d.fabianka?.ulica?.cel>0,hero:d=>[ile(d.fabianka.metry/1000,1),'km'],nad:()=>'Ulica Fabianka · mój wkład',tytul:d=>d.fabianka.imie?d.fabianka.imie+' dokłada swoje kilometry':'Dokładam swoje kilometry'},
  pierwszy:{nazwa:'Pierwszy raz',obraz:'znak',pola:['czas','tempo'],wymaga:d=>!!d.pierwszy,hero:d=>POLA.dystans.z(d)??POLA.czas.z(d)??['1',''],nad:d=>d.pierwszy.co==='spacer'?'Pierwszy spacer':'Pierwszy trening',tytul:()=>'Każda historia ma pierwszy krok'}
}
POLA.czasOkresu={nazwa:'Czas',z:d=>d.okres?.sekundy?[zegar(d.okres.sekundy),'']:null}
POLA.dni.z=d=>d.okres?[String(d.okres.dni.filter(x=>x.metry>0).length),'z '+d.okres.dni.length]:d.wyzwanie?.dni!==undefined?[String(d.wyzwanie.dni),'dni']:d.fabianka?.dni!==undefined?[String(d.fabianka.dni),'dni']:null

// Pola, które ta karta może pokazać z tych danych. Tętno jest tylko na wyraźne życzenie właściciela.
export const dostepnePola=(rodzaj,d)=>Object.keys(POLA).filter(k=>POLA[k].z(d)&&JSON.stringify(POLA[k].z(d))!==JSON.stringify(RODZAJE[rodzaj].hero(d)))
export const domyslnePola=(rodzaj,d)=>RODZAJE[rodzaj].pola.filter(k=>dostepnePola(rodzaj,d).includes(k))

export function modelKarty({rodzaj='minimal',dane:d,format='4:5',motyw='ciemny',akcent='pomarancz',kroj='stride',uklad='gora',pola=null,opis='',zdjecie=false,podklad=false}){
  const R=RODZAJE[rodzaj]
  if(!R||!FORMATY[format]||!MOTYWY[motyw]||!AKCENTY[akcent]||!KROJE[kroj])throw Error('Nie znam takiej karty.')
  if(!R.wymaga(d))return {wersja:WERSJA,stan:'brak danych',powod:'Ta karta potrzebuje danych, których ten trening nie ma.',elementy:[]}
  const [W,H]=FORMATY[format],M=MOTYWY[motyw],A=AKCENTY[akcent][motyw],K=KROJE[kroj],poziomy=W>H,wysoki=H/W>1.6,u=(poziomy?H/630:W/1080)*(wysoki?1.2:1),m=Math.round((poziomy?44:64)*u),my=wysoki?Math.round(150*u):m,e=[],zeZdjeciem=R.obraz==='zdjecie'&&zdjecie
  const tusz=zeZdjeciem?'#ffffff':M.tusz,cichy=zeZdjeciem?'#f0f0f0':M.cichy,akc=zeZdjeciem&&motyw==='jasny'?AKCENTY[akcent].ciemny:A
  const tekst=(t,x,y,w,rozmiar,o={})=>e.push({typ:'tekst',tekst:o.wielkie??false?String(t).toLocaleUpperCase('pl-PL'):String(t),x:Math.round(x),y:Math.round(y),w:Math.round(w),rozmiar:Math.round(rozmiar),rodzina:o.naglowek?K.rodzina:KROJE.prosty.rodzina,scisk:o.naglowek?K.scisk:1,waga:o.waga??(o.naglowek?800:600),kolor:o.kolor??tusz,do:o.do??'lewo',linii:o.linii??1,rola:o.rola??'tekst'})
  e.push({typ:'tlo',kolor:M.tlo})
  if(zeZdjeciem)e.push({typ:'zdjecie',x:0,y:0,w:W,h:H},{typ:'cien',x:0,y:0,w:W,h:H})
  // Obszar treści: w poziomie liczby po lewej, obraz po prawej; w pionie wszystko w jednej kolumnie.
  const kol=poziomy&&R.obraz&&!zeZdjeciem?Math.round(W*.52):W,sw=kol-2*m
  // Nagłówek: znak, nazwa, data.
  e.push({typ:'znak',x:m,y:my,h:Math.round(40*u),kolor:akc})
  tekst('BiegaMy',m+Math.round(70*u),my+Math.round(21*u),Math.round(300*u),30*u,{naglowek:true,wielkie:K.wielkie,rola:'marka'})
  const kiedy=d.okres?.od?Number(d.okres.od.slice(8))+'.'+d.okres.od.slice(5,7)+' – '+dzien(d.okres.do):dzien(d.dzien)
  if(kiedy)tekst(kiedy,W-m-Math.round(420*u),my+Math.round(21*u),Math.round(420*u),27*u,{do:'prawo',kolor:cichy,waga:500,rola:'data'})
  const hero=R.hero(d),wybrane=(pola??domyslnePola(rodzaj,d)).filter(k=>dostepnePola(rodzaj,d).includes(k)).slice(0,poziomy?3:4),liczby=wybrane.map(k=>({k,nazwa:POLA[k].nazwa,w:POLA[k].z(d)}))
  const hHero=Math.round((poziomy?150:rodzaj==='minimal'?300:210)*u),hNad=Math.round(34*u),hTytul=R.tytul?Math.round(44*u):0,hLiczby=liczby.length?Math.round(140*u):0,hOpis=opis?Math.round((poziomy?64:96)*u):0,hStopka=Math.round(30*u)
  const blok=hNad+hHero+hTytul+Math.round(20*u)+hLiczby,gora=my+Math.round(40*u)+Math.round((poziomy?26:46)*u),dol=H-my-hStopka-(hOpis?hOpis+Math.round(18*u):0)
  const naGorze=uklad==='gora'&&!zeZdjeciem||poziomy,yBlok=!R.obraz||zeZdjeciem?(zeZdjeciem?dol-blok:Math.round((gora+dol-blok)/2)):naGorze?gora:dol-blok
  // Nadtytuł, wielka liczba z jednostką, tytuł.
  tekst(R.nad(d),m,yBlok+hNad/2,sw,28*u,{kolor:zeZdjeciem?'#ffffff':akc,waga:700,wielkie:true,rola:'nadtytul'})
  e.push({typ:'liczba',tekst:hero[0],jednostka:hero[1],x:m,y:yBlok+hNad+Math.round(hHero*.56),w:sw,rozmiar:Math.round(hHero*.94),rodzina:K.rodzina,scisk:K.scisk,kolor:tusz,kolorJednostki:cichy,rola:'hero'})
  if(R.tytul)tekst(R.tytul(d),m,yBlok+hNad+hHero+hTytul/2,sw,30*u,{waga:600,rola:'tytul'})
  // Pola: nazwa nad wartością, równe kolumny.
  const yL=yBlok+hNad+hHero+hTytul+Math.round(20*u),szer=liczby.length?Math.floor(sw/liczby.length):0
  for(const [i,l] of liczby.entries()){
    if(i)e.push({typ:'linia',x:m+i*szer-Math.round(14*u),y:yL+Math.round(8*u),h:hLiczby-Math.round(16*u),kolor:zeZdjeciem?'#ffffff66':M.linia})
    tekst(l.nazwa,m+i*szer,yL+Math.round(20*u),szer-Math.round(28*u),26*u,{kolor:cichy,waga:500,rola:'nazwa pola'})
    e.push({typ:'liczba',tekst:l.w[0],jednostka:l.w[1],x:m+i*szer,y:yL+Math.round(88*u),w:szer-Math.round(28*u),rozmiar:Math.round(76*u),rodzina:K.rodzina,scisk:K.scisk,kolor:tusz,kolorJednostki:cichy,rola:'pole:'+l.k})
  }
  // Obraz karty w pozostałym miejscu.
  if(R.obraz&&!zeZdjeciem){
    const o=poziomy?{x:kol,y:my+Math.round(64*u),w:W-kol-m,h:H-2*my-Math.round(64*u)-hStopka}:naGorze?{x:m,y:yBlok+blok+Math.round(36*u),w:W-2*m,h:dol-(yBlok+blok)-Math.round(48*u)}:{x:m,y:gora,w:W-2*m,h:yBlok-gora-Math.round(36*u)}
    if(o.h>=Math.round(120*u)){
      if(R.obraz==='trasa'||R.obraz==='zdjecie'){
        if(d.ksztalt){
          e.push({typ:'ramka',...o,r:Math.round(28*u),kolor:M.karta,obrys:motyw==='kontrast'?M.linia:null})
          if(podklad)e.push({typ:'mapa',...o,r:Math.round(28*u)})
          e.push({typ:'trasa',x:o.x+Math.round(40*u),y:o.y+Math.round(40*u),w:o.w-Math.round(80*u),h:o.h-Math.round(80*u),odcinki:d.ksztalt.odcinki,rozmiar:d.ksztalt.rozmiar,kolor:akc,obrys:M.karta,grubosc:Math.round(11*u),start:M.tusz})
          if(podklad)tekst('© OpenStreetMap · OpenMapTiles · OpenFreeMap',o.x+Math.round(16*u),o.y+o.h-Math.round(20*u),o.w-Math.round(32*u),15*u,{kolor:M.cichy,waga:500,rola:'podpis mapy'})
        }else if(R.obraz==='zdjecie')tekst('Dodaj zdjęcie, żeby wypełnić tę kartę.',o.x,o.y+o.h/2,o.w,26*u,{kolor:cichy,do:'srodek',waga:500,rola:'podpowiedz'})
      }
      if(R.obraz==='powtorzenia'){const p=d.interwaly.powtorzenia,najl=Math.min(...p.map(x=>x.tempo)),rowne=p.every(x=>zegar(x.tempo)===zegar(najl));e.push({typ:'slupki',...o,wartosci:p.map(x=>x.tempo),odwrotnie:true,wyroznione:rowne?[]:p.map((x,i)=>x.tempo===najl?i:-1).filter(i=>i>=0),etykiety:p.map(x=>zegar(x.tempo)),podpisy:p.map(x=>String(x.nr)),kolor:akc,slaby:M.linia,tusz:M.tusz,cichy:M.cichy,rozmiar:Math.round(22*u)})}
      if(R.obraz==='dni'){const dni=d.okres.dni,naj=Math.max(...dni.map(x=>x.metry));e.push({typ:'slupki',...o,wartosci:dni.map(x=>x.metry||null),wyroznione:dni.map((x,i)=>x.metry===naj&&naj>0?i:-1).filter(i=>i>=0),etykiety:dni.length<=7?dni.map(x=>x.metry?ile(x.metry/1000,1):''):[],podpisy:dni.length<=7?['pn','wt','śr','cz','pt','sb','nd']:dni.map((x,i)=>(i+1)%5===0||i===0?String(i+1):''),kolor:akc,slaby:M.linia,tusz:M.tusz,cichy:M.cichy,rozmiar:Math.round((dni.length<=7?24:18)*u)})}
      if(R.obraz==='postep'||R.obraz==='ulica'){
        const zr=R.obraz==='ulica'?d.fabianka.ulica:d.wyzwanie,wyk=R.obraz==='ulica'?zr.metry:zr.wykonano,udz=Math.max(0,Math.min(1,wyk/zr.cel)),hP=Math.round(56*u),yP=o.y+Math.round(Math.min(o.h*.58,o.h-hP-70*u))
        e.push({typ:'pasek',x:o.x,y:yP,w:o.w,h:hP,udzial:udz,kolor:akc,tlo:M.linia,domki:R.obraz==='ulica',tusz:M.tusz})
        tekst(R.obraz==='ulica'?'Ulica razem: '+ile(zr.metry/1000,0)+' z '+ile(zr.cel/1000,0)+' km':ile(udz*100)+'% celu: '+ile(zr.cel)+' '+zr.jednostka,o.x,yP+hP+Math.round(40*u),o.w,26*u,{kolor:cichy,waga:500,rola:'postep'})
      }
      if(R.obraz==='znak')e.push({typ:'znak',x:o.x+Math.round(o.w/2-o.h*.3),y:o.y+Math.round(o.h*.16),h:Math.round(o.h*.68),kolor:akc,duzy:true})
    }
  }
  // Własny opis i stopka ze źródłem.
  if(opis)tekst(opis.trim().slice(0,140),m,H-my-hStopka-Math.round(18*u)-hOpis/2,(poziomy&&R.obraz&&!zeZdjeciem?kol:W)-2*m,(poziomy?24:30)*u,{linii:2,waga:500,rola:'opis'})
  const czesciowe=wybrane.concat('dystans').map(k=>({tetno:'tetnoSrednie',czas:'czasRuchu',tempo:'tempoSrednie'})[k]??k).filter(k=>d.liczby?.[k]?.kompletnosc==='częściowe')
  tekst('biegamy.run'+(czesciowe.length?' · część liczb z niepełnego pomiaru':''),m,H-my-hStopka/2,W-2*m,23*u,{kolor:cichy,waga:500,rola:'stopka'})
  return {wersja:WERSJA,stan:'gotowa',rodzaj,format,motyw,akcent,kroj,uklad,w:W,h:H,pola:wybrane,zeZdjeciem,podklad:podklad&&e.some(x=>x.typ==='mapa'),elementy:e,alt:R.nad(d)+': '+hero.filter(Boolean).join(' ')+(liczby.length?', '+liczby.map(l=>l.nazwa.toLowerCase()+' '+l.w.filter(Boolean).join(' ')).join(', '):'')+'.'}
}

// ── Rysowanie ──
function wpisz(c,t,x,y,w,rozmiar,rodzina,waga,doS,scisk=1){
  let r=rozmiar
  const font=()=>{c.font=waga+' '+r+'px '+rodzina}
  font()
  while(c.measureText(t).width*scisk>w&&r>rozmiar*.55){r-=Math.max(1,Math.round(rozmiar*.03));font()}
  let ciete=false
  while(c.measureText(t).width*scisk>w&&t.length>2){t=t.slice(0,-2)+'…';ciete=true}
  c.textAlign=doS==='prawo'?'right':doS==='srodek'?'center':'left'
  c.fillText(t,doS==='prawo'?x+w:doS==='srodek'?x+w/2:x,y)
  return {r,ciete,szer:c.measureText(t).width}
}
export function rysujKarte(c,model,{zdjecie=null,mapa=null}={}){
  const raport={sciete:[],zmniejszone:[]}
  c.textBaseline='middle';c.lineJoin='round';c.lineCap='round'
  for(const e of model.elementy){
    c.save()
    if(e.typ==='tlo'){c.fillStyle=e.kolor;c.fillRect(0,0,model.w,model.h)}
    else if(e.typ==='zdjecie'&&zdjecie){const s=Math.max(e.w/zdjecie.width,e.h/zdjecie.height),w=zdjecie.width*s,h=zdjecie.height*s;c.drawImage(zdjecie,e.x+(e.w-w)/2,e.y+(e.h-h)/2,w,h)}
    else if(e.typ==='cien'){const g=c.createLinearGradient(0,0,0,e.h);g.addColorStop(0,'rgba(0,0,0,.62)');g.addColorStop(.22,'rgba(0,0,0,.12)');g.addColorStop(.48,'rgba(0,0,0,.45)');g.addColorStop(1,'rgba(0,0,0,.86)');c.fillStyle=g;c.fillRect(e.x,e.y,e.w,e.h)}
    else if(e.typ==='znak'){c.translate(e.x,e.y);c.transform(1,0,-.32,1,e.h*.32,0);c.fillStyle=e.kolor;const s=e.h/54;for(let i=0;i<3;i++){c.globalAlpha=e.duzy?1-i*.22:1;c.fillRect(i*24*s,0,14*s,e.h)}}
    else if(e.typ==='tekst'){
      c.fillStyle=e.kolor
      if(e.linii>1){
        c.font=e.waga+' '+e.rozmiar+'px '+e.rodzina
        const slowa=e.tekst.split(/\s+/),wiersze=[''];for(const s of slowa){const proba=wiersze.at(-1)?wiersze.at(-1)+' '+s:s;if(c.measureText(proba).width<=e.w||!wiersze.at(-1))wiersze[wiersze.length-1]=proba;else wiersze.push(s)}
        const pok=wiersze.slice(0,e.linii);if(wiersze.length>e.linii){pok[e.linii-1]+='…';raport.sciete.push(e.rola)}
        for(const [i,t] of pok.entries())wpisz(c,t,e.x,e.y+(i-(pok.length-1)/2)*e.rozmiar*1.25,e.w,e.rozmiar,e.rodzina,e.waga,e.do)
      }else{const w=wpisz(c,e.tekst,e.x,e.y,e.w,e.rozmiar,e.rodzina,e.waga,e.do,1);if(w.ciete)raport.sciete.push(e.rola);else if(w.r<e.rozmiar)raport.zmniejszone.push(e.rola)}
    }
    else if(e.typ==='liczba'){
      // Wielka liczba i mała jednostka w jednym wierszu. Najpierw mierzymy obie, potem zmniejszamy razem, aż się zmieszczą.
      let r=e.rozmiar,szL,szJ
      const mierz=()=>{c.font='800 '+r+'px '+e.rodzina;szL=c.measureText(e.tekst).width;c.font='600 '+Math.round(r*.34)+'px Arial, sans-serif';szJ=e.jednostka?c.measureText(e.jednostka).width+r*.08:0}
      mierz()
      while(szL+szJ>e.w&&r>e.rozmiar*.4){r-=Math.max(1,Math.round(e.rozmiar*.03));mierz()}
      if(szL+szJ>e.w)raport.sciete.push(e.rola);else if(r<e.rozmiar)raport.zmniejszone.push(e.rola)
      c.textAlign='left';c.fillStyle=e.kolor;c.font='800 '+r+'px '+e.rodzina;c.fillText(e.tekst,e.x,e.y)
      if(e.jednostka){c.fillStyle=e.kolorJednostki;c.font='600 '+Math.round(r*.34)+'px Arial, sans-serif';c.fillText(e.jednostka,e.x+szL+r*.08,e.y+r*.2)}
    }
    else if(e.typ==='linia'){c.fillStyle=e.kolor;c.fillRect(e.x,e.y,2,e.h)}
    else if(e.typ==='ramka'){c.beginPath();c.roundRect(e.x,e.y,e.w,e.h,e.r);c.fillStyle=e.kolor;c.fill();if(e.obrys){c.strokeStyle=e.obrys;c.lineWidth=3;c.stroke()}}
    else if(e.typ==='mapa'&&mapa){c.beginPath();c.roundRect(e.x,e.y,e.w,e.h,e.r);c.clip();c.drawImage(mapa,e.x,e.y,e.w,e.h)}
    else if(e.typ==='trasa'){
      const s=Math.min(e.w,e.h)/e.rozmiar,ox=e.x+(e.w-e.rozmiar*s)/2,oy=e.y+(e.h-e.rozmiar*s)/2,sciezka=()=>{c.beginPath();for(const o of e.odcinki)for(const [i,[x,y]] of o.entries())c[i?'lineTo':'moveTo'](ox+x*s,oy+y*s)}
      sciezka();c.strokeStyle=e.obrys;c.lineWidth=e.grubosc+8;c.stroke()
      sciezka();c.strokeStyle=e.kolor;c.lineWidth=e.grubosc;c.stroke()
      const [ax,ay]=e.odcinki[0][0],[bx,by]=e.odcinki.at(-1).at(-1)
      for(const [x,y,pelny] of [[ax,ay,true],[bx,by,false]]){c.beginPath();c.arc(ox+x*s,oy+y*s,e.grubosc*1.15,0,7);c.fillStyle=pelny?e.kolor:e.obrys;c.fill();c.lineWidth=e.grubosc*.45;c.strokeStyle=e.start;c.stroke()}
    }
    else if(e.typ==='slupki'){
      const w=e.wartosci,jest=w.filter(v=>v!==null),min=Math.min(...jest),max=Math.max(...jest),n=w.length,odst=Math.max(3,Math.round(e.w/n*.18)),szer=(e.w-odst*(n-1))/n,hEt=e.etykiety.length?e.rozmiar*1.5:0,hPod=e.rozmiar*1.6,pole=e.h-hEt-hPod
      c.textAlign='center'
      for(const [i,v] of w.entries()){
        const x=e.x+i*(szer+odst),udz=v===null?0:e.odwrotnie?(max-min<1?.7:.35+.65*(max-v)/Math.max(max-min,10)):(max?Math.max(.04,v/max):0),h=Math.round(pole*udz),wyr=e.wyroznione.includes(i)
        if(v===null){c.fillStyle=e.slaby;c.fillRect(x,e.y+hEt+pole-3,szer,3)}
        else{c.fillStyle=wyr?e.kolor:e.slaby;c.beginPath();c.roundRect(x,e.y+hEt+pole-h,szer,h,[Math.min(8,szer/3),Math.min(8,szer/3),0,0]);c.fill();if(e.slaby===e.tusz&&!wyr){c.fillStyle='#000';c.fillRect(x+3,e.y+hEt+pole-h+3,szer-6,h-3)}}
        if(e.etykiety[i]){c.fillStyle=wyr?e.tusz:e.cichy;c.font=(wyr?'700 ':'500 ')+e.rozmiar+'px Arial, sans-serif';c.fillText(e.etykiety[i],x+szer/2,e.y+hEt+pole-h-e.rozmiar*.8)}
        if(e.podpisy[i]){c.fillStyle=e.cichy;c.font='500 '+Math.round(e.rozmiar*.9)+'px Arial, sans-serif';c.fillText(e.podpisy[i],x+szer/2,e.y+e.h-hPod/2+4)}
      }
    }
    else if(e.typ==='pasek'){
      c.beginPath();c.roundRect(e.x,e.y,e.w,e.h,e.h/2);c.fillStyle=e.tlo;c.fill()
      if(e.udzial>0){c.beginPath();c.roundRect(e.x,e.y,Math.max(e.h,e.w*e.udzial),e.h,e.h/2);c.fillStyle=e.kolor;c.fill()}
      // Ulica: domki nad paskiem, zapalone do miejsca, do którego doszła akcja.
      if(e.domki){const n=12,sz=e.w/n;for(let i=0;i<n;i++){const x=e.x+i*sz+sz*.18,w=sz*.64,h=e.h*(1.9+((i*7)%5)*.38),y=e.y-h-e.h*.35;c.fillStyle=(i+.5)/n<=e.udzial?e.kolor:e.tlo;c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y+h*.34);c.lineTo(x+w/2,y);c.lineTo(x+w,y+h*.34);c.lineTo(x+w,y+h);c.closePath();c.fill()}}
    }
    c.restore()
  }
  return raport
}

// ── Plik ──
// Zdjęcie użytkownika wchodzi na kartę wyłącznie jako piksele narysowane na płótnie, więc plik PNG nie niesie metadanych zdjęcia (miejsca, aparatu, daty).
export async function doPng(model,zasoby={},plotno=()=>document.createElement('canvas')){
  if(model.stan!=='gotowa')throw Error(model.powod??'Karta nie jest gotowa.')
  const p=plotno();p.width=model.w;p.height=model.h
  const raport=rysujKarte(p.getContext('2d'),model,zasoby)
  const blob=await new Promise(r=>p.toBlob(r,'image/png'))
  return {blob,raport,nazwa:'biegamy-'+model.rodzaj+'-'+model.format.replace(':','x')+'.png'}
}
// Systemowe udostępnianie: karta nie wychodzi sama. Te funkcje woła dopiero przycisk pod podglądem.
export const plikKarty=({blob,nazwa})=>new File([blob],nazwa,{type:'image/png'})
export const mozeUdostepnic=plik=>typeof navigator!=='undefined'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[plik]})
export const udostepnij=(plik,tytul='BiegaMy')=>navigator.share({files:[plik],title:tytul})
