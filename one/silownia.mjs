// Trening siłowy: biblioteka, zestawy, wykonane serie, rekordy. Same obliczenia. Kilogramów nie przeliczamy na kilometry ani na punkty obciążenia biegowego.
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const calk=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
const lub=(n,a,b)=>n===null||calk(n,a,b)
const dziesiate=(n,a,b)=>n===null||typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b&&Math.round(n*10)===n*10
const tekst=(t,max,pusty)=>typeof t==='string'&&t.trim()===t&&(pusty||t.length>0)&&t.length<=max&&!/[\u0000-\u0009\u000b-\u001f\u007f]/.test(t)
// Zwykłe nazwy ćwiczeń, bez instrukcji medycznych i bez obietnic efektu.
export const CWICZENIA={
  Nogi:['Przysiad','Przysiad z przodu','Przysiad bułgarski','Wykrok','Wejście na skrzynię','Martwy ciąg','Martwy ciąg rumuński','Martwy ciąg na jednej nodze','Mostek biodrowy','Wspięcie na palce','Wspięcie na palce na jednej nodze'],
  Tułów:['Deska','Deska bokiem','Martwy robak','Unoszenie nóg w zwisie','Pallof','Spacer farmera'],
  Góra:['Pompki','Podciąganie','Wiosłowanie','Wyciskanie leżąc','Wyciskanie nad głowę','Ściąganie drążka'],
  Skoki:['Skok na skrzynię','Skip A','Skip C','Wieloskok','Skok w dal z miejsca'],
  Mobilność:['Krążenia bioder','Otwarcie biodra','Kostka przy ścianie','Rotacja kręgosłupa','Rozciąganie łydki','Rozciąganie czworogłowego']
}
// Zestaw: co i ile. grupa łączy ćwiczenia w superserię.
export const sprawdzZestaw=d=>klucze(d,'nazwa','cwiczenia')&&tekst(d.nazwa,60)&&Array.isArray(d.cwiczenia)&&d.cwiczenia.length>0&&d.cwiczenia.length<=20&&d.cwiczenia.every(c=>
  klucze(c,'nazwa','serie','powt','kg','sekundy','przerwa','rir','grupa','uwagi')&&tekst(c.nazwa,50)&&calk(c.serie,1,20)&&lub(c.powt,1,200)&&dziesiate(c.kg,0,600)&&lub(c.sekundy,1,3600)&&(c.powt!==null)!==(c.sekundy!==null)&&
  lub(c.przerwa,0,1200)&&lub(c.rir,0,10)&&(c.grupa===null||/^[A-F]$/.test(c.grupa))&&tekst(c.uwagi,120,true))
// Sesja: serie naprawdę zrobione. wpis łączy ją z treningiem w dzienniku, który niesie czas.
export const sprawdzSesje=d=>klucze(d,'dzien','nazwa','wpis','cwiczenia')&&/^20\d\d-\d\d-\d\d$/.test(d.dzien)&&Number.isFinite(Date.parse(d.dzien))&&tekst(d.nazwa,60)&&(d.wpis===null||tekst(d.wpis,200))&&
  Array.isArray(d.cwiczenia)&&d.cwiczenia.length>0&&d.cwiczenia.length<=20&&d.cwiczenia.every(c=>klucze(c,'nazwa','serie','uwagi')&&tekst(c.nazwa,50)&&tekst(c.uwagi,120,true)&&Array.isArray(c.serie)&&c.serie.length>0&&c.serie.length<=20&&
    c.serie.every(x=>Array.isArray(x)&&x.length===4&&lub(x[0],1,200)&&dziesiate(x[1],0,600)&&lub(x[2],1,3600)&&lub(x[3],0,10)&&(x[0]!==null)!==(x[2]!==null)))
// Objętość to powtórzenia razy kilogramy. Serie bez ciężaru i na czas liczymy osobno, a nie jako zero kilogramów.
export function objetosc(sesja){
  const s=sesja.cwiczenia.flatMap(c=>c.serie)
  return {serii:s.length,powtorzen:s.reduce((n,x)=>n+(x[0]??0),0),kg:Math.round(s.reduce((n,x)=>n+(x[0]&&x[1]?x[0]*x[1]:0),0)*10)/10,sekund:s.reduce((n,x)=>n+(x[2]??0),0),bezCiezaru:s.filter(x=>x[0]&&!x[1]).length}
}
// Szacunek jednego powtórzenia (Epley: kg·(1+powt/30)). Powyżej 10 powtórzeń wzór przestaje być wiarygodny, więc wtedy nie szacujemy.
export const szacunek1=(kg,powt)=>kg>0&&powt>=1&&powt<=10?Math.round((powt===1?kg:kg*(1+powt/30))*10)/10:null
export function rekordy(sesje){
  const m=new Map()
  for(const s of [...sesje].sort((a,b)=>a.dzien<b.dzien?-1:1))for(const c of s.cwiczenia)for(const [powt,kg,sekundy] of c.serie){
    const r=m.get(c.nazwa)??m.set(c.nazwa,{nazwa:c.nazwa,ciezar:null,szacunek:null,powtorzen:null,czas:null}).get(c.nazwa),bij=(pole,v,o)=>{if(v&&(!r[pole]||v>r[pole].wartosc))r[pole]={wartosc:v,dzien:s.dzien,...o}}
    if(kg)bij('ciezar',kg,{powt})
    bij('szacunek',szacunek1(kg??0,powt??0),{kg,powt})
    if(!kg)bij('powtorzen',powt)
    bij('czas',sekundy)
  }
  return [...m.values()].sort((a,b)=>a.nazwa.localeCompare(b.nazwa,'pl'))
}
// Propozycja na następny raz: tylko wtedy, gdy wszystkie serie wyszły z zapasem. Zawodnik sam decyduje.
export function progresja(plan,ostatnia){
  const c=ostatnia?.cwiczenia.find(x=>x.nazwa===plan.nazwa)
  if(!c||plan.kg===null||plan.powt===null)return null
  const s=c.serie
  if(s.length<plan.serie||s.some(x=>(x[0]??0)<plan.powt||(x[1]??0)<plan.kg))return {co:'powtórz',kg:plan.kg}
  return s.every(x=>x[3]!==null&&x[3]>=(plan.rir??0)+1)?{co:'dołóż',kg:Math.round((plan.kg+2.5)*10)/10}:{co:'powtórz',kg:plan.kg}
}
