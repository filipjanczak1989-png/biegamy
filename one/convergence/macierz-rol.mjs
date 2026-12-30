// Macierz ról: kogo serwer przepuszcza przez sprawdzenie roli w każdym poleceniu. Narzędzie prób, nie część produktu.
// Każda rola woła każde polecenie na prawdziwym serwerze HTTP w kilku ogólnych kształtach żądania. Litera na rolę, w kolejności ROLE:
//   T  odpowiedź 200: rola korzysta z polecenia
//   ?  przeszła sprawdzenie roli albo serwer najpierw odrzucił treść: z samej odpowiedzi nie widać, czy rola jest dopuszczona
//   -  odmowa 401 albo 403 na każde żądanie: rola nie ma tu wstępu
import {nazwyPolecen,POMIN} from './przeglad-odbioru.mjs'

export const ROLE=['zawodnik','trener','wlasciciel']
const KTO={zawodnik:'ania',trener:'piotr',wlasciciel:'ewa'}
export const polecenia=(nazwy=nazwyPolecen())=>['one','genesis','heritage'].flatMap(g=>nazwy[g].filter(n=>!POMIN.has(n)).map(n=>g+':'+n))

// Polecenia, które odpowiadają dopiero na swój własny kształt żądania. Bez niego każda rola wyglądałaby tak samo. Funkcja dostaje pytanie
// w tej samej sesji, gdy najpierw trzeba coś założyć.
const NOTATKA={narzedzie:'notatka-o-zawodniku',dane:{cel:'ania',dzien:'2026-12-23',tekst:'próba ról'}},START={narzedzie:'dodaj-start',dane:{nazwa:'Próba ról',dzien:'2027-03-21',metry:5000}}
const propozycja=async pytaj=>{for(const q of [START,NOTATKA]){const r=await pytaj('czeslawZaproponuj',q);if(r.s===200)return {id:r.j.id}}return {id:'nieznana'}}
const WLASNE={'one:czeslawStart':[{miejsce:'ogolne'}],'one:czeslaw':[{miejsce:'ogolne',tekst:'Kiedy mam start?'}],'one:czeslawZapomnij':[{potwierdzam:true}],'one:czeslawWyjasnij':[{nr:'112-1',powod:'lekarz',potwierdzam:true}],'one:czeslawZaproponuj':[START,NOTATKA],
  // Podpolecenia Studio OS mają własną bramkę: one/studio-os-dostep.test.mjs.
  'one:studioOs':[{typ:'obiekt'}],
  'one:czeslawOdrzuc':[propozycja],'one:czeslawZatwierdz':[propozycja],
  // Pamięć trwała Wiesława: tylko zawodnik, tylko o sobie.
  // Decyzja o podpowiedzi potrzebuje prawdziwej podpowiedzi: próba bierze pierwszą z listy pytającego.
  'one:czeslawPodpowiedz':[async pytaj=>({id:(await pytaj('czeslawPodpowiedzi',{})).j?.podpowiedzi?.[0]?.id??'brak',decyzja:'odloz'})],
  'one:czeslawPamietaj':[{rodzaj:'pory',wartosc:'rano'}],'one:czeslawPamiecUsun':[{wszystko:true,potwierdzam:true}]}
// Trener i właściciel otwierają salę, a próba zaraz ją zamyka, żeby następna rola też mogła. Zawodnik wchodzi dopiero z kodem sali.
const sala=async pytaj=>{const r=await pytaj('arena',{op:'otworz'});return r.s===200?{op:'zamknij',kod:r.j.kod}:{op:'otworz'}}
const N='7'.repeat(32),OKRES={od:'2026-12-21',do:'2027-01-31'}
// Zmiana wielu treningów: najpierw trening w planie tej roli, potem podgląd i podpis z niego.
const zmiana=(co,...reszta)=>async(pytaj,trener)=>{
  const cel=trener?{cel:'ania'}:{},t=(await pytaj('tydzienPlanu',{...cel,od:'2027-03-01'})).j,wersja=trener?t?.wersje?.trener:t?.wersje?.wlasny
  const w=(await pytaj(trener?'zlecBieg':'wlasnyTrening',{...cel,id:null,wersja,data:'2027-03-0'+(1+(wersja??0)%7),typ:'Spokojny bieg',metry:5000})).j
  if(!w?.id)return {}
  const q={...cel,wersja:w.wersja,id:[w.id],co:'przesun',dni:1}
  if(co==='podglad')return q
  const podpis=(await pytaj('podgladZmian',q)).j?.podpis
  if(co==='zapis')return {...q,podpis}
  const z=(await pytaj('zmienWiele',{...q,podpis})).j
  return {...cel,czas:z?.czas,wersja:z?.do}
}
Object.assign(WLASNE,{'one:kalendarzOkresu':[OKRES,{cel:'ania',...OKRES}],'one:teczka':[{rodzaj:'przerwa'},{cel:'ania',rodzaj:'przerwa'}],
  'one:zapiszTeczke':[{rodzaj:'przerwa',id:N,wersja:0,dane:null},{rodzaj:'odpowiedz',id:N,wersja:0,dane:null}],
  'one:podgladZmian':[p=>zmiana('podglad')(p,true),p=>zmiana('podglad')(p,false)],'one:zmienWiele':[p=>zmiana('zapis')(p,true),p=>zmiana('zapis')(p,false)],'one:cofnijZmiany':[p=>zmiana('cofnij')(p,true),p=>zmiana('cofnij')(p,false)]})
