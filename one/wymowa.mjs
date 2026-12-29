// Przygotowanie polskiego tekstu do wypowiedzenia. Jedna warstwa dla wszystkich głosów One (galeria: dokumenty/WYMOWA.md).
// Trzy rzeczy są osobno: dane liczbowe, tekst na ekranie i tekst dla głosu. Tutaj powstaje tylko ten trzeci. Niczego nie zaokrąglamy:
// 7,31 km to „siedem kilometrów i trzysta dziesięć metrów”, a nie „ponad siedem kilometrów”.

// Liczebniki. m: mianownik i biernik, d: dopełniacz. Rodzaj żeński różni się przy 1 i 2.
const JEDN={m:'zero jeden dwa trzy cztery pięć sześć siedem osiem dziewięć dziesięć jedenaście dwanaście trzynaście czternaście piętnaście szesnaście siedemnaście osiemnaście dziewiętnaście'.split(' '),
  d:'zera jednego dwóch trzech czterech pięciu sześciu siedmiu ośmiu dziewięciu dziesięciu jedenastu dwunastu trzynastu czternastu piętnastu szesnastu siedemnastu osiemnastu dziewiętnastu'.split(' ')}
const DZIES={m:'- - dwadzieścia trzydzieści czterdzieści pięćdziesiąt sześćdziesiąt siedemdziesiąt osiemdziesiąt dziewięćdziesiąt'.split(' '),
  d:'- - dwudziestu trzydziestu czterdziestu pięćdziesięciu sześćdziesięciu siedemdziesięciu osiemdziesięciu dziewięćdziesięciu'.split(' ')}
const SETKI={m:'- sto dwieście trzysta czterysta pięćset sześćset siedemset osiemset dziewięćset'.split(' '),d:'- stu dwustu trzystu czterystu pięciuset sześciuset siedmiuset ośmiuset dziewięciuset'.split(' ')}
const CYFRY=JEDN.m.slice(0,10)
// Formy: jeden, dwa, pięć, dopełniacz liczby pojedynczej, biernik liczby pojedynczej.
const wybierz=(n,f,p='m')=>p==='d'?n===1?f[3]:f[2]:n===1?p==='b'?f[4]??f[0]:f[0]:n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?f[1]:f[2]
export function licz(n,p='m',zenski=false){
  const q=p==='d'?'d':'m'
  if(n>=1e9)return String(n)
  for(const [ile,f] of [[1e6,['milion','miliony','milionów','miliona']],[1000,['tysiąc','tysiące','tysięcy','tysiąca']]])if(n>=ile){
    const t=Math.floor(n/ile)
    return (t===1?'':licz(t,q)+' ')+wybierz(t,f,q)+(n%ile?' '+licz(n%ile,p,zenski):'')
  }
  if(n>=100)return SETKI[q][Math.floor(n/100)]+(n%100?' '+licz(n%100,p,zenski,true):'')
  if(n>=20)return DZIES[q][Math.floor(n/10)]+(n%10?' '+(n%10===1?'jeden':licz(n%10,p,zenski)):'')
  if(n===1&&zenski)return arguments[3]?'jeden':p==='d'?'jednej':p==='b'?'jedną':'jedna'
  if(n===1&&arguments[3])return 'jeden'
  return n===2&&zenski&&q==='m'?'dwie':JEDN[q][n]
}
// Liczebniki porządkowe: dzień miesiąca, godzina, rok, strefa. Tu wystarczą liczby do 99.
const PORZ='zerowy pierwszy drugi trzeci czwarty piąty szósty siódmy ósmy dziewiąty dziesiąty jedenasty dwunasty trzynasty czternasty piętnasty szesnasty siedemnasty osiemnasty dziewiętnasty'.split(' ')
const PORZ_DZIES={20:'dwudziesty',30:'trzydziesty',40:'czterdziesty',50:'pięćdziesiąty',60:'sześćdziesiąty',70:'siedemdziesiąty',80:'osiemdziesiąty',90:'dziewięćdziesiąty'}
const KONCOWKA={my:['y','i'],mian:['y','i'],dop:['ego','iego'],zen:['a','a'],zenDop:['ej','iej'],zenBier:['ą','ą'],zenNarz:['ą','ą']}
export function porzadkowy(n,forma='mian'){
  const jeden=s=>{const miekki=/[kg]i$/.test(s);return s.slice(0,-1)+(s==='trzeci'?{mian:'i',dop:'iego',zen:'ia',zenDop:'iej',zenBier:'ią',zenNarz:'ią'}[forma]:KONCOWKA[forma][miekki?1:0])}
  return n<20?jeden(PORZ[n]):jeden(PORZ_DZIES[n-n%10])+(n%10?' '+jeden(PORZ[n%10]):'')
}
const rok=r=>r===2000?'dwutysięcznego':r>2000&&r<2100?'dwa tysiące '+porzadkowy(r-2000,'dop'):r>1900&&r<2000?'tysiąc dziewięćset '+porzadkowy(r-1900,'dop'):licz(r)

