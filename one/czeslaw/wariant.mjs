// Jedynie daty i rewizja odczytu w dotychczasowym, ulotnym stanie rozmowy.
// Przy każdej turze wracamy do narzędzi One. Żadnego zapisu planu w tej warstwie.
import {dataZTekstu} from './dzialania.mjs'
import {plaski,km,opisWpisu} from './lokalne.mjs'

const dodaj=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10)
const suma=l=>l.reduce((s,j)=>s+j.metry,0)
const dzien=d=>new Date(d).toLocaleDateString('pl',{weekday:'long',timeZone:'UTC'})
const opis=j=>j.typ+' '+(j.metry?km(j.metry):j.minuty+' min')
const starty=[[/polmaraton|polowk/,21098],[/maraton/,42195],[/dych|10 ?km/,10000],[/piatk|5 ?km/,5000]]
async function historia(d,metry){
 const start=(await d('starty'))?.starty.filter(s=>s.stan==='ukończony'&&s.dzien<=d.dzis&&Math.abs(s.metry-metry)<=1).sort((a,b)=>b.dzien.localeCompare(a.dzien))[0]
 if(!start)return 'Nie widzę ukończonego startu na tym dystansie. Podasz datę zawodów?'
 const od=dodaj(start.dzien,-7),doDnia=dodaj(start.dzien,-1),biegi=[]
 for(let i=0;i<100;i+=10){
   const strona=(await d(i?'dziennik-dalej':'ostatnie-treningi',i))?.treningi
   if(!strona)return 'Nie mogę odczytać całego okresu z dziennika.'
   biegi.push(...strona.filter(j=>j.grupa==='bieg'&&j.dzien>=od&&j.dzien<=doDnia))
   if(strona.length<10||strona.at(-1).dzien<od)break
   if(i===90)return 'Ten start jest zbyt daleko w historii. Nie mam pełnego tygodnia.'
 }
 if(!biegi.length||biegi.some(j=>!(j.metry>0)))return 'Brakuje mi dystansów w dzienniku przed tym startem. Nie przyjmę zera.'
 return {od,doDnia,metry:suma(biegi),data:start.dzien}
}

