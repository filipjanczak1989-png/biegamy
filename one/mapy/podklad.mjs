// Podkład mapy online: kafle wektorowe OpenFreeMap rysowane przez MapLibre GL pod płótnem z trasą.
// Domyślnie go nie ma. Biblioteka, styl i pierwszy kafel są pobierane dopiero po zgodzie osoby; do tej chwili moduł nie łączy się z nikim.
// Trasę, znaczniki, luki i zaznaczenie nadal rysuje mapa.mjs: do dostawcy nie trafia nic poza prośbą o kafle okolicy.
const el=(p,t,tekst='',cechy={})=>{const x=document.createElement(t);if(tekst)x.textContent=tekst;for(const [k,v] of Object.entries(cechy))x.setAttribute(k,v);p.append(x);return x}

// Dwie palety: tło ma być spokojne, żeby trasa i jej kolory były pierwszym planem.
export const PALETY={
  jasny:{lad:'#f1efe9',las:'#dde6d6',trawa:'#e4ecdd',osiedle:'#ebe8e1',sport:'#d9e6cf',woda:'#c3d8ea',budynek:'#e2ded5',droga:'#ffffff',obrys:'#d3cec3',glowna:'#fff6dc',obrysGlownej:'#d9c99a',sciezka:'#a8947c',tor:'#b9b6ae',napis:'#55565c',otok:'#f1efe9',wodaNapis:'#5f7f99'},
  ciemny:{lad:'#17181c',las:'#19201b',trawa:'#1a211c',osiedle:'#1b1c21',sport:'#1d2a20',woda:'#0d1721',budynek:'#202228',droga:'#30323a',obrys:'#101115',glowna:'#454851',obrysGlownej:'#101115',sciezka:'#6b6357',tor:'#3a3c44',napis:'#a2a4ad',otok:'#17181c',wodaNapis:'#56728a'}
}
const nazwa=['coalesce',['get','name:pl'],['get','name:latin'],['get','name']]
const szer=(...pary)=>['interpolate',['exponential',1.6],['zoom'],...pary]