const KM=['kilometr','kilometry','kilometrów','kilometra'],M=['metr','metry','metrów','metra'],G=['godzina','godziny','godzin','godziny','godzinę'],MIN=['minuta','minuty','minut','minuty','minutę'],S=['sekunda','sekundy','sekund','sekundy','sekundę']
const KG=['kilogram','kilogramy','kilogramów','kilograma'],GR=['gram','gramy','gramów','grama']
const JEDNOSTKI={km:[KM],m:[M],cm:[['centymetr','centymetry','centymetrów','centymetra']],mm:[['milimetr','milimetry','milimetrów','milimetra']],kg:[KG],g:[GR],l:[['litr','litry','litrów','litra']],ml:[['mililitr','mililitry','mililitrów','mililitra']],
  'km/h':[KM,' na godzinę'],'m/s':[M,' na sekundę'],'km/tydz':[KM,' tygodniowo'],w:[['wat','waty','watów','wata']],'w/kg':[['wat','waty','watów','wata'],' na kilogram'],
  bpm:[['uderzenie','uderzenia','uderzeń','uderzenia'],' na minutę'],spm:[['krok','kroki','kroków','kroku'],' na minutę'],rpm:[['obrót','obroty','obrotów','obrotu'],' na minutę'],
  'kroków/min':[['krok','kroki','kroków','kroku'],' na minutę'],'krok/min':[['krok','kroki','kroków','kroku'],' na minutę'],'kr./min':[['krok','kroki','kroków','kroku'],' na minutę'],'ud./min':[['uderzenie','uderzenia','uderzeń','uderzenia'],' na minutę'],'uderzeń/min':[['uderzenie','uderzenia','uderzeń','uderzenia'],' na minutę'],
  '°c':[['stopień','stopnie','stopni','stopnia'],' Celsjusza'],'°':[['stopień','stopnie','stopni','stopnia']],'%':[['procent','procent','procent','procent']],kcal:[['kilokaloria','kilokalorie','kilokalorii','kilokalorii','kilokalorię']],kj:[['kilodżul','kilodżule','kilodżuli','kilodżula']],
  'g/kg':[GR,' na kilogram'],'g/h':[GR,' na godzinę'],'ml/h':[['mililitr','mililitry','mililitrów','mililitra'],' na godzinę'],'s/km':[S,' na kilometr'],h:[G],godz:[G],min:[MIN],s:[S],sek:[S],zł:[['złoty','złote','złotych','złotego']],pkt:[['punkt','punkty','punktów','punktu']],k:[KM]}