export async function wariant(tekst,rozm,d){
 const t=plaski(tekst),v=rozm.wariant,odp=(tresc,karta)=>({tresc,zrodlo:'lokalna',karta})
 // Krótkie dopowiedzenie o wpisie korzysta z jego dnia, nie z docelowego kilometrażu.
 if(rozm.watek?.co==='wpis'&&/^(a |to )?(poprzedni( bieg| trening)?|ile (km|kilometrow)|jaki dystans)\W*$/.test(t)){
   const l=(await d('ostatnie-treningi'))?.treningi.filter(j=>j.grupa==='bieg')
   if(!l)return null
   const i=rozm.watek.dzien?l.findIndex(j=>j.dzien===rozm.watek.dzien):0
   if(i<0)return null
   const b=l[i+Number(t.includes('poprzedni'))]
   if(!b)return odp('Nie widzę wcześniejszego biegu w ostatnich wpisach.')
   rozm.wpis=b.dzien
   return odp(b.dzien+' · '+opisWpisu(b)+'.')
 }
 if(v?.start&&/kiedy|data|ktorego/.test(t)&&/byl|odbyl/.test(t)&&/start|zawod|bieg/.test(t)){
   const h=await historia(d,v.start)
   rozm.nastepny=v
   return odp(typeof h==='string'?h:'Ten start był '+h.data+'.')
 }
 const dystans=/\bprzed\b/.test(t)&&!/\b(nastepn|przyszl|planow)/.test(t)&&starty.find(([r])=>r.test(t))?.[1]
 const porownaj=v?.start&&/porown|zestaw|roznic/.test(t)&&/okres|oba|te dwa|tygod|plan|roznic/.test(t)
 const zmiana=/\b(zamienie|zamienic|zamienimy|zamienmy|zamiana|podmienie)\b.*\b(z|ze)\b/.test(t)
 const ruch=rozm.zKontekstu&&/^przesun /.test(rozm.kanon)
 const przygotuj=/\b(przygotuj|zaproponuj|szykuj|zrob)\b.*\b(zmian|zamian|propozycj|wariant|podmian)/.test(t)&&!/\b(nie|bez|stop)\b/.test(t)
 const sumaPlanu=/\bplan/.test(t)&&/kilometr|ile km|jaki dystans/.test(t)&&!/jutr|dzis|dzien|wczoraj|poprzed|nastepn|miesiac|przesun|dodaj|zamien|zmien|start|poniedzial|wtor|srod|czwart|piat|sobot|niedziel/.test(t)
 const widok=/tydzien|tygod|kilometr|kilometraz|tyle km|ile km|rozpiska|rozklad|pokaz wariant/.test(t)&&!/\b(zeszl|poprzed|nastepn|przebieg|zrobil)/.test(t)
 if(!(sumaPlanu||ruch||zmiana||dystans||porownaj||v&&(widok||przygotuj)))return null
 if(/zdrow|zgod|prywat|konto|platn|zart|tetno|sen\b|boli|\bnie chce/.test(t))return null
 const p=await d('plan-tygodnia')
 if(!p||p.sam)return null
 const wersja=JSON.stringify(p.wersje)
 if(v&&(v.wersja!==wersja||v.dzis!==d.dzis)){
   return odp('Plan albo dzień już się zmienił. Sprawdźmy od nowa, które treningi chcesz zamienić.')
 }
 if(zmiana&&!v&&rozm.watek?.co!=='plan')return null
 const z=v?.z??rozm.watek?.dzien??d.dzis
 const na=zmiana?dataZTekstu(t.split(/\b(?:z|ze)\b/).at(-1),d.dzis):ruch?dataZTekstu(rozm.kanon.split(' na ').at(-1),d.dzis):v?.na
 const jednostki=p.jednostki,lista=data=>jednostki.filter(j=>j.data===data&&j.stan==='zaplanowany')
 if(ruch||zmiana){
   if(!na||!z||na>p.do||na<d.dzis||z<d.dzis||z===na)return null
   const a=lista(z),b=lista(na)
   if(a.length!==1||b.length>1)return odp('Potrzebuję jednego konkretnego treningu na każdy dzień. Które zajęcia masz na myśli?')
   if(zmiana&&!b.length)return odp('W tym dniu nie ma drugiego treningu. Chcesz po prostu przesunąć pierwszy?')
   if(zmiana&&[...a,...b].some(j=>j.autor==='trener'))return odp('O zamianie zajęć od trenera decyduje trener. Możesz do niego napisać w Wiadomościach.')
   if(ruch&&!b.length)return null
   rozm.nastepny={z,na,dzis:d.dzis,wersja,zamiana:zmiana}
   if(ruch)return odp('Na '+na+' masz już '+opis(b[0])+'. Po przeniesieniu dojdzie '+opis(a[0])+'. Zamieniamy je miejscami czy zostawiamy oba tego dnia? Na razie nic nie zmieniam.')
 }
 const stan=rozm.nastepny??v??{dzis:d.dzis,wersja}
 const zamiana=stan.zamiana
 if(przygotuj){
   if(!zamiana)return odp('Które dwa dni chcesz zamienić?')
   return {polecenie:'zamien '+z+' z '+na}
 }
 const plan=jednostki.map(j=>({data:j.data,po:zamiana&&j.stan==='zaplanowany'?(j.data===z?na:j.data===na?z:j.data):j.data,typ:j.typ,metry:j.metry,minuty:j.minuty})).sort((a,b)=>a.po.localeCompare(b.po))
 const biegi=plan.filter(j=>j.metry>0&&!/rower|pływ|spacer/i.test(j.typ)),metry=suma(biegi)
 if(dystans||porownaj){
   const start=dystans||v.start,h=await historia(d,start)
   if(typeof h==='string')return odp(h)
   rozm.nastepny={...stan,start}
   const opisOkresu='Przez siedem dni przed startem '+h.data+' ('+h.od+' – '+h.doDnia+') w dzienniku masz '+km(h.metry)+'. Same zawody pomijam.'
   if(!porownaj)return odp(opisOkresu)
   if(!biegi.length)return odp(opisOkresu+' W planie nie widzę dystansów do porównania.')
   const delta=metry-h.metry
   return odp('Plan na '+p.od+' – '+p.do+' to '+km(metry)+'. '+opisOkresu+' '+(delta?'W planie jest o '+km(Math.abs(delta))+(delta>0?' więcej.':' mniej.'):'Dystanse są równe.')+' Porównuję plan z wykonaniem, a nie dwa przebiegnięte tygodnie.',{okresy:[{nazwa:'Plan tygodnia',metry},{nazwa:'Przed startem',metry:h.metry}]})
 }
 if(!zamiana&&sumaPlanu){
   if(!biegi.length)return odp('W planie na ten tydzień nie widzę biegów z podanym dystansem.')
   return odp('Od '+p.od+' do '+p.do+' w planie jest '+km(metry)+'. Liczę biegi z podanym dystansem, bez dokładania wpisów z dziennika.',{plan})
 }
 if(!zamiana)return null
 rozm.nastepny=stan
 if(zmiana)return odp('Proponuję taką zamianę. '+z+' → '+opis(lista(na)[0])+', '+na+' → '+opis(lista(z)[0])+'. To na razie przymiarka.',{plan:plan.filter(j=>j.po!==j.data)})
 if(/kilometr|kilometraz|tyle km|ile km/.test(t)){
   if(!biegi.length)return odp('W tym planie brakuje dystansów. Nie będę zgadywać sumy.')
   const naj=Math.max(...biegi.map(j=>j.metry))
   return odp('Sprawdźmy razem. '+biegi.map(j=>km(j.metry)).join(' + ')+' = '+km(metry)+'. Najwięcej dokłada '+opis(biegi.find(j=>j.metry===naj))+'. To plan, a nie licznik przebiegniętych kilometrów.')
 }
 const dni=plan.map(j=>dzien(j.po)+' · '+opis(j)).join('\n')
 return odp('W planie od '+p.od+' zostaje '+km(metry)+'. Zmieniają się dni, a dystans zostaje ten sam.\n'+dni+'\nTo podgląd. Jeśli pasuje, poproś o przygotowanie zmiany.',{plan})
}

