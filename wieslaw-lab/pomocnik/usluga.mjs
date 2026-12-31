// Proces pomocnika. Słucha wyłącznie na gnieździe lokalnym (Windows: nazwany potok), bez portu sieciowego. Jedyny punkt uruchomienia:
//   node pomocnik/usluga.mjs <gniazdo> [--katalog <folder>] [--bez-ai] [--atrapa-czytnika]
// Domyślnie symulator: bez klucza, bez internetu i bez kosztów. Żywy model wymaga osobnej zgody (INTEGRACJA.md, „Żywy model”).
import {chmodSync,rmSync} from 'node:fs'
import {usluga} from '../towarzysz/usluga.mjs'
import {KONTRAKT_TOWARZYSZA} from '../towarzysz/kontrakt.mjs'
import {powodyDla} from '../zamrozone-1.4.5/one/czeslaw/straz.mjs'
import {zbudujPomocnika,OBOWIAZUJE,KLUCZ} from './silnik.mjs'
export const BAJTY=2_000_000
const ZGODY_PAMIECI=['trwala','kontekst','sport']
// Wykaz do pokazania człowiekowi: wszystko, co Wiesław o nim trzyma, zwykłymi słowami, razem z koszem i zakresem użycia.
const RODZAJ={fakt:'O Tobie',zainteresowanie:'Czym się interesujesz',preferencja:'Co wolisz',watek:'Sprawy w toku',zart:'Wasze żarty',epizod:'Z poprzednich rozmów'}
export function wykazDlaCzlowieka(p){
  const w=p.wykaz(),pozycja=x=>({id:x.id,rodzaj:RODZAJ[x.rodzaj]??x.rodzaj,tresc:x.tresc,kiedy:x.kiedy,wazne:x.wazne,aktualne:x.stan==='aktywne',doModelu:x.stan==='aktywne'&&!x.lokalne&&w.zgody.kontekst===true})
  return {zgody:w.zgody,wpisy:w.wpisy.map(pozycja),kosz:w.kosz.map(pozycja),rozmowa:{wymian:w.rozmowa.wymian,naDysku:w.rozmowa.naDysku},
    podsumowanie:w.wpisy.length?'Pamiętam '+w.wpisy.length+(w.wpisy.length===1?' rzecz':' rzeczy')+'. Każdą możesz usunąć.':'Niczego o Tobie nie pamiętam.'}
}
export function serwerPomocnika(p){
  const {app,kasa,zrodlo,ochrona,przyjete}=p,blad=()=>{throw Error('dane')}
  const pokoj=k=>KLUCZ.test(k)?app.open(k):blad()
  // Sprawa zgłoszona do One i tam przyjęta należy do One. Gdy One mówi „czysto”, własna kopia tej właśnie sprawy gaśnie. Każda inna zostaje i zgłosi się ponownie.
  async function zgas(k){
    const room=pokoj(k)
    for(let i=0;i<8;i++){
      const {explain,held}=room.state();if(!held||!explain?.nr||!przyjete.ma(k,explain.nr))return
      const r=await room.resolve({nr:explain.nr,powod:powodyDla(explain.nr.split('-')[0])[0]??'zdrowie',potwierdzam:true}).catch(()=>null);if(!r?.zamkniete)return
      przyjete.usun(k,explain.nr)
    }
  }
  return usluga(app,{bajty:BAJTY,dodatkowe:(podstawa)=>{const tura=podstawa.tura;return {
    async tura(d){
      if(!zrodlo.ma(d.konto,d.odcisk))return {kontrakt:KONTRAKT_TOWARZYSZA,tura:d.tura,tekst:'',cisza:true,brakDanych:true}
      await zgas(d.konto);return tura(d)
    },
    dane({konto,paczka}){pokoj(konto);return {ok:zrodlo.przyjmij(konto,paczka??null)}},
    // Sam drugi czytnik, gdy odpowiedź należy do One (objaw, otwarta sprawa). Tekst nie wchodzi do rozmowy ani do pamięci.
    async sprawdz({konto,tekst,poziom=null}){
      pokoj(konto);if(typeof tekst!=='string'||!tekst.trim()||tekst.length>1000)blad()
      const w=await ochrona.sprawdz(konto,tekst,{zgoda:true,lokalny:poziom,ostrzezenie:true}).gotowe
      return {ok:true,stan:w.stan,poziom:w.poziom,pomocInnemu:w.pomocInnemu===true}
    },
    'sprawa-przyjeta'({konto,nr}){pokoj(konto);if(typeof nr!=='string'||nr.length>80)blad();przyjete.dodaj(konto,nr);return {ok:true}},
    historia({konto,ile=20}){const m=pokoj(konto).memory;return {ok:true,wpisy:m.sesja().tury.slice(-Math.min(50,Math.max(0,ile|0))).map(t=>({kto:t.kto==='ty'?'czlowiek':'czeslaw',tekst:t.tekst,zrodlo:t.kto==='ty'?null:'lokalna',czas:t.czas}))}},
    pamiec({konto,akcja='wykaz',id=null,nazwa=null,wartosc=null}){
      const room=pokoj(konto),m=room.memory,held=room.state().held
      if(akcja==='usun'){if(typeof id!=='string')blad();if(m.usun(id)&&m.wykaz().kosz.some(x=>x.id===id))m.usun(id)} // potwierdzone przyciskiem: od razu na stałe, bez kosza
      else if(akcja==='przywroc'){if(held)return {ok:false,powod:'ochrona'};m.przywroc(String(id))}
      else if(akcja==='wszystko')m.usunWszystko()
      else if(akcja==='zgoda'){if(!ZGODY_PAMIECI.includes(nazwa)||typeof wartosc!=='boolean')blad();if(held&&wartosc)return {ok:false,powod:'ochrona'};m.ustawZgode(nazwa,wartosc)}
      else if(akcja!=='wykaz')blad()
      return {ok:true,...wykazDlaCzlowieka(m)}
    },
    'usun-konto'({konto}){pokoj(konto);app.usunKonto(konto);zrodlo.usun(konto);przyjete.usun(konto);ochrona.zapomnij(konto);kasa.usunOsobe(konto);return {ok:true}},
    // Tylko dla operatora na tym komputerze (operator.mjs). Adapter One tych pól nie wysyła i nie ma polecenia, które by do nich prowadziło.
    kasa({konto=null,ai=null,limitOsoby=null,potwierdz=null}={}){
      if(konto!==null)pokoj(konto);if(typeof ai==='boolean')kasa.ustawAi(ai);if(limitOsoby)kasa.ustawOsobe(konto??blad(),limitOsoby)
      const potwierdzono=potwierdz?kasa.potwierdz(potwierdz.nr,potwierdz.usd):null
      return {ok:true,...kasa.stan(konto),limity:kasa.limity,zaleglosci:kasa.niepotwierdzone(),...(potwierdz?{potwierdzono}:{})}
    },
    wersja:()=>({ok:true,kontrakt:KONTRAKT_TOWARZYSZA,model:p.model,czytnik:p.czytnik,ai:kasa.wlaczone(),porzuconeRezerwacje:kasa.porzucone,obowiazuje:OBOWIAZUJE})
  }}})
}
if(import.meta.main){
  const a=process.argv.slice(2),gniazdo=a[0],katalog=a.includes('--katalog')?a[a.indexOf('--katalog')+1]:null
  if(!gniazdo||gniazdo.startsWith('--'))throw Error('Podaj gniazdo: node pomocnik/usluga.mjs <gniazdo>')
  const zywy=a.includes('--live'),p=zbudujPomocnika({katalog,zywy,ai:!a.includes('--bez-ai'),atrapaCzytnika:!zywy&&a.includes('--atrapa-czytnika'),limity:JSON.parse(process.env.WIESLAW_LIMITY??'{}')})
  delete process.env.ANTHROPIC_API_KEY
  if(process.platform!=='win32')rmSync(gniazdo,{force:true})
  const s=serwerPomocnika(p);s.listen(gniazdo,()=>{if(process.platform!=='win32')chmodSync(gniazdo,0o600);console.log('Wiesław gotowy |',p.model,'| drugi czytnik:',p.czytnik?'tak':'nie','| niepotwierdzone koszty po awarii:',p.kasa.niepotwierdzone().length)})
  for(const z of ['SIGINT','SIGTERM'])process.once(z,()=>{s.close();s.closeAllConnections?.();p.zamknij();process.exit(0)})
}
