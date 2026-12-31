// Kilka pomiarów jednego biegu: warianty zasad i zasady przyjęte przez Dyrektora 31.12.2026 (Sports Brain IV, etap IV; RC XXVII i XXXII). Moduł bez zależności, nic nie zapisuje.
// Funkcje niżej liczą skutek każdego wariantu, a wedlugZasad stosuje przyjęte. One 1.4.6 ich jeszcze nie ma. Pomiar: {id, utc (ms), czas (s), ruch|null, metry, zrodlo: 'sprzet'|'gps'|'recznie', luki: s bez zapisu}.
export const KONTRAKT_POMIAROW='biegamy-pomiary-jednego-biegu-v1'
export const ZASADY=Object.freeze({
  pomiar:{pierwszy:'zostaje pomiar, który przyszedł pierwszy (One 1.4.6)',najdluzszy:'zostaje najdłuższy dystans',jakosc:'zostaje pomiar pełniejszy, potem z lepszego źródła, potem najbliższy środkowemu; nigdy dlatego, że dłuższy',osoba:'wybiera osoba, a „jakosc” jest podpowiedzią'},
  rekord:{pelny:'od pełnych metrów dystansu do 2% więcej (One 1.4.6)',tolerancja:'także pomiar krótszy o podany ułamek',organizator:'maraton i półmaraton tylko z wyniku zawodów; trening ma osobną nazwę'},
  wklad:{suma:'każdy wpis uznany przez osobę za osobny (One 1.4.6)',jedenNaCzas:'w jednym czasie biegnie się jeden bieg: z pomiarów nakładających się liczy się jeden',doWyjasnienia:'liczy się jeden, a reszta czeka na organizatora i dopiero po jego zgodzie wchodzi do sumy'},
  czas:{calkowity:'od startu do mety, z postojami (rekordy One 1.4.6)',ruch:'bez postojów'}})