const ZENSKIE=new Set([G,MIN,S,JEDNOSTKI.kcal[0]])
// Część mniejszej jednostki, jeśli dzieli się bez reszty na tysiąc: 8,2 km to 200 m, 3,2 kg to 200 g, 0,75 l to 750 ml.
const MNIEJSZA={km:M,kg:GR,l:JEDNOSTKI.ml[0]}
const ULAMKI=[['dziesiąta','dziesiąte','dziesiątych'],['setna','setne','setnych'],['tysięczna','tysięczne','tysięcznych']]
const dlugaUlamka=b=>b.replace(/0+$/,'')
function ulamek(b,p){const n=Number(b);return licz(n,p,true)+' '+wybierz(n,[...ULAMKI[b.length-1],ULAMKI[b.length-1][2],ULAMKI[b.length-1][0].replace(/a$/,'ą')],p)}
// Liczba bez jednostki: 42,5 to „czterdzieści dwa i pół”, 1,2 to „jeden i dwie dziesiąte”, dłuższe rozwinięcia cyfra po cyfrze.
export function liczba(tekst,p='m',zenski=false){
  const [a,c='']=String(tekst).split(/[.,]/),b=dlugaUlamka(c)
  if(!b)return licz(+a,p,zenski)
  if(b==='5')return +a?+a===1?zenski?'półtorej':'półtora':licz(+a,p,zenski)+' i pół':'pół'
  if(b.length>3)return licz(+a,p)+' przecinek '+[...b].map(x=>CYFRY[x]).join(' ')
  return (+a?licz(+a,p)+' i ':'')+ulamek(b,p)
}
// Miara: liczba z jednostką w odpowiedniej odmianie. skrot: „kilometr” zamiast „jeden kilometr”, jak w „pięć razy kilometr”.
export function miara(tekst,j,p='m',skrot=false){
  const [f,po='']=JEDNOSTKI[j],[a,c='']=String(tekst).split(/[.,]/),b=dlugaUlamka(c),n=+a,z=ZENSKIE.has(f)
  if(!b){
    if(j==='m'&&n===1000)return (p==='d'?'kilometra':'kilometr')
    if(n===1&&(skrot||f===G))return wybierz(1,f,p)+po
    return (n===1&&/e$/.test(f[0])&&p!=='d'?'jedno':licz(n,p,z))+' '+wybierz(n,f,p)+po
  }
  if(j==='k')return miara(tekst,'km',p,skrot)
  if(MNIEJSZA[j]&&b!=='5'){
    // Do tysięcznych: osobno pełna jednostka i mniejsza, także z ułamkiem: 21,0975 km.
    const male=b.padEnd(3,'0'),reszta=male.slice(3),mn=MNIEJSZA[j]
    if(reszta.length<=2){
      const m=+male.slice(0,3),czesc=reszta?liczba(m+','+reszta,p)+' '+mn[3]:licz(m,p)+' '+wybierz(m,mn,p)
      return n?(p==='d'||n!==1?licz(n,p)+' ':'jeden ')+wybierz(n,f,p)+(reszta?', ':' i ')+czesc:czesc
    }
  }
  if(f===MIN&&b!=='5'&&Number.isInteger(Number('0.'+b)*60))return trwanie(0,n,Number('0.'+b)*60,p)
  return liczba(tekst,p,z)+' '+(j==='%'?'procent':f[3])+po
}
function trwanie(h,m,s,p='m'){
  const cz=[h&&miara(h,'h',p),m&&miara(m,'min',p),(s||!h&&!m)&&miara(s,'s',p)].filter(Boolean),koniec=cz.pop()
  return cz.length?cz.join(', ')+' i '+koniec:koniec
}
const naLiczby=t=>{const c=t.split(':').map(Number);return c.length===3?c:[0,...c]}
const tempo=(t,p)=>trwanie(...naLiczby(t),p)+' na kilometr'
// Godzina na zegarze. Forma zależy od słowa przed nią: „o osiemnastej”, „na osiemnastą”, „przed osiemnastą”.
function zegar(h,m,przed=''){
  const s=przed.toLowerCase(),forma=/^(?:o|od|do|po|koło|około|ok\.|godzinie|godziny)$/.test(s)?'zenDop':/^(?:na|przed|między|a|godzinę|godziną)$/.test(s)?'zenBier':'zen'
  if(h===0&&m===0)return {zenDop:'północy',zenBier:s==='na'?'północ':'północą',zen:'północ'}[forma]
  if(h===0)return 'zero '+(m<10?'zero ':'')+licz(m)
  return porzadkowy(h,forma)+(m?' '+(m<10?'zero ':'')+licz(m):'')
}
const MIES='stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(' ')
const DNI={pon:'poniedziałek',pn:'poniedziałek',wt:'wtorek',śr:'środa',czw:'czwartek',cz:'czwartek',pt:'piątek',sob:'sobota',sb:'sobota',niedz:'niedziela',nd:'niedziela'}
// „na dwudziesty ósmy grudnia”, ale „z dwudziestego ósmego grudnia”.
const data=(d,m,r,przed='')=>porzadkowy(+d,/^(?:na|jest|to)$/i.test(przed)?'mian':'dop')+' '+MIES[m-1]+(r?' '+rok(+r)+' roku':'')
const DOPELNIACZ=/^(?:do|od|z|ze|około|ok\.|bez|dla|powyżej|poniżej|oprócz|zamiast|blisko|niespełna|≈|~)$/i,BIERNIK=/^(?:w|na|o|przez|za|ponad|co|zajęło|trwa\p{L}*|potrwa|masz|po)$/iu
const przypadek=przed=>DOPELNIACZ.test(przed)?'d':BIERNIK.test(przed)?'b':'m'
const PRZED='(?:(?<![\\p{L}\\d])((?:ok|godz)\\.|[\\p{L}≈~]+)(\\s*))?',NR='\\d+(?:[.,]\\d+)?'
const J='km\\/tydz|km\\/h|m\\/s|km|kg|cm|mm|kcal|kJ|kroków\\/min|krok\\/min|kr\\.\\/min|uderzeń\\/min|ud\\.\\/min|bpm|spm|rpm|w\\/kg|g\\/kg|g\\/h|ml\\/h|s\\/km|ml|°C|°|godz|min|sek|pkt|zł|m|s|h|W|g|l|%'
const ZENSKIE_SLOWA=/^(?:seri|minut|godzin|sekund|jednost|prób|stron|osob|osób|przerw|kart|zmian|aktywnoś|odznak|rund|pętl|pętel|sesj|kopi|wiadomoś|kobiet|tabl|decyzj|uwag|par|łyż|przebież|sztuk|kilokalori|nog|now)/i
const MYSLNIK='\\s*[-–—−]\\s*'
const KRES='(?![\\p{L}\\d/])\\.?(?=[\\s.,;:!?)\\]]|$)'
const SKROTY=[[/(?<!\p{L})VO2 ?max(?!\p{L})/giu,'fał o dwa maks'],[/(?<!\p{L})HR ?max(?!\p{L})/giu,'tętno maksymalne'],[/(?<!\p{L})HR(?!\p{L})/gu,'tętno'],[/(?<!\p{L})PB(?!\p{L})/gu,'rekord życiowy'],[/(?<!\p{L})BNP(?!\p{L})/gu,'bieg z narastającą prędkością'],
  [/(?<!\p{L})m\.in\./giu,'między innymi'],[/(?<!\p{L})np\./giu,'na przykład'],[/(?<!\p{L})itd\./giu,'i tak dalej'],[/(?<!\p{L})itp\./giu,'i tym podobne'],[/(?<!\p{L})tj\./giu,'to jest'],[/(?<!\p{L})tzn\./giu,'to znaczy'],[/(?<!\p{L})ok\./giu,'około'],[/(?<!\p{L})maks\./giu,'maksymalnie'],[/(?<!\p{L})śr\.(?=\s+(?:tempo|tętno|czas))/giu,'średnie'],[/(?<!\p{L})śr\.(?=\s+(?:moc|prędkość|kadencja))/giu,'średnia'],
  [/(?<!\p{L})nr(?=\s*\d)/giu,'numer'],[/(?<!\p{L})vs\.?(?!\p{L})/giu,'kontra']]
