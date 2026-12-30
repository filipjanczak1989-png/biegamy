// Podkład mapy online: kafle wektorowe OpenFreeMap rysowane przez MapLibre GL pod płótnem z trasą.
// Domyślnie go nie ma. Biblioteka, styl i pierwszy kafel są pobierane dopiero po zgodzie osoby; do tej chwili moduł nie łączy się z nikim.
// Trasę, znaczniki, luki i zaznaczenie nadal rysuje mapa.mjs: do dostawcy nie trafia nic poza prośbą o kafle okolicy.
const el=(p,t,tekst='',cechy={})=>{const x=document.createElement(t);if(tekst)x.textContent=tekst;for(const [k,v] of Object.entries(cechy))x.setAttribute(k,v);p.append(x);return x}

// Trzy autorskie style BiegaMy. Tło ma być spokojne, żeby trasa i jej kolory były pierwszym planem.
// NIGHT: grafit, ciemnoszare drogi, stonowana zieleń, głęboki niebieski wód, jasne nazwy ulic. DAY: naturalne jasne tło, wyraźne drogi i ścieżki.
// MINIMAL: sama geometria terenu (woda, zieleń, główne drogi, nazwy miast) w wersji jasnej i ciemnej; do kart i prezentacji.
export const STYLE={
  night:{nazwa:'BiegaMy Night',jasny:false,szczegoly:2,k:{lad:'#1a1b1f',las:'#1b2a21',trawa:'#1d2a22',osiedle:'#1e1f24',sport:'#203427',woda:'#10304b',budynek:'#24262c',droga:'#383a42',obrys:'#111216',glowna:'#4d505b',obrysGlownej:'#111216',sciezka:'#7a705f',tor:'#41444d',napis:'#d9dae0',cichyNapis:'#9c9ea8',otok:'#121317',wodaNapis:'#6f9cc4'}},
  day:{nazwa:'BiegaMy Day',jasny:true,szczegoly:2,k:{lad:'#f5f2ea',las:'#cfe2c3',trawa:'#dcebd0',osiedle:'#efebe2',sport:'#c9e0bb',woda:'#a8cdee',budynek:'#e4dfd4',droga:'#ffffff',obrys:'#c6bfb0',glowna:'#ffefc2',obrysGlownej:'#d2b872',sciezka:'#8a6c4a',tor:'#a9a59b',napis:'#3c3d43',cichyNapis:'#6c6d74',otok:'#f8f6f0',wodaNapis:'#3f6f9b'}},
  'minimal-ciemny':{nazwa:'BiegaMy Minimal',jasny:false,szczegoly:0,k:{lad:'#16171a',las:'#1a231d',trawa:'#1a231d',osiedle:'#16171a',sport:'#1a231d',woda:'#0f2436',budynek:'#16171a',droga:'#2b2d33',obrys:'#16171a',glowna:'#34363d',obrysGlownej:'#16171a',sciezka:'#2b2d33',tor:'#2b2d33',napis:'#8e909a',cichyNapis:'#8e909a',otok:'#16171a',wodaNapis:'#4f7396'}},
  'minimal-jasny':{nazwa:'BiegaMy Minimal',jasny:true,szczegoly:0,k:{lad:'#f6f4ee',las:'#e0ead8',trawa:'#e0ead8',osiedle:'#f6f4ee',sport:'#e0ead8',woda:'#c5dcef',budynek:'#f6f4ee',droga:'#e2ded4',obrys:'#f6f4ee',glowna:'#d6d1c5',obrysGlownej:'#f6f4ee',sciezka:'#e2ded4',tor:'#e2ded4',napis:'#85868d',cichyNapis:'#85868d',otok:'#f6f4ee',wodaNapis:'#6f93b3'}}
}
// Wybór osoby: prywatna, night, day albo minimal. Minimal idzie za motywem aplikacji.
export const WARIANTY=[['prywatna','Prywatna','Sama trasa, bez połączeń zewnętrznych'],['night','Night','Ciemna mapa okolicy'],['day','Day','Jasna mapa okolicy'],['minimal','Minimal','Sama geometria terenu']]
export const wariantStylu=(wybor,jasny)=>wybor==='minimal'?'minimal-'+(jasny?'jasny':'ciemny'):wybor
const nazwa=['coalesce',['get','name:pl'],['get','name:latin'],['get','name']]
const szer=(...pary)=>['interpolate',['exponential',1.6],['zoom'],...pary]

