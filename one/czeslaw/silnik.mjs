// Silnik inteligencji Czesława. Jedna warstwa dla całego One: te same konteksty, narzędzia, propozycje i pamięć pod każdą osobowością.
// Granice, każda z własną próbą w czeslaw.test.mjs:
//  1. Czesław nie ma własnego dostępu do danych. Czyta poleceniami serwera, sesją człowieka, który pyta. Kim on jest, mówi serwer.
//  2. Czesław niczego nie zapisuje w produkcie. Zostawia propozycję, którą człowiek zatwierdza własną sesją.
//  3. Najpierw odpowiedź lokalna, z danych i reguł. Model tylko wtedy, gdy reguły nie wystarczają, osobowość ma cel w bramie AI,
//     a brama się zgodzi. Brama jest podawana z zewnątrz razem z routerem. Bez nich silnik działa w całości lokalnie.
//  4. Model dostaje dane wyłącznie przez bramę i niczego nie może: nie wybiera narzędzi, nie tworzy propozycji, jego tekst nie jest wykonywany.
//  5. Pamięć rozmowy należy do jednej osoby i jednej osobowości, ma retencję i da się ją usunąć.
import {OSOBOWOSCI} from './osobowosci.mjs'
import {ODCZYTY} from './narzedzia.mjs'
import {propozycje} from './propozycje.mjs'
import {pamiec} from './pamiec.mjs'
import {odpowiedzSportowa} from './sport.mjs'
import {odpowiedzLokalna,komentarzWorld} from './lokalne.mjs'

export const LIMIT_PYTANIA=1000
const blad=(kod,powod)=>Object.assign(Error('Czesław: '+powod),{kod,powod})
const zwykly=t=>typeof t==='string'&&t.trim().length>0&&t.length<=LIMIT_PYTANIA&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(t)
// Odmowy bramy, po których nie ma sensu próbować kolejnego dostawcy: decyzja dotyczy osoby i danych, nie modelu.
const OSTATECZNE=new Set(['brak-zgody','limit','rola-poza-celem','cudze-dane','dane-sprzed-zgody','zgoda-cofnieta-w-trakcie','nieznany-cel','zle-pytanie','zle-dane','zly-ksztalt','zly-rekord','nieznane-pole','brak-tozsamosci'])

