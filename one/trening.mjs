// Trening ze strukturą: kroki, powtórzenia, serie w seriach, przerwy i zakresy intensywności. Same obliczenia, bez bazy, zegara i ekranu,
// więc ten sam kod liczy podgląd w przeglądarce i sprawdza zapis na serwerze. Opis: dokumenty/WORKOUT-BUILDER.md.
// Zasada: suma jest pełna tylko wtedy, gdy każda część ma tę miarę. Inaczej mówi, czego brakuje, i jest dolną granicą.
function wymagaj(ok,opis='Sprawdź budowę treningu.'){
  if(!ok)throw Object.assign(Error(opis),{kod:400})
}
// rola decyduje o podziale na część główną. plaski to nazwa odcinka w dotychczasowym zapisie planu. poziom to umowna wysokość na wykresie.
export const KROKI=Object.freeze({
  'Rozgrzewka':{rola:'rozgrzewka',plaski:'Rozgrzewka',poziom:1},'Schłodzenie':{rola:'schlodzenie',plaski:'Schłodzenie',poziom:1},
  'Spokojny':{rola:'praca',plaski:'Bieg',poziom:2},'Bieg':{rola:'praca',plaski:'Bieg',poziom:null},'Ciągły':{rola:'praca',plaski:'Bieg',poziom:3},
  'Progresja':{rola:'praca',plaski:'Progresja',poziom:3},'Interwał':{rola:'praca',plaski:'Interwał',poziom:5},'Fartlek':{rola:'praca',plaski:'Fartlek',poziom:4},
  'Rytm':{rola:'praca',plaski:'Interwał',poziom:5},'Przebieżka':{rola:'praca',plaski:'Interwał',poziom:5},'Podbieg':{rola:'praca',plaski:'Podbieg',poziom:5},
  'Zbieg':{rola:'praca',plaski:'Bieg',poziom:3},'Marsz':{rola:'praca',plaski:'Marsz',poziom:1},
  'Trucht':{rola:'przerwa',plaski:'Bieg',poziom:1},'Przerwa':{rola:'przerwa',plaski:'Przerwa',poziom:0}})
// od i do w podanej jednostce. Przy tempie i czasie mniejsza liczba znaczy szybciej, więc „od” to szybsza granica.
export const CELE=Object.freeze({
  czas:{nazwa:'Czas odcinka',jednostka:'s',min:1,max:172800},tempo:{nazwa:'Tempo',jednostka:'s/km',min:120,max:1800},predkosc:{nazwa:'Prędkość',jednostka:'km/h',min:1,max:80,ulamek:true},
  tetno:{nazwa:'Tętno',jednostka:'ud/min',min:40,max:230},strefa:{nazwa:'Strefa',jednostka:'',min:1,max:5},moc:{nazwa:'Moc',jednostka:'W',min:20,max:2500},
  kadencja:{nazwa:'Kadencja',jednostka:'/min',min:20,max:300},rpe:{nazwa:'Odczuwany wysiłek',jednostka:'/10',min:1,max:10},
  procentTempa:{nazwa:'Prędkość progowa',jednostka:'%',min:30,max:200},procentTetna:{nazwa:'Tętno progowe',jednostka:'%',min:30,max:130},procentMocy:{nazwa:'Moc progowa',jednostka:'%',min:20,max:300},
  samopoczucie:{nazwa:'Na samopoczucie',jednostka:''}})
export const GRANICE=Object.freeze({glebokosc:3,krokow:20,powtorzen:100,odcinkow:60,segmentow:500,znakow:3000})
const zwykly=o=>o&&Object.getPrototypeOf(o)===Object.prototype
const calkowita=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
const tylko=(o,...pola)=>Object.keys(o).every(k=>pola.includes(k))
const jestBlok=k=>Object.hasOwn(k,'powtorz')