Object.assign(WLASNE,{'one:kalendarzZespolu':[{od:'2026-12-21',dni:7}],'one:zestawienieZespolu':[{od:'2026-12-21',do:'2026-12-27'}],'one:trendy':[{skala:'tydzien'},{cel:'ania',skala:'tydzien'}],'one:wykonaniaJednostki':[{typ:'Spokojny bieg'},{cel:'ania',typ:'Spokojny bieg'}]})
Object.assign(WLASNE,{'one:atlas':[{op:'stan'}],'one:arena':[sala]})
export async function macierz(x,{cel='ania',dzis='2026-12-23'}={}){
  const {s}=x,wynik={},ksztalty=[{},{cel},{cel,plan:1},{cel,data:dzis},{cel,dzien:dzis},{cel,rodzaj:'tydzien',dzien:dzis},{konto:cel},{zawodnik:cel},{klient:cel},{id:cel},{grafik:true},
    {data:dzis},{dzien:dzis},{od:dzis},{rodzaj:'tydzien',dzien:dzis},{plan:1},{nr:1},{id:1},{org:'bm'},{pakiet:'plus'},{wersja:1}]
  for(const rola of ROLE){
    let sesja,rewizja
    const wejdz=async()=>{sesja=await x.wejdz(KTO[rola],rola);rewizja=(await s.surowe('kontekst',{},sesja)).j?.rewizja}
    await wejdz()
    for(const nazwa of polecenia()){
      const [grupa,typ]=nazwa.split(':'),kody=new Set()
      for(const k of [...ksztalty,...(WLASNE[nazwa]??[])]){
        const q=typeof k==='function'?await k((t,d)=>s.surowe(t,d,sesja,rewizja)):k
        const pytaj=()=>s.surowe(grupa==='one'?typ:grupa,grupa==='one'?q:{typ,...q},sesja,rewizja)
        let r=await pytaj()
        // Zmiana stanu przez poprzednie polecenie unieważnia rewizję albo sesję. To nie jest odmowa roli, więc pytamy z nową.
        if(r.s===409||r.s===401){await wejdz();r=await pytaj()}
        kody.add(r.s)
      }
      wynik[nazwa]=(wynik[nazwa]??'')+(kody.has(200)?'T':[...kody].every(k=>k===401||k===403)?'-':'?')
    }
  }
  return wynik
}

// Bez sesji serwer ma odmówić zawsze. Wyjątek to pytanie, czy próba jest chroniona kodem.
export async function bezSesji(x){
  const otwarte=[]
  for(const nazwa of polecenia()){
    const [grupa,typ]=nazwa.split(':'),r=await x.s.surowe(grupa==='one'?typ:grupa,grupa==='one'?{}:{typ},undefined,undefined)
    if(![401,403].includes(r.s))otwarte.push(r.s===200?nazwa:nazwa+' → '+r.s+' '+JSON.stringify(r.j))
  }
  return otwarte
}

const WAGA={'-':0,'?':1,T:2}
// Porównanie z rejestrem. Pusta lista znaczy: każde polecenie ma sprawdzone role i żadne nie otworzyło się po cichu.
export function porownaj(zmierzone,rejestr,limitNieustalonych){
  const bledy=[]
  for(const [n,m] of Object.entries(zmierzone)){
    const w=rejestr[n]
    if(!w){bledy.push('polecenie bez sprawdzonych ról: '+n+' (zmierzono „'+m+'”)');continue}
    ROLE.forEach((rola,i)=>{
      if(w[i]===m[i])return
      bledy.push(WAGA[m[i]]>WAGA[w[i]]?'polecenie otworzyło się dla roli '+rola+': '+n+' („'+w+'” → „'+m+'”)':'wpis nieaktualny, rola '+rola+' ma mniej: '+n+' („'+w+'” → „'+m+'”)')
    })
  }
  for(const n of Object.keys(rejestr))if(!Object.hasOwn(zmierzone,n))bledy.push('wpis dla polecenia, którego nie ma: '+n)
  const nieustalone=Object.values(rejestr).filter(w=>/^\?+$/.test(w)).length
  if(nieustalone>limitNieustalonych)bledy.push('poleceń, w których nie widać roli, jest '+nieustalone+', a limit to '+limitNieustalonych+': sprawdź rolę przed treścią żądania')
  return bledy
}
