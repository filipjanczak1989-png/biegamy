import {cwiczenia,indeks} from './ruch.mjs'

// A = pomiar laboratoryjny, B = tylko obserwacja wskaźnika, C = instrukcja.
const wpis=(n,i,klasa,opis,limit,sekundy=null)=>({n,i,klasa,opis,limit,sekundy})
const podstawy=[
 ['Zejście i powrót do stania','Pozycja z boku nie mierzy kierunku kolan.'],
 ['Opuszczenie i wypchnięcie','Widać tylko bliższy łokieć.'],
 ['Rozstaw i złączenie nóg z ruchem rąk','Obie dłonie muszą zmieścić się w kadrze.'],
 ['Krok, obniżenie, powrót','Stronę i kierunek kroku potwierdź ręcznie.'],
 ['Unieś i opuść piętę','But zasłaniający piętę zaburza wynik.'],
 ['Zegnij i wyprostuj łokieć','Pomiar jednej strony.'],
 ['Odwiedź ramiona i wróć','Oba barki i łokcie muszą być widoczne.'],
 ['Wyciśnij i wróć do pozycji początkowej','Nadgarstki widoczne nad barkami.'],
 ['Unieś kolano i odstaw','Liczy tylko śledzoną stronę.'],
 ['Ustaw się i utrzymaj pozycję','Mierzony czas w rzucie bocznym.']
]
export const biblioteka=cwiczenia.map(([n],i)=>wpis(n,i,'A',...podstawy[i],i===9?15:null))
for(const [n,i,limit] of [
 ['Przysiad z kettlem',0,'Chwyt i ciężar poza analizą.'],['Przysiad z przodu',0,'Nie ocenia ułożenia sztangi.'],
 ['Przysiad z gumą',0,'Napięcie gumy poza analizą.'],['Zakrok',3,'Nie rozróżnia kierunku kroku.'],
 ['Wykrok z hantlami',3,'Nie mierzy obciążenia ani strony.'],['Uginanie ramion z hantlami',5,'Tylko bliższa ręka.'],
 ['Unoszenie ramion z hantlami',6,'Brak pomiaru obciążenia.'],['Wyciskanie hantli',7,'Brak oceny chwytu.']
])biblioteka.push(wpis(n,i,'A',podstawy[i][0],limit))
for(const [n,i,opis,limit] of [
 ['Przysiad bułgarski',0,'Zejdź i wróć na nodze podporowej','Może śledzić nogę na ławce.'],
 ['Przysiad na jednej nodze',0,'Ugnij nogę podporową i wróć','Może śledzić nogę wolną.'],
 ['Przysiad do krzesła',0,'Usiądź i wstań','Brak detekcji kontaktu z siedziskiem.'],
 ['Marsz z wysokim kolanem',8,'Unoś kolana naprzemiennie','Tylko jedna strona.'],
 ['Skip A',8,'Pracuj naprzemiennie w miejscu','Możliwe pominięcia szybkich faz.'],
 ['Mobilizacja biodra',8,'Przyciągnij kolano i odstaw','Rotacja poza płaszczyzną.'],
 ['Wiosłowanie',5,'Przyciągnij ciężar i opuść','Brak oceny tułowia.'],
 ['Uginanie ramion z gumą',5,'Zegnij rękę i wróć','Brak pomiaru oporu.'],
 ['Krążenia ramion',6,'Zatocz koło i wróć','Nie określa kierunku w głąb.'],
 ['Rozciąganie gumy nad głową',6,'Unieś ręce i wróć','Rozciągnięcie gumy poza analizą.'],
 ['Wspięcie jednonóż',4,'Unieś piętę i opuść','Może pomylić stopy.']
])biblioteka.push(wpis(n,i,'B',opis,limit))
for(const [n,opis] of [
 ['Mostek biodrowy','Leżąc unieś biodra i opuść.'],['Mostek jednonóż','Unieś biodra z jedną nogą w górze.'],
 ['Deska boczna','Ustaw się bokiem, utrzymaj i odpocznij.'],['Martwy robak','Na plecach wyprostuj przeciwną rękę i nogę, wróć.'],
 ['Pies i ptak','W klęku wyciągnij przeciwną rękę i nogę, wróć.'],['Stanie jednonóż','Stań przy podporze, unieś stopę i odstaw.'],
 ['Chód boczny z gumą','Wykonaj krok w bok, dostaw drugą nogę.'],['Mobilizacja kostki','Przenieś kolano w przód i wróć.'],
 ['Rozgrzewka biegowa','Zacznij spokojnym marszem w miejscu.'],['Pajacyk bez podskoku','Odstawiaj nogę w bok, unosząc ramiona.'],
 ['Spacer farmera','Przejdź krótki odcinek, odłóż ciężary.']
])biblioteka.push(wpis(n,-1,'C',opis,'Samodzielnie potwierdź czas pracy.',30))
export function ruch(n){
 return biblioteka.find(x=>x.n===n)??(indeks(n)>=0?biblioteka[indeks(n)]:wpis(n,-1,'C','Skorzystaj z instrukcji planu.','Ręcznie.'))
}
export const profile={'Automatycznie':[640,480,12,30],'CPU fallback':[320,240,6,20],Potato:[384,288,7,24],'Intel UHD 605':[480,360,9,30],Standard:[640,480,12,30],High:[960,720,16,60]}
export function regulator(fps){
 let hz=fps,suma=0,n=0,ok=0,poziom='pomiar',poprzedni=null
 return {get hz(){return hz},get poziom(){return poziom},dodaj(ms,t){
  if(!Number.isFinite(ms)||ms<0)return
  if(n===0)poprzedni=t
  suma+=ms
  if(++n<24)return
  const obc=suma*hz/n
  const realnie=t>poprzedni?1000*(n-1)/(t-poprzedni):hz
  if(realnie<5||obc>780)poziom='niski'
  else if(realnie<8||obc>560)poziom='lekki'
  else if(obc<450&&realnie>=8)poziom='pełny'
  if(obc>680){hz=Math.max(5,hz-2);ok=0}
  else if(obc<390&&++ok>=3){hz=Math.min(fps,hz+1);ok=0}
  else if(obc>=390)ok=0
  n=suma=0
 }}
}
export function kalibracja(i){
 let od=null,format='',ostatnio=null,strona=null,stabilna=false,luka=false,graniczna=null
 return (p,t,w,h,jasnosc,ile=1,seria=false)=>{
  const nie=tekst=>{
   od=strona=graniczna=null
   stabilna=luka=false
   return {ok:false,tekst}
  }
  const zmiana=format&&format!==w+'x'+h
  const dt=ostatnio===null?0:t-ostatnio
  format=w+'x'+h;ostatnio=t
  if(zmiana||dt>400||dt<0||!Number.isFinite(t))return nie('Zmiana obrazu lub przerwa w śledzeniu.')
  if(ile>1)return nie('W kadrze jest więcej osób. Pomiar zatrzymany.')
  if(ile!==1||!p)return nie('Stań w kadrze. Ustaw telefon stabilnie.')
  if(!(jasnosc>=36&&jasnosc<=232))return nie('Zmień oświetlenie. Ustaw światło przed sobą.')
  // Pierwsza słaba próbka nie dostarcza kąta ani czasu. Druga kończy ciągłość.
  const brak=tekst=>{
   if(!seria||!stabilna||luka)return nie(tekst)
   luka=true
   return {ok:false,pauza:true,tekst}
  }
  const [na,bok,ids]=cwiczenia[i]
  const lezy=i===1||i===9
  const widac=j=>p[j]?.q>=.65&&p[j].x>=0&&p[j].x<=w&&p[j].y>=0&&p[j].y<=h
  // W widoku bocznym dalsze stawy mogą być zasłonięte przez bliższe.
  // Wymagamy pełnego łańcucha po jednej stronie, bez składania z obu.
  const bokiem=bok==='Bokiem'
  const nogi=i===3?[23,24,25,26,27,28]:[]
  if(![27,28].some(widac)||(!bokiem||i===3)&&![27,28].every(widac))return brak('Nie widzę stóp potrzebnych do pomiaru.')
  if(bokiem){
   const potrzebne=[11,23,25,27,...(i===3?[]:ids)]
   const ma=b=>potrzebne.every(j=>widac(j+b))
   if(!nogi.every(widac)||![0,1].some(ma))return brak(!widac(25)&&!widac(26)?'Zgubiłem na chwilę Twoje kolano.':'Pokaż całą stronę od barku do stopy.')
   const jakosc=b=>Math.min(...potrzebne.map(j=>p[j+b]?.q??0))
   strona??=jakosc(1)>jakosc(0)?1:0
   if(!ma(strona))return brak('Straciłem śledzoną stronę.')
  }else if(![11,12,23,24,25,26,...ids].every(widac))return brak('Pokaż potrzebne stawy z przodu.')
  const d=(a,b)=>Math.hypot(p[a].x-p[b].x,p[a].y-p[b].y)
  const skala=bokiem?d(11+strona,23+strona):(d(11,23)+d(12,24))/2
  if(skala<.12*(lezy?w:h))return nie('Podejdź bliżej i pokaż całą sylwetkę.')
  const punkty=p.filter(a=>a.q>=.65)
  if(punkty.some(a=>a.x<w*.035||a.x>w*.965||a.y<h*.035||a.y>h*.965)||
    (!lezy&&(bokiem?p[11+strona].y:Math.min(p[11].y,p[12].y))<skala*.61))return nie('Jeszcze pół kroku do tyłu. Zostaw miejsce na ruch.')
  if(lezy&&w<h)return nie('Ułóż telefon poziomo, żeby było widać całe ciało.')
  const szer=widac(11)&&widac(12)?d(11,12)/skala:0
  const zle=bokiem?szer>.57:szer<.48
  if(zle){
   graniczna??=t
   // Histereza tylko przy ruchu. Wyraźny obrót wymaga ponownego ustawienia.
   if(!seria||!stabilna||t-graniczna>250||(bokiem?szer>.65:szer<.40))
    return nie(bokiem?'Obróć się bokiem do kamery.':'Ustaw się przodem do kamery.')
  }else graniczna=null
  luka=false
  od??=t
  stabilna=t-od>=850
  return stabilna?{ok:true,strona,tekst:seria?'Śledzenie aktywne.':'Widzę potrzebne punkty. Sprawdź wolne miejsce i zacznij, gdy chcesz.'}:{ok:false,tekst:'Zostań chwilę w tej pozycji.'}
 }
}
// Tylko podsumowania geometryczne w pamięci bieżącego treningu.
export function obserwacja(i){
 let last=null,min=Infinity,max=-Infinity,pierwszy=null,czas=0,pauza=0,amplituda=0,liczba=0,rytm=0,roznica=0
 return (z,t,p)=>{
  if(z.pewnosc<75||z.v===null){
   min=Infinity;max=-Infinity;last=pierwszy=null
   return {tekst:z.opis}
  }
  pierwszy??=t
  min=Math.min(min,z.v);max=Math.max(max,z.v)
  if([2,6,7].includes(i)&&p)roznica=Math.abs(p[15].y-p[16].y)/Math.max(1,Math.hypot(p[11].x-p[12].x,p[11].y-p[12].y))
  if(z.ile>liczba){
   amplituda=max-min;liczba=z.ile
   const dt=(t-(last??pierwszy))/1000
   rytm=czas>0&&Math.abs(dt-czas)>czas*.5
   czas=dt;last=t;min=max=z.v
  }
  pauza=t-(last??pierwszy)
  const tekst=i===9?z.opis+' · wahanie '+Math.round(max-min)+'°':roznica>.35?'Dłonie są na różnej wysokości w obrazie':pauza>5500?'Przerwa lub wolny ruch':rytm?'Zmiana rytmu':czas?'Ostatni cykl '+czas.toFixed(1)+' s':z.opis
  return {tekst,amplituda,czas,pauza}
 }
}