function sprawdzKrok(k,przerwa=false){
  wymagaj(zwykly(k)&&tylko(k,'rodzaj','metry','sekundy','cel','uwagi')&&typeof k.rodzaj==='string'&&Object.hasOwn(KROKI,k.rodzaj))
  wymagaj(!(Object.hasOwn(k,'metry')&&Object.hasOwn(k,'sekundy')),'Część treningu ma dystans albo czas, nie oba naraz.')
  if(Object.hasOwn(k,'metry'))wymagaj(calkowita(k.metry,1,1000000))
  if(Object.hasOwn(k,'sekundy'))wymagaj(calkowita(k.sekundy,1,172800))
  if(przerwa)wymagaj(['Trucht','Przerwa','Marsz'].includes(k.rodzaj),'Przerwa to trucht, marsz albo postój.')
  if(k.rodzaj==='Przerwa')wymagaj(!Object.hasOwn(k,'metry')&&!k.cel,'Postój ma tylko czas.')
  if(Object.hasOwn(k,'uwagi'))wymagaj(typeof k.uwagi==='string'&&k.uwagi.trim()===k.uwagi&&k.uwagi.length>0&&k.uwagi.length<=120&&!/[\u0000-\u001f\u007f]/.test(k.uwagi))
  if(Object.hasOwn(k,'cel')){
    const c=k.cel
    wymagaj(zwykly(c)&&typeof c.miara==='string'&&Object.hasOwn(CELE,c.miara))
    if(c.miara==='samopoczucie')return wymagaj(tylko(c,'miara'))
    const g=CELE[c.miara],liczba=n=>g.ulamek?typeof n==='number'&&Number.isFinite(n)&&n>=g.min&&n<=g.max&&Math.round(n*10)===n*10:calkowita(n,g.min,g.max)
    wymagaj(tylko(c,'miara','od','do','zmiana')&&liczba(c.od)&&liczba(c.do),'Sprawdź zakres intensywności.')
    // zmiana: od pierwszej do drugiej wartości w trakcie części, a nie dowolnie pomiędzy.
    wymagaj(c.zmiana===undefined?c.od<=c.do:c.zmiana===true&&c.od!==c.do,'Zakres zaczyna się od mniejszej liczby.')
    if(c.miara==='czas')wymagaj(!!k.metry&&tempoOk(c.od/k.metry*1000)&&tempoOk(c.do/k.metry*1000)&&!c.zmiana,'Czas odcinka nie zgadza się z dystansem.')
  }
}
const tempoOk=t=>t>=120&&t<=1800
export function sprawdzBudowe(b){
  wymagaj(zwykly(b)&&tylko(b,'kroki')&&JSON.stringify(b).length<=GRANICE.znakow)
  const lista=(l,poziom)=>{
    wymagaj(Array.isArray(l)&&l.length>0&&l.length<=GRANICE.krokow)
    for(const k of l){
      wymagaj(zwykly(k))
      if(!jestBlok(k)){sprawdzKrok(k);continue}
      wymagaj(poziom<GRANICE.glebokosc&&tylko(k,'powtorz','kroki','przerwa')&&calkowita(k.powtorz,2,GRANICE.powtorzen))
      if(Object.hasOwn(k,'przerwa'))sprawdzKrok(k.przerwa,true)
      lista(k.kroki,poziom+1)
    }
  }
  lista(b.kroki,0)
  wymagaj(ile(b.kroki)<=GRANICE.segmentow,'Trening ma za dużo części.')
  return b
}
const ile=l=>l.reduce((n,k)=>n+(jestBlok(k)?k.powtorz*ile(k.kroki)+(k.przerwa?k.powtorz-1:0):1),0)

