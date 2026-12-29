// Jednostki kanoniczne wspólnego podglądu. Brak wartości nie oznacza zera.
export const pola={
 sport:'Aktywność',dzien:'Data',start:'Start (czas polski)',km:'Dystans (km)',czas:'Czas całkowity (s)',
 ruch:'Czas ruchu (s)',tempo:'Tempo (s/km)',predkosc:'Prędkość (km/h)',hr:'Tętno średnie (bpm)',
 max:'Tętno maksymalne (bpm)',kadencja:'Kadencja / min',moc:'Moc (W)',wznios:'Przewyższenie (m)',
 kcal:'Energia (kcal)',lapy:'Międzyczasy (nr i czas)'
}
const liczba=s=>Number(s.replace(',','.'))
const zaokr=x=>Math.round(x*1000)/1000
const czas=s=>s.split(':').reduce((n,x)=>60*n+Number(x),0)
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l').trim()
const dwa=x=>String(x).padStart(2,'0')
const mila=1.609344
const miesiace=['jan|sty','feb|lut','mar','apr|kwi','may|maj','jun|cze','jul|lip','aug|sie','sep|wrz','oct|paz','nov|lis','dec|gru']
function dataSlownie(s){
 const m=s.match(/\b(\d{1,2}) +([a-z]{3,})\.? +([12]\d{3})\b/)??s.match(/\b([a-z]{3,})\.? +(\d{1,2}),? +([12]\d{3})\b/)
 if(!m)return
 const i=miesiace.findIndex(n=>new RegExp('^('+n+')').test(+m[1]?m[2]:m[1]))
 if(i>=0)return m[3]+'-'+dwa(i+1)+'-'+dwa(+m[1]?m[1]:m[2])
}
const etykiety=[
 ['ruch',/moving time|time moving|czas (?:w )?ruchu/],
 ['czas',/elapsed time|total time|duration|czas calkowity|laczny czas|czas trwania|czas laczny/],
 ['tempo',/tempo|pace/],['predkosc',/speed|predkosc/],['km',/distance|dystans|odleglosc/],
 ['max',/(?:max|maks).*(?:hr\b|tetn|heart)|(?:hr\b|tetn|heart).*?(?:max|maks)/],
 ['hr',/(?:avg|average|sred|sr\.).*(?:hr\b|tetn|heart)|(?:hr\b|tetn|heart).*?(?:avg|average|sred|sr\.)/],
 ['kadencja',/kadenc|cadence/],['moc',/\bmoc\b|power/],['wznios',/elevation gain|ascent|wznios|przewyzsz|suma podej/],
 ['kcal',/calories|kalorie|kcal/]
]
export function odczyt(tekst){
 const dane={},uwagi=[],sporne=new Set(),lapy=[]
 function dodaj(k,v,wiersz,przeliczone=false){
  if(v===undefined||sporne.has(k))return
  if(dane[k]&&dane[k].v!==v){
   delete dane[k];sporne.add(k);uwagi.push('Różne odczyty pola '+pola[k]);return
  }
  dane[k]={v,wiersz,stan:przeliczone?'przeliczone':'odczyt'}
 }
 let oczekuje,sekcja=false
 for(const surowy of tekst.slice(0,20000).split(/\n/)){
  let s=norm(surowy).replace(/\s*:\s*/g,':')
  if(!s)continue
  // Nominał organizatora nie jest drugim pomiarem GPS.
  if(/^(?:dystans nominalny|race distance)\b/.test(s)){oczekuje=undefined;continue}
  if(oczekuje&&/^\d/.test(s))s=oczekuje+' '+s
  oczekuje=undefined
  if(/^(?:lap[s]?|split[s]?|miedzyczas[y]?|okrazenie|okrazenia)\b/.test(s))sekcja=true
  if(sekcja){
   const lap=s.match(/(?:^|\s)(\d{1,3})[.) :–-]+(\d{1,3}:[0-5]\d(?::[0-5]\d)?)(?![:\d])/)
   if(lap)lapy.push(lap[1]+' '+lap[2])
   continue
  }
  const sport=[['Bieg',/\b(run|running|bieg|bieganie|treadmill|bieznia)\b/],['Rower',/\b(cycling|ride|rower|bike|kolarstwo)\b/],['Spacer',/\b(walk|walking|spacer)\b/],['Pływanie',/\b(swimming|swim|plywanie)\b/],['Trening siłowy',/strength training|trening silowy/]]
  for(const [typ,re] of sport)if(re.test(s))dodaj('sport',typ,surowy)
  const data=s.match(/\b(20\d\d)[.\/-](\d\d?)[.\/-](\d\d?)\b/),d=s.match(/\b(\d\d?)([.\/-])(\d\d?)\2(20\d\d)\b/)
  if(data)dodaj('dzien',data[1]+'-'+dwa(data[2])+'-'+dwa(data[3]),surowy)
  else if(d){
   if(d[2]==='/'&&+d[1]<=12&&+d[3]<=12)uwagi.push('Niejednoznaczna kolejność dnia i miesiąca.')
   else{
    const usa=d[2]==='/'&&+d[3]>12
    dodaj('dzien',d[4]+'-'+dwa(d[usa?1:3])+'-'+dwa(d[usa?3:1]),surowy)
   }
  }
  const slowa=dataSlownie(s)
  if(slowa)dodaj('dzien',slowa,surowy)
  const t=s.match(/(?:^|[^\d:])(\d{1,4}:[0-5]\d(?::[0-5]\d)?)(?![:\d])/)
  if(t&&(data||d||slowa||/^(?:start|godzina|time of day|rozpoczecie)\b/.test(s))&&!/pace|tempo|\/km|\/mi/.test(s)){
   let [h,m,sek]=t[1].split(':')
   if(/\b[ap]m\b/.test(s)&&+h>=1&&+h<=12)h=+h%12+(/pm/.test(s)?12:0)
   if(!+sek)dodaj('start',dwa(h)+':'+m,surowy)
   else uwagi.push('Start ma sekundy. Potwierdź minutę w formularzu.')
   continue
  }
  const k=etykiety.find(([,re])=>re.test(s))?.[0]??(
   /^\d+([.,]\d+)?\s*(km|mi|miles?)$/.test(s)?'km':
   /^\d+:[0-5]\d\s*(?:min)?\s*\/(km|mi)$/.test(s)?'tempo':
   /^\d+([.,]\d+)?\s*(km\/h|mph)$/.test(s)?'predkosc':undefined)
  if(!/\d/.test(s)){if(k||/^start/.test(s))oczekuje=s;continue}
  if(!k)continue
  if(/\d[.,]\d*[.,]\d|\d\s+\d|[-−]\s*\d/.test(s)&&!data&&!d){uwagi.push('Sprawdź separatory pola '+pola[k]);continue}
  if(k==='czas'||k==='ruch'||k==='tempo'){
   const h=s.match(/\b(?:(\d{1,2})\s*(?:h|godz)\.?\s*)?(\d{1,3})\s*min\.?\s*(\d{1,2})\s*s\b/)
   if(!t&&h&&k!=='tempo'&&+h[3]<60&&(!h[1]||+h[2]<60)){
    dodaj(k,3600*Number(h[1]??0)+60*Number(h[2])+Number(h[3]),surowy,true);continue
   }
   const jednostka=s.match(/(?:\/|per\s+|min\s+)\s*(km|mi(?:le)?)\b/)
   if(!t||/\d:\d\d[.,]\d/.test(s)||k==='tempo'&&!jednostka||k!=='tempo'&&jednostka){uwagi.push('Niejasny format czasu lub tempa.');continue}
   const miles=jednostka?.[1]?.startsWith('mi')
   dodaj(k,Math.round(czas(t[1])/(miles?mila:1)),surowy,!!miles);continue
  }
  const liczby=s.match(/\d+(?:[.,]\d+)?/g)
  if(liczby?.length!==1){uwagi.push('Kilka liczb dla '+pola[k]);continue}
  const n=liczba(liczby[0])
  if(/^[0-9]{1,3}[.,][0-9]{3}$/.test(liczby[0])&&k!=='km'){uwagi.push('Niejasny separator dla '+pola[k]);continue}
  if(k==='km'){
   const u=s.match(/\d\s*(km|mi|miles?|mil|m)\b(?!\s*\/)/)?.[1]
   if(!u||/\b(?:lap|split|okrazenie)\b/.test(s)){uwagi.push('Brak pewnej jednostki dystansu.');continue}
   dodaj(k,zaokr(n*(u==='m'?.001:u==='km'?1:mila)),surowy,u!=='km')
  }else if(k==='predkosc'){
   if(/mph|mi\/h/.test(s))dodaj(k,zaokr(n*mila),surowy,true)
   else if(/km\s*\/\s*h|kmh|kph/.test(s))dodaj(k,n,surowy)
  }else if(k==='wznios'&&/\bft\b/.test(s))dodaj(k,Math.round(n*.3048),surowy,true)
  else if(k!=='wznios'||/\d\s*m\b/.test(s))dodaj(k,n,surowy)
 }
 if(lapy.length)dodaj('lapy',lapy.join(' · '),'Okrążenia')
 if(sekcja&&!dane.km)uwagi.push('Sprawdź, czy widzisz cały trening, czy tylko okrążenia.')
 return {dane,uwagi}
}
export function polacz(wyniki){
 const dane={},uwagi=[],konflikty=[],obrazy=new Map()
 for(const [i,w] of wyniki.entries()){
  uwagi.push(...w.uwagi)
  const podpis=JSON.stringify(Object.entries(w.dane).map(([k,x])=>[k,x.v]).sort())
  if(obrazy.has(podpis))uwagi.push('Powtórzony zestaw wartości. Nie sumuję dystansu.')
  obrazy.set(podpis,i)
  for(const [k,x] of Object.entries(w.dane)){
   if(dane[k]&&dane[k].v!==x.v){
    konflikty.push(pola[k]+' — obraz '+dane[k].nr+' i '+(i+1))
    dane[k].stan='niepewne'
   }else dane[k]??={...x,nr:i+1}
  }
 }
 if(wyniki.length>1)uwagi.push('Sprawdź, czy wszystkie zdjęcia dotyczą tego samego treningu.')
 return {dane,uwagi:[...new Set(uwagi)],konflikty}
}
export function sprawdz(w){
 const b=[]
 if(w.dzien&&(!/^20\d\d-\d\d-\d\d$/.test(w.dzien)||!Number.isFinite(Date.parse(w.dzien))||new Date(w.dzien).toISOString().slice(0,10)!==w.dzien))b.push('Nieprawidłowa data.')
 if(w.start&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(w.start))b.push('Sprawdź godzinę.')
 for(const [k,min,max] of [['km',.001,10000],['czas',1,172800],['ruch',1,172800],['tempo',15,7200],['predkosc',.1,200],['hr',20,250],['max',20,260],['kadencja',1,350],['moc',0,3000],['wznios',0,20000],['kcal',0,50000]]){
  if(w[k]!=null&&(!Number.isFinite(w[k])||w[k]<min||w[k]>max||!['km','predkosc'].includes(k)&&!Number.isInteger(w[k])))b.push('Sprawdź pole '+pola[k]+'.')
 }
 if(w.km&&zaokr(w.km)!==w.km)b.push('Podaj dystans z dokładnością do metra.')
 if(w.hr>w.max)b.push('Średnie tętno przekracza maksymalne.')
 if(w.ruch>w.czas)b.push('Czas ruchu przekracza całkowity.')
 if(w.km&&w.czas){
  const t=[w.czas,w.ruch].filter(Boolean).map(s=>s/w.km)
  if(w.tempo&&t.every(x=>Math.abs(x/w.tempo-1)>.08))b.push('Tempo nie zgadza się z dystansem i czasem. Sprawdź mile i kilometry.')
  if(w.predkosc&&t.every(x=>Math.abs(3600/x/w.predkosc-1)>.08))b.push('Prędkość nie zgadza się z czasem.')
  if(3600/t[0]>(w.sport==='Bieg'?48:200))b.push('Niemożliwa prędkość. Sprawdź czas i jednostki.')
 }
 return b
}