const LITERY={A:'a',B:'be',C:'ce',D:'de',E:'e',F:'ef',G:'gie',H:'ha',I:'i',K:'ka',L:'el',M:'em',N:'en',O:'o',P:'pe',R:'er',S:'es',T:'te',V:'fał',W:'wu',X:'iks'}
const literuj=s=>[...s].map(z=>LITERY[z]??(/\d/.test(z)?licz(+z):z)).join(' ')
// Numery pomocy. Muszą brzmieć tak, jak się je wybiera, niezależnie od reszty reguł.
const TELEFONY=[[/(?<!\d)800 ?70 ?22 ?22(?!\d)/g,'osiemset, siedemdziesiąt, dwadzieścia dwa, dwadzieścia dwa'],[/(?<!\d)116 ?111(?!\d)/g,'sto szesnaście, sto jedenaście'],[/(?<!\d)116 ?123(?!\d)/g,'sto szesnaście, sto dwadzieścia trzy'],[/(?<!\d)112(?![\d.,:]*\d| ?(?:km|m|kg|bpm|min|s|W|%)(?!\p{L}))/gu,'sto dwanaście']]
const PRZERWA={1:'jedno',2:'dwu',3:'trzy',4:'cztero',5:'pięcio',6:'sześcio',7:'siedmio',8:'ośmio',9:'dziewięcio',10:'dziesięcio',15:'piętnasto',20:'dwudziesto',30:'trzydziesto',45:'czterdziestopięcio',60:'sześćdziesięcio',90:'dziewięćdziesięcio'}
// Czas trwania czy godzina na zegarze? One pisze godziny z zerem (07:05), a minuty z sekundami bez zera (7:05). Resztę rozstrzyga zdanie.
const O_CZASIE=/(?:rekord|życiówk|czas|wynik|cel|tempo|prognoz|odcin|okrąż|zajęł|przebieg|pobieg|biegł|ukończ|trwa|poprawi|popraw|szybci|wolni|przerw|\bkm|kilometr|metr|razy|seri|minutnik)/i
const O_ZEGARZE=/^(?:o|od|do|przed|koło|godz\.?|godzina|godzinie|godziny|godzinę|start|trening|zajęcia|jutro|dziś|dzisiaj|między|a)$/i
function dwukropek(cale,przed,odstep,h,m,ile,tekst){
  const zdanieDo=tekst.slice(Math.max(0,ile-90),ile).split(/[.!?;]\s/).at(-1),roznica=/(?:popraw|szybci|wolni|lepi|gorz|strat|różnic|dłuż|krót)\p{L}*(?:\s+\p{L}+)?\s*$/iu.test(zdanieDo)&&/^o$/i.test(przed??'')
  const zegarowe=+h<=23&&+m<=59&&!roznica&&(O_ZEGARZE.test(przed??'')&&(h.length===2||/^(?:o|od|do|przed|koło|godz\.?|godzinie?|godziny|godzinę)$/i.test(przed??''))||h.length===2&&!/^w$/i.test(przed??'')&&!O_CZASIE.test(zdanieDo+' '+(przed??'')))
  const wstep=przed?przed+(odstep||' '):''
  if(!zegarowe)return wstep+trwanie(0,+h,+m,przypadek(przed??''))
  if(/^(?:dziś|dzisiaj|jutro|pojutrze|poniedziałek|wtorek|środa|środę|czwartek|piątek|sobota|sobotę|niedziela|niedzielę|rano|wieczorem)$/i.test(przed??''))return wstep+'o '+zegar(+h,+m,'o')
  return (/^godz\.?$/i.test(przed??'')?'godzina ':wstep)+zegar(+h,+m,przed??'')
}
function plcie(t,plec){
  const wybor=(m,k)=>plec==='k'?k:plec==='m'?m:m+' albo '+k.toLowerCase()
  return t.replace(/(?<!\p{L})(\p{L}{2,}[yi])\/a(?!\p{L})/gu,(c,a)=>wybor(a,a.replace(/y$/,'a').replace(/([kg])i$/,'$1a').replace(/i$/,'ia')))
    .replace(/(?<!\p{L})(\p{L}{2,})(eś|em)\s?\/\s?(?:\p{L}*?)(aś|am)(?!\p{L})/giu,(c,rdzen,a,b)=>wybor(rdzen+a,rdzen.replace(/szed$/,'szł').replace(/ó(?=ł$)/,'o')+b))
    .replace(/(?<!\p{L})(\p{L}{2,})(eś|em)\(-?(aś|am)\)/giu,(c,rdzen,a,b)=>wybor(rdzen+a,rdzen.replace(/szed$/,'szł')+b))
    .replace(/(?<!\p{L})(\p{L}{2,}[yi])\s?\/\s?(\p{L}{2,}a)(?!\p{L})/gu,(c,a,b)=>a.slice(0,2).toLowerCase()===b.slice(0,2).toLowerCase()?wybor(a,b):c)
}
const jak=c=>/^O/.test(c)?'Od ':'od '
const razem=(...f)=>new RegExp(f.join(''),'giu')
export function wymowa(wejscie,{plec=null}={}){
  const zCyfry=/^[\s*_#„"(]*[+\d≈~-]/.test(String(wejscie).replace(/^[\s\p{Extended_Pictographic}\ufe0f]+/u,''))
  let t=String(wejscie)
    // Kod, adresy, numery techniczne, znaczniki i obrazki nie są do czytania.
    .replace(/\x60{3}[\s\S]*?(?:\x60{3}|$)|\x60[^\x60]*\x60|(?:https?:\/\/|www\.|127\.0\.0\.1|localhost)\S*|\b(?:id|sha|token)\s*[:=]\s*\S+|\b[a-f\d-]{16,}\b|<\/?[a-z][^>]*>/gi,' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/^\s*(?:[-•▪]|#+)\s+/gm,'').replace(/[*_#]+(?=\S)|(?<=\S)[*_#]+/g,'').replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u20e3]/gu,' ').replace(/[„”“"]/g,'')
    // Znaki porównań stoją przy liczbach, więc zamieniają się w słowa przed odmianą.
    .replace(/\s*≥\s*/g,' co najmniej ').replace(/\s*≤\s*/g,' co najwyżej ').replace(/(?<=\s|^)>\s*(?=\d)/g,'ponad ').replace(/(?<=\s|^)<\s*(?=\d)/g,'poniżej ').replace(/\s*[≈~]\s*(?=\d)/g,' około ')
    .replace(/(\d)[\u00a0\u202f](?=\d{3}(?!\d))/g,'$1').replace(/(?<![\d×x.,] ?)(\d{2,3}) (\d{3})(?= ?(?:kroków|m(?!\p{L})|zł|kcal))/giu,'$1$2').replace(/[\u00a0\u202f]/g,' ')
  for(const [a,b] of TELEFONY)t=t.replace(a,b)
  t=plcie(t,plec)
  // Podsumowanie biegu jednym długim zdaniem brzmi jak odczyt z tabeli. Trener powie to w trzech krótkich.
  t=t.replace(/((?:prze|po)bieg\p{L}+|pokonał\p{L}+|zrobił\p{L}+)(\s+[\d.,]+ ?km)\s+w\s+(\d+(?::[0-5]\d){1,2}),?\s+(?:ze|przy)\s+średni[mo]\s+temp(?:em|ie)\s+(\d+:[0-5]\d)(?:\s*min)?\s*\/\s*km/giu,(c,co,ile,czas,tem)=>co+ile+'. Zajęło ci to '+trwanie(...naLiczby(czas),'b')+'. Średnie tempo, '+tempo(tem))
  // Zakres dni jednego miesiąca: „od 21 do 27 grudnia”, „21–27 grudnia”.
  t=t.replace(razem('(?:(?<!\\p{L})(od|między)\\s+)?(?<![\\d.,:])([0-3]?\\d)(?:',MYSLNIK,'|\\s+(?:do|a)\\s+)([0-3]?\\d) ('+MIES.join('|')+')(?!\\p{L})'),(c,pr,a,b,m)=>{
    const mies=MIES.indexOf(m.toLowerCase())+1
    if(!(+a>=1&&+a<=31&&+b>=1&&+b<=31))return c
    return (/^[OM]/.test(c)?'Od ':'od ')+porzadkowy(+a,'dop')+' do '+data(b,mies)
  })
  // Daty i dni tygodnia.
  t=t.replace(razem(PRZED,'(?<!\\d)(\\d{4})-(0[1-9]|1[012])-([012]\\d|3[01])(?!\\d)'),(c,pr='',o='',r,m,d)=>pr+o+data(d,m,r,pr))
    .replace(razem(PRZED,'(?<![\\d.])([0-3]?\\d)\\.(0[1-9]|1[012])\\.(\\d{4})(?!\\d)'),(c,pr='',o='',d,m,r)=>pr+o+data(d,m,r,pr))
    .replace(razem(PRZED,'(?<![\\d.,])([0-3]?\\d) ('+MIES.join('|')+')(?: (\\d{4})(?: ?r(?:oku|\\.)?(?!\\p{L}))?)?(?!\\d)'),(c,pr='',o='',d,m,r)=>+d>=1&&+d<=31?pr+o+data(d,MIES.indexOf(m.toLowerCase())+1,r,pr):c)
    .replace(/(?<!\p{L})(pon|pn|wt|śr|czw|cz|pt|sob|sb|niedz|nd)\.(?=[\s,]|$)(?!\s+(?:tempo|tętno|czas|moc|prędkość|kadencja))/giu,(c,d)=>DNI[d.toLowerCase()])
  t=t.replace(/(?<=(?:poniedziałek|wtorek|środa|czwartek|piątek|sobota|niedziela|dnia),? )([0-3]?\d)\.(0[1-9]|1[012])(?![\d.]\d|\d)\.?/giu,(c,d,m)=>data(d,m)+(c.endsWith('.')?'.':''))
    .replace(razem(PRZED,'(?<![\\d.,:])(\\d{1,3}) ?(?:h|godz\\.?) ?([0-5]?\\d)(?: ?min\\.?(?!\\p{L})(?: ?([0-5]?\\d) ?s(?!\\p{L}))?|(?=[\\s,.;!?]|$))'),(c,pr='',o='',h,m,s)=>pr+o+trwanie(+h,+m,+(s??0),przypadek(pr)))
  for(const [a,b] of SKROTY)t=t.replace(a,b)
  t=t.replace(/(?<![\p{L}\d.,])(\d{1,3}) ?[Kk](?!\p{L}|\d)/gu,'$1 km')
    .replace(/(?<=(?<![:\d])\d{1,3}) ?min\/km(?!\p{L})/gu,' min na kilometr')
    // Wynik z setnymi: 1:35:12,47 i 3:05,10.
    .replace(razem(PRZED,'(?<![\\d:])(\\d+):([0-5]\\d):([0-5]\\d)[,.](\\d{1,2})(?!\\d)'),(c,pr='',o='',h,m,s,u)=>{const p=przypadek(pr);return pr+o+[+h&&miara(h,'h',p),+m&&miara(m,'min',p)].filter(Boolean).join(', ')+' i '+miara(+s+','+u,'s',p)})
    .replace(/(?<![\d:])(\d+):([0-5]\d)[,.](\d{1,2})(?!\d)/g,(c,m,s,u)=>(+m?miara(m,'min')+', ':'')+miara(+s+','+u,'s'))
    // Zakresy tempa, godzin i miar.
    .replace(razem('(?:od\\s+)?(\\d{1,2}:[0-5]\\d)(?:',MYSLNIK,'|\\s+do\\s+)(\\d{1,2}:[0-5]\\d)\\s*(?:min\\s*)?\\/\\s*km(?!\\p{L})'),(c,a,b)=>jak(c)+trwanie(...naLiczby(a),'d')+' do '+tempo(b,'d'))
    .replace(razem('(?:od\\s+|w godzinach\\s+)?(?<!\\d)([01]\\d|2[0-3]):([0-5]\\d)(?:',MYSLNIK,'|\\s+do\\s+)([01]?\\d|2[0-3]):([0-5]\\d)(?![\\d:])'),(c,a,b,d,e)=>jak(c)+zegar(+a,+b,'od')+' do '+zegar(+d,+e,'do'))
    .replace(razem('(?:(?<!\\p{L})od\\s+)?(?<![\\d.,:−-])(',NR,')(?:',MYSLNIK,'|\\s+do\\s+)(',NR,')\\s*(',J,')',KRES),(c,a,b,j)=>jak(c)+liczba(a,'d',ZENSKIE.has(JEDNOSTKI[j.toLowerCase()][0]))+' do '+miara(b,j.toLowerCase(),'d')+(c.endsWith('.')&&!/(?:godz|min|sek|pkt)\.$/i.test(c)?'.':''))
    .replace(razem('(?<![\\d.,:\\p{L}-])(\\d{1,3})[–-](\\d{1,3})(?= (?:godzin|minut|sekund|dni|tygodni|powtórzeń|serii|razy|kilometrów|metrów|biegów|treningów|stopni))'),(c,a,b)=>jak(c)+licz(+a,'d')+' do '+licz(+b,'d'))
    // Przerwa między powtórzeniami.
    .replace(/,?\s*(?<!\p{L})p(?:rz)?\.\s*(\d+)\s*(min|s)(?!\p{L})/giu,(c,n,j)=>PRZERWA[n]?', z '+PRZERWA[n]+(j.toLowerCase()==='s'?'sekundową':'minutową')+' przerwą':', przerwa '+miara(n,j.toLowerCase()))
    .replace(/,?\s*(?<!\p{L})p(?:rz)?\.\s*(?=\d)/giu,', przerwa ')
    // Czas z godzinami, tempo, a na końcu dwie liczby z dwukropkiem.
    .replace(razem(PRZED,'(?<![\\d:])(\\d+):([0-5]\\d):([0-5]\\d)(?![\\d:])(?:\\s*h(?!\\p{L}))?'),(c,pr='',o='',h,m,s)=>pr+o+trwanie(+h,+m,+s,przypadek(pr)))
    .replace(razem(PRZED,'(?<![\\d:])(\\d+):([0-5]\\d)\\s*(?:min\\s*)?\\/\\s*km(?!\\p{L})'),(c,pr='',o='',m,s)=>pr+o+tempo(m+':'+s,przypadek(pr)))
    .replace(razem(PRZED,'(?<![\\d:])(\\d+):([0-5]\\d)\\s*(?:min|m:s)(?!\\p{L})'),(c,pr='',o='',m,s)=>pr+o+trwanie(0,+m,+s,przypadek(pr)))
    .replace(razem(PRZED,'(?<![\\d:])(\\d{1,3}):([0-5]\\d)(?![\\d:])'),(c,pr,o,h,m,ile,calosc)=>dwukropek(c,pr,o,h,m,ile+(pr?pr.length:0),calosc))
    .replace(/(?<![\d.,])(\d+)\s*[×x*]\s*(?=\(?\d)/gi,(c,n)=>licz(+n)+' razy ')
    // Liczba z jednostką. Znak przed procentem oznacza zmianę, a plus przed metrami przewyższenie.
    .replace(razem(PRZED,'(?<![\\d.,:])(?:([+−–-]|±)(\\s?))?(?<![\\d.,:])(',NR,')\\s*(',J,')',KRES),(c,pr='',o='',znak,odstep,n,j,...r)=>{
      const k=j.toLowerCase(),[ile,calosc]=r,po=calosc.slice(ile+c.length),przyp=przypadek(pr),kropka=c.endsWith('.')&&(!/^(?:godz|min|sek|pkt)$/.test(k)||!po.trim()||/^\s+\p{Lu}/u.test(po))?'.':''
      // „o 07:05 h” już przeszło wyżej. „4 h” w środku zdania to nadal godziny.
      const wartosc=miara(n,k,przyp,/razy\s*$/.test(pr+o))
      const wstep=pr+o
      if(!znak)return wstep+wartosc+kropka
      // „200 m + 200 m” to dodawanie, a „ – 5 km” to myślnik w zdaniu.
      if(odstep&&(o||ile))return wstep+(znak==='+'?'plus ':znak==='±'?'plus minus ':', ')+wartosc+kropka
      if(znak==='±')return wstep+'plus minus '+wartosc+kropka
      if(k==='%'&&!/^o$/i.test(pr))return wstep.replace(/(zmiana)\s*$/i,'$1: ')+(znak==='+'?'wzrost o ':'spadek o ')+wartosc+kropka
      if(/^o$/i.test(pr))return wstep+wartosc+kropka
      if(k==='m'&&znak==='+')return wstep+wartosc+(/^\s*(?:przewyższ|w górę|podejś)/i.test(po)?'':' przewyższenia')+kropka
      return wstep+(znak==='+'?'plus ':'minus ')+wartosc+kropka
    })
    .replace(/(\d+)(?:[,.](\d+))?\s+(?=(?:kilometr|metr|kilogram|litr|procent|stopni)\p{L}*)/giu,(c,a,b)=>b?liczba(a+','+b)+' ':c)
    // Zakres bez jednostki, na przykład tętna: 140–150.
    .replace(/(?:(?<!\p{L})od\s+)?(?<![\p{L}\d.,:–-])(\d{1,3})\s?–\s?(\d{1,3})(?![\d.,:–\p{L}]\S|\d)/gu,(c,a,b)=>+a<+b?jak(c)+licz(+a,'d')+' do '+licz(+b,'d'):c)
    .replace(/(?<!\p{L})(w|do|z|od) Z([1-5])(?!\p{L}|\d)/giu,(c,pr,n)=>pr+(/^w$/i.test(pr)?' strefie ':' strefy ')+porzadkowy(+n,'zenDop'))
    .replace(/(?<!\p{L})Z([1-5])(?!\p{L}|\d)/gu,(c,n)=>'strefa '+porzadkowy(+n,'zen'))
    .replace(/(?<![\p{L}\d])(CTL|ATL|TSB|HRV|RPE|GPS|GPX|TCX|BMI|OWB\d?|WB\d|BC\d|BPS|PZLA)(?![\p{L}\d])/gu,(c,s)=>literuj(s))
    // Zostały liczby dziesiętne bez jednostki (forma 42,5) i numery wydań (1.3.1).
    .replace(/(?<![\d.,:])(\d+)\.(\d+)\.(\d+)(?![\d.])/g,(c,a,b,d)=>[a,b,d].map(x=>licz(+x)).join(', '))
    .replace(/(?<![\d.,:])([+−-])?(\d+)[.,](\d{1,6})(?![\d:]|[.,]\d)/g,(c,z,a,b)=>(z?z==='+'?'plus ':'minus ':'')+liczba(a+','+b))
    .replace(/(?<![\p{L}\d])[−-](\d+)(?!\d)/gu,(c,n)=>'minus '+licz(+n)).replace(/(?<![\p{L}\d])\+(\d+)(?!\d)/gu,(c,n)=>'plus '+licz(+n))
    .replace(/(?<![\d/.,])(\d{1,2})\/(\d{1,3})(?![\d/])/g,(c,a,b)=>licz(+a)+' na '+licz(+b))
    .replace(/(?<!\p{L})(stref(?:a|ie|y|ę|ą)) ([1-7])(?![\d.,:]\d|\d)/giu,(c,s,n)=>s+' '+porzadkowy(+n,{a:'zen',ę:'zenBier',ą:'zenNarz'}[s.at(-1)]??'zenDop'))
    // Same liczby całkowite. Lata i numery sklejone z literami zostają dla głosu, bo ich odmiana zależy od reszty zdania.
    .replace(/(?<=(?<!\p{L})o )(\d|1\d|2[0-3])(?=[.,!?]|\s+(?:rano|wieczorem|po południu)|\s*$)/giu,(c,n)=>zegar(+n,0,'o'))
    .replace(razem(PRZED,'(?<![\\d.,:/\\p{L}-])(\\d{1,6})(?![\\d/:\\p{L}-]|[.,]\\d)(?=(?:\\s+(\\p{L}+))?)'),(c,pr='',o='',n,po='')=>/^(?:19|20)\d\d$/.test(n)&&!/^(?:krok|metr|kcal|kilometr)/i.test(po)?c:
      pr+o+licz(+n,+n===1&&pr&&ZENSKIE_SLOWA.test(po)&&!/a$/.test(po)?'b':przypadek(pr)==='d'||/^(?:zawodnik|biegacz|trener|klient|uczestnik|znajom)/i.test(po)&&+n>1?'d':'m',ZENSKIE_SLOWA.test(po)))
    // Znaki, które na ekranie coś znaczą, a dla głosu są ciszą albo słowem.
    .replace(/\s*[≈~]\s*/g,' około ').replace(/\s*≥\s*/g,' co najmniej ').replace(/\s*≤\s*/g,' co najwyżej ').replace(/\s+>\s+/g,' więcej niż ').replace(/\s+<\s+/g,' mniej niż ').replace(/\s+=\s+/g,' równa się ').replace(/\s\+\s/g,' plus ').replace(/±\s*/g,'plus minus ').replace(/\s*&\s*/g,' i ')
    .replace(/\s*[→·•|]\s*/g,', ').replace(/\s+[–—-]\s+/g,', ').replace(/\s*\(\s*/g,', ').replace(/\s*\)\s*(?=[.,;:!?])/g,'').replace(/\s*\)\s*/g,', ').replace(/\[|\]/g,' ')
    .replace(/\s*\n+\s*/g,'. ').replace(/([.!?:;,])(?:\s*[.,])+/g,'$1').replace(/\s+([.,;:!?])/g,'$1').replace(/\s+/g,' ').replace(/^[\s.,;:]+|[\s,;]+$/g,'')
  t=t.replace(/(?<!\p{L})(z)ostało (?=godzina|jedna)/giu,'$1ostała ')
  // Zdanie zaczyna się wielką literą także wtedy, gdy na ekranie zaczynało się od cyfry.
  if(zCyfry)t=t.replace(/^\p{Ll}/u,z=>z.toUpperCase())
  return t.replace(/([.!?]\s+)(\p{Ll})/gu,(c,a,b)=>/(?:^|\s)(?:\p{L}{1,3})\.\s+$/u.test(a)?c:a+b.toUpperCase())
}
