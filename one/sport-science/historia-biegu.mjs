// Jeden bieg na tle wcześniejszych biegów tej samej osoby. Wybór podobnych jest jawny: każdy kandydat ma powód, a niesprawiedliwe porównanie ma ostrzeżenie.
// Zmiana liczby to fakt. To, czy jest z niej „forma”, pozostaje hipotezą i nigdy nie powstaje z jednej pary biegów.
import {metryTreningu,czasTreningu,ruchTreningu,tempoOkresu,zPlanu} from '../rodzaje.mjs'
import {naDystansie,sezon} from '../rekordy.mjs'
import {srodowisko} from './srodowisko.mjs'
import {fakt,zapisz,mediana,sr} from './fakty-biegu.mjs'
// dystans i czas: jak bardzo mogą się różnić biegi, które nazywamy podobnymi. tyle: różnica tempa, której nie nazywamy zmianą (s/km). To umowy.
export const PODOBIENSTWO=Object.freeze({dystans:.15,bardzo:.05,podejsciaNaKm:5,tyle:3,najwyzej:5,tetnoTempo:.03,biegowDoTrendu:4})
const dodaj=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*864e5).toISOString().slice(0,10),klucz=w=>w.klucz??w.dostawca+'/'+w.id
const LATWE=new Set(['Spokojny','Regeneracja','Długi']),MOCNE=new Set(['Start','Tempo','Interwały','Rytmy','Podbiegi','Progresja','Fartlek'])
const tempoW=(w,podstawa)=>(podstawa==='ruch'?ruchTreningu(w):czasTreningu(w))/metryTreningu(w)*1000
// Czy wolno porównać tempo dwóch biegów. Zwraca listę przeszkód; pusta znaczy: wolno.
export function przeszkody(a,b){
  const w=[],sa=srodowisko(a),sb=srodowisko(b),ra=a.rodzaj?zPlanu(a.rodzaj):null,rb=b.rodzaj?zPlanu(b.rodzaj):null
  if(a.grupa!==b.grupa)w.push('to różne sporty')
  if((sa==='bieżnia')!==(sb==='bieżnia'))w.push('jeden bieg był na bieżni, a drugi nie')
  if(ra&&rb&&(LATWE.has(ra)&&MOCNE.has(rb)||MOCNE.has(ra)&&LATWE.has(rb)))w.push('jeden był spokojny, a drugi mocny')
  if(a.doWyjasnienia||b.doWyjasnienia)w.push('dystans jednego z nich czeka na potwierdzenie')
  const pa=a.pomiary?.podejscia,pb=b.pomiary?.podejscia
  if(Number.isFinite(pa)&&Number.isFinite(pb)&&Math.abs(pa/a.metry-pb/b.metry)*1000>PODOBIENSTWO.podejsciaNaKm)w.push('trasy mają różne podbiegi')
  return w
}
// Trasę rozpoznaje prywatny indeks mapy na urządzeniu osoby. Tu przychodzi tylko jej znak. Bez niego mówimy, że nie wiemy.
export function podobneBiegi(bieg,wpisy,{trasa=false}={}){
  const m=metryTreningu(bieg),l=[]
  if(m===null||czasTreningu(bieg)===null)return []
  for(const w of wpisy){
    if(klucz(w)===klucz(bieg)||w.grupa!==bieg.grupa||!(w.utc<bieg.utc))continue
    const x=metryTreningu(w);if(x===null||czasTreningu(w)===null)continue
    const r=Math.abs(x-m)/m;if(r>PODOBIENSTWO.dystans)continue
    if(trasa&&(!bieg.trasa||w.trasa!==bieg.trasa))continue
    const ten=bieg.rodzaj&&w.rodzaj&&zPlanu(w.rodzaj)===zPlanu(bieg.rodzaj),powody=[(r<=PODOBIENSTWO.bardzo?'prawie ten sam':'zbliżony')+' dystans',...(ten?['ten sam rodzaj']:[]),...(bieg.trasa&&w.trasa===bieg.trasa?['ta sama trasa']:[])]
    l.push({wpis:w,powody,przeszkody:przeszkody(bieg,w),ocena:(1-r/PODOBIENSTWO.dystans)*2+(ten?2:bieg.rodzaj&&w.rodzaj?-1:0)+(bieg.trasa&&w.trasa===bieg.trasa?2:0)-przeszkody(bieg,w).length*3-(bieg.utc-w.utc)/864e5/365})
  }
  return l.sort((a,b)=>b.ocena-a.ocena||b.wpis.utc-a.wpis.utc)
}
const OKNA=d=>{const r=+d.slice(0,4),m=d.slice(0,7),pm=dodaj(m+'-01',-1).slice(0,7),rokTemu=(x,o)=>{const y=(+x.slice(0,4)-o)+x.slice(4);return y.endsWith('02-29')&&Number.isNaN(Date.parse(y))||new Date(y+'T00:00:00Z').toISOString().slice(0,10)!==y?y.slice(0,4)+'-02-28':y}
  return {'7':['ostatnie 7 dni',dodaj(d,-6),d],'28':['ostatnie 28 dni',dodaj(d,-27),d],'90':['ostatnie 90 dni',dodaj(d,-89),d],miesiac:['ten miesiąc',m+'-01',d],miesiacTemu:['poprzedni miesiąc do tego samego dnia',pm+'-01',[pm+d.slice(7),dodaj(m+'-01',-1)].sort()[0]],
    rok:['ten rok',r+'-01-01',d],rokTemu:['poprzedni rok do tego samego dnia',(r-1)+'-01-01',rokTemu(d,1)],'28rokTemu':['te same 28 dni rok temu',rokTemu(dodaj(d,-27),1),rokTemu(d,1)]}}
