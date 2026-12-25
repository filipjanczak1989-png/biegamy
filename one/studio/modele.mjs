// Model finansowy na liczbach wymyślonych. Bez bazy, bez kont i bez płatności: te same założenia dają zawsze ten sam wynik.
// Kwoty w groszach w środku, w złotych na zewnątrz.
import {wymagaj,pola,liczba} from './wspolne.mjs'

export const PODPIS='DANE SYNTETYCZNE · model, nie księgowość'
export const ZALOZENIA=Object.freeze({klienci:120,nowiMiesiecznie:14,odejsciaProcent:7,wizytyMiesiecznie:6,cenaWejscia:35,cenaMiesiac:169,cenaRok:139,cenaTrening:140,treningiProcent:12,kosztyStale:14500,kosztWizyty:4,sezonowosc:15})
const GRANICE={klienci:[1,20000],nowiMiesiecznie:[0,2000],odejsciaProcent:[0,60],wizytyMiesiecznie:[1,31],cenaWejscia:[0,1000],cenaMiesiac:[0,5000],cenaRok:[0,5000],cenaTrening:[0,2000],treningiProcent:[0,100],kosztyStale:[0,2000000],kosztWizyty:[0,500],sezonowosc:[0,60]}
// Styczeń i wrzesień to szczyty zapisów, wakacje i grudzień to dołek.
const SEZON=[1,.6,.3,.1,-.1,-.5,-.9,-.8,.7,.4,0,-.8]
// odejscia i nowi: jak model zmienia zachowanie klientów wobec założeń. To hipotezy do sprawdzenia, a nie pomiar rynku.
export const MODELE=Object.freeze({
  wejscia:{nazwa:'Płatność za wejście',odejscia:1.35,nowi:1.15,opis:'Bez zobowiązań. Przychód idzie za frekwencją, więc wakacje bolą najbardziej.'},
  miesieczny:{nazwa:'Karnet miesięczny',odejscia:1,nowi:1,opis:'Stała opłata co miesiąc, rezygnacja kiedykolwiek.'},
  roczny:{nazwa:'Umowa roczna',odejscia:.45,nowi:.7,opis:'Niższa cena za stałość. Mniej odejść, ale trudniej zacząć.'},
  mieszany:{nazwa:'Karnet i treningi z trenerem',odejscia:.8,nowi:.95,opis:'Karnet miesięczny, a część klientów dokupuje trening indywidualny.'}
})
export function sprawdzZalozenia(z){
  pola(z,Object.keys(ZALOZENIA).join(' '))
  for(const [k,[a,b]] of Object.entries(GRANICE))liczba(z[k],a,b)
  return z
}
const zl=g=>Math.round(g/100)
export function symuluj(z,model,{od='2027-01',miesiecy=24}={}){
  const m=MODELE[model]
  wymagaj(m,404)
  const start=Number(od.slice(5))-1,wiersze=[]
  let klienci=z.klienci,suma=0,zero=null
  for(let i=0;i<miesiecy;i++){
    const s=1+SEZON[(start+i)%12]*z.sezonowosc/100
    const nowi=z.nowiMiesiecznie*m.nowi*s,odejscia=klienci*Math.min(.95,z.odejsciaProcent/100*m.odejscia)
    klienci=Math.max(0,klienci+nowi-odejscia)
    const wizyty=klienci*z.wizytyMiesiecznie*s
    const przychod=100*(model==='wejscia'?wizyty*z.cenaWejscia:klienci*(model==='roczny'?z.cenaRok:z.cenaMiesiac)+(model==='mieszany'?klienci*z.treningiProcent/100*z.cenaTrening:0))
    // Trening indywidualny kosztuje: przyjmujemy, że 60% ceny trafia do trenera.
    const koszty=100*(z.kosztyStale+wizyty*z.kosztWizyty+(model==='mieszany'?klienci*z.treningiProcent/100*z.cenaTrening*.6:0))
    suma+=przychod-koszty
    if(zero===null&&przychod>=koszty)zero=i+1
    const n=start+i
    wiersze.push({miesiac:(Number(od.slice(0,4))+Math.floor(n/12))+'-'+String(n%12+1).padStart(2,'0'),klienci:Math.round(klienci),wizyty:Math.round(wizyty),przychod:zl(przychod),koszty:zl(koszty),wynik:zl(przychod-koszty)})
  }
  return {model,nazwa:m.nazwa,opis:m.opis,wiersze,razem:{przychod:wiersze.reduce((a,w)=>a+w.przychod,0),koszty:wiersze.reduce((a,w)=>a+w.koszty,0),wynik:zl(suma)},pierwszyMiesiacNaPlusie:zero}
}
// Zakres prognozy: te same założenia o jedną piątą gorsze i lepsze po stronie zapisów i odejść.
export function porownaj(z,opcje){
  const zmien=(a,b)=>({...z,nowiMiesiecznie:Math.round(z.nowiMiesiecznie*a),odejsciaProcent:Math.min(60,Math.round(z.odejsciaProcent*b))})
  return {podpis:PODPIS,zalozenia:z,modele:Object.keys(MODELE).map(m=>{
    const s=symuluj(z,m,opcje)
    return {...s,zakres:[symuluj(zmien(.8,1.2),m,opcje).razem.wynik,symuluj(zmien(1.2,.8),m,opcje).razem.wynik]}
  })}
}