// Styl budujemy sami: bez ikon i bez arkusza znaków, więc jedyne adresy to kafle i czcionki dostawcy.
export function styl(d,wariant){
  const S=STYLE[wariant],k=S.k,z='podklad',pelny=S.szczegoly>0,klasa=(...n)=>['match',['get','class'],n,true,false]
  const linia=(id,filtr,kolor,szerokosc,reszta={})=>({id,type:'line',source:z,'source-layer':'transportation',filter:filtr,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':kolor,'line-width':szerokosc,...reszta.paint},...(reszta.minzoom?{minzoom:reszta.minzoom}:{})})
  const napis=(id,warstwa,filtr,rozmiar,reszta={})=>({id,type:'symbol',source:z,'source-layer':warstwa,...(filtr?{filter:filtr}:{}),...(reszta.minzoom?{minzoom:reszta.minzoom}:{}),...(reszta.maxzoom?{maxzoom:reszta.maxzoom}:{}),
    layout:{'text-field':reszta.tekst??nazwa,'text-font':[reszta.gruba?d.czcionki.gruba:d.czcionki.zwykla],'text-size':rozmiar,'text-max-width':8,...reszta.layout},paint:{'text-color':reszta.kolor??k.cichyNapis,'text-halo-color':k.otok,'text-halo-width':1.5}})
  const lokalne=klasa('minor','service'),zbiorcze=klasa('secondary','tertiary'),glowne=klasa('motorway','trunk','primary'),piesze=klasa('path','track')
  return {version:8,name:S.nazwa+(S.szczegoly?'':S.jasny?' jasny':' ciemny'),glyphs:d.glify,sources:{[z]:{type:'vector',url:d.zrodlo}},layers:[
    {id:'lad',type:'background',paint:{'background-color':k.lad}},
    ...(pelny?[{id:'osiedla',type:'fill',source:z,'source-layer':'landuse',filter:klasa('residential','suburb','neighbourhood'),paint:{'fill-color':k.osiedle}}]:[]),
    {id:'zielen',type:'fill',source:z,'source-layer':'landcover',filter:klasa('grass','farmland'),paint:{'fill-color':k.trawa,'fill-opacity':pelny?1:.6}},
    {id:'las',type:'fill',source:z,'source-layer':'landcover',filter:klasa('wood'),paint:{'fill-color':k.las}},
    {id:'park',type:'fill',source:z,'source-layer':'park',paint:{'fill-color':k.trawa}},
    {id:'sport',type:'fill',source:z,'source-layer':'landuse',filter:klasa('stadium','pitch','track','playground'),paint:{'fill-color':k.sport}},
    {id:'woda',type:'fill',source:z,'source-layer':'water',paint:{'fill-color':k.woda}},
    {id:'rzeki',type:'line',source:z,'source-layer':'waterway',paint:{'line-color':k.woda,'line-width':szer(8,.6,14,2.4,18,8)}},
    ...(pelny?[{id:'budynki',type:'fill',source:z,'source-layer':'building',minzoom:14,paint:{'fill-color':k.budynek,'fill-opacity':['interpolate',['linear'],['zoom'],14,0,15,1]}},
      linia('kolej',klasa('rail','transit'),k.tor,szer(10,.6,16,2.2),{minzoom:10,paint:{'line-dasharray':[4,3]}}),
      linia('sciezki',piesze,k.sciezka,szer(12,.8,15,1.5,19,4.5),{minzoom:12,paint:{'line-dasharray':[2,1.6]}}),
      linia('lokalne-obrys',lokalne,k.obrys,szer(12,.8,14,3.4,18,17),{minzoom:12}),
      linia('zbiorcze-obrys',zbiorcze,k.obrys,szer(9,1.2,14,5.4,18,23),{minzoom:9}),
      linia('glowne-obrys',glowne,k.obrysGlownej,szer(6,1.2,14,7,18,28)),
      linia('lokalne',lokalne,k.droga,szer(12,.3,14,2.2,18,14),{minzoom:12})]:[]),
    linia('zbiorcze',zbiorcze,k.droga,pelny?szer(9,.6,14,4,18,20):szer(10,.4,14,1.6,18,8),{minzoom:pelny?9:11}),
    linia('glowne',glowne,k.glowna,pelny?szer(6,.6,14,5.4,18,25):szer(6,.5,14,2.6,18,12)),
    ...(pelny?[napis('wody','water_name',null,12,{kolor:k.wodaNapis,minzoom:11,layout:{'text-letter-spacing':.08}}),
      napis('ulice','transportation_name',null,['interpolate',['linear'],['zoom'],14,11,18,13.5],{kolor:k.napis,minzoom:14,layout:{'symbol-placement':'line','text-letter-spacing':.03}}),
      napis('szczyty','mountain_peak',null,11,{minzoom:11,tekst:['concat',nazwa,'\n',['to-string',['get','ele']],' m'],layout:{'text-anchor':'top'}}),
      napis('dzielnice','place',klasa('suburb','neighbourhood','quarter','hamlet','isolated_dwelling'),11.5,{minzoom:12,layout:{'text-transform':'uppercase','text-letter-spacing':.1}}),
      napis('wsie','place',klasa('village'),12.5,{minzoom:9})]:[]),
    napis('miasta','place',klasa('city','town'),pelny?['interpolate',['linear'],['zoom'],6,12,12,17]:13,{gruba:pelny,kolor:pelny?k.napis:k.cichyNapis,...(pelny?{}:{maxzoom:13})})
  ]}
}

// Treść zgody. Jedno miejsce prawdy: okno, dokumentacja i test czytają to samo.
export const objasnienie=d=>({
  tytul:'Pokazać podkład mapy?',
  teraz:'Teraz mapa jest prywatna. Rysuje samą trasę, z nikim się nie łączy i działa bez sieci.',
  wstep:'Po włączeniu Twoja przeglądarka pobierze mapę okolicy z bezpłatnej usługi '+d.nazwa+' ('+d.host+'). Dostawca zobaczy:',
  dostaje:['Twój adres IP,','które kwadraty mapy i kroje pisma pobierasz: okolicę trasy z dokładnością do około '+String(d.bokKaflaKm).replace('.',',')+' km,','rodzaj przeglądarki i urządzenia.'],
  pamiec:'Pobrane kwadraty przeglądarka trzyma w zwykłej pamięci podręcznej, jak obrazki z każdej strony. Pobieramy tylko to, co widać na ekranie: żadnego pobierania na zapas.',
  nieDostaje:'Nie wysyłamy przebiegu trasy, czasów, tętna, nazwy treningu, konta ani strefy prywatnej. Trasę rysuje Twoje urządzenie na pobranym podkładzie.',
  cofniecie:'Zgoda dotyczy tylko podkładu. Cofniesz ją przyciskiem „Prywatna”: mapa przestaje się łączyć od razu.',
  tak:'Zgadzam się, pokaż podkład',nie:'Zostań przy mapie prywatnej'
})

// Zgoda domyślna żyje tylko do zamknięcia strony. Trwały zapis należy do One (zgody osoby) i przychodzi z zewnątrz jako {czy, zapisz}.
let ulotna=false
export const zgodaUlotna={czy:()=>ulotna,zapisz:v=>{ulotna=!!v}}

let ladowanie=null
// Wspólne wczytanie biblioteki: mapy offline dopinają do niej swój protokół przed pierwszą mapą.
export const bibliotekaMap=b=>wczytaj(b)
const wczytaj=b=>ladowanie??=new Promise((gotowe,blad)=>{
  el(document.head,'link','',{rel:'stylesheet',href:b.arkusz})
  const s=el(document.head,'script','',{src:b.skrypt})
  s.onload=()=>{globalThis.maplibregl.setWorkerUrl(new URL(b.robotnik,location.href).href);gotowe(globalThis.maplibregl)}
  s.onerror=()=>{ladowanie=null;s.remove();blad(Error('Biblioteki map nie ma na tym serwerze.'))}
})

// Tło: MapLibre bez własnej obsługi gestów. Kamerę dostaje od mapy trasy przy każdym malowaniu, więc oba obrazy zawsze się zgadzają.
export async function tloOnline(pojemnik,{biblioteka,dostawca:d,wybor,jasny,naGotowe,naBlad,cierpliwosc=12000,doObrazu=false}){
  const ml=await wczytaj(biblioteka)
  let wariant=wariantStylu(wybor,jasny),widac=false,koniec=false,kafli=0
  const host=d.host,swoj=location.host
  // MapLibre nadaje swojemu pojemnikowi własne pozycjonowanie, więc dostaje osobny element wypełniający warstwę tła.
  pojemnik.replaceChildren()
  const m=new ml.Map({container:el(pojemnik,'div','',{class:'mapa-tlo-ml'}),style:styl(d,wariant),...(doObrazu?{canvasContextAttributes:{preserveDrawingBuffer:true}}:{}),center:[0,0],zoom:1,interactive:false,attributionControl:false,maxZoom:24,renderWorldCopies:false,fadeDuration:0,pitchWithRotate:false,
    // Żadna prośba nie wyjdzie poza dostawcę, żadna nie niesie adresu strony ani ciasteczek.
    transformRequest:url=>{const u=new URL(url,location.href);return u.host===host||u.host===swoj?{url,referrerPolicy:'no-referrer',credentials:'omit'}:{url:location.origin+'/odmowa-podkladu'}}})
  const zegar=setTimeout(()=>{if(!kafli&&!koniec)naBlad?.('Dostawca mapy nie odpowiada. Zostaje mapa prywatna.')},cierpliwosc)
  m.on('data',e=>{if(e.dataType==='source'&&e.tile){kafli++;if(!widac){widac=true;naGotowe?.()}}})
  m.on('error',e=>{if(!kafli&&/webgl/i.test(e.error?.message??''))naBlad?.('To urządzenie nie narysuje podkładu. Zostaje mapa prywatna.')})
  return {
    // Jasność podkładu rozstrzyga o barwach trasy: Night jest ciemny i Day jasny bez względu na motyw aplikacji.
    jasny:motyw=>STYLE[wariantStylu(wybor,motyw)].jasny,
    wybierz(nowy){wybor=nowy},
    obraz:()=>m.getCanvas(),
    kamera({lat,lon},zoom,jasnyTeraz){
      if(koniec)return false
      const teraz=wariantStylu(wybor,jasnyTeraz)
      if(teraz!==wariant){wariant=teraz;m.setStyle(styl(d,wariant))}
      m.jumpTo({center:[lon,lat],zoom})
      m.redraw()
      return widac
    },
    wymiar:()=>m.resize(),
    stan:()=>({kafli,widac,wariant,zoom:m.getZoom(),srodek:m.getCenter().toArray(),styl:m.getStyle()?.name??null}),
    rzut:(lat,lon)=>{const q=m.project([lon,lat]);return [q.x,q.y]},
    zniszcz(){koniec=true;clearTimeout(zegar);m.remove();pojemnik.replaceChildren()}
  }
}

// Przełącznik stylu z oknem zgody. Tryb prywatny jest domyślny i nie ładuje biblioteki ani niczego od dostawcy.
// Wybrany styl wraca po powrocie do treningu (pamiec), ale tylko dopóki trwa zgoda.
// Podkład z urządzenia nie ma dostawcy, który cokolwiek widzi, więc opis jest inny niż dla mapy online.
const opisPodkladu=(d,wybor)=>d.offline?d.nazwa+', styl '+STYLE[wariantStylu(wybor,true)].nazwa+'. Z pamięci urządzenia, bez połączeń zewnętrznych.':'Podkład: '+d.nazwa+', styl '+STYLE[wariantStylu(wybor,true)].nazwa+'. Dostawca widzi Twój adres IP i oglądaną okolicę; trasy nie dostaje.'
export function sterowaniePodkladem(mapa,{biblioteka,dostawca,zgoda=zgodaUlotna,tryb,pamiec=null,naZmiane}){
  const rama=mapa.rama,grupa=el(rama,'div','',{class:'mapa-tryb',role:'group','aria-label':'Styl mapy'}),guziki=new Map
  for(const [id,napis,opis] of WARIANTY){const b=el(grupa,'button',napis,{type:'button','aria-pressed':'false',title:opis});guziki.set(id,b);b.onclick=()=>id==='prywatna'?(zgoda.zapisz(false),prywatna()):online(id)}
  const podpis=el(rama,'p','',{class:'mapa-podpis',hidden:''}),stan=el(mapa.host,'p','',{class:'mapa-stan',role:'status'})
  mapa.host.insertBefore(stan,rama.nextSibling)
  let d=null,tlo=null,teraz='prywatna',okno=null,zajety=false
  const opisz=(tekst)=>{stan.textContent=tekst;for(const [id,b] of guziki)b.setAttribute('aria-pressed',id===teraz);podpis.hidden=teraz==='prywatna';pamiec?.set('styl',teraz);naZmiane?.(teraz)}
  const PRYWATNA='Mapa prywatna: sama trasa, bez połączeń zewnętrznych. Działa bez sieci.'
  function prywatna(powod){
    tlo?.zniszcz();tlo=null;teraz='prywatna'
    mapa.ustaw({tlo:null})
    opisz(powod?powod+' '+PRYWATNA:PRYWATNA)
  }
  async function online(wybor='night'){
    if(zajety)return
    if(tlo){tlo.wybierz(wybor);teraz=wybor;mapa.ustaw({});opisz(opisPodkladu(d,wybor));return}
    zajety=true
    try{
      d??=typeof dostawca==='string'?await (await fetch(dostawca)).json():dostawca
      if(!zgoda.czy()&&!await zapytaj(d)){opisz(PRYWATNA);return}
      zgoda.zapisz(true)
      stan.textContent=d.offline?'Otwieram mapę z urządzenia…':'Łączę z '+d.nazwa+'…'
      if(!podpis.children.length)for(const [i,x] of d.podpis.entries()){if(i)podpis.append(' · ');el(podpis,'a',x.tekst,{href:x.adres,target:'_blank',rel:'noopener noreferrer'})}
      tlo=await tloOnline(mapa.tlo,{biblioteka,dostawca:d,wybor,jasny:mapa.stan().motywJasny,naGotowe:()=>mapa.ustaw({}),naBlad:prywatna})
      teraz=wybor
      mapa.ustaw({tlo})
      opisz(opisPodkladu(d,wybor))
    }catch(e){prywatna(e.message||'Nie udało się włączyć podkładu.')}
    finally{zajety=false}
  }
  function zapytaj(d){
    const o=objasnienie(d)
    okno=el(rama.ownerDocument.body,'dialog','',{class:'mapa-zgoda','aria-labelledby':'mapa-zgoda-tytul'})
    el(okno,'h2',o.tytul,{id:'mapa-zgoda-tytul'});el(okno,'p',o.teraz);el(okno,'p',o.wstep)
    const lista=el(okno,'ul');for(const x of o.dostaje)el(lista,'li',x)
    el(okno,'p',o.nieDostaje);el(okno,'p',o.pamiec);el(okno,'p',o.cofniecie)
    const przyciski=el(okno,'div','',{class:'mapa-zgoda-przyciski'}),nie=el(przyciski,'button',o.nie,{type:'button',value:'nie',autofocus:''}),tak=el(przyciski,'button',o.tak,{type:'button',value:'tak',class:'mapa-zgoda-tak'})
    return new Promise(wynik=>{
      nie.onclick=()=>okno.close('nie');tak.onclick=()=>okno.close('tak')
      okno.addEventListener('close',()=>{const w=okno.returnValue==='tak';okno.remove();okno=null;wynik(w)},{once:true})
      okno.showModal()
    })
  }
  // Powrót do treningu: wraca ostatni styl, ale parametr ani pamięć nie zastępują zgody. Bez niej padnie pytanie.
  const start=tryb??pamiec?.get('styl')
  opisz(PRYWATNA)
  if(start&&start!=='prywatna'&&guziki.has(start))online(start)
  return {tryb:()=>teraz,online,prywatna,stan:()=>({tryb:teraz,tlo:tlo?.stan()??null}),rzut:(lat,lon)=>tlo?.rzut(lat,lon)??null,zniszcz(){okno?.close('nie');tlo?.zniszcz();tlo=null;grupa.remove();podpis.remove();stan.remove()}}
}
