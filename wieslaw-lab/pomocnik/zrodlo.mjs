// Źródło danych pomocnika: paczka jednej osoby, którą adapter One zebrał jej własną sesją (dane-one.mjs). Usługa nie ma sesji ani drogi do One.
// Paczka żyje wyłącznie w pamięci procesu i znika po wyłączeniu, cofnięciu, usunięciu i restarcie.
const RODZAJ={'Spokojny':'bieg spokojny','Spokojny bieg':'bieg spokojny','Długi':'długie wybieganie','Długi bieg':'długie wybieganie','Bieg ciągły':'tempo','Tempo':'tempo'}
export const rodzajLab=x=>RODZAJ[x]??(x?String(x).toLowerCase():'bieg')
const DZIEN=/^\d{4}-\d\d-\d\d$/,tekst=(x,n)=>typeof x==='string'?x.slice(0,n):null,liczba=x=>Number.isFinite(x)&&x>=0?x:null
// Paczka przychodzi z innego procesu: przechodzą tylko znane pola o znanym kształcie, reszta znika.
export function sprawdzPaczke(p){
  if(!p||typeof p!=='object'||!DZIEN.test(p.dzis)||typeof p.odcisk!=='string'||!Number.isFinite(p.pobrano))return null
  const l=(x,f,n)=>(Array.isArray(x)?x:[]).slice(0,n).map(f).filter(Boolean)
  return {dzis:p.dzis,odcisk:p.odcisk.slice(0,80),pobrano:p.pobrano,dziennikOd:DZIEN.test(p.dziennikOd)?p.dziennikOd:null,wszystkie:p.wszystkie===true,
    treningi:l(p.treningi,t=>DZIEN.test(t?.dzien)?{id:String(t.id).slice(0,80),dostawca:tekst(t.dostawca,30)??'biegamy',dzien:t.dzien,utc:Number.isFinite(t.utc)?t.utc:Date.parse(t.dzien+'T12:00:00Z'),metry:liczba(t.metry),czas:liczba(t.czas),ruch:liczba(t.ruch),grupa:tekst(t.grupa,20)??'bieg',rodzaj:tekst(t.rodzaj,40),rewizja:liczba(t.rewizja)??0}:null,2000).sort((a,b)=>a.utc-b.utc),
    plan:l(p.plan,j=>DZIEN.test(j?.data)?{id:String(j.id).slice(0,40),data:j.data,typ:tekst(j.typ,60)??'trening',metry:liczba(j.metry),minuty:liczba(j.minuty),sekundy:liczba(j.sekundy),opis:tekst(j.opis,300),stan:tekst(j.stan,30)??'zaplanowany',autor:tekst(j.autor,20),wykonanie:j.wykonanie?{metry:liczba(j.wykonanie.metry),sekundy:liczba(j.wykonanie.sekundy)}:null}:null,500).sort((a,b)=>a.data<b.data?-1:1),
    starty:l(p.starty,s=>DZIEN.test(s?.data)?{nazwa:tekst(s.nazwa,80)??'start',data:s.data,metry:liczba(s.metry),czas:liczba(s.czas)}:null,200),
    rekordy:l(p.rekordy,r=>r&&liczba(r.czas)!==null?{dystans:tekst(r.dystans,30),metry:liczba(r.metry),czas:r.czas,data:DZIEN.test(r.data)?r.data:null}:null,20)}
}
export function zrodloPaczek({zegar=Date.now}={}){
  const paczki=new Map(),dzisiaj=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(zegar())
  const wez=k=>paczki.get(k)??{dzis:dzisiaj(),odcisk:'brak',treningi:[],plan:[],starty:[],rekordy:[],pobrano:null}
  const bieg=t=>({id:t.id,data:t.dzien,grupa:t.grupa,rodzaj:rodzajLab(t.rodzaj),metry:t.metry,czas:t.czas,ruch:t.ruch})
  const w=(x,{od='0000-00-00',do:d='9999-12-31'}={},pole='data')=>x.filter(t=>t[pole]>=od&&t[pole]<=d)
  let ostatniDzien=null
  return {
    przyjmij(k,p){const c=p===null?null:sprawdzPaczke(p);if(!c){paczki.delete(k);return false}paczki.set(k,c);ostatniDzien=c.dzis;return true},
    ma:(k,odcisk)=>odcisk===undefined||odcisk===null||paczki.get(k)?.odcisk===odcisk,
    // Dzień podaje One (jego zegar jest jeden dla wszystkich). Bez paczki: zegar tego procesu.
    get dzis(){return ostatniDzien??dzisiaj()},
    konta:()=>[...paczki.keys()],
    wersja:k=>{const o=wez(k).odcisk;return {dane:o,plan:o}},
    treningi:(k,z)=>w(wez(k).treningi,z,'dzien').map(bieg),
    ostatni:k=>{const t=wez(k).treningi.at(-1);return t?bieg(t):null},
    plan:(k,z)=>w(wez(k).plan,z).filter(j=>j.stan!=='odwolany').map(j=>({data:j.data,rodzaj:rodzajLab(j.typ),metry:j.metry,opis:[!j.metry&&j.minuty?j.minuty+' min':null,j.opis].filter(Boolean).join(', '),tempo:null,...(j.autor?{autor:j.autor}:{})})),
    rekordy:k=>wez(k).rekordy.map(x=>({...x})),
    starty:k=>wez(k).starty.filter(s=>s.data>=wez(k).dzis).map(({nazwa,data,metry})=>({nazwa,data,metry})),
    zawody:k=>wez(k).starty.filter(s=>s.data<wez(k).dzis&&s.czas).map(x=>({...x})),
    // Pełny dziennik dla Sports Brain: prawdziwy dostawca, chwila i numer poprawki, a nie odtworzone z dnia.
    dziennik(k){const p=wez(k)
      return {dzis:p.dzis,treningi:[],zapisy:p.treningi.map(t=>({dostawca:t.dostawca,wersja:t.rewizja+1,strefa:'Europe/Warsaw',id:t.id,zrodlo:t.dostawca==='reczny'?'recznie':'gps',utc:t.utc,dzien:t.dzien,metry:t.metry,czas:t.czas,ruch:t.ruch,grupa:t.grupa,rodzaj:t.rodzaj,szczegoly:{}})),
        jednostki:p.plan.map(j=>({id:j.id,data:j.data,typ:j.typ,cel:{metry:j.metry,sekundy:j.sekundy},stan:j.stan,...(j.autor?{autor:j.autor}:{}),...(j.wykonanie?{wykonanie:j.wykonanie}:{})}))}},
    pochodzenie:k=>{const p=paczki.get(k);return p?{pobrano:p.pobrano,dziennikOd:p.dziennikOd,wszystkie:p.wszystkie}:null},
    usun:k=>paczki.delete(k)
  }
}