// db: własna baza silnika (pamięć i propozycje). wykonaj(sesja,typ,q) → {s,j}: polecenie serwera One wykonane podaną sesją.
// brama: brama AI z dlaSesji(). router: routerModeli(). Oba opcjonalne.
export function czeslaw({db,wykonaj,brama=null,router=null,zegar=Date.now}){
  if(!db||typeof wykonaj!=='function')throw blad(500,'silnik bez bazy i bez serwera nie powstaje')
  const prop=propozycje(db,{zegar}),rozmowy=pamiec(db,{zegar})
  // Tożsamość pochodzi z serwera. Żądanie nie może podać konta, organizacji ani roli.
  async function kto(sesja){
    const r=await wykonaj(sesja,'kontekst',{})
    if(r?.s!==200||![r.j?.konto,r.j?.org,r.j?.rola].every(v=>typeof v==='string'&&v))throw blad(401,'brak-sesji')
    return Object.freeze({konto:r.j.konto,org:r.j.org,rola:r.j.rola})
  }
  function osobowosc(k,nazwa){
    const o=Object.hasOwn(OSOBOWOSCI,nazwa)?OSOBOWOSCI[nazwa]:null
    if(!o)throw blad(404,'nieznana-osobowosc')
    if(!o.role.includes(k.rola))throw blad(403,'rola-poza-osobowoscia')
    return o
  }
  // Kontekst: wynik odczytów osobowości. Odczyt, na który serwer nie pozwolił, po prostu nie istnieje; Czesław o nim nie wie.
  async function kontekst(sesja,k,o){
    const w={}
    for(const nazwa of o.narzedzia){
      const n=ODCZYTY[nazwa]
      if(!n.role.includes(k.rola))continue
      const r=await wykonaj(sesja,n.typ,n.q())
      if(r?.s===200&&r.j)w[nazwa]=n.wynik(r.j)
    }
    return w
  }
  async function model(k,o,dane,pytanie){
    if(!o.cel||!brama||!router)return null
    const ai=brama.dlaSesji(k)
    for(const dostawca of router.dla(o.cel)){
      try{
        const w=await ai.wywolaj({podmiot:o.cel==='asystent-studia'?k.org:k.konto,cel:o.cel,dostawca,dane,...(o.cel==='czeslaw'?{pytanie}:{})})
        return {tresc:w.tresc,ai:w.ai}
      }catch(e){
        if(OSTATECZNE.has(String(e.powod).split(':')[0]))return null
      }
    }
    return null
  }
  // Rekordy dla modelu: tylko treningi osoby, która pyta, w polach celu. Resztę i tak wytnie brama.
  const daneModelu=(o,ktx)=>o.cel==='czeslaw'?(ktx['ostatnie-treningi']?.treningi??[]).filter(t=>t.dzien&&t.metry&&t.czas).map(t=>({dzien:t.dzien,rodzaj:t.rodzaj??'bieg',metry:t.metry,czas:t.czas}))
    :o.cel==='asystent-studia'?(ktx['grafik']?.zajecia??[]).map(z=>({dzien:new Date(zegar()).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),zajecia:z.nazwa,limit:z.limit,zapisanych:z.zapisanych})):[]
  return Object.freeze({
    osobowosci:async sesja=>{const k=await kto(sesja);return Object.entries(OSOBOWOSCI).filter(([,o])=>o.role.includes(k.rola)).map(([id,o])=>({id,nazwa:o.nazwa,pamiec:o.pamiec}))},
    async zapytaj(sesja,q){
      const {miejsce=null,...reszta}=q??{}
      if(!q||Object.keys(reszta).sort().join()!=='osobowosc,tekst'||!zwykly(q.tekst)||miejsce!==null&&typeof miejsce!=='string')throw blad(400,'zle-pytanie')
      const k=await kto(sesja),o=osobowosc(k,q.osobowosc)
      // Inteligencja sportowa: odczyty na żądanie, tylko te, których wymaga pytanie, każdy sesją pytającego.
      // Sprawdzenie roli i listy osobowości jest drugą linią: serwer i tak odmówi, a osobowość bez „analiza” tu nie trafia.
      const dzis=new Date(zegar()).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
      const daj=async(nazwa,arg=null)=>{
        const n=Object.hasOwn(ODCZYTY,nazwa)?ODCZYTY[nazwa]:null
        if(!n||!n.role.includes(k.rola)||![...o.narzedzia,...(o.analiza??[])].includes(nazwa))return null
        const r=await wykonaj(sesja,n.typ,n.q({dzis,arg}))
        return r?.s===200&&r.j?n.wynik(r.j):null
      }
      daj.dzis=dzis
      const sport=o.analiza?await odpowiedzSportowa(q.tekst,daj):null
      let wynik
      if(sport)wynik={tresc:sport.tresc,zrodlo:'lokalna',czesci:sport.czesci,...(sport.zdrowie?{zdrowie:true}:{})}
      else{
        const ktx=await kontekst(sesja,k,o)
        wynik={tresc:odpowiedzLokalna(q.osobowosc,q.tekst,ktx,miejsce),zrodlo:'lokalna'}
        if(!wynik.tresc){
          const m=await model(k,o,daneModelu(o,ktx),q.tekst)
          wynik=m?{tresc:m.tresc,zrodlo:'model',ai:m.ai}:{tresc:o.brak,zrodlo:'brak'}
        }
      }
      // Odpowiedź, która użyła danych o zdrowiu (sen, HRV, tętno, posiłki), nie trafia do pamięci rozmów: po cofnięciu zgody
      // nie zostaje po niej streszczenie, które trzeba by odszukać i skasować.
      if(o.pamiec&&!wynik.zdrowie){
        rozmowy.dopisz(k,q.osobowosc,'czlowiek',q.tekst)
        rozmowy.dopisz(k,q.osobowosc,'czeslaw',wynik.tresc,wynik.zrodlo)
      }
      return wynik
    },
    komentarz:komentarzWorld,
    async zaproponuj(sesja,q){
      if(!q||Object.keys(q).sort().join()!=='dane,narzedzie')throw blad(400,'zle-pola')
      return prop.zaproponuj(await kto(sesja),q.narzedzie,q.dane)
    },
    propozycje:async sesja=>prop.lista(await kto(sesja)),
    async zatwierdz(sesja,q){
      if(typeof q?.id!=='string')throw blad(400,'zle-pola')
      return prop.zatwierdz(await kto(sesja),q.id,(typ,dane)=>wykonaj(sesja,typ,dane))
    },
    async odrzuc(sesja,q){
      if(typeof q?.id!=='string')throw blad(400,'zle-pola')
      return prop.odrzuc(await kto(sesja),q.id)
    },
    async historia(sesja,q){
      const k=await kto(sesja),o=osobowosc(k,q?.osobowosc)
      return o.pamiec?rozmowy.historia(k,q.osobowosc,q.ile):[]
    },
    async zapomnij(sesja,q={}){
      const k=await kto(sesja)
      if(q.osobowosc!==undefined)osobowosc(k,q.osobowosc)
      return {usunieto:rozmowy.zapomnij(k,q.osobowosc??null)}
    },
    // Dla mapy danych One: usunięcie konta i kopia danych. Bez sesji, woła je serwer przy usuwaniu konta.
    usunKonto:konto=>({rozmowy:rozmowy.usunKonto(konto),propozycje:prop.usunKonto(konto)}),
    kopia:konto=>({rozmowy:rozmowy.kopia(konto),propozycje:prop.kopia(konto)}),
    sprzataj:()=>({rozmowy:rozmowy.sprzataj(),propozycje:prop.sprzataj()})
  })
}