// Każda część po kolei, z miejscem w serii. Przerwa stoi tylko między powtórzeniami, po ostatnim jej nie ma.
function rozwin(l,sciezka=[],przerwa=false){
  return l.flatMap(k=>jestBlok(k)?Array.from({length:k.powtorz},(_,i)=>[...rozwin(k.kroki,[...sciezka,[i+1,k.powtorz]]),
    ...(k.przerwa&&i<k.powtorz-1?[{k:k.przerwa,sciezka:[...sciezka,[i+1,k.powtorz]],przerwa:true}]:[])]).flat():[{k,sciezka,przerwa}])
}
// Tempo części w s/km jako [szybsze, wolniejsze]. prog: tempo progowe osoby, potrzebne tylko do procentów.
export function tempoKroku(k,prog=null){
  const c=k.cel
  if(!c)return null
  const para=(a,b)=>c.zmiana?[(a+b)/2,(a+b)/2]:[Math.min(a,b),Math.max(a,b)]
  if(c.miara==='tempo')return para(c.od,c.do)
  if(c.miara==='czas')return para(c.od/k.metry*1000,c.do/k.metry*1000)
  if(c.miara==='predkosc')return para(3600/c.do,3600/c.od)
  if(c.miara==='procentTempa'&&prog)return para(prog/c.do*100,prog/c.od*100)
  return null
}
function miara(k,prog){
  if(k.rodzaj==='Przerwa')return {metry:[0,0],sekundy:k.sekundy?[k.sekundy,k.sekundy]:null}
  const t=tempoKroku(k,prog)
  if(k.cel?.miara==='czas')return {metry:[k.metry,k.metry],sekundy:[k.cel.od,k.cel.do]}
  return {metry:k.metry?[k.metry,k.metry]:k.sekundy&&t?[k.sekundy/t[1]*1000,k.sekundy/t[0]*1000]:null,
    sekundy:k.sekundy?[k.sekundy,k.sekundy]:k.metry&&t?t.map(x=>x*k.metry/1000):null}
}
const zlicz=(l,pole)=>{
  const jest=l.filter(x=>x.m[pole]),bez=l.filter(x=>!x.m[pole])
  return {od:Math.round(jest.reduce((n,x)=>n+x.m[pole][0],0)),do:Math.round(jest.reduce((n,x)=>n+x.m[pole][1],0)),pelne:!bez.length,...(bez.length?{bez:[...new Set(bez.map(x=>nazwaKroku(x.k)))]}:{})}
}
// Wysokość na wykresie z zadanej intensywności, a bez niej z rodzaju części. Wtedy jest umowna.
export function poziomKroku(k,prog=null){
  const c=k.cel,proc=p=>p<80?1:p<90?2:p<97?3:p<=103?4:5
  if(c?.miara==='strefa')return {poziom:Math.round((c.od+c.do)/2)}
  if(c?.miara==='rpe')return {poziom:Math.ceil((c.od+c.do)/4)}
  if(c?.miara==='procentTempa'||c?.miara==='procentMocy')return {poziom:proc((c.od+c.do)/2)}
  const t=prog&&tempoKroku(k,prog)
  if(t)return {poziom:proc(prog/((t[0]+t[1])/2)*100)}
  return {poziom:KROKI[k.rodzaj].poziom,poziomZRodzaju:true}
}
// odniesienie: {prog, spokojne} w s/km, z profilu osoby. waga: punkty za minutę dla rodzaju treningu (forma.mjs).
export function podsumuj(b,{prog=null,spokojne=null,waga=null}={}){
  const l=rozwin(b.kroki).map(x=>({...x,m:miara(x.k,prog),rola:x.przerwa?'przerwa':KROKI[x.k.rodzaj].rola}))
  const pracy=l.filter(x=>x.rola==='praca'),odpoczynku=l.filter(x=>x.rola==='przerwa')
  // Część główna: wszystko z powtórzeń, a bez powtórzeń każda praca poza rozgrzewką, schłodzeniem i spokojnym biegiem.
  const wSerii=l.filter(x=>x.sciezka.length),glowne=wSerii.length?wSerii:l.filter(x=>x.rola==='praca'&&!['Spokojny','Marsz'].includes(x.k.rodzaj))
  const dystans=zlicz(l,'metry'),czas=zlicz(l,'sekundy'),z=(f,pole)=>zlicz(glowne.filter(f),pole)
  // Szacunek stoi osobno i powstaje tylko wtedy, gdy tempo spokojne osoby wypełnia wszystkie luki. Sumy wyżej się od niego nie zmieniają.
  const lekkie=x=>['Spokojny','Rozgrzewka','Schłodzenie','Trucht'].includes(x.k.rodzaj)
  const luki=l.filter(x=>!x.m.sekundy||!x.m.metry)
  const dopelnione=spokojne&&luki.length&&luki.every(x=>lekkie(x)&&(x.k.metry||x.k.sekundy))?l.map(x=>x.m.metry&&x.m.sekundy?x:{...x,m:{metry:x.m.metry??[x.k.sekundy/spokojne*1000].flatMap(n=>[n,n]),sekundy:x.m.sekundy??[x.k.metry*spokojne/1000].flatMap(n=>[n,n])}}):null
  const szacunek=dopelnione?{dystans:zlicz(dopelnione,'metry'),czas:zlicz(dopelnione,'sekundy'),tempo:spokojne}:null
  const punkty=waga?czas.pelne?{od:Math.round(czas.od/60*waga),do:Math.round(czas.do/60*waga)}:szacunek?{od:Math.round(szacunek.czas.od/60*waga),do:Math.round(szacunek.czas.do/60*waga),szacunek:true}:null:null
  const poziomy=new Map()
  for(const x of l){
    const {poziom,poziomZRodzaju}=x.przerwa&&x.k.rodzaj==='Przerwa'?{poziom:0}:poziomKroku(x.k,prog),klucz=poziom+'/'+!!poziomZRodzaju
    poziomy.set(klucz,[...(poziomy.get(klucz)??[]),{...x,poziom,poziomZRodzaju}])
  }
  return {dystans,czas,zadany:l.reduce((n,x)=>n+(x.k.metry??0),0)||null,
    glowna:{dystans:z(x=>x.rola!=='przerwa','metry'),zPrzerwami:z(()=>true,'metry'),czas:z(x=>x.rola!=='przerwa','sekundy')},
    powtorzen:wSerii.filter(x=>x.rola==='praca').length,praca:zlicz(pracy,'sekundy'),odpoczynek:zlicz(odpoczynku,'sekundy'),
    intensywnosc:[...poziomy.values()].map(x=>({poziom:x[0].poziom,...(x[0].poziomZRodzaju?{zRodzaju:true}:{}),metry:zlicz(x,'metry'),sekundy:zlicz(x,'sekundy')})).sort((a,b)=>(a.poziom??-1)-(b.poziom??-1)),
    szacunek,obciazenie:punkty}
}
// Dane do narysowania. Szerokość to udział w czasie. Gdy któraś część nie ma czasu, wszystkie szerokości idą z dystansu, a brak obu daje umowną.
export function segmenty(b,{prog=null}={}){
  const l=rozwin(b.kroki).map(x=>({...x,m:miara(x.k,prog)})),sr=p=>p&&(p[0]+p[1])/2
  const zCzasu=l.every(x=>x.m.sekundy),wart=l.map(x=>zCzasu?sr(x.m.sekundy):sr(x.m.metry)||null),znane=wart.filter(Boolean),typowa=znane.length?znane.reduce((a,n)=>a+n,0)/znane.length:1
  const w=wart.map(n=>n??typowa/2),razem=w.reduce((a,n)=>a+n,0)
  return l.map((x,i)=>({nr:i+1,rodzaj:x.k.rodzaj,rola:x.przerwa?'przerwa':KROKI[x.k.rodzaj].rola,metry:x.k.metry??null,sekundy:x.k.sekundy??null,cel:x.k.cel??null,
    szerokosc:Math.round(w[i]/razem*1e5)/1e5,...(wart[i]&&zCzasu?{}:{umowna:true}),...poziomKroku(x.k,prog),miejsce:x.sciezka,etykieta:nazwaKroku(x.k)}))
}

