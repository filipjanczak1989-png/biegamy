// Fair Play (Sports Brain V): jeden wysiłek, wiele pomiarów. Oddziela ZAPIS w dzienniku od DOPUSZCZENIA do rekordów i klasyfikacji. Specyfikacja: ZASADY-FAIR-PLAY.md.
// Wzorzec dla 1.4.7, bez zależności od One i bez zapisu. Niezależny odpowiednik w Pythonie (odbior/fair-play-wzorzec.py) napisano ze specyfikacji, nie z tego pliku.
// Pomiar: {id, zapisano, utc, czas, ruch|null, metry, zrodlo:'sprzet'|'gps'|'recznie', dyscyplina:'bieg'|'rower', miejsce:'teren'|'stadion'|'bieżnia'|'trenażer', luki: s bez zapisu,
//   slad: metry po śladzie GPS|null, poprawki:[{zapisano, typ:'dystans'|'czas'|'wycofaj'|'przywroc', metry?, czas?}]}. Chwile w ms, czasy w s, dystanse w całych metrach.
// Progi ułamkowe są porównywane na liczbach całkowitych, żeby granica była dokładna: 2% to 50 × różnica, 25% to 4 × różnica.
export const KONTRAKT_FAIR_PLAY='biegamy-fair-play-v1'
export const PROGI=Object.freeze({startMs:120000,pokrycie:.02,sladM:300,sladCzesc:.25,zgodneCzesc:.02,poprawkaCzesc:.02,predkoscMin:.4,predkoscMaks:7.8,zapasDystansu:1.02})
export const POWODY=Object.freeze({slad:'ślad GPS i licznik urządzenia się nie zgadzają (F16, F20), a drugi pomiar tego nie rozstrzyga',predkosc:'średnia prędkość poza tym, co da się przebiec',dyscyplina:'w tym samym czasie inne urządzenie zapisało jazdę na rowerze',poprawka:'dystans podniesiony ręcznie o ponad 2% wobec źródła',rower:'to nie jest bieg','drugi pomiar':'drugi pomiar tego samego wysiłku'})
const KLASA={sprzet:0,gps:1,recznie:2}
export const koniec=p=>p.utc+p.czas*1000
export const nakladaja=(a,b)=>Math.abs(a.utc-b.utc)<=PROGI.startMs||a.utc<koniec(b)&&b.utc<koniec(a)
// Stan pomiaru w danej chwili: import i poprawki zapisane najpóźniej wtedy. null: jeszcze go nie było.
export function stanPomiaru(p,chwila=Infinity){
  if(p.zapisano>chwila)return null
  let s={...p,metryZrodla:p.metry,aktywny:true,poprawiony:false}
  for(const z of p.poprawki??[]){if(z.zapisano>chwila)break
    s=z.typ==='wycofaj'?{...s,aktywny:false}:z.typ==='przywroc'?{...s,aktywny:true}:z.typ==='dystans'?{...s,metry:z.metry,poprawiony:true}:{...s,czas:z.czas,ruch:s.ruch!==null&&s.ruch>z.czas?null:s.ruch,poprawiony:true}}
  return s
}
// Wysiłek: pomiary połączone nakładaniem się (także przez trzeci pomiar). Kolejność importu nie wpływa na wynik.
export function podzielNaWysilki(pomiary){
  const l=[...pomiary].sort((a,b)=>a.utc-b.utc||(a.id<b.id?-1:1)),w=[];let k=-Infinity,s=-Infinity
  for(const p of l){if(w.length&&(p.utc<k||p.utc-s<=PROGI.startMs))w.at(-1).push(p);else{w.push([p]);k=-Infinity}k=Math.max(k,koniec(p));s=p.utc}
  return w
}
const mediana=l=>{const s=[...l].sort((a,b)=>a-b),n=s.length;return n%2?s[n>>1]:(s[n/2-1]+s[n/2])/2}
// Najlepszy pomiar: najpełniejszy (do 2 punktów procentowych od najpełniejszego), potem lepsze źródło, potem najbliższy medianie, na końcu id.
export function najlepszy(l){
  const od=Math.min(...l.map(p=>p.utc)),calosc=Math.max(...l.map(koniec))-od,pokr=p=>(p.czas-(p.luki??0))*1000,m=Math.max(...l.map(pokr)),t=l.filter(p=>50*pokr(p)>=50*m-calosc),med=mediana(t.map(p=>p.metry))
  return t.sort((a,b)=>KLASA[a.zrodlo]-KLASA[b.zrodlo]||Math.abs(a.metry-med)-Math.abs(b.metry-med)||(a.id<b.id?-1:1))[0]
}
// Pomiary, które razem opisują wysiłek bez liczenia tej samej chwili dwa razy: wybór osoby, potem najlepszy, potem to, co się z nimi nie nakłada.
export function zostaja(wysilek,wybory=new Set()){
  const z=[];let r=[...wysilek]
  while(r.length){const w=r.filter(p=>wybory.has(p.id)),n=najlepszy(w.length?w:r);z.push(n);r=r.filter(p=>p!==n&&!nakladaja(p,n))}
  return z.sort((a,b)=>a.utc-b.utc)
}
export const sladSprzeczny=p=>p.slad!==null&&p.slad!==undefined&&p.miejsce!=='bieżnia'&&p.miejsce!=='trenażer'&&Math.abs(p.slad-p.metry)>=PROGI.sladM&&4*Math.abs(p.slad-p.metry)>=Math.max(p.slad,p.metry)
// Drugi pomiar potwierdza licznik: inne źródło tego samego wysiłku, samo niesprzeczne, dystans w granicy 2%.
const potwierdza=(p,l)=>l.some(q=>q!==p&&q.zrodlo!=='recznie'&&nakladaja(p,q)&&!sladSprzeczny(q)&&50*Math.abs(q.metry-p.metry)<=p.metry)
export function dopuszczenie(p,wysilek,rowery=[]){
  if(p.dyscyplina!=='bieg')return {rekord:{stan:'nie dotyczy',powody:['rower']},klasyfikacja:{stan:'nie dotyczy',powody:['rower']}}
  const r=[],n=[]
  if(sladSprzeczny(p)&&!potwierdza(p,wysilek)){r.push('slad');n.push('slad')}
  if(rowery.some(q=>nakladaja(p,q))){r.push('dyscyplina');n.push('dyscyplina')}
  if(p.metry*10<p.czas*4||p.metry*10>p.czas*78){r.push('predkosc');n.push('predkosc')}
  if(p.zrodlo!=='recznie'&&50*(p.metry-p.metryZrodla)>p.metryZrodla)n.push('poprawka')
  return {rekord:{stan:r.length?'do wyjaśnienia':'dopuszczony',powody:r},klasyfikacja:{stan:n.length?'do wyjaśnienia':'dopuszczony',powody:n}}
}
// potwierdzone: id pomiarów, które osoba sama wyjaśniła (dotyczy jej rekordu). zgodaOrganizatora: id dopuszczone do klasyfikacji.
// decyzje: id → 'osobny' | 'duplikat': co osoba chce widzieć w dzienniku. Dziennik jest jej; do rekordów i klasyfikacji liczy się wysiłek.
export function przeglad(pomiary,{chwila=Infinity,wybory=new Set(),decyzje={},potwierdzone=new Set(),zgodaOrganizatora=new Set()}={}){
  const l=pomiary.map(p=>stanPomiaru(p,chwila)).filter(p=>p?.aktywny),rowery=l.filter(p=>p.dyscyplina!=='bieg')
  return [...podzielNaWysilki(l.filter(p=>p.dyscyplina==='bieg')),...podzielNaWysilki(rowery)].sort((a,b)=>a[0].utc-b[0].utc||(a[0].id<b[0].id?-1:1)).map(w=>{
    const z=zostaja(w,wybory),zn=zostaja(w),osobne=p=>decyzje[p.id]==='osobny',biegnie=p=>p.dyscyplina==='bieg'
    const czesci=z.map(p=>{const {rekord}=dopuszczenie(p,w,rowery);return {pomiar:p,rekord:rekord.stan==='do wyjaśnienia'&&potwierdzone.has(p.id)?{stan:'dopuszczony',powody:rekord.powody,wyjasnil:'osoba'}:rekord}})
    // Klasyfikacja: wybór bez udziału osoby, bo inaczej wystarczyłoby wskazać urządzenie, które pokazało więcej.
    const doKlasyfikacji=zn.map(p=>{const {klasyfikacja}=dopuszczenie(p,w,rowery);return {pomiar:p,klasyfikacja:klasyfikacja.stan==='do wyjaśnienia'&&zgodaOrganizatora.has(p.id)?{stan:'dopuszczony',powody:klasyfikacja.powody,wyjasnil:'organizator'}:klasyfikacja}})
    // Drugi pomiar tej samej chwili, oznaczony jako osobny: w dzienniku tak, do rekordu nigdy, do klasyfikacji po zgodzie organizatora.
    for(const p of w.filter(osobne)){if(!z.includes(p))czesci.push({pomiar:p,drugi:true,rekord:{stan:'nie dotyczy',powody:['drugi pomiar']}})
      if(!zn.includes(p))doKlasyfikacji.push({pomiar:p,drugi:true,klasyfikacja:!biegnie(p)?{stan:'nie dotyczy',powody:['rower']}:zgodaOrganizatora.has(p.id)?{stan:'dopuszczony',powody:['drugi pomiar'],wyjasnil:'organizator'}:{stan:'do wyjaśnienia',powody:['drugi pomiar']}})}
    return {od:Math.min(...w.map(p=>p.utc)),pomiarow:w.length,dziennik:czesci.map(c=>c.pomiar.id),czesci,doKlasyfikacji,odlozone:w.filter(p=>!z.includes(p)&&!osobne(p)).map(p=>p.id)}
  })
}
const formaty=new Map();export function dzienLokalny(ms,strefa='Europe/Warsaw'){let f=formaty.get(strefa);if(!f)formaty.set(strefa,f=new Intl.DateTimeFormat('sv-SE',{timeZone:strefa,year:'numeric',month:'2-digit',day:'2-digit'}));return f.format(ms)}
// Wkład do akcji: dopuszczone metry według lokalnego dnia startu, z limitem dnia. Oczekujące osobno, żeby było je widać.
export function wkladAkcji(wysilki,{od,do:kon,limitDniaM=Infinity,bieznia=true}){
  const dni=new Map,czeka=[]
  for(const w of wysilki)for(const c of w.doKlasyfikacji){const p=c.pomiar,d=p.dzien??dzienLokalny(p.utc,p.strefa);if(d<od||d>kon||!bieznia&&p.miejsce==='bieżnia')continue
    if(c.klasyfikacja.stan==='dopuszczony')dni.set(d,(dni.get(d)??0)+p.metry);else if(c.klasyfikacja.stan==='do wyjaśnienia')czeka.push({id:p.id,metry:p.metry,powody:c.klasyfikacja.powody})}
  return {metry:[...dni.values()].reduce((n,m)=>n+Math.min(m,limitDniaM),0),czeka}
}
export const NOMINALNE={'5 km':5000,'10 km':10000,'półmaraton':21097.5,'maraton':42195}
export const naDystansie=(metry,m)=>metry>=Math.floor(m)&&metry*100<=m*102
// Rekordy: czas całkowity. Zawody (wynik organizatora: {id,dzien,nominalny,czas}), trening i bieżnia nie konkurują ze sobą.
export function rekordyWysilkow(wysilki,zawody=[]){
  const r={},dodaj=(k,klasa,w)=>{const s=r[k+'|'+klasa];if(!s||w.czas<s.czas||w.czas===s.czas&&(w.dzien<s.dzien||w.dzien===s.dzien&&w.id<s.id))r[k+'|'+klasa]=w}
  for(const w of wysilki)for(const c of w.czesci){if(c.rekord.stan!=='dopuszczony')continue;const p=c.pomiar;for(const [k,m] of Object.entries(NOMINALNE))if(naDystansie(p.metry,m))dodaj(k,p.miejsce==='bieżnia'?'bieżnia':'trening',{id:p.id,czas:p.czas,dzien:p.dzien??dzienLokalny(p.utc,p.strefa)})}
  for(const z of zawody)for(const [k,m] of Object.entries(NOMINALNE))if(z.nominalny===m)dodaj(k,'zawody',{id:z.id,czas:z.czas,dzien:z.dzien})
  return r
}
export function ranking(wyniki){const l=[...wyniki].filter(x=>x.metry>0).sort((a,b)=>b.metry-a.metry||(a.id<b.id?-1:1));let m=0;return l.map((x,i)=>{if(!i||x.metry!==l[i-1].metry)m=i+1;return {...x,miejsce:m}})}
// Nowe miejsca obok ogłoszonych: kto zmienił miejsce, kto wszedł do czołówki i kto z niej wypadł.
export function porownajRankingi(ogloszony,nowy,{czolowka=3}={}){
  const a=new Map(ogloszony.map(x=>[x.id,x])),b=new Map(nowy.map(x=>[x.id,x])),z=[];for(const id of new Set([...a.keys(),...b.keys()])){const x=a.get(id),y=b.get(id);if(x?.miejsce!==y?.miejsce||x?.metry!==y?.metry)z.push({id,bylo:x?.miejsce??null,jest:y?.miejsce??null,metryBylo:x?.metry??0,metryJest:y?.metry??0})}
  const w=(r)=>new Set(r.filter(x=>x.miejsce<=czolowka).map(x=>x.id)),p=w(ogloszony),n=w(nowy);return {zmiany:z,zmienioneMiejsca:z.filter(x=>x.bylo!==x.jest).length,wchodza:[...n].filter(i=>!p.has(i)).sort(),wypadaja:[...p].filter(i=>!n.has(i)).sort()}
}