export {OKNA as oknaHistorii}
export function historiaBiegu(bieg,wpisy,{skroty={},od:zasieg=null}={}){
  // zasieg: od którego dnia wczytano dziennik. Okresu, który zaczyna się wcześniej, nie liczymy z części wpisów.
  const moje=wpisy.filter(w=>w.grupa==='bieg'&&srodowisko(w)!=='world'&&w.utc<=bieg.utc),f=[],F=(...a)=>f.push(fakt(...a)),zr='dziennik osoby',okresy={}
  for(const [k,[nazwa,od,ko]] of Object.entries(OKNA(bieg.dzien))){
    if(zasieg!==null&&od<zasieg){F('okres-'+k+'-dystans','kilometry: '+nazwa,null,'m',{zrodlo:zr,metoda:'suma dystansów biegów od '+od+' do '+ko,kategoria:'porownanie',powod:'dziennik wczytano tylko od '+zasieg});okresy[k]={nazwa,od,do:ko,biegow:null,metry:null,tempo:null,podstawa:null};continue}
    const l=moje.filter(w=>w.dzien>=od&&w.dzien<=ko),t=tempoOkresu(l),ruch=t.wRuchu.biegow===t.biegow&&t.biegow>0,metry=l.reduce((n,w)=>n+(metryTreningu(w)??0),0)
    okresy[k]={nazwa,od,do:ko,biegow:l.length,metry,tempo:t.metry>0?(ruch?t.wRuchu.sekundy/t.wRuchu.metry:t.czas/t.metry)*1000:null,podstawa:ruch?'ruch':'czas'}
    F('okres-'+k+'-dystans','kilometry: '+nazwa,l.length?metry:null,'m',{zrodlo:zr,metoda:'suma dystansów biegów od '+od+' do '+ko,kategoria:'porownanie',slowa:[nazwa],powod:'brak biegów w tym okresie'});F('okres-'+k+'-biegow','liczba biegów: '+nazwa,l.length,'szt.',{zrodlo:zr,metoda:'biegi w dzienniku',kategoria:'porownanie',slowa:[nazwa]})
  }
  // Podobne biegi: tempo tylko z tych, które nie mają przeszkód i mają tę samą podstawę czasu.
  const pod=podobneBiegi(bieg,wpisy),czyste=pod.filter(x=>!x.przeszkody.length&&(!bieg.rodzaj||!x.wpis.rodzaj||zPlanu(x.wpis.rodzaj)===zPlanu(bieg.rodzaj))).slice(0,PODOBIENSTWO.najwyzej),podst=ruchTreningu(bieg)!==null&&czyste.every(x=>ruchTreningu(x.wpis)!==null)?'ruch':'czas'
  let porownanie=null
  if(czyste.length){
    const t=tempoW(bieg,podst),l=czyste.map(x=>({klucz:klucz(x.wpis),dzien:x.wpis.dzien,metry:x.wpis.metry,tempo:tempoW(x.wpis,podst),powody:x.powody})),s=l.reduce((n,x)=>n+x.tempo*x.metry,0)/l.reduce((n,x)=>n+x.metry,0),ost=[...l].sort((a,b)=>a.dzien<b.dzien?1:-1)[0]
    porownanie={podstawa:podst,tempo:t,srednie:s,roznica:t-s,biegi:l,ostatni:ost}
    const o={zrodlo:zr,metoda:'podobne biegi: '+l.map(x=>x.dzien).join(', ')+'; '+(podst==='ruch'?'czas ruchu':'czas całkowity'),kategoria:'porownanie',naRozniceZnak:['wolniej','szybciej']}
    F('roznica-podobne','tempo wobec podobnych biegów',t-s,'s/km',{...o,slowa:['podobne biegi']});F('podobne-tempo','tempo podobnych biegów',s,'s/km',{...o,naRozniceZnak:null,slowa:['podobne biegi']});F('podobne-ile','podobne biegi',l.length,'szt.',{zrodlo:zr,metoda:o.metoda,kategoria:'porownanie'})
    F('roznica-ostatni-podobny','tempo wobec ostatniego podobnego biegu',t-ost.tempo,'s/km',{...o,slowa:['ostatni podobny']});F('ostatni-podobny-tempo','tempo ostatniego podobnego biegu',ost.tempo,'s/km',{...o,naRozniceZnak:null,slowa:['ostatni podobny']})
    // Niższe tętno przy tym samym tempie. Skróty wcześniejszych analiz są tylko u osoby i tylko ze zgodą na zdrowie.
    const hr=skroty[klucz(bieg)]?.tetno,zT=l.filter(x=>skroty[x.klucz]?.tetno&&Math.abs(x.tempo-t)/t<=PODOBIENSTWO.tetnoTempo)
    if(hr&&zT.length)F('roznica-tetna-historia','tętno przy podobnym tempie wobec wcześniejszych biegów',hr-sr(zT.map(x=>skroty[x.klucz].tetno)),'ud./min',{zrodlo:zr,metoda:'średnie tętno podobnych biegów z tempem różnym najwyżej o 3%: '+zT.length,kategoria:'porownanie',naRozniceZnak:['wyżej','niżej']})
  }
  // Ranga w roku: ten sam nazwany dystans, bez bieżni i bez dystansów do wyjaśnienia. Liczy się czas całkowity, jak w rekordach.
  const D=[[1000,'1 km'],[5000,'5 km'],[10000,'10 km'],[21097.5,'półmaraton'],[42195,'maraton']].find(([m])=>naDystansie(bieg.metry,m))
  let ranga=null
  if(D&&(zasieg===null||zasieg<=bieg.dzien.slice(0,4)+'-01-01')&&czasTreningu(bieg)!==null&&!bieg.doWyjasnienia&&srodowisko(bieg)!=='bieżnia'){
    const ok=w=>naDystansie(w.metry,D[0])&&czasTreningu(w)!==null&&!w.doWyjasnienia&&srodowisko(w)!=='bieżnia',rok=moje.filter(w=>w.dzien.slice(0,4)===bieg.dzien.slice(0,4)&&ok(w)&&klucz(w)!==klucz(bieg)),wsz=moje.filter(w=>ok(w)&&klucz(w)!==klucz(bieg)),n=l=>1+l.filter(w=>w.czas<bieg.czas).length,naj=l=>l.length?Math.min(...l.map(w=>w.czas)):null
    ranga={dystans:D[1],rok:{miejsce:n(rok),z:rok.length+1,najlepszyInny:naj(rok)},zawsze:zasieg===null?{miejsce:n(wsz),z:wsz.length+1,najlepszyInny:naj(wsz)}:null}
    F('ranga-rok','miejsce w tym roku na dystansie '+D[1],ranga.rok.miejsce,'szt.',{zrodlo:zr,metoda:'kolejność czasów całkowitych w roku '+bieg.dzien.slice(0,4),kategoria:'porownanie'});F('ranga-rok-z','biegi na '+D[1]+' w tym roku',ranga.rok.z,'szt.',{zrodlo:zr,metoda:'biegi na tym dystansie',kategoria:'porownanie'})
    if(ranga.rok.najlepszyInny!==null){F('rok-najlepszy','najlepszy inny czas w tym roku',ranga.rok.najlepszyInny,'s',{zrodlo:zr,metoda:'najkrótszy czas całkowity',kategoria:'porownanie',slowa:['wcześniej']});F('roznica-rok','czas wobec najlepszego innego w tym roku',bieg.czas-ranga.rok.najlepszyInny,'s',{zrodlo:zr,metoda:'różnica czasów całkowitych',kategoria:'porownanie',naRozniceZnak:['dłużej','krócej']})}
    if(ranga.zawsze)F('ranga-zawsze','miejsce w całym dzienniku na dystansie '+D[1],ranga.zawsze.miejsce,'szt.',{zrodlo:zr,metoda:'kolejność czasów całkowitych',kategoria:'porownanie'})
  }
  // Rok temu o tej porze: tylko biegi podobnego rodzaju z tych samych 28 dni. Wniosek wymaga kilku biegów po obu stronach.
  const okno=k=>okresy[k].biegow===null?[]:moje.filter(w=>w.dzien>=okresy[k].od&&w.dzien<=okresy[k].do&&metryTreningu(w)!==null&&czasTreningu(w)!==null&&!w.doWyjasnienia&&srodowisko(w)!=='bieżnia'&&w.rodzaj&&LATWE.has(zPlanu(w.rodzaj))),a=okno('28'),b=okno('28rokTemu')
  let rokTemu={stan:'za mało danych',teraz:a.length,wtedy:b.length,trzeba:PODOBIENSTWO.biegowDoTrendu}
  if(a.length>=PODOBIENSTWO.biegowDoTrendu&&b.length>=PODOBIENSTWO.biegowDoTrendu){const p=[...a,...b].every(w=>ruchTreningu(w)!==null)?'ruch':'czas',s=l=>l.reduce((n,w)=>n+tempoW(w,p)*w.metry,0)/l.reduce((n,w)=>n+w.metry,0);rokTemu={stan:'policzone',teraz:s(a),wtedy:s(b),podstawa:p};F('rok-temu-tempo','tempo spokojnych biegów rok temu o tej porze',s(b),'s/km',{zrodlo:zr,metoda:'te same 28 dni rok temu',kategoria:'porownanie',slowa:['rok temu']});F('teraz-tempo','tempo spokojnych biegów z ostatnich 28 dni',s(a),'s/km',{zrodlo:zr,metoda:'ostatnie 28 dni',kategoria:'porownanie',slowa:['ostatnie 28 dni']});F('roznica-rok-temu','spokojne biegi teraz wobec tych sprzed roku',s(a)-s(b),'s/km',{zrodlo:zr,metoda:'różnica temp',kategoria:'porownanie',naRozniceZnak:['wolniej','szybciej'],slowa:['rok temu']})}
  const spok=(od,ko)=>zasieg!==null&&od<zasieg?[]:moje.filter(w=>w.dzien>=od&&w.dzien<=ko&&w.rodzaj&&LATWE.has(zPlanu(w.rodzaj))&&metryTreningu(w)!==null&&czasTreningu(w)!==null&&!w.doWyjasnienia&&srodowisko(w)!=='bieżnia'),m1=spok(dodaj(bieg.dzien,-27),bieg.dzien),m2=spok(dodaj(bieg.dzien,-55),dodaj(bieg.dzien,-28))
  if(m1.length>=PODOBIENSTWO.biegowDoTrendu&&m2.length>=PODOBIENSTWO.biegowDoTrendu){const p=[...m1,...m2].every(w=>ruchTreningu(w)!==null)?'ruch':'czas',s=l=>l.reduce((n,w)=>n+tempoW(w,p)*w.metry,0)/l.reduce((n,w)=>n+w.metry,0),o={zrodlo:zr,metoda:'spokojne i długie biegi, średnia ważona dystansem',kategoria:'porownanie'};F('miesiac-teraz-biegow','spokojne biegi z ostatnich 28 dni',m1.length,'szt.',{zrodlo:zr,metoda:'biegi spokojne, długie i regeneracyjne',kategoria:'porownanie'});F('miesiac-wtedy-biegow','spokojne biegi z wcześniejszych 28 dni',m2.length,'szt.',{zrodlo:zr,metoda:'biegi spokojne, długie i regeneracyjne',kategoria:'porownanie'});F('miesiac-teraz','tempo spokojnych biegów, ostatnie 28 dni',s(m1),'s/km',o);F('miesiac-wtedy','tempo spokojnych biegów, wcześniejsze 28 dni',s(m2),'s/km',o);F('roznica-miesiac','spokojne biegi wobec wcześniejszych 28 dni',s(m1)-s(m2),'s/km',{...o,naRozniceZnak:['wolniej','szybciej']})}
  // Poprzedni trening do pytania „co zrobiłem lepiej”: ostatni podobny, a w serii ostatnia seria tego samego rodzaju, także innej długości.
  const SER=new Set(['Interwały','Rytmy','Podbiegi','Fartlek']),rb=bieg.rodzaj?zPlanu(bieg.rodzaj):null,kand=porownanie?czyste.find(x=>klucz(x.wpis)===porownanie.ostatni.klucz)?.wpis:SER.has(rb)?moje.filter(w=>w.utc<bieg.utc&&w.rodzaj&&zPlanu(w.rodzaj)===rb&&!w.doWyjasnienia).sort((x,y)=>y.utc-x.utc)[0]??null:null
  let poprzedni=null
  if(kand){const st=w=>ruchTreningu(w)!==null&&czasTreningu(w)!==null?w.czas-ruchTreningu(w):null;poprzedni={klucz:klucz(kand),dzien:kand.dzien,wpis:kand,podobny:!!porownanie,postoje:st(kand)};if(st(kand)!==null&&st(bieg)!==null){F('poprzedni-postoje','postoje w poprzednim biegu',st(kand),'s',{zrodlo:zr,metoda:'czas całkowity minus czas ruchu',kategoria:'porownanie',slowa:['poprzednio']});F('roznica-postoje','postoje wobec poprzedniego biegu',st(bieg)-st(kand),'s',{zrodlo:zr,metoda:'różnica czasów postoju',kategoria:'porownanie',naRozniceZnak:['dłużej','krócej']})}}
  const tras=bieg.trasa?podobneBiegi(bieg,wpisy,{trasa:true}).sort((x,y)=>y.wpis.utc-x.wpis.utc)[0]??null:null
  return {rodzaj:bieg.rodzaj??null,okresy,porownanie,odrzucone:pod.filter(x=>x.przeszkody.length).slice(0,5).map(x=>({klucz:klucz(x.wpis),dzien:x.wpis.dzien,przeszkody:x.przeszkody})),ranga,rokTemu,poprzedni,miesiac:{teraz:m1.length,wtedy:m2.length,trzeba:PODOBIENSTWO.biegowDoTrendu},trasa:!bieg.trasa?{stan:'nie znam trasy'}:tras?{stan:'jest',dzien:tras.wpis.dzien,klucz:klucz(tras.wpis)}:{stan:'pierwszy raz'},sezon:sezon(bieg.dzien),fakty:f}
}
// Punkt odniesienia dla charakteru biegu: dystanse z 28 dni i tempo biegów, które osoba sama nazwała spokojnymi.
export function odniesienie(bieg,wpisy){
  const od=dodaj(bieg.dzien,-42),l=wpisy.filter(w=>w.grupa==='bieg'&&w.utc<bieg.utc&&w.dzien>=od&&srodowisko(w)!=='world'&&metryTreningu(w)!==null),s=l.filter(w=>w.rodzaj&&zPlanu(w.rodzaj)==='Spokojny'&&czasTreningu(w)!==null&&!w.doWyjasnienia)
  return {dystanse:l.map(w=>w.metry),spokojneTempo:s.length>=3?mediana(s.map(w=>(ruchTreningu(w)??w.czas)/w.metry*1000)):null}
}