// Dwa kolejne tygodnie kalendarzowe z dziennika, bez mieszania z planem i celem.
export async function tygodnie(tekst,d){
 const t=plaski(tekst)
 if(!/tydzien|tygod/.test(t)||!/porown|zestaw|kontra|wiecej|mniej|na tle|roznic/.test(t)||/plan|obciaz|tetn|zdrow|czas|temp|sen|spal|rower|zgod|\bprzed\b|start|cel|zawod|wynik|rekord|zmien|przesun|zamien|silow|kalor|dwa tygodnie temu|miesiac|rok\b/.test(t))return null
 const od=dodaj(d.dzis,-((new Date(d.dzis).getUTCDay()+6)%7)),pop=dodaj(od,-7)
 const b=[]
 for(let i=0;i<100;i+=10){
   const l=(await d(i?'dziennik-dalej':'ostatnie-treningi',i))?.treningi
   if(!l)return null
   b.push(...l.filter(j=>j.grupa==='bieg'&&j.dzien>=pop&&j.dzien<=d.dzis))
   if(l.length<10||l.at(-1).dzien<pop)break
   if(i===90)return null
 }
 if(b.some(j=>!j.metry))return {tresc:'Nie wszystkie biegi mają dystans. Nie porównam rzetelnie sum.',zrodlo:'lokalna'}
 const a=b.filter(j=>j.dzien>=od),c=b.filter(j=>j.dzien<od)
 const opis=l=>l.length?km(suma(l)):'brak wpisów biegowych'
 const delta=suma(a)-suma(c)
 return {tresc:'Ten tydzień ('+od+' – '+d.dzis+') · '+opis(a)+'.\nPoprzedni ('+pop+' – '+dodaj(od,-1)+') · '+opis(c)+'.\n'+
   (!a.length||!c.length?'Brak wpisów nie oznacza zera. Nie policzę różnicy.':(delta?'W dzienniku masz o '+km(Math.abs(delta))+(delta>0?' więcej.':' mniej.'):'Dystanse są równe.')+(d.dzis!==dodaj(od,6)?' Bieżący tydzień jeszcze trwa.':'')),
   zrodlo:'lokalna',...(a.length&&c.length?{karta:{okresy:[{nazwa:'Ten tydzień',metry:suma(a)},{nazwa:'Poprzedni',metry:suma(c)}]}}:{})}
}