// Dotychczasowy zapis planu: płaska lista, którą znają pomiary, import FIT i zegarek. Serie w seriach rozpisujemy po kolei.
export function odcinkiZBudowy(b){
  sprawdzBudowe(b)
  const dlugosc=k=>k.metry?{metry:k.metry}:k.sekundy?{sekundy:k.sekundy}:wymagaj(false,'Każda część potrzebuje dystansu albo czasu: '+nazwaKroku(k)+'.')
  const cel=k=>{
    const c=k.cel,t=c&&!c.zmiana?tempoKroku(k):c?.zmiana&&c.miara==='tempo'?[Math.min(c.od,c.do),Math.max(c.od,c.do)]:null,od=t&&Math.floor(t[0]),koniec=t&&Math.ceil(t[1]),jedna=c&&c.od===c.do?c.od:null
    return {tempo:od??null,...(t&&koniec>od?{tempoDo:koniec}:{}),...(c?.miara==='strefa'&&jedna?{strefa:jedna}:{}),...(c?.miara==='kadencja'&&jedna?{kadencja:jedna}:{})}
  }
  const krok=k=>({rodzaj:KROKI[k.rodzaj].plaski,...dlugosc(k),powtorzenia:1,przerwa:0,...cel(k)})
  const plaska=l=>l.flatMap(k=>{
    if(!jestBlok(k))return [krok(k)]
    const p=k.przerwa,jeden=k.kroki.length===1&&!jestBlok(k.kroki[0])
    if(jeden&&(!p||p.rodzaj!=='Marsz'&&!p.cel&&(p.metry?p.metry<=100000:p.sekundy)))
      return [{...krok(k.kroki[0]),powtorzenia:k.powtorz,...(p?.metry?{przerwa:p.metry}:p?{[p.rodzaj==='Trucht'?'truchtSek':'postojSek']:p.sekundy}:{})}]
    const srodek=plaska(k.kroki)
    return Array.from({length:k.powtorz},(_,i)=>[...srodek.map(x=>({...x})),...(p&&i<k.powtorz-1?[krok(p)]:[])]).flat()
  })
  const wynik=plaska(b.kroki)
  wymagaj(wynik.length<=GRANICE.odcinkow,'Po rozpisaniu serii trening ma za dużo odcinków.')
  return wynik
}

