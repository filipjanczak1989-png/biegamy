import {CELE,celSlowem,nazwaKroku} from './trening.mjs'
// Pliki do innych programów: kalendarz (iCalendar, RFC 5545) i trening ze strukturą (FIT Workout). Powstają w przeglądarce, nic nie wysyłają.
// Opis pól i ograniczenia: dokumenty/WYMIANA.md. Plik FIT sprawdził niezależny dekoder; na prawdziwym zegarku nikt go jeszcze nie wczytał.
const esc=t=>String(t).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1')
// Linia ma najwyżej 75 bajtów, a znak nie może zostać przecięty w połowie.
function zlam(linia){
  const wynik=[]
  let teraz='',n=0
  for(const z of linia){
    const b=new TextEncoder().encode(z).length
    if(n+b>(wynik.length?74:75)){wynik.push(teraz);teraz='';n=0}
    teraz+=z
    n+=b
  }
  return [...wynik,teraz].join('\r\n ')
}
const dodaj=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)
// wydarzenia: [{id,dzien,do?,tytul,opis?}]. Całodniowe, bo plan zna dzień i porę, a nie godzinę.
export function ics(wydarzenia,{nazwa='BiegaMy · plan',teraz=Date.now()}={}){
  const znak=new Date(teraz).toISOString().replace(/[-:]|\.\d+/g,'')
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BiegaMy//One//PL','CALSCALE:GREGORIAN','X-WR-CALNAME:'+esc(nazwa),
    ...wydarzenia.flatMap(w=>['BEGIN:VEVENT','UID:'+esc(w.id)+'@biegamy.one','DTSTAMP:'+znak,'DTSTART;VALUE=DATE:'+w.dzien.replaceAll('-',''),'DTEND;VALUE=DATE:'+dodaj(w.do??w.dzien,1).replaceAll('-',''),'SUMMARY:'+esc(w.tytul),...(w.opis?['DESCRIPTION:'+esc(w.opis)]:[]),'TRANSP:TRANSPARENT','END:VEVENT']),
    'END:VCALENDAR'].map(zlam).join('\r\n')+'\r\n'
}