// Styl budujemy sami: bez ikon i bez arkusza znaków, więc jedyne adresy to kafle i czcionki dostawcy.
export function styl(d,jasny){
  const k=PALETY[jasny?'jasny':'ciemny'],z='podklad',klasa=(...n)=>['match',['get','class'],n,true,false]
  const linia=(id,filtr,kolor,szerokosc,reszta={})=>({id,type:'line',source:z,'source-layer':'transportation',filter:filtr,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':kolor,'line-width':szerokosc,...reszta.paint},...(reszta.minzoom?{minzoom:reszta.minzoom}:{})})
  const napis=(id,warstwa,filtr,rozmiar,reszta={})=>({id,type:'symbol',source:z,'source-layer':warstwa,...(filtr?{filter:filtr}:{}),...(reszta.minzoom?{minzoom:reszta.minzoom}:{}),...(reszta.maxzoom?{maxzoom:reszta.maxzoom}:{}),
    layout:{'text-field':reszta.tekst??nazwa,'text-font':[reszta.gruba?d.czcionki.gruba:d.czcionki.zwykla],'text-size':rozmiar,'text-max-width':8,...reszta.layout},paint:{'text-color':reszta.kolor??k.napis,'text-halo-color':k.otok,'text-halo-width':1.4}})
  const lokalne=klasa('minor','service'),zbiorcze=klasa('secondary','tertiary'),glowne=klasa('motorway','trunk','primary'),piesze=klasa('path','track')
  return {version:8,name:'BiegaMy '+(jasny?'jasny':'ciemny'),glyphs:d.glify,sources:{[z]:{type:'vector',url:d.zrodlo}},layers:[
    {id:'lad',type:'background',paint:{'background-color':k.lad}},
    {id:'osiedla',type:'fill',source:z,'source-layer':'landuse',filter:klasa('residential','suburb','neighbourhood'),paint:{'fill-color':k.osiedle}},
    {id:'zielen',type:'fill',source:z,'source-layer':'landcover',filter:klasa('grass','farmland'),paint:{'fill-color':k.trawa}},
    {id:'las',type:'fill',source:z,'source-layer':'landcover',filter:klasa('wood'),paint:{'fill-color':k.las}},
    {id:'park',type:'fill',source:z,'source-layer':'park',paint:{'fill-color':k.trawa}},
    {id:'sport',type:'fill',source:z,'source-layer':'landuse',filter:klasa('stadium','pitch','track','playground'),paint:{'fill-color':k.sport}},
    {id:'woda',type:'fill',source:z,'source-layer':'water',paint:{'fill-color':k.woda}},
    {id:'rzeki',type:'line',source:z,'source-layer':'waterway',paint:{'line-color':k.woda,'line-width':szer(8,.6,14,2.4,18,8)}},
    {id:'budynki',type:'fill',source:z,'source-layer':'building',minzoom:14,paint:{'fill-color':k.budynek,'fill-opacity':['interpolate',['linear'],['zoom'],14,0,15,1]}},
    linia('kolej',klasa('rail','transit'),k.tor,szer(10,.6,16,2.2),{minzoom:10,paint:{'line-dasharray':[4,3]}}),
    linia('sciezki',piesze,k.sciezka,szer(12,.7,15,1.3,19,4),{minzoom:12,paint:{'line-dasharray':[2,1.6]}}),
    linia('lokalne-obrys',lokalne,k.obrys,szer(12,.8,14,3.4,18,17),{minzoom:12}),
    linia('zbiorcze-obrys',zbiorcze,k.obrys,szer(9,1.2,14,5.4,18,23),{minzoom:9}),
    linia('glowne-obrys',glowne,k.obrysGlownej,szer(6,1.2,14,7,18,28)),
    linia('lokalne',lokalne,k.droga,szer(12,.3,14,2.2,18,14),{minzoom:12}),
    linia('zbiorcze',zbiorcze,k.droga,szer(9,.6,14,4,18,20),{minzoom:9}),
    linia('glowne',glowne,k.glowna,szer(6,.6,14,5.4,18,25)),
    napis('wody','water_name',null,12,{kolor:k.wodaNapis,minzoom:11,layout:{'text-letter-spacing':.08}}),
    napis('ulice','transportation_name',null,['interpolate',['linear'],['zoom'],14,10.5,18,13],{minzoom:14,layout:{'symbol-placement':'line','text-letter-spacing':.03}}),
    napis('szczyty','mountain_peak',null,11,{minzoom:11,tekst:['concat',nazwa,'\n',['to-string',['get','ele']],' m'],layout:{'text-anchor':'top'}}),
    napis('dzielnice','place',klasa('suburb','neighbourhood','quarter','hamlet','isolated_dwelling'),11.5,{minzoom:12,layout:{'text-transform':'uppercase','text-letter-spacing':.1}}),
    napis('wsie','place',klasa('village'),12.5,{minzoom:9}),
    napis('miasta','place',klasa('city','town'),['interpolate',['linear'],['zoom'],6,12,12,17],{gruba:true})
  ]}
}

// Treść zgody. Jedno miejsce prawdy: okno, dokumentacja i test czytają to samo.
export const objasnienie=d=>({
  tytul:'Pokazać podkład mapy?',
  teraz:'Teraz mapa jest prywatna. Rysuje samą trasę, z nikim się nie łączy i działa bez sieci.',
  wstep:'Po włączeniu Twoja przeglądarka pobierze mapę okolicy z bezpłatnej usługi '+d.nazwa+' ('+d.host+'). Dostawca zobaczy:',
  dostaje:['Twój adres IP,','które kwadraty mapy oglądasz: okolicę trasy z dokładnością do około '+String(d.bokKaflaKm).replace('.',',')+' km,','rodzaj przeglądarki i urządzenia.'],
  nieDostaje:'Nie wysyłamy przebiegu trasy, czasów, tętna, nazwy treningu, konta ani strefy prywatnej. Trasę rysuje Twoje urządzenie na pobranym podkładzie.',
  cofniecie:'Zgoda dotyczy tylko podkładu. Cofniesz ją przyciskiem „Prywatna”: mapa przestaje się łączyć od razu.',
  tak:'Zgadzam się, pokaż podkład',nie:'Zostań przy mapie prywatnej'
})

// Zgoda domyślna żyje tylko do zamknięcia strony. Trwały zapis należy do One (zgody osoby) i przychodzi z zewnątrz jako {czy, zapisz}.
let ulotna=false
export const zgodaUlotna={czy:()=>ulotna,zapisz:v=>{ulotna=!!v}}

let ladowanie=null
const wczytaj=b=>ladowanie??=new Promise((gotowe,blad)=>{
  el(document.head,'link','',{rel:'stylesheet',href:b.arkusz})
  const s=el(document.head,'script','',{src:b.skrypt})
  s.onload=()=>{globalThis.maplibregl.setWorkerUrl(new URL(b.robotnik,location.href).href);gotowe(globalThis.maplibregl)}
  s.onerror=()=>{ladowanie=null;s.remove();blad(Error('Biblioteki map nie ma na tym serwerze.'))}
})

// Tło: MapLibre bez własnej obsługi gestów. Kamerę dostaje od mapy trasy przy każdym malowaniu, więc oba obrazy zawsze się zgadzają.
export async function tloOnline(pojemnik,{biblioteka,dostawca:d,jasny,naGotowe,naBlad,cierpliwosc=12000}){
  const ml=await wczytaj(biblioteka)
  let motyw=jasny,widac=false,koniec=false,kafli=0
  const host=d.host,swoj=location.host
  // MapLibre nadaje swojemu pojemnikowi własne pozycjonowanie, więc dostaje osobny element wypełniający warstwę tła.
  pojemnik.replaceChildren()
  const m=new ml.Map({container:el(pojemnik,'div','',{class:'mapa-tlo-ml'}),style:styl(d,jasny),center:[0,0],zoom:1,interactive:false,attributionControl:false,maxZoom:24,renderWorldCopies:false,fadeDuration:0,pitchWithRotate:false,
    // Żadna prośba nie wyjdzie poza dostawcę, żadna nie niesie adresu strony ani ciasteczek.
    transformRequest:url=>{const u=new URL(url,location.href);return u.host===host||u.host===swoj?{url,referrerPolicy:'no-referrer',credentials:'omit'}:{url:location.origin+'/odmowa-podkladu'}}})
  const zegar=setTimeout(()=>{if(!kafli&&!koniec)naBlad?.('Dostawca mapy nie odpowiada. Zostaje mapa prywatna.')},cierpliwosc)
  m.on('data',e=>{if(e.dataType==='source'&&e.tile){kafli++;if(!widac){widac=true;naGotowe?.()}}})
  m.on('error',e=>{if(!kafli&&/webgl/i.test(e.error?.message??''))naBlad?.('To urządzenie nie narysuje podkładu. Zostaje mapa prywatna.')})
  return {
    kamera({lat,lon},zoom,jasnyTeraz){
      if(koniec)return false
      if(jasnyTeraz!==motyw){motyw=jasnyTeraz;m.setStyle(styl(d,motyw))}
      m.jumpTo({center:[lon,lat],zoom})
      m.redraw()
      return widac
    },
    wymiar:()=>m.resize(),
    stan:()=>({kafli,widac,zoom:m.getZoom(),srodek:m.getCenter().toArray(),styl:m.getStyle()?.name??null}),
    rzut:(lat,lon)=>{const q=m.project([lon,lat]);return [q.x,q.y]},
    zniszcz(){koniec=true;clearTimeout(zegar);m.remove();pojemnik.replaceChildren()}
  }
}

// Przełącznik trybu z oknem zgody. Tryb prywatny jest domyślny i nie ładuje biblioteki ani niczego od dostawcy.
export function sterowaniePodkladem(mapa,{biblioteka,dostawca,zgoda=zgodaUlotna,tryb='prywatna',naZmiane}){
  const rama=mapa.rama,grupa=el(rama,'div','',{class:'mapa-tryb',role:'group','aria-label':'Podkład mapy'})
  const bP=el(grupa,'button','Prywatna',{type:'button','aria-pressed':'true',title:'Sama trasa, bez połączeń zewnętrznych'}),bO=el(grupa,'button','Z podkładem',{type:'button','aria-pressed':'false',title:'Mapa okolicy z OpenFreeMap'})
  const podpis=el(rama,'p','',{class:'mapa-podpis',hidden:''}),stan=el(mapa.host,'p','',{class:'mapa-stan',role:'status'})
  mapa.host.insertBefore(stan,rama.nextSibling)
  let d=null,tlo=null,teraz='prywatna',okno=null,zajety=false
  const opisz=(tekst)=>{stan.textContent=tekst;bP.setAttribute('aria-pressed',teraz==='prywatna');bO.setAttribute('aria-pressed',teraz==='online');podpis.hidden=teraz!=='online';naZmiane?.(teraz)}
  const PRYWATNA='Mapa prywatna: sama trasa, bez połączeń zewnętrznych. Działa bez sieci.'
  function prywatna(powod){
    tlo?.zniszcz();tlo=null;teraz='prywatna'
    mapa.ustaw({tlo:null})
    opisz(powod?powod+' '+PRYWATNA:PRYWATNA)
  }
  async function online(){
    if(zajety||teraz==='online')return
    zajety=true
    try{
      d??=typeof dostawca==='string'?await (await fetch(dostawca)).json():dostawca
      if(!zgoda.czy()&&!await zapytaj(d)){opisz(PRYWATNA);return}
      zgoda.zapisz(true)
      stan.textContent='Łączę z '+d.nazwa+'…'
      if(!podpis.children.length)for(const [i,x] of d.podpis.entries()){if(i)podpis.append(' · ');el(podpis,'a',x.tekst,{href:x.adres,target:'_blank',rel:'noopener noreferrer'})}
      tlo=await tloOnline(mapa.tlo,{biblioteka,dostawca:d,jasny:mapa.stan().jasny,naGotowe:()=>mapa.ustaw({}),naBlad:prywatna})
      teraz='online'
      mapa.ustaw({tlo})
      opisz('Podkład: '+d.nazwa+'. Dostawca widzi Twój adres IP i oglądaną okolicę; trasy nie dostaje.')
    }catch(e){prywatna(e.message||'Nie udało się włączyć podkładu.')}
    finally{zajety=false}
  }
  function zapytaj(d){
    const o=objasnienie(d)
    okno=el(rama.ownerDocument.body,'dialog','',{class:'mapa-zgoda','aria-labelledby':'mapa-zgoda-tytul'})
    el(okno,'h2',o.tytul,{id:'mapa-zgoda-tytul'});el(okno,'p',o.teraz);el(okno,'p',o.wstep)
    const lista=el(okno,'ul');for(const x of o.dostaje)el(lista,'li',x)
    el(okno,'p',o.nieDostaje);el(okno,'p',o.cofniecie)
    const przyciski=el(okno,'div','',{class:'mapa-zgoda-przyciski'}),nie=el(przyciski,'button',o.nie,{type:'button',value:'nie',autofocus:''}),tak=el(przyciski,'button',o.tak,{type:'button',value:'tak',class:'mapa-zgoda-tak'})
    return new Promise(wynik=>{
      nie.onclick=()=>okno.close('nie');tak.onclick=()=>okno.close('tak')
      okno.addEventListener('close',()=>{const w=okno.returnValue==='tak';okno.remove();okno=null;wynik(w)},{once:true})
      okno.showModal()
    })
  }
  bP.onclick=()=>{zgoda.zapisz(false);prywatna()}
  bO.onclick=online
  opisz(PRYWATNA)
  if(tryb==='online')online()
  return {tryb:()=>teraz,online,prywatna,stan:()=>({tryb:teraz,tlo:tlo?.stan()??null}),rzut:(lat,lon)=>tlo?.rzut(lat,lon)??null,zniszcz(){okno?.close('nie');tlo?.zniszcz();tlo=null;grupa.remove();podpis.remove();stan.remove()}}
}