const koniec=p=>p.utc+p.czas*1000,wspolne=(a,b)=>Math.max(0,Math.min(koniec(a),koniec(b))-Math.max(a.utc,b.utc))/1000
// Ta sama granica co w dzienniku One: starty do 120 s od siebie albo czasy zachodzą na siebie.
export const nakladaja=(a,b)=>Math.abs(a.utc-b.utc)<=120000||wspolne(a,b)>0
export function grupyPomiarow(pomiary){
  const l=[...pomiary],nr=new Map(l.map((p,i)=>[p,i])),g=[]   // kolejność na liście = kolejność importu i taka zostaje w grupie
  for(const p of l){const do_=g.filter(x=>x.some(y=>nakladaja(p,y)));if(!do_.length){g.push([p]);continue}do_[0].push(p);for(const x of do_.slice(1)){do_[0].push(...x);g.splice(g.indexOf(x),1)}}
  return g.map(x=>x.sort((a,b)=>nr.get(a)-nr.get(b)))
}
const KLASA={sprzet:0,gps:1,recznie:2},mediana=l=>{const s=[...l].sort((a,b)=>a-b),n=s.length;return n%2?s[n>>1]:(s[n/2-1]+s[n/2])/2}
// Pełny zapis: obejmuje co najmniej 98% czasu grupy i nie ma luk dłuższych niż 2% tego czasu.
export function wybierzPomiar(grupa,zasada='jakosc',{wybor=null}={}){
  const l=[...grupa],naj=f=>l.sort(f)[0]
  if(zasada==='osoba'&&wybor)return l.find(p=>p.id===wybor)??null
  if(zasada==='pierwszy')return grupa[0]                       // kolejność na liście = kolejność importu
  if(zasada==='najdluzszy')return naj((a,b)=>b.metry-a.metry||(a.id<b.id?-1:1))
  const od=Math.min(...l.map(p=>p.utc)),do_=Math.max(...l.map(koniec)),calosc=(do_-od)/1000,pelny=p=>p.czas>=.98*calosc&&(p.luki??0)<=.02*calosc
  const m=mediana((l.some(pelny)?l.filter(pelny):l).map(p=>p.metry))
  return naj((a,b)=>pelny(b)-pelny(a)||KLASA[a.zrodlo]-KLASA[b.zrodlo]||Math.abs(a.metry-m)-Math.abs(b.metry-m)||(a.id<b.id?-1:1))
}
export const naDystansie=(metry,nominalny,{zasada='pelny',ulamek=0,zZawodow=false}={})=>zZawodow?true:zasada==='organizator'?false:metry>=Math.floor(nominalny*(zasada==='tolerancja'?1-ulamek:1))&&metry<=nominalny*1.02
// decyzje: id → 'duplikat' | 'osobny' (słowo osoby); zgodaOrganizatora: zbiór id. Wynik w metrach oraz lista wpisów do wyjaśnienia.
export function wkladDoAkcji(pomiary,{zasada='suma',decyzje={},zgodaOrganizatora=new Set(),limitDniaM=Infinity,pomiar='jakosc'}={}){
  let metry=0;const czekaja=[]
  for(const g of grupyPomiarow(pomiary)){
    if(zasada==='suma'){const [p,...r]=g;metry+=p.metry+r.filter(x=>decyzje[x.id]==='osobny').reduce((n,x)=>n+x.metry,0);continue}
    const uznane=zasada==='doWyjasnienia'?g.filter((x,i)=>i&&decyzje[x.id]==='osobny'&&zgodaOrganizatora.has(x.id)):[]
    metry+=wybierzPomiar(g.filter(x=>!uznane.includes(x)),pomiar).metry+uznane.reduce((n,x)=>n+x.metry,0)
    czekaja.push(...g.filter((x,i)=>i&&decyzje[x.id]==='osobny'&&!uznane.includes(x)).map(x=>x.id))
  }
  return {metry:Math.min(limitDniaM,metry),czekaja}
}
export const czasWyniku=(p,zasada='calkowity')=>zasada==='ruch'&&p.ruch>0&&p.ruch<=p.czas?p.ruch:p.czas
export function miejsca(wyniki){ // rosnąco po czasie, remis 1, 1, 3
  const l=[...wyniki].sort((a,b)=>a.czas-b.czas);return new Map(l.map(w=>[w.id,1+l.findIndex(x=>x.czas===w.czas)]))
}
// Zasady przyjęte przez Dyrektora 31.12.2026. Wdrożenie w dzienniku, rekordach i akcjach One należy do integratora (ZASADY-POMIARU.md).
export const PRZYJETE=Object.freeze({dzien:'2026-12-31',kto:'Dyrektor',pomiar:'osoba',podpowiedz:'jakosc',rekord:'pelny',oficjalny:'organizator',wklad:'doWyjasnienia',czas:'calkowity',tempoSpokojne:'ruch',dawne:'przelicz',wydaneNagrody:'zostaja'})
// Jeden zestaw pomiarów → co zostaje w dzienniku, co uznaje rekord i ile wchodzi do akcji. wybory: zbiór id wskazanych przez osobę;
// decyzje i zgodaOrganizatora jak w wkladDoAkcji. Wybór osoby zmienia dziennik i rekord, a do akcji nie dodaje drugiego pomiaru tego samego biegu.
export function wedlugZasad(pomiary,{wybory=new Set(),decyzje={},zgodaOrganizatora=new Set(),limitDniaM=Infinity,nominalny=42195}={}){
  const biegi=grupyPomiarow(pomiary).map(g=>{const podpowiedz=wybierzPomiar(g,PRZYJETE.podpowiedz),p=g.find(x=>wybory.has(x.id))??podpowiedz
    return {zostaje:p.id,podpowiedz:podpowiedz.id,wybralaOsoba:p!==podpowiedz,metry:p.metry,czasRekordu:czasWyniku(p,PRZYJETE.czas),dystansZTreningu:naDystansie(p.metry,nominalny,{zasada:PRZYJETE.rekord}),oficjalny:false,inne:g.filter(x=>x!==p).map(x=>x.id)}})
  return {biegi,akcja:wkladDoAkcji(pomiary,{zasada:PRZYJETE.wklad,decyzje,zgodaOrganizatora,limitDniaM,pomiar:PRZYJETE.podpowiedz})}
}