const SPORT={bieg:1,Rower:2,Pływanie:5,'Trening siłowy':10,Spacer:11}
const INTENSYWNOSC={Rozgrzewka:2,Schłodzenie:3,Trucht:4,Przerwa:1,Marsz:4}
export const LIMIT_KROKOW=50
// Kroki FIT z budowy treningu. Seria n × (praca, przerwa) to n−1 powtórzeń z przerwą i ostatnia praca, bo po niej przerwy nie ma.
// Seria w serii zostaje rozpisana: zagnieżdżenia wiele zegarków nie odtwarza.
export function krokiFit(b,sport='bieg'){
  const uwagi=new Set,wynik=[]
  const krok=k=>{
    const s={nazwa:nazwaKroku(k),trwanie:k.sekundy?[0,k.sekundy*1000]:k.metry?[1,k.metry*100]:[5,0],cel:[2,0,0,0],intensywnosc:INTENSYWNOSC[k.rodzaj]??(['Interwał','Podbieg','Rytm','Przebieżka','Fartlek'].includes(k.rodzaj)?5:0),notatka:k.uwagi??''},c=k.cel
    if(!c)return s
    const v=sek=>Math.round(1e6/sek)
    if(c.miara==='tempo')s.cel=[0,0,v(Math.max(c.od,c.do)),v(Math.min(c.od,c.do))]
    else if(c.miara==='czas')s.cel=[0,0,Math.round(k.metry*1000/c.do),Math.round(k.metry*1000/c.od)]
    else if(c.miara==='predkosc')s.cel=[0,0,Math.round(Math.min(c.od,c.do)/3.6*1000),Math.round(Math.max(c.od,c.do)/3.6*1000)]
    else if(c.miara==='tetno')s.cel=[1,0,Math.min(c.od,c.do)+100,Math.max(c.od,c.do)+100]
    else if(c.miara==='moc')s.cel=[4,0,Math.min(c.od,c.do)+1000,Math.max(c.od,c.do)+1000]
    else uwagi.add(CELE[c.miara].nazwa.toLowerCase())
    s.notatka=[celSlowem(k),k.uwagi].filter(Boolean).join('. ')
    return s
  }
  const lista=l=>{for(const k of l)k.powtorz?blok(k):wynik.push(krok(k))}
  function blok(k){
    const zlozony=k.kroki.some(x=>x.powtorz),razy=k.przerwa?k.powtorz-1:k.powtorz
    if(zlozony){for(let i=0;i<k.powtorz;i++){lista(k.kroki);if(k.przerwa&&i<k.powtorz-1)wynik.push(krok(k.przerwa))}return}
    if(razy>=2){
      const od=wynik.length
      lista([...k.kroki,...(k.przerwa?[k.przerwa]:[])])
      wynik.push({powtorz:razy,od})
      if(k.przerwa)lista(k.kroki)
    }else for(let i=0;i<k.powtorz;i++)lista([...k.kroki,...(k.przerwa&&i<k.powtorz-1?[k.przerwa]:[])])
  }
  lista(b.kroki)
  if(wynik.length>LIMIT_KROKOW)throw Object.assign(Error('Ten trening ma '+wynik.length+' kroków, a plik na zegarek mieści '+LIMIT_KROKOW+'. Skróć serie albo podziel trening.'),{kod:400})
  return {kroki:wynik,sport:SPORT[sport]??0,wNotatkach:[...uwagi]}
}
const crc=b=>{let x=0;for(const n of b){x^=n;for(let i=0;i<8;i++)x=x&1?(x>>>1)^0xa001:x>>>1}return [x&255,x>>8]}
export function fitTreningu(budowa,{nazwa='Trening BiegaMy',sport='bieg',teraz=Date.now()}={}){
  const {kroki,sport:nrSportu,wNotatkach}=krokiFit(budowa,sport),bajty=[],TYP={1:0,2:132,4:134}
  const w=(n,x)=>{for(let i=0;i<n;i++)bajty.push(Math.floor(x/2**(8*i))%256)}
  // Tekst FIT kończy się zerem. Skracamy po całych znakach UTF-8.
  const tekst=(t,n)=>{const b=[];for(const z of t){const x=new TextEncoder().encode(z);if(b.length+x.length>n-1)break;b.push(...x)}while(b.length<n)b.push(0);bajty.push(...b)}
  const def=(id,nr,pola)=>{w(1,64+id);w(1,0);w(1,0);w(2,nr);w(1,pola.length);for(const [pole,n,t] of pola){w(1,pole);w(1,n);w(1,t??TYP[n])}}
  def(0,0,[[0,1],[1,2],[2,2],[4,4],[3,4,140]])
  w(1,0);w(1,5);w(2,255);w(2,0);w(4,Math.floor((teraz-Date.UTC(1989,11,31))/1000));w(4,Math.floor(teraz/1000)%4294967295||1)
  def(1,26,[[4,1],[6,2],[8,40,7]])
  w(1,1);w(1,nrSportu);w(2,kroki.length);tekst(nazwa,40)
  def(2,27,[[254,2],[0,32,7],[1,1],[2,4],[3,1],[4,4],[5,4],[6,4],[7,1],[8,64,7]])
  for(const [i,k] of kroki.entries()){
    w(1,2);w(2,i)
    if(k.powtorz){tekst('',32);w(1,6);w(4,k.od);w(1,255);w(4,k.powtorz);w(4,4294967295);w(4,4294967295);w(1,255);tekst('',64);continue}
    const [typ,wart,a,z]=k.cel
    tekst(k.nazwa,32);w(1,k.trwanie[0]);w(4,k.trwanie[1]);w(1,typ);w(4,wart);w(4,a);w(4,z);w(1,k.intensywnosc);tekst(k.notatka,64)
  }
  const g=[14,32,84,8,...[0,1,2,3].map(i=>Math.floor(bajty.length/2**(8*i))%256),46,70,73,84],cale=[...g,...crc(g),...bajty]
  return {bajty:new Uint8Array([...cale,...crc(cale)]),krokow:kroki.length,wNotatkach}
}