// Słowa. Ten sam zapis przyjmuje trening-tekst.mjs, więc opis można skopiować, poprawić i wczytać.
const minuty=s=>s>=3600?Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'):Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
export const dystansSlowem=m=>m>=1000?(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km':m+' m'
export const czasSlowem=s=>s<100&&s%60?s+' s':s%60?minuty(s)+' min':s<3600||s%3600?s/60+' min':s/3600+' h'
const zakres=(a,b,f=x=>x)=>a===b?String(f(a)):f(a)+'–'+f(b)
export function celSlowem(k){
  const c=k.cel
  if(!c)return ''
  if(c.miara==='samopoczucie')return 'na samopoczucie'
  if(c.zmiana){const f=c.miara==='tempo'?minuty:x=>x;return ({tempo:'tempo',tetno:'tętno',moc:'moc',predkosc:'prędkość',rpe:'RPE',strefa:'strefa',kadencja:'kadencja'})[c.miara]+' od '+f(c.od)+' do '+f(c.do)+(c.miara==='tempo'?'/km':'')}
  return ({czas:()=>'w '+(c.do<100?zakres(c.od,c.do)+' s':zakres(c.od,c.do,minuty)),tempo:()=>'tempo '+zakres(c.od,c.do,minuty)+'/km',predkosc:()=>zakres(c.od,c.do,n=>n.toLocaleString('pl-PL'))+' km/h',tetno:()=>'tętno '+zakres(c.od,c.do),
    strefa:()=>'strefa '+zakres(c.od,c.do),moc:()=>zakres(c.od,c.do)+' W',kadencja:()=>'kadencja '+zakres(c.od,c.do),rpe:()=>'RPE '+zakres(c.od,c.do),
    procentTempa:()=>zakres(c.od,c.do)+'% prędkości progowej',procentTetna:()=>zakres(c.od,c.do)+'% tętna progowego',procentMocy:()=>zakres(c.od,c.do)+'% mocy progowej'})[c.miara]()
}
const PRZYDOMEK={'Rozgrzewka':'rozgrzewki','Schłodzenie':'schłodzenia','Spokojny':'spokojnie','Bieg':'biegu','Ciągły':'biegu ciągłego','Progresja':'progresji','Interwał':'','Fartlek':'fartleku','Rytm':'rytmu','Przebieżka':'przebieżki','Podbieg':'podbiegu','Zbieg':'zbiegu','Marsz':'marszu','Trucht':'truchtu','Przerwa':'postoju'}
const dlugoscSlowem=k=>k.metry?dystansSlowem(k.metry):k.sekundy?czasSlowem(k.sekundy):'bez długości'
export const nazwaKroku=k=>k.rodzaj==='Interwał'?'Odcinek '+dlugoscSlowem(k):k.rodzaj+' '+dlugoscSlowem(k)
export function opisBudowy(b){
  const krok=k=>[dlugoscSlowem(k),PRZYDOMEK[k.rodzaj],celSlowem(k)].filter(Boolean).join(' ')+(k.uwagi?' „'+k.uwagi+'”':'')
  const blok=k=>{
    const w=k.kroki.length===1&&!jestBlok(k.kroki[0])?krok(k.kroki[0]):'('+k.kroki.map(jeden).join(' + ')+')'
    return k.powtorz+' × '+w+(k.przerwa?', przerwa '+(k.kroki.some(jestBlok)?'między seriami ':'')+krok(k.przerwa):'')
  }
  const jeden=k=>jestBlok(k)?blok(k):krok(k)
  return b.kroki.map(jeden).join(' + ')
}
// Nazwa jednostki w kalendarzu. To propozycja, trener może wybrać inną.
export function typBudowy(b){
  const l=rozwin(b.kroki).filter(x=>!x.przerwa).map(x=>x.k.rodzaj),ma=new Set(l.map(r=>({'Interwał':'Interwały','Podbieg':'Podbiegi','Fartlek':'Fartlek','Progresja':'Progresja','Rytm':'Rytmy','Przebieżka':'Rytmy','Ciągły':'Bieg ciągły'})[r]).filter(Boolean))
  return ma.size>1&&!(ma.size===2&&ma.has('Rytmy'))?'Trening mieszany':[...ma].find(x=>x!=='Rytmy'||ma.size===1)??'Spokojny bieg'
}
