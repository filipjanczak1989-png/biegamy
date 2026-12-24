import {DYSTANSE} from './forma.mjs'

// Porównanie wyników. Między zawodnikami działa tylko z wzajemności: domyślnie wyłączone, wyłącznie znajomi, wyłącznie kategorie włączone przez obie strony.
// U trenera wyłącznie podopieczni ze zgodą na treningi. Nigdy nie ma tu tętna, odczuć, bólu, żywienia ani regeneracji.
export const KATEGORIE=['kilometry','rekordy']
export const NAJWIECEJ=6
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Porównanie niedostępne'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const dzis=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
const dodaj=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)
const poniedzialek=d=>dodaj(d,-(new Date(d+'T00:00:00Z').getUTCDay()+6)%7)
const suma=(l,f)=>l.reduce((n,x)=>n+(f(x)??0),0)

export const okresy=t=>[{nazwa:'Ten tydzień',od:poniedzialek(t),do:t},{nazwa:'Ostatnie 4 pełne tygodnie',od:dodaj(poniedzialek(t),-28),do:dodaj(poniedzialek(t),-1)},{nazwa:'Ten rok',od:t.slice(0,4)+'-01-01',do:t}]
// Bieg bez dystansu liczymy jako bieg, a jego kilometrów nie zgadujemy.
export function podsumuj(wpisy,{od,do:koniec}){
  const l=wpisy.filter(w=>w.dzien>=od&&w.dzien<=koniec),zDystansem=l.filter(w=>w.metry>0)
  return {biegi:l.length,metry:zDystansem.length?suma(zDystansem,w=>w.metry):null,bezDystansu:l.length-zDystansem.length,najdluzszy:zDystansem.length?Math.max(...zDystansem.map(w=>w.metry)):null}
}

export function porownywarka(db,{plan,znajomi,rekordy}){
  db.exec('CREATE TABLE IF NOT EXISTS zgody_porownan(org TEXT NOT NULL,konto TEXT NOT NULL,wersja INTEGER NOT NULL,kategorie TEXT NOT NULL,zapisano INTEGER NOT NULL,PRIMARY KEY(org,konto)) STRICT')
  const czytaj=db.prepare('SELECT wersja,kategorie FROM zgody_porownan WHERE org=? AND konto=?')
  const zapisz=db.prepare('INSERT OR REPLACE INTO zgody_porownan VALUES(?,?,?,?,?)')
  const decyzja=(org,konto)=>{
    const w=czytaj.get(org,konto)
    return {wersja:w?.wersja??0,kategorie:w?JSON.parse(w.kategorie):[]}
  }
  function zawodnik(p,s){
    const k=p.kontekst(s)
    wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)
    return k
  }
  const najlepsze=l=>Object.fromEntries(l.map(r=>[r.dystans,r.wyniki[0]?{czas:r.wyniki[0].czas,dzien:r.wyniki[0].dzien??null,skad:r.wyniki[0].skad}:null]))
  // Obie strony liczymy tą samą funkcją z tych samych źródeł. Rekord wpisany przez osobę jest oznaczony, bo nikt go nie sprawdził.
  function wyniki(p,s,k,konto,kategorie,t){
    const wpisy=p.biegiDoPorownania(s,konto).map(w=>({...w,grupa:'bieg'}))
    return {...(kategorie.includes('kilometry')?{okresy:okresy(t).map(o=>podsumuj(wpisy,o))}:{}),
      ...(kategorie.includes('rekordy')?{rekordy:najlepsze(rekordy(p,s,{k,konto,trener:false,wpisy}))}:{})}
  }
  function porownanie(p,s,q){
    const k=zawodnik(p,s),moje=decyzja(k.org,k.konto),t=dzis()
    const wspolne=id=>decyzja(k.org,id).kategorie.filter(n=>moje.kategorie.includes(n))
    const osoby=znajomi(p,k).map(o=>({id:o.id,nazwa:o.nazwa,kategorie:wspolne(o.id)})).filter(o=>o.kategorie.length)
    if(!Object.hasOwn(q??{},'z')){
      wymagaj(klucze(q))
      return {...moje,osoby}
    }
    wymagaj(klucze(q,'z')&&typeof q.z==='string')
    // Ta sama odmowa, gdy osoba nie jest znajomym, gdy niczego nie włączyła i gdy nie ma wspólnej kategorii. Decyzji drugiej strony nie zdradzamy.
    const o=osoby.find(x=>x.id===q.z)
    wymagaj(o,403)
    return {okresy:okresy(t),dystanse:Object.keys(DYSTANSE),kategorie:o.kategorie,strony:[{nazwa:'Ty',...wyniki(p,s,k,k.konto,o.kategorie,t)},{nazwa:o.nazwa,...wyniki(p,s,k,o.id,o.kategorie,t)}]}
  }
  function ustawPorownania(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'wersja','kategorie')&&Number.isSafeInteger(q.wersja)&&q.wersja>=0&&Array.isArray(q.kategorie)&&new Set(q.kategorie).size===q.kategorie.length&&q.kategorie.every(n=>KATEGORIE.includes(n)))
    const nowe=KATEGORIE.filter(n=>q.kategorie.includes(n)),byla=decyzja(k.org,k.konto)
    if(byla.wersja===q.wersja+1&&byla.kategorie.join()===nowe.join())return byla
    wymagaj(byla.wersja===q.wersja,409)
    zapisz.run(k.org,k.konto,q.wersja+1,JSON.stringify(nowe),Date.now())
    return decyzja(k.org,k.konto)
  }
  // Trener zestawia od dwóch do sześciu podopiecznych. Kto nie dał zgody na treningi, nie pojawia się na liście i nie da się o niego zapytać.
  function porownajOsoby(p,s,q){
    const k=p.kontekst(s)
    wymagaj(k.rola==='trener'&&!k.zablokowane,403)
    const moze=p.podopieczni(s).osoby.filter(a=>p.zakresyRaportu(s,a.id).treningi===true)
    if(!Object.keys(q??{}).length)return {osoby:moze,najwiecej:NAJWIECEJ}
    wymagaj(klucze(q,'osoby')&&Array.isArray(q.osoby)&&q.osoby.length>=2&&q.osoby.length<=NAJWIECEJ&&new Set(q.osoby).size===q.osoby.length)
    const t=dzis(),o=okresy(t)
    return {okresy:o,dystanse:Object.keys(DYSTANSE),kategorie:[...KATEGORIE,'plan'],strony:q.osoby.map(id=>{
      const a=moze.find(x=>x.id===id)
      wymagaj(a,403)
      const z=plan.strona(p,s,id),wpisy=z.wpisy.filter(w=>w.grupa==='bieg'),zPlanem=p.zakresyRaportu(s,id).plan===true
      const jed=o.map(({od,do:koniec})=>z.wynik.jednostki.filter(j=>j.data>=od&&j.data<=koniec&&j.stan!=='odpoczynek'&&j.stan!=='zaplanowany'))
      return {nazwa:a.nazwa,okresy:o.map(x=>podsumuj(wpisy,x)),rekordy:najlepsze(rekordy(p,s,z)),
        plan:zPlanem?jed.map(l=>({jednostek:l.length,wykonane:l.filter(j=>j.stan==='wykonany').length,brakDanych:l.filter(j=>j.stan==='brak danych').length})):null}
    })}
  }
  return {polecenia:{porownanie,ustawPorownania,porownajOsoby}}
}
