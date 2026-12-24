import {profil,DYSTANSE} from './forma.mjs'

// Profil sportowy: to, co zawodnik mówi o sobie, obok tego, co wynika z dziennika. Jedno nie udaje drugiego.
// Waga i tętno maksymalne to dane o zdrowiu bez zatwierdzonego tekstu zgody, więc ich tu nie ma.
export const CELE=['Zdrowie i regularność','Pierwszy start','Poprawa wyniku','Dłuższy dystans','Powrót po przerwie','Triathlon lub inny sport']
export const NAWIERZCHNIE=['Asfalt','Ścieżki i las','Góry','Bieżnia lekkoatletyczna','Bieżnia elektryczna']
export const PORY=['Rano','W południe','Wieczorem','Różnie']
const POLA=['cel','opisCelu','dystans','odRoku','dni','dlugiBieg','pora','nawierzchnie','sprzet','uwagi']
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź profil sportowy.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const dzis=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
const tekst=(t,ile,linie=false)=>typeof t==='string'&&t.length<=ile&&t.trim()===t&&!(linie?/[\x00-\x09\x0b-\x1f\x7f]/:/[\x00-\x1f\x7f]/).test(t)
const zListy=(l,dozwolone)=>Array.isArray(l)&&new Set(l).size===l.length&&l.every(x=>dozwolone.includes(x))
const lubBrak=(w,ok)=>w===null||ok(w)
const PUSTY={cel:null,opisCelu:'',dystans:null,odRoku:null,dni:[],dlugiBieg:null,pora:null,nawierzchnie:[],sprzet:'',uwagi:''}
export const wypelnione=d=>POLA.filter(n=>Array.isArray(d[n])?d[n].length:d[n]!==null&&d[n]!=='').length

export function profilSportowy(db,{plan,rekordy,starty}){
  db.exec('CREATE TABLE IF NOT EXISTS profile_sportowe(org TEXT NOT NULL,konto TEXT NOT NULL,wersja INTEGER NOT NULL,dane TEXT NOT NULL,zapisano INTEGER NOT NULL,PRIMARY KEY(org,konto)) STRICT')
  const czytaj=db.prepare('SELECT wersja,dane,zapisano FROM profile_sportowe WHERE org=? AND konto=?'),zapisz=db.prepare('INSERT OR REPLACE INTO profile_sportowe VALUES(?,?,?,?,?)')
  // Trener widzi profil, gdy ma zgodę na plan i na treningi, tak samo jak przygotowania do startu. Dziennik liczy się dla niego z okresu zgody.
  function profilOsoby(p,s,q){
    const {cel,...reszta}=q??{}
    wymagaj(klucze(reszta))
    const z=plan.strona(p,s,cel),t=dzis(),w=czytaj.get(z.k.org,z.konto),rok=z.wpisy.filter(x=>x.grupa==='bieg'&&x.dzien>=t.slice(0,4)+'-01-01'&&x.dzien<=t)
    return {dzis:t,wersja:w?.wersja??0,dane:w?JSON.parse(w.dane):PUSTY,zapisano:w?.zapisano??null,pol:POLA.length,wypelniono:w?wypelnione(JSON.parse(w.dane)):0,
      dziennik:profil(z.wpisy,t),rok:{biegi:rok.length,metry:rok.reduce((n,x)=>n+(x.metry??0),0),bezDystansu:rok.filter(x=>!(x.metry>0)).length},
      rekordy:rekordy(p,s,z).map(r=>({dystans:r.dystans,...(r.wyniki[0]?{czas:r.wyniki[0].czas,dzien:r.wyniki[0].dzien??null,skad:r.wyniki[0].skad}:{czas:null})})),
      starty:starty(p,s,z).filter(x=>['plan','zapisany'].includes(x.stan)&&x.dzien>=t).slice(0,3).map(({nazwa,dzien,metry,cel})=>({nazwa,dzien,metry,cel})),
      ...(z.trener?{podopieczny:p.nazwaPodopiecznego(s,z.konto)}:{cele:CELE,dystanse:Object.keys(DYSTANSE),pory:PORY,rodzajeNawierzchni:NAWIERZCHNIE})}
  }
  function zapiszProfilSportowy(p,s,q){
    const k=p.kontekst(s)
    wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)
    wymagaj(klucze(q,'wersja',...POLA)&&Number.isSafeInteger(q.wersja)&&q.wersja>=0)
    const DNI=[0,1,2,3,4,5,6],rok=Number(dzis().slice(0,4))
    wymagaj(lubBrak(q.cel,x=>CELE.includes(x))&&tekst(q.opisCelu,200)&&lubBrak(q.dystans,x=>Object.hasOwn(DYSTANSE,x))&&lubBrak(q.odRoku,x=>Number.isSafeInteger(x)&&x>=1940&&x<=rok))
    wymagaj(zListy(q.dni,DNI)&&lubBrak(q.dlugiBieg,x=>q.dni.includes(x))&&lubBrak(q.pora,x=>PORY.includes(x))&&zListy(q.nawierzchnie,NAWIERZCHNIE)&&tekst(q.sprzet,80)&&tekst(q.uwagi,500,true))
    const dane=JSON.stringify(Object.fromEntries(POLA.map(n=>[n,n==='dni'?[...q.dni].sort():n==='nawierzchnie'?NAWIERZCHNIE.filter(x=>q.nawierzchnie.includes(x)):q[n]])))
    const byl=czytaj.get(k.org,k.konto)
    if(byl?.wersja===q.wersja+1&&byl.dane===dane)return {wersja:byl.wersja,ponowienie:true}
    wymagaj((byl?.wersja??0)===q.wersja,409)
    zapisz.run(k.org,k.konto,q.wersja+1,dane,Date.now())
    return {wersja:q.wersja+1,ponowienie:false}
  }
  return {polecenia:{profilSportowy:profilOsoby,zapiszProfilSportowy}}
}
